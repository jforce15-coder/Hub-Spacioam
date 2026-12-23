"""Buscador en paralelo (Juan, 23-dic-2026). Decisión 188 (docs/decisiones/188-buscador-en-paralelo.md)
Lo corre el workflow «Buscador en paralelo», en tres pasos separados: solo «pedir» y «entregar» ven la llave del Hub; «leer», que
abre páginas de otros, no la tiene.
  pedir     le pide al Hub las direcciones de ese id
  leer      las abre: Chromium con 5 pestañas y, para lo que falló por algo técnico, Obscura una vez
  entregar  le manda al Hub lo leído (o que no se pudo)
El repo es público: esto nunca imprime el pedido, una dirección, un texto ni el mensaje de un error; solo el paso y cuántas."""
import asyncio
import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import time
import urllib.error
import urllib.request
from urllib.parse import urlsplit

import portero
import reglas

PESTANAS, LETRAS, ENLACES = 5, 40000, 60
PAGINA_S, QUIETA_S, CHROMIUM_S, OBSCURA_S = 15, 4, 50, 30
OBSCURA_URL = 'https://github.com/h4ckf0r0day/obscura/releases/download/v0.2.9/obscura-x86_64-linux.tar.gz'
OBSCURA_SHA = 'c96b3997f6a9993b113d3f680d4c0799583dace51bc6329803b34d9ec9c71b25'
JS = """() => { const h = location.hostname, v = new Set(), e = [];
  for (const a of document.querySelectorAll('a[href]')) { const t = (a.innerText || a.title || '').replace(/\\s+/g, ' ').trim();
    if (e.length < %d && t.length >= 8 && a.hostname === h && !v.has(a.href)) { v.add(a.href); e.push({ t: t.slice(0, 120), u: a.href }); } }
  return { u: location.href, titulo: document.title.slice(0, 200), texto: (document.body ? document.body.innerText : '').slice(0, %d), enlaces: e }; }""" % (ENLACES, LETRAS)


def carpeta():
    d = os.path.join(os.environ['RUNNER_TEMP'], 'bq')
    os.makedirs(d, exist_ok=True)
    return d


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
    with open(os.path.join(carpeta(), 'pedido.json'), 'w') as f:
        json.dump(r['paginas'][:15], f)
    print('Páginas: %d' % len(r['paginas'][:15]))


def entregar():
    try:
        with open(os.path.join(carpeta(), 'leido.json')) as f:
            cuerpo = {'paginas': json.load(f)}
    except Exception:
        cuerpo = {'error': 'lectura'}
    r = hub(dict(cuerpo, buscarPaginas='listo'))
    print('Hub: ok=%s' % bool(r.get('ok')))
    if not r.get('ok'):
        raise RuntimeError('el Hub no lo recibió')


# ── robots.txt, por el mismo portero ──
def leer_robots(origen, proxy):
    """El texto, '' si no hay (se puede leer) o None si el sitio no lo dejó ver (no se lee)."""
    abre = urllib.request.build_opener(urllib.request.ProxyHandler({'http': proxy, 'https': proxy}))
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


# ── Chromium ──
def navegador():
    for c in ('google-chrome', 'chromium', 'chromium-browser'):
        r = shutil.which(c)
        if r:
            return r
    return None


async def con_chromium(urls, proxy, permisos, ruta=None, opciones=None):
    from playwright.async_api import async_playwright
    out = [{'n': i, 'estado': 'fallo'} for i in range(len(urls))]
    async with async_playwright() as pw:
        base = dict(executable_path=ruta or navegador(), proxy={'server': proxy, 'bypass': '<-loopback>'},
                    args=['--disable-quic', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp'])
        try:
            b = await pw.chromium.launch(chromium_sandbox=True, **base)
        except Exception:   # la máquina no deja usar la caja de Chromium: ella misma es desechable y este paso no tiene llaves
            b = await pw.chromium.launch(**base)
        c = await b.new_context(user_agent='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/%s Safari/537.36 %s/1.0' % (b.version, reglas.NOMBRE),
                                locale='es', accept_downloads=False, service_workers='block', **(opciones or {}))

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
                    out[i] = dict(d, n=i, estado=e) if e == 'leida' else {'n': i, 'estado': e}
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
def obscura_traer():
    with urllib.request.urlopen(OBSCURA_URL, timeout=25) as r:
        datos = r.read(200000000)
    if hashlib.sha256(datos).hexdigest() != OBSCURA_SHA:
        raise RuntimeError('la huella de Obscura no cuadra')
    d = os.path.join(carpeta(), 'obscura')
    with tarfile.open(fileobj=io.BytesIO(datos)) as t:
        t.extractall(d, filter='data')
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


async def segundo_intento(urls, out, proxy, permisos, traer=obscura_traer, correr=None):
    faltan = [i for i, p in enumerate(out) if p['estado'] == 'fallo']
    if not faltan:
        return 0
    try:
        bin_ = await asyncio.to_thread(traer)
        orden = obscura_orden(bin_, [urls[i] for i in faltan], proxy)
        correr = correr or (lambda o: subprocess.run(o, capture_output=True, text=True, timeout=OBSCURA_S, env={'PATH': '/usr/bin:/bin', 'HOME': carpeta()}).stdout)
        leidas = obscura_leer(await asyncio.to_thread(correr, orden))
    except Exception:
        return 0
    n, llave = 0, lambda u: re.sub(r'^https?://(www\.)?|/$', '', str(u))
    for i in faltan:
        d = next((x for x in leidas if llave(x.get('u')) == llave(urls[i])), None)
        if d and reglas.estado(200, d.get('texto')) == 'leida' and await permisos.deja(str(d.get('u'))):
            out[i] = {'n': i, 'estado': 'leida', 'titulo': str(d.get('titulo'))[:200], 'texto': str(d['texto'])[:LETRAS], 'enlaces': (d.get('enlaces') or [])[:ENLACES]}
            n += 1
    return n


async def leer():
    with open(os.path.join(carpeta(), 'pedido.json')) as f:
        urls = json.load(f)
    p = await portero.Portero().abrir()
    proxy = 'http://127.0.0.1:%d' % p.puerto
    permisos = Permisos(proxy)
    out = await con_chromium(urls, proxy, permisos)
    extra = await segundo_intento(urls, out, proxy, permisos)
    p.cerrar()
    with open(os.path.join(carpeta(), 'leido.json'), 'w') as f:
        json.dump(out, f)
    print('Leídas: %d de %d (%d en el segundo intento)' % (sum(x['estado'] == 'leida' for x in out), len(out), extra))


def main():
    for k in ('no_proxy', 'NO_PROXY'):
        os.environ.pop(k, None)
    try:
        {'pedir': pedir, 'leer': lambda: asyncio.run(leer()), 'entregar': entregar}[sys.argv[1]]()
    except BaseException as e:   # el mensaje de un error puede llevar una dirección: solo su tipo
        print('::error::No salió el paso «%s» (%s).' % (sys.argv[1], type(e).__name__))
        os._exit(1)


if __name__ == '__main__':
    main()
