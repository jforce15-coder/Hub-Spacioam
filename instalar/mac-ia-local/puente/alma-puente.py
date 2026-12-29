#!/usr/bin/env python3
"""Puente de escritorio · el lado de la Mac. Decisión 085 (docs/decisiones/085-kit-mac-ia-local.md).

Le pregunta al Hub cada pocos segundos si hay una tarea de escritorio, la corre con Freefall y devuelve el resultado.
Solo hace salidas HTTPS (al Hub): no abre ningún puerto. Lo arranca launchd (com.spacioam.alma-puente.plist).

    alma-puente.py              el bucle (lo que corre launchd)
    alma-puente.py --una-vez    pregunta una sola vez y termina (para revisar)
    alma-puente.py --probar T   corre «T» en Freefall en Dry-run, sin el Hub (lo usa el pack 02)

Con «red» en puente.json (lo deja «alma_red.py alta»), habla por la Red de dispositivos (Decisión 164): firmado y cifrado.

Con «modelo_local» en puente.json (lo deja el pack 90), además contesta las consultas de texto del peldaño de la Mac: un hilo
aparte le pregunta al Hub con una espera larga (texto_tomar), se las pasa a Ollama en 127.0.0.1 y entrega lo que dijo
(texto_entregar). El texto de una consulta nunca va al registro. Decisión 192 (docs/decisiones/192-peldano-de-la-mac.md).

Con «navegador» en puente.json (lo deja el pack 91), las tareas «navegar» las corre el Navegador de la casa: Magnitude con un
modelo que ve, solo mirando páginas públicas (navegador/alma-navegador.mjs). Nunca pasan por Freefall.
Decisión 210 (docs/decisiones/210-navegador-de-la-casa.md).

Reglas que este archivo no rompe:
  · La llave del puente vive solo en el Llavero (servicio com.spacioam.alma.puente); nunca va a un archivo ni al registro.
  · Solo dos modos: «prueba» = dry-run (piensa, no toca) y «actuar» = background. Nunca «drive».
  · Lo que envía, paga, borra o compra ya llega aprobado por Juan desde el Hub; además Freefall pide su propio sí en la
    Mac y sin respuesta en 60 s es «no». Las confirmaciones de Freefall por la terminal se leen de /dev/null: siempre «no».
Solo la biblioteca estándar de Python (3.9 o más).
"""
import json
import logging
import logging.handlers
import os
import select
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request

VERSION = "1"
APP = "/Applications/Freefall.app"
PY_FREEFALL = APP + "/Contents/Resources/brain/python/bin/python3"
DATOS = os.path.expanduser("~/Library/Application Support/Alma")
CONFIG = os.path.join(DATOS, "puente.json")
LOGS = os.path.expanduser("~/Library/Logs/Alma")
LLAVERO_SERVICIO = "com.spacioam.alma.puente"
LLAVERO_CUENTA = "ESCRITORIO_LLAVE"
MODOS = {"prueba": "dry-run", "actuar": "background"}   # nunca «drive»: toma el control de la Mac
ESPERA_LIBRE = 20             # sin tareas: vuelve a preguntar en 20 s
ESPERA_APAGADO = 300          # cola apagada en el Hub: cada 5 min
ESPERA_LLAVE = 600            # llave que falta o que el Hub no reconoce: cada 10 min
ESPERA_RED_MAX = 300          # sin red: 5 s, 10 s, 20 s… hasta 5 min
TAREA_MAX_S = 600             # una tarea nunca corre más de 10 min
SALIDA_MAX = 3000
OLLAMA = "http://127.0.0.1:11434"   # solo escucha en esta Mac: nunca un puerto abierto a la red
TEXTO_MAX_S = 25                    # el Hub espera 30 s la respuesta; después sigue con otra ruta
RESPUESTA_MAX = 80000               # lo que se entrega (el Hub acepta hasta 90 kB)
CUERPO_SI = ("messages", "tools", "tool_choice", "temperature", "max_tokens")   # lo único que pasa a Ollama
NAVEGAR_MAX_S = 300                 # el Navegador de la casa se rinde a los 4 min; aquí se corta a los 5

