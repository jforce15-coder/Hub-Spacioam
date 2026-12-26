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
                    r"apagar|reiniciar|shut ?down|restart|si|yes|ok|donar|donate|llamar|call|donate|finaliz\w+|place|archivar|archive|unsubscribe|"
                    r"respond\w*|contest(a|ar)|reply|reenvi\w*|forward|resend|siguiente|next|comentar?|comment|continu\w+)\b")
PROGRAMA = re.compile(r"\.(exe|msi|msp|msix|msixbundle|appx|appxbundle|appinstaller|application|bat|cmd|com|pif|scr|cpl|ps1|psm1|psd1|ps1xml|vb|vbs|vbe|js|jse|ws|wsf|wsc|sct|"
                      r"hta|chm|hlp|msc|reg|inf|lnk|url|website|scf|gadget|jar|jnlp|py|pyw|pyz|xll|wll|iso|img|vhd|vhdx|[\w-]+-ms)\b")     # abrirlo es correrlo
DIRECCION_NO = re.compile(r"^\s*((view-source|javascript|vbscript|data|file|shell|chrome|edge|about|ms-[\w-]+)\s*:|\\\\)", re.I)
EXPLORADOR = "explorer.exe"
BUSCADORES = {"searchhost.exe", "searchapp.exe", "startmenuexperiencehost.exe"}
COMANDOS = {"cmd", "powershell", "powershell_ise", "pwsh", "wt", "wsl", "bash", "conhost", "regedit", "reg", "regsvr32", "rundll32", "mshta", "wscript", "cscript",
            "msiexec", "certutil", "bitsadmin", "mmc", "control", "schtasks", "sc", "net", "netsh", "wmic", "winget", "curl", "start", "explorer", "taskkill", "shutdown",
            "forfiles", "msbuild", "installutil", "python", "pythonw", "py", "node", "ftp", "ssh", "hh", "runas"}
ABRIR, IR = re.compile(r"^(abrir|open)\b"), re.compile(r"^(ir|go)\b")
GUARDAR = re.compile(r"^(guardar|save)\b")
ARCHIVO = re.compile(r"\b(nombre (de|del) (archivo|fichero)|file ?name)\b")       # el campo del nombre al guardar o abrir
SALIR = re.compile(r"^(cancelar|cancel|cerrar|close|atras|back|adelante|minimi\w+|maximi\w+)\b")
INICIO = re.compile(r"([\\/]|^)(startup|inicio)[\\/]|[\\/](startup|inicio)$")        # la carpeta de lo que arranca con Windows
PEGAR = re.compile(r"\b(pegar|pegado|paste|(mantener|conservar) (solo )?(el )?(texto|formato)|solo texto|combinar formato|tema de destino|"
                   r"keep (text|source)|text only|merge format\w*|destination (theme|format\w*|styles?))\b|^(imagen|picture) \(")
COPIAR = re.compile(r"\b(copiar|cortar|copy|cut)\b")
FILAS = {"ListItem", "DataItem", "TreeItem"}
NOMBRE_MAX = 200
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
    t = unicodedata.normalize("NFKD", str(t or "").lower())
    return "".join(c for c in t if unicodedata.category(c) not in ("Mn", "Cf"))      # ni tildes ni caracteres invisibles


def corto(t, n=80):
    t = " ".join(str(t or "").split())
    return t if len(t) <= n else t[:n - 1] + "…"


def con_motivo(t, m):
    """El texto cortado para mostrar, siempre con lo que disparó la pregunta a la vista."""
    t = " ".join(str(t or "").split())
    if len(t) <= 80 or not m:
        return corto(t)
    return corto(t, 40) + " " + m.group()[:40] + " …"


def muestra(el):
    """Qué es, para la pregunta: el nombre, el archivo de esa fila y lo que tiene escrito."""
    el = el or {}
    partes = [corto(el.get(k), 70) for k in ("nombre", "fila", "valor", "archivo", "tipo_archivo", "carpeta") if el.get(k)]
    return " · ".join(dict.fromkeys(partes))


def raro(nombre):
    """Letras de otro alfabeto: se ven iguales y no son la misma palabra."""
    return any(c.isalpha() and not unicodedata.name(c, "").startswith(("LATIN", "FEMININE", "MASCULINE", "MICRO")) for c in unicodedata.normalize("NFKD", nombre))


def orden(texto):
    """¿Es un comando o la ruta de un programa? Para la barra del Explorador y el buscador de Windows."""
    t = normal(texto).strip().strip("\"'“”")
    if not t:
        return False
    if "%" in t or DIRECCION_NO.match(t) or PROGRAMA.search(t) or INICIO.search(t):
        return True
    return any((re.split(r"[\s,;\"'&|<>.]", parte.strip(" \"'"))[0]) in COMANDOS for parte in re.split(r"[\\/]", t))


