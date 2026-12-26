"""Pruebas de reglas.py y cerebro.py (instalar/windows/puente) con dobles: sin Windows, sin red y sin gastar.
Las corre .github/windows-ia-local.js. Decisión 214 (docs/decisiones/214-alma-usa-tu-computadora.md)."""
import json
import os
import sys
sys.dont_write_bytecode = True
RAIZ = sys.argv[1]
sys.path.insert(0, os.path.join(RAIZ, "instalar", "windows", "puente"))
import cerebro  # noqa: E402
import reglas  # noqa: E402

mal = 0


def ok(c, m):
    global mal
    print(("✓ " if c else "::error::") + m)
    mal += not c


def el(tipo, nombre, clave=False):
    return {"tipo": tipo, "nombre": nombre, "clave": clave}


# ── Las reglas ──
LLAVE_FALSA = "sk-" + "ant-" + "prueba" * 4      # inventada y armada por partes, como en .github/mac-ia-local.js
C, E, T = reglas.clic, reglas.escribir, reglas.tecla
riesgo = ["Enviar", "Send", "Pagar ahora", "Comprar", "Eliminar", "Delete", "Vaciar papelera", "Publicar", "Confirmar reserva", "Aceptar", "Sí", "OK", "Instalar", "Transferir", "Place order", "ENVÍO"]
ok(all(C(el("Button", n), "chrome.exe")[0] == "pregunta" for n in riesgo), "Lo que envía, paga, compra, borra, publica o acepta pregunta antes de tocarse")
ok(all(C(el(t, n), "chrome.exe")[0] == "si" for t, n in [("Button", "Nueva pestaña"), ("MenuItem", "Archivo"), ("ListItem", "Información"), ("Edit", "Buscar"), ("Hyperlink", "Horarios")]), "Lo de todos los días no pregunta")
ok(C(None, "chrome.exe")[0] == "pregunta" and C(el("Pane", "Chrome"), "chrome.exe")[0] == "pregunta" and C(el("Button", ""), "x.exe")[0] == "pregunta" and C(el("Button", "Ver"), "")[0] == "pregunta", "Lo que no se alcanza a leer, pregunta")
ok(all(C(el("Edit", "x"), p)[0] == "no" and E("dir", el("Edit", ""), p)[0] == "no" and T("a", None, p, False)[0] == "no" for p in ["cmd.exe", "WindowsTerminal.exe", "regedit.exe", "1Password.exe", "powershell.exe"]), "Consolas, herramientas del sistema y contraseñas: no, ni con el sí")
ok(E("hola", el("Edit", "Clave", True), "chrome.exe")[0] == "no" and T("a", el("Edit", "", True), "chrome.exe", False)[0] == "no", "En un campo de contraseña no se escribe")
ok(E("4111 1111 1111 1111", el("Edit", ""), "a.exe")[0] == "no" and E(LLAVE_FALSA, el("Edit", ""), "a.exe")[0] == "no" and E("Llega el 14 de enero, 2 noches, 502 5555 1234", el("Edit", ""), "a.exe")[0] == "si", "Tarjetas y llaves no se escriben; lo demás sí")
ok(E("hola\n", el("Edit", "Mensaje"), "whatsapp.exe")[0] == "pregunta" and E("a\nb", el("Document", "Editor de texto"), "notepad.exe")[0] == "si" and E("hola", None, "a.exe")[0] == "pregunta", "Un salto de línea en un chat cuenta como Enter (envía): pregunta")
ok(E("hola\t ", el("Edit", "Nombre"), "chrome.exe")[0] == "pregunta" and C(el("ListItem", "factura.pdf.exe"), "explorer.exe")[0] == "pregunta" and C(el("ListItem", "factura.pdf"), "explorer.exe")[0] == "si", "Saltar de campo escribiendo y abrir un programa preguntan")
BARRA = el("Edit", "Barra de direcciones y de búsqueda")
ok(all(E(x, BARRA, "chrome.exe")[0] == "no" for x in ["javascript:alert(1)", " file:///c:/x.exe", "data:text/html,x", "ms-settings:", "\\\\equipo\\x"]) and all(E(x, BARRA, "chrome.exe")[0] == "si" for x in ["https://museo.org.gt", "data science cursos"]), "En la barra de direcciones solo va internet normal")
ok(T("Return", el("Edit", "Escribe un mensaje"), "chrome.exe", False)[0] == "pregunta" and T("Return", el("Edit", "Barra de direcciones y de búsqueda"), "chrome.exe", False)[0] == "si" and T("Return", el("Button", "Pagar"), "chrome.exe", False)[0] == "pregunta", "Enter pregunta, menos en la barra de direcciones o de búsqueda")
ok(T("super+r", None, "explorer.exe", False)[0] == "no" and T("super+x", None, "explorer.exe", False)[0] == "no" and T("super+l", None, "explorer.exe", False)[0] == "no" and T("super", None, "explorer.exe", False)[0] == "si", "Win+R, Win+X y Win+L no; la tecla Windows sola sí")
ok(T("ctrl+v", el("Edit", ""), "a.exe", False)[0] == "no" and T("ctrl+v", el("Edit", ""), "a.exe", True)[0] == "si", "No pega lo que la persona tenía copiado")
ok(all(T(k, el("Edit", ""), "outlook.exe", False)[0] == "pregunta" for k in ["ctrl+Return", "alt+s", "alt+F4", "ctrl+d", "shift+Delete", "F12"]) and T("Delete", el("ListItem", "foto.jpg"), "explorer.exe", False)[0] == "pregunta", "Los atajos que envían, cierran o borran preguntan")
ok(reglas.teclas("ctrl++") == (("ctrl",), "+") and reglas.teclas("ctrl+a+b") is None and reglas.teclas("ctrl+zzz") is None and reglas.teclas("") is None, "Una tecla que no se entiende no se aprieta")


