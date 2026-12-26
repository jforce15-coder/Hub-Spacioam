"""Qué puede tocar Alma en Windows. Decisión 214 (docs/decisiones/214-alma-usa-tu-computadora.md).

Puras (sin Windows): reciben qué hay debajo y contestan una de tres cosas:
    ("si", "")          se hace
    ("pregunta", qué)   se hace solo si la persona dice que sí en la ventana de esta computadora (60 s; sin respuesta es no)
    ("no", por qué)     no se hace, ni con el sí
Ante la duda, pregunta: lo que no se alcanza a leer no se toca a ciegas.
"""
import re
import unicodedata

PROHIBIDAS = {"cmd.exe", "powershell.exe", "powershell_ise.exe", "pwsh.exe", "windowsterminal.exe", "wt.exe", "conhost.exe", "openconsole.exe",
              "bash.exe", "wsl.exe", "regedit.exe", "mmc.exe", "taskmgr.exe", "wscript.exe", "cscript.exe", "mshta.exe", "consent.exe",
              "credentialuibroker.exe", "logonui.exe"}
CLAVES = {"1password.exe", "bitwarden.exe", "keepass.exe", "keepassxc.exe", "lastpass.exe", "dashlane.exe", "protonpass.exe", "nordpass.exe"}
NAVEGADORES = {"chrome.exe", "msedge.exe", "firefox.exe", "brave.exe", "opera.exe", "vivaldi.exe"}
EDITORES = {"notepad.exe", "winword.exe", "excel.exe", "powerpnt.exe", "wordpad.exe", "soffice.bin"}

# Lo que envía, paga, compra, borra, publica, instala o acepta algo, en español y en inglés (sin tildes)
RIESGO = re.compile(r"\b(envi\w*|mand(a|ar|alo)|send\w*|submit|pag(a|ar|ue|o|os)|pay\w*|compr\w+|buy|purchase|checkout|pedido|order|"
                    r"borr\w+|elimin\w+|delete\w*|remove\w*|trash|papelera|vaciar|empty|descart\w+|discard|quitar|desinstal\w+|uninstall\w*|formatear|"
                    r"public(a|ar|alo)|publish\w*|post|tweet|postear|compart\w+|share|reserv\w+|book( now)?|suscri\w+|subscrib\w*|transfer\w*|"
                    r"confirm\w*|acept\w+|accept\w*|agree|autoriz\w+|authorize|permitir|allow|firmar|sign|instal\w+|install\w*|ejecutar|run|"
                    r"apagar|reiniciar|shut ?down|restart|si|yes|ok|donar|donate|llamar|call|donate|finaliz\w+|place|archivar|archive|unsubscribe)\b")
PROGRAMA = re.compile(r"\.(exe|msi|msix|appx|bat|cmd|com|ps1|vbs|vbe|js|jse|wsf|hta|scr|reg|lnk|jar)\b")     # abrirlo es correrlo
DIRECCION_NO = re.compile(r"^\s*((javascript|vbscript|data|file|shell|chrome|edge|about|ms-[\w-]+)\s*:|\\\\)", re.I)
OPACOS = {"Pane", "Window", "Document", "Custom", "Group", "Image", ""}      # dicen dónde, pero no qué se toca
CAMPOS = {"Edit", "ComboBox", "Spinner", "DataItem"}
BUSCAR = re.compile(r"\b(direccion\w*|address|busca\w*|busqueda|search)\b")
MODIFICADORES = {"ctrl", "shift", "alt", "super"}
ALIAS = {"control": "ctrl", "control_l": "ctrl", "control_r": "ctrl", "option": "alt", "alt_l": "alt", "alt_r": "alt", "shift_l": "shift", "shift_r": "shift",
         "win": "super", "windows": "super", "cmd": "super", "meta": "super", "super_l": "super", "return": "enter", "kp_enter": "enter", "escape": "esc",
         "page_up": "pageup", "prior": "pageup", "page_down": "pagedown", "next": "pagedown", "del": "delete", "arrowleft": "left", "arrowright": "right",
         "arrowup": "up", "arrowdown": "down", "plus": "+", "minus": "-", "equal": "=", "bksp": "backspace"}
LIBRES = {"tab", "esc", "up", "down", "left", "right", "home", "end", "pageup", "pagedown", "backspace"} | {"f%d" % i for i in range(1, 12)}
CTRL_LIBRES = set("acxvzyfltwnosbiup0123456789+-=") | {"tab", "home", "end", "left", "right", "up", "down", "pageup", "pagedown", "backspace"}
SUPER_LIBRES = {(), ("d",), ("e",), ("up",), ("down",), ("left",), ("right",)}


def normal(t):
    t = unicodedata.normalize("NFD", str(t or "").lower())
    return "".join(c for c in t if unicodedata.category(c) != "Mn")


def corto(t, n=80):
    return " ".join(str(t or "").split())[:n]


def programa_no(programa):
    p = str(programa or "").lower()
    if p in CLAVES:
        return "Ahí están tus contraseñas: no miro ni toco ese programa."
    if p in PROHIBIDAS:
        return "No uso consolas ni herramientas del sistema (%s)." % p
    return ""


