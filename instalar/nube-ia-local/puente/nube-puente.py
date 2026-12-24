#!/usr/bin/env python3
"""Puente de la IA local en la nube · el lado de la máquina. Decisión 120 (docs/decisiones/120-ia-local-en-la-nube.md).

Le pregunta al Hub cada pocos segundos si hay un trabajo (imagen, video o texto), lo corre en esta máquina (ComfyUI y
Ollama, los dos solo en 127.0.0.1) y devuelve el resultado. Solo hace salidas HTTPS: no abre ningún puerto.
Lo arranca systemd (nube-puente.service, pack 06).

    nube-puente.py              el bucle
    nube-puente.py --una-vez    pregunta una sola vez y termina (para revisar)
    nube-puente.py --probar     genera una imagen y un clip corto de prueba sin el Hub y dice cuánto tardó
    nube-puente.py --fallo M    le dice al Hub que la instalación falló (M) y termina (lo usa arranque.sh antes de apagar)

Reglas que este archivo no rompe:
  · La llave del puente vive en Secret Manager (nube-ia-llave) y solo en la memoria de este proceso: nunca va a un archivo
    ni al registro.
  · El texto con Ollama solo corre los modelos permitidos y solo para canales internos (los mismos de nubeia.js): un
    trabajo de texto para otro canal se devuelve como fallo sin correrlo. Sin herramientas: el modelo solo escribe.
  · Cada trabajo y cada minuto con trabajo tocan el latido; la vigía (nube-vigia.sh) apaga la máquina a los 15 min sin él.
Solo la biblioteca estándar de Python.
"""
import base64
import json
import logging
import os
import random
import subprocess
import sys
import time
import urllib.error
import urllib.request

VERSION = "1"
IA = "/mnt/ia"
COMFY = IA + "/ComfyUI"
COMFY_URL = "http://127.0.0.1:8188"
OLLAMA_URL = "http://127.0.0.1:11434"
FLUJOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "flujos")
LATIDO = "/run/alma-nube/latido"
ESTADO_CREATIVO = IA + "/estado/modelo-creativo.json"
ESTADO_RAPIDO = IA + "/estado/modelo-rapido.json"     # pack 07 · Decisión 193 (docs/decisiones/193-ia-local-mas-rapida.md)
ESPERA_LIBRE = 10
ESPERA_RED_MAX = 120
TRABAJO_MAX_S = {"imagen": 600, "video": 2400, "texto": 300}
ARCHIVO_MAX = 30 * 1024 * 1024
# Los mismos de nubeia.js (NUBE_CANALES_INTERNOS_ y NUBE_MODELOS_TEXTO_). Si cambian allá, cambian aquí (hay una revisión).
CANALES_INTERNOS = ["estudio", "guion", "prompt", "prueba"]
MODELOS_TEXTO = ["qwen3:4b", "alma-creativo", "alma-rapido"]
ASPECTOS_IMAGEN = {"1:1": (1024, 1024), "4:3": (1152, 864), "3:4": (864, 1152), "16:9": (1344, 768), "9:16": (768, 1344)}
ASPECTOS_VIDEO = {"16:9": (1280, 704), "9:16": (704, 1280), "1:1": (960, 960)}

log = logging.getLogger("nube-puente")


def latido():
    os.makedirs(os.path.dirname(LATIDO), exist_ok=True)
    with open(LATIDO, "w") as f:
        f.write(str(int(time.time())))


def metadato(ruta):
    req = urllib.request.Request("http://metadata.google.internal/computeMetadata/v1/" + ruta, headers={"Metadata-Flavor": "Google"})
    with urllib.request.urlopen(req, timeout=5) as r:
        return r.read().decode()


def leer_llave():
    """La llave del puente, de Secret Manager con la cuenta de la máquina. Nunca se escribe en ningún lado."""
    tok = json.loads(metadato("instance/service-accounts/default/token"))["access_token"]
    proy = metadato("project/project-id")
    url = "https://secretmanager.googleapis.com/v1/projects/%s/secrets/nube-ia-llave/versions/latest:access" % proy
    req = urllib.request.Request(url, headers={"Authorization": "Bearer " + tok})
    with urllib.request.urlopen(req, timeout=15) as r:
        return base64.b64decode(json.loads(r.read())["payload"]["data"]).decode().strip()


def pedir_json(url, cuerpo=None, timeout=60, tipo="application/json"):
    datos = None if cuerpo is None else (cuerpo if isinstance(cuerpo, bytes) else json.dumps(cuerpo).encode())
    req = urllib.request.Request(url, data=datos, headers={"Content-Type": tipo} if datos is not None else {})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read() or b"{}")


