#!/usr/bin/env python3
"""Claudio por API: el workflow «Claudio» (.github/workflows/claudio.yml) trabaja un pedido de Alma.

Juan, 6-dic-2026: los pedidos de Alma van siempre por la API de Anthropic (se paga por uso, sin el límite semanal del
plan), con tope de US$100 al mes que lleva el Hub (apps-script/claudioapi.js).
Decisión 011 (docs/decisiones/011-claudio-tres-modos.md).

Uso: claudio.py traer | trabajar | guardar | costo | fallo
Todo llega por variables de entorno: CL_ID, CL_HUB, CL_LLAVE (la llave compartida con el Hub), ANTHROPIC_API_KEY, GH_TOKEN.
El repo es público: nada del pedido, de la respuesta de Claude ni de las llaves se imprime en el registro.
"""
import glob
import json
import os
import re
import subprocess
import sys
import time
import urllib.request

DIR = os.path.join(os.environ.get('RUNNER_TEMP', '/tmp'), 'claudio')
PEDIDO = os.path.join(DIR, 'pedido.json')
SALIDA = os.path.join(DIR, 'salida.json')
MOTIVO = os.path.join(DIR, 'motivo.txt')
LIMITE = os.path.join(DIR, 'limite.txt')
COSTO = os.path.join(DIR, 'costo.txt')
AQUI = os.path.dirname(os.path.abspath(__file__))
MODELOS = {'claude-sonnet-5-5', 'claude-opus-5-5'}
TRABAJO_MIN = 100   # lo que Claude Code puede trabajar: deja ~15 min del job (120) para guardar, el costo y el aviso
DUENO = 'jforce15-coder'
ARCHIVO_MAX = 1024 * 1024
SECRETO = re.compile(r'(^|/)(\.env[^/]*|[^/]*\.(pem|key|p12|pfx|keystore|mobileprovision|har)|id_(rsa|ed25519|ecdsa)[^/]*|credentials?[^/]*|client_secret[^/]*'
                     r'|secrets?\.[a-z]+|\.netrc|\.npmrc|\.mcp\.json|[^/]*\.local\.(json|md)|token[^/]*\.txt)$|(^|/)(\.claude|node_modules)/', re.I)   # nunca sube
TEXTO = re.compile(r'\.(js|mjs|cjs|ts|html|css|md|json|py|swift|yml|yaml|sh|plist|xcconfig|entitlements)$', re.I)   # un archivo nuevo sube solo si es código o texto
NUEVOS_MAX = 200
REMOTO = re.compile(r'^(https://([^/@]+@)?github\.com/|git@github\.com:)' + DUENO + r'/[\w.-]+?(\.git)?/?$')


def hub(cuerpo, espera=120):
    datos = json.dumps(cuerpo).encode('utf-8')
    req = urllib.request.Request(os.environ['CL_HUB'], data=datos, headers={'Content-Type': 'text/plain'})
    with urllib.request.urlopen(req, timeout=espera) as r:   # el 302 de Apps Script se sigue con GET (así responde)
        return json.loads(r.read().decode('utf-8') or '{}')


def hub_seguro(cuerpo, intentos=6, pausa=30):
    """Como hub(), pero insiste: el Hub a veces tiene el candado ocupado y responde sin ok. Del 10 al 13-dic cinco costos
    se perdieron así y sus reservas de US$3 llenaron el tope del mes. Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md)"""
    r = {}
    for i in range(intentos):
        try:
            r = hub(cuerpo)
        except Exception as e:  # red, 5xx o un JSON roto: se reintenta igual
            r = {'ok': False, 'error': type(e).__name__}
        if r.get('ok') or r.get('error') in ('llave', 'llave incorrecta', 'id', 'el pedido ya no está'):
            return r
        if i < intentos - 1:
            time.sleep(pausa)
    return r


def motivo(texto):
    os.makedirs(DIR, exist_ok=True)
    with open(MOTIVO, 'w') as f:
        f.write(texto[:300])
    print('::error::' + texto[:300])
    sys.exit(1)


def limite_de(texto):
    """La API llegó al límite de uso de la cuenta → (motivo para Juan, fecha ISO en que vuelve o 'sin fecha'); si no, None.
    El Hub lo reconoce igual en apps-script/ia.js (iaLimiteLeer_)."""
    if not re.search(r'reached [^".]{0,40}usage limits?|regain access', texto, re.I):
        return None
    m = re.search(r'regain access on (\d{4}-\d{2}-\d{2})(?: at (\d{2}:\d{2}))?', texto, re.I)
    hora = (m.group(2) or '00:00') if m else ''
    return ('la API de Claude llegó a su límite de uso; ' + ('vuelve sola el %s a las %s UTC' % (m.group(1), hora) if m else 'no dice cuándo vuelve')
            + '. El límite se sube en platform.claude.com › Settings › Limits', '%sT%s:00Z' % (m.group(1), hora) if m else 'sin fecha')


