"""Buscador en paralelo · qué se puede leer: robots.txt, las redes que no permiten robots y lo que un sitio niega.
Decisión 188 (docs/decisiones/188-buscador-en-paralelo.md). Sin red: lo prueba .github/buscador/prueba.py."""
import re
from urllib.parse import unquote, urlsplit

NOMBRE = 'AlmaBuscador'   # con este nombre se presenta el robot, en la página y en robots.txt
SIN_ROBOTS = ('instagram.com', 'facebook.com', 'x.com', 'linkedin.com', 'twitter.com', 'fb.com', 'fb.me', 't.co', 'lnkd.in', 'instagr.am')
CORTA = 200               # menos letras que esto no es una página leída


def es_red(url):
    h = (urlsplit(url).hostname or '').lower()
    return any(h == d or h.endswith('.' + d) for d in SIN_ROBOTS)


def robots_permite(texto, url):
    """RFC 9309: el grupo de nuestro nombre o, si no hay, el de «*»; gana la regla más larga y, en empate, permitir.
    (urllib.robotparser no entiende los comodines «*» y «$» de las reglas y dejaría entrar donde no se debe.)"""
    grupos, agentes, en_reglas = {}, [], False
    for l in (texto or '').lstrip('\ufeff').splitlines():
        k, s, v = l.split('#', 1)[0].partition(':')
        k, v = k.strip().lower(), v.strip()
        if not s:
            continue
        if k == 'user-agent':
            if en_reglas:
                agentes, en_reglas = [], False
            agentes.append(v.lower())
            grupos.setdefault(v.lower(), [])
        elif k in ('allow', 'disallow'):
            en_reglas = True
            for a in agentes:
                if v:
                    grupos[a].append((k == 'allow', v))
    reglas = grupos.get(NOMBRE.lower(), grupos.get('*', []))
    u = urlsplit(url)
    ruta = unquote((u.path or '/') + ('?' + u.query if u.query else ''))
    mejor, permite = -1, True
    for deja, patron in reglas:
        p = unquote(patron)
        fin = p.endswith('$')
        rx = '.*'.join(re.escape(x) for x in (p[:-1] if fin else p).split('*')) + ('$' if fin else '')
        if re.match(rx, ruta) and (len(p) > mejor or (len(p) == mejor and deja)):
            mejor, permite = len(p), deja
    return permite


MURO = re.compile(r'captcha|verify (that )?you are (a )?human|are you a robot|no eres un robot|eres humano|unusual traffic|access denied|acceso denegado|'
                  r'checking your browser|just a moment|enable javascript and cookies', re.I)


def estado(codigo, texto):
    """leida · niega (el sitio dijo que no: no se insiste con nada) · falta (no existe) · fallo (técnico: hay segundo intento)."""
    texto = (texto or '').strip()
    if codigo in (401, 402, 403, 407, 429, 451) or (len(texto) < 1500 and MURO.search(texto)):
        return 'niega'
    if codigo in (404, 410):
        return 'falta'
    if codigo and codigo >= 400 or len(texto) < CORTA:
        return 'fallo'
    return 'leida'