class Hub:
    def __init__(self, url, llave, maquina):
        self.url, self.llave, self.maquina = url, llave, maquina

    def op(self, op, **datos):
        cuerpo = dict(datos, nubeIa=1, llave=self.llave, maquina=self.maquina, version=VERSION, op=op)
        # text/plain como el resto de los clientes del Hub (Apps Script sigue la redirección con el cuerpo)
        return pedir_json(self.url, json.dumps(cuerpo).encode(), timeout=120, tipo="text/plain;charset=utf-8")


# ── ComfyUI ───────────────────────────────────────────────────────────────────────────────────────────────────────────
def comfy_listo(espera=180):
    fin = time.time() + espera
    while time.time() < fin:
        try:
            pedir_json(COMFY_URL + "/system_stats", timeout=5)
            return True
        except (urllib.error.URLError, OSError, ValueError):
            time.sleep(3)
    return False


def flujo(nombre, cambios):
    with open(os.path.join(FLUJOS, nombre + ".json"), encoding="utf-8") as f:
        g = json.load(f)
    for nodo, campo, valor in cambios:
        g[nodo]["inputs"][campo] = valor
    return g


def comfy_correr(grafo, limite_s):
    if not comfy_listo():
        raise RuntimeError("ComfyUI no responde en 127.0.0.1:8188")
    pid = pedir_json(COMFY_URL + "/prompt", {"prompt": grafo, "client_id": "alma-nube"})["prompt_id"]
    fin = time.time() + limite_s
    while time.time() < fin:
        latido()
        h = pedir_json(COMFY_URL + "/history/" + pid, timeout=30).get(pid)
        if h:
            st = h.get("status") or {}
            if st.get("status_str") == "error":
                msgs = [m for m in st.get("messages", []) if m and m[0] == "execution_error"]
                raise RuntimeError("ComfyUI: " + (json.dumps(msgs[-1][1])[:300] if msgs else "error"))
            for salida in (h.get("outputs") or {}).values():
                for lista in salida.values():
                    if isinstance(lista, list):
                        for x in lista:
                            if isinstance(x, dict) and x.get("filename"):
                                return os.path.join(COMFY, x.get("type") or "output", x.get("subfolder") or "", x["filename"])
            if st.get("completed"):
                raise RuntimeError("ComfyUI terminó sin archivo")
        time.sleep(3)
    raise RuntimeError("ComfyUI tardó más de %d s" % limite_s)


def hacer_imagen(t):
    w, h = ASPECTOS_IMAGEN.get(t.get("aspecto") or "1:1", ASPECTOS_IMAGEN["1:1"])
    g = flujo("imagen", [("2", "text", t["texto"]), ("4", "width", w), ("4", "height", h), ("5", "seed", random.randint(1, 2**31))])
    return comfy_correr(g, TRABAJO_MAX_S["imagen"]), "image/png", "%dx%d" % (w, h)


def hacer_video(t):
    w, h = ASPECTOS_VIDEO.get(t.get("aspecto") or "9:16", ASPECTOS_VIDEO["9:16"])
    seg = max(1, min(5, int(t.get("segundos") or 2)))
    cuadros = 24 * seg + 1   # Wan pide 4k+1 cuadros: 24 por segundo + 1 siempre lo cumple
    g = flujo("video", [("5", "text", t["texto"]), ("7", "width", w), ("7", "height", h), ("7", "length", cuadros),
                        ("8", "seed", random.randint(1, 2**31))])
    return comfy_correr(g, TRABAJO_MAX_S["video"]), "video/mp4", "%dx%d · %d s" % (w, h, seg)


def hacer_texto(t):
    canal, modelo = str(t.get("canal") or ""), str(t.get("modelo") or "")
    if canal not in CANALES_INTERNOS:
        raise RuntimeError("canal «%s» no es interno: la IA local no escribe para afuera" % canal)
    if modelo not in MODELOS_TEXTO:
        raise RuntimeError("modelo no permitido: " + modelo)
    r = pedir_json(OLLAMA_URL + "/api/generate", {"model": modelo, "prompt": t["texto"], "stream": False,
                                                  "options": {"num_predict": 1200}}, timeout=TRABAJO_MAX_S["texto"])
    return str(r.get("response") or "")[:6000]


