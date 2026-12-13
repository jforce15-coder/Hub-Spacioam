/* El micrófono, una sola pieza (Juan, 12-dic-2026: «las pruebas dicen que no tienen acceso al micrófono, y Música tampoco»;
   js/sa-microfono.js), con un navegador de mentira. Revisa:
   1. pedir() pone la sesión de audio en «play-and-record» ANTES de pedir el micrófono (con «playback» WebKit lo rechaza) y la
      devuelve como estaba al parar la última pista.
   2. Mientras se oye, lo que la página ponga en navigator.audioSession.type (Música pone «playback» en cada toque) espera y se
      pone al soltar; antes de oír y después, pasa directo.
   3. El error dice la razón: permiso · sesion · sin.
   4. Quien oye pasa por la pieza: Música (alma/musica-estudio.html) y el armazón (js/sa-prueba.js: notas de voz, puente del
      banco e inyección de SAMicrofono.dentro al principio del banco); las páginas que lo usan cargan js/sa-microfono.js antes.
   5. El puente solo atiende al iframe que sirve y solo pasa las restricciones de audio conocidas.
   node .github/microfono-puente.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const SRC = leer('js/sa-microfono.js');

function mundo(opc) {
  opc = opc || {};
  const log = [];
  class AudioSession { constructor() { this._t = opc.tipo || 'auto'; } get type() { return this._t; } set type(v) { log.push('tipo=' + v); this._t = v; } }
  const ses = new AudioSession();
  const pistas = [];
  const md = { getUserMedia(c) {
    log.push('gum:' + ses.type);
    if (opc.error) { const e = new Error('x'); e.name = opc.error; return Promise.reject(e); }
    if (ses.type === 'playback') { const e = new Error('AudioSession category is not compatible with audio capture.'); e.name = 'InvalidStateError'; return Promise.reject(e); }
    const t = { kind: 'audio', stop() { log.push('stop'); }, addEventListener() {} }; pistas.push(t);
    return Promise.resolve({ getTracks: () => [t], getAudioTracks: () => [t] });
  } };
  const w = { navigator: { audioSession: ses, mediaDevices: md }, addEventListener() {}, setTimeout, clearTimeout, console };
  w.window = w; w.self = w;
  const d = { addEventListener() {}, visibilityState: 'visible', hidden: false, createElement: () => ({ style: {} }) };
  const ctx = vm.createContext({ window: w, self: w, document: d, navigator: w.navigator, setTimeout, clearTimeout, console, Promise, Object, String, Math, Float32Array, Error });
  vm.runInContext(SRC, ctx);
  return { M: w.SAMicrofono, ses, log, pistas };
}
const espera = () => new Promise(r => setTimeout(r, 5));

(async () => {
  // 1 y 2
  { const { M, ses, log } = mundo({ tipo: 'playback' });
    ok(M && typeof M.pedir === 'function' && typeof M.servir === 'function' && typeof M.dentro === 'function' && typeof M.oir === 'function' && typeof M.tono === 'function',
      '0 · SAMicrofono trae pedir, oir, tono, servir y dentro');
    let f = null, err = null;
    try { f = await M.pedir({ audio: true }); } catch (e) { err = e; }
    ok(f && !err && log.indexOf('gum:play-and-record') >= 0, '1 · con «playback» (Música) pedir() cambia a «play-and-record» antes de pedir y el micrófono abre');
    ses.type = 'playback';
    ok(ses.type === 'play-and-record', '2 · mientras se oye, el «playback» que pone la página en cada toque espera (no corta la grabación)');
    f.getTracks()[0].stop(); await espera();
    ok(ses.type === 'playback', '1 · al parar la última pista vuelve lo que la página pidió («playback»)');
    ses.type = 'auto';
    ok(ses.type === 'auto', '2 · sin oír, lo que pone la página pasa directo');
  }
  { const { M, ses } = mundo({ tipo: 'playback' });
    const a = await M.pedir({ audio: true }), b = await M.pedir({ audio: true });
    a.getTracks()[0].stop(); await espera();
    ok(ses.type === 'play-and-record', '1 · con dos pistas vivas, parar una no suelta la sesión');
    b.getTracks()[0].stop(); await espera();
    ok(ses.type === 'playback', '1 · al parar la última, sí');
  }
  { const { M, ses } = mundo({ tipo: 'auto' });
    const a = await M.pedir({ audio: true });
    ok(ses.type === 'auto', '1 · con «auto» no toca la sesión');
    a.getTracks()[0].stop(); await espera();
    ok(ses.type === 'auto', '1 · y al soltar sigue en «auto»');
  }
  // 3
  for (const [n, r] of [['NotAllowedError', 'permiso'], ['InvalidStateError', 'sesion'], ['NotFoundError', 'sin']]) {
    const { M, ses } = mundo({ tipo: 'playback', error: n });
    let e = null; try { await M.pedir({ audio: true }); } catch (x) { e = x; }
    await espera();
    ok(e && e.razon === r && ses.type === 'playback', '3 · ' + n + ' → razón «' + r + '» y la sesión vuelve como estaba');
  }
  // 4
  const mus = leer('alma/musica-estudio.html'), pr = leer('js/sa-prueba.js');
  ok(/SAMicrofono\.pedir\(/.test(mus), '4 · Música pide el micrófono con SAMicrofono.pedir');
  const iMic = mus.indexOf('sa-microfono.js'), iUso = mus.indexOf('SAMicrofono.pedir(');
  ok(iMic > 0 && iMic < iUso, '4 · Música carga js/sa-microfono.js');
  ok(/SAMicrofono\.pedir\(\{ audio: true \}\)/.test(pr), '4 · las notas de voz de la prueba piden con SAMicrofono.pedir');
  ok(/SAMicrofono\.servir\(f,/.test(pr), '4 · el armazón sirve el micrófono al iframe del banco (SAMicrofono.servir)');
  ok(/String\(w\.SAMicrofono\.dentro\)/.test(pr), '4 · el armazón pone SAMicrofono.dentro al principio del banco');
  ok(/SAMicrofono\.tono\(/.test(pr), '4 · el oído del afinador usa SAMicrofono.tono');
  for (const p of ['alma/inicio.html', 'alma/prueba.html']) {
    const h = leer(p), a = h.indexOf('/js/sa-microfono.js?'), b = h.indexOf('/js/sa-prueba.js?');
    ok(a > 0 && b > a, '4 · ' + p + ' carga js/sa-microfono.js antes de js/sa-prueba.js');
  }
  // 5
  ok(/data\.tipo !== "alma-mic"|tipo !== "alma-mic"/.test(SRC) && /source !== (?:f|ifr|iframe)\.contentWindow|\.source !== /.test(SRC),
    '5 · el puente solo atiende mensajes «alma-mic» del iframe que sirve');
  ok(/echoCancellation/.test(SRC) && /function limpio\(/.test(SRC), '5 · solo pasan las restricciones de audio conocidas (limpio)');
  console.log(fallo ? 'Micrófono: hay fallas.' : 'Micrófono, una sola pieza: OK.');
  process.exit(fallo);
})();
