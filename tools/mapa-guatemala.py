"""Las calles de verdad del mapa propio (js/mapa-guatemala.js, «Mapa del día»; Decisión 230 (docs/decisiones/230-mapa-del-dia.md)).
Lee lo que se bajó UNA vez de OpenStreetMap (Overpass, licencia ODbL: el mapa siempre dice «© OpenStreetMap») y lo deja en un
archivo chico: sin llaves, sin pedirle nada a nadie al abrir y sin mandar dónde están las propiedades a un servicio de mapas.
Uso: python3 -I tools/mapa-guatemala.py <carpeta con gt-may.json, gt-res.json y gt-verde.json> > js/mapa-guatemala.js
Las tres consultas (Ciudad de Guatemala y Antigua; [out:json]; way(...); out tags geom;):
  gt-may    highway = motorway, trunk, primary, secondary, tertiary · 14.52,-90.63,14.71,-90.40 y 14.53,-90.76,14.58,-90.71
  gt-res    highway = residential · 14.555,-90.555,14.655,-90.465 y el centro de Antigua
  gt-verde  leisure = park, golf_course · landuse = forest · natural = wood · aeroway = runway
Formato: q = unidades por km; c = cinco clases de calle (autopista … residencial); v = verdes; a = pistas. Cada línea va en enteros
de 5 bits (como las polilíneas de Google): cuántos puntos y, por punto, lo que cambió desde el anterior.
El km se mide desde lat 14.6095, lng -90.515: x = (lng + 90.515) * 107.7 · y = -(lat - 14.6095) * 110.6 (igual en js/mapa-del-dia.js)."""
import collections, json, math, sys

Q = 250
CLASE = {'motorway': 0, 'trunk': 0, 'primary': 1, 'secondary': 2, 'tertiary': 3}
AFINA = [.007, .007, .007, .008, .010]   # cuánto se puede apartar de la calle, en km
CORTA = [.05, .05, .05, .08, .10]        # una calle más corta que esto no se dibuja
LETRAS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'


def km(p):
    return ((p['lon'] + 90.515) * 107.7, -(p['lat'] - 14.6095) * 110.6)


def simple(p, e):
    """Douglas-Peucker: quita los puntos que no cambian la forma."""
    if len(p) < 3:
        return p
    a, b = p[0], p[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    largo2, peor, k = dx * dx + dy * dy, 0, 0
    for i in range(1, len(p) - 1):
        u = 0 if largo2 == 0 else max(0, min(1, ((p[i][0] - a[0]) * dx + (p[i][1] - a[1]) * dy) / largo2))
        d = math.hypot(p[i][0] - a[0] - u * dx, p[i][1] - a[1] - u * dy)
        if d > peor:
            peor, k = d, i
    return [a, b] if peor <= e else simple(p[:k + 1], e)[:-1] + simple(p[k:], e)


def unir(lineas):
    """OpenStreetMap parte una calle en muchos tramos: los que siguen derecho se vuelven una sola línea."""
    clave = lambda q: (round(q[0], 4), round(q[1], 4))
    lineas = [l for l in lineas if len(l) > 1]
    punta, usado, sale = collections.defaultdict(list), [False] * len(lineas), []
    for i, l in enumerate(lineas):
        punta[clave(l[0])].append(i)
        punta[clave(l[-1])].append(i)
    for i in range(len(lineas)):
        if usado[i]:
            continue
        usado[i], l = True, lineas[i][:]
        for _ in (0, 1):
            while True:
                k = clave(l[-1])
                hay = [lineas[j] + [j] if clave(lineas[j][0]) == k else lineas[j][::-1] + [j] for j in punta[k] if not usado[j]]
                if not hay:
                    break

                def giro(m):
                    d = math.atan2(m[1][1] - m[0][1], m[1][0] - m[0][0]) - math.atan2(l[-1][1] - l[-2][1], l[-1][0] - l[-2][0])
                    return abs(math.atan2(math.sin(d), math.cos(d)))
                m = min(hay, key=giro)
                if giro(m) > 1:
                    break
                usado[m[-1]] = True
                l += m[1:-1]
            l.reverse()
        sale.append(l)
    return sale


def largo(l):
    return sum(math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) for i in range(1, len(l)))


def area(p):
    return abs(sum(p[i][0] * p[i - 1][1] - p[i - 1][0] * p[i][1] for i in range(len(p)))) / 2


def numero(v):
    v, s = (v << 1) if v >= 0 else ((-v << 1) - 1), ''
    while True:
        d, v = v & 31, v >> 5
        s += LETRAS[d | (32 if v else 0)]
        if not v:
            return s


def texto(lineas, e, corta=0, minimo=2):
    listas = []
    for l in lineas:
        if corta and largo(l) < corta:
            continue
        r = []
        for x, y in simple(l, e):
            p = (round(x * Q), round(y * Q))
            if not r or r[-1] != p:
                r.append(p)
        if len(r) >= minimo:
            listas.append(r)
    listas.sort(key=lambda r: (r[0][0] // 800, r[0][1]))   # vecinas juntas: los saltos son chicos y el archivo pesa menos
    s, px, py = '', 0, 0
    for r in listas:
        s += numero(len(r))
        for x, y in r:
            s += numero(x - px) + numero(y - py)
            px, py = x, y
    return s


def main(carpeta):
    lee = lambda n: [e for e in json.load(open(carpeta.rstrip('/') + '/' + n + '.json'))['elements'] if e.get('geometry')]
    calles, verdes, pistas = [[] for _ in range(5)], [], []
    for e in lee('gt-may'):
        c = CLASE.get(e['tags'].get('highway'))
        if c is not None:
            calles[c].append([km(p) for p in e['geometry']])
    calles[4] = [[km(p) for p in e['geometry']] for e in lee('gt-res')]
    for e in lee('gt-verde'):
        l = [km(p) for p in e['geometry']]
        if e['tags'].get('aeroway'):
            pistas.append(l)
        elif area(l) > .03:
            verdes.append(l)
    dia = json.load(open(carpeta.rstrip('/') + '/gt-may.json')).get('osm3s', {}).get('timestamp_osm_base', '')[:10]
    d = {'fuente': '© colaboradores de OpenStreetMap (ODbL)', 'fecha': dia, 'q': Q, 'c': [texto(unir(calles[i]), AFINA[i], CORTA[i]) for i in range(5)], 'v': texto(verdes, .03, 0, 4), 'a': texto(pistas, .02)}
    print('/* Las calles de verdad de la Ciudad de Guatemala y Antigua para el mapa propio. © colaboradores de OpenStreetMap, licencia ODbL\n'
          '   (openstreetmap.org/copyright). Datos del ' + dia + ', adaptados: solo calles, verdes y pistas, simplificados; también bajo ODbL.\n'
          '   Aquí nunca va dónde queda una propiedad: eso llega del Hub con la sesión (mapaLugares).\n'
          '   GENERADO por tools/mapa-guatemala.py: no lo edites a mano. Decisión 230 (docs/decisiones/230-mapa-del-dia.md). */')
    print('window.SAMapaGuatemala = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';')


main(sys.argv[1])
