#!/usr/bin/env python3
# GitHub sube a Cloudflare KV sin gastar el cupo de Google (Juan, 18-dic-2026: «si ya estamos al límite, mejor que todo se
# ejecute por GitHub, que es gratis»). Subir a KV desde el Hub costaba una llamada de Google por archivo (pedirle el archivo a
# GitHub) más la de Cloudflare. Aquí los archivos ya están: este módulo los sube directo con la llave de Cloudflare de los
# secretos de GitHub (CLOUDFLARE_KV_TOKEN) y el Hub solo anota el commit (una llamada).
# Quién sube lo decide el Hub (cupoDonde_, apps-script/cupodonde.js): la pregunta entra por doPost y no gasta ese cupo.
# Sin la llave, o si el Hub dice «google», todo sigue como antes: sube el Hub.
#   python3 .github/cupo_kv.py web     → las web apps (lo corre .github/workflows/publicar-web.yml)
#   python3 .github/cupo_kv.py probar  → los filtros, iguales a los del Hub (lo corre .github/cupo-donde.js)
# Lo usa también .github/publicar-paginas.py para las páginas del Hub.
# Decisión 130 (docs/decisiones/130-reserva-de-huespedes-y-fondo-en-github.md)
import base64, json, os, re, subprocess, sys, tempfile, time, urllib.error, urllib.request

LOTE_MAX = 20000000   # ~20 MB por subida, como el Hub (publicarKvLote_)
AASA = '.well-known/apple-app-site-association'
EXT_HUB = re.compile(r'\.(html|js|css|json|svg|png|jpg|webp|mp4|woff2?)$')
FUERA_HUB = re.compile(r'^(\.github|apps-script|tools|kits|specs|docs|trabajos|playbooks)/')
FUERA_WEB = re.compile(r'^(\.github|apps-script|tools|node_modules)/')
OCULTO = re.compile(r'(^|/)\.')


def servido_hub(f):
    """Lo mismo que publicarKvServido_ (apps-script/publicarkv.js)."""
    if f == AASA:
        return True
    if FUERA_HUB.search(f) or OCULTO.search(f):
        return False
    return bool(EXT_HUB.search(f))


def servido_web(f, tipos):
    """Lo mismo que pubWebServido_ (apps-script/publicarweb.js); tipos = PUBLICAR_KV_TIPOS_ que manda el Hub."""
    if FUERA_WEB.search(f) or OCULTO.search(f):
        return False
    n = f.split('/')[-1]
    i = n.rfind('.')
    return i > 0 and n[i + 1:].lower() in tipos


def tipo(f, tipos):
    if f == AASA:
        return 'application/json'
    return tipos.get(f.split('.')[-1], tipos.get(f.split('.')[-1].lower(), 'application/octet-stream'))


def hub(cuerpo, timeout=120):
    """POST al Hub con la llave compartida (doPost: no gasta el cupo de llamadas de Google)."""
    datos = json.dumps(dict(cuerpo, llave=os.environ['CL_LLAVE'])).encode()
    req = urllib.request.Request(os.environ['CL_HUB'], data=datos, headers={'Content-Type': 'text/plain'})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode() or '{}')
    except Exception as e:
        return {'ok': False, 'error': 'el Hub no respondió (%s)' % type(e).__name__}


def llave_cf():
    return (os.environ.get('CLOUDFLARE_KV_TOKEN') or '').strip()


def subir(kv, prefijo, archivos, leer, tipos):
    """Sube [ruta] a KV con la clave «prefijo:/ruta», en base64 y con su tipo. leer(ruta) → bytes.
    → (subidos, errores). La llave de Cloudflare va solo a Cloudflare."""
    url = 'https://api.cloudflare.com/client/v4/accounts/%s/storage/kv/namespaces/%s/bulk' % (kv['cuenta'], kv['espacio'])
    subidos, errores, lote, tam = 0, [], [], 0

    def enviar():
        nonlocal subidos, lote, tam
        if not lote:
            return
        req = urllib.request.Request(url, data=json.dumps(lote).encode(), method='PUT',
                                     headers={'Authorization': 'Bearer ' + llave_cf(), 'Content-Type': 'application/json'})
        ok = False
        for i in range(2):
            try:
                with urllib.request.urlopen(req, timeout=120) as r:
                    ok = bool(json.loads(r.read().decode() or '{}').get('success'))
                break
            except urllib.error.HTTPError as e:
                print('::warning::Cloudflare respondió %s' % e.code)
            except Exception as e:
                print('::warning::Cloudflare no respondió (%s)' % type(e).__name__)
            time.sleep(5)
        if ok:
            subidos += len(lote)
        else:
            errores.extend(x['key'][len(prefijo) + 2:] for x in lote)
        lote, tam = [], 0

    for f in archivos:
        try:
            v = base64.b64encode(leer(f)).decode()
        except Exception:
            errores.append(f)
            continue
        if tam + len(v) > LOTE_MAX:
            enviar()
        lote.append({'key': prefijo + ':/' + f, 'value': v, 'base64': True, 'metadata': {'ct': tipo(f, tipos)}})
        tam += len(v)
    enviar()
    return subidos, errores


