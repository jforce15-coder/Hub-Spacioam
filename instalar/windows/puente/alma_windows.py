"""Puente de escritorio · el lado de Windows. Decisión 214 (docs/decisiones/214-alma-usa-tu-computadora.md).

Es el mismo puente de la Mac (alma_puente.py, copia de instalar/mac-ia-local/puente/alma-puente.py: el bucle, el Hub, los reintentos)
con otras manos: cambia de dónde sale la llave, dónde se guardan las cosas y quién corre la tarea. No abre puertos.

    alma_windows.py                el bucle (arranca solo al entrar a Windows)
    alma_windows.py --una-vez      le pregunta una vez al Hub y termina
    alma_windows.py --probar T     hace el plan de «T» sin el Hub y sin tocar nada (gasta unos centavos de Claude)
    alma_windows.py --revisar      foto, ventana y campo activo, sin internet: ¿puede ver y tocar?
    alma_windows.py llave-nueva | copiar-llave | llave-anthropic | hay-llaves | borrar-llaves    (los usa instalar.ps1)

Las llaves viven en el Administrador de credenciales de Windows (solo este usuario); nunca en un archivo, la pantalla ni el registro.
"""
import getpass
import importlib.util
import json
import logging
import os
import subprocess
import sys
import time

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)                      # con -I Python no mira la carpeta del script
import cerebro                                # noqa: E402

DATOS = os.path.join(os.environ.get("LOCALAPPDATA") or os.path.expanduser("~"), "Alma")
SITIO = "Alma/"
PUENTE, ANTHROPIC = "ESCRITORIO_LLAVE_WIN", "ANTHROPIC_API_KEY"
SIN_CONSOLA = 0x08000000

_e = importlib.util.spec_from_file_location("alma_puente", os.path.join(AQUI, "alma_puente.py"))
puente = importlib.util.module_from_spec(_e)
_e.loader.exec_module(puente)
log = puente.log


# ── Llaves (Administrador de credenciales de Windows) ──
def leer(nombre):
    import pywintypes
    import win32cred
    try:
        return win32cred.CredRead(SITIO + nombre, win32cred.CRED_TYPE_GENERIC)["CredentialBlob"].decode("utf-16-le").strip()
    except pywintypes.error:
        return ""


def guardar(nombre, valor):
    import win32cred
    win32cred.CredWrite({"Type": win32cred.CRED_TYPE_GENERIC, "TargetName": SITIO + nombre, "UserName": "Alma", "CredentialBlob": valor,
                         "Persist": win32cred.CRED_PERSIST_LOCAL_MACHINE, "Comment": "Alma en esta computadora"}, 0)


def borrar(nombre):
    import pywintypes
    import win32cred
    try:
        win32cred.CredDelete(SITIO + nombre, win32cred.CRED_TYPE_GENERIC)
    except pywintypes.error:
        pass


def copiar(valor):
    """Al portapapeles, sin que quede en su historial ni se suba a la nube de Windows."""
    import win32clipboard as c
    c.OpenClipboard()
    try:
        c.EmptyClipboard()
        c.SetClipboardText(valor, c.CF_UNICODETEXT) if valor else None
        for f in ("ExcludeClipboardContentFromMonitorProcessing", "CanIncludeInClipboardHistory", "CanUploadToCloudClipboard"):
            c.SetClipboardData(c.RegisterClipboardFormat(f), b"\0\0\0\0")
    finally:
        c.CloseClipboard()


# ── Las ventanas ──
def abrir_ventana(cual, **k):
    return subprocess.Popen([sys.executable, "-I", os.path.join(AQUI, "ventana.py"), cual], creationflags=SIN_CONSOLA, **k)


def preguntar(que, espera=75):
    """La pregunta en esta pantalla. True solo si alguien toca «Sí» y la ventana de antes vuelve al frente."""
    import win32gui
    antes = win32gui.GetForegroundWindow()
    p = abrir_ventana("si", stdin=subprocess.PIPE)
    try:
        p.communicate(que.encode("utf-8"), timeout=espera)
    except subprocess.TimeoutExpired:
        p.kill()
        return False
    if p.returncode != 10:
        return False
    for _ in range(15):
        if win32gui.GetForegroundWindow() == antes:
            return True
        try:
            win32gui.SetForegroundWindow(antes)
        except Exception:              # Windows no siempre deja; se vuelve a mirar
            pass
        time.sleep(0.1)
    return win32gui.GetForegroundWindow() == antes


