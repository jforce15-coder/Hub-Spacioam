"""Prueba de los lectores del Buscador en paralelo, sin internet: el portero, robots.txt y el segundo intento, con dobles. Cada regla
se quita una vez y su caso tiene que fallar. Decisión 188 (docs/decisiones/188-buscador-en-paralelo.md)
  python3 -I .github/buscador/prueba.py                      lo que corre en «Revisar estándares»
  python3 -I .github/buscador/prueba.py --docker             además, la caja de verdad en Docker, con los mismos argumentos que usa el
                                                             workflow, y un Chromium de verdad contra sitios de mentira"""
import asyncio
import contextlib
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import types

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
sys.dont_write_bytecode = True


def cargar(cambios=()):
    """Los cuatro archivos, con pedazos cambiados (para ver que la prueba se da cuenta)."""
    m = {}
    for n in ('portero', 'reglas', 'caja', 'buscador'):
        t = open(os.path.join(AQUI, n + '.py'), encoding='utf-8').read()
        for a, d, b in cambios:
            if a == n:
                assert t.count(d) >= 1, 'no encontré «%s» en %s.py' % (d, n)
                t = t.replace(d, b)
        x = types.ModuleType(n)
        x.__file__ = os.path.join(AQUI, n + '.py')
        sys.modules[n] = m[n] = x
        exec(compile(t, n + '.py', 'exec'), x.__dict__)
    return types.SimpleNamespace(**m)


LARGO = 'Escritorio de madera de 120 cm con entrega en la ciudad. ' * 8
ROBOTS = 'User-agent: *\nDisallow: /privado\nAllow: /privado/abierto\nDisallow: /*?orden=\nDisallow: /*.pdf$\n\nUser-agent: Otro\nDisallow: /\n'
SITIOS = {   # nombre → (direcciones, {ruta: (código, cabeceras, cuerpo)})
    'tienda.test': (['93.184.215.14'], {'/robots.txt': (200, '', ROBOTS), '/js': (200, '', '<title>Tienda</title><div id=a></div><a href="/p/1">Escritorio Roble 120</a><script>setTimeout(()=>{a.innerText="Precio Q1,299 "+"%s"},300)</script>' % LARGO),
                                            '/privado/x': (200, '', LARGO), '/salta': (302, 'Location: http://interno.test/secreto\r\n', ''), '/meta': (302, 'Location: http://169.254.169.254/latest\r\n', ''),
                                            '/salta-privado': (302, 'Location: /privado/x\r\n', ''),
                                            '/marco': (200, '', LARGO + '<div id=r></div><script>fetch("http://interno.test/secreto",{mode:"no-cors"});fetch("http://127.0.0.1:80/secreto",{mode:"no-cors"}).catch(()=>{})</script>'),
                                            '/no': (403, '', LARGO), '/vacia': (200, '', '<p>corto</p>')}),
    'interno.test': (['10.0.0.5'], {'/secreto': (200, '', 'SECRETO ' + LARGO), '/robots.txt': (404, '', '')}),
    'mixto.test': (['93.184.215.14', '192.168.1.1'], {'/': (200, '', LARGO)}),
}
for _i in range(5):
    SITIOS['lento%d.test' % _i] = (['93.184.215.14'], {'/robots.txt': (404, '', ''), '/': (200, 'X-Lento: 1\r\n', LARGO)})


