#!/usr/bin/env python3
"""Lo alcanzado no se pierde, Decisión 191 (docs/decisiones/191-lo-alcanzado-no-se-pierde.md): «Guardar lo alcanzado» de .github/claudio/claudio.py con repos de mentira (un remoto
local, sin red) y un Hub de mentira que anota lo que le llega. Prueba que lo no subido llega a su rama claude/…, nunca a main ni
con un archivo de llaves o un dato personal, y que el relevo lo cuenta.
  python3 -I .github/claudio-guardar.py"""
import http.server
import json
import os
import subprocess
import sys
import tempfile
import threading

AQUI = os.path.dirname(os.path.abspath(__file__))
CLAUDIO = os.path.join(AQUI, 'claudio', 'claudio.py')
fallo = 0


def ok(c, m):
    global fallo
    print(('✓ ' if c else '::error::') + m)
    if not c:
        fallo = 1


recibido = []


class Hub(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        recibido.append(json.loads(self.rfile.read(int(self.headers['Content-Length'])).decode('utf-8')))
        cuerpo = b'{"ok":true}'
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def log_message(self, *a):
        pass


srv = http.server.HTTPServer(('127.0.0.1', 0), Hub)
threading.Thread(target=srv.serve_forever, daemon=True).start()

T = tempfile.mkdtemp(prefix='guardar-')
ENV = dict(os.environ, GIT_AUTHOR_NAME='Prueba', GIT_AUTHOR_EMAIL='prueba@prueba.test', GIT_COMMITTER_NAME='Prueba',
           GIT_COMMITTER_EMAIL='prueba@prueba.test', GIT_CONFIG_GLOBAL=os.path.join(T, 'gitconfig'), NO_PROXY='127.0.0.1,localhost',
           no_proxy='127.0.0.1,localhost', CL_ID='pc1000000000001', CL_HUB='http://127.0.0.1:%d/' % srv.server_port,
           CL_LLAVE='llave-de-prueba', RUNNER_TEMP=os.path.join(T, 'runner'), ANTHROPIC_API_KEY='prueba' + 'Q7w' * 8, GH_TOKEN='prueba' + 'Z3x' * 8)
TEXTO_PEDIDO = 'Quiero que el huesped de prueba reciba su aviso de llegada mañana temprano por favor'
for k in ('HTTP_PROXY', 'http_proxy'):
    ENV.pop(k, None)
open(ENV['GIT_CONFIG_GLOBAL'], 'w').write('[init]\n\tdefaultBranch = main\n[protocol "file"]\n\tallow = always\n')


def sh(d, *a, check=True):
    r = subprocess.run(list(a), cwd=d, env=ENV, capture_output=True, text=True)
    if check and r.returncode:
        raise SystemExit('falló %s: %s' % (' '.join(a), r.stderr[-300:]))
    return r.stdout.strip()


def remoto(nombre, falso='jforce15-coder'):
    """Un remoto local con su main, y un clon en T/trabajo/<nombre> cuyo origin dice github.com/<dueño>/ (pushInsteadOf lo manda al local)."""
    bare = os.path.join(T, 'remotos', nombre + '.git')
    sh(T, 'git', 'init', '-q', '--bare', bare)
    sem = os.path.join(T, 'semilla-' + nombre)
    sh(T, 'git', 'init', '-q', sem)
    open(os.path.join(sem, 'app.js'), 'w').write('var a = 1;\n')
    sh(sem, 'git', 'add', '.')
    sh(sem, 'git', 'commit', '-q', '-m', 'inicio')
    sh(sem, 'git', 'push', '-q', bare, 'HEAD:refs/heads/main')
    url = 'https://github.com/%s/%s.git' % (falso, nombre)
    with open(ENV['GIT_CONFIG_GLOBAL'], 'a') as f:
        f.write('[url "%s"]\n\tinsteadOf = %s\n' % (bare, url))
    d = os.path.join(T, 'trabajo', nombre)
    sh(T, 'git', 'clone', '-q', url, d)
    return bare, d


def correr(cwd, pedido=True):
    os.makedirs(os.path.join(ENV['RUNNER_TEMP'], 'claudio'), exist_ok=True)
    p = os.path.join(ENV['RUNNER_TEMP'], 'claudio', 'pedido.json')
    if pedido:
        json.dump({'id': ENV['CL_ID'], 'llave': 'llave-del-pedido-de-prueba', 'instruccion': TEXTO_PEDIDO,
                   'respuesta_url': 'https://script.google.com/macros/s/de-prueba-de-prueba/exec'}, open(p, 'w'))
    elif os.path.exists(p):
        os.remove(p)
    del recibido[:]
    return subprocess.run([sys.executable, '-I', COPIA, 'guardar'], cwd=cwd, env=ENV, capture_output=True, text=True)


def ramas(bare):
    return sh(T, 'git', '--git-dir', bare, 'for-each-ref', '--format=%(refname:short)', 'refs/heads').split()


# Como en el workflow: corre la copia de main, con correcciones.js a su lado (fuera del árbol que se revisa)
COPIA = os.path.join(T, 'copia', 'claudio.py')
os.makedirs(os.path.dirname(COPIA))
for o, dst in ((CLAUDIO, COPIA), (os.path.join(AQUI, 'correcciones.js'), os.path.join(T, 'copia', 'correcciones.js'))):
    open(dst, 'w', encoding='utf8').write(open(o, encoding='utf8').read())

hub_bare, hub = remoto('Hub-Spacioam')
app_bare, app = remoto('alma-app')
ajeno_bare, ajeno = remoto('ajeno', falso='otra-persona')
falso_bare, falso = remoto('falso', falso='otro.host/github.com/jforce15-coder')
main_antes = sh(T, 'git', '--git-dir', hub_bare, 'rev-parse', 'main')

# 1 · nada que guardar: no sube nada ni le escribe al Hub
r = correr(hub)
ok(r.returncode == 0 and 'Nada sin subir' in r.stdout and not recibido, '1 · sin cambios no sube nada ni anota el relevo')

# 2 · Hub en main con un cambio y un archivo nuevo; alma-app en su rama claude/ con un commit sin subir; un .env que nunca sube
open(os.path.join(hub, 'app.js'), 'a').write('var b = 2;\n')
open(os.path.join(hub, 'nuevo.js'), 'w').write('var c = 3;\n')
open(os.path.join(hub, '.env'), 'w').write('LLAVE=prueba\n')
sh(app, 'git', 'checkout', '-q', '-b', 'claude/mejora-pc1000000000001')
open(os.path.join(app, 'app.js'), 'a').write('var d = 4;\n')
sh(app, 'git', 'commit', '-qam', 'avance')
open(os.path.join(ajeno, 'app.js'), 'a').write('var e = 5;\n')
open(os.path.join(falso, 'app.js'), 'a').write('var e = 5;\n')
open(os.path.join(hub, 'foto.png'), 'wb').write(b'\x89PNG\0\0datos')
open(os.path.join(hub, 'notas.txt'), 'w').write('una nota\n')
os.makedirs(os.path.join(hub, '.claude'))
open(os.path.join(hub, '.claude', 'settings.local.json'), 'w').write('{}\n')
open(os.path.join(hub, 'raro.js'), 'wb').write(b'var x = 1;\0\n')
r = correr(hub)
ok(r.returncode == 0, '2 · guardar termina bien' + ('' if r.returncode == 0 else ': ' + r.stderr[-300:]))
ok(sh(T, 'git', '--git-dir', hub_bare, 'rev-parse', 'main') == main_antes, '2 · main del Hub no cambia')
ok('claude/guardado-pc1000000000001' in ramas(hub_bare), '2 · lo del Hub (en main) va a claude/guardado-<id>')
archivos = sh(T, 'git', '--git-dir', hub_bare, 'ls-tree', '--name-only', 'claude/guardado-pc1000000000001').split() if 'claude/guardado-pc1000000000001' in ramas(hub_bare) else []
ok('nuevo.js' in archivos and '.env' not in archivos, '2 · sube el archivo nuevo y nunca el .env')
ok(not {'foto.png', 'notas.txt', '.claude', 'raro.js'} & set(archivos), '2 · nunca sube una foto, un texto suelto, lo de .claude/ ni un archivo con bytes nulos')
ok(ramas(falso_bare) == ['main'] and 'falso' not in r.stdout, '2 · un remoto que solo dice github.com/jforce15-coder en medio no se toca')
ok('claude/mejora-pc1000000000001' in ramas(app_bare), '2 · alma-app sube su commit a su propia rama claude/')
ok(ramas(ajeno_bare) == ['main'] and 'ajeno' not in r.stdout, '2 · un repo que no es de Juan no se toca')
msg = sh(T, 'git', '--git-dir', hub_bare, 'log', '-1', '--format=%B', 'claude/guardado-pc1000000000001') if archivos else ''
ok(msg.startswith('WIP:') and '`' not in msg and 'Pedido de Alma: pc1000000000001' in msg, '2 · el commit dice WIP y de qué pedido es, sin acentos graves')
nota = recibido[0] if recibido else {}
ok(nota.get('action') == 'relevo' and nota.get('mejora') == 1 and nota.get('llave') == 'llave-del-pedido-de-prueba', '2 · anota el relevo con la llave del pedido')
ok(len(nota.get('hecho', [])) == 2 and all('sin revisar' in h for h in nota.get('hecho', [])), '2 · el relevo cuenta dónde quedó cada repo')
ok('rama' not in nota, '2 · una rama de guardado no reemplaza la rama del relevo (solo la propia del Hub)')
ok('llave-del-pedido' not in r.stdout + r.stderr and 'llave-de-prueba' not in r.stdout + r.stderr, '2 · el registro no imprime llaves')

# 3 · en su rama propia del Hub: la rama y el commit van al relevo
sh(hub, 'git', 'checkout', '-q', '-b', 'claude/mejora-pc1000000000001')
open(os.path.join(hub, 'otro.js'), 'w').write('var f = 6;\n')
r = correr(hub)
nota = recibido[0] if recibido else {}
ok(nota.get('rama') == 'claude/mejora-pc1000000000001' and len(nota.get('commit', '')) == 40, '3 · en su rama propia, la rama y el commit van al relevo')

# 4 · un dato personal en lo agregado: no sube y el registro no lo muestra
telefono = '+502 ' + '41' + '23 98' + '76'
open(os.path.join(hub, 'datos.js'), 'w').write('var tel = "%s";\n' % telefono)
antes = sh(T, 'git', '--git-dir', hub_bare, 'rev-parse', 'claude/mejora-pc1000000000001')
r = correr(hub)
ok(sh(T, 'git', '--git-dir', hub_bare, 'rev-parse', 'claude/mejora-pc1000000000001') == antes, '4 · con un teléfono real en lo agregado no sube')
ok(telefono not in r.stdout + r.stderr and 'datos.js' not in r.stdout, '4 · el registro no muestra el dato ni el archivo')
ok(any('no se pudo guardar' in h for h in (recibido[0] if recibido else {}).get('hecho', [])), '4 · el relevo dice que no se pudo guardar')

# 5 · un trozo del pedido, o el valor de una llave del job, en lo agregado: no sube
for n, txt in (('5a', TEXTO_PEDIDO[:40]), ('5b', ENV['ANTHROPIC_API_KEY']), ('5c', 'llave-del-pedido-de-prueba')):
    sh(hub, 'git', 'rm', '-q', '--cached', '--ignore-unmatch', 'datos.js', check=False)
    if os.path.exists(os.path.join(hub, 'datos.js')):
        os.remove(os.path.join(hub, 'datos.js'))
    sh(hub, 'git', 'reset', '-q', '--hard', 'origin/claude/mejora-pc1000000000001')
    open(os.path.join(hub, 'copia.js'), 'w').write('var t = "%s";\n' % txt)
    r = correr(hub)
    ok(sh(T, 'git', '--git-dir', hub_bare, 'rev-parse', 'claude/mejora-pc1000000000001') == antes and txt not in r.stdout + r.stderr,
       n + ' · ' + ('un trozo del texto del pedido' if n == '5a' else 'el valor de una llave') + ' no sube ni sale en el registro')

# 6 · git a medias (un merge sin terminar): no guarda y lo dice
open(os.path.join(hub, '.git', 'MERGE_HEAD'), 'w').write(antes + '\n')
r = correr(hub)
ok(any('a medias' in h for h in (recibido[0] if recibido else {}).get('hecho', [])), '6 · con un merge a medias no guarda y lo dice')
os.remove(os.path.join(hub, '.git', 'MERGE_HEAD'))

# 7 · sin pedido (no llegó a trabajar): no hace nada
r = correr(hub, pedido=False)
ok(r.returncode == 0 and 'Sin pedido' in r.stdout and not recibido, '7 · sin pedido no hace nada')

srv.shutdown()
sys.exit(fallo)
