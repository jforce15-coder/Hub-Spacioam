"""Las manos y los ojos en Windows: foto de la pantalla, qué hay en un punto, mouse y teclado.
Decisión 214 (docs/decisiones/214-alma-usa-tu-computadora.md).

Usa mss (la foto), pywinauto (qué botón o campo es, y escribir) y pywin32 (mouse, teclas y ventanas). Corre sin permisos de
administrador: Windows no lo deja tocar una ventana de administrador ni la de «¿Permitir cambios?». Solo la pantalla principal.
"""
import base64
import ctypes
import io
import os
import re
import threading
import time

ctypes.windll.user32.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))   # antes que nada: así un punto de la foto es el mismo en la pantalla

import mss                      # noqa: E402
import win32api                 # noqa: E402
import win32con                 # noqa: E402
import win32gui                 # noqa: E402
import win32process             # noqa: E402
from comtypes import COMError   # noqa: E402
from PIL import Image           # noqa: E402
from pywinauto import keyboard  # noqa: E402
from pywinauto.uia_defines import IUIA, NoPatternInterfaceError, get_elem_interface  # noqa: E402
from pywinauto.uia_element_info import UIAElementInfo  # noqa: E402

import reglas  # noqa: E402

LADO_MAX = 1600                 # la foto que ve Claude: legible y barata
VK = {"enter": 0x0D, "esc": 0x1B, "tab": 0x09, "backspace": 0x08, "delete": 0x2E, "up": 0x26, "down": 0x28, "left": 0x25, "right": 0x27,
      "home": 0x24, "end": 0x23, "pageup": 0x21, "pagedown": 0x22, " ": 0x20, "ctrl": 0x11, "shift": 0x10, "alt": 0x12, "super": 0x5B}
VK.update({"f%d" % i: 0x6F + i for i in range(1, 13)})
EXTENDIDAS = {0x2E, 0x26, 0x28, 0x25, 0x27, 0x24, 0x23, 0x21, 0x22, 0x5B}
TOCABLES = {"Button", "SplitButton", "MenuItem", "Hyperlink", "ListItem", "TreeItem", "TabItem", "CheckBox", "RadioButton", "DataItem", "Edit", "ComboBox"}


def bloqueada():
    """¿Pantalla bloqueada (o la ventana segura de Windows encima)? Ahí no se ve ni se toca nada."""
    u = ctypes.windll.user32
    u.OpenInputDesktop.restype = ctypes.c_void_p
    d = u.OpenInputDesktop(0, False, 0x0100)
    if not d:
        return True
    u.CloseDesktop(ctypes.c_void_p(d))
    return False


def _programa_de(hwnd):
    if not hwnd:
        return ""
    k = ctypes.windll.kernel32
    k.OpenProcess.restype = ctypes.c_void_p
    _, pid = win32process.GetWindowThreadProcessId(hwnd)
    h = k.OpenProcess(0x1000, False, pid)            # PROCESS_QUERY_LIMITED_INFORMATION: también sirve con ventanas de administrador
    if not h:
        return ""
    try:
        buf, n = ctypes.create_unicode_buffer(1024), ctypes.c_ulong(1024)
        ok = k.QueryFullProcessImageNameW(ctypes.c_void_p(h), 0, buf, ctypes.byref(n))
        return os.path.basename(buf.value).lower() if ok else ""
    finally:
        k.CloseHandle(ctypes.c_void_p(h))


CASCOS = {"DUIViewWndClassName", "ComboBoxEx32", "SHELLDLL_DefView", "SHBrowseForFolder ShellNameSpace Control"}


def _dialogo(hwnd):
    """{dialogo, archivo, tipo_archivo, carpeta} si es una ventana de abrir o guardar de Windows; si no, {}."""
    if not hwnd or win32gui.GetClassName(hwnd) != "#32770":
        return {}
    clases = set()
    win32gui.EnumChildWindows(hwnd, lambda h, _: clases.add(win32gui.GetClassName(h)) or True, None)
    if not clases & CASCOS:
        return {}
    r = {"dialogo": True, "archivo": "", "tipo_archivo": "", "carpeta": ""}
    try:
        raiz = UIAElementInfo(hwnd)
        for tipo in ("ComboBox", "Edit"):
            for e in raiz.descendants(control_type=tipo):
                n = reglas.normal(e.name)
                if not r["archivo"] and (reglas.ARCHIVO.search(n) or e.automation_id in ("1001", "1148")):
                    r["archivo"] = Manos._valor(e.element) or ""
                elif tipo == "ComboBox" and re.search(r"\b(tipo|type)\b", n):
                    r["tipo_archivo"] = Manos._valor(e.element) or ""
        for e in raiz.descendants(control_type="ToolBar"):
            if re.match(r"(address|direccion|ubicacion)\s*:", reglas.normal(e.name)):
                r["carpeta"] = e.name
    except (COMError, OSError, ValueError):
        pass                        # lo que no se leyó queda vacío; la regla pregunta igual
    return r


