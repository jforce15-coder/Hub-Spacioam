"""Puente de la casa (Cloud Run «puente-casa», #1132).

El Hub (o el Kindle y Alma, siempre a través del Hub) manda un comando de la lista de Casa; este servicio se lo escribe al
Google Assistant por texto (Google Assistant SDK, embeddedassistant.googleapis.com, con la librería gassist-text) usando la
cuenta de Google de la casa, la misma que ya maneja Google Home. Corre en Cloud Run con min-instances 0: sin uso, se apaga.

Por qué así:
  · Lista cerrada. El puente solo acepta una frase que llega FIRMADA por el Hub (HMAC-SHA256 con la llave del puente) y que
    además pasa su propio filtro (frases.json: empieza con un verbo de la lista y no tiene palabras prohibidas). El Hub solo
    firma frases de su hoja privada CASA. Nunca hay texto libre hacia el Asistente.
  · Secretos solo en Secret Manager, leídos por la cuenta de servicio del puente (nada en variables, en el repo ni en el
    registro): casa-puente-token (la llave entre el Hub y el puente), casa-oauth-cliente (el JSON del cliente OAuth) y
    casa-refresh-token (la llave de la cuenta de la casa, la guarda /autorizar).
  · Cada pedido firmado lleva su hora (vale 2 min) y un número de un solo uso, así una copia no se puede repetir.
  · /autorizar abre el permiso de Google con la cuenta de la casa; solo con un enlace firmado por el Hub (vale 15 min y una
    sola vez: para volver a intentar, se toca otra vez el botón en Ajustes → Casa).
  · display=True: el Asistente devuelve su respuesta en HTML y de ahí se lee si cumplió («hecho»), si dijo que no pudo
    («no_cumplido») o si no lo dijo claro («sin_confirmar»).

Rutas:
  GET  /                    estado (sin secretos)
  POST /comando             {v, ts, nonce, comando_id, sala, frase, firma} → {ok, resultado, respuesta}
  POST /vida                {v, ts, nonce, firma} → {ok, autorizado}: renueva el acceso con la llave de la casa, sin
                            mandar nada al Asistente (la prueba de vida semanal del Hub)
  POST /estado              {v, ts, nonce, preguntas: [{id, nombre, pregunta}], firma} → {ok, respuestas: [{id, encendido,
                            temperatura, brillo, respuesta}]} (Ronda 6 · Casa C, 29-nov-2026): le PREGUNTA al Asistente cómo
                            está cada dispositivo. La pregunta la arma el puente SOLO con una plantilla fija (PREGUNTAS:
                            «¿Está encendida <nombre>?», «¿A qué temperatura está <nombre>?») y el nombre que firmó el Hub
                            (de su lista cerrada de dispositivos; letras, números y espacios, sin palabras prohibidas). Nunca
                            texto libre y nunca un comando: solo preguntas, hasta 4 por pedido.
  GET  /autorizar?p=…       el enlace firmado de Ajustes → Casa → la pantalla de permiso de Google
  GET  /autorizar/vuelta    Google vuelve aquí; la llave se guarda sola en Secret Manager
"""
import base64
import hashlib
import hmac
import html as htmllib
import json
import os
import re
import secrets
import sys
import threading
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

VERSION = "2026-11-29"
AQUI = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(AQUI, "frases.json"), encoding="utf-8") as _f:
    REGLAS = json.load(_f)

ALCANCE_ASISTENTE = "https://www.googleapis.com/auth/assistant-sdk-prototype"
ALCANCES = [ALCANCE_ASISTENTE, "openid", "email"]
TOKEN_URI = "https://oauth2.googleapis.com/token"
AUTH_URI = "https://accounts.google.com/o/oauth2/v2/auth"
METADATA = "http://metadata.google.internal/computeMetadata/v1/"
SM = "https://secretmanager.googleapis.com/v1/"

