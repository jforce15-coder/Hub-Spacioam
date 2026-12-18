#!/usr/bin/env python3
# Publicar páginas sin huecos (Juan, 11-dic-2026). Lo corre .github/workflows/publicar-paginas.yml.
#   publicar   (cada empuje a main): le pide al Hub que suba lo que cambió desde el último commit publicado entero
#              (el Hub lo recuerda: apps-script/publicarkv.js). Si el Hub tarda, reintenta UNA vez; lo que no alcanzó
#              a subir lo manda de nuevo en tandas. Si aun así falla, el Hub no anota el commit y la siguiente corrida
#              (o la comprobación diaria) se lo lleva: ninguna corrida fallida deja archivos viejos para siempre.
#   comprobar  (cada día y a mano): baja de hub.spacioam.com cada archivo servido, lo compara byte a byte con main y
#              sube lo que difiera; a los 7 min vuelve a mirar (KV tarda en propagar) y falla si algo sigue distinto.
# Solo viaja la llave compartida con el Hub (PARA_ALMA_AVISO_KEY).
# Cupo de Google (Juan, 18-dic-2026): antes de pedirle al Hub, le pregunta quién sube (cupoDonde_). Con el cupo alto y la
# llave de Cloudflare en los secretos de GitHub (CLOUDFLARE_KV_TOKEN), sube GitHub con los archivos que ya tiene
# (.github/cupo_kv.py) y el Hub solo anota el commit: sin una llamada de Google por archivo. Si algo falla, sube el Hub.
# Decisión 006 (docs/decisiones/006-hub-desde-kv.md) · Decisión 133 (docs/decisiones/133-reserva-de-huespedes-y-fondo-en-github.md).
import json, os, re, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cupo_kv

SITIO = 'https://hub.spacioam.com/'
TANDA = 40          # archivos por llamada al Hub en los reintentos y la comprobación (caben de sobra en 6 min)
ESPERA_KV = 420     # el Worker guarda cada archivo hasta 5 min (cacheTtl) y KV tarda ~1 min en propagar
# Cloudflare Web Analytics mete su script al final de algunas páginas HTML al servirlas: no es parte del archivo.
BALIZA = re.compile(rb'\n?<script[^>]*static\.cloudflareinsights\.com/beacon[^>]*>\s*</script>')


def hub(cuerpo, intentos=2):
    """POST al Hub. Si no responde (tiempo agotado, red), reintenta UNA vez: el Hub pudo haber terminado igual y repetir
    no hace daño (un commit ya publicado no sube nada). Si está ocupado con otra subida, espera hasta 3 veces 60 s."""
    datos = json.dumps(dict(cuerpo, publicar='kv', llave=os.environ['CL_LLAVE'])).encode()
    fallas, esperas = 0, 0
    while True:
        try:
            req = urllib.request.Request(os.environ['CL_HUB'], data=datos, headers={'Content-Type': 'text/plain'})
            with urllib.request.urlopen(req, timeout=330) as r:
                j = json.loads(r.read().decode() or '{}')
        except Exception as e:
            fallas += 1
            if fallas < intentos:
                print('::warning::El Hub no respondió (%s); reintento una vez.' % str(e)[:200])
                time.sleep(20)
                continue
            return {'ok': False, 'error': 'el Hub no respondió (%s)' % str(e)[:200]}
        if j.get('ocupado') and esperas < 3:
            esperas += 1
            print('El Hub está subiendo otra cosa; espero 60 s.')
            time.sleep(60)
            continue
        return j


def contar(j, titulo):
    print('%s: %s de %s subidos' % (titulo, j.get('subidos', 0), len(j.get('archivos') or [])))
    for f in (j.get('archivos') or [])[:60]:
        print('  ' + f)
    if j.get('nota'):
        print('  (' + j['nota'] + ')')


def donde():
    """¿Sube GitHub? → la respuesta del Hub si dice «github» y hay llave de Cloudflare; si no, None (sube el Hub)."""
    d = hub({'donde': 1, 'tiene_llave': bool(cupo_kv.llave_cf())}, intentos=1)
    if d.get('ok') and d.get('donde') == 'github' and cupo_kv.llave_cf() and d.get('kv'):
        return d
    if d.get('ok'):
        print('Sube el Hub (%s).' % (d.get('por') or ('falta el secreto CLOUDFLARE_KV_TOKEN' if not cupo_kv.llave_cf() else 'el cupo de Google está bien')))
    return None


def leer_en(sha):
    return lambda f: subprocess.check_output(['git', 'show', sha + ':' + f])


