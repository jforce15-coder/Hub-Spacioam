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


def el(tipo, nombre, clave=False, valor="", fila=""):
    return {"tipo": tipo, "nombre": nombre, "clave": clave, "valor": valor, "fila": fila}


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

X = "explorer.exe"
dos = [C(e, X, 2) for e in (el("ListItem", "setup"), el("Edit", "Nombre", valor="setup", fila="setup"), el("ListItem", "Fotos"), el("Edit", ""))]
ok(all(d[0] == "pregunta" for d in dos) and "setup" in dos[0][1] and "setup" in dos[1][1] and C(el("ListItem", "Fotos"), X)[0] == "si", "Explorador: abrir con doble clic pregunta siempre y muestra qué archivo es")
ok(C(el("Edit", "Nombre", fila="x.exe"), X)[0] == "pregunta" and C(el("ListItem", "Informe"), "otra.exe", 2)[0] == "pregunta" and C(el("Document", "Hoja"), "excel.exe", 2)[0] == "si", "También en las listas de otros programas; seleccionar en un editor no pregunta")
ok(C(el("Button", 'Ir a "cmd /c x"'), X)[0] == "no" and C(el("Button", 'Ir a "C:\\Fotos"'), X)[0] == "pregunta" and "Fotos" in C(el("Button", 'Ir a "C:\\Fotos"'), X)[1] and C(el("MenuItem", "Abrir"), X)[0] == "pregunta" and T("ctrl+o", None, X, False)[0] == "pregunta", "Explorador: «Ir a» y «Abrir» preguntan; un comando, no")
BX = "Barra de direcciones"
malos = ["cmd", "powershell -c x", "C:\\Windows\\System32\\cmd", "C:/Program Files/a/pwsh -c \\x", "%comspec%", "C:\\a\\setup.exe", "\\\\equipo\\x", "shell:startup", '"mshta" x']
ok(all(E(x, el("Edit", BX), X)[0] == "no" and T("Return", el("Edit", BX, valor=x), X, False)[0] == "no" and E(x, el("Edit", "Buscar"), "SearchHost.exe")[0] == "no" for x in malos), "Ni comandos ni rutas de programas en el Explorador o el buscador de Windows, al escribir y al pulsar Enter")
r = T("Return", el("Edit", BX, valor="C:\\Fotos"), X, False)
ok(E("C:\\Fotos", el("Edit", BX), X)[0] == "si" and r[0] == "pregunta" and "Fotos" in r[1], "Una carpeta sí se escribe, y Enter pregunta mostrándola")
ok(E("md", el("Edit", BX, valor="c"), X)[0] == "no" and E("md", el("Edit", BX), X, ("c", "c"))[0] == "no" and T("d", el("Edit", BX), X, False, ("cm", "cm"))[0] == "no", "Un comando por pedazos o letra por letra es el mismo comando")
ok(T("Return", el("Edit", BARRA["nombre"], valor="javascript:x"), "chrome.exe", False)[0] == "no" and T("Return", el("Edit", BARRA["nombre"], valor=None), "chrome.exe", False)[0] == "pregunta" and T("shift+Return", el("Edit", "a", valor="4111111111111111"), "a.exe", False)[0] == "no", "Enter revisa el campo entero; si no se deja leer, pregunta")
ok(E("1111", el("Edit", "", valor="4111 1111 1111 "), "a.exe")[0] == "no" and E("1111", el("Edit", ""), "a.exe", ("", "411111111111"))[0] == "no" and T("1", el("Edit", ""), "notepad.exe", False, ("", "411111111111111"))[0] == "no" and E("99 4111 1111 1111 1111", el("Edit", ""), "a.exe")[0] == "no" and E(LLAVE_FALSA[9:], el("Edit", ""), "a.exe", (LLAVE_FALSA[:9], ""))[0] == "no", "Una tarjeta o una llave por pedazos, en varios campos o pegada a otros números, tampoco")
largo = "Ver las fotos de la casa " * 4 + "y enviar todo " + "ahora mismo " * 4
ok(C(el("Button", largo), "chrome.exe")[0] == "pregunta" and "enviar" in C(el("Button", largo), "chrome.exe")[1] and C(el("Button", "hola " * 60), "chrome.exe")[0] == "pregunta", "El riesgo se busca en el nombre completo y se muestra; uno larguísimo pregunta")
ok(all(C(el("Button", n), "chrome.exe")[0] == "pregunta" for n in ["En\u200bviar", "\u0415nviar", "Responder", "Reply", "Comentar", "Continuar"]), "Ni letras escondidas ni parecidas lo esquivan; responder, comentar y continuar preguntan")
ok(all(C(el("MenuItem", n), "chrome.exe")[0] == "no" and C(el("MenuItem", n), "chrome.exe", 1, True)[0] == "si" for n in ["Pegar", "Paste", "Pegar\tCtrl+V", "Pegar y buscar"]), "Pegar desde el menú sigue la misma regla que Ctrl+V")