def git(*a, cwd=None):
    return subprocess.check_output(['git'] + list(a), cwd=cwd).decode()


def cambiados(desde, hasta, cwd=None):
    """Los archivos que cambiaron (sin los borrados) de `desde` a `hasta`; None si no se puede comparar."""
    if not desde:
        return None
    try:
        return [x for x in git('diff', '--name-only', '--diff-filter=d', desde, hasta, cwd=cwd).splitlines() if x]
    except Exception:
        return None


def web():
    """Las web apps (Hola, Epi, Mi, Grow, Docs): si el Hub dice «github», mira el main de cada una (gratis), sube lo servido
    que cambió desde lo último publicado y le pide al Hub que lo anote. Si no, no hace nada: sube el Hub."""
    d = hub({'publicar': 'web', 'donde': 1, 'tiene_llave': bool(llave_cf())})
    if not d.get('ok'):
        print('::warning::%s' % d.get('error', 'el Hub no contestó'))
        return True
    if d.get('donde') != 'github':
        print('Sube el Hub (%s).' % (d.get('por') or 'el cupo de Google está bien'))
        return True
    if not llave_cf():
        print('::warning::Falta el secreto CLOUDFLARE_KV_TOKEN: sube el Hub.')
        return True
    ok, tipos = True, d.get('tipos') or {}
    for k, app in sorted((d.get('apps') or {}).items()):
        repo = '%s/%s' % (d.get('dueno'), app['repo'])
        url = 'https://github.com/%s.git' % repo
        try:
            sha = git('ls-remote', url, 'refs/heads/main').split()[0]
        except Exception:
            print('::warning::%s: GitHub no dio su main' % k)
            ok = False
            continue
        if sha == app.get('sha'):
            print('%s: sin cambios' % k)
            continue
        with tempfile.TemporaryDirectory() as tmp:
            dirr = os.path.join(tmp, k)
            subprocess.check_call(['git', 'clone', '-q', '--filter=blob:none', '--no-checkout', url, dirr])
            lista = cambiados(app.get('sha'), sha, cwd=dirr)
            if lista is None:   # la primera vez, o un commit que ya no existe: todo el árbol
                lista = [x for x in git('ls-tree', '-r', '--name-only', sha, cwd=dirr).splitlines() if x]
            lista = [f for f in lista if servido_web(f, tipos)]
            n, err = subir(d['kv'], app['v'], lista, lambda f: subprocess.check_output(['git', 'show', sha + ':' + f], cwd=dirr), tipos)
        print('%s: %d de %d subidos' % (k, n, len(lista)))
        if err:
            ok = False
            print('::error::%s: no subieron %s' % (k, ', '.join(err)[:300]))
            continue
        m = hub({'publicar': 'web', 'marcar': {k: sha}})
        if not m.get('ok'):
            ok = False
            print('::error::%s: el Hub no anotó %s (%s)' % (k, sha[:7], m.get('error', '')))
    return ok


def probar():
    """Imprime el filtro de cada ruta de prueba (stdin, una por línea) para compararlo con el del Hub."""
    tipos = json.loads(os.environ.get('KV_TIPOS') or '{}')
    for f in sys.stdin.read().splitlines():
        print('%s\t%d\t%d' % (f, servido_hub(f), servido_web(f, tipos)))
    return True


if __name__ == '__main__':
    modo = sys.argv[1] if len(sys.argv) > 1 else ''
    if modo == 'probar':
        sys.exit(0 if probar() else 1)
    if not os.environ.get('CL_LLAVE'):
        print('::error::Falta el secreto PARA_ALMA_AVISO_KEY.')
        sys.exit(1)
    sys.exit(0 if (web() if modo == 'web' else False) else 1)