def traer():
    os.makedirs(DIR, exist_ok=True)
    if not os.environ.get('ANTHROPIC_API_KEY'):
        motivo('falta la llave de la API de Anthropic en GitHub (secreto ANTHROPIC_API_KEY)')
    if not os.environ.get('GH_TOKEN'):
        motivo('falta la llave de GitHub de Claudio (secreto CLAUDIO_GH_TOKEN)')
    r = hub({'claudio': 'pedido', 'llave': os.environ['CL_LLAVE'], 'id': os.environ['CL_ID']})
    if not r.get('ok'):
        motivo('el Hub no entregó el pedido: ' + str(r.get('error', ''))[:120])
    with open(PEDIDO, 'w') as f:
        json.dump(r['pedido'], f, ensure_ascii=False)
    modelo = r.get('modelo') if r.get('modelo') in MODELOS else 'claude-opus-5-5'
    with open(os.path.join(DIR, 'modelo.txt'), 'w') as f:
        f.write(modelo)
    print('Pedido recibido; modelo: ' + modelo)


def trabajar():
    with open(os.path.join(AQUI, 'instrucciones.md')) as f:
        instrucciones = f.read()
    with open(PEDIDO) as f:
        pedido = f.read()
    with open(os.path.join(DIR, 'modelo.txt')) as f:
        modelo = f.read().strip()
    prompt = instrucciones + '\n\n<pedido>\n' + pedido + '\n</pedido>\n'
    try:
        with open(SALIDA, 'w') as out, open(os.path.join(DIR, 'errores.txt'), 'w') as err:
            r = subprocess.run(['claude', '-p', prompt, '--model', modelo, '--output-format', 'json',
                                '--dangerously-skip-permissions', '--max-turns', '400'],
                               stdout=out, stderr=err, timeout=TRABAJO_MIN * 60)
    except subprocess.TimeoutExpired:
        motivo('el trabajo se cortó a los %d minutos, antes de terminar' % TRABAJO_MIN)
    try:
        with open(SALIDA) as f:
            j = json.load(f)
    except (ValueError, OSError):
        j = {}
    usd = float(j.get('total_cost_usd') or 0)
    with open(COSTO, 'w') as f:
        f.write('%.4f' % usd)
    print('Terminó: %s · US$%.2f · %s turnos' % (j.get('subtype', 'sin salida'), usd, j.get('num_turns', '?')))
    if r.returncode != 0 or j.get('is_error'):
        # Solo el tipo de error y, si es de la API, su mensaje corto (sin nada del pedido).
        texto = str(j.get('result') or '')
        lim = limite_de(texto)
        if lim:
            with open(LIMITE, 'w') as f:
                f.write(lim[1])
            motivo(lim[0])
        api = re.search(r'(credit balance[^.]*|rate limit[^.]*|overloaded[^.]*|invalid x-api-key[^.]*)', texto, re.I)
        motivo('Claude Code terminó con error (%s)%s' % (j.get('subtype', 'código %d' % r.returncode),
                                                         ': ' + api.group(1)[:120] if api else ''))


def git(d, *args, ok=False):
    r = subprocess.run(['git', '-C', d, '-c', 'core.hooksPath=/dev/null'] + list(args), capture_output=True, text=True)
    if r.returncode and not ok:
        raise RuntimeError('git ' + args[0])
    return r.stdout.strip() if not ok else r


def repos():
    """Hub-Spacioam (la carpeta del workflow) y los repos de Juan que Claudio clonó al lado (../<repo>)."""
    hub = os.getcwd()
    otros = [d for d in sorted(glob.glob(os.path.join(os.path.dirname(hub), '*'))) if d != hub and os.path.isdir(os.path.join(d, '.git'))]
    return [hub] + [d for d in otros if REMOTO.match(git(d, 'config', '--get', 'remote.origin.url', ok=True).stdout.strip())]


