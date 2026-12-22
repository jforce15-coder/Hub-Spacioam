#!/usr/bin/env python3
"""Red de dispositivos de Alma · el lado del equipo. Decisión 164 (docs/decisiones/164-red-de-dispositivos.md).

El mismo protocolo v1 que apps-script/reddispositivos.js: cada mensaje va firmado (HMAC-SHA256) y su contenido cifrado
(flujo HMAC-SHA256 en modo contador, con una llave derivada solo para cifrar). La llave del equipo nunca viaja después
del alta y vive solo en el Llavero (servicio com.spacioam.alma.puente, cuenta RED_DISPOSITIVOS).

    alma_red.py alta [nombre]   crea la llave del equipo, pide el alta al Hub y muestra la huella de 6 letras
    alma_red.py estado          un latido sellado: ¿está aprobado?, ¿trabaja?, ¿por qué no?
    alma_red.py sellar|abrir    para la revisión del repo (lee JSON de la entrada; nunca con la llave real)

Solo la biblioteca estándar de Python (3.9 o más).
"""
import base64
import hashlib
import hmac
import json
import os
import re
import socket
import subprocess
import sys
import time

VERSION = 1
LLAVERO_SERVICIO = "com.spacioam.alma.puente"
LLAVERO_CUENTA = "RED_DISPOSITIVOS"
HUELLA_ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
RELOJ_S = 300


# ── Cifrado v1 ─────────────────────────────────────────────────────────────────────────────────────────────────────
def _hmac(llave, valor):
    return hmac.new(llave, valor, hashlib.sha256).digest()


def llaves(llave_hex):
    k = bytes.fromhex(llave_hex)
    return {"cifra": _hmac(k, b"alma-red-v1|cifrar"), "firma": _hmac(k, b"alma-red-v1|firmar"), "huella": _hmac(k, b"alma-red-v1|huella")}


