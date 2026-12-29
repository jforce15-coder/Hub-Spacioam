/* Prueba con dobles del Estudio de motion (apps-script/motion.js, .github/motion/; Juan, 18-dic-2026: «Deberíamos de
   armar esto para cuando tengamos que armar videos, o para cuando tengamos que desarrollar motions o graphics».
   Decisión 119), sin Sheets, Drive, GitHub, ElevenLabs ni IA de verdad.
   1. El guion: las plantillas del repo pasan; un tipo raro, una lista sin puntos, una voz larga o un video largo, no.
   2. El costo se estima antes de gastar; un video que pasa el tope por video o el del día no se lanza; ESTUDIO = 0 apaga.
   3. Pedir: guarda el guion en Drive (nunca en GitHub) y lanza «hacer-video» solo con el id.
   4. Lo que pide el workflow: sin la llave, nada; solo el texto de SU guion (una escena sin voz no habla); la voz se
      reusa en un reintento (no paga dos veces) y no pasa el tope por video.
   5. Una sola puerta del arte: motion.js llama a generarImagen_ solo dentro de motionArte_, y nadie más llama a motionArte_.
   6. La composición (armar.py) cumple el contrato de HyperFrames: cada clip con su tiempo, la línea de tiempo registrada,
      nada de reloj, azar ni red; la roca es la oficial.
   7. Privado: el workflow solo recibe el id, no deja artefactos y no imprime la llave.
   Decisión 119 (docs/decisiones/119-estudio-de-motion-hyperframes.md).
   node .github/motion.js [raíz del repo] */
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const RAIZ = process.argv[2] || path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const LLAVE = 'llave-de-prueba';
const PLANT = ['explica-funcion', 'reel-apartamento', 'titulo-logo'].map(n => JSON.parse(leer('.github/motion/plantillas/' + n + '.json')));

function caja(props) {
  const filas = [['cab']], gh = [], usos = [], tts = [], drive = {}, gen = [];
  let nid = 0;
  const carpeta = id => ({
    getId: () => id,
    createFolder: () => carpeta('c' + (++nid)),
    createFile: (a, b) => { const f = { id: 'f' + (++nid), nombre: typeof a === 'string' ? a : a.nombre, datos: typeof a === 'string' ? b : a, padre: id }; drive[f.id] = f; return { getId: () => f.id }; },
    getFilesByName: n => { const l = Object.values(drive).filter(f => f.padre === id && f.nombre === n); let i = 0; return { hasNext: () => i < l.length, next: () => archivo(l[i++]) }; }
  });
  const archivo = f => ({ getBlob: () => ({ getBytes: () => [1, 2, 3], getDataAsString: () => typeof f.datos === 'string' ? f.datos : '' }), getMimeType: () => 'audio/mpeg' });
  const sh = {
    getLastRow: () => filas.length, getLastColumn: () => 99, appendRow: r => filas.push(r.slice()),
    getRange: (r, c, nr, nc) => ({
      getValues: () => filas.slice(r - 1, r - 1 + nr).map(f => Array.from({ length: nc }, (_, j) => f[c - 1 + j] ?? '')),
      setValues: v => { v.forEach((f, i) => { filas[r - 1 + i] = f.slice(); }); }
    })
  };
  const P = Object.assign({ PARA_ALMA_AVISO_KEY: LLAVE, ELEVENLABS_KEY: 'k' }, props || {});
  const ctx = {
    console, JSON, Math, Date, Object, Array, String, Number, RegExp, isNaN,
    CFG: { TZ: 'America/Guatemala' }, MimeType: { PLAIN_TEXT: 'text/plain' },
    hojaCrear_: () => sh, celdaSegura_: x => x, celdaTexto_: x => String(x),
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => P[k] || '', setProperty: (k, v) => { P[k] = v; } }) },
    DriveApp: { createFolder: () => carpeta('raiz'), getFolderById: id => carpeta(id), getFileById: id => { if (!drive[id]) throw new Error('no'); return archivo(drive[id]); } },
    Utilities: { formatDate: (d) => new Date(d).toISOString().slice(0, 10), base64Encode: () => 'QUJD', base64Decode: () => [] },
    paraAlmaAvisoLlave_: () => LLAVE, paraAlmaLlaveIgual_: (a, b) => a === b, PARA_ALMA_REPO_: 'jforce15-coder/Hub-Spacioam',
    paraAlmaGh_: (m, ruta, cuerpo) => { gh.push({ m, ruta, cuerpo }); return { code: 204 }; },
    adminsOp_: () => [{ email: 'juan@x', principal: true }], agPrincipal_: () => ({ email: 'juan@x', principal: true }), esAdminPrincipal_: a => !!(a && a.principal),
    vhUsdCredito_: () => 0.000165, genImagenModelos_: () => ['nano-banana-3'], genPreciosProp_: () => ({}), genPrecioImagen_: () => 0.05,
    generarImagen_: o => { gen.push(o); return { ok: true, base64: 'QUJD', usd: 0.05, archivo: { id: 'g1', mime: 'image/png' } }; },
    vozVozId_: () => 'voz-alma', CALLE_VOZ_RESPALDO_: 'voz-respaldo',
    uf_: (url, o) => { tts.push({ url, cuerpo: JSON.parse(o.payload) }); return { getResponseCode: () => 200, getBlob: () => ({ setName(n) { this.nombre = n; return this; }, getBytes: () => [1, 2], nombre: 'voz' }), getContentText: () => '' }; },
    registrarUso_: o => usos.push(o), opGuardar_: () => {}, vvEnCarpetaDev_: () => true
  };
  vm.createContext(ctx);
  vm.runInContext(leer('apps-script/motion.js'), ctx);
  return { ctx, filas, gh, usos, tts, gen, P };
}