def secretos(pedido):
    """Lo que nunca puede aparecer en lo que se sube: las llaves del job y trozos del pedido (su texto es privado). Nada se imprime."""
    vals = [os.environ.get(k, '') for k in ('CL_LLAVE', 'GH_TOKEN', 'ANTHROPIC_API_KEY')]
    def textos(x):
        if isinstance(x, dict):
            for k, v in x.items():
                if k != 'respuesta_url':   # la dirección del Hub ya está en el repo: no es del pedido
                    yield from textos(v)
        elif isinstance(x, list):
            for v in x:
                yield from textos(v)
        elif isinstance(x, str):
            yield x
    for t in textos(pedido):
        if len(t) >= 16 and re.fullmatch(r'[\w-]+', t):
            vals.append(t)   # llaves e ids largos del pedido
        for l in t.splitlines():
            l = l.strip()
            vals.extend(l[k:k + 40] for k in range(0, max(1, len(l) - 39), 40) if len(l) >= 40)
    return [v for v in set(vals) if len(v) >= 16]


def trae_secreto(d, base, malos):
    agregado = git(d, 'diff', '--unified=0', '--no-color', 'origin/%s...HEAD' % base) + '\n' + git(d, 'log', '--format=%B', 'origin/%s..HEAD' % base)
    agregado = '\n'.join(l for l in agregado.splitlines() if not l.startswith('-'))
    return any(v in agregado for v in malos)


def es_texto(ruta):
    try:
        with open(ruta, 'rb') as f:
            return b'\0' not in f.read(8192)
    except OSError:
        return False


