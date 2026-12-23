"""Estudio de motion · Hacer video. Decisión 119 (docs/decisiones/119-estudio-de-motion-hyperframes.md). Lo corre el workflow «Hacer video» (.github/workflows/hacer-video.yml).

Del guion (JSON, guardado en el Hub) al MP4 en el Drive de alma@:
  1. guion  → lo pide al Hub por su id (el guion nunca viaja por GitHub: el repo es público).
  2. voz    → una toma por escena con la voz de Alma (el Hub la genera con su llave; aquí nunca hay llaves de voz).
  3. tiempo → cada escena dura lo que su voz más un respiro (o sus «segundos»); la voz se junta en una pista.
  4. subtítulos → faster-whisper da el tiempo de cada palabra; se alinean con el texto del guion (se ve lo escrito,
     con el tiempo de lo dicho).
  5. arte   → por escena «arte», el Hub la genera por su única puerta (motionArte_ → generarImagen_; mañana, la IA local).
  6. armar  → armar.py escribe la composición HyperFrames (HTML) y HyperFrames la renderiza con Chromium + ffmpeg.
  7. subir  → el Hub abre una subida a su Drive y aquí se manda el MP4 directo; luego «listo» con su id.
Privado: no imprime el guion, los textos ni los enlaces; no deja artefactos. Cualquier falla llega al Hub como «error».

Modo local (sin Hub, para probar):  python .github/motion/hacer_video.py --local guion.json --salida video.mp4
  sin voz (salvo --voz-dir con voz-1.mp3…), con arte de relleno; sirve para ver el movimiento y el contrato.
"""
import base64
import difflib
import json
import os
import re
import shutil
import subprocess
import sys
import time
import unicodedata
import urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import armar  # noqa: E402

RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
HF = os.environ.get('HF_VERSION', 'hyperframes@0.10.46')
TRABAJO = os.path.abspath('mv')
RESPIRO = 0.45     # lo que queda después de la voz de cada escena (s)
MIN_ESCENA = 2.2
MAX_TOTAL = 95.0


def hub(accion, **datos):
    """Una vuelta con el Hub (doPost: body.motion). La llave es la de «Aviso para Alma»; nunca se imprime."""
    cuerpo = dict(datos, motion=accion, llave=os.environ['MV_LLAVE'], id=os.environ['MV_ID'])
    req = urllib.request.Request(os.environ['MV_HUB'], data=json.dumps(cuerpo).encode('utf-8'),
                                 headers={'Content-Type': 'text/plain;charset=utf-8'})
    for intento in range(3):
        try:
            with urllib.request.urlopen(req, timeout=330) as r:
                j = json.loads(r.read().decode('utf-8') or '{}')
            return j
        except Exception as ex:  # el Hub a veces tarda o devuelve una página de error de Google
            if intento == 2:
                raise RuntimeError('el Hub no respondió (%s)' % type(ex).__name__)
            time.sleep(4 * (intento + 1))


def avance(paso, local):
    print('· ' + paso, flush=True)
    if not local:
        try:
            hub('avance', paso=paso)
        except Exception:
            pass


