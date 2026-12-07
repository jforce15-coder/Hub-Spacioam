/* Notas de voz: el reintento es solo y llega a Claudio (Juan, 7-dic-2026: «Que el reintento sea automático y que se haga
   inclusive cuando la persona esté fuera de esa pantalla… los primeros 3 intentos… un poco corta. Luego… 5 o 10 minutos…
   se esperan otros 5 minutos y así… y automáticamente debe mandársele a Claudio»). Corre js/sa-prueba.js con un reloj de
   mentira, un IndexedDB de mentira y un Hub que falla, y revisa que:
   1. sin abrir ninguna prueba (SAPrueba.notas, como alma/inicio.html), una nota guardada se manda sola;
   2. tras cada falla espera 10 s, 30 s, 1 min, luego 10 min y después 5 min cada vez, sin tope, y se borra del teléfono
      solo cuando el Hub dice ok;
   3. tras 8 fallas de red (o 4 rechazos del Hub) manda UNA traza «rendida»; en el Hub, esa traza abre un pedido a Claudio
      sin audio ni texto (pruebaNotaRendida_), como mucho uno cada 6 h;
   4. no queda el botón «Reintentar» y alma/inicio.html arranca la agenda al cargar;
   5. la nota viaja con nota_voz y sin «voz», y el Hub nunca manda a la voz de ElevenLabs lo que trae hub:1 (Juan, 7-dic-2026:
      sus notas llevaban voz:true, el Hub las tomaba por ElevenLabs y las rechazaba con «llave»).
   node .github/notas-voz-reintento.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const SRC = fs.readFileSync(path.join(RAIZ, 'js/sa-prueba.js'), 'utf8');

function correr(fallas, modo) {
  let T = 1e12, q = [], id = 0; const ev = {}, DB = new Map(), log = [];
  const deep = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : deep(), apply: () => deep(), construct: () => deep() });
  const luego = f => Promise.resolve().then(f), copia = o => JSON.parse(JSON.stringify(o));
  const idb = { open() { const rq = {}; luego(() => { rq.result = { createObjectStore() {}, transaction() { const tx = {}; const st = {
    put(o) { DB.set(o.cid, copia(o)); luego(() => tx.oncomplete && tx.oncomplete()); }, delete(k) { DB.delete(k); },
    getAll() { const r = {}; luego(() => { r.result = [...DB.values()].map(copia); r.onsuccess(); }); return r; } };
    tx.objectStore = () => st; return tx; } }; rq.onsuccess(); }); return rq; } };
  const win = { indexedDB: idb, addEventListener: (n, f) => { (ev[n] = ev[n] || []).push(f); }, removeEventListener() {}, innerHeight: 800, innerWidth: 390, navigator: { userAgent: 'x' }, location: { search: '' } };
  const doc = { addEventListener: (n, f) => { (ev['d:' + n] = ev['d:' + n] || []).push(f); }, removeEventListener() {}, hidden: false, documentElement: deep(), head: deep(), body: deep(), createElement: () => deep(), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
  const ctx = { window: win, document: doc, console, Promise, JSON, Math, Object, Array, String, Number, RegExp, Error, CustomEvent: function () {},
    Date: Object.assign(function () { return new Date(T); }, { now: () => T }),
    setTimeout: (f, ms) => { const i = ++id; q.push({ i, t: T + (ms || 0), f }); return i; }, clearTimeout: i => { q = q.filter(x => x.i !== i); }, setInterval: () => 0, clearInterval() {} };
  vm.createContext(ctx); vm.runInContext(SRC, ctx);
  const s = () => Math.round((T - 1e12) / 1000);
  const api = { nota: b => {
    if (b.traza) { log.push({ t: s(), traza: b.traza.etapa, n: b.traza.intentos, audio: 'audio' in b || 'texto' in b }); return Promise.resolve({ ok: true }); }
    log.voz = (log.voz || 0) + ('voz' in b ? 1 : 0); log.notaVoz = (log.notaVoz || 0) + (b.nota_voz === true ? 1 : 0);
    if (fallas-- > 0) { log.push({ t: s(), envio: false }); return Promise.resolve(modo === 'hub' ? { ok: false, error: 'Drive lleno' } : { ok: false, error: 'timeout' }); }
    log.push({ t: s(), envio: true }); return Promise.resolve({ ok: true, nota: { ts: T } }); } };
  DB.set('nv1', { cid: 'nv1', voz: true, audio: 'AAAA', prueba_id: 'p1', intentos: 0, creada: T });
  win.SAPrueba.notas(api);
  return (async () => {
    for (let k = 0; k < 400; k++) { for (let j = 0; j < 30; j++) await new Promise(r => setImmediate(r)); if (!q.length) break; q.sort((a, b) => a.t - b.t); const x = q.shift(); T = x.t; x.f(); }
    return { log, queda: DB.size, ev, win };
  })();
}

(async () => {
  const r = await correr(10, 'red');
  const envios = r.log.filter(x => 'envio' in x), t = envios.map(x => x.t), dif = t.slice(1).map((x, i) => x - t[i]);
  ok(envios.length === 11 && envios[10].envio && r.queda === 0, '1–2. sin abrir una prueba la nota se manda sola, 11 veces, y se borra del teléfono solo con el ok (' + envios.length + ', quedan ' + r.queda + ')');
  ok(JSON.stringify(dif) === JSON.stringify([10, 30, 60, 600, 300, 300, 300, 300, 300, 300]), '2. esperas 10 s, 30 s, 1 min, 10 min y luego 5 min: ' + dif.join(', '));
  const rend = r.log.filter(x => x.traza === 'rendida');
  ok(rend.length === 1 && rend[0].n === 8 && !rend[0].audio, '3. tras 8 fallas de red, una sola traza «rendida», sin audio ni texto');
  ok(r.ev.online && r.ev['d:visibilitychange'], '1. vuelve a mirar al volver la red y la app');
  const h = await correr(5, 'hub'), hr = h.log.filter(x => x.traza === 'rendida');
  ok(hr.length === 1 && hr[0].n === 4 && h.queda === 0, '3. si el Hub la rechaza 4 veces, se lo cuenta a Claudio y la sigue mandando hasta que llega');

  /* El Hub: la traza «rendida» abre un pedido a Claudio, sin audio ni texto, uno cada 6 h */
  const { armar } = require('./prompts-armados.js');
  const a = armar(path.join(RAIZ, 'apps-script')), c = a._ctx, R = x => vm.runInContext(x, c);
  const props = {}, cache = {}, pedidos = [];
  c.PropertiesService = { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) };
  c.CacheService = { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) };
  c.paraClaudeCrear_ = (adm, inp) => { pedidos.push(inp); return { ok: true, micro: { id: 'm1' } }; };
  c.esAdminPrincipal_ = adm => adm && adm.principal;
  const b = { traza: { etapa: 'rendida', error: 'timeout', bytes: 400000, intentos: 8, desde: 1e12 }, prueba_id: 'p1', cid: 'nv1' };
  c.__b = b; c.__adm = { principal: true, email: 'x' };
  const r1 = R('pruebaNota_(__adm, __b)'), r2 = R('pruebaNota_(__adm, __b)');
  ok(r1.ok && r1.pedido && pedidos.length === 1 && r2.ya_pedido, '3. el Hub le pasa la nota rendida a Claudio una vez (la segunda en 6 h no sale)');
  const pj = JSON.parse(pedidos[0].que_quiere);
  ok(pj.rol && pj.tarea && pj.contexto && pj.pasos && pj.restricciones && pj.formato_de_respuesta && pedidos[0].unificar, '3. el pedido va en JSON (rol, tarea, contexto, pasos, restricciones, formato_de_respuesta) y se une con uno abierto');
  ok(!/AAAA|audio"\s*:/.test(pedidos[0].que_quiere) && pj.contexto.audio_kb > 0, '3. el pedido no lleva el audio ni el texto de la nota (el issue es público)');
  c.__adm2 = { principal: false };
  delete cache.nv_rendida; const r3 = R('pruebaNota_(__adm2, __b)');
  ok(r3.ok && r3.sin_pedido && pedidos.length === 1, '3. la nota de alguien que no es el principal no abre pedido');
  ok(/"etapa":"rendida"/.test(props.nota_traza || '') , '3. la traza queda para notas_voz_diag');
  /* El cid se guarda con la nota: el reintento del teléfono (que perdió la respuesta) no la repite (7-dic-2026: llegó 7 veces) */
  const aj = JSON.parse(R('microAjustesJson_([{ ts: 1, de: "juan", tipo: "nota", texto: "hola", voz: true, cid: "nv9" }])'));
  ok(aj[0].cid === 'nv9', '6. la nota guardada en el registro conserva su cid (sin él, cada reintento la guarda otra vez)');
  c.__m = { ajustes: [{ ts: 1, de: 'juan', tipo: 'nota', texto: 'abre más lento', voz: true }, { ts: 2, de: 'juan', tipo: 'nota', texto: 'abre más lento', voz: true }, { ts: 3, de: 'juan', tipo: 'nota', texto: 'Nota de voz', voz: true }, { ts: 4, de: 'juan', tipo: 'nota', texto: 'Nota de voz', voz: true }, { ts: 5, de: 'juan', tipo: 'nota', texto: 'x', voz: true, cid: 'a' }, { ts: 6, de: 'juan', tipo: 'nota', texto: 'y', voz: true, cid: 'a' }] };
  const an = R('pruebaAnotaciones_(__m)');
  ok(an.notas.length === 4, '6. la misma nota de voz repetida se muestra una vez (' + an.notas.length + ' de 6; «Nota de voz» sin texto no se junta)');

  ok(r.log.voz === 0 && r.log.notaVoz === 11, '5. cada envío lleva nota_voz y ninguno lleva «voz» (' + r.log.voz + ' con voz, ' + r.log.notaVoz + ' con nota_voz)');
  const cod = fs.readFileSync(path.join(RAIZ, 'apps-script/Código.js'), 'utf8');
  ok(/e\.parameter\.voz\) \|\| \(body\.voz && !body\.hub\)\) \{ cupoCanal_\('Voz'\); return vozApi_/.test(cod), '5. el Hub solo manda a la voz de ElevenLabs lo que no trae hub:1');
  const gu = fs.readFileSync(path.join(RAIZ, 'apps-script/pruebaguiada.js'), 'utf8');
  ok(/if \(b\.voz \|\| b\.nota_voz\) a\.voz = true/.test(gu), '5. el Hub guarda la nota como de voz con nota_voz');
  ok(!/["']Reintentar["']|avisoBoton/.test(SRC), '4. no queda el botón «Reintentar»');
  const ini = fs.readFileSync(path.join(RAIZ, 'alma/inicio.html'), 'utf8');
  ok(/SAPrueba\.notas\(\{\s*nota:/.test(ini), '4. alma/inicio.html arranca la agenda al cargar (SAPrueba.notas)');
  process.exit(fallo);
})();