log = logging.getLogger("alma-puente")


def preparar_registro(a_pantalla):
    os.makedirs(LOGS, exist_ok=True)
    h = logging.handlers.RotatingFileHandler(os.path.join(LOGS, "puente.log"), maxBytes=1_000_000, backupCount=3, encoding="utf-8")
    h.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
    log.addHandler(h)
    if a_pantalla:
        log.addHandler(logging.StreamHandler(sys.stdout))
    log.setLevel(logging.INFO)


# ── La llave y la configuración ─────────────────────────────────────────────────────────────────────────────────────
def leer_llave():
    """La llave del puente, del Llavero. Vacía si no está (nunca se escribe en el registro)."""
    try:
        r = subprocess.run(["/usr/bin/security", "find-generic-password", "-s", LLAVERO_SERVICIO, "-a", LLAVERO_CUENTA, "-w"],
                           capture_output=True, text=True, timeout=20, stdin=subprocess.DEVNULL)
        return r.stdout.strip() if r.returncode == 0 else ""
    except (OSError, subprocess.TimeoutExpired):
        return ""


def leer_config():
    with open(CONFIG, encoding="utf-8") as f:
        c = json.load(f)
    if not str(c.get("hub", "")).startswith("https://script.google.com/"):
        raise ValueError("puente.json: «hub» tiene que ser la dirección /exec del Hub (https://script.google.com/…)")
    c.setdefault("mac", socket.gethostname().split(".")[0][:40])
    return c


# ── El Hub ──────────────────────────────────────────────────────────────────────────────────────────────────────────
class SinRed(Exception):
    pass