def secreto(texto):
    """Tarjetas (Luhn) y llaves: nunca se escriben."""
    for m in re.finditer(r"(?:\d[ -]?){13,19}", texto):
        d = [int(c) for c in m.group() if c.isdigit()]
        s = sum(x if i % 2 == 0 else (x * 2 - 9 if x > 4 else x * 2) for i, x in enumerate(reversed(d)))
        if len(d) >= 13 and s % 10 == 0:
            return True
    return bool(re.search(r"\b(sk|pk|rk)[-_][A-Za-z0-9_-]{16,}|\bgh[pousr]_[A-Za-z0-9]{20,}|-----BEGIN", texto))


def teclas(combo):
    """'ctrl+Return' -> (('ctrl',), 'enter'). Una tecla que no conozco -> None."""
    t = str(combo or "").strip()
    if not t:
        return None
    partes = ["+"] if t == "+" else [p for p in (t[:-2] + "+plus" if t.endswith("++") else t).split("+")]
    partes = [ALIAS.get(p.strip().lower(), p.strip() if len(p.strip()) == 1 else p.strip().lower()) for p in partes]
    mods = tuple(sorted({p for p in partes if p in MODIFICADORES}))
    otras = [p for p in partes if p not in MODIFICADORES]
    if len(otras) > 1 or any(not p for p in partes):
        return None
    k = otras[0] if otras else ""
    if k == "space":
        k = " "
    if len(k) > 1 and k not in LIBRES | {"enter", "delete", "f12"}:
        return None
    return mods, (k.lower() if mods else k)


def clic(el, programa):
    """el = {tipo, nombre, clave} de lo que hay en ese punto; None si no se pudo leer."""
    no = programa_no(programa)
    if no:
        return "no", no
    if el is None or not programa:
        return "pregunta", "tocar algo que no alcanzo a leer"
    nombre = corto(el.get("nombre"))
    if RIESGO.search(normal(nombre)) or PROGRAMA.search(normal(nombre)):
        return "pregunta", "tocar «%s»" % nombre
    if el.get("tipo") in CAMPOS or (el.get("tipo") == "Document" and str(programa).lower() in EDITORES):
        return "si", ""
    if el.get("tipo", "") in OPACOS or not nombre:
        return "pregunta", "tocar algo que no alcanzo a leer" + (" («%s»)" % nombre if nombre else "")
    return "si", ""


def _campo(foco, programa):
    t = (foco or {}).get("tipo", "")
    return t in CAMPOS or (t == "Document" and str(programa or "").lower() in EDITORES)


def enter(foco, programa):
    p, nombre = str(programa or "").lower(), corto((foco or {}).get("nombre"))
    if foco and _campo(foco, p):
        if p in EDITORES and foco.get("tipo") != "ComboBox":
            return "si", ""
        if p in NAVEGADORES and BUSCAR.search(normal(nombre)) and not RIESGO.search(normal(nombre)):
            return "si", ""
    return "pregunta", "pulsar Enter" + (" en «%s»" % nombre if nombre else "")


def escribir(texto, foco, programa):
    no = programa_no(programa)
    if no:
        return "no", no
    if (foco or {}).get("clave"):
        return "no", "Ese campo es de contraseña: la escribes tú."
    if secreto(texto):
        return "no", "Eso parece una tarjeta o una llave: la escribes tú."
    if str(programa or "").lower() in NAVEGADORES and DIRECCION_NO.match(texto) and BUSCAR.search(normal((foco or {}).get("nombre"))):
        return "no", "Solo abro direcciones de internet normales."
    if any(ord(c) < 32 and c not in "\n\r\t" for c in texto):
        return "no", "Ese texto trae caracteres que no son letras."
    if not _campo(foco, programa):
        return "pregunta", "escribir «%s» sin ver en qué campo" % corto(texto, 60)
    if "\n" in texto or "\r" in texto:
        return enter(foco, programa)
    if "\t" in texto and str(programa or "").lower() not in EDITORES:     # el tabulador salta a un botón y lo que sigue lo apretaría
        return "pregunta", "escribir «%s» saltando de campo" % corto(texto, 60)
    return "si", ""


def tecla(combo, foco, programa, copio):
    """copio: esta misma tarea ya copió algo; si no, pegar podría sacar lo que la persona tenía copiado."""
    no = programa_no(programa)
    if no:
        return "no", no
    t = teclas(combo)
    if t is None:
        return "no", "No conozco la tecla «%s»." % corto(combo, 20)
    mods, k = t
    if "super" in mods:
        return ("si", "") if mods == ("super",) and (tuple([k]) if k else ()) in SUPER_LIBRES else ("no", "No uso esa combinación de la tecla Windows.")
    if not k:
        return "si", ""
    if (foco or {}).get("clave") and k not in LIBRES:
        return "no", "Ese campo es de contraseña: la escribes tú."
    if mods == ("ctrl",) and k == "v" and not copio:
        return "no", "No pego lo que tú tenías copiado."
    if not mods and k == "enter":
        return enter(foco, programa)
    if not mods and k == "delete" and _campo(foco, programa):
        return "si", ""
    if k in LIBRES and mods in ((), ("shift",)):
        return "si", ""
    if mods == ("ctrl",) and k in CTRL_LIBRES or mods == ("ctrl", "shift") and k in {"left", "right", "home", "end", "tab"} or mods == ("alt",) and k in {"tab", "left", "right"}:
        return "si", ""
    if len(k) == 1 and mods in ((), ("shift",)) and _campo(foco, programa):
        return "si", ""
    return "pregunta", "pulsar %s" % corto(combo, 30)