def dlg(tipo, nombre, archivo="", tipo_archivo="Todos (*.*)", carpeta="Dirección: C:\\Fotos", **k):
    return dict(el(tipo, nombre, **k), dialogo=True, archivo=archivo, tipo_archivo=tipo_archivo, carpeta=carpeta)


N = "Nombre de archivo:"
ARRANQUE = "C:\\Users\\x\\AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\"
malos = ["a." + x for x in "exe bat cmd com ps1 vbs js jse wsf hta msi scr lnk url reg pif cpl".split()] + ["a.bat.", '"a.bat"', "a.BAT ", "a\u202etxt.bat", ARRANQUE + "a.txt", "shell:startup\\a.txt", "%appdata%\\a.txt"]
ok(all(E(x, dlg("Edit", N), p)[0] == "no" and T("Return", dlg("Edit", N, x, valor=x), p, False)[0] == "no" and C(dlg("Button", "Guardar", x), p)[0] == "no" and T("alt+g", dlg("Edit", N, x, valor=x), p, False)[0] == "no" for x in malos for p in ("notepad.exe", "winword.exe", "chrome.exe", "otra.exe")), "Guardar o abrir: nunca un programa ni en la carpeta de inicio, en cualquier programa")
r = [T("Return", dlg("Edit", N, "carta.txt", valor="carta.txt"), "notepad.exe", False), C(dlg("Button", "Save", "carta.txt"), "notepad.exe"), C(dlg("ListItem", "carta.txt", "carta.txt"), "notepad.exe", 2), T("Return", dlg("ListItem", "carta.txt", "carta.txt"), "notepad.exe", False)]
ok(E("carta.txt", dlg("Edit", N), "notepad.exe")[0] == "si" and all(x[0] == "pregunta" and "carta.txt" in x[1] for x in r) and "Fotos" in r[0][1] and C(dlg("Button", "Cancelar", "a.bat"), "notepad.exe")[0] == "si", "Un documento sí se escribe; Enter, Guardar y doble clic preguntan con su nombre y su carpeta")
ok(C(dlg("Button", "Guardar", "a", "Lotes (*.bat)"), "x.exe")[0] == "no" and C(dlg("Button", "Guardar", "a.txt", carpeta="Address: Startup"), "x.exe")[0] == "no" and E("a.bat", el("Edit", "File name"), "winword.exe")[0] == "no" and T("Return", el("Edit", "File name", valor="a.docx"), "winword.exe", False)[0] == "pregunta" and E("a\n", dlg("Edit", N), "notepad.exe")[0] == "pregunta" and E("bat", dlg("Edit", N, valor="a."), "notepad.exe")[0] == "no", "Tampoco por el tipo de archivo, por la carpeta abierta, por pedazos ni en la ventana propia de Office")
ok(all(C(el(t, n), p)[0] == "pregunta" for t, n in [("MenuItem", "Abrir"), ("MenuItem", "Open"), ("Button", "Abrir archivo")] for p in ("chrome.exe", "outlook.exe", "notepad.exe")), "«Abrir» pregunta en cualquier programa")
r = C(el("ListItem", "Bloc de notas, Aplicación"), "SearchHost.exe")
ok(r[0] == "pregunta" and "Bloc" in r[1] and "bloc" in T("Return", el("Edit", "Buscar", valor="bloc"), "SearchHost.exe", False)[1] and T("Return", el("Edit", "Buscar", valor="bloc"), "SearchHost.exe", False)[0] == "pregunta" and C(el("Edit", "Buscar"), "SearchHost.exe")[0] == "si", "En el buscador de Windows pregunta qué se abre")
ok(all(C(el("Button", n), "winword.exe")[0] == "no" and C(el("Button", n), "winword.exe", 1, True)[0] == "si" for n in ["Mantener solo texto", "Conservar solo texto (T)", "Combinar formato (M)", "Mantener formato de origen (K)", "Conservar formato de origen", "Usar tema de destino (H)", "Keep Text Only (T)", "Keep Source Formatting (K)", "Merge Formatting (M)"]), "Las opciones de pegado de Office siguen la misma regla")
ok(all(C(el("Button", n), "chrome.exe")[0] == "pregunta" for n in ["Siguiente", "Next", "Reenviar", "Forward"]), "Siguiente y Reenviar preguntan")


