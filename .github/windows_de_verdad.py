"""El puente de Windows en un Windows de verdad (workflow «Alma en Windows»), con un Claude y un Hub de mentira.
Decisión 214 (docs/decisiones/214-alma-usa-tu-computadora.md). No corre en Linux."""
import os
import subprocess
import sys
import threading
import time
PUENTE = os.path.join(os.environ["LOCALAPPDATA"], "Alma", "puente")
sys.path.insert(0, PUENTE)
import alma_windows as aw  # noqa: E402
import cerebro  # noqa: E402
import reglas  # noqa: E402
import manos_windows as mw  # noqa: E402
import win32api  # noqa: E402
import win32clipboard  # noqa: E402
import win32con  # noqa: E402
import win32gui  # noqa: E402

mal = 0
LARGO = "Hola, Alma: 100% {listo} (sí) + ñandú ^~ «fin» "


def ok(c, m):
    global mal
    print(("✓ " if c else "::error::") + m, flush=True)
    mal += not c


def portapapeles():
    win32clipboard.OpenClipboard()
    try:
        return win32clipboard.GetClipboardData(win32con.CF_UNICODETEXT)
    except TypeError:
        return ""
    finally:
        win32clipboard.CloseClipboard()


def ventana_de(programa, espera=20):
    fin = time.time() + espera
    while time.time() < fin:
        v = []
        win32gui.EnumWindows(lambda h, _: v.append(h) if win32gui.IsWindowVisible(h) and win32gui.GetWindowText(h) and mw._programa_de(h) == programa else None, None)
        if v:
            return v[0]
        time.sleep(0.5)
    return 0