def _xor(cifra, nonce, datos):
    out = bytearray()
    for i in range(0, len(datos), 32):
        bloque = _hmac(cifra, ("%s|%d" % (nonce, i // 32)).encode())
        out.extend(b ^ bloque[j] for j, b in enumerate(datos[i:i + 32]))
    return bytes(out)


def _partes(sentido, disp, t, n, op, c, re_n=""):
    """Las partes firmadas, en el mismo orden que rdisPartes_ del Hub. re_n = el nonce de la pregunta que se contesta."""
    return ["v1", sentido, disp, t, n, op, c, re_n or ""]


def _firma(firma, partes):
    return _hmac(firma, "|".join(str(p) for p in partes).encode()).hex()


def huella(llave_hex):
    h = llaves(llave_hex)["huella"]
    return "".join(HUELLA_ABC[h[i] % len(HUELLA_ABC)] for i in range(6))


def sellar(llave_hex, sentido, disp, op, objeto, t=None, n=None, re_n=""):
    k = llaves(llave_hex)
    t = int(t or time.time() * 1000)
    n = n or os.urandom(16).hex()
    plano = json.dumps(objeto if objeto is not None else {}, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    c = base64.b64encode(_xor(k["cifra"], n, plano)).decode()
    return {"v": VERSION, "disp": disp, "t": t, "n": n, "op": op, "c": c, "m": _firma(k["firma"], _partes(sentido, disp, t, n, op, c, re_n))}


def abrir(llave_hex, sentido, sobre, ahora=None, re_n=""):
    """Revisa versión, forma, hora y firma ANTES de descifrar. Lanza ValueError si algo no cuadra."""
    if sobre.get("v") != VERSION:
        raise ValueError("versión del protocolo")
    t, n, c = sobre.get("t"), str(sobre.get("n", "")), str(sobre.get("c", ""))
    disp, op = str(sobre.get("disp", "")), str(sobre.get("op", ""))
    if not re.fullmatch(r"[0-9a-f]{32}", n):
        raise ValueError("nonce")
    if not (re.fullmatch(r"[a-z]{1,20}", op) and re.fullmatch(r"[0-9a-z]{1,40}", disp) and re.fullmatch(r"[A-Za-z0-9+/=]{0,24000}", c)):
        raise ValueError("forma")
    if not isinstance(t, int) or isinstance(t, bool):
        raise ValueError("hora: el reloj está a más de 5 min")
    ahora = ahora if ahora is not None else time.time() * 1000
    if abs(ahora - t) > RELOJ_S * 1000:
        raise ValueError("hora: el reloj está a más de 5 min")
    k = llaves(llave_hex)
    esperada = _firma(k["firma"], _partes(sentido, disp, t, n, op, c, re_n))
    if not hmac.compare_digest(esperada, str(sobre.get("m", ""))):
        raise ValueError("firma")
    return json.loads(_xor(k["cifra"], n, base64.b64decode(c)).decode("utf-8") or "{}")


# ── El equipo (macOS) ──────────────────────────────────────────────────────────────────────────────────────────────
def leer_llave():
    try:
        r = subprocess.run(["/usr/bin/security", "find-generic-password", "-s", LLAVERO_SERVICIO, "-a", LLAVERO_CUENTA, "-w"],
                           capture_output=True, text=True, timeout=20, stdin=subprocess.DEVNULL)
        return r.stdout.strip() if r.returncode == 0 else ""
    except (OSError, subprocess.TimeoutExpired):
        return ""


def guardar_llave(llave_hex):
    """Por «security -i» (lee la orden de la entrada): la llave no aparece en la lista de procesos."""
    orden = 'add-generic-password -U -s %s -a %s -l "Alma · Red de dispositivos" -w %s\n' % (LLAVERO_SERVICIO, LLAVERO_CUENTA, llave_hex)
    r = subprocess.run(["/usr/bin/security", "-i"], input=orden, capture_output=True, text=True, timeout=20)
    if r.returncode != 0:
        raise OSError("No pude guardar la llave en el Llavero.")


def corriente():
    """¿Conectado a la corriente? Una Mac de escritorio siempre; una portátil, solo con «AC Power» en pmset."""
    try:
        r = subprocess.run(["/usr/bin/pmset", "-g", "batt"], capture_output=True, text=True, timeout=10, stdin=subprocess.DEVNULL)
        texto = r.stdout
    except (OSError, subprocess.TimeoutExpired):
        return False, 0
    pct = 0
    for parte in texto.replace(";", " ").split():
        if parte.endswith("%") and parte[:-1].isdigit():
            pct = int(parte[:-1])
    return "AC Power" in texto, pct


def estado_equipo(version):
    ac, pct = corriente()
    return {"corriente": ac, "bateria": pct, "version": str(version)}


CONFIG = os.path.expanduser("~/Library/Application Support/Alma/puente.json")


class SinRed(Exception):
    """Sin red o el Hub no contestó JSON: el puente reintenta (no es un error de la tarea)."""


def _post(hub, cuerpo, timeout=40):
    import urllib.error
    import urllib.request
    req = urllib.request.Request(hub, data=json.dumps(cuerpo).encode("utf-8"), headers={"Content-Type": "text/plain;charset=utf-8"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            texto = r.read().decode("utf-8", "replace")
    except (urllib.error.URLError, socket.timeout, ConnectionError, TimeoutError) as e:
        raise SinRed(str(getattr(e, "reason", e))[:200])
    try:
        return json.loads(texto)
    except ValueError:
        raise SinRed("el Hub no respondió con JSON (¿está publicando?)")


def pedir(hub, llave_hex, disp, op, objeto, timeout=40):
    """Un mensaje sellado al Hub y su respuesta abierta. Lanza ValueError si el Hub no responde sellado."""
    pregunta = sellar(llave_hex, "pide", disp, op, objeto)
    r = _post(hub, dict(pregunta, redDispositivos=1), timeout)
    if not r.get("ok"):
        # Sin sello: solo un aviso para el registro y para cuánto esperar; nunca trae una tarea.
        return {"ok": False, "sin_sello": True, "error": str(r.get("error", ""))[:200], "apagado": bool(r.get("apagado")), "pendiente": bool(r.get("pendiente"))}
    sobre = r.get("sobre") or {}
    if sobre.get("disp") != disp or sobre.get("op") != op:
        raise ValueError("la respuesta no es de esta pregunta")
    return abrir(llave_hex, "responde", sobre, re_n=pregunta["n"])   # atada al nonce de ESTA pregunta


def _leer_config():
    with open(CONFIG, encoding="utf-8") as f:
        return json.load(f)


def _cli_alta(argv):
    cfg = _leer_config()
    disp, llave = (cfg.get("red") or {}).get("disp", ""), leer_llave()
    if disp and llave and "--nueva" not in argv:
        r = pedir(cfg["hub"], llave, disp, "latido", estado_equipo(VERSION))
        if r.get("ok"):
            print("Esta Mac ya está aprobada en la red. (Para empezar de cero: alma_red.py alta --nueva)")
            return 0
        if not r.get("pendiente"):     # apagada, reloj corrido…: no se cambia la llave buena por un tropiezo
            print("El Hub dijo: %s. No pido otra alta." % r.get("error", ""))
            return 1
    argv = [a for a in argv if a != "--nueva"]
    nombre = (argv[0] if argv else cfg.get("mac", "Mac"))[:40]
    # Cada alta, una llave nueva: si Juan quitó el equipo, la de antes no vuelve a entrar ni viaja otra vez.
    llave = os.urandom(32).hex()
    res = _post(cfg["hub"], {"redDispositivos": 1, "op": "solicitar", "v": VERSION, "nombre": nombre, "tipo": "computadora", "llave": llave})
    if not res.get("ok"):              # la llave de antes sigue en el Llavero: nada se pierde
        print("El Hub dijo: %s" % str(res.get("error", ""))[:200])
        return 1
    guardar_llave(llave)               # solo cuando el Hub ya la aceptó
    del llave
    cfg["red"] = {"disp": res["id"]}
    with open(CONFIG, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    os.chmod(CONFIG, 0o600)
    print("Alta pedida. En la app de Alma, aprueba «%s» con esta huella: %s" % (nombre, res["huella"]))
    return 0


def _cli_estado():
    cfg = _leer_config()
    disp = (cfg.get("red") or {}).get("disp", "")
    llave = leer_llave()
    if not disp or not llave:
        print("Este equipo no está en la red: corre «alma_red.py alta».")
        return 1
    r = pedir(cfg["hub"], llave, disp, "latido", estado_equipo(VERSION))
    if not r.get("ok"):
        print("El Hub dijo: %s" % r.get("error", ""))
        return 1
    print("Aprobado. Etapa abierto: %s. %s" % (r.get("etapa_abierta"), "Recibe tareas." if r.get("trabaja") else r.get("por_que", "")))
    return 0


def main(argv):
    if argv and argv[0] in ("sellar", "abrir"):          # para la revisión del repo: JSON por la entrada
        d = json.load(sys.stdin)
        if argv[0] == "sellar":
            print(json.dumps(sellar(d["llave"], d["sentido"], d["disp"], d["op"], d["objeto"], d.get("t"), d.get("n"), d.get("re", ""))))
        else:
            try:
                print(json.dumps({"ok": True, "objeto": abrir(d["llave"], d["sentido"], d["sobre"], d.get("ahora"), d.get("re", ""))}, ensure_ascii=False))
            except ValueError as e:
                print(json.dumps({"ok": False, "error": str(e)}))
        return 0
    if argv and argv[0] == "huella":
        print(huella(json.load(sys.stdin)["llave"]))
        return 0
    if argv and argv[0] == "alta":
        return _cli_alta(argv[1:])
    if argv and argv[0] == "estado":
        return _cli_estado()
    print(__doc__)
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