def _archivos(el):
    """¿Está en una ventana de abrir o guardar, o en el campo del nombre de un archivo?"""
    return bool(el) and (bool(el.get("dialogo")) or bool(ARCHIVO.search(normal(el.get("nombre")))))


def _editor(foco, programa):
    return str(programa or "").lower() in EDITORES and not _archivos(foco)


def archivo_no(el):
    """'' o por qué no se guarda ni se abre ese archivo ahí."""
    el = el or {}
    nombre, carpeta = el.get("archivo") or "", normal(el.get("carpeta")).strip()
    if re.search(r"(^|[\\/: ])(startup|inicio)$", carpeta) or INICIO.search(carpeta):
        return "Ahí va lo que arranca con Windows: no guardo ni abro nada en esa carpeta."
    if orden(nombre) or ("." not in nombre and PROGRAMA.search(normal(el.get("tipo_archivo")))):
        return "No guardo ni abro programas."
    return ""


def _barra(foco, programa):
    """'web' en la barra de un navegador, 'ventanas' en la del Explorador o el buscador de Windows, '' en otro campo."""
    p, n = str(programa or "").lower(), normal((foco or {}).get("nombre"))
    if p in NAVEGADORES and BUSCAR.search(n):
        return "web"
    return "ventanas" if p == EXPLORADOR or p in BUSCADORES or _archivos(foco) else ""


def contenido(texto, foco, programa):
    """'' o por qué ese contenido no va en ese campo."""
    if secreto(texto):
        return "Eso parece una tarjeta o una llave: la escribes tú."
    b = _barra(foco, programa)
    for linea in re.split(r"[\r\n]", texto):
        if b == "web" and DIRECCION_NO.match(normal(linea)):
            return "Solo abro direcciones de internet normales."
        if b == "ventanas" and orden(linea):
            return "No escribo comandos ni rutas de programas."
    return ""


def programa_no(programa):
    p = str(programa or "").lower()
    if p in CLAVES:
        return "Ahí están tus contraseñas: no miro ni toco ese programa."
    if p in PROHIBIDAS:
        return "No uso consolas ni herramientas del sistema (%s)." % p
    return ""


def secreto(texto):
    """Tarjetas (Luhn) y llaves: nunca se escriben."""
    for m in re.finditer(r"\d(?:[ .\t\r\n-]?\d){12,}", texto):
        d = [int(c) for c in m.group() if c.isdigit()]
        for i, primero in enumerate(d):              # también si va pegada a otros números
            for largo in {3: (15,), 4: (13, 16, 19), 5: (16,), 2: (16,), 6: (16, 19)}.get(primero, ()):
                n = d[i:i + largo]
                if len(n) == largo and sum(x if j % 2 == 0 else (x * 2 - 9 if x > 4 else x * 2) for j, x in enumerate(reversed(n))) % 10 == 0:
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


def clic(el, programa, veces=1, copio=False):
    """el = {tipo, nombre, clave, fila, valor} de lo que hay en ese punto; None si no se pudo leer. veces: 2 si ese clic abre."""
    no = programa_no(programa)
    if no:
        return "no", no
    p = str(programa or "").lower()
    if el is None or not p:
        return "pregunta", "tocar algo que no alcanzo a leer"
    nombre, tipo = " ".join(str(el.get("nombre") or "").split()), el.get("tipo", "")
    n = normal(nombre)
    if PEGAR.search(n) and tipo not in CAMPOS and not copio:
        return "no", "No pego lo que tú tenías copiado."
    if DIRECCION_NO.match(n):
        return "no", "Solo abro direcciones de internet normales."
    if el.get("dialogo") and tipo not in CAMPOS and (veces > 1 or tipo in ("Button", "SplitButton", "MenuItem")) and not SALIR.search(n):
        no = archivo_no(el)
        return ("no", no) if no else ("pregunta", "tocar «%s»" % muestra(el))
    if p in BUSCADORES and tipo not in CAMPOS:
        return "pregunta", "abrir «%s»" % (muestra(el) or "algo que no alcanzo a leer")
    if tipo not in CAMPOS and (ABRIR.search(n) or p == EXPLORADOR and IR.search(n) or tipo in ("Button", "SplitButton") and GUARDAR.search(n)):
        cita = re.search(r"[\"'“«](.+)[\"'”»]", nombre)
        if cita and orden(cita.group(1)):
            return "no", "No abro comandos ni rutas de programas."
        return "pregunta", "tocar «%s»" % muestra(el)
    m = RIESGO.search(n) or PROGRAMA.search(n)
    if m:
        return "pregunta", "tocar «%s»" % con_motivo(nombre, m)
    if len(nombre) > NOMBRE_MAX or raro(nombre) or PROGRAMA.search(normal(el.get("fila"))):
        return "pregunta", "tocar «%s»" % muestra(el)
    if veces > 1 and (el.get("dialogo") or p not in EDITORES | NAVEGADORES):      # doble clic abre: puede ser un programa con la extensión escondida
        return "pregunta", "abrir «%s»" % (muestra(el) or "algo que no alcanzo a leer")
    if tipo in CAMPOS or (tipo == "Document" and p in EDITORES):
        return "si", ""
    if tipo in OPACOS or not nombre:
        return "pregunta", "tocar algo que no alcanzo a leer" + (" («%s»)" % corto(nombre) if nombre else "")
    return "si", ""