# ── La tarea ──
def correr_tarea(texto, modo, timeout=puente.TAREA_MAX_S, sigue=None):
    """El mismo trato que correr_tarea de la Mac: -> (ok, resumen, salida)."""
    llave = leer(ANTHROPIC)
    if not llave:
        return False, "Falta la llave de Anthropic en esta computadora: corre otra vez el instalador.", ""
    import manos_windows
    if manos_windows.bloqueada():
        return False, "La pantalla está bloqueada: entra a Windows y pídemelo otra vez.", ""
    manos, boton = manos_windows.Manos(), None
    try:
        if modo == "actuar":           # sin el botón de parar a la vista, no se toca nada
            boton = abrir_ventana("parar")
            time.sleep(1.5)
            if boton.poll() is not None:
                return False, "No pude mostrar el botón de parar: no toqué nada.", ""

        def parar():
            if boton and boton.poll() is not None:
                return "Tocaste Parar: paré."
            if modo == "actuar" and manos.humano():
                return manos.humano()
            return "" if not sigue or sigue() else "La paraste desde Alma."

        def pregunta(que):
            r = preguntar(que)
            manos.soltar()
            return r
        return cerebro.correr(texto, modo, llave, manos, pregunta, parar, segundos=timeout)
    finally:
        manos.cerrar()
        if boton and boton.poll() is None:
            boton.kill()


def acomodar():
    """El puente de la Mac, con lo de Windows."""
    puente.DATOS, puente.CONFIG, puente.LOGS = DATOS, os.path.join(DATOS, "puente.json"), os.path.join(DATOS, "registro")
    puente.leer_llave, puente.correr_tarea, puente.VERSION = (lambda: leer(PUENTE)), correr_tarea, "1w"


def revisar():
    """Sin internet: ¿esta computadora se deja ver y leer?"""
    import manos_windows
    m = manos_windows.Manos()
    try:
        foto = m.foto()
        x, y = m.ancho // 2, m.alto // 2
        print(json.dumps({"ok": len(foto) > 1000, "pantalla": [m.ancho, m.alto], "programa": m.programa(), "centro": bool(m.elemento(x, y))}))
        return 0
    finally:
        m.cerrar()


def main(argv):
    acomodar()
    que = argv[0] if argv else ""
    if que == "llave-nueva":
        guardar(PUENTE, os.urandom(32).hex())
        copiar(leer(PUENTE))
        return 0
    if que == "copiar-llave":
        copiar(leer(PUENTE))
        return 0 if leer(PUENTE) else 1
    if que == "vaciar-portapapeles":
        copiar("")
        return 0
    if que == "llave-anthropic":
        v = getpass.getpass("Pega la llave de Anthropic (no se ve) y Enter: ").strip()
        if not v.startswith("sk-ant-") or len(v) < 40:
            print("Eso no parece una llave de Anthropic; no guardé nada.")
            return 1
        guardar(ANTHROPIC, v)
        return 0
    if que == "hay-llaves":
        print(json.dumps({"puente": len(leer(PUENTE)) >= 32, "anthropic": bool(leer(ANTHROPIC))}))
        return 0
    if que == "borrar-llaves":
        borrar(PUENTE)
        borrar(ANTHROPIC)
        return 0
    if que == "--revisar":
        return revisar()
    puente.preparar_registro(que in ("--una-vez", "--probar"))
    if que == "--probar":
        ok, resumen, salida = correr_tarea(argv[1] if len(argv) > 1 else "Dime qué programa está al frente", "prueba", timeout=180)
        print(resumen + "\n" + salida)
        return 0 if ok else 1
    import win32event
    import winerror
    import win32api
    uno = win32event.CreateMutex(None, False, "Local\\AlmaPuente")     # uno solo a la vez
    if win32api.GetLastError() == winerror.ERROR_ALREADY_EXISTS:
        log.info("Ya hay un puente corriendo.")
        return 0
    try:
        return puente.bucle(que == "--una-vez")
    finally:
        uno.Close()
        logging.shutdown()


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