def correr(t):
    """Corre un trabajo y devuelve lo que se entrega al Hub (sin la llave)."""
    inicio = time.time()
    latido()
    try:
        if t["tipo"] == "texto":
            salida = {"ok": True, "texto": hacer_texto(t)}
        else:
            ruta, mime, detalle = (hacer_imagen if t["tipo"] == "imagen" else hacer_video)(t)
            tam = os.path.getsize(ruta)
            if tam > ARCHIVO_MAX:
                raise RuntimeError("el archivo pesa %d MB (máximo 30)" % (tam // 1048576))
            with open(ruta, "rb") as f:
                salida = {"ok": True, "archivo_b64": base64.b64encode(f.read()).decode(), "mime": mime, "detalle": detalle,
                          "extension": os.path.splitext(ruta)[1].lstrip(".") or ("png" if mime == "image/png" else "mp4")}
            os.remove(ruta)
    except Exception as e:  # el Hub guarda el porqué; nada se repite solo
        salida = {"ok": False, "resumen": str(e)[:300]}
    salida["segundos_gpu"] = round(time.time() - inicio, 1)
    latido()
    return salida


def modelo_creativo():
    try:
        with open(ESTADO_CREATIVO, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def modelo_rapido():
    """Lo que dejó el pack 07: si «alma-rapido» le ganó a Qwen3 4B solo, y por cuánto. Decisión 193."""
    try:
        with open(ESTADO_RAPIDO, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def gpu():
    try:
        return subprocess.run(["nvidia-smi", "--query-gpu=name,memory.total,driver_version", "--format=csv,noheader"],
                              capture_output=True, text=True, timeout=10).stdout.strip()[:120]
    except (OSError, subprocess.SubprocessError):
        return ""


def apagar(hub, motivo):
    log.info("Me apago: %s", motivo)
    try:
        hub.op("adios", motivo=motivo)
    except Exception:
        pass
    subprocess.run(["systemctl", "poweroff"], check=False)
    sys.exit(0)


def bucle(una_vez=False):
    url = metadato("instance/attributes/hub-url").strip()
    maquina = metadato("instance/name").strip()[:40]
    llave = leer_llave()
    hub = Hub(url, llave, maquina)
    instalado_s = 0
    try:
        with open("/run/alma-nube/instalado_s") as f:
            instalado_s = int(f.read().strip() or 0)
    except (OSError, ValueError):
        pass
    zona = metadato("instance/zone").strip().split("/")[-1]
    hub.op("hola", gpu=gpu(), modelo_creativo=modelo_creativo(), modelo_rapido=modelo_rapido(), instalado_s=instalado_s,
           proyecto=metadato("project/project-id").strip(), zona=zona)
    latido()
    espera_red = 5
    while True:
        try:
            r = hub.op("tomar")
            espera_red = 5
        except (urllib.error.URLError, OSError, ValueError) as e:
            log.warning("Sin Hub (%s); otra vez en %d s", str(e)[:80], espera_red)
            time.sleep(espera_red)
            espera_red = min(espera_red * 2, ESPERA_RED_MAX)
            continue
        if r.get("apagar"):
            apagar(hub, str(r.get("motivo") or "el Hub pidió apagar"))
        t = r.get("tarea")
        if t:
            log.info("Trabajo %s (%s)", t.get("id"), t.get("tipo"))
            salida = correr(t)
            try:
                hub.op("entregar", id=t["id"], **salida)
            except Exception as e:
                log.error("No pude entregar %s: %s", t.get("id"), str(e)[:120])
            if una_vez:
                return
            continue
        if una_vez:
            return
        time.sleep(int(r.get("espera") or ESPERA_LIBRE))


def probar():
    """Imagen y clip corto de prueba, sin el Hub ni datos reales. Imprime segundos."""
    for t in ({"tipo": "imagen", "texto": "a ceramic cup of coffee on a wooden table, morning light, editorial photo", "aspecto": "1:1"},
              {"tipo": "video", "texto": "slow camera push towards a glass of water on a white table, soft daylight", "aspecto": "9:16", "segundos": 2}):
        s = correr(t)
        print(json.dumps({"tipo": t["tipo"], "ok": s["ok"], "segundos_gpu": s["segundos_gpu"], "detalle": s.get("detalle") or s.get("resumen")}))


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    if "--probar" in sys.argv:
        probar()
    elif "--fallo" in sys.argv:
        h = Hub(metadato("instance/attributes/hub-url").strip(), leer_llave(), metadato("instance/name").strip()[:40])
        h.op("hola", fallo=" ".join(sys.argv[sys.argv.index("--fallo") + 1:])[:300], gpu=gpu())
    else:
        bucle("--una-vez" in sys.argv)