def subir_github(d, sha, lista):
    """GitHub sube `lista` (rutas servidas, tal como están en `sha`) y el Hub anota `sha`. True si todo quedó.
    Con la lista vacía no hay subida que pruebe la llave: se la pregunta a Cloudflare (llave_sirve) antes de decir «listo»."""
    if not lista:
        sirve = cupo_kv.llave_sirve(d['kv'])
        if sirve is False:
            print('::warning::Cloudflare no acepta CLOUDFLARE_KV_TOKEN: le pido al Hub.')
            hub({'fallo_github': 1, 'sin_llave': True}, intentos=1)
            return False
        m = hub({'sha': sha, 'marcar_github': 1, 'sin_probar': 0 if sirve else 1})
        if not m.get('ok') or not m.get('marcado'):
            print('::warning::El Hub no anotó %s (%s).' % (sha[:7], m.get('error') or 'hay uno más nuevo'))
        return True
    n, err, sin_llave = cupo_kv.subir(d['kv'], d.get('prefijo') or 'h1', lista, leer_en(sha), d.get('tipos') or {})
    print('GitHub subió %d de %d a hub.spacioam.com' % (n, len(lista)))
    for f in lista[:60]:
        print('  ' + f)
    if err:
        print('::warning::GitHub no pudo subir %s; los manda el Hub.' % ', '.join(err)[:300])
        hub({'fallo_github': 1, 'sin_llave': sin_llave}, intentos=1)   # el Hub vuelve a subir y, a los 2 seguidos, avisa a Juan
        return False
    m = hub({'sha': sha, 'marcar_github': 1})
    if not m.get('ok') or not m.get('marcado'):
        print('::warning::El Hub no anotó %s (%s).' % (sha[:7], m.get('error') or 'hay uno más nuevo'))
    return True


def subir_lista(sha, lista):
    """Sube `lista` tal como está en `sha`, en tandas; en la última pide anotar `sha` si todo subió."""
    d = donde()
    if d and subir_github(d, sha, [f for f in lista if cupo_kv.servido_hub(f)]):
        return True
    ok = True
    for k in range(0, len(lista), TANDA) or [0]:
        tanda = lista[k:k + TANDA]
        ultima = k + TANDA >= len(lista)
        j = hub({'sha': sha, 'archivos': tanda, 'marcar': ultima and ok})
        contar(j, 'Tanda %d' % (k // TANDA + 1))
        if not j.get('ok'):
            ok = False
            print('::error::Tanda sin publicar: %s %s' % (j.get('error', ''), ', '.join((j.get('errores') or []) + (j.get('faltan') or []))[:400]))
    return ok


def publicar():
    sha = os.environ['SHA']
    d = donde()
    if d:
        bueno = d.get('bueno') or ''
        if bueno == sha or (bueno and subprocess.call(['git', 'merge-base', '--is-ancestor', sha, bueno]) == 0):
            print('Ya estaba publicado (o hay uno más nuevo): nada que subir.')
            return True
        lista = cupo_kv.cambiados(bueno or os.environ.get('ANTES') or '', sha)
        if lista is not None and subir_github(d, sha, [f for f in lista if cupo_kv.servido_hub(f)]):
            return True
        print('GitHub no pudo; le pido al Hub.')
    j = hub({'sha': sha, 'antes': os.environ.get('ANTES') or ''})
    contar(j, 'Subidos a hub.spacioam.com (desde %s)' % (j.get('desde') or '?')[:7])
    if j.get('ok'):
        return True
    resto = (j.get('faltan') or []) + (j.get('errores') or [])
    if resto:
        print('Faltaron %d; los mando de nuevo en tandas.' % len(resto))
        if subir_lista(sha, resto):
            return True
    print('::error::No se publicó: %s. El Hub no anotó este commit: la próxima corrida o la comprobación diaria lo sube.' % (j.get('error') or 'quedaron archivos sin subir'))
    return False


def servido(f):
    url = SITIO + urllib.parse.quote(f) + '?comprobar=' + str(int(time.time()))
    req = urllib.request.Request(url, headers={'User-Agent': 'publicar-paginas-comprobar'})
    for i in range(2):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return BALIZA.sub(b'', r.read())
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if i:
                raise
        except Exception:
            if i:
                raise
        time.sleep(3)


def distintos(archivos):
    out = []
    for f in archivos:
        with open(f, 'rb') as h:
            local = h.read()
        if servido(f) != local:
            out.append(f)
    return out


def comprobar():
    sha = subprocess.check_output(['git', 'rev-parse', 'HEAD']).decode().strip()
    j = hub({'sha': sha, 'lista': 1})
    if not j.get('ok'):
        print('::error::El Hub no dio la lista de lo servido: %s' % j.get('error', ''))
        return False
    archivos = [f for f in j.get('archivos') or [] if os.path.isfile(f)]
    dif = distintos(archivos)
    print('Comparé %d archivos servidos con main (%s): %d distintos.' % (len(archivos), sha[:7], len(dif)))
    for f in dif:
        print('  ' + f)
    if not subir_lista(sha, dif):   # sin distintos, solo anota sha como publicado entero
        return False
    if not dif:
        return True
    print('Espero %d s a que Cloudflare propague y vuelvo a mirar.' % ESPERA_KV)
    time.sleep(ESPERA_KV)
    sigue = distintos(dif)
    if sigue:
        print('::error::Siguen distintos después de subirlos: %s' % ', '.join(sigue)[:600])
        return False
    print('Los %d quedaron iguales a main.' % len(dif))
    return True


if __name__ == '__main__':
    modo = sys.argv[1] if len(sys.argv) > 1 else 'publicar'
    if not os.environ.get('CL_LLAVE'):
        print('::error::Falta el secreto PARA_ALMA_AVISO_KEY.')
        sys.exit(1)
    sys.exit(0 if (comprobar() if modo == 'comprobar' else publicar()) else 1)
