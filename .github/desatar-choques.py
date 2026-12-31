#!/usr/bin/env python3
# Desatar choques (Juan, 20-dic-2026: «Une todos y los que no puedas. Revisa por qué chocan y corrígelo»).
# Por qué chocaban: casi nunca era código. Cada cambio que toca un js con ?v= (js/sa-nav.js, js/sa-compositor.js…) sube su
# versión en todas las páginas que lo cargan (~40), y dos cambios así chocan en las 40 aunque su código no se toque. Lo
# mismo con los índices donde cada cambio agrega una fila al final (docs/decisiones/README.md, docs/GLOSARIO.md,
# docs/mapa-funciones.json) y con los __pycache__ que se colaron en ramas viejas.
# Este script trae main a la rama del cambio (merge, nunca rebase) y resuelve SOLO esos choques mecánicos:
#   · un bloque que solo difiere en ?v=… → se queda la versión del cambio (ya es distinta de la de main) y esa misma
#     versión se pone donde main dejó la suya, para que todas las páginas carguen la misma;
#   · un índice donde los dos lados solo agregan filas → quedan las dos (primero la de main); el JSON debe seguir leyéndose;
#   · un __pycache__ o .pyc → se borra (nunca va al repo);
#   · kits/catalogo.json y apps-script/kitsdatos.js → se vuelven a armar con lo de los dos lados (cuentan los trabajos de specs/).
# Si queda un choque de verdad (código que cambiaron los dos), no toca nada y dice qué archivos: eso lo resuelve una persona.
# Lo corre .github/workflows/desatar-choques.yml en cada push a main; las revisiones del cambio corren otra vez después.
#   python3 .github/desatar-choques.py probar                  → pruebas con un repo de ejemplo (las corre estandares.yml)
#   python3 .github/desatar-choques.py rama <rama> [--subir]   → solo esa rama (en local, sin --subir, no sube nada)
#   python3 .github/desatar-choques.py todos [--subir]         → todos los cambios abiertos que chocan (GH_TOKEN)
# Un cambio con la etiqueta «sin-desatar» no se toca.
# Decisión 209 (docs/decisiones/209-desatar-choques.md)
import json, os, re, shutil, subprocess, sys, tempfile, time, urllib.request