class Manos:
    def __init__(self):
        self.escala, self.ancho, self.alto = 1.0, 0, 0
        self.ultimo, self.esc, self.mio, self.fin = win32api.GetCursorPos(), False, 0.0, False
        self.ultimo_clic = 0.0
        self._medir()
        threading.Thread(target=self._vigilar, daemon=True, name="tecla-esc").start()

    # ── Parar ──
    def _vigilar(self):
        win32api.GetAsyncKeyState(0x1B)
        while not self.fin:
            if win32api.GetAsyncKeyState(0x1B) and time.time() > self.mio:
                self.esc = True
            time.sleep(0.03)

    def humano(self):
        """'' o por qué parar: la persona apretó Esc, movió el mouse o bloqueó la pantalla."""
        if self.esc:
            return "Apretaste Esc: paré."
        if bloqueada():
            return "La pantalla está bloqueada: entra a Windows y pídemelo otra vez."
        x, y = win32api.GetCursorPos()
        if abs(x - self.ultimo[0]) > 25 or abs(y - self.ultimo[1]) > 25:
            return "Moviste el mouse: paré para no estorbarte."
        return ""

    def soltar(self):
        self.ultimo = win32api.GetCursorPos()       # después de una pregunta: la persona movió el mouse para contestar

    def cerrar(self):
        self.fin = True

    # ── Ver ──
    def _medir(self):
        with mss.mss() as s:
            m = s.monitors[1]
        self.ancho, self.alto = m["width"], m["height"]
        self.escala = min(1.0, LADO_MAX / max(self.ancho, self.alto))

    def _png(self, region=None):
        if bloqueada():
            raise OSError("La pantalla está bloqueada.")
        with mss.mss() as s:
            m = s.monitors[1]
            self.ancho, self.alto = m["width"], m["height"]
            self.escala = min(1.0, LADO_MAX / max(self.ancho, self.alto))
            f = s.grab(region or m)
        img = Image.frombytes("RGB", f.size, f.rgb)
        e = min(1.0, LADO_MAX / max(img.size))
        if e < 1:
            img = img.resize((max(1, int(img.width * e)), max(1, int(img.height * e))), Image.LANCZOS)
        b = io.BytesIO()
        img.save(b, "PNG", optimize=True)
        return base64.b64encode(b.getvalue()).decode("ascii")

    def foto(self):
        return self._png()

    def acercar(self, r):
        x0, y0 = self.punto(r[:2])
        x1, y1 = self.punto(r[2:4])
        if x1 - x0 < 4 or y1 - y0 < 4:
            raise ValueError("Esa parte es muy chica.")
        return self._png({"left": x0, "top": y0, "width": x1 - x0, "height": y1 - y0})

    def punto(self, p):
        """De la foto a la pantalla."""
        x, y = int(round(float(p[0]) / self.escala)), int(round(float(p[1]) / self.escala))
        if not (0 <= x <= self.ancho and 0 <= y <= self.alto):
            raise ValueError("Ese punto está fuera de la pantalla.")
        return min(x, self.ancho - 1), min(y, self.alto - 1)

    def cursor_real(self):
        return win32api.GetCursorPos()

    def cursor(self):
        x, y = win32api.GetCursorPos()
        return int(x * self.escala), int(y * self.escala)

    def programa(self, x=None, y=None):
        h = win32gui.GetForegroundWindow() if x is None else win32gui.WindowFromPoint((x, y))
        return _programa_de(win32gui.GetAncestor(h, win32con.GA_ROOT) if h else 0)

    @staticmethod
    def portapapeles():
        """El número que Windows cambia cada vez que alguien copia. Nunca lo copiado."""
        return ctypes.windll.user32.GetClipboardSequenceNumber()

    @staticmethod
    def un_clic_abre():
        """¿Tiene Windows puesto «un solo clic para abrir»? (SHGetSettings, fDoubleClickInWebView)"""
        b = (ctypes.c_ulong * 16)()
        ctypes.windll.shell32.SHGetSettings(b, 0x80)
        return not b[0] & 0x20

    @staticmethod
    def _valor(elem):
        """Lo que hay escrito en el campo; None si no se deja leer."""
        try:
            return str(get_elem_interface(elem, "Value").CurrentValue or "")
        except (NoPatternInterfaceError, COMError, ValueError):
            pass
        try:
            return str(get_elem_interface(elem, "Text").DocumentRange.GetText(5000) or "")
        except (NoPatternInterfaceError, COMError, ValueError):
            return None

    @staticmethod
    def _leer(info, subir):
        """{tipo, nombre, clave, valor, fila}: un ícono o un texto dentro de un botón cuenta como ese botón. None si no se puede leer."""
        try:
            tipo, nombres, e = info.control_type or "", [info.name or ""], info
            clave = bool(info.element.CurrentIsPassword)
            for _ in range(3 if subir else 0):
                if tipo in TOCABLES and any(nombres):
                    break
                e = e.parent
                if e is None:
                    break
                if e.control_type in TOCABLES:
                    tipo = e.control_type
                    nombres.append(e.name or "")
            fila, e = "", info
            for _ in range(3 if info.control_type in ("Edit", "Text", "Image") else 0):      # el archivo de esa fila, si es una lista
                e = e.parent
                if e is None:
                    break
                if e.control_type in ("ListItem", "DataItem", "TreeItem"):
                    fila = e.name or ""
                    break
            valor = Manos._valor(info.element) if info.control_type in ("Edit", "ComboBox", "Document") and not clave else None
            return {"tipo": tipo, "nombre": " ".join(n for n in nombres if n), "clave": clave, "valor": valor, "fila": fila}
        except (COMError, OSError, ValueError):          # la ventana se cerró o no se deja leer: la regla pregunta
            return None

    def elemento(self, x, y):
        try:
            info = UIAElementInfo.from_point(x, y)
        except (COMError, OSError, ValueError):
            return None
        h = win32gui.WindowFromPoint((x, y))
        e = self._leer(info, True)
        return e and dict(e, **_dialogo(win32gui.GetAncestor(h, win32con.GA_ROOT) if h else 0))

    def foco(self):
        try:
            info = UIAElementInfo(IUIA().iuia.GetFocusedElement())
        except (COMError, OSError, ValueError, TypeError):      # TypeError: nada tiene el teclado
            return None
        e = self._leer(info, False)
        return e and dict(e, **_dialogo(win32gui.GetForegroundWindow()))

    # ── Tocar ──
    def mover(self, x, y):
        win32api.SetCursorPos((x, y))
        time.sleep(0.05)
        self.ultimo = win32api.GetCursorPos()

    def _vk(self, vk, abajo):
        win32api.keybd_event(vk, win32api.MapVirtualKey(vk, 0), (1 if vk in EXTENDIDAS else 0) | (0 if abajo else 2), 0)

    def _con(self, mods, hacer):
        puestos = []
        try:
            for m in mods:
                self._vk(VK[m], True)
                puestos.append(m)
            hacer()
        finally:
            for m in reversed(puestos):
                self._vk(VK[m], False)

    def clic(self, x, y, boton, veces, mods):
        falta = self.ultimo_clic + ctypes.windll.user32.GetDoubleClickTime() / 1000 + 0.1 - time.time()
        if falta > 0:                  # dos clics sueltos y seguidos no pueden volverse un doble clic
            time.sleep(min(falta, 6))
        self.mover(x, y)
        a, b = (win32con.MOUSEEVENTF_RIGHTDOWN, win32con.MOUSEEVENTF_RIGHTUP) if boton == "right" else (win32con.MOUSEEVENTF_LEFTDOWN, win32con.MOUSEEVENTF_LEFTUP)

        def hacer():
            for _ in range(veces):
                win32api.mouse_event(a, 0, 0, 0, 0)
                time.sleep(0.03)
                win32api.mouse_event(b, 0, 0, 0, 0)
                time.sleep(0.05)
        self._con(mods, hacer)
        self.ultimo_clic = time.time()
        time.sleep(0.4)

    def rueda(self, x, y, hacia, n):
        self.mover(x, y)
        ev = win32con.MOUSEEVENTF_WHEEL if hacia in ("up", "down") else win32con.MOUSEEVENTF_HWHEEL
        for _ in range(n):
            win32api.mouse_event(ev, 0, 0, 120 if hacia in ("up", "right") else -120, 0)
            time.sleep(0.02)
        time.sleep(0.3)

    def tecla(self, mods, k):
        def hacer():
            if not k:
                return
            vk, extra = VK.get(k), ()
            if vk is None:
                r = win32api.VkKeyScan(k)
                if r == -1:
                    raise ValueError("Este teclado no tiene «%s»." % k)
                vk, extra = r & 0xFF, tuple(m for bit, m in ((1, "shift"), (2, "ctrl"), (4, "alt")) if (r >> 8) & bit and m not in mods)

            def pulsar():
                if vk == 0x1B:
                    self.mio = time.time() + 0.5     # este Esc es mío, no de la persona
                self._vk(vk, True)
                self._vk(vk, False)
            self._con(extra, pulsar)
        self._con(mods, hacer)
        time.sleep(0.2)

    def escribir(self, texto):
        texto = texto.replace("\r\n", "\n").replace("\r", "\n")
        ventana = win32gui.GetForegroundWindow()
        for i in range(0, len(texto), 40):
            if self.humano() or win32gui.GetForegroundWindow() != ventana:
                raise OSError("Cambió la ventana mientras escribía: escribí solo una parte.")
            t = "".join("{%s}" % c if c in "+^%~(){}[]" else c for c in texto[i:i + 40])
            keyboard.send_keys(t, pause=0.005, with_spaces=True, with_tabs=True, with_newlines=True, vk_packet=True)
        time.sleep(0.2)
