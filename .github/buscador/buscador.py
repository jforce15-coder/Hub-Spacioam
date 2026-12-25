"""Buscador en paralelo (Juan, 23-dic-2026). Decisión 188 (docs/decisiones/188-buscador-en-paralelo.md)
Lo corre el workflow «Buscador en paralelo». Solo «pedir» y «entregar» ven la llave del Hub, y corren fuera de la caja.
  pedir     le pide al Hub las direcciones de ese id
  leer      DENTRO de la caja (caja.py), sin llave ni red: abre las páginas con Chromium (5 pestañas) y, para lo que falló por algo
            técnico, con Obscura una vez. Recibe las direcciones por la entrada y devuelve lo leído por la salida
  entregar  revisa lo leído como dato de afuera y se lo manda al Hub (o le dice que no se pudo)
El repo es público: esto nunca imprime el pedido, una dirección, un texto ni el mensaje de un error; solo el paso y cuántas."""
import asyncio
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from urllib.parse import urlsplit

import caja
import reglas

PESTANAS, SOCKET = 5, '/puerta/portero.sock'
PAGINA_S, QUIETA_S, CHROMIUM_S, OBSCURA_S = 15, 4, 50, 30
JS = """() => { const h = location.hostname, v = new Set(), e = [];
  for (const a of document.querySelectorAll('a[href]')) { const t = (a.innerText || a.title || '').replace(/\\s+/g, ' ').trim();
    if (e.length < %d && t.length >= 8 && a.hostname === h && /^https?:/.test(a.href) && a.href.length <= %d && !v.has(a.href)) { v.add(a.href); e.push({ t: t.slice(0, %d), u: a.href }); } }
  return { u: location.href, titulo: document.title.slice(0, %d), texto: (document.body ? document.body.innerText : '').slice(0, %d), enlaces: e }; }""" % (caja.ENLACES, caja.DIRECCION, caja.ROTULO, caja.TITULO, caja.LETRAS)


def hub(cuerpo, espera=200):
    """Al Hub; si su candado estaba ocupado, otra vez."""
    datos = json.dumps(dict(cuerpo, llave=os.environ['BQ_LLAVE'], id=os.environ['BQ_ID'])).encode('utf-8')
    for _ in range(4):
        req = urllib.request.Request(os.environ['BQ_HUB'], data=datos, headers={'Content-Type': 'text/plain'})
        with urllib.request.urlopen(req, timeout=espera) as r:   # el 302 de Apps Script se sigue con GET (así responde)
            j = json.loads(r.read().decode('utf-8') or '{}')
        if j.get('error') != 'ocupado':
            return j
        time.sleep(5)
    return j


def pedir():
    r = hub({'buscarPaginas': 'paginas'})
    if not r.get('ok'):
        raise RuntimeError('el Hub no dio páginas')
    with open(os.path.join(caja.carpeta(), 'pedido.json'), 'w') as f:
        json.dump(r['paginas'][:15], f)
    print('Páginas: %d' % len(r['paginas'][:15]))


def entregar():
    try:
        with open(os.path.join(caja.carpeta(), 'pedido.json')) as f:
            cuantas = len(json.load(f))
        cuerpo = {'paginas': caja.abrir_leido(os.path.join(caja.carpeta(), 'leido.json'), cuantas)}
    except Exception:
        cuerpo = {'error': 'lectura'}
    r = hub(dict(cuerpo, buscarPaginas='listo'))
    print('Hub: ok=%s' % bool(r.get('ok')))
    if not r.get('ok'):
        raise RuntimeError('el Hub no lo recibió')