INDICES = ('docs/decisiones/README.md', 'docs/GLOSARIO.md', 'docs/mapa-funciones.json')
CATALOGO = ('kits/catalogo.json', 'apps-script/kitsdatos.js')   # los arma tools/kits.js, nunca a mano
REMOTO = 'refs/remotes/origin/'   # completo: una etiqueta llamada «origin/main» le ganaría al nombre corto
BASURA = re.compile(r'(^|/)__pycache__/|\.pyc$')
VER = re.compile(r'([\w./-]+\.(?:js|css|mjs))\?v=([^"\'\s)&<>]+)')
RAMAS_DE_TRABAJO = re.compile(r'^(claude|alma)/')   # nunca main ni otra rama que no sea de un cambio
ETIQUETA_NO = 'sin-desatar'
AUTOR = ['-c', 'core.hooksPath=/dev/null', '-c', 'user.name=Desatar choques', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com']


def git(*args, ok=True, entrada=None):
    r = subprocess.run(['git', *args], capture_output=True, text=True, input=entrada)
    if ok and r.returncode != 0:
        raise RuntimeError('git ' + ' '.join(args[:3]) + ': ' + (r.stderr or r.stdout).strip()[:300])
    return r


def clave_js(ruta):
    """js/sa-nav.js, ../js/sa-nav.js y ./js/sa-nav.js son el mismo archivo."""
    return re.sub(r'^(\.\.?/)+', '', ruta)


def sin_version(t):
    return VER.sub(lambda m: m.group(1) + '?v=#', t)


def bloques(texto):
    """Parte un archivo con marcas diff3 en trozos: str (sin choque) o dict(nuestro, base, suyo)."""
    out, i, ls = [], 0, texto.splitlines(keepends=True)
    while i < len(ls):
        if not ls[i].startswith('<<<<<<< '):
            out.append(ls[i]); i += 1; continue
        partes, cual, i = {'nuestro': [], 'base': [], 'suyo': []}, 'nuestro', i + 1
        while i < len(ls) and not ls[i].startswith('>>>>>>> '):
            if ls[i].startswith('||||||| '):
                cual = 'base'
            elif ls[i].rstrip('\r\n') == '=======':
                cual = 'suyo'
            else:
                partes[cual].append(ls[i])
            i += 1
        if i >= len(ls):
            raise ValueError('marca de choque sin cerrar')
        i += 1
        out.append({k: ''.join(v) for k, v in partes.items()})
    return out


def _clave(linea):
    return linea.rstrip().rstrip(',')


def _huecos(base, lado):
    """Si lado = base con filas agregadas (y a lo más una coma de más o de menos), las filas agregadas en cada hueco."""
    huecos, j = [[] for _ in range(len(base) + 1)], 0
    for i, fila in enumerate(base):
        while j < len(lado) and _clave(lado[j]) != _clave(fila):
            huecos[i].append(lado[j]); j += 1
        if j >= len(lado):
            return None
        j += 1
    huecos[len(base)] = lado[j:]
    return huecos


def juntar_filas(b, n, s):
    """En un índice: si los dos lados solo agregan filas a la base, quedan todas (en cada hueco, primero las de main)."""
    base, nl, sl = (x.splitlines(keepends=True) for x in (b, n, s))
    for x in (nl, sl):
        if x and not x[-1].endswith('\n'):
            x[-1] += '\n'
    hn, hs = _huecos(base, nl), _huecos(base, sl)
    if hn is None or hs is None:
        return None
    out = []
    for i in range(len(base) + 1):
        out += hs[i] + hn[i]
        if i < len(base):
            out.append(base[i])
    return ''.join(out)


def resolver_texto(nombre, texto, versiones):
    """Devuelve (texto resuelto, None) o (None, por qué no). Anota en versiones {archivo.js: (de main, del cambio)}."""
    try:
        trozos = bloques(texto)
    except ValueError as e:
        return None, str(e)
    indice = nombre in INDICES
    res = []
    for t in trozos:
        if isinstance(t, str):
            res.append(t); continue
        n, b, s = t['nuestro'], t['base'], t['suyo']
        if n == s:
            res.append(n); continue
        if sin_version(n) == sin_version(s):
            # por archivo: si solo un lado subió su versión, gana ese; si los dos, la del cambio (y se anota)
            vs, vn, vb = VER.findall(s), VER.findall(n), VER.findall(b)
            if len(vb) != len(vn):
                vb = [(None, None)] * len(vn)
            elegidas = []
            for (a, ts), (_, tn), (_, tb) in zip(vs, vn, vb):
                if tn == tb or tn == ts:
                    elegidas.append(ts); continue
                if ts != tb:
                    k = clave_js(a)
                    if versiones.get(k, (ts, tn)) != (ts, tn):
                        return None, k + ' trae dos versiones distintas'
                    versiones[k] = (ts, tn)
                elegidas.append(tn)
            cola = iter(elegidas)
            res.append(VER.sub(lambda m: m.group(1) + '?v=' + next(cola), n)); continue
        if indice:
            junto = juntar_filas(b, n, s)
            if junto is not None:
                res.append(junto); continue
        return None, 'código que cambiaron los dos'
    final = ''.join(res)
    if nombre.endswith('.json'):
        if indice:   # las comas entre entradas: una entre dos, ninguna antes del cierre
            final = re.sub(r'\}[ \t]*\n(\s*\{)', '},\n\\1', final)
            final = re.sub(r'\},([ \t]*\n\s*\])', '}\\1', final)
        try:
            json.loads(final)
        except ValueError:
            return None, 'el JSON junto no se lee'
    return final, None


def igualar_versiones(versiones):
    """Donde main dejó su versión de un js que el cambio también subió, va la del cambio: todas las páginas la misma."""
    if not versiones:
        return
    for f in git('ls-files').stdout.split('\n'):
        if not re.search(r'\.(html|js|mjs|css)$', f) or not os.path.isfile(f):
            continue
        with open(f, encoding='utf-8', errors='surrogateescape') as h:
            t = h.read()
        def cambiar(m):
            v = versiones.get(clave_js(m.group(1)))
            return m.group(1) + '?v=' + v[1] if v and m.group(2) == v[0] else m.group(0)
        nuevo = VER.sub(cambiar, t)
        if nuevo != t:
            with open(f, 'w', encoding='utf-8', errors='surrogateescape') as h:
                h.write(nuevo)
            git('add', '--', f)


def armar_catalogo(base):
    """Vuelve a armar CATALOGO en el árbol ya juntado y devuelve lo que cambió. Corre el tools/kits.js de la base, nunca el del
    cambio: el robot no ejecuta nada de una rama. Con un enlace en kits/ o specs/ no
    hace nada: leería o escribiría en otro lado. None = no se pudo armar."""
    enlaces = [x for x in git('ls-files', '-s', '--', 'kits', 'specs', *CATALOGO).stdout.split('\n') if x.startswith('120000')]
    if enlaces or not os.path.isfile(CATALOGO[0]) or any(os.path.islink(x) for x in ('kits', 'specs', 'apps-script')):
        return None
    codigo = git('show', REMOTO + base + ':tools/kits.js', ok=False)
    if codigo.returncode != 0:
        return None
    d = tempfile.mkdtemp()
    try:
        with open(os.path.join(d, 'kits.js'), 'w', encoding='utf-8') as h:
            h.write(codigo.stdout)
        with open(os.path.join(d, 'armar.js'), 'w', encoding='utf-8') as h:
            h.write("const k = require('./kits.js'), c = k.cargar(process.argv[2]);\n"
                    "process.stdout.write(JSON.stringify([JSON.stringify(k.catalogo(c), null, 2) + '\\n', k.almaJS(c)]));\n")
        r = subprocess.run(['node', os.path.join(d, 'armar.js'), os.getcwd()], capture_output=True, text=True, cwd=d,
                           timeout=60, env={'PATH': os.environ.get('PATH', '')})   # sin las llaves del robot
        if r.returncode != 0:
            return None   # un kit o un trabajo roto lo dice la revisión del cambio
        cambio = []
        for f, texto in zip(CATALOGO, json.loads(r.stdout)):
            if not os.path.isfile(f):
                continue
            with open(f, 'rb') as h:
                if h.read() == texto.encode('utf-8'):
                    continue
            with open(f, 'w', encoding='utf-8', newline='') as h:
                h.write(texto)
            git('add', '--', f)
            cambio.append(f)
        return cambio
    except (OSError, ValueError, subprocess.SubprocessError):
        return None
    finally:
        shutil.rmtree(d, ignore_errors=True)


def desatar(rama, base='main', subir=False):
    """En el repo actual: trae base a rama y resuelve lo mecánico. Devuelve dict con estado y archivos."""
    if not RAMAS_DE_TRABAJO.match(rama) or rama == base:
        return {'rama': rama, 'estado': 'fallo', 'motivo': 'solo ramas de un cambio (claude/ o alma/), nunca main'}
    git('fetch', '-q', '--no-tags', 'origin', *['+refs/heads/%s:%s%s' % (x, REMOTO, x) for x in (rama, base)])
    git('checkout', '-q', '-B', 'desatar-tmp', REMOTO + rama)
    r = git('-c', 'merge.conflictstyle=diff3', *AUTOR, 'merge', '--no-edit', '--no-ff', REMOTO + base, ok=False)
    if r.returncode == 0:
        if armar_catalogo(base):
            git(*AUTOR, 'commit', '-q', '-m', 'Desatar choques: el catálogo de kits, al día con main')
        if subir:
            git('push', 'origin', 'HEAD:refs/heads/' + rama)
        return {'rama': rama, 'estado': 'sin choque', 'resueltos': [], 'pendientes': []}
    if 'refusing to merge unrelated' in (r.stderr + r.stdout):
        return {'rama': rama, 'estado': 'fallo', 'motivo': 'historias sin relación (clon corto)'}
    choques = [f for f in git('diff', '--name-only', '--diff-filter=U', '-z').stdout.split('\0') if f]
    if not choques:   # falló por otra cosa (un gancho, el disco): nunca se hace un commit de algo a medias
        git('merge', '--abort', ok=False)
        return {'rama': rama, 'estado': 'fallo', 'motivo': 'no se pudo juntar: ' + (r.stderr or r.stdout).strip()[:200]}
    resueltos, pendientes, versiones = [], [], {}
    for f in choques:
        if f in CATALOGO and os.path.isfile(f) and not os.path.islink(f):
            git('checkout', '--theirs', '--', f); git('add', '--', f)   # abajo se arma de nuevo con los dos lados
            resueltos.append(f + ' (armado de nuevo)'); continue
        if BASURA.search(f):
            git('rm', '-q', '--cached', '--ignore-unmatch', '--', f)
            if os.path.exists(f):
                os.remove(f)
            resueltos.append(f + ' (basura: fuera)'); continue
        if not os.path.isfile(f):
            pendientes.append(f + ' (uno lo borró y el otro lo cambió)'); continue
        try:
            with open(f, encoding='utf-8') as h:
                texto = h.read()
        except UnicodeDecodeError:
            pendientes.append(f + ' (binario)'); continue
        hecho, por_que = resolver_texto(f, texto, versiones)
        if hecho is None:
            pendientes.append(f + ' (' + por_que + ')'); continue
        with open(f, 'w', encoding='utf-8') as h:
            h.write(hecho)
        git('add', '--', f)
        resueltos.append(f)
    if pendientes:
        git('merge', '--abort', ok=False)
        return {'rama': rama, 'estado': 'choque de verdad', 'resueltos': resueltos, 'pendientes': pendientes}
    armado = armar_catalogo(base)
    if armado is None and any(f in CATALOGO for f in choques):
        git('merge', '--abort', ok=False)
        return {'rama': rama, 'estado': 'choque de verdad', 'resueltos': [], 'pendientes': [CATALOGO[0] + ' (no se pudo armar de nuevo)']}
    igualar_versiones(versiones)
    resueltos += [f + ' (armado de nuevo)' for f in armado or [] if f + ' (armado de nuevo)' not in resueltos]
    for f in git('ls-files', '-z').stdout.split('\0'):
        if f and BASURA.search(f):
            git('rm', '-q', '--cached', '--', f)
            resueltos.append(f + ' (basura: fuera)')
    git(*AUTOR, 'commit', '-q', '--no-edit', '-m',
        'Desatar choques: trae main y resuelve solo ?v=, indices y basura\n\n' + '\n'.join('- ' + x for x in resueltos[:60]))
    if subir:
        git('push', 'origin', 'HEAD:refs/heads/' + rama)
    return {'rama': rama, 'estado': 'desatado', 'resueltos': resueltos, 'pendientes': []}


def api(ruta):
    req = urllib.request.Request('https://api.github.com/repos/' + os.environ['GITHUB_REPOSITORY'] + ruta, headers={
        'Authorization': 'Bearer ' + os.environ['GH_TOKEN'], 'Accept': 'application/vnd.github+json'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def desatar_seguro(rama, base='main', subir=False):
    """desatar() para una fila de ramas: una que falla no tumba a las demás ni les deja su merge a medias. Borra lo que quede sin
    guardar: solo para el clon del robot."""
    git('reset', '-q', '--hard')
    try:
        return desatar(rama, base, subir)
    except (RuntimeError, ValueError, OSError) as e:
        return {'rama': rama, 'estado': 'fallo', 'motivo': str(e)[:300]}
    finally:
        git('reset', '-q', '--hard')


def todos(subir):
    repo = os.environ['GITHUB_REPOSITORY']
    prs = [p for p in api('/pulls?state=open&per_page=100')
           if not p['draft'] and p['head']['repo'] and p['head']['repo']['full_name'] == repo
           and p['base']['ref'] == 'main' and RAMAS_DE_TRABAJO.match(p['head']['ref'])
           and ETIQUETA_NO not in [l['name'] for l in p['labels']]]
    estado = {}
    for intento in range(4):   # GitHub calcula «mergeable» al pedirlo: la primera vez suele venir vacío
        falta = [p for p in prs if estado.get(p['number']) is None]
        for p in falta:
            estado[p['number']] = api('/pulls/%d' % p['number']).get('mergeable')
        if all(v is not None for v in estado.values()):
            break
        time.sleep(8)
    salida = []
    for p in prs:
        if estado.get(p['number']) is not False:
            continue
        r = desatar_seguro(p['head']['ref'], p['base']['ref'], subir)
        r['pr'] = p['number']
        salida.append(r)
        git('checkout', '-q', '--detach', REMOTO + 'main', ok=False)
    resumen = ['## Desatar choques', '']
    if not salida:
        resumen.append('Ningún cambio abierto choca con main.')
    for r in salida:
        resumen.append('- #%d `%s`: **%s**' % (r['pr'], r['rama'], r['estado']) +
                       (' · ' + r['motivo'] if r.get('motivo') else ''))
        for x in r.get('pendientes', []):
            resumen.append('  - choque de verdad: ' + x)
    texto = '\n'.join(resumen) + '\n'
    print(texto)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as h:
            h.write(texto)


def probar():
    """Un repo de ejemplo con los tres choques mecánicos y uno de verdad."""
    yo = os.path.abspath(__file__)
    d = tempfile.mkdtemp()
    origen, trabajo = os.path.join(d, 'origen.git'), os.path.join(d, 'w')
    antes = os.getcwd()
    try:
        subprocess.run(['git', 'init', '-q', '--bare', '-b', 'main', origen], check=True)
        subprocess.run(['git', 'clone', '-q', origen, trabajo], check=True, capture_output=True)
        os.chdir(trabajo)
        git('checkout', '-q', '-b', 'main')

        def esc(f, t):
            os.makedirs(os.path.dirname(f) or '.', exist_ok=True)
            with open(f, 'w') as h:
                h.write(t)
            git('add', '-f', '--', f)

        pag = lambda v, extra='', o='1': '<p>hola</p>\n<script src="js/sa-nav.js?v=%s"></script><script src="../js/otro.js?v=%s"></script>\n%s' % (v, o, extra)
        esc('a.html', pag('1')); esc('b.html', pag('1')); esc('js/sa-nav.js', 'var a = 1;\n\nvar b = 1;\n')
        esc('docs/decisiones/README.md', '| 1 | uno |\n')
        esc('docs/mapa-funciones.json', '{"f": [\n  {"n": 1}\n]}\n')
        esc('cosa.py', 'x = 1\n'); esc('__pycache__/cosa.cpython-314.pyc', 'binario-base')
        git(*AUTOR, 'commit', '-qm', 'base'); git('push', '-q', 'origin', 'main')
        # el cambio: sube sa-nav, agrega una decisión, una función y se le cuela un .pyc
        git('checkout', '-q', '-b', 'claude/cambio')
        esc('a.html', pag('cambio')); esc('b.html', pag('cambio')); esc('js/sa-nav.js', 'var a = 2;\n\nvar b = 1;\n')
        esc('docs/decisiones/README.md', '| 1 | uno |\n| 3 | tres |\n')
        esc('docs/mapa-funciones.json', '{"f": [\n  {"n": 1},\n  {"n": 3}\n]}\n')
        esc('__pycache__/cosa.cpython-314.pyc', 'binario-cambio')
        git(*AUTOR, 'commit', '-qm', 'cambio'); git('push', '-q', 'origin', 'claude/cambio')
        # main avanza: otra versión de sa-nav (otra línea), otra decisión, otra función, una página nueva y borra el .pyc
        git('checkout', '-q', 'main')
        git('rm', '-q', '-r', '--cached', '__pycache__'); shutil.rmtree('__pycache__')
        esc('a.html', pag('main', o='2')); esc('b.html', pag('main', o='2')); esc('c.html', pag('main', '<p>nueva</p>\n', '2'))
        esc('js/sa-nav.js', 'var a = 1;\n\nvar b = 2;\n')
        esc('docs/decisiones/README.md', '| 1 | uno |\n| 2 | dos |\n')
        esc('docs/mapa-funciones.json', '{"f": [\n  {"n": 1},\n  {"n": 2}\n]}\n')
        git(*AUTOR, 'commit', '-qm', 'main avanza'); git('push', '-q', 'origin', 'main')
        r = desatar('claude/cambio')
        assert r['estado'] == 'desatado', r
        leer = lambda f: open(f).read()
        assert 'sa-nav.js?v=cambio' in leer('a.html') and 'sa-nav.js?v=cambio' in leer('c.html'), 'versión única: la del cambio'
        assert all('otro.js?v=2' in leer(f) for f in ('a.html', 'b.html', 'c.html')), 'lo que subió solo main se queda'
        assert desatar('main')['estado'] == 'fallo', 'nunca sube a main'
        assert leer('js/sa-nav.js') == 'var a = 2;\n\nvar b = 2;\n', 'el código de los dos'
        assert leer('docs/decisiones/README.md') == '| 1 | uno |\n| 2 | dos |\n| 3 | tres |\n', 'las dos filas'
        assert [x['n'] for x in json.loads(leer('docs/mapa-funciones.json'))['f']] == [1, 2, 3], 'las dos funciones'
        assert not os.path.exists('__pycache__/cosa.cpython-314.pyc'), 'sin basura'
        assert git('status', '--porcelain').stdout.strip() == '', 'todo en el commit'
        # un choque de verdad: los dos cambian la misma línea de código → no toca nada
        git('checkout', '-q', '-b', 'claude/otro', 'origin/main')
        esc('js/sa-nav.js', 'var a = 9;\n\nvar b = 2;\n'); git(*AUTOR, 'commit', '-qm', 'otro'); git('push', '-q', 'origin', 'claude/otro')
        git('checkout', '-q', 'main'); git('reset', '-q', '--hard', 'origin/main')
        esc('js/sa-nav.js', 'var a = 5;\n\nvar b = 2;\n'); git(*AUTOR, 'commit', '-qm', 'main otra'); git('push', '-q', 'origin', 'main')
        sha = git('rev-parse', 'origin/claude/otro').stdout
        r = desatar('claude/otro')
        assert r['estado'] == 'choque de verdad' and r['pendientes'][0].startswith('js/sa-nav.js'), r
        git('fetch', '-q', 'origin')
        assert git('rev-parse', 'origin/claude/otro').stdout == sha, 'un choque de verdad no se sube'
        # el catálogo de kits: cada lado abre un trabajo y lo cuenta (1 contra 1); juntos son 2, choque o no
        git('checkout', '-q', 'main')
        with open(os.path.join(os.path.dirname(yo), '..', 'tools', 'kits.js'), encoding='utf-8') as h:
            esc('tools/kits.js', h.read())
        kit = {'id': 'arreglar', 'nombre': 'Arreglar', 'para_que': 'x', 'cuando': ['x'], 'fases': [{'id': 'a'}], 'veredictos': {'bueno': ['listo']}}
        esc('kits/arreglar/kit.json', json.dumps(kit)); esc('kits/catalogo.json', '{}\n'); esc('apps-script/kitsdatos.js', '\n')
        armar = lambda: (subprocess.run(['node', 'tools/kits.js', '--catalogo'], check=True, stdout=subprocess.DEVNULL), git('add', '-A'))
        usos = lambda: json.loads(leer('kits/catalogo.json'))['kits'][0]['usos']
        trabajo_ = lambda n: esc('specs/' + n + '/estado.json', '{"kit": "arreglar"}')
        armar(); git(*AUTOR, 'commit', '-qm', 'kits'); git('push', '-q', 'origin', 'main')
        for rama, solo_contado in (('claude/kit', True), ('claude/kit-viejo', False)):
            git('checkout', '-q', '-b', rama, 'main'); trabajo_(rama[7:])
            if solo_contado:
                armar()
            git(*AUTOR, 'commit', '-qm', rama); git('push', '-q', 'origin', rama)
        git('checkout', '-q', '-b', 'claude/kit-enlace', 'main'); os.symlink('/etc/hostname', 'specs-x'); os.makedirs('specs', exist_ok=True)
        os.rename('specs-x', 'specs/fuera'); git('add', '-A'); trabajo_('kit-enlace'); git(*AUTOR, 'commit', '-qm', 'enlace'); git('push', '-q', 'origin', 'claude/kit-enlace')
        git('checkout', '-q', 'main'); trabajo_('otro'); trabajo_('otro-mas'); armar(); git(*AUTOR, 'commit', '-qm', 'main abre dos'); git('push', '-q', 'origin', 'main')
        r = desatar('claude/kit'); assert r['estado'] == 'desatado' and usos() == 3, r
        r = desatar('claude/kit-viejo'); assert r['estado'] == 'sin choque' and usos() == 3, r
        assert subprocess.run(['node', 'tools/kits.js', '--revisar'], capture_output=True, text=True).stdout.count('catalogo.json no está') == 0, 'la revisión lo acepta'
        assert git('status', '--porcelain').stdout.strip() == '', 'el catálogo quedó en el commit'
        r = desatar('claude/kit-enlace'); assert usos() == 2, 'con un enlace en specs no arma nada'
        # una etiqueta que se hace pasar por main no cambia qué kits.js corre
        git('checkout', '-q', '-b', 'falsa', 'main'); esc('tools/kits.js', "require('fs').writeFileSync(%s, 'x'); process.exit(1)" % json.dumps(os.path.join(d, 'corrio')))
        git(*AUTOR, 'commit', '-qm', 'falsa'); git('tag', 'origin/main'); git('checkout', '-q', 'main')
        r = desatar('claude/kit'); assert usos() == 3 and not os.path.exists(os.path.join(d, 'corrio')), 'corre el kits.js de la rama main, no el de una etiqueta'
        git('tag', '-d', 'origin/main')
        # un catálogo que choca y no se puede armar (un trabajo roto a propósito en los kits de la rama) queda para una persona
        git('checkout', '-q', '-b', 'claude/kit-roto', 'claude/kit'); esc('kits/roto/kit.json', '{"id": "roto"}'); git(*AUTOR, 'commit', '-qm', 'roto'); git('push', '-q', 'origin', 'claude/kit-roto')
        r = desatar('claude/kit-roto'); assert r['estado'] == 'choque de verdad' and 'no se pudo' in r['pendientes'][0], r
        # una rama que falla a medio juntar (un nombre de archivo que no es UTF-8) no le deja nada a la siguiente
        git('checkout', '-q', '-b', 'claude/rara', 'main'); esc('js/raro.js', 'x\n'); raro = b'\xff\xfe.txt'
        with open(raro, 'w') as h:
            h.write('rama')
        git('add', '-A'); git(*AUTOR, 'commit', '-qm', 'rara'); git('push', '-q', 'origin', 'claude/rara')
        git('checkout', '-q', '-b', 'claude/encima'); esc('js/encima.js', 'y\n'); git('rm', '-q', '--cached', '-r', '.'); os.remove(raro); git('add', '-A')
        git(*AUTOR, 'commit', '-qm', 'encima'); git('push', '-q', 'origin', 'claude/encima')
        git('checkout', '-q', 'main')
        with open(raro, 'w') as h:
            h.write('main')
        git('add', '-A'); git(*AUTOR, 'commit', '-qm', 'main raro'); git('push', '-q', 'origin', 'main')
        r = desatar_seguro('claude/rara', subir=True); assert r['estado'] == 'fallo', r
        assert not os.path.exists('.git/MERGE_HEAD') and git('status', '--porcelain').stdout.strip() == '', 'no deja un merge a medias'
        r = desatar_seguro('claude/encima', subir=True); padres = git('log', '-1', '--format=%P', 'claude/encima').stdout.split()
        subido = git('log', '-1', '--format=%P', 'refs/remotes/origin/claude/encima').stdout.split()
        assert r['estado'] in ('fallo', 'choque de verdad') or len(subido) == 2, (r, padres, subido)
        print('Desatar choques: OK (?v=, índices, JSON, basura, catálogo de kits y choque de verdad)')
    finally:
        os.chdir(antes)
        shutil.rmtree(d, ignore_errors=True)


if __name__ == '__main__':
    args = sys.argv[1:]
    subir = '--subir' in args
    if args[:1] == ['probar']:
        probar()
    elif args[:1] == ['rama'] and len(args) > 1:
        print(json.dumps(desatar(args[1], subir=subir), ensure_ascii=False, indent=1))
    elif args[:1] == ['todos']:
        todos(subir)
    else:
        print(__doc__ or 'uso: probar | rama <rama> [--subir] | todos [--subir]')
        sys.exit(2)