/* 1 · el guion */
{
  const { ctx } = caja();
  PLANT.forEach(g => ok(ctx.motionValidar_(g).ok, '1 · la plantilla «' + g.plantilla + '» es un guion válido para el Hub'));
  const base = JSON.parse(JSON.stringify(PLANT[0]));
  const malo = (cambio, m) => { const g = JSON.parse(JSON.stringify(base)); cambio(g); ok(!ctx.motionValidar_(g).ok, '1 · se niega: ' + m); };
  malo(g => { g.escenas[0].tipo = 'explosion'; }, 'un tipo de escena que no existe');
  malo(g => { g.escenas[2].puntos = []; }, 'una lista sin puntos');
  malo(g => { g.escenas[0].voz = 'a'.repeat(301); }, 'una voz de más de 300 letras en una escena');
  malo(g => { g.formato = '4:3'; }, 'un formato raro');
  malo(g => { g.escenas = Array.from({ length: 12 }, () => ({ tipo: 'titulo', texto: 'x', segundos: 15 })); }, 'un video de más de 90 s');
  ok(!ctx.motionValidar_('{no es json').ok && ctx.motionValidar_('{no es json').ejemplo, '1 · un guion roto devuelve la forma de ejemplo');
}

/* 2 y 3 · costo, topes, pedir */
{
  const { ctx, gh } = caja();
  const c = ctx.motionCosto_(ctx.motionValidar_(PLANT[0]).guion);
  ok(c.imagenes === 1 && c.total > 0 && c.total < 0.2, '2 · el ejemplo de 15 s cuesta unos centavos (voz + 1 imagen): US$' + c.total);
  const r = ctx.motionPedir_({ email: 'juan@x' }, PLANT[0], { origen: 'claude' });
  ok(r.ok && gh.length === 1 && gh[0].cuerpo.event_type === 'hacer-video', '3 · pedir lanza «hacer-video»');
  ok(gh[0] && Object.keys(gh[0].cuerpo.client_payload).join() === 'id' && /^mv\d+$/.test(gh[0].cuerpo.client_payload.id), '3 · a GitHub solo viaja el id (el guion queda en el Drive del Hub)');
  const caro = caja({ ESTUDIO_TOPE_VIDEO: '0.01' });
  const r2 = caro.ctx.motionPedir_({ email: 'juan@x' }, PLANT[0], {});
  ok(!r2.ok && /tope por video/.test(r2.error) && caro.gh.length === 0, '2 · un video que pasa el tope por video no se lanza');
  const dia = caja({ ESTUDIO_TOPE_DIA: '0.05' });
  const r3 = dia.ctx.motionPedir_({ email: 'juan@x' }, PLANT[0], {});
  ok(!r3.ok && /tope del día/.test(r3.error) && dia.gh.length === 0, '2 · un video que pasa el tope del día no se lanza');
  const off = caja({ ESTUDIO: '0' });
  ok(!off.ctx.motionPedir_({ email: 'juan@x' }, PLANT[0], {}).ok && off.gh.length === 0, '2 · ESTUDIO = 0 lo apaga');
  const alma = caja();
  ok(!alma.ctx.motionHerr_({ email: 'x@y', principal: false }, { guion: PLANT[0] }, 'hub').ok, '3 · la herramienta de Alma es solo del principal');
}