def hub(cfg, cuerpo, timeout=40):
    """POST text/plain al Hub (Apps Script responde con una redirección que urllib sigue como GET, igual que curl -L)."""
    datos = json.dumps(cuerpo).encode("utf-8")
    req = urllib.request.Request(cfg["hub"], data=datos, headers={"Content-Type": "text/plain;charset=utf-8"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            texto = r.read().decode("utf-8", "replace")
    except (urllib.error.URLError, socket.timeout, ConnectionError, TimeoutError) as e:
        raise SinRed(str(getattr(e, "reason", e))[:200])
    try:
        return json.loads(texto)
    except ValueError:
        raise SinRed("el Hub no respondió con JSON (¿está publicando?)")


# ── Freefall por MCP (stdio) ────────────────────────────────────────────────────────────────────────────────────────
class Freefall:
    """Una sesión MCP con el cerebro de la app (`python3 -m freefall mcp`, stdio). La app tiene que estar abierta: es la
    única que tiene los permisos de pantalla y teclado."""

    def __init__(self):
        if not os.access(PY_FREEFALL, os.X_OK):
            raise RuntimeError("Freefall no está instalado en Aplicaciones (corre el pack 02).")
        asegurar_app()
        err = open(os.path.join(LOGS, "freefall-mcp.log"), "ab")
        self.p = subprocess.Popen([PY_FREEFALL, "-m", "freefall", "mcp"], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                  stderr=err, cwd=DATOS)
        err.close()
        self.fd, self.buf, self.n = self.p.stdout.fileno(), b"", 0
        self.pedir("initialize", {"protocolVersion": "2025-06-18", "capabilities": {},
                                  "clientInfo": {"name": "alma-puente", "version": VERSION}})
        self.enviar({"jsonrpc": "2.0", "method": "notifications/initialized"})

    def enviar(self, msg):
        self.p.stdin.write((json.dumps(msg) + "\n").encode("utf-8"))
        self.p.stdin.flush()

    def pedir(self, metodo, params, timeout=60):
        self.n += 1
        mid = self.n
        self.enviar({"jsonrpc": "2.0", "id": mid, "method": metodo, "params": params})
        limite = time.time() + timeout
        while True:
            linea = self.linea(limite)
            try:
                msg = json.loads(linea)
            except ValueError:
                continue
            if msg.get("id") != mid:
                continue                      # avisos y otras respuestas: no son la nuestra
            if "error" in msg:
                raise RuntimeError("Freefall: " + str(msg["error"].get("message", msg["error"]))[:300])
            return msg.get("result") or {}

    def linea(self, limite):
        """Una línea de la salida de Freefall, con tiempo límite (lee con os.read: select no ve lo que ya está en búfer)."""
        while b"\n" not in self.buf:
            falta = limite - time.time()
            if falta <= 0:
                raise RuntimeError("Freefall no respondió a tiempo.")
            listo, _, _ = select.select([self.fd], [], [], falta)
            if not listo:
                continue
            trozo = os.read(self.fd, 65536)
            if not trozo:
                raise RuntimeError("Freefall cerró la conexión (mira ~/Library/Logs/Alma/freefall-mcp.log).")
            self.buf += trozo
        linea, self.buf = self.buf.split(b"\n", 1)
        return linea

    def herramienta(self, nombre, args, timeout=60):
        r = self.pedir("tools/call", {"name": nombre, "arguments": args}, timeout)
        if r.get("isError"):
            textos = [c.get("text", "") for c in r.get("content", []) if c.get("type") == "text"]
            raise RuntimeError("Freefall: " + " ".join(textos)[:300])
        sc = r.get("structuredContent")
        if isinstance(sc, dict):
            return sc.get("result", sc) if set(sc) == {"result"} else sc
        for c in r.get("content", []):
            if c.get("type") == "text":
                try:
                    return json.loads(c["text"])
                except ValueError:
                    return {"texto": c["text"]}
        return {}

    def cerrar(self):
        try:
            self.p.stdin.close()
            self.p.wait(timeout=5)
        except Exception:
            self.p.kill()


def asegurar_app():
    if subprocess.run(["/usr/bin/pgrep", "-x", "Freefall"], capture_output=True).returncode != 0:
        subprocess.run(["/usr/bin/open", "-g", "-a", APP], capture_output=True)
        for _ in range(20):
            time.sleep(1)
            if subprocess.run(["/usr/bin/pgrep", "-x", "Freefall"], capture_output=True).returncode == 0:
                time.sleep(3)   # que su cerebro arranque
                return
        raise RuntimeError("No pude abrir Freefall.")


def correr_tarea(texto, modo, timeout=TAREA_MAX_S, sigue=None):
    """Corre una tarea en Freefall y espera su final. Devuelve (ok, resumen, salida).
    sigue() -> False si Juan la paró desde el chat de Alma (Decisión 214, docs/decisiones/214-alma-usa-tu-computadora.md)."""
    ff_modo = MODOS.get(modo)
    if not ff_modo:
        return False, "Modo desconocido: solo «prueba» o «actuar».", ""
    ff = Freefall()
    try:
        t = ff.herramienta("freefall_run_task", {"text": texto, "mode": ff_modo})
        tid = t.get("task_id")
        if tid is None:
            return False, "Freefall no devolvió el número de la tarea.", json.dumps(t)[:SALIDA_MAX]
        limite = time.time() + timeout
        estado = t
        while time.time() < limite:
            time.sleep(3)
            estado = ff.herramienta("freefall_task_status", {"id": tid})
            if estado.get("outcome"):
                break
            if sigue and not sigue():
                ff.herramienta("freefall_stop", {})
                return False, "La paraste desde Alma.", salida_de(estado)
        else:
            try:
                ff.herramienta("freefall_stop", {})
            except RuntimeError:
                pass
            return False, "Se pasó de %d minutos: la paré." % (timeout // 60), salida_de(estado)
        fin = estado.get("outcome")
        resumen = {"completed": "Terminó.", "needs_input": "Freefall tiene una pregunta para ti.",
                   "stopped": "Se paró (alguien la detuvo o Freefall dijo que no)."}.get(fin, str(fin))
        return fin in ("completed", "needs_input"), resumen, salida_de(estado)
    finally:
        ff.cerrar()


def version_de(cfg):
    """La versión que ve el Hub. Con «n», esta Mac tiene el Navegador de la casa (pack 91) y el Hub ofrece navegar_en_casa."""
    return VERSION + ("n" if (cfg.get("navegador") or {}).get("script") else "")


def correr_navegador(cfg, texto, url):
    """Una tarea «navegar» con Magnitude (pack 91). -> (ok, resumen, salida). El texto y lo leído nunca van al registro."""
    nav = cfg.get("navegador") or {}
    node, script, modelo = str(nav.get("node", "")), str(nav.get("script", "")), str(nav.get("modelo", ""))
    if not (node and script and modelo and os.path.exists(node) and os.path.exists(script)):
        return False, "El Navegador de la casa no está instalado en esta Mac (corre el pack 91).", ""
    if not ollama_vivo():
        return False, "Ollama no está corriendo en esta Mac.", ""
    entrada = json.dumps({"texto": texto, "url": url, "modelo": modelo})
    try:
        p = subprocess.run([node, script], input=entrada, capture_output=True, text=True, timeout=NAVEGAR_MAX_S,
                           cwd=os.path.dirname(script), env={"PATH": "/usr/bin:/bin", "HOME": os.path.expanduser("~"), "NO_COLOR": "1", "DO_NOT_TRACK": "1", "SCARF_ANALYTICS": "false"})
    except subprocess.TimeoutExpired:
        return False, "El navegador tardó más de 5 minutos; lo corté.", ""
    try:
        r = json.loads(p.stdout or "{}")
    except ValueError:
        return False, "El navegador terminó sin decir qué vio (código %s)." % p.returncode, ""
    return r.get("ok") is True, str(r.get("resumen", ""))[:300], str(r.get("salida", ""))[:SALIDA_MAX]


def preguntar_si_sigue(enviar, tid):
    """-> sigue(): le pregunta al Hub, como mucho cada 10 s, si la tarea sigue. Sin red, sigue (la tarea tiene su propio límite)."""
    antes = [time.time(), True]

    def sigue():
        if antes[1] and time.time() - antes[0] >= 10:
            antes[0] = time.time()
            try:
                r = enviar("sigue", {"id": tid})
                antes[1] = r.get("ok") is True and r.get("sigue") is True      # cualquier otra respuesta es no
            except SinRed:
                pass
        return antes[1]
    return sigue


def salida_de(estado):
    notas = estado.get("notes") or []
    partes = [str(estado.get("title") or "")] + [str(n) for n in notas]
    return "\n".join(p for p in partes if p)[-SALIDA_MAX:]


# ── El canal con el Hub ──
def canal(cfg):
    """Cómo habla esta vuelta con el Hub: enviar(op, datos) -> respuesta. None si falta la llave.
    Con «red» en puente.json (alma_red.py alta), por la Red de dispositivos: cada mensaje firmado y cifrado y la llave
    nunca viaja. Decisión 164 (docs/decisiones/164-red-de-dispositivos.md). Sin eso, el camino de siempre con ESCRITORIO_LLAVE (Decisión 085)."""
    disp = str((cfg.get("red") or {}).get("disp", ""))
    if disp:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))   # con -I Python no mira la carpeta del script
        import alma_red
        llave_red = alma_red.leer_llave()
        if not llave_red:
            log.warning("Este equipo está en la Red pero su llave no está en el Llavero. Corre otra vez «alma_red.py alta».")
            return None

        def por_red(op, datos):
            try:
                r = alma_red.pedir(cfg["hub"], llave_red, disp, op, dict(datos, **alma_red.estado_equipo(version_de(cfg))))
            except alma_red.SinRed as e:     # sin red: el bucle reintenta igual que en el camino de siempre
                raise SinRed(str(e))
            except ValueError as e:      # una respuesta sin sello válido: no se le cree
                return {"ok": False, "error": "La respuesta del Hub no venía sellada bien (%s)." % e}
            if r.get("pendiente"):
                log.info("Falta que Juan apruebe este equipo en la app de Alma (con la huella que mostró el alta).")
            if r.get("por_que"):
                log.info("La Red dice: %s", str(r.get("por_que"))[:200])
            return r
        return por_red
    llave = leer_llave()
    if not llave:
        log.warning("No hay llave del puente en el Llavero. Corre otra vez el pack 03.")
        return None
    base = {"escritorioPuente": 1, "llave": llave, "mac": cfg["mac"], "version": version_de(cfg)}
    return lambda op, datos: hub(cfg, dict(base, op=op, **datos))


# ── El peldaño de la Mac: consultas de texto para Ollama (Decisión 192) ──────────────────────────────────────────────
def ollama_vivo():
    try:
        with urllib.request.urlopen(OLLAMA + "/api/version", timeout=3) as r:
            return r.status == 200
    except (urllib.error.URLError, socket.timeout, ConnectionError, TimeoutError, OSError):
        return False


def ollama_cuerpo(cuerpo, modelo):
    """El cuerpo que llegó del Hub (forma de los modelos abiertos), solo con lo que Ollama necesita y con el modelo de esta Mac."""
    x = {k: cuerpo[k] for k in CUERPO_SI if k in cuerpo}
    x["model"], x["stream"] = modelo, False
    msgs = [dict(m) for m in x.get("messages") or [] if isinstance(m, dict)]
    if modelo.startswith("qwen3"):          # Qwen3 piensa en voz alta si no se le dice: más lento y gasta el tope de palabras
        for m in reversed(msgs):
            if m.get("role") == "user" and isinstance(m.get("content"), str):
                m["content"] += " /no_think"
                break
    x["messages"] = msgs
    return x


def ollama_chat(cuerpo, modelo):
    """La respuesta de Ollama, tal cual (texto JSON). Lanza si no contesta a tiempo o contesta mal."""
    datos = json.dumps(ollama_cuerpo(cuerpo, modelo)).encode("utf-8")
    req = urllib.request.Request(OLLAMA + "/v1/chat/completions", data=datos, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=TEXTO_MAX_S) as r:
        texto = r.read().decode("utf-8", "replace")
    json.loads(texto)                      # que sea JSON; lo demás lo revisa el Hub
    if len(texto.encode("utf-8")) > RESPUESTA_MAX:
        raise ValueError("la respuesta es demasiado larga")
    return texto


def bucle_texto(cfg):
    """El hilo de las consultas de texto. Sin Ollama vivo no le pregunta nada al Hub."""
    modelo = str(cfg.get("modelo_local") or "")
    log.info("Peldaño de la Mac con «%s»: empiezo.", modelo)
    espera_red = 5
    while True:
        try:
            if not ollama_vivo():
                time.sleep(60)
                continue
            enviar = canal(cfg)
            if not enviar:
                time.sleep(ESPERA_LLAVE)
                continue
            r = enviar("texto_tomar", {})
            espera_red = 5
            t = r.get("texto") if r.get("ok") else None
            if not t:
                espera = int(r.get("espera") or 60) if r.get("ok") else ESPERA_APAGADO
                time.sleep(max(1, min(espera, ESPERA_LLAVE)))
                continue
            tid = str(t.get("id", ""))
            try:
                ok, resp = True, ollama_chat(t.get("cuerpo") or {}, modelo)
            except Exception as e:      # Ollama caído, lento o con una respuesta rara: se dice que no, sin el texto
                ok, resp = False, ""
                log.warning("Consulta %s: el modelo local no contestó (%s).", tid, str(e)[:160])
            e = enviar("texto_entregar", {"id": tid, "ok": ok, "respuesta": resp})
            if not e.get("ok"):
                log.info("Consulta %s: el Hub no la aceptó (%s).", tid, str(e.get("error", ""))[:160])
        except SinRed as e:
            log.warning("Peldaño de la Mac sin red (%s); vuelvo a probar en %d s.", e, espera_red)
            time.sleep(espera_red)
            espera_red = min(espera_red * 2, ESPERA_RED_MAX)
        except Exception as e:
            log.error("Peldaño de la Mac: algo falló en esta vuelta: %s", str(e)[:300])
            time.sleep(60)


# ── El bucle ────────────────────────────────────────────────────────────────────────────────────────────────────────
def una_vuelta(cfg):
    """Pregunta una vez. Devuelve cuántos segundos esperar antes de la próxima."""
    enviar = canal(cfg)
    if not enviar:
        return ESPERA_LLAVE
    r = enviar("tomar", {})
    if not r.get("ok"):
        err = str(r.get("error", ""))
        if r.get("apagado"):
            log.info("El Hub dice que está apagado: %s", err[:200] or "ESCRITORIO_ENCENDIDO")
            return ESPERA_APAGADO
        log.warning("El Hub dijo: %s", err[:200])
        return ESPERA_LLAVE if "llave" in err.lower() else ESPERA_APAGADO
    tarea = r.get("tarea")
    if not tarea:
        return int(r.get("espera") or ESPERA_LIBRE)
    tid = str(tarea.get("id", ""))
    log.info("Tarea %s (%s): empiezo.", tid, tarea.get("modo"))
    try:
        if tarea.get("modo") == "navegar":      # el Navegador de la casa (Decisión 210): nunca Freefall
            ok, resumen, salida = correr_navegador(cfg, str(tarea.get("texto", "")), str(tarea.get("url", "")))
        else:
            ok, resumen, salida = correr_tarea(str(tarea.get("texto", "")), str(tarea.get("modo", "")), sigue=preguntar_si_sigue(enviar, tid))
    except Exception as e:      # Freefall cerrado, sin permisos, se cayó: se informa, no se esconde
        ok, resumen, salida = False, "No pude correrla: %s" % str(e)[:300], ""
    log.info("Tarea %s: %s", tid, resumen)
    entrega = {"id": tid, "ok": ok, "resumen": resumen, "salida": salida}
    espera = 5
    for _ in range(6):          # sin red al entregar: reintenta (unos 5 min); el Hub la da por perdida si no llega
        try:
            e = enviar("entregar", entrega)
            if not e.get("ok"):
                log.warning("El Hub no aceptó la entrega de %s: %s", tid, str(e.get("error", ""))[:200])
            return 1
        except SinRed as x:
            log.warning("Sin red al entregar %s (%s); reintento en %d s.", tid, x, espera)
            time.sleep(espera)
            espera = min(espera * 2, 120)
    return ESPERA_LIBRE


def bucle(una_vez):
    try:
        cfg = leer_config()
    except (OSError, ValueError) as e:
        log.error("No pude leer %s (%s). Corre otra vez el pack 03.", CONFIG, e)
        if not una_vez:
            time.sleep(ESPERA_LLAVE)   # launchd lo vuelve a abrir; sin esto, lo intentaría cada 30 s
        return 1
    log.info("Puente de escritorio %s en «%s»: empiezo.", VERSION, cfg["mac"])
    if cfg.get("modelo_local") and not una_vez:
        threading.Thread(target=bucle_texto, args=(cfg,), daemon=True, name="peldano-mac").start()
    espera_red = 5
    while True:
        try:
            espera = una_vuelta(cfg)
            espera_red = 5
        except SinRed as e:
            log.warning("Sin red (%s); vuelvo a probar en %d s.", e, espera_red)
            espera, espera_red = espera_red, min(espera_red * 2, ESPERA_RED_MAX)
        except Exception as e:     # una respuesta rara del Hub no tumba el puente: se anota y se sigue
            log.error("Algo falló en esta vuelta: %s", str(e)[:300])
            espera = 60
        if una_vez:
            return 0
        time.sleep(max(1, min(espera, ESPERA_LLAVE)))


def main(argv):
    if "--probar" in argv:
        preparar_registro(True)
        i = argv.index("--probar")
        texto = argv[i + 1] if len(argv) > i + 1 else "Dime qué app está al frente"
        ok, resumen, salida = correr_tarea(texto, "prueba", timeout=180)
        print(resumen)
        if salida:
            print(salida[:1500])
        return 0 if ok else 1
    preparar_registro("--una-vez" in argv)
    return bucle("--una-vez" in argv)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
