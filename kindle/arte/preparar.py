"""Prepara el arte del Kindle: busca obras de dominio público en el Art Institute of Chicago, baja cada imagen, la acomoda
en la pantalla acostada (1024×758, con paspartú: marco negro fino, paspartú blanco y pie de galería), la gira para la pantalla vertical del Kindle (lo de la derecha
abajo, como kpGirar_) y la pasa a 16 grises con tramado. Salida: <out>/png/<image_id>.png y <out>/indice.json."""
import json, os, re, sys, io, urllib.parse, urllib.request, concurrent.futures as cf
from PIL import Image, ImageDraw, ImageFont, ImageOps

OUT = sys.argv[1]; os.makedirs(OUT + '/png', exist_ok=True); os.makedirs(OUT + '/jpg', exist_ok=True)
UA = {'AIC-User-Agent': 'SpacioAM-Kindle/1.0', 'User-Agent': 'SpacioAM-Kindle/1.0'}
BUSQ = [('Hokusai', 20), ('Hiroshige', 20), ('Utamaro', 8), ('Kuniyoshi', 8), ('Hasui', 6),
  ('Albrecht Durer', 15), ('Rembrandt', 15), ('Kathe Kollwitz', 10), ('Ernst Ludwig Kirchner', 10), ('Felix Vallotton', 10), ('Edvard Munch', 8),
  ('linocut', 10), ('woodcut', 10), ('etching', 8), ('engraving', 6),
  ('Claude Monet', 15), ('Pierre-Auguste Renoir', 8), ('Camille Pissarro', 8), ('Mary Cassatt', 8), ('Edgar Degas', 8), ('Gustave Caillebotte', 4), ('Georges Seurat', 4),
  ('Vincent van Gogh', 8), ('Paul Cezanne', 8), ('Paul Gauguin', 8), ('Toulouse-Lautrec', 8),
  ('El Greco', 4), ('Francisco Goya', 8), ('J.M.W. Turner', 6), ('Winslow Homer', 8), ('Whistler', 8), ('John Singer Sargent', 6)]
IMG_RE = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
def get(url, t=60):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=t).read()
def limpio(t, n):
    t = re.sub(r'<[^>]*>', ' ', str(t or '')); t = re.sub(r'\s+', ' ', t).strip(); return t[:n]
listas = []
import time
CAT_PREVIO = sys.argv[2] if len(sys.argv) > 2 else ''   # rehacer las mismas obras (p. ej. con otro estilo) sin volver a buscar
for q, n in ([] if CAT_PREVIO else BUSQ):
    time.sleep(1.2)
    u = 'https://api.artic.edu/api/v1/artworks/search?q=' + urllib.parse.quote(q) + '&query%5Bterm%5D%5Bis_public_domain%5D=true&fields=id,title,artist_title,date_display,image_id,is_public_domain&limit=' + str(n)
    try: d = json.loads(get(u)).get('data') or []
    except Exception as e: print('busqueda', q, e); d = []
    l = []
    for x in d:
        if x.get('is_public_domain') is not True or not IMG_RE.match(str(x.get('image_id') or '')): continue
        t = re.sub(r',? from the series.*$', '', re.sub(r'\s*\([^)]*\)\s*', ' ', limpio(x.get('title'), 140)), flags=re.I).strip()[:90]
        t = re.sub(r'\s+([,.;:])', r'\1', t)
        if t: l.append([x['image_id'], t, limpio(x.get('artist_title'), 50), limpio(x.get('date_display'), 30)])
    listas.append(l)
cat, vistos, i = [], set(), 0
while len(cat) < 300 and any(i < len(l) for l in listas):
    for l in listas:
        if i < len(l) and l[i][0] not in vistos: vistos.add(l[i][0]); cat.append(l[i])
    i += 1
if CAT_PREVIO: cat = json.load(open(CAT_PREVIO, encoding='utf-8'))
print('catálogo', len(cat))
F_T = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', 20)
F_A = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Regular.otf', 18)
PAL = Image.new('P', (1, 1)); PAL.putpalette(sum([[g, g, g] for g in [round(k * 255 / 15) for k in range(16)]], []) + [0] * (256 - 16) * 3)
def recorta(d, t, f, w):
    if d.textlength(t, font=f) <= w: return t
    while t and d.textlength(t + '…', font=f) > w: t = t[:-1]
    return t.rstrip() + '…'
def una(o):
    iid, tit, art, fec = o
    dst = OUT + '/png/' + iid + '.png'
    if os.path.exists(dst): return o
    try:
        b = get('https://www.artic.edu/iiif/2/' + iid + '/full/1686,/0/default.jpg', 90)
    except Exception:
        try: b = get('https://www.artic.edu/iiif/2/' + iid + '/full/843,/0/default.jpg', 90)
        except Exception as e: print('sin imagen', iid, e); return None
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert('L')
    # Paspartú B (Juan, 30-nov-2026): marco negro fino, paspartú blanco, la obra con corte en bisel y el pie de galería abajo.
    W, H, MARCO, MAT, ABAJO = 1024, 758, 8, 40, 76
    lienzo = Image.new('L', (W, H), 242)
    d = ImageDraw.Draw(lienzo)
    for k in range(MARCO): d.rectangle([k, k, W - 1 - k, H - 1 - k], outline=20)
    aw, ah = W - 2 * (MARCO + MAT), H - (MARCO + MAT) - (MARCO + ABAJO)
    obra = ImageOps.autocontrast(ImageOps.contain(im, (aw - 8, ah - 8), Image.LANCZOS), cutoff=0.5)
    ox = (W - obra.width) // 2; oy = MARCO + MAT + (ah - obra.height) // 2
    d.rectangle([ox - 5, oy - 5, ox + obra.width + 4, oy + obra.height + 4], outline=252, width=3)   # el filo claro del corte
    d.rectangle([ox - 2, oy - 2, ox + obra.width + 1, oy + obra.height + 1], outline=150, width=2)   # su sombra
    lienzo.paste(obra, (ox, oy))
    yt = H - MARCO - ABAJO / 2
    pie2 = ' · '.join([x for x in [art, fec] if x])
    d.text((W / 2, yt - 11), recorta(d, tit, F_T, W - 2 * (MARCO + MAT) - 40), font=F_T, fill=35, anchor='mm')
    if pie2: d.text((W / 2, yt + 15), recorta(d, pie2, F_A, W - 2 * (MARCO + MAT) - 40), font=F_A, fill=90, anchor='mm')
    vert = lienzo.transpose(Image.Transpose.ROTATE_270)   # 90° a la derecha: lo de la derecha queda abajo (logo del Kindle)
    q = vert.convert('RGB').quantize(palette=PAL, dither=Image.Dither.FLOYDSTEINBERG).convert('L')
    q.save(dst, optimize=True)
    return o
with cf.ThreadPoolExecutor(8) as ex: hechas = [o for o in ex.map(una, cat) if o]
json.dump(hechas, open(OUT + '/indice.json', 'w'), ensure_ascii=False)
print('listas', len(hechas))