def corre(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        cola = (r.stderr or r.stdout or '')[-600:]
        raise RuntimeError('%s falló: %s' % (os.path.basename(cmd[0]), re.sub(r'https?://\S+', '<enlace>', cola)))
    return r.stdout


def duracion(ruta):
    return float(corre(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', ruta]).strip() or 0)


def normal(t):
    t = unicodedata.normalize('NFD', str(t).lower())
    return re.sub(r'[^a-z0-9ñ]', '', ''.join(c for c in t if unicodedata.category(c) != 'Mn'))


def alinear(texto, oidas, t0, dur):
    """Palabras del guion con el tiempo de las palabras oídas (faster-whisper). Se emparejan por texto normalizado; las
    que no se oyeron se reparten entre sus vecinas. Así el subtítulo dice lo escrito, con el tiempo de lo dicho."""
    escritas = str(texto).split()
    if not escritas:
        return []
    if not oidas:   # sin voz: se reparten a lo largo de la escena
        paso = max(0.2, (dur - 0.6) / len(escritas))
        return [{'t': w, 'i': t0 + 0.3 + k * paso, 'f': t0 + 0.3 + (k + 1) * paso} for k, w in enumerate(escritas)]
    a = [normal(w) for w in escritas]
    b = [normal(w['t']) for w in oidas]
    tiempos = [None] * len(escritas)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            tiempos[blk.a + k] = (oidas[blk.b + k]['i'], oidas[blk.b + k]['f'])
    # Lo que no se emparejó: entre el anterior y el siguiente conocido.
    ini_v, fin_v = oidas[0]['i'], oidas[-1]['f']
    k = 0
    while k < len(tiempos):
        if tiempos[k] is None:
            j = k
            while j < len(tiempos) and tiempos[j] is None:
                j += 1
            desde = tiempos[k - 1][1] if k > 0 else ini_v
            hasta = tiempos[j][0] if j < len(tiempos) else fin_v
            hasta = max(hasta, desde + 0.15 * (j - k))
            paso = (hasta - desde) / (j - k)
            for x in range(k, j):
                tiempos[x] = (desde + (x - k) * paso, desde + (x - k + 1) * paso)
            k = j
        else:
            k += 1
    return [{'t': w, 'i': t0 + ti, 'f': t0 + max(tf, ti + 0.08)} for w, (ti, tf) in zip(escritas, tiempos)]


def oir(modelo, ruta):
    # El audio se decodifica con ffmpeg y se le pasa a whisper como números: su lector propio (PyAV) cambia de una
    # versión a otra y tumbó el primer video real (18-dic-2026, «metadata_errors»).
    import numpy as np
    crudo = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', ruta, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'],
                           check=True, capture_output=True).stdout
    audio = np.frombuffer(crudo, np.int16).astype(np.float32) / 32768.0
    segs, _ = modelo.transcribe(audio, language='es', word_timestamps=True, vad_filter=False, beam_size=5)
    return [{'t': w.word.strip(), 'i': float(w.start), 'f': float(w.end)} for s in segs for w in (s.words or []) if w.word.strip()]


def preparar_proyecto():
    if os.path.isdir(TRABAJO):
        shutil.rmtree(TRABAJO)
    os.makedirs(os.path.join(TRABAJO, 'assets', 'fonts'))
    for f in ('Valky-Regular.otf', 'Valky-Semibold.otf'):
        shutil.copy(os.path.join(RAIZ, 'ds', 'fonts', f), os.path.join(TRABAJO, 'assets', 'fonts', f))
    # La roca oficial (tools/roca-generar.js), tal cual; como archivo .svg suelto el atributo vacío necesita su ="".
    with open(os.path.join(RAIZ, 'docs', 'plantillas', 'roca-quieta-grande.svg')) as fh:
        roca = fh.read().replace('<svg data-roca-quieta ', '<svg data-roca-quieta="" ', 1)
    # Suelta (como <img>) no hay «overflow visible»: la caja crece hasta el halo (radio 100,5) para que no salga cuadrada.
    roca = roca.replace('viewBox="-50 -50 100 100"', 'viewBox="-105 -105 210 210"', 1)
    with open(os.path.join(TRABAJO, 'assets', 'roca.svg'), 'w') as fh:
        fh.write(roca)
    with open(os.path.join(TRABAJO, 'hyperframes.json'), 'w') as fh:
        json.dump({'paths': {'blocks': 'compositions', 'components': 'compositions/components', 'assets': 'assets'}}, fh)
    with open(os.path.join(TRABAJO, 'meta.json'), 'w') as fh:
        json.dump({'id': 'estudio-motion', 'name': 'estudio-motion'}, fh)


def b64_a(ruta, b64):
    with open(ruta, 'wb') as fh:
        fh.write(base64.b64decode(b64))


def hacer(guion, local=False, voz_dir=None, salida='video.mp4'):
    escenas = guion['escenas']
    preparar_proyecto()
    A = os.path.join(TRABAJO, 'assets')
    con_voz = guion.get('voz', True) is not False
    # 2 · voz por escena
    avance('voz', local)
    tomas = {}
    for i, es in enumerate(escenas):
        if not (con_voz and str(es.get('voz') or '').strip()):
            continue
        ruta = os.path.join(A, 'voz-%d.mp3' % (i + 1))
        if local:
            if voz_dir and os.path.exists(os.path.join(voz_dir, 'voz-%d.mp3' % (i + 1))):
                shutil.copy(os.path.join(voz_dir, 'voz-%d.mp3' % (i + 1)), ruta)
                tomas[i] = ruta
            continue
        r = hub('voz', escena=i)
        if not r.get('ok'):
            raise RuntimeError('voz de la escena %d: %s' % (i + 1, r.get('error') or 'sin audio'))
        b64_a(ruta, r['mp3'])
        tomas[i] = ruta
    # 3 · tiempos
    tiempos, t = [], 0.0
    for i, es in enumerate(escenas):
        d = max(float(es.get('segundos') or 0), MIN_ESCENA)
        if i in tomas:
            d = max(d, duracion(tomas[i]) + RESPIRO + 0.25)
        tiempos.append((round(t, 3), round(d, 3)))
        t += d
    if t > MAX_TOTAL:
        raise RuntimeError('el video saldría de %.0f s; el tope es %.0f s' % (t, MAX_TOTAL))
    total = t
    # 3b · una sola pista de voz, cada toma en su escena (adelay) + silencio hasta el final
    voz = None
    if tomas:
        entradas, filtros = [], []
        for k, (i, ruta) in enumerate(sorted(tomas.items())):
            entradas += ['-i', ruta]
            ms = int((tiempos[i][0] + 0.25) * 1000)
            filtros.append('[%d:a]aresample=44100,adelay=%d|%d[a%d]' % (k, ms, ms, k))
        mezcla = ''.join('[a%d]' % k for k in range(len(tomas)))
        filtros.append('%samix=inputs=%d:normalize=0:dropout_transition=0,apad,atrim=0:%.3f[v]' % (mezcla, len(tomas), total))
        voz = os.path.join(A, 'voz.mp3')
        corre(['ffmpeg', '-y', '-v', 'error'] + entradas + ['-filter_complex', ';'.join(filtros), '-map', '[v]', '-ac', '2', '-b:a', '160k', voz])
    # 4 · subtítulos con tiempo exacto
    palabras = []
    if guion.get('subtitulos', True):
        avance('subtitulos', local)
        modelo = None
        if tomas:
            from faster_whisper import WhisperModel
            modelo = WhisperModel(os.environ.get('MV_WHISPER', 'small'), device='cpu', compute_type='int8')
        for i, es in enumerate(escenas):
            texto = str(es.get('voz') or '').strip()
            if not texto:
                continue
            oidas = oir(modelo, tomas[i]) if (modelo and i in tomas) else []
            palabras += alinear(texto, oidas, tiempos[i][0] + 0.25, tiempos[i][1])
    # 5 · arte por escena (la única puerta del Hub) o una foto de la carpeta de desarrollo
    avance('arte', local)
    assets = {}
    for i, es in enumerate(escenas):
        if es.get('tipo') != 'arte':
            continue
        if local:
            continue
        r = hub('imagen' if es.get('imagen_drive') else 'arte', escena=i)
        if r.get('ok') and r.get('base64'):
            ext = 'jpg' if 'jp' in str(r.get('mime') or '') else 'png'
            b64_a(os.path.join(A, 'arte-%d.%s' % (i + 1, ext)), r['base64'])
            assets[i] = 'assets/arte-%d.%s' % (i + 1, ext)
        else:   # sin arte, la escena sale con su fondo cálido y el texto: el video no se cae por una imagen
            print('  arte de la escena %d: sin imagen' % (i + 1), flush=True)   # el porqué no se imprime (log público)
    # 6 · armar y renderizar
    avance('render', local)
    if any(es.get('tipo') == '3d' for es in escenas):   # Three.js fijado, dentro del proyecto (nada de red al renderizar)
        corre(['npm', 'install', '--no-save', '--no-audit', '--no-fund', '--prefix', os.path.join(TRABAJO, '.lib'), 'three@0.149.0'])
        shutil.copy(os.path.join(TRABAJO, '.lib', 'node_modules', 'three', 'build', 'three.min.js'), os.path.join(A, 'three.min.js'))
    with open(os.path.join(TRABAJO, 'index.html'), 'w') as fh:
        fh.write(armar.armar(guion, tiempos, palabras, assets, 'assets/voz.mp3' if voz else None))
    env = dict(os.environ, HYPERFRAMES_SKIP_SKILLS='1', DO_NOT_TRACK='1', HYPERFRAMES_NO_TELEMETRY='1', CI='1')   # sin telemetría
    corre(['npx', '-y', HF, 'render', '-o', os.path.abspath(salida), '-q', 'delivery', '--crf', '20', '--quiet', '--no-wait'], cwd=TRABAJO, env=env)
    srt = a_srt(palabras)
    return {'duracion': round(total, 2), 'escenas': len(escenas), 'palabras': len(palabras), 'srt': srt}


def a_srt(palabras):
    def hh(s):
        ms = int(round(s * 1000))
        return '%02d:%02d:%02d,%03d' % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)
    out = []
    for k, g in enumerate(armar.grupos_subtitulos(palabras)):
        out.append('%d\n%s --> %s\n%s\n' % (k + 1, hh(g[0]['i']), hh(g[-1]['f']), ' '.join(w['t'] for w in g)))
    return '\n'.join(out)