VENTANA_S = 120        # un pedido firmado vale 2 min
PERMISO_S = 900        # el enlace de /autorizar vale 15 min
SECRETO_CACHE_S = 300  # un secreto leído vale 5 min en memoria (la llave nueva se ve al instante: /autorizar borra la caché)
CUERPO_MAX = 4096
IDIOMA = os.environ.get("CASA_IDIOMA", "es-MX")
SECRETOS = {
    "token": os.environ.get("CASA_SECRETO_TOKEN", "casa-puente-token"),
    "cliente": os.environ.get("CASA_SECRETO_CLIENTE", "casa-oauth-cliente"),
    "refresh": os.environ.get("CASA_SECRETO_REFRESH", "casa-refresh-token"),
}
SERVICIO_RX = re.compile(r"^puente-casa-[a-z0-9-]+(\.[a-z0-9-]+)*\.run\.app$")
ID_RX = re.compile(r"^[a-z0-9_]{2,40}$")
NONCE_RX = re.compile(r"^[a-f0-9]{16,64}$")
FIRMA_RX = re.compile(r"^[a-f0-9]{64}$")
SALA_RX = re.compile(r"^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ ,.'-]{0,30}$")
CARACTERES_RX = re.compile(r"^[a-z0-9áéíóúüñ ,.%°'\-]+$")
# /estado: el nombre de un dispositivo en Google Home (el mismo que acepta el Hub en CASA_NOMBRE_RX_) y las únicas preguntas.
NOMBRE_RX = re.compile(r"^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ .'-]{2,40}$")
PREGUNTAS = {
    "encendida": "¿Está encendida {n}?",
    "encendido": "¿Está encendido {n}?",
    "temperatura": "¿A qué temperatura está {n}?",
}
PREGUNTAS_MAX = 4

# Cómo se lee la respuesta del Asistente (en español y en inglés, por si la cuenta de la casa responde en inglés).
NO_PUDO_RX = re.compile(r"no (puedo|pude|encontr|hay |est[aá] disponible|tengo|s[eé] |se pudo|responde|logr)|lo siento|disculpa|"
                        r"algo sali[oó] mal|sin conexi[oó]n|no est[aá] conectad|can'?t|cannot|sorry|unable|not available|"
                        r"isn'?t responding|offline|something went wrong", re.I)
# Cómo se lee una respuesta de /estado («Playroom Lights está encendida al 60 %», «Hab 3 está apagado», «… a 22 grados»).
APAGADO_RX = re.compile(r"\b(apagad[oa]s?|is off|are off|turned off)\b|\bno est[aá]n? (encendid|prendid)", re.I)
ENCENDIDO_RX = re.compile(r"\b(encendid[oa]s?|prendid[oa]s?|is on|are on|turned on|modo (fr[ií]o|calor|auto|ventilador|seco)|enfriando|calentando|cooling|heating)\b", re.I)
TEMPERATURA_RX = re.compile(r"(\d{1,2}(?:[.,]\d)?)\s*(?:°|grados|degrees)", re.I)
BRILLO_RX = re.compile(r"(\d{1,3})\s*(?:%|por ciento|percent)", re.I)
HECHO_RX = re.compile(r"\b(encendiendo|apagando|prendiendo|listo|de acuerdo|claro|ok|okay|hecho|ajustando|subiendo|bajando|"
                      r"poniendo|activando|desactivando|cerrando|abriendo|pausando|reanudando|silenciando|cambiando|"
                      r"turning|got it|sure|done|setting)\b", re.I)


def normal(texto):
    """Minúsculas y sin tildes (el mismo criterio que casaNormal_ del Hub)."""
    t = unicodedata.normalize("NFD", str(texto or "").lower())
    return "".join(c for c in t if not ("̀" <= c <= "ͯ"))


_VERBOS = {normal(v) for v in REGLAS["verbos"]}
_PROHIBIDAS = {normal(p) for p in REGLAS["prohibidas"]}