/* 4 · lo que pide el workflow */
{
  const b = caja();
  const r = b.ctx.motionPedir_({ email: 'juan@x' }, PLANT[0], { origen: 'claude' });
  const id = r.video.id;
  ok(!b.ctx.motionApi_({ motion: 'guion', id, llave: 'otra' }).ok, '4 · sin la llave, nada');
  const g = b.ctx.motionApi_({ motion: 'guion', id, llave: LLAVE });
  ok(g.ok && g.guion.escenas.length === 4, '4 · con la llave, el guion de ese video');
  const v1 = b.ctx.motionApi_({ motion: 'voz', id, llave: LLAVE, escena: 0 });
  ok(v1.ok && b.tts.length === 1 && b.tts[0].cuerpo.text === PLANT[0].escenas[0].voz && /voz-alma/.test(b.tts[0].url), '4 · la voz dice el texto de SU guion, con la voz de Alma');
  ok(b.usos.length === 1 && b.usos[0].funcion === 'Estudio de motion · voz' && b.usos[0].usd > 0, '4 · la voz queda en IA_USO con su costo');
  const v2 = b.ctx.motionApi_({ motion: 'voz', id, llave: LLAVE, escena: 0 });
  ok(v2.ok && v2.reuso && b.tts.length === 1, '4 · un reintento reusa la voz y no paga dos veces');
  const a = b.ctx.motionApi_({ motion: 'arte', id, llave: LLAVE, escena: 1 });
  ok(a.ok && b.gen.length === 1 && b.gen[0].aspecto === '9:16' && /Sin texto/.test(b.gen[0].texto), '4 · el arte pasa por la Ruta propia, con el formato y el estilo de Spacio AM');
  ok(!b.ctx.motionApi_({ motion: 'arte', id, llave: LLAVE, escena: 0 }).ok && b.gen.length === 1, '4 · una escena sin arte no genera imagen');
  const t = caja({ ESTUDIO_TOPE_VIDEO: '0.3' });
  const rt = t.ctx.motionPedir_({ email: 'juan@x' }, PLANT[0], { origen: 'claude' });
  t.filas[t.filas.length - 1][10] = '0.299';   // ya gastó casi todo
  const vt = t.ctx.motionApi_({ motion: 'voz', id: rt.video.id, llave: LLAVE, escena: 1 });
  ok(!vt.ok && /tope/.test(vt.error) && t.tts.length === 0, '4 · una voz que pasaría el tope por video no se genera');
}