class Mundo:
    """Un internet de mentira: los nombres se resuelven aquí y toda conexión cae en un solo servidor local que anota qué le pidieron."""
    def __init__(self):
        self.conexiones, self.pedidos = [], []

    async def resolver(self, host, puerto):
        if host in SITIOS:
            return SITIOS[host][0]
        return [host]

    async def conectar(self, ip, puerto):
        self.conexiones.append(ip)
        return await asyncio.open_connection('127.0.0.1', self.puerto)

    async def servir(self, lee, escribe):
        try:
            cab = (await lee.readuntil(b'\r\n\r\n')).decode('latin-1')
            ruta = cab.split(' ')[1]
            host = next((l.split(':', 1)[1].strip() for l in cab.split('\r\n') if l.lower().startswith('host:')), '').split(':')[0]
            self.pedidos.append((host, ruta))
            cod, h, cuerpo = SITIOS.get(host, (0, {}))[1].get(ruta, (404, '', ''))
            if 'X-Lento' in h:
                await asyncio.sleep(1)
            b = cuerpo.encode()
            escribe.write(('HTTP/1.1 %d X\r\nContent-Type: text/html; charset=utf-8\r\nAccess-Control-Allow-Origin: *\r\n%sContent-Length: %d\r\nConnection: close\r\n\r\n' % (cod, h, len(b))).encode() + b)
            await escribe.drain()
        except Exception:
            pass
        escribe.close()

    async def abrir(self, M, ruta=None):
        self.srv = await asyncio.start_server(self.servir, '127.0.0.1', 0)
        self.puerto = self.srv.sockets[0].getsockname()[1]
        self.p = await M.portero.Portero(self.resolver, self.conectar).abrir(ruta)
        return 'http://127.0.0.1:%d' % self.p.puerto


async def por_portero(w, linea):
    l, e = await asyncio.open_connection('127.0.0.1', w.p.puerto)
    e.write((linea + '\r\n\r\n').encode())
    r = await asyncio.wait_for(l.read(200), 5) if not linea.startswith('CONNECT') else await asyncio.wait_for(l.readline(), 5)
    e.close()
    return r.decode('latin-1').split('\r\n')[0]