# ── El cerebro ──
class Manos:
    def __init__(self, prog="notepad.exe", cosa=None):
        self.hecho, self.prog, self.cosa = [], prog, cosa or el("Document", "Editor de texto")

    def __getattr__(self, n):
        if n in ("mover", "clic", "rueda", "tecla", "escribir"):
            return lambda *a: self.hecho.append((n,) + a)
        raise AttributeError(n)

    def programa(self, *a): return self.prog
    def elemento(self, x, y): return self.cosa
    def foco(self): return self.cosa
    def foto(self): return "UE5H"
    def acercar(self, r): return "UE5H"
    def cursor(self): return 1, 2
    def cursor_real(self): return 1, 2
    def punto(self, p): return p[0] * 2, p[1] * 2


def uso(i, nombre, **d):
    return {"type": "tool_use", "id": "t%d" % i, "name": nombre, "toolset_name": "computer", "input": d}


def guion(*turnos):
    vistos = []

    def api(llave, cuerpo):
        vistos.append(json.loads(json.dumps(cuerpo)))
        return turnos[len(vistos) - 1] if len(vistos) <= len(turnos) else {"stop_reason": "tool_use", "content": [uso(99, "screenshot")]}
    return api, vistos


def corre(modo, turnos, manos, si=True, parar=lambda: ""):
    pedidas = []
    api, v = guion(*turnos)
    r = cerebro.correr("Escribe hola", modo, "k", manos, lambda q: pedidas.append(q) or si, parar, api=api)
    return r, v, pedidas