/* 5 · una sola puerta del arte */
{
  const E = leer('apps-script/motion.js');
  const llamadas = (E.match(/generarImagen_\(/g) || []).length;
  const cuerpo = (E.split('function motionArte_(')[1] || '').split('\nfunction ')[0];
  ok(llamadas === 1 && /generarImagen_\(/.test(cuerpo), '5 · motion.js llama a generarImagen_ solo dentro de motionArte_');
  const otros = fs.readdirSync(path.join(RAIZ, 'apps-script')).filter(f => f.endsWith('.js') && f !== 'motion.js' && /motionArte_\(/.test(leer('apps-script/' + f)));
  ok(!otros.length, '5 · nadie más llama a motionArte_' + (otros.length ? ': ' + otros.join(', ') : ''));
}

/* 6 · la composición */
{
  const py = `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(RAIZ, '.github/motion'))})
import armar
out = []
for ruta in sys.argv[1:]:
    g = json.load(open(ruta))
    t, ts = 0.0, []
    for e in g['escenas']:
        d = max(float(e.get('segundos') or 0), 3.0); ts.append((t, d)); t += d
    pal = [{'t': w, 'i': 0.5 + k * 0.3, 'f': 0.75 + k * 0.3} for k, w in enumerate('Una prueba con varias palabras, para ver.'.split())] if g.get('subtitulos', True) else []
    out.append({'html': armar.armar(g, ts, pal, {1: 'assets/arte-2.png'}, 'assets/voz.mp3' if g.get('voz', True) else None), 'total': t})
print(json.dumps(out))
`;
  let res = [];
  try { res = JSON.parse(cp.execFileSync('python3', ['-I', '-B', '-c', py, ...['explica-funcion', 'reel-apartamento', 'titulo-logo'].map(n => path.join(RAIZ, '.github/motion/plantillas', n + '.json'))], { encoding: 'utf8' })); }
  catch (e) { ok(false, '6 · armar.py corre: ' + String(e.message).slice(0, 200)); }
  res.forEach((r, k) => {
    const h = r.html, nom = PLANT[k].plantilla;
    const clips = h.match(/<[^>]+class="clip[^"]*"[^>]*>/g) || [];
    ok(clips.length > 2 && clips.every(c => /data-start="[\d.]+"/.test(c) && /data-duration="[\d.]+"/.test(c)), '6 · ' + nom + ': cada clip con data-start y data-duration');
    ok(/window\.__timelines\["main"\] = tl;/.test(h) && /gsap\.timeline\(\{ paused: true \}\)/.test(h), '6 · ' + nom + ': una línea de tiempo en pausa, registrada');
    ok(!/Date\.now|Math\.random|requestAnimationFrame|setTimeout|setInterval|repeat:\s*-1/.test(h), '6 · ' + nom + ': nada de reloj, azar ni repeticiones infinitas');
    const remotos = (h.match(/src="https?:[^"]+"/g) || []).filter(s => !/cdn\.jsdelivr\.net\/npm\/gsap@3\.15\.0\//.test(s));
    ok(!remotos.length, '6 · ' + nom + ': sin nada de la red (salvo GSAP fijado)' + (remotos.length ? ': ' + remotos.join(' ') : ''));
    const dur = (/data-composition-id="main" data-start="0" data-duration="([\d.]+)"/.exec(h) || [])[1];
    ok(Math.abs(Number(dur) - r.total) < 0.01, '6 · ' + nom + ': el video dura lo que suman sus escenas');
    const rocas = (h.match(/<[^>]+class="(?:[^"]*\s)?roca(?:\s[^"]*)?"[^>]*>/g) || []);
    ok(rocas.length > 0 === PLANT[k].escenas.some(e => /roca|logo/.test(e.tipo)) && rocas.every(t => /^<img\b/.test(t) && /src="assets\/roca\.svg"/.test(t)), '6 · ' + nom + ': la roca es la oficial (assets/roca.svg), nunca dibujada');
  });
  const HV = leer('.github/motion/hacer_video.py');
  ok(/roca-quieta-grande\.svg/.test(HV) && /ds', 'fonts'/.test(HV), '6 · el proyecto lleva la roca oficial y la Valky del Hub');
  ok(/modelo\.transcribe\(audio,/.test(HV) && /'-f', 's16le'/.test(HV), '6 · whisper recibe el audio ya decodificado por ffmpeg (su lector PyAV tumbó el primer video real)');
  ok(/k === 'formato' && t \? "'" \+ t/.test(leer('apps-script/motion.js')), '6 · el formato (9:16) va como texto en la hoja (si no, la hoja lo vuelve hora)');
}

/* 7 · privado */
{
  const Y = leer('.github/workflows/hacer-video.yml'), HV = leer('.github/motion/hacer_video.py');
  ok(!/print\([^)]*(motivo|r\.get\('error'\)|guion|texto)/.test(HV), '7 · el log público no imprime el motivo, el guion ni los textos (el detalle va al Hub)');
  ok(/HYPERFRAMES_NO_TELEMETRY/.test(Y) && /HYPERFRAMES_NO_TELEMETRY='1'/.test(HV), '7 · HyperFrames sin telemetría');
  ok(!/upload-artifact/.test(Y), '7 · el workflow no deja artefactos');
  ok(!/echo[^\n]*\$\{?MV_LLAVE/.test(Y) && /MV_LLAVE: \$\{\{ secrets\.PARA_ALMA_AVISO_KEY \}\}/.test(Y), '7 · la llave va por secreto y no se imprime');
  ok(/client_payload\.id \|\| github\.event\.inputs\.id/.test(Y) && !/client_payload\.(guion|texto|url)/.test(Y), '7 · el workflow solo recibe el id');
}

process.exit(fallo);