def frase_motivo(frase):
    """'' si la frase puede ir al Asistente; si no, por qué no (las mismas reglas que casaFraseMotivo_ del Hub)."""
    if not isinstance(frase, str):
        return "falta la frase"
    f = re.sub(r" +", " ", frase.strip())
    if f != frase.strip() or len(f) < REGLAS["largo_min"] or len(f) > REGLAS["largo_max"]:
        return "largo o espacios"
    if not CARACTERES_RX.match(f.lower()):
        return "caracteres"
    palabras = [p for p in re.split(r"[^a-z0-9]+", normal(f)) if p]
    if len(palabras) < 2 or palabras[0] not in _VERBOS:
        return "verbo"
    if any(p in _PROHIBIDAS for p in palabras):
        return "prohibida"
    return ""


def nombre_motivo(nombre):
    """'' si el nombre de un dispositivo puede ir en una pregunta de /estado; si no, por qué no."""
    if not isinstance(nombre, str) or not NOMBRE_RX.match(nombre) or "  " in nombre or nombre != nombre.strip():
        return "nombre"
    if any(p in _PROHIBIDAS for p in re.split(r"[^a-z0-9]+", normal(nombre)) if p):
        return "prohibida"
    return ""


def pregunta_de(pregunta, nombre):
    """La pregunta exacta para el Asistente: SOLO una plantilla de PREGUNTAS con el nombre; si algo no vale, None."""
    if pregunta not in PREGUNTAS or nombre_motivo(nombre):
        return None
    return PREGUNTAS[pregunta].format(n=nombre)


def _texto_de(texto, html):
    t = (texto or "").strip()
    if not t and html:
        h = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", html)
        h = re.sub(r"(?s)<[^>]+>", " ", h)
        t = htmllib.unescape(h)
    return re.sub(r"\s+", " ", t).strip()[:160]


def estado_de(texto, html):
    """{encendido: True|False|None, temperatura: int|None, brillo: int|None, respuesta} de lo que contestó el Asistente."""
    t = _texto_de(texto, html)
    o = {"encendido": None, "temperatura": None, "brillo": None, "respuesta": t}
    if not t or (NO_PUDO_RX.search(t) and not APAGADO_RX.search(t)):
        return o
    if APAGADO_RX.search(t):
        o["encendido"] = False
    elif ENCENDIDO_RX.search(t):
        o["encendido"] = True
    m = TEMPERATURA_RX.search(t)
    if m:
        v = round(float(m.group(1).replace(",", ".")))
        o["temperatura"] = v if 10 <= v <= 35 else None
    m = BRILLO_RX.search(t)
    if m and int(m.group(1)) <= 100:
        o["brillo"] = int(m.group(1))
    return o


def firmar(clave, *partes):
    """HMAC-SHA256 de «v1\\n» + las partes separadas por saltos de línea, en hexadecimal (igual que casaFirma_)."""
    msg = "\n".join(["v1"] + [str(p) for p in partes]).encode("utf-8")
    return hmac.new(str(clave).encode("utf-8"), msg, hashlib.sha256).hexdigest()


def resultado_de(texto, html):
    """(resultado, respuesta corta) a partir de lo que devolvió el Asistente."""
    t = _texto_de(texto, html)
    if not t:
        return "sin_confirmar", ""
    if NO_PUDO_RX.search(t):
        return "no_cumplido", t
    if "?" in t or not HECHO_RX.search(t):
        return "sin_confirmar", t
    return "hecho", t


class Vistos:
    """Números de un solo uso ya vistos (en memoria: el servicio corre con una sola instancia como mucho)."""

    def __init__(self):
        self._d = {}
        self._l = threading.Lock()

    def usar(self, n, hasta):
        with self._l:
            ahora = time.time()
            for k in [k for k, v in self._d.items() if v < ahora]:
                del self._d[k]
            if n in self._d:
                return False
            self._d[n] = hasta
            return True


VISTOS = Vistos()


# ── Google Cloud: metadatos y Secret Manager (sin librerías, con la cuenta de servicio del puente) ──────────────────────
def _http(url, datos=None, cabeceras=None, metodo=None, tiempo=20):
    req = urllib.request.Request(url, data=datos, headers=cabeceras or {}, method=metodo)
    try:
        with urllib.request.urlopen(req, timeout=tiempo) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


_META = {}