def subir(ruta):
    """El Hub abre una subida a su Drive (en la carpeta del video) y aquí se manda el MP4 directo, sin llaves de Google."""
    tam = os.path.getsize(ruta)
    s = hub('subir', bytes=tam)
    if not s.get('ok') or not s.get('subida'):
        raise RuntimeError('el Hub no abrió la subida: %s' % (s.get('error') or '?'))
    with open(ruta, 'rb') as fh:
        datos = fh.read()
    req = urllib.request.Request(s['subida'], data=datos, method='PUT', headers={'Content-Type': 'video/mp4', 'Content-Length': str(tam)})
    with urllib.request.urlopen(req, timeout=600) as r:
        j = json.loads(r.read().decode('utf-8') or '{}')
    if not j.get('id'):
        raise RuntimeError('Drive no devolvió el archivo')
    return j['id']


def main():
    args = sys.argv[1:]
    if args and args[0] == '--local':
        guion = json.load(open(args[1]))
        salida = args[args.index('--salida') + 1] if '--salida' in args else 'video.mp4'
        voz_dir = args[args.index('--voz-dir') + 1] if '--voz-dir' in args else None
        r = hacer(guion, local=True, voz_dir=voz_dir, salida=salida)
        print(json.dumps({k: v for k, v in r.items() if k != 'srt'}))
        return
    try:
        g = hub('guion')
        if not g.get('ok'):
            raise RuntimeError('el Hub no dio el guion: %s' % (g.get('error') or '?'))
        salida = os.path.abspath('video.mp4')
        r = hacer(g['guion'], salida=salida)
        poster = os.path.abspath('poster.jpg')
        corre(['ffmpeg', '-y', '-v', 'error', '-ss', str(min(1.5, r['duracion'] / 2)), '-i', salida, '-frames:v', '1', '-vf', 'scale=540:-2', poster])
        avance('subir', False)
        archivo = subir(salida)
        with open(poster, 'rb') as fh:
            p64 = base64.b64encode(fh.read()).decode()
        fin = hub('listo', archivo=archivo, duracion=r['duracion'], palabras=r['palabras'], srt=r['srt'][:60000], poster=p64,
                  mb=round(os.path.getsize(salida) / 1048576, 2))
        if not fin.get('ok'):
            raise RuntimeError('el Hub no aceptó el video: %s' % (fin.get('error') or '?'))
        print('Listo: %.1f s, %d palabras.' % (r['duracion'], r['palabras']))
    except Exception as ex:
        motivo = re.sub(r'https?://\S+', '<enlace>', str(ex))[:300]
        # El log de un repo público lo ve cualquiera: aquí solo el tipo de falla; el detalle va al Hub (privado).
        print('::error::El video no salió (%s); el detalle quedó en el Hub: hacer_video_estado.' % type(ex).__name__)
        try:
            hub('listo', error=motivo)
        except Exception:
            pass
        sys.exit(1)


if __name__ == '__main__':
    main()