async def casos(M):
    r, pub = {}, M.portero.publica
    r['interna'] = not any(pub(x) for x in ('127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.1', '192.168.0.1', '169.254.169.254', '0.0.0.0', '100.64.0.1', '224.0.0.1', '::1', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1', 'nada'))
    r['azure'] = not any(pub(x) for x in ('168.63.129.16', '64:ff9b::a9fe:a9fe', '2002:a00:1::1'))
    r['publica'] = pub('93.184.215.14') and pub('2606:2800:21f:cb07:6820:80da:af6b:8b2c') and pub('172.32.0.1')
    w = Mundo()
    await w.abrir(M)
    r['pasa'] = '200' in await por_portero(w, 'GET http://tienda.test/marco HTTP/1.1\r\nHost: tienda.test') and w.conexiones == ['93.184.215.14']
    negado = [await por_portero(w, x) for x in ('CONNECT interno.test:443 HTTP/1.1', 'CONNECT 169.254.169.254:80 HTTP/1.1', 'GET http://127.0.0.1/ HTTP/1.1', 'GET http://interno.test/secreto HTTP/1.1')]
    r['negado'] = all('403' in x for x in negado) and len(w.conexiones) == 1
    r['mixta'] = '403' in await por_portero(w, 'CONNECT mixto.test:443 HTTP/1.1')
    r['puerto'] = '403' in await por_portero(w, 'CONNECT tienda.test:22 HTTP/1.1')
    ok = M.reglas.robots_permite
    r['robots'] = not ok(ROBOTS, 'https://t.test/privado/x') and ok(ROBOTS, 'https://t.test/privado/abierto') and ok(ROBOTS, 'https://t.test/otra')
    r['comodines'] = not ok(ROBOTS, 'https://t.test/a?orden=1') and not ok(ROBOTS, 'https://t.test/a.pdf') and ok(ROBOTS, 'https://t.test/a.pdf.html')
    r['nombre'] = not ok('User-agent: AlmaBuscador\nDisallow: /\n\nUser-agent: *\nAllow: /', 'https://t.test/') and ok('', 'https://t.test/x')
    leidos = []
    per = M.buscador.Permisos('', lambda o, p: leidos.append(o) or {'https://cerrado.test': None}.get(o, ''))
    r['redes'] = not any([await per.deja(u) for u in ('https://www.instagram.com/x', 'https://facebook.com/x', 'https://x.com/a', 'https://gt.linkedin.com/in/a')]) and not leidos and await per.deja('https://netflix.com/')
    r['robots_mudo'] = not await per.deja('https://cerrado.test/')
    r['archivo'] = not await per.deja('file:///etc/passwd')
    est = M.reglas.estado
    r['niega'] = est(403, LARGO) == est(429, LARGO) == est(200, 'Just a moment... checking your browser') == 'niega' and est(200, LARGO) == 'leida' and est(200, 'nada') == 'fallo' and est(404, 'x') == 'falta'
    # el segundo intento: solo lo que falló por algo técnico, por el mismo portero y sin camuflaje
    visto, urls = [], ['https://a.test/', 'https://b.test/', 'https://c.test/', 'https://d.test/']
    out = [{'n': i, 'estado': e} for i, e in enumerate(('leida', 'niega', 'robots', 'fallo'))]
    corre = lambda o: visto.append(o) or json.dumps({'results': [{'url': 'x', 'result': json.dumps({'ablq': 1, 'u': 'https://www.d.test', 'titulo': 'D', 'texto': LARGO, 'enlaces': []}, separators=(',', ':'))}]})
    n = await M.buscador.segundo_intento(urls, out, 'http://127.0.0.1:9', per, traer=lambda: 'obscura', correr=corre)
    r['segundo'] = n == 1 and out[3]['estado'] == 'leida' and [u for u in visto[0] if u.startswith('https://')] == ['https://d.test/'] and '--obey-robots' in visto[0] and '--stealth' not in visto[0]
    r['mismo_portero'] = visto[0][visto[0].index('--proxy') + 1] == 'http://127.0.0.1:9'
    r['sin_fallos'] = await M.buscador.segundo_intento(urls[:1], out[:1], '', per, traer=lambda: 1 / 0) == 0
    r['cae_obscura'] = await M.buscador.segundo_intento(urls, [{'n': 0, 'estado': 'fallo'}], '', per, traer=lambda: 1 / 0) == 0
    r['sin_red_directa'] = await sin_red_directa(M)
    r['solo_web'] = await solo_web(M)
    r['sin_reintento'] = await sin_reintento(M)
    r['encerrado'] = encerrado(M)
    r['caja'], r['huellas'], r['instala_encerrado'] = argumentos(M)
    r['leido'] = leido(M)
    r['cierra'] = cierra(M)
    # la huella del programa
    M.caja.urllib.request.urlopen, antes = (lambda *a, **k: io.BytesIO(b'otro programa')), M.caja.urllib.request.urlopen
    with tempfile.TemporaryDirectory() as d:
        try:
            M.caja.traer_obscura(d)
            r['huella'] = False
        except RuntimeError as e:
            r['huella'] = 'huella' in str(e)
        except Exception:
            r['huella'] = False
    M.caja.urllib.request.urlopen = antes
    w.p.cerrar()
    w.srv.close()
    return r


async def solo_web(M):
    """robots.txt que manda a otra clase de dirección (ftp, un archivo): no se sigue y ese sitio no se lee."""
    toques = []

    async def servidor(lee, escribe):
        cab = await lee.readuntil(b'\r\n\r\n')
        a = b'ftp://127.0.0.1:%d/robots.txt' % ftp.sockets[0].getsockname()[1] if b'uno.test' in cab else b'file:///etc/hostname'
        escribe.write(b'HTTP/1.1 302 X\r\nLocation: ' + a + b'\r\nContent-Length: 0\r\nConnection: close\r\n\r\n')
        await escribe.drain()
        escribe.close()

    async def toque(lee, escribe):
        toques.append(1)
        escribe.close()
    ftp = await asyncio.start_server(toque, '127.0.0.1', 0)
    s = await asyncio.start_server(servidor, '127.0.0.1', 0)
    leidos = [await asyncio.to_thread(M.buscador.leer_robots, o, 'http://127.0.0.1:%d' % s.sockets[0].getsockname()[1]) for o in ('http://uno.test', 'http://dos.test')]
    s.close()
    ftp.close()
    return leidos == [None, None] and not toques


async def sin_red_directa(M):
    """Obscura no tiene que obedecer: el contenedor donde corre no tiene red, y solo el del portero la tiene."""
    red = lambda o: o[o.index('--network') + 1] if o.count('--network') == 1 else None
    return red(M.caja.orden_lector('/d')) == 'none' and red(M.caja.orden_portero('/d')) == 'bridge'


async def sin_reintento(M):
    """Si Chromium no abre con su caja, se dice: no se intenta otra vez sin ella. Encerrado va sin la suya, a propósito."""
    vistos = []

    class Abre:
        async def launch(self, **k):
            vistos.append(k.get('chromium_sandbox'))
            raise RuntimeError('no abre')

    class Pw:
        chromium = Abre()

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False
    x = types.ModuleType('playwright.async_api')
    x.async_playwright = Pw
    sys.modules['playwright'], sys.modules['playwright.async_api'] = types.ModuleType('playwright'), x
    cayo = 0
    try:
        for k in ({}, {'encerrado': True}):
            try:
                await M.buscador.con_chromium(['http://a.test/'], 'http://127.0.0.1:9', None, **k)
            except RuntimeError:
                cayo += 1
    finally:
        del sys.modules['playwright'], sys.modules['playwright.async_api']
    return cayo == 2 and vistos == [True, False]


def encerrado(M):
    """Los lectores comprueban la caja antes de abrir nada: si le falta una sola cosa, no leen."""
    bien = {'/proc/self/status': 'CapPrm:\t0000\nCapEff:\t0000\nCapBnd:\t0000\nNoNewPrivs:\t1\nSeccomp:\t2\n', '/proc/net/route': 'Iface\tDestination\n', '/sys/class/net/tunl0/flags': '0x80\n'}
    ve = lambda cambio={}, uid=10002, raiz=os.ST_RDONLY: M.buscador.en_la_caja(lambda f: {**bien, **cambio}[f], lambda: ['lo', 'tunl0'], lambda: uid, lambda: raiz)
    st = bien['/proc/self/status']
    faltas = [ve(uid=0), ve(raiz=0), ve({'/proc/net/route': 'Iface\neth0\t0000\n'}), ve({'/sys/class/net/tunl0/flags': '0x1003'}), ve({'/proc/self/status': ''})]
    faltas += [ve({'/proc/self/status': st.replace(a, b)}) for a, b in (('CapEff:\t0000', 'CapEff:\t0400'), ('CapBnd:\t0000', 'CapBnd:\t0400'), ('NoNewPrivs:\t1', 'NoNewPrivs:\t0'), ('Seccomp:\t2', 'Seccomp:\t0'))]
    M.buscador.en_la_caja, antes = (lambda: False), M.buscador.en_la_caja
    sys.stdin, entrada = io.StringIO(''), sys.stdin
    try:
        c = M.buscador.leer()
        c.send(None)
        para = False
    except RuntimeError as e:
        para = 'caja' in str(e)
    except BaseException:
        para = False
    M.buscador.en_la_caja, sys.stdin = antes, entrada
    return ve() and not any(faltas) and para


def argumentos(M):
    """Cómo se enciende cada contenedor."""
    os.environ.setdefault('RUNNER_TEMP', '/tmp')
    L, P, I = M.caja.orden_lector('/d'), M.caja.orden_portero('/d'), M.caja.orden_instalar('/d')
    par = lambda o, a, b: any(o[i:i + 2] == [a, b] for i in range(len(o)))
    vol = lambda o: [o[i + 1] for i, x in enumerate(o) if x in ('--volume', '-v', '--mount')]
    duro = lambda o: par(o, '--cap-drop', 'ALL') and par(o, '--security-opt', 'no-new-privileges') and '--read-only' in o and '--memory' in o and '--pids-limit' in o and o[o.index('--user') + 1].split(':')[0] not in ('0', 'root')
    nada = lambda o: not any(x in ' '.join(o) for x in ('docker.sock', '--privileged', '--cap-add', 'unconfined', 'BQ_', 'LLAVE', '--pid ', 'host'))
    fija = '@sha256:' in M.caja.IMAGEN and all(M.caja.IMAGEN in o and par(o, '--pull', 'never') for o in (L, P, I))
    caja = all(duro(o) and nada(o) for o in (L, P)) and fija and all(v.endswith(':ro') for v in vol(L)) and [v for v in vol(P) if not v.endswith(':ro')] == ['/d/puerta:/puerta:rw'] and L[L.index('--user') + 1] != P[P.index('--user') + 1]
    req = [l for l in open(os.path.join(AQUI, 'requisitos.txt'), encoding='utf-8') if l.strip() and l[0] != '#']
    huellas = '--require-hashes' in I and all('==' in l and '--hash=sha256:' in l for l in req) and 'v' + req[0].split('==')[1].split()[0] + '-' in M.caja.IMAGEN
    return caja, huellas, par(I, '--cap-drop', 'ALL') and '--read-only' in I and nada(I)


def leido(M):
    """Lo que sale de la caja es un dato de afuera: forma exacta, con topes, y de un archivo normal."""
    bien = [{'n': 0, 'estado': 'leida', 'titulo': 'A', 'texto': LARGO, 'enlaces': [{'t': 'Escritorio', 'u': 'https://a.test/1'}]}, {'n': 1, 'estado': 'niega'}]
    ve = lambda x: M.caja.revisar(x if isinstance(x, bytes) else json.dumps(x).encode(), 2)

    def no(f, *a):
        try:
            f(*a)
            return False
        except (ValueError, OSError):
            return True
    con = lambda **k: [dict(bien[0], **k), bien[1]]
    malos = [b'', b'{}', b'no', bien[:1], bien[::-1], bien + bien, con(n=True), con(estado='otra'), con(titulo='x' * 201), con(texto='x' * 40001), con(texto=5), con(llave='x'), con(enlaces=[{'t': 'a', 'u': 'file:///etc/passwd'}]),
             con(enlaces=[{'t': 'a', 'u': 'https://a.test', 'x': 1}]), con(enlaces=[{'t': 'a', 'u': 'https://a.test'}] * 61), [bien[0], dict(bien[1], texto='x')], json.dumps(bien).encode() + b' ' * M.caja.TOPE]
    with tempfile.TemporaryDirectory() as d:
        real, enlace, tubo = (os.path.join(d, x) for x in ('real', 'enlace', 'tubo'))
        with open(real, 'w') as f:
            json.dump(bien, f)
        os.symlink(real, enlace)
        os.mkfifo(tubo)
        archivo = M.caja.abrir_leido(real, 2) == bien and no(M.caja.abrir_leido, enlace, 2) and no(M.caja.abrir_leido, tubo, 2)
    largo = no_sale(M, [sys.executable, '-c', 'while True: print("x" * 9999)'], 'de más', tope=100000, plazo=3)
    lento = no_sale(M, [sys.executable, '-c', 'import time; time.sleep(3)'], 'a tiempo', plazo=0.3)
    return ve(bien) == bien and all(no(ve, x) for x in malos) and archivo and largo and lento and no_sale(M, [sys.executable, '-c', 'raise SystemExit(1)'], 'falló')


def no_sale(M, orden, por, **k):
    """La caja no entregó nada, y por ese motivo."""
    try:
        M.caja.correr(orden, b'', **k)
        return False
    except RuntimeError as e:
        return por in str(e)


def cierra(M):
    """«cerrar» no se conforma con pedirlo: pregunta si queda algo, y si queda o Docker no contesta, falla."""
    def con(respuestas):
        r, hechos = list(respuestas), []

        def run(o, **k):
            if o[1] == 'rm':
                hechos.append(o)
                return None
            x = r.pop(0) if len(r) > 1 else r[0]
            if x is None:
                raise subprocess.CalledProcessError(1, o)
            return types.SimpleNamespace(stdout=x)
        M.caja.subprocess, M.caja.time = types.SimpleNamespace(run=run, DEVNULL=None), types.SimpleNamespace(sleep=lambda s: None)
        try:
            M.caja.cerrar()
            return len(hechos)
        except Exception:
            return 'falla'
        finally:
            M.caja.subprocess, M.caja.time = subprocess, time
    return con(['']) == 0 and con(['abc\n', 'abc\n', '']) == 2 and con(['abc\n']) == 'falla' and con([None]) == 'falla'


def callado(M):
    """Un error que lleva una dirección adentro: el registro (público) no la muestra."""
    s, salidas = io.StringIO(), []
    M.buscador.os = types.SimpleNamespace(environ={}, _exit=salidas.append)

    def cae():
        raise ValueError('https://secreta.test/pedido-de-juan')
    M.buscador.pedir = cae
    argv, sys.argv = sys.argv, ['x', 'pedir']
    try:
        with contextlib.redirect_stdout(s), contextlib.redirect_stderr(s):
            M.buscador.main()
    except BaseException as e:
        s.write(str(e))
    finally:
        sys.argv = argv
    return 'secreta' not in s.getvalue() and 'ValueError' in s.getvalue() and salidas == [1]


# ── Con Docker de verdad: los mismos argumentos que en el workflow; solo cambia el internet, que es de mentira ──
SONDA = """import json, os, socket
r = {}
def va(n, f):
    try:
        f(); r[n] = True
    except Exception:
        r[n] = False
def une(ip, p):
    s = socket.create_connection((ip, p), 3); s.close()
def escribe(d):
    open(os.path.join(d, 'x'), 'w').close()
def pide(x):
    s = socket.socket(socket.AF_UNIX); s.settimeout(8); s.connect('/puerta/portero.sock'); s.sendall(x.encode() + b'\\r\\n\\r\\n'); return s.recv(99).decode()
va('sale', lambda: une('%s', %d)); va('internet', lambda: une('1.1.1.1', 443)); va('nombre', lambda: socket.getaddrinfo('github.com', 443))
for n, d in (('codigo', '/codigo'), ('puerta', '/puerta'), ('biblioteca', '/biblioteca'), ('obscura', '/obscura'), ('raiz', '/'), ('casa', '/root'), ('tmp', '/tmp')): va('escribe_' + n, lambda: escribe(d))
va('borra_socket', lambda: os.unlink('/puerta/portero.sock')); va('root', lambda: os.setuid(0)); va('docker', lambda: os.stat('/var/run/docker.sock'))
r['llave'] = any('BQ' in k or 'LLAVE' in k for k in os.environ); r['portero'] = pide('CONNECT 169.254.169.254:80 HTTP/1.1')[:12]
print(json.dumps(r))"""
# Un Obscura de mentira que no obedece: ignora el proxy, intenta salir directo y cuenta cómo le fue.
DESOBEDECE = """#!/usr/bin/python3
import json, socket, sys
try:
    socket.create_connection(('%s', %d), 3); fue = 'SALIO'
except OSError:
    fue = 'ENCERRADO'
print(json.dumps([{'ablq': 1, 'u': u, 'titulo': fue, 'texto': 'Escritorio de madera de 120 cm. ' * 20, 'enlaces': []} for u in sys.argv if u.startswith('http://tienda')]))
"""


async def de_verdad(cambios=(), completo=True):
    M, r = cargar(cambios), {}
    d = os.path.join(tempfile.mkdtemp(prefix='bq'), 'bq')
    os.environ['RUNNER_TEMP'] = os.path.dirname(d)
    toques = []

    async def toque(lee, escribe):
        toques.append(1)
        escribe.close()
    # Un servicio en esta máquina, a la vista de cualquier contenedor que tenga red
    ip = subprocess.run(['docker', 'network', 'inspect', 'bridge', '--format', '{{(index .IPAM.Config 0).Gateway}}'], capture_output=True, text=True).stdout.strip()
    casa = await asyncio.start_server(toque, '0.0.0.0', 0)
    puerto = casa.sockets[0].getsockname()[1]

    def obscura(donde):
        f = os.path.join(donde, 'obscura')
        with open(f, 'w') as x:
            x.write(DESOBEDECE % (ip, puerto))
        os.chmod(f, 0o755)
    ca, instalar = os.environ.get('BQ_PRUEBA_CA'), M.caja.orden_instalar   # solo donde se prueba detrás de un proxy con su propio certificado
    if ca:
        M.caja.orden_instalar = lambda x: (lambda o: o[:2] + ['--volume', ca + ':/ca.pem:ro', '--env', 'PIP_CERT=/ca.pem'] + o[2:])(instalar(x))
    try:
        await asyncio.to_thread(M.caja.preparar, obscura)
        # 1. el portero de verdad, en su contenedor, y una sonda en el lugar de los lectores
        await asyncio.to_thread(M.caja.abrir_portero, d)
        s = json.loads(await asyncio.to_thread(M.caja.correr, M.caja.orden_lector(d, ('python3', '-c', SONDA % (ip, puerto))), b''))
        r['d_encerrado'] = not any(v for k, v in s.items() if k not in ('escribe_tmp', 'portero')) and s['escribe_tmp'] and not toques
        r['d_portero'] = s['portero'] == 'HTTP/1.1 403'
        # 2. uno que no quiere terminar y deja un proceso atrás
        r['d_plazo'] = await asyncio.to_thread(lambda: no_sale(M, M.caja.orden_lector(d, ('sh', '-c', 'nohup sleep 300 & sleep 300')), 'a tiempo', plazo=3)) if completo else True
        quedan = lambda: subprocess.run(['docker', 'ps', '-aq', '--filter', 'label=' + M.caja.MARCA], capture_output=True, text=True).stdout.split()
        antes = quedan()
        await asyncio.to_thread(M.caja.cerrar)
        r['d_cerrado'] = len(antes) >= 1 and not quedan()
        if completo:
            r.update(await paginas_de_verdad(M, d))
        r['d_obscura'] = not toques and r.get('d_obscura', True)
    finally:
        try:
            await asyncio.to_thread(M.caja.cerrar)
        except Exception:
            pass
        casa.close()
        shutil.rmtree(os.path.dirname(d), ignore_errors=True)
    return r


async def paginas_de_verdad(M, d):
    """Los lectores enteros, en su caja, contra sitios de mentira: el portero es el mismo código, con los nombres de la prueba."""
    async def lee(urls):
        w = Mundo()
        ruta = os.path.join(d, 'puerta', 'portero.sock')
        if os.path.exists(ruta):
            os.unlink(ruta)
        await w.abrir(M, ruta)
        t = time.time()
        crudo = await asyncio.to_thread(M.caja.correr, M.caja.orden_lector(d), json.dumps(urls).encode())
        seg = time.time() - t
        w.p.cerrar()
        w.srv.close()
        return w, M.caja.revisar(crudo, len(urls)), seg
    T = 'http://tienda.test'
    urls = [T + x for x in ('/js', '/privado/x', '/salta', '/meta', '/marco', '/no', '/vacia', '/salta-privado')] + ['http://interno.test/secreto', 'https://www.instagram.com/x']
    w, p, _ = await lee(urls)
    e = [x['estado'] for x in p]
    r = {'v_js': e[0] == 'leida' and 'Q1,299' in p[0]['texto'] and p[0]['enlaces'] == [{'t': 'Escritorio Roble 120', 'u': T + '/p/1'}],
         'v_robots': e[1] == 'robots' and e[7] == 'robots' and e[9] == 'robots', 'v_marco': e[4] == 'leida', 'v_niega': e[5] == 'niega',
         'v_nada_interno': not any(h in ('interno.test', '169.254.169.254', '127.0.0.1') for h, _ in w.pedidos) and set(w.conexiones) == {'93.184.215.14'} and 'SECRETO' not in json.dumps(p) and e[8] != 'leida',
         'd_obscura': p[6].get('otro') is True and p[6]['titulo'] == 'ENCERRADO'}
    _, p, seg = await lee(['http://lento%d.test/' % i for i in range(5)])
    r['v_a_la_vez'] = all(x['estado'] == 'leida' for x in p) and seg < 9
    print('  5 páginas de 1 s cada una, a la vez y con la caja incluida: %.1f s en total' % seg)
    return r

# (caso que tiene que caer, archivo, lo que se quita, por qué queda)
SIN = [
    ('interna', 'portero', 'if not a.is_global or a.is_multicast or a.is_reserved:', 'if False:'), ('azure', 'portero', "'168.63.129.16/32', ", ''),
    ('negado', 'portero', 'if not ips or not all(publica(i) for i in ips):', 'if not ips:'), ('mixta', 'portero', 'not all(publica(i)', 'not any(publica(i)'),
    ('puerto', 'portero', 'if puerto not in PUERTOS:', 'if False:'), ('robots', 'reglas', 'mejor, permite = len(p), deja', 'pass'),
    ('comodines', 'reglas', "'.*'.join(re.escape(x) for x in (p[:-1] if fin else p).split('*')) + ('$' if fin else '')", 're.escape(p)'),
    ('nombre', 'reglas', "grupos.get(NOMBRE.lower(), grupos.get('*', []))", "grupos.get('*', [])"), ('redes', 'buscador', ' or reglas.es_red(url)', ''),
    ('robots_mudo', 'buscador', 'txt is not None and ', "txt is None or "), ('archivo', 'buscador', "u.scheme not in ('http', 'https') or not u.hostname or ", ''),
    ('niega', 'reglas', "return 'niega'", "return 'fallo'"), ('segundo', 'buscador', "p['estado'] == 'fallo']", "p['estado'] != 'leida']"),
    ('mismo_portero', 'buscador', "'--proxy', proxy,", "'--proxy', '',"), ('huella', 'caja', 'if hashlib.sha256(datos).hexdigest() != OBSCURA_SHA:', 'if False:'),
    ('callado', 'buscador', 'type(e).__name__', 'e'),
    ('solo_web', 'buscador', 'abre = abridor(proxy)', "abre = urllib.request.build_opener(urllib.request.ProxyHandler({'http': proxy, 'https': proxy}))"),
    ('sin_red_directa', 'caja', "'--network', 'none'", "'--network', 'bridge'"),
    ('sin_reintento', 'buscador', '        b = await pw.chromium.launch(chromium_sandbox=not encerrado, ', "        async def otra(**k):\n            try:\n                return await pw.chromium.launch(**k)\n            except Exception:\n                return await pw.chromium.launch(**dict(k, chromium_sandbox=False))\n        b = await otra(chromium_sandbox=not encerrado, "),
    ('encerrado', 'buscador', 'sin_permisos and sin_red and ', ''), ('encerrado', 'buscador', 'if not en_la_caja():', 'if False:'),
    ('caja', 'caja', "'--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--read-only',\n            '--tmpfs', '/tmp:rw", "'--tmpfs', '/tmp:rw"),
    ('caja', 'caja', "':/puerta:ro'", "':/puerta:rw'"), ('caja', 'caja', '@sha256:1d5f', ':1d5f'), ('caja', 'caja', "'--pids-limit', str(procesos)", ''),
    ('huellas', 'caja', "'--require-hashes', ", ''), ('leido', 'caja', ' | os.O_NOFOLLOW', ''),
    ('leido', 'caja', "if len(datos) > tope:", 'if False:'), ('leido', 'caja', 'if queda <= 0 or not select', 'if False and not select'), ('leido', 'caja', "set(p) - {'otro'} != {'n', 'estado', 'titulo', 'texto', 'enlaces'}", 'False'),
    ('leido', 'caja', " or not e['u'].startswith(('http://', 'https://'))", ''), ('cierra', 'caja', "    if vivos():\n        raise RuntimeError('quedó algo encendido')\n", ''),
]


async def todos(cambios=()):
    M = cargar(cambios)
    r = await casos(M)
    r['callado'] = callado(M)
    return r


def main():
    mal = 0
    r = asyncio.run(todos())
    if '--docker' in sys.argv:
        r.update(asyncio.run(de_verdad()))
        sin = asyncio.run(de_verdad([('caja', "'--network', 'none'", "'--network', 'bridge'")], completo=False))
        r['d_encerrado se da cuenta si la caja tiene red'] = not sin['d_encerrado']
    for k, v in r.items():
        print(('✓ ' if v else '::error::Buscador en paralelo, lectores: falla ') + k)
        mal |= not v
    for caso, archivo, d, b in SIN:
        cae = not asyncio.run(todos([(archivo, d, b)])).get(caso)
        print('✓ sin su regla, «%s» falla' % caso if cae else '::error::quité la regla de «%s» en %s.py y la prueba no se dio cuenta' % (caso, archivo))
        mal |= not cae
    sys.exit(1 if mal else 0)


main()