def _campo(foco, programa):
    t = (foco or {}).get("tipo", "")
    return t in CAMPOS or (t == "Document" and str(programa or "").lower() in EDITORES)


def enter(foco, programa, antes=()):
    """Enter manda lo que ya está escrito: se revisa el campo entero, no solo lo último que se tecleó."""
    p, valor = str(programa or "").lower(), (foco or {}).get("valor")
    if foco and _campo(foco, p) and _editor(foco, p) and foco.get("tipo") != "ComboBox":
        return "si", ""
    no = archivo_no(foco)
    if no:
        return "no", no
    for t in (valor,) + tuple(antes):
        no = contenido(t, foco, p) if t else ""
        if no:
            return "no", no
    n = normal((foco or {}).get("nombre"))
    if foco and _campo(foco, p) and valor is not None and not _archivos(foco) and p in NAVEGADORES and BUSCAR.search(n) and not RIESGO.search(n) and len(n) <= NOMBRE_MAX and not raro(n):
        return "si", ""
    que = muestra(foco)
    return "pregunta", "pulsar Enter" + (" en «%s»" % que if que else " sin alcanzar a leer dónde")


def escribir(texto, foco, programa, antes=()):
    """antes: lo que esta tarea ya escribió (en este campo y en total): una tarjeta o un comando por pedazos es lo mismo."""
    no = programa_no(programa)
    if no:
        return "no", no
    if (foco or {}).get("clave"):
        return "no", "Ese campo es de contraseña: la escribes tú."
    valor = (foco or {}).get("valor") or ""
    for t in (texto, valor + texto) + tuple(a + texto for a in antes):
        no = contenido(t, foco, programa)
        if no:
            return "no", no
    if any(ord(c) < 32 and c not in "\n\r\t" for c in texto):
        return "no", "Ese texto trae caracteres que no son letras."
    if not _campo(foco, programa):
        return "pregunta", "escribir «%s» sin ver en qué campo" % corto(texto, 60)
    if ("\n" in texto or "\r" in texto) and not _editor(foco, programa):
        return "pregunta", "escribir «%s» y pulsar Enter" % corto(texto, 100)
    if "\t" in texto and not _editor(foco, programa):     # el tabulador salta a un botón y lo que sigue lo apretaría
        return "pregunta", "escribir «%s» saltando de campo" % corto(texto, 60)
    return "si", ""


def tecla(combo, foco, programa, copio, antes=()):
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
    if k == "enter":
        r = enter(foco, programa, antes)
        return r if not mods or r[0] == "no" else ("pregunta", "pulsar %s en «%s»" % (corto(combo, 30), muestra(foco)))
    if len(k) == 1 and mods in ((), ("shift",)):          # letra por letra es lo mismo que escribir
        r = escribir(k, foco, programa, antes)
        return r if r[0] == "no" or _campo(foco, programa) else ("pregunta", "pulsar %s" % corto(combo, 30))
    if mods == ("ctrl",) and k == "o" and str(programa or "").lower() == EXPLORADOR:
        return "pregunta", "abrir «%s»" % muestra(foco)
    if (foco or {}).get("dialogo") and mods == ("alt",) and k not in LIBRES:      # alt+g también guarda
        no = archivo_no(foco)
        return ("no", no) if no else ("pregunta", "pulsar %s en «%s»" % (corto(combo, 30), muestra(foco)))
    if not mods and k == "delete" and _campo(foco, programa):
        return "si", ""
    if k in LIBRES and mods in ((), ("shift",)):
        return "si", ""
    if mods == ("ctrl",) and k in CTRL_LIBRES or mods == ("ctrl", "shift") and k in {"left", "right", "home", "end", "tab"} or mods == ("alt",) and k in {"tab", "left", "right"}:
        return "si", ""
    return "pregunta", "pulsar %s" % corto(combo, 30)