def _metadato(ruta):
    if ruta not in _META or ruta.endswith("/token"):
        code, cuerpo = _http(METADATA + ruta, cabeceras={"Metadata-Flavor": "Google"}, tiempo=5)
        if code != 200:
            raise RuntimeError("metadatos " + str(code))
        _META[ruta] = cuerpo.decode("utf-8")
    return _META[ruta]


def _proyecto():
    return os.environ.get("CASA_PROYECTO") or _metadato("project/project-id")


def _acceso_gcp():
    return json.loads(_metadato("instance/service-accounts/default/token"))["access_token"]


def _sm(metodo, ruta, cuerpo=None):
    datos = json.dumps(cuerpo).encode("utf-8") if cuerpo is not None else None
    cab = {"Authorization": "Bearer " + _acceso_gcp(), "Content-Type": "application/json"}
    code, resp = _http(SM + ruta, datos, cab, metodo)
    try:
        return code, json.loads(resp.decode("utf-8") or "{}")
    except ValueError:
        return code, {}


def leer_secreto_remoto(nombre):
    code, j = _sm("GET", "projects/%s/secrets/%s/versions/latest:access" % (_proyecto(), nombre))
    if code != 200:
        return None
    return base64.b64decode(j.get("payload", {}).get("data", "")).decode("utf-8").strip() or None


def guardar_secreto_remoto(nombre, valor):
    """Agrega la versión nueva y destruye las anteriores: en Secret Manager queda solo la llave vigente."""
    base = "projects/%s/secrets/%s" % (_proyecto(), nombre)
    code, j = _sm("POST", base + ":addVersion", {"payload": {"data": base64.b64encode(valor.encode("utf-8")).decode("ascii")}})
    if code != 200:
        raise RuntimeError("Secret Manager " + str(code))
    nueva = j.get("name", "")
    code, lista = _sm("GET", base + "/versions?filter=state:ENABLED")
    for v in (lista.get("versions") or []) if code == 200 else []:
        if v.get("name") and v["name"] != nueva:
            _sm("POST", v["name"] + ":destroy", {})


_CACHE = {}
_CACHE_L = threading.Lock()


def secreto(clave):
    nombre = SECRETOS[clave]
    with _CACHE_L:
        v = _CACHE.get(nombre)
        if v and v[1] > time.time():
            return v[0]
    valor = leer_secreto_remoto(nombre)
    with _CACHE_L:
        _CACHE[nombre] = (valor, time.time() + SECRETO_CACHE_S)
    return valor


def olvidar_secretos():
    with _CACHE_L:
        _CACHE.clear()


def guardar_refresh(valor):
    guardar_secreto_remoto(SECRETOS["refresh"], valor)
    olvidar_secretos()


def cliente_oauth():
    """(client_id, client_secret) del JSON que se descarga de la consola («web», «installed» o plano)."""
    crudo = secreto("cliente")
    if not crudo:
        return None
    try:
        j = json.loads(crudo)
    except ValueError:
        return None
    j = j.get("web") or j.get("installed") or j
    cid, cs = j.get("client_id"), j.get("client_secret")
    return (cid, cs) if cid and cs else None


# ── Google OAuth y el Asistente ────────────────────────────────────────────────────────────────────────────────────────
def _form(url, campos):
    code, cuerpo = _http(url, urllib.parse.urlencode(campos).encode("ascii"), {"Content-Type": "application/x-www-form-urlencoded"}, "POST")
    try:
        return code, json.loads(cuerpo.decode("utf-8") or "{}")
    except ValueError:
        return code, {}


def renovar_acceso():
    """(access_token, error). Solo renueva el acceso con la llave de la casa: no le dice nada al Asistente."""
    cli, rt = cliente_oauth(), secreto("refresh")
    if not cli:
        return None, "falta_cliente"
    if not rt:
        return None, "sin_autorizar"
    code, j = _form(TOKEN_URI, {"client_id": cli[0], "client_secret": cli[1], "refresh_token": rt, "grant_type": "refresh_token"})
    if code == 200 and j.get("access_token"):
        if ALCANCE_ASISTENTE not in str(j.get("scope", ALCANCE_ASISTENTE)):
            return None, "sin_alcance"
        return j["access_token"], ""
    return None, "llave_vencida" if j.get("error") == "invalid_grant" else "google_" + str(code)


