"""Prueba de los lectores del Buscador en paralelo, sin internet: el portero, robots.txt y el segundo intento, con dobles. Cada regla
se quita una vez y su caso tiene que fallar. Decisión 188 (docs/decisiones/188-buscador-en-paralelo.md)
  python3 -I .github/buscador/prueba.py                      lo que corre en «Revisar estándares»
  <python con playwright> -I .github/buscador/prueba.py --chromium [ruta]   además, un Chromium de verdad contra sitios de mentira"""
import asyncio
import contextlib
import io
import json
import os
import sys
import tempfile
import time
import types

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
sys.dont_write_bytecode = True


def cargar(cambios=()):
    """Los tres archivos, con pedazos cambiados (para ver que la prueba se da cuenta)."""
    m = {}
    for n in ('portero', 'reglas', 'buscador'):
        t = open(os.path.join(AQUI, n + '.py'), encoding='utf-8').read()
        for a, d, b in cambios:
            if a == n:
                assert t.count(d) >= 1, 'no encontré «%s» en %s.py' % (d, n)
                t = t.replace(d, b)
        x = types.ModuleType(n)
        x.__file__ = n + '.py'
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

    async def abrir(self, M):
        self.srv = await asyncio.start_server(self.servir, '127.0.0.1', 0)
        self.puerto = self.srv.sockets[0].getsockname()[1]
        self.p = await M.portero.Portero(self.resolver, self.conectar).abrir()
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
    # la huella del programa
    M.buscador.urllib.request.urlopen, antes = (lambda *a, **k: io.BytesIO(b'otro programa')), M.buscador.urllib.request.urlopen
    with tempfile.TemporaryDirectory() as d:
        os.environ['RUNNER_TEMP'] = d
        try:
            M.buscador.obscura_traer()
            r['huella'] = False
        except RuntimeError as e:
            r['huella'] = 'huella' in str(e)
        except Exception:
            r['huella'] = False
    M.buscador.urllib.request.urlopen = antes
    w.p.cerrar()
    w.srv.close()
    return r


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


async def de_verdad(M, ruta, opciones=None):
    w = Mundo()
    proxy = await w.abrir(M)
    T = 'http://tienda.test'
    urls = [T + x for x in ('/js', '/privado/x', '/salta', '/meta', '/marco', '/no', '/vacia', '/salta-privado')] + ['http://interno.test/secreto', 'https://www.instagram.com/x']
    d = await M.buscador.con_chromium(urls, proxy, M.buscador.Permisos(proxy), ruta)
    e = [x['estado'] for x in d]
    r = {'v_js': e[0] == 'leida' and 'Q1,299' in d[0]['texto'] and d[0]['enlaces'] == [{'t': 'Escritorio Roble 120', 'u': T + '/p/1'}],
         'v_robots': e[1] == 'robots' and e[7] == 'robots' and e[9] == 'robots',
         'v_redireccion': e[2] != 'leida' and e[3] != 'leida' and e[8] != 'leida', 'v_marco': e[4] == 'leida', 'v_niega': e[5] == 'niega' and e[6] == 'fallo',
         'v_nada_interno': not any(h in ('interno.test', '169.254.169.254', '127.0.0.1') for h, _ in w.pedidos) and set(w.conexiones) == {'93.184.215.14'} and 'SECRETO' not in json.dumps(d)}
    t = time.time()
    d = await M.buscador.con_chromium(['http://lento%d.test/' % i for i in range(5)], proxy, M.buscador.Permisos(proxy), ruta)
    seg = time.time() - t
    r['v_a_la_vez'] = all(x['estado'] == 'leida' for x in d) and seg < 5
    print('  5 páginas de 1 s cada una, a la vez: %.1f s en total' % seg)
    w.p.cerrar()
    w.srv.close()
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
    ('mismo_portero', 'buscador', "'--proxy', proxy,", "'--proxy', '',"), ('huella', 'buscador', 'if hashlib.sha256(datos).hexdigest() != OBSCURA_SHA:', 'if False:'),
    ('callado', 'buscador', 'type(e).__name__', 'e'),
]


async def todos(cambios=()):
    M = cargar(cambios)
    r = await casos(M)
    r['callado'] = callado(M)
    return r


def main():
    mal = 0
    r = asyncio.run(todos())
    if '--chromium' in sys.argv:
        i = sys.argv.index('--chromium')
        r.update(asyncio.run(de_verdad(cargar(), sys.argv[i + 1] if len(sys.argv) > i + 1 else None)))
    for k, v in r.items():
        print(('✓ ' if v else '::error::Buscador en paralelo, lectores: falla ') + k)
        mal |= not v
    for caso, archivo, d, b in SIN:
        cae = not asyncio.run(todos([(archivo, d, b)])).get(caso)
        print('✓ sin su regla, «%s» falla' % caso if cae else '::error::quité la regla de «%s» en %s.py y la prueba no se dio cuenta' % (caso, archivo))
        mal |= not cae
    sys.exit(1 if mal else 0)


main()