def guardar_repo(d, pid, malos=()):
    """Sube lo que Claude alcanzó en un repo y no había subido. Nunca a main, nunca a la fuerza, nunca con una llave o un dato
    personal (el repo es público). → {'repo','rama','commit','propia'} · {'repo','error'} · None si no había nada."""
    nombre = os.path.basename(d)
    actual = git(d, 'symbolic-ref', '--short', '-q', 'HEAD', ok=True).stdout.strip()
    propia = actual.startswith('claude/')
    rama = actual if propia else 'claude/guardado-' + pid
    g = os.path.join(d, '.git')
    if any(os.path.exists(os.path.join(g, x)) for x in ('MERGE_HEAD', 'rebase-merge', 'rebase-apply', 'CHERRY_PICK_HEAD')):
        return {'repo': nombre, 'error': 'quedó a medias un merge o un rebase'}
    if os.path.exists(os.path.join(g, 'index.lock')):
        os.remove(os.path.join(g, 'index.lock'))   # lo dejó el git que se cortó: Claude Code ya no corre
    sucio = git(d, 'status', '--porcelain').strip()
    sin_subir = int(git(d, 'rev-list', '--count', 'HEAD', '--not', '--remotes') or 0)
    if not sucio and not sin_subir:
        return None
    if not propia:
        git(d, 'checkout', '-q', '-B', rama)   # los cambios sin commit viajan con la rama nueva
    git(d, 'add', '-u')
    nuevos = [f for f in git(d, 'ls-files', '-z', '--others', '--exclude-standard').split('\0') if f]
    nuevos = [f for f in nuevos if not SECRETO.search(f) and TEXTO.search(f) and os.path.isfile(os.path.join(d, f))
              and os.path.getsize(os.path.join(d, f)) <= ARCHIVO_MAX and es_texto(os.path.join(d, f))]
    if len(nuevos) > NUEVOS_MAX:
        nuevos = []   # una carpeta sin .gitignore (un build, unas dependencias): los nuevos no suben
    if nuevos:
        git(d, 'add', '--', *nuevos)
    if git(d, 'diff', '--cached', '--name-only'):
        git(d, 'commit', '-q', '-m', 'WIP: lo que Claudio alcanzo antes de cortarse\n\nPedido de Alma: %s. Sin revisar: el siguiente cerebro lo revisa antes de seguir.\n\n'
            'Co-Authored-By: Claude <noreply@anthropic.com>' % pid)
    remota = git(d, 'ls-remote', '--heads', 'origin', rama, ok=True).stdout.strip() != ''
    if remota:
        git(d, 'fetch', '-q', 'origin', '+refs/heads/%s:refs/remotes/origin/%s' % (rama, rama))
        if git(d, 'merge', '-q', '--no-edit', 'origin/' + rama, ok=True).returncode:
            git(d, 'merge', '--abort', ok=True)
            return {'repo': nombre, 'error': 'chocó con lo que ya había en su rama'}
        base = rama
    else:
        base = git(d, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD', ok=True).stdout.strip().replace('origin/', '', 1) or 'main'
    corr = os.path.join(AQUI, 'correcciones.js')   # la copia de main que el workflow puso al lado; en el repo, la de .github/
    rev = subprocess.run(['node', corr if os.path.exists(corr) else os.path.join(AQUI, '..', 'correcciones.js'), '--privado', d], env=dict(os.environ, BASE=base),
                         capture_output=True, text=True)
    print(rev.stdout.strip()[-400:])   # solo la regla que cayó: nada del archivo ni de la línea
    if rev.returncode or trae_secreto(d, base, malos):
        return {'repo': nombre, 'error': 'trae algo que parece una llave, un dato personal o el texto del pedido'}
    for i in range(3):
        if not git(d, 'push', '-q', '-u', 'origin', 'HEAD:refs/heads/' + rama, ok=True).returncode:
            return {'repo': nombre, 'rama': rama, 'commit': git(d, 'rev-parse', 'HEAD'), 'propia': propia}
        time.sleep(5 * (i + 1))
    return {'repo': nombre, 'error': 'GitHub no aceptó la subida'}


def guardar():
    """El trabajo se cortó (tiempo, límite de uso o error): lo que Claude alcanzó y no había subido se sube a su rama antes de
    avisar el fallo, y queda en el relevo para el cerebro que siga. Así cambiar de cerebro no pierde el trabajo.
    Decisión 191 (docs/decisiones/191-lo-alcanzado-no-se-pierde.md)"""
    pid = os.environ['CL_ID']
    try:
        with open(PEDIDO) as f:
            pedido = json.load(f)
    except (ValueError, OSError):
        print('Sin pedido: no llegó a trabajar, no hay nada que guardar.')
        return
    hechos, malos = [], secretos(pedido)
    for d in repos():
        try:
            x = guardar_repo(d, pid, malos)
        except Exception as e:   # un repo que falla no deja sin guardar a los demás
            x = {'repo': os.path.basename(d), 'error': str(e)[:80]}
        if x:
            hechos.append(x)
            print('%s: %s' % (x['repo'], ('guardado en ' + x['rama'] + ' · ' + x['commit'][:9]) if 'rama' in x else 'no se guardó: ' + x['error']))
    if not hechos:
        print('Nada sin subir.')
        return
    nota = {'mejora': 1, 'action': 'relevo', 'id': pid, 'llave': pedido.get('llave', ''), 'hecho': []}
    for x in hechos:
        if 'rama' in x:
            nota['hecho'].append('El cerebro de la API se cortó: lo que no había subido de %s quedó en la rama %s (commit %s, sin revisar). Revísalo y súmalo antes de seguir.'
                                 % (x['repo'], x['rama'], x['commit'][:12]))
            if x['propia'] and x['repo'] == os.path.basename(os.getcwd()):
                nota.update(rama=x['rama'], commit=x['commit'])
        else:
            nota['hecho'].append('El cerebro de la API se cortó y lo que no había subido de %s no se pudo guardar: %s.' % (x['repo'], x['error']))
    if not nota['llave']:
        return
    r = hub_seguro(nota, intentos=3, pausa=20)
    print('Relevo: ' + ('anotado' if r.get('ok') else 'no se anotó (%s)' % str(r.get('error', ''))[:40]))


def costo():
    try:
        with open(COSTO) as f:
            usd = float(f.read().strip() or 0)
    except (ValueError, OSError):
        usd = 0.0
    r = hub_seguro({'claudio': 'costo', 'llave': os.environ['CL_LLAVE'], 'id': os.environ['CL_ID'], 'usd': usd})
    if not r.get('ok'):
        print('::warning::El Hub no aceptó el costo (US$%.2f): %s. Su reserva se cobra sola como estimado a las 3 h.' % (usd, str(r.get('error', ''))[:80]))
        return
    print('Costo reportado: US$%.2f · usado del mes: %s de %s' % (usd, r.get('usado'), r.get('tope')))


def fallo():
    try:
        with open(MOTIVO) as f:
            texto = f.read().strip()
    except OSError:
        texto = ''
    cuerpo = {'motivo': texto or 'el trabajo se cortó antes de terminar'}
    if os.path.exists(LIMITE):
        with open(LIMITE) as f:
            cuerpo['limite'] = f.read().strip()
    r = hub_seguro({'claudio': 'fallo', 'llave': os.environ['CL_LLAVE'], 'id': os.environ['CL_ID'], **cuerpo})
    print('Aviso de fallo al Hub: ' + ('lo sigue otro cerebro' if r.get('retomado') else 'dicho a Juan' if r.get('avisado') else 'Claude ya había respondido'))


if __name__ == '__main__':
    {'traer': traer, 'trabajar': trabajar, 'guardar': guardar, 'costo': costo, 'fallo': fallo}[sys.argv[1]]()