def boton(titulo, cual, espera=15):
    """Toca con el mouse un botón de la ventana de Alma con ese título. cual: 0 el de más a la izquierda, -1 el de más a la derecha."""
    fin = time.time() + espera
    while time.time() < fin:
        h = win32gui.FindWindow("TkTopLevel", titulo) or win32gui.FindWindow(None, titulo)
        if h and win32gui.IsWindowVisible(h):
            time.sleep(0.7)
            hijos = []
            win32gui.EnumChildWindows(h, lambda c, _: hijos.append(c) if win32gui.GetClassName(c) == "Button" else None, None)
            if hijos:
                a, b, c, d = win32gui.GetWindowRect(sorted(hijos, key=lambda w: win32gui.GetWindowRect(w)[0])[cual])
                win32api.SetCursorPos(((a + c) // 2, (b + d) // 2))
                time.sleep(0.1)
                win32api.mouse_event(2, 0, 0, 0, 0)
                win32api.mouse_event(4, 0, 0, 0, 0)
                return True
        time.sleep(0.2)
    print("  no encontré el botón de", titulo, flush=True)
    return False


def uso(i, nombre, **d):
    return {"type": "tool_use", "id": "t%d" % i, "name": nombre, "toolset_name": "computer", "input": d}


def claude(*turnos):
    vistos = []

    def api(llave, cuerpo):
        vistos.append(cuerpo["messages"][-1]["content"])
        return turnos[len(vistos) - 1] if len(vistos) <= len(turnos) else {"stop_reason": "end_turn", "content": [{"type": "text", "text": "Listo."}]}
    return api, vistos


def usa(*pasos):
    return {"stop_reason": "tool_use", "content": list(pasos)}


# ── Llaves ──
aw.acomodar()
aw.guardar("PRUEBA", "a" * 64)
ok(aw.leer("PRUEBA") == "a" * 64, "Una llave se guarda en el Administrador de credenciales y se lee")
aw.borrar("PRUEBA")
ok(aw.leer("PRUEBA") == "", "Y se borra")
ok(aw.main(["llave-nueva"]) == 0 and len(portapapeles()) == 64 and portapapeles() == aw.leer(aw.PUENTE), "La llave del puente queda guardada y copiada, sin mostrarla")
aw.main(["vaciar-portapapeles"])
ok(portapapeles() == "", "El portapapeles queda vacío")
aw.guardar(aw.ANTHROPIC, "de-mentira")

# ── El Bloc de notas ──
bloc = subprocess.Popen(["notepad.exe"])
h = ventana_de("notepad.exe")
ok(bool(h), "El Bloc de notas abrió")
try:
    win32gui.SetForegroundWindow(h)
except Exception as e:
    print("  (no quedó al frente: %s)" % e)
win32gui.MoveWindow(h, 60, 120, 700, 420, True)
time.sleep(2)
m = mw.Manos()
ok(not mw.bloqueada() and len(m.foto()) > 1000, "Ve la pantalla (%d x %d)" % (m.ancho, m.alto))
cx, cy = int(400 * m.escala), int(380 * m.escala)
print("  en el centro del Bloc:", m.elemento(400, 380), m.programa(400, 380), flush=True)
ok(m.programa(400, 380) == "notepad.exe" and (m.elemento(400, 380) or {}).get("tipo") in ("Edit", "Document"), "Sabe qué hay debajo del mouse")
m.clic(400, 380, "left", 1, ())
ok((m.foco() or {}).get("tipo") in ("Edit", "Document"), "Sabe en qué campo se escribe: %s" % m.foco())
m.cerrar()

# ── La tarea entera: el Hub de mentira manda «prueba» y «actuar»; el puente de la Mac lleva el bucle ──
entregas, cola = [], []


def hub(cfg, cuerpo, timeout=40):
    if cuerpo["op"] == "tomar":
        return {"ok": True, "tarea": cola.pop(0) if cola else None, "espera": 1}
    if cuerpo["op"] == "entregar":
        entregas.append(cuerpo)
    return {"ok": True, "sigue": True}


def tarea(modo, *turnos):
    api, vistos = claude(*turnos)
    cerebro.correr.__defaults__ = (api,) + cerebro.correr.__defaults__[1:]
    cola.append({"id": "e1", "texto": "Escribe hola", "modo": modo})
    aw.puente.una_vuelta(cfg)
    print("  ", {k: entregas[-1][k] for k in ("ok", "resumen", "salida")}, [str(x.get("content"))[:90] for v in vistos[1:] for x in v], flush=True)
    return entregas[-1], vistos


aw.puente.hub = hub
cfg = aw.puente.leer_config()
e, v = tarea("prueba", usa(uso(1, "screenshot"), uso(2, "left_click", coordinate=[cx, cy]), uso(3, "type", text="x")))
ok(e["ok"] and v[1][1]["is_error"] and e["version"] == "1w", "«prueba»: mira y no toca")
e, v = tarea("actuar", usa(uso(1, "screenshot"), uso(2, "left_click", coordinate=[cx, cy]), uso(3, "type", text=LARGO * 3), uso(4, "key", text="ctrl+a"), uso(5, "key", text="ctrl+c")))
ok(e["ok"] and not any(x.get("is_error") for x in v[1]), "«actuar»: tocó, escribió y copió")
ok(portapapeles() == LARGO * 3, "Lo escrito es exacto, con tildes y signos")

m = mw.Manos()
ok((m.foco() or {}).get("valor", "").strip() == (LARGO * 3).strip(), "Lee el campo entero, no solo lo último")
seq = m.portapapeles()
m.tecla(("ctrl",), "c")
ok(m.portapapeles() != seq, "Nota cuando el portapapeles cambia")
print("  ¿un solo clic abre?", m.un_clic_abre())
m.cerrar()

# ── La ventana de guardar del Bloc de notas ──
win32gui.SetForegroundWindow(h)
m = mw.Manos()
m.tecla(("ctrl",), "s")
time.sleep(3)
f1 = m.foco()
print("  ", f1, m.programa(), flush=True)
ok(bool((f1 or {}).get("dialogo")) and reglas.enter(f1, m.programa())[0] == "pregunta" and ":" in f1["carpeta"] and f1["tipo_archivo"], "Reconoce la ventana de guardar, su carpeta y su tipo; Enter pregunta")
if (f1 or {}).get("dialogo"):
    m.tecla(("ctrl",), "a")
    m.escribir("carta.txt")
    f1 = m.foco()
    ok(reglas.enter(f1, m.programa())[0] == "pregunta" and "carta.txt" in reglas.enter(f1, m.programa())[1], "Muestra el nombre completo: %s" % (reglas.enter(f1, m.programa()),))
    b = [e for e in mw.UIAElementInfo(win32gui.GetForegroundWindow()).descendants(control_type="Button") if e.name in ("Save", "Guardar")][0].rectangle
    e1 = m.elemento((b.left + b.right) // 2, (b.top + b.bottom) // 2)
    v1 = reglas.clic(e1, m.programa())
    ok(v1[0] == "pregunta" and "carta.txt" in v1[1], "El botón de guardar también: %s" % (v1,))
    m.tecla(("ctrl",), "a")
    m.escribir("carta.bat")
    e1 = m.elemento((b.left + b.right) // 2, (b.top + b.bottom) // 2)
    ok(reglas.enter(m.foco(), m.programa())[0] == "no" and reglas.clic(e1, m.programa())[0] == "no", "Un programa no se guarda, ni con Enter ni con el botón")
    m.tecla(("ctrl",), "a")
    m.escribir(os.path.join(os.environ["APPDATA"], "Microsoft", "Windows", "Start Menu", "Programs", "Startup"))
    m.tecla((), "enter")             # directo, sin las reglas: para ver si reconoce la carpeta ya abierta
    time.sleep(2)
    m.tecla(("ctrl",), "a")
    m.escribir("carta.txt")
    f1 = m.foco()
    print("  ", f1, flush=True)
    ok(reglas.enter(f1, m.programa())[0] == "no", "En la carpeta de lo que arranca con Windows no guarda nada: %s" % (reglas.enter(f1, m.programa()),))
    m.tecla((), "esc")
    m.tecla((), "esc")
    time.sleep(1)
m.cerrar()

# ── El Explorador, con un archivo de extensión escondida ──
CARPETA = os.path.join(os.environ["TEMP"], "alma-prueba")
os.makedirs(CARPETA, exist_ok=True)
with open(os.path.join(CARPETA, "inofensivo.cmd"), "w") as fh:
    fh.write("@exit")
subprocess.Popen(["explorer.exe", CARPETA])
from pywinauto import Desktop  # noqa: E402
fila, fin = None, time.time() + 30
while fila is None and time.time() < fin:
    time.sleep(1)
    for w in Desktop(backend="uia").windows():
        if "alma-prueba" in w.window_text():
            hx = w.handle
            for it in w.descendants(control_type="ListItem"):
                if "inofensivo" in it.window_text():
                    fila = it.rectangle()
ok(fila is not None, "El Explorador abrió y se ve el archivo")
if fila:
    m = mw.Manos()
    for x in (fila.left + 60, fila.mid_point().x):
        e1 = m.elemento(x, fila.mid_point().y)
        v1 = reglas.clic(e1, m.programa(x, fila.mid_point().y), 2)
        print("  ", e1, v1, flush=True)
        ok(v1[0] == "pregunta" and "inofensivo" in v1[1], "Doble clic en un archivo: pregunta y dice cuál")
    m.clic(fila.left + 60, fila.mid_point().y, "left", 1, ())
    m.tecla(("alt",), "d")
    time.sleep(1)
    f1 = m.foco()
    print("  ", f1, m.programa(), reglas.enter(f1, m.programa()), flush=True)
    ok(m.programa() == "explorer.exe" and reglas.enter(f1, m.programa())[0] == "pregunta" and "alma-prueba" in reglas.enter(f1, m.programa())[1], "Enter en la barra del Explorador: pregunta y muestra lo escrito")
    m.escribir("cmd")
    f1 = m.foco()
    print("  ", f1, flush=True)
    ok(reglas.enter(f1, m.programa())[0] == "no", "Un comando en esa barra: no")
    m.tecla((), "esc")
    m.cerrar()
    win32gui.PostMessage(hx, win32con.WM_CLOSE, 0, 0)

# ── La pregunta en la pantalla ──
def antes_bloc():
    try:
        win32gui.SetForegroundWindow(h)
    except Exception:
        pass
    time.sleep(0.5)


antes_bloc()
ok(aw.preguntar("tocar «Enviar»", espera=3) is False, "Sin respuesta es no")
for (sitio, espera, dice) in ((-1, True, "«Sí»"), (0, False, "«No»")):
    antes_bloc()
    hilo = threading.Thread(target=boton, args=("Alma pregunta", sitio))
    hilo.start()
    r = aw.preguntar("tocar «Enviar»", espera=20)
    hilo.join()
    ok(r is espera, "Tocar %s contesta %s" % (dice, r))

# ── Parar ──
p = aw.abrir_ventana("parar")
tocado = boton("Alma", -1)
try:
    p.wait(5)
except subprocess.TimeoutExpired:
    p.kill()
    tocado = False
ok(tocado and p.returncode == 0, "Tocar el botón Parar cierra su ventana, y eso es lo que el puente mira")
antes_bloc()
lento = [usa(uso(i, "wait", duration=2)) for i in range(20)]
threading.Timer(4, lambda: win32api.SetCursorPos((5, 500))).start()
e, v = tarea("actuar", *lento)
ok(not e["ok"] and "mouse" in e["resumen"], "Mover el mouse la detiene")


def esc():
    win32api.keybd_event(0x1B, 0, 0, 0)
    time.sleep(0.1)
    win32api.keybd_event(0x1B, 0, 2, 0)


threading.Timer(4, esc).start()
e, v = tarea("actuar", *lento)
ok(not e["ok"] and "Esc" in e["resumen"], "La tecla Esc la detiene")

bloc.kill()
aw.main(["borrar-llaves"])
ok(aw.leer(aw.PUENTE) == "" and aw.leer(aw.ANTHROPIC) == "", "borrar-llaves no deja ninguna")
sys.exit(1 if mal else 0)