def asistente(frase, acceso):
    """Le escribe la frase al Asistente con display=True y devuelve (texto, html). La librería se carga solo aquí."""
    import google.oauth2.credentials
    from gassist_text import TextAssistant

    cli = cliente_oauth()
    cred = google.oauth2.credentials.Credentials(token=acceso, refresh_token=secreto("refresh"), token_uri=TOKEN_URI,
                                                 client_id=cli[0], client_secret=cli[1], scopes=[ALCANCE_ASISTENTE])
    with TextAssistant(cred, language_code=IDIOMA, display=True, deadline_sec=40) as a:
        texto, html, _ = a.assist(frase)
    return texto or "", (html or b"").decode("utf-8", "replace") if isinstance(html, bytes) else (html or "")


def _b64url_json(parte):
    try:
        return json.loads(base64.urlsafe_b64decode(parte + "=" * (-len(parte) % 4)).decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        return {}


# ── Firmas del Hub ─────────────────────────────────────────────────────────────────────────────────────────────────────
def firma_valida(cuerpo, *partes):
    """El pedido trae una firma del Hub sobre esas partes, su hora está dentro de la ventana y su número no se usó."""
    token = secreto("token")
    ts, nonce, f = cuerpo.get("ts"), str(cuerpo.get("nonce", "")), str(cuerpo.get("firma", ""))
    if not token or not isinstance(ts, int) or not NONCE_RX.match(nonce) or not FIRMA_RX.match(f):
        return "firma"
    if abs(time.time() - ts) > VENTANA_S:
        return "hora"
    if not hmac.compare_digest(firmar(token, *partes), f):
        return "firma"
    if not VISTOS.usar(nonce, time.time() + 2 * VENTANA_S):
        return "repetido"
    return ""


def permiso_valido(p, etiqueta, gastar=False):
    """«ts.nonce.firma» firmado por el Hub (o por este puente para el estado de OAuth), dentro de los 15 min."""
    token = secreto("token")
    partes = str(p or "").split(".")
    if not token or len(partes) != 3 or not partes[0].isdigit() or not NONCE_RX.match(partes[1]) or not FIRMA_RX.match(partes[2]):
        return False
    ts = int(partes[0])
    if abs(time.time() - ts) > PERMISO_S:
        return False
    if not hmac.compare_digest(firmar(token, etiqueta, ts, partes[1]), partes[2]):
        return False
    return VISTOS.usar(etiqueta + ":" + partes[1], time.time() + 2 * PERMISO_S) if gastar else True


# ── El servidor ────────────────────────────────────────────────────────────────────────────────────────────────────────
def registrar(**campos):
    print(json.dumps(dict(campos, t=int(time.time())), ensure_ascii=False), file=sys.stdout, flush=True)


def pagina(titulo, texto):
    return ("<!doctype html><html lang=\"es\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"
            "<title>%s</title><style>body{margin:0;background:#FAF8F6;color:#3E3F3F;font:16px/1.6 system-ui,sans-serif}"
            "main{max-width:560px;margin:0 auto;padding:48px 16px}h1{font:400 32px/1.1 Georgia,serif;margin:0 0 16px}</style></head>"
            "<body><main><h1>%s</h1><p>%s</p></main></body></html>") % (htmllib.escape(titulo), htmllib.escape(titulo), htmllib.escape(texto))


class Puente(BaseHTTPRequestHandler):
    server_version = "puente-casa"
    sys_version = ""

    def log_message(self, *a):
        pass

    def _json(self, code, obj):
        b = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def _html(self, code, titulo, texto):
        b = pagina(titulo, texto).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def _base(self):
        host = str(self.headers.get("Host", "")).split(":")[0].lower()
        return "https://" + host if SERVICIO_RX.match(host) else (os.environ.get("CASA_URL") or "")

    def _cuerpo(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0 or n > CUERPO_MAX:
            return None
        try:
            j = json.loads(self.rfile.read(n).decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            return None
        return j if isinstance(j, dict) else None

    def do_GET(self):
        u = urllib.parse.urlsplit(self.path)
        q = dict(urllib.parse.parse_qsl(u.query))
        if u.path == "/":
            return self._json(200, {"ok": True, "servicio": "puente-casa", "version": VERSION})
        if u.path == "/autorizar":
            return self._autorizar(q)
        if u.path == "/autorizar/vuelta":
            return self._vuelta(q)
        return self._json(404, {"ok": False, "error": "ruta"})

    def do_POST(self):
        u = urllib.parse.urlsplit(self.path)
        b = self._cuerpo()
        if b is None:
            return self._json(400, {"ok": False, "error": "cuerpo"})
        if u.path == "/comando":
            return self._comando(b)
        if u.path == "/vida":
            return self._vida(b)
        if u.path == "/estado":
            return self._estado(b)
        return self._json(404, {"ok": False, "error": "ruta"})

    def _comando(self, b):
        cid, sala, frase = b.get("comando_id"), b.get("sala", ""), b.get("frase")
        if not isinstance(cid, str) or not ID_RX.match(cid) or not isinstance(sala, str) or not SALA_RX.match(sala) or not isinstance(frase, str):
            return self._json(400, {"ok": False, "error": "campos"})
        mal = firma_valida(b, "comando", b.get("ts"), b.get("nonce"), cid, sala, frase)
        if mal:
            registrar(ruta="comando", comando_id=cid, rechazo=mal)
            return self._json(409 if mal == "repetido" else 401, {"ok": False, "error": mal})
        motivo = frase_motivo(frase)
        if motivo:
            registrar(ruta="comando", comando_id=cid, rechazo="frase_" + motivo)
            return self._json(400, {"ok": False, "error": "frase_no_permitida", "motivo": motivo})
        acceso, error = renovar_acceso()
        if not acceso:
            registrar(ruta="comando", comando_id=cid, rechazo=error)
            return self._json(503, {"ok": False, "error": error})
        try:
            texto, html = asistente(frase, acceso)
        except Exception as e:  # noqa: BLE001 — el error del Asistente se devuelve al Hub, sin la llave
            registrar(ruta="comando", comando_id=cid, error=type(e).__name__)
            return self._json(502, {"ok": False, "error": "asistente", "detalle": type(e).__name__})
        res, resp = resultado_de(texto, html)
        registrar(ruta="comando", comando_id=cid, resultado=res)
        return self._json(200, {"ok": True, "comando_id": cid, "resultado": res, "respuesta": resp})

    def _vida(self, b):
        mal = firma_valida(b, "vida", b.get("ts"), b.get("nonce"))
        if mal:
            return self._json(409 if mal == "repetido" else 401, {"ok": False, "error": mal})
        acceso, error = renovar_acceso()
        registrar(ruta="vida", autorizado=bool(acceso), error=error)
        return self._json(200, {"ok": True, "autorizado": bool(acceso), "error": error})

    def _estado(self, b):
        l = b.get("preguntas")
        if not isinstance(l, list) or not 1 <= len(l) <= PREGUNTAS_MAX or not all(isinstance(x, dict) for x in l):
            return self._json(400, {"ok": False, "error": "campos"})
        partes = []
        for x in l:
            cid, nombre, preg = x.get("id"), x.get("nombre"), x.get("pregunta")
            if not isinstance(cid, str) or not ID_RX.match(cid) or not isinstance(preg, str) or not isinstance(nombre, str):
                return self._json(400, {"ok": False, "error": "campos"})
            partes += [cid, nombre, preg]
        mal = firma_valida(b, "consulta", b.get("ts"), b.get("nonce"), *partes)
        if mal:
            registrar(ruta="estado", rechazo=mal)
            return self._json(409 if mal == "repetido" else 401, {"ok": False, "error": mal})
        frases = [pregunta_de(x["pregunta"], x["nombre"]) for x in l]
        if not all(frases):
            registrar(ruta="estado", rechazo="pregunta")
            return self._json(400, {"ok": False, "error": "pregunta_no_permitida"})
        acceso, error = renovar_acceso()
        if not acceso:
            registrar(ruta="estado", rechazo=error)
            return self._json(503, {"ok": False, "error": error})
        respuestas = []
        for x, frase in zip(l, frases):
            try:
                texto, html = asistente(frase, acceso)
                respuestas.append(dict(estado_de(texto, html), id=x["id"]))
            except Exception as e:  # noqa: BLE001 — una pregunta que falla no tumba las demás
                respuestas.append({"id": x["id"], "encendido": None, "temperatura": None, "brillo": None, "respuesta": "", "error": type(e).__name__})
        registrar(ruta="estado", ids=[x["id"] for x in l], sabidos=sum(1 for r in respuestas if r.get("encendido") is not None))
        return self._json(200, {"ok": True, "respuestas": respuestas})

    def _autorizar(self, q):
        base = self._base()
        if not base or not permiso_valido(q.get("p"), "autorizar", gastar=True):
            return self._html(403, "Enlace vencido", "Este enlace ya no sirve. Ábrelo otra vez desde la app de Alma: Ajustes → Casa → «Autorizar con la cuenta de la casa».")
        cli = cliente_oauth()
        if not cli:
            return self._html(503, "Falta el cliente de Google", "Todavía no está el cliente OAuth en Secret Manager (casa-oauth-cliente). Sigue el paso de la guía y vuelve a intentarlo.")
        ts, nonce = int(time.time()), secrets.token_hex(16)
        estado = "%d.%s.%s" % (ts, nonce, firmar(secreto("token"), "estado", ts, nonce))
        url = AUTH_URI + "?" + urllib.parse.urlencode({
            "client_id": cli[0], "redirect_uri": base + "/autorizar/vuelta", "response_type": "code", "scope": " ".join(ALCANCES),
            "access_type": "offline", "prompt": "consent select_account", "include_granted_scopes": "false", "state": estado})
        self.send_response(302)
        self.send_header("Location", url)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()

    def _vuelta(self, q):
        base = self._base()
        if not base or not permiso_valido(q.get("state"), "estado", gastar=True):
            return self._html(403, "Enlace vencido", "Este permiso ya se usó o venció. Vuelve a empezar desde la app de Alma: Ajustes → Casa.")
        if q.get("error") or not q.get("code"):
            return self._html(400, "Sin permiso", "Google no dio el permiso. Vuelve a empezar desde la app de Alma y elige la cuenta de la casa.")
        cli = cliente_oauth()
        if not cli:
            return self._html(503, "Falta el cliente de Google", "Todavía no está el cliente OAuth en Secret Manager (casa-oauth-cliente).")
        code, j = _form(TOKEN_URI, {"code": q["code"], "client_id": cli[0], "client_secret": cli[1], "redirect_uri": base + "/autorizar/vuelta", "grant_type": "authorization_code"})
        if code != 200 or ALCANCE_ASISTENTE not in str(j.get("scope", "")):
            registrar(ruta="autorizar", ok=False, codigo=code)
            return self._html(400, "No quedó autorizado", "Google no dio el permiso del Asistente. Vuelve a empezar y deja marcada la casilla del Asistente de Google.")
        if not j.get("refresh_token"):
            return self._html(400, "Falta la llave", "Google no entregó la llave. Quita el acceso de esta app en la cuenta de la casa (myaccount.google.com → Seguridad → Apps con acceso) y vuelve a autorizar.")
        guardar_refresh(j["refresh_token"])
        cuenta = str(_b64url_json(str(j.get("id_token", "")).split(".")[1] if j.get("id_token", "").count(".") == 2 else "").get("email", "") or "la cuenta elegida")
        registrar(ruta="autorizar", ok=True)
        return self._html(200, "Listo", "La casa quedó autorizada con " + cuenta + ". Vuelve a la app de Alma y toca «Probar la llave» en Ajustes → Casa.")


def servidor(puerto, host="0.0.0.0"):
    return ThreadingHTTPServer((host, puerto), Puente)


if __name__ == "__main__":
    servidor(int(os.environ.get("PORT", "8080"))).serve_forever()
