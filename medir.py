"""Las mismas páginas públicas con Chromium, Obscura y Agent Reach. Respeta robots.txt. Imprime solo tiempos, memoria y si se leyó bien."""
import asyncio, json, os, re, subprocess, threading, time, urllib.robotparser, urllib.request
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse
import psutil
# dirección → algo que tiene que salir en el texto si la página se leyó de verdad
P = {
 'https://example.com': r'illustrative|documentation',
 'https://es.wikipedia.org/wiki/Antigua_Guatemala': r'Sacatepéquez',
 'https://docs.python.org/3/library/asyncio-task.html': r'awaitable',
 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API': r'Request',
 'https://news.ycombinator.com': r'\d+ points?',
 'https://quotes.toscrape.com/js/': r'Einstein',
 'https://react.dev/learn': r'component',
 'https://github.com/microsoft/playwright': r'Chromium',
 'https://www.w3.org/WAI/fundamentals/accessibility-intro/': r'disabilit',
 'https://www.gov.uk/browse/driving': r'licence',
 'https://portal.sat.gob.gt/portal/': r'(?i)tributari|contribuyente',
 'https://www.inguat.gob.gt': r'(?i)turism',
 'https://www.cemaco.com': r'Q\s?\d',
 'https://www.novex.com.gt': r'Q\s?\d',
 'https://gt.epaenlinea.com': r'Q\s?\d',
 'https://www.ikea.com/es/es/cat/camas-bm003/': r'€|\d+ ?€',
 'https://www.airbnb.com/help/article/2503': r'(?i)host|guest',
 'https://www.youtube.com/watch?v=jNQXAC9IVRw': r'(?i)views|elephants',
 'https://www.reddit.com/r/Guatemala/': r'(?i)comment|votes',
 'https://www.instagram.com/airbnb/': r'(?i)\d+[.,]?\d*[KM]? followers',
 'https://www.facebook.com/airbnb/': r'(?i)followers|likes',
 'https://x.com/airbnb': r'(?i)followers',
 'https://www.linkedin.com/company/airbnb': r'(?i)followers',
}
def permitido(u):
    o = urlparse(u); r = urllib.robotparser.RobotFileParser()
    try:
        q = urllib.request.Request(f'{o.scheme}://{o.netloc}/robots.txt', headers={'User-Agent': 'Mozilla/5.0'})
        r.parse(urllib.request.urlopen(q, timeout=8).read().decode('utf-8', 'replace').splitlines()); return r.can_fetch('*', u)
    except Exception as e:
        return True if '404' in str(e) else None
class Memoria:
    """Lo más que usó el árbol de procesos, en MB (memoria propia, sin contar dos veces la compartida)."""
    def __enter__(s): s.p = 0; s.v = True; s.h = threading.Thread(target=s.mira); s.h.start(); return s
    def mira(s):
        while s.v:
            t = 0
            for c in psutil.Process().children(recursive=True):
                try: t += c.memory_full_info().uss
                except Exception: pass
            s.p = max(s.p, t); time.sleep(.25)
    def __exit__(s, *a): s.v = False; s.h.join()
async def chromium(us, n):
    from playwright.async_api import async_playwright
    out = {}
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); c = await b.new_context(); s = asyncio.Semaphore(n)
        async def una(u):
            async with s:
                g = await c.new_page()
                try:
                    await g.goto(u, wait_until='domcontentloaded', timeout=20000); 
                    try: await g.wait_for_load_state('networkidle', timeout=6000)
                    except Exception: pass
                    out[u] = await g.evaluate('document.body ? document.body.innerText : ""')
                except Exception as e: out[u] = ''
                await g.close()
        await asyncio.gather(*map(una, us)); await b.close()
    return out
def obscura(us, n):
    r = subprocess.run(['obscura', '--obey-robots', 'scrape', *us, '--concurrency', str(n), '--eval', 'document.body ? document.body.innerText : ""', '--format', 'json', '--quiet'],
                       capture_output=True, text=True, timeout=240)
    global muestra
    if n == 0: print('OBSCURA forma:', r.returncode, r.stdout[:300].replace('\n', ' '), '| err:', r.stderr[:300].replace('\n', ' '))
    out = {}
    def saca(o):
        if isinstance(o, dict):
            u = o.get('url') or o.get('input_url')
            if u: out[u] = json.dumps(o, ensure_ascii=False)
            else: [saca(x) for x in o.values()]
        elif isinstance(o, list): [saca(x) for x in o]
    try: saca(json.loads(r.stdout))
    except Exception:
        for l in r.stdout.splitlines():
            try: saca(json.loads(l))
            except Exception: pass
    return {u: next((v for k, v in out.items() if k.rstrip('/') == u.rstrip('/')), '') for u in us}
def reach(us, n):
    def una(u):
        try:
            r = subprocess.run(['agent-reach', 'read', u], capture_output=True, text=True, timeout=45); return u, r.stdout
        except Exception as e: return u, ''
    with ThreadPoolExecutor(n) as x: return dict(x.map(una, us))
def bien(u, t):
    t = t or ''
    if t.lstrip().startswith('{') and re.search(r'"ok":\s*false', t[:400]): return False
    return len(t) > 120 and bool(re.search(P[u], t))
rob = {u: permitido(u) for u in P}
us = [u for u in P if rob[u]]
print('SALTADAS por robots.txt:', [u for u in P if rob[u] is False], '· sin poder leer robots:', [u for u in P if rob[u] is None])
filas, det = [], {}
for nom, f, n in [(x + ' v' + str(v), y, 5) for v in (1, 2) for x, y in (('Chromium', chromium), ('Obscura', obscura))] + [('Chromium', chromium, 10), ('Obscura', obscura, 10)]:
    t = time.time()
    with Memoria() as m:
        try: r = asyncio.run(f(us, n)) if f is chromium else f(us, n)
        except Exception as e: print('FALLO', nom, n, repr(e)[:200]); r = {}
    ok = {u: bien(u, r.get(u)) for u in us}; det[f'{nom} {n}'] = ok
    filas.append(f'| {nom} | {n} | {time.time()-t:.1f} s | {m.p/1e6:.0f} MB | {sum(ok.values())} de {len(us)} |'); print(filas[-1], flush=True); time.sleep(5)
L = ['| Lector | Pestañas | Tiempo | Memoria máxima | Leídas bien |', '|---|---|---|---|---|', *filas, '', '| Página | ' + ' | '.join(det) + ' |', '|---|' + '---|' * len(det)]
for u in us: L.append('| ' + urlparse(u).netloc + ' | ' + ' | '.join('sí' if det[k][u] else 'no' for k in det) + ' |')
print('\n'.join(L)); open(os.environ.get('GITHUB_STEP_SUMMARY', '/dev/null'), 'a').write('\n'.join(L))