# ── robots.txt, por el mismo portero ──
class SoloWeb(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(newurl).scheme not in ('http', 'https'):
            raise urllib.error.URLError('solo http y https')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def abridor(proxy):
    """Armado a mano: el que trae Python también sabe de ftp, archivos y datos, y esos no pasan por el portero."""
    a = urllib.request.OpenerDirector()
    for h in (urllib.request.ProxyHandler({'http': proxy, 'https': proxy}), urllib.request.HTTPHandler(), urllib.request.HTTPSHandler(),
              urllib.request.HTTPErrorProcessor(), urllib.request.HTTPDefaultErrorHandler(), SoloWeb(), urllib.request.UnknownHandler()):
        a.add_handler(h)
    return a


def leer_robots(origen, proxy):
    """El texto, '' si no hay (se puede leer) o None si el sitio no lo dejó ver (no se lee)."""
    abre = abridor(proxy)
    try:
        with abre.open(urllib.request.Request(origen + '/robots.txt', headers={'User-Agent': reglas.NOMBRE + '/1.0'}), timeout=8) as r:
            return r.read(512000).decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        return '' if 400 <= e.code < 500 and e.code not in (401, 403, 429) else None
    except Exception:
        return None


class Permisos:
    def __init__(self, proxy, leer=leer_robots):
        self.proxy, self.leer, self.t = proxy, leer, {}

    async def deja(self, url):
        u = urlsplit(url)
        if u.scheme not in ('http', 'https') or not u.hostname or reglas.es_red(url):
            return False
        o = '%s://%s' % (u.scheme, u.netloc)
        if o not in self.t:
            self.t[o] = asyncio.ensure_future(asyncio.to_thread(self.leer, o, self.proxy))
        txt = await self.t[o]
        return txt is not None and reglas.robots_permite(txt, url)


# ── ¿De verdad estamos en la caja? ──
def leer_archivo(ruta):
    with open(ruta) as f:
        return f.read()


def en_la_caja(lee=leer_archivo, interfaces=lambda: os.listdir('/sys/class/net'), uid=os.getuid, raiz=lambda: os.statvfs('/').f_flag):
    """Sin permisos, sin poder ganarlos, sin red y sin poder escribir. Si algo falta, no se abre ninguna página."""
    s = dict(l.split(':', 1) for l in lee('/proc/self/status').splitlines() if ':' in l)
    v = lambda k: s.get(k, '').strip()
    sin_permisos = uid() != 0 and all(v(k) and int(v(k), 16) == 0 for k in ('CapEff', 'CapPrm', 'CapBnd')) and v('NoNewPrivs') == '1' and v('Seccomp') == '2'
    sin_red = not lee('/proc/net/route').splitlines()[1:] and not any(int(lee('/sys/class/net/%s/flags' % i), 16) & 1 for i in interfaces() if i != 'lo')
    return bool(sin_permisos and sin_red and raiz() & os.ST_RDONLY)


async def puente(ruta=SOCKET):
    """La caja no tiene red: esto ofrece el socket del portero como un proxy en 127.0.0.1 para Chromium, Obscura y robots.txt."""
    async def pasar(de, a):
        try:
            while True:
                b = await de.read(65536)
                if not b:
                    break
                a.write(b)
                await a.drain()
        except Exception:
            pass
        finally:
            a.close()

    async def atender(lee, escribe):
        try:
            arriba, sube = await asyncio.open_unix_connection(ruta)
        except OSError:
            escribe.close()
            return
        await asyncio.gather(pasar(lee, sube), pasar(arriba, escribe))
    return await asyncio.start_server(atender, '127.0.0.1', 0)


# ── Chromium ──
def pagina(n, d, **mas):
    """Lo que sale de la caja por cada página leída, con las medidas que revisa caja.py."""
    return dict(mas, n=n, estado='leida', titulo=str(d.get('titulo') or '')[:caja.TITULO], texto=str(d['texto'])[:caja.LETRAS],
                enlaces=[{'t': str(e['t'])[:caja.ROTULO], 'u': str(e['u'])} for e in (d.get('enlaces') or [])[:caja.ENLACES]
                         if isinstance(e, dict) and 't' in e and re.match(r'https?://', str(e.get('u'))) and len(str(e['u'])) <= caja.DIRECCION])


async def con_chromium(urls, proxy, permisos, encerrado=False):
    """encerrado: ya se comprobó que esto corre dentro de la caja. Solo ahí Chromium va sin la suya, que pide permisos que la caja no
    da. Fuera, va con la suya y, si no abre, no se lee nada: nunca se intenta otra vez con menos protección."""
    from playwright.async_api import async_playwright
    out = [{'n': i, 'estado': 'fallo'} for i in range(len(urls))]
    async with async_playwright() as pw:
        b = await pw.chromium.launch(chromium_sandbox=not encerrado, proxy={'server': proxy, 'bypass': '<-loopback>'},
                                     args=['--disable-quic', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp'])
        c = await b.new_context(user_agent='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/%s Safari/537.36 %s/1.0' % (b.version, reglas.NOMBRE),
                                locale='es', accept_downloads=False, service_workers='block')

        async def filtro(r):
            await (r.abort() if r.request.resource_type in ('image', 'media', 'font') else r.continue_())
        await c.route('**/*', filtro)
        s = asyncio.Semaphore(PESTANAS)

        async def una(i, u):
            async with s:
                if not await permisos.deja(u):
                    out[i]['estado'] = 'robots'
                    return
                g = await c.new_page()
                try:
                    r = await g.goto(u, wait_until='domcontentloaded', timeout=PAGINA_S * 1000)
                    try:
                        await g.wait_for_load_state('networkidle', timeout=QUIETA_S * 1000)
                    except Exception:
                        pass
                    d = await g.evaluate(JS)
                    if g.url != u and not await permisos.deja(g.url):   # terminó en otra parte: lo de ese sitio también vale
                        out[i]['estado'] = 'robots'
                        return
                    e = reglas.estado(r.status if r else 0, d.get('texto'))
                    out[i] = pagina(i, d) if e == 'leida' else {'n': i, 'estado': e}
                except Exception:
                    pass
                finally:
                    try:
                        await g.close()
                    except Exception:
                        pass
        tareas = [asyncio.ensure_future(una(i, u)) for i, u in enumerate(urls)]
        await asyncio.wait(tareas, timeout=CHROMIUM_S)
        for t in tareas:
            t.cancel()
        await asyncio.gather(*tareas, return_exceptions=True)
        try:
            await asyncio.wait_for(b.close(), 5)
        except Exception:
            pass
    return out


# ── Obscura: segundo intento, sin camuflaje (nunca lleva --stealth) ──
def obscura_bin(d='/obscura'):
    """El programa que «preparar» dejó, ya con su huella comprobada (caja.py)."""
    for raiz, _, archivos in os.walk(d):
        if 'obscura' in archivos:
            return os.path.join(raiz, 'obscura')
    raise RuntimeError('sin el programa')


def obscura_orden(bin_, urls, proxy):
    return [bin_, '--obey-robots', '--proxy', proxy, 'scrape', *urls, '--concurrency', str(PESTANAS), '--format', 'json', '--quiet',
            '--eval', 'JSON.stringify(Object.assign({ablq:1},(%s)()))' % JS]


def obscura_leer(salida):
    """Lo que devolvió el JS de cada página, venga en el campo que venga."""
    out = []

    def mira(x):
        if isinstance(x, dict):
            if x.get('ablq') == 1:
                out.append(x)
            else:
                for v in x.values():
                    mira(v)
        elif isinstance(x, list):
            for v in x:
                mira(v)
        elif isinstance(x, str) and x.lstrip('"').startswith(('{"ablq":1', '{\\"ablq\\":1')):
            try:
                mira(json.loads(x))
            except ValueError:
                pass
    try:
        mira(json.loads(salida))
    except ValueError:
        for l in salida.splitlines():
            try:
                mira(json.loads(l))
            except ValueError:
                pass
    return out


async def segundo_intento(urls, out, proxy, permisos, traer=obscura_bin, correr=None):
    faltan = [i for i, p in enumerate(out) if p['estado'] == 'fallo']
    if not faltan:
        return 0
    try:
        bin_ = await asyncio.to_thread(traer)
        orden = obscura_orden(bin_, [urls[i] for i in faltan], proxy)
        correr = correr or (lambda o: subprocess.run(o, capture_output=True, text=True, timeout=OBSCURA_S, env={'PATH': '/usr/bin:/bin', 'HOME': '/tmp'}).stdout)
        leidas = obscura_leer(await asyncio.to_thread(correr, orden))
    except Exception:
        return 0
    n, llave = 0, lambda u: re.sub(r'^https?://(www\.)?|/$', '', str(u))
    for i in faltan:
        d = next((x for x in leidas if llave(x.get('u')) == llave(urls[i])), None)
        if d and reglas.estado(200, d.get('texto')) == 'leida' and await permisos.deja(str(d.get('u'))):
            out[i] = pagina(i, d, otro=True)
            n += 1
    return n


async def leer():
    if not en_la_caja():
        raise RuntimeError('esto solo corre dentro de la caja')
    urls = json.loads(sys.stdin.read())
    srv = await puente()
    proxy = 'http://127.0.0.1:%d' % srv.sockets[0].getsockname()[1]
    permisos = Permisos(proxy)
    out = await con_chromium(urls, proxy, permisos, encerrado=True)
    await segundo_intento(urls, out, proxy, permisos)
    sys.stdout.write(json.dumps(out))   # la salida de la caja la lee caja.py, no va al registro
    sys.stdout.flush()


def main():
    for k in ('no_proxy', 'NO_PROXY'):
        os.environ.pop(k, None)
    try:
        {'pedir': pedir, 'leer': lambda: asyncio.run(leer()), 'entregar': entregar}[sys.argv[1]]()
    except BaseException as e:   # el mensaje de un error puede llevar una dirección: solo su tipo
        print('::error::No salió el paso «%s» (%s).' % (sys.argv[1], type(e).__name__))
        sys.stdout.flush()
        os._exit(1)


if __name__ == '__main__':
    main()