FIN = {"stop_reason": "end_turn", "content": [{"type": "text", "text": "Quedó escrito."}]}
pensar = {"type": "thinking", "thinking": "", "signature": "firma"}
m = Manos()
r, v, q = corre("actuar", [{"stop_reason": "tool_use", "content": [pensar, uso(1, "screenshot"), uso(2, "left_click", coordinate=[10, 20]), uso(3, "type", text="hola")]}, FIN], m)
ok(r == (True, "Terminó.", "Quedó escrito.") and m.hecho == [("clic", 20, 40, "left", 1, ()), ("escribir", "hola")] and not q, "Mira, toca y escribe en orden, con el punto de la foto pasado a la pantalla")
res = v[1]["messages"][2]["content"]
ok(v[1]["messages"][1]["content"][0] == pensar and [x["tool_use_id"] for x in res] == ["t1", "t2", "t3"] and all(x["toolset_name"] == "computer" for x in res) and res[0]["content"][0]["type"] == "image", "El historial vuelve tal cual y cada paso tiene su resultado")
m = Manos()
r, v, q = corre("prueba", [{"stop_reason": "tool_use", "content": [uso(1, "screenshot"), uso(2, "left_click", coordinate=[1, 1]), uso(3, "type", text="x")]}, FIN], m)
cfg = v[0]["tools"][0]["configs"]
ok(not m.hecho and v[1]["messages"][2]["content"][1]["is_error"] and all(cfg[n] == {"enabled": False} for n in cerebro.TOCAR + cerebro.APAGADAS), "En «prueba» no toca nada: el modelo no tiene esas herramientas y, si las pide, se niegan")
m = Manos("chrome.exe", el("Button", "Enviar"))
r, v, q = corre("actuar", [{"stop_reason": "tool_use", "content": [uso(1, "left_click", coordinate=[1, 1]), uso(2, "type", text="x")]}, FIN], m, si=False)
res = v[1]["messages"][2]["content"]
ok(not m.hecho and q == ["tocar «Enviar»"] and res[0]["is_error"] and res[1]["content"] == cerebro.CORTADO and res[1]["is_error"], "Si la persona dice que no a «Enviar», no se toca y lo que seguía tampoco")
m = Manos("chrome.exe", el("Button", "Enviar"))
corre("actuar", [{"stop_reason": "tool_use", "content": [uso(1, "left_click", coordinate=[1, 1])]}, FIN], m, si=True)
ok(len(m.hecho) == 1, "Con el sí en su pantalla, sí")
m = Manos()
r, v, q = corre("actuar", [{"stop_reason": "tool_use", "content": [uso(1, "type", text="a"), uso(2, "type", text="b")]}], m, parar=lambda: "Tocaste Parar: paré." if len(m.hecho) else "")
ok(r[0] is False and "Parar" in r[1] and m.hecho == [("escribir", "a")] and "1 paso" in r[2], "Parar corta entre un paso y otro, y dice cuánto alcanzó a hacer")
r, v, q = corre("actuar", [], Manos())
ok(r[0] is False and "demasiados" in r[1] and len(v) == cerebro.VUELTAS["actuar"], "Tope de pasos")
r, v, q = corre("actuar", [{"stop_reason": "refusal", "content": []}], Manos())
ok(r[0] is False and "no quiso" in r[1], "Si Claude se niega, se dice")
r, v, q = corre("actuar", [{"stop_reason": "max_tokens", "content": [{"type": "text", "text": "a medias"}]}], Manos())
ok(r[0] is False, "Una respuesta cortada no cuenta como terminada")
r, v, q = corre("prueba", [{"stop_reason": "tool_use", "content": [uso(1, "screenshot")]}, FIN], Manos("bitwarden.exe"))
ok(v[1]["messages"][2]["content"][0].get("is_error"), "Con el programa de contraseñas al frente no hay foto")
r, v, q = corre("actuar", [{"stop_reason": "tool_use", "content": [{"type": "tool_use", "id": "z", "name": "bash", "input": {}}, uso(2, "left_click_drag")]}, FIN], Manos())
ok(all(x["is_error"] for x in v[1]["messages"][2]["content"]), "Una herramienta que no existe se niega")
ok(cerebro.correr("x", "drive", "k", Manos(), None, None)[0] is False, "Solo «prueba» y «actuar»")
sys.exit(1 if mal else 0)
