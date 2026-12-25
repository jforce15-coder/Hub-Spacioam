#!/usr/bin/env python3
# Junta las fuentes abiertas del Modelo Alma en un JSON chico, sin llaves. Decisión 182 (docs/decisiones/182-modelo-alma.md)
# Lo corre .github/workflows/modelo-alma.yml y el Hub lo guarda (apps-script/modeloalma.js).
#   LiveBench (CC BY 4.0, livebench.ai) · Epoch AI, ECI (CC BY, epoch.ai/data) · Arena (CC BY 4.0, lmarena-ai/leaderboard-dataset)
#   Precios: OpenRouter (openrouter.ai). No es una fuente del puntaje.
# Una fuente que falla o cambia de formato no va en el JSON: el Hub conserva su último dato bueno.
#   python3 -I .github/modelo-alma-fuentes.py <salida.json>
import csv, datetime, io, json, math, re, statistics, sys, urllib.request

ARENA = 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset/resolve/main/%s/latest-00000-of-00001.parquet'
CATEGORIAS = ('spanish', 'instruction_following', 'expert', 'coding', 'longer_query')
VOTOS_MIN = 300   # con menos votos, el puntaje de Arena se mueve demasiado
MAXIMO = 20000000


def bajar(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'modelo-alma/1'})
    with urllib.request.urlopen(req, timeout=60) as r:
        d = r.read(MAXIMO + 1)
    if len(d) > MAXIMO:
        raise ValueError('demasiado grande')
    return d


def texto(url):
    return bajar(url).decode('utf-8')


def num(x):
    try:
        n = float(x)
    except (TypeError, ValueError):
        return None
    return n if math.isfinite(n) else None


def livebench():
    """El sitio no publica un índice: la lista de ediciones 2.0 («20261216») vive en su JS, y cada una en data/<edición>/table.csv."""
    base = 'https://livebench.ai/'
    js = re.search(r'src="\./(static/js/main\.[0-9a-f]+\.js)"', texto(base)).group(1)
    listas = re.findall(r'\[((?:"20\d{6}",?)+)\]', texto(base + js))
    edicion = max(re.findall(r'20\d{6}', ' '.join(listas)))
    filas = {}
    for r in csv.DictReader(io.StringIO(texto(base + 'data/%s/table.csv' % edicion))):
        v = {k: num(x) for k, x in r.items() if k != 'model'}
        filas[r['model']] = {k: x for k, x in v.items() if x is not None and 0 <= x <= 100}
    return {'publicada': '%s-%s-%s' % (edicion[:4], edicion[4:6], edicion[6:]), 'filas': filas}


def epoch():
    rs = list(csv.DictReader(io.StringIO(texto('https://epoch.ai/data/eci_scores.csv'))))
    hace = (datetime.date.today() - datetime.timedelta(days=90)).isoformat()
    return {'publicada': max(r['date'] for r in rs), 'recientes': [r['Display name'] for r in rs if r['date'] >= hace], 'filas': {r['Display name']: {'eci': float(r['eci'])} for r in rs if num(r['eci']) is not None}}


def arena():
    import pyarrow.parquet as pq
    filas, fechas = {}, []

    def leer(tabla):
        return pq.read_table(io.BytesIO(bajar(ARENA % tabla))).to_pylist()

    def poner(r, senal, valor):
        if num(valor) is None:
            return
        filas.setdefault(r['model_name'], {})[senal] = round(num(valor), 4)
        fechas.append(str(r['leaderboard_publish_date'])[:10])
    for r in leer('text'):
        if r['category'] in CATEGORIAS and (r['vote_count'] or 0) >= VOTOS_MIN:
            poner(r, r['category'], round(r['rating'], 1))
    for r in leer('search'):
        if r['category'] == 'overall' and (r['vote_count'] or 0) >= VOTOS_MIN:
            poner(r, 'search', round(r['rating'], 1))
    for r in leer('agent'):
        if r['category'] == 'overall':
            poner(r, 'agent', r['score'])
            poner(r, 'costo_tarea', r['cost_per_task_p50'])
    return {'publicada': max(fechas), 'filas': filas}


def precios():
    filas = {}
    for m in json.loads(texto('https://openrouter.ai/api/v1/models'))['data']:
        e, s = num(m['pricing'].get('prompt')), num(m['pricing'].get('completion'))
        if e and s and e > 0 and s > 0:
            filas[m['id']] = {'entrada': round(e * 1e6, 4), 'salida': round(s * 1e6, 4)}
    # Los proveedores que no guardan nada (zdr), sin los que se quedan una copia por seguridad. El de en medio: ni la oferta ni el más caro.
    zdr = {}
    for x in json.loads(texto('https://openrouter.ai/api/v1/endpoints/zdr'))['data']:
        e, s = num(x['pricing'].get('prompt')), num(x['pricing'].get('completion'))
        if x['safety_retention'] is False and x['model_id'] in filas and e and s and e > 0 and s > 0:
            zdr.setdefault(x['model_id'], []).append((e, s))
    for i, v in zdr.items():
        filas[i].update(zdr_entrada=round(statistics.median(p[0] for p in v) * 1e6, 4), zdr_salida=round(statistics.median(p[1] for p in v) * 1e6, 4))
    return {'publicada': '', 'filas': filas}


def juntar(lectores):
    out = {}
    for nombre, f in lectores.items():
        try:
            x = f()
            if len(x['filas']) < 20:
                raise ValueError('solo %d modelos' % len(x['filas']))
            json.dumps(x, allow_nan=False)   # un número roto deja fuera solo a esta fuente
            out[nombre] = x
            print('%s: %d modelos, publicada %s' % (nombre, len(x['filas']), x['publicada'] or 'hoy'))
        except Exception as e:   # una fuente caída no tumba a las demás
            print('::warning::%s no se pudo leer (%s): el Hub conserva su último dato bueno' % (nombre, type(e).__name__))
    return out


if __name__ == '__main__':
    todo = juntar({'livebench': livebench, 'epoch': epoch, 'arena': arena, 'precios': precios})
    if not todo:
        sys.exit('::error::Ninguna fuente se pudo leer')
    todo['credito'] = 'LiveBench (livebench.ai, CC BY 4.0) · Epoch AI (epoch.ai/data, CC BY) · Arena (lmarena-ai/leaderboard-dataset, CC BY 4.0) · precios: OpenRouter'
    with open(sys.argv[1], 'w', encoding='utf-8') as f:
        json.dump(todo, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