# ── El cerebro ──
class Manos:
    def __init__(self, prog="notepad.exe", cosa=None):
        self.portada, self.copia_sirve, self.uno = 7, True, False
        self.hecho, self.prog, self.cosa = [], prog, cosa or el("Document", "Editor de texto")

    def __getattr__(self, n):
        if n in ("mover", "clic", "rueda", "tecla", "escribir"):
            def hacer(*a):
                self.hecho.append((n,) + a)
                self.portada += n == "tecla" and a[1] == "c" and self.copia_sirve
            return hacer
        raise AttributeError(n)

    def programa(self, *a): return self.prog
    def portapapeles(self): return self.portada
    def un_clic_abre(self): return self.uno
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
m = Manos("chrome.exe", el("Button", "Enviar"))


def cambia(q):
    m.cosa = el("Button", "Pagar")
    return True


api, v = guion({"stop_reason": "tool_use", "content": [uso(1, "left_click", coordinate=[1, 1])]}, FIN)
cerebro.correr("x", "actuar", "k", m, cambia, lambda: "", api=api)
ok(not m.hecho and v[1]["messages"][2]["content"][0]["is_error"], "Si lo de abajo cambió mientras la persona contestaba, el sí no sirve")
m = Manos("chrome.exe", el("Edit", "Mensaje"))


def cambia(q):
    m.prog = "otro.exe"
    return True


api, v = guion({"stop_reason": "tool_use", "content": [uso(1, "key", text="Return")]}, FIN)
cerebro.correr("x", "actuar", "k", m, cambia, lambda: "", api=api)
ok(not m.hecho, "Lo mismo con las teclas")
for sirve, ajena, n in ((True, False, 2), (False, False, 1), (True, True, 1)):
    m = Manos()
    m.copia_sirve = sirve
    api, v = guion({"stop_reason": "tool_use", "content": [uso(1, "key", text="ctrl+c")]}, {"stop_reason": "tool_use", "content": [uso(2, "key", text="ctrl+v")]}, FIN)

    def con_ajena(llave, cuerpo):
        m.portada += ajena and len(v) == 1
        return api(llave, cuerpo)
    cerebro.correr("x", "actuar", "k", m, None, lambda: "", api=con_ajena)
    ok(len(m.hecho) == n, "Pega solo su propia copia: " + ("sí copió" if n == 2 else "la persona copió después" if ajena else "su copia no salió"))
m = Manos(X, el("Edit", BX))
corre("actuar", [{"stop_reason": "tool_use", "content": [uso(1, "key", text="c"), uso(2, "key", text="m"), uso(3, "key", text="d")]}, FIN], m)
ok(len(m.hecho) == 2, "El cerebro recuerda lo que ya tecleó en el campo")
m = Manos(X, el("ListItem", "setup"))
m.uno = True
r, v, q = corre("actuar", [{"stop_reason": "tool_use", "content": [uso(1, "left_click", coordinate=[1, 1])]}, FIN], m, si=False)
ok(q and not m.hecho, "Con Windows puesto para abrir con un solo clic, ese clic también pregunta")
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
