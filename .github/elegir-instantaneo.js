/* Elegir es instantáneo y nunca se pierde (Juan, 18-dic-2026: «se está tardando mucho en guardarse una opción… al seleccionar
   ya quisiera salir de esa pantalla… si no pudo guardar… seguimos intentando y se queda guardado en el dispositivo. Esa
   elección nunca la perdemos»; Decisión 137 (docs/decisiones/137-elegir-se-guarda-primero-en-el-aparato.md)). Revisa, en segundos y sin navegador:
     1. la prueba NO espera al Hub para marcar la elección: confirmar() (js/sa-prueba.js) no tiene .then ni «Guardando…»,
        marca S.anot.eleccion y la manda por elegirGuardar(), que usa la cola sin pérdidas (ALMA.cola.mandar);
     2. la cola (js/alma-client.js, corrida con un fetch de mentira): guarda primero en el aparato; sin red queda y
        reintenta; la misma clave se queda con lo último; con ok se borra y avisa; sin sesión no sale; el Hub que la
        rechaza de verdad 5 veces la suelta y avisa; una acción que no está en COLA_SI no entra;
     3. el Hub no guarda dos veces el mismo cid (pruebaElegir_ antes y dentro del candado; pvNotaGuardar_ en un prototipo).
   El recorrido en un navegador de verdad (sin red, cerrar, volver con red) es .github/elegir-sin-red-navegador.js (bots).
   node .github/elegir-instantaneo.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, hacer) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + (hacer ? ' → ' + hacer : '')); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const cuerpoDe = (S, nombre) => { const i = S.indexOf('function ' + nombre + '('); if (i < 0) return ''; let n = 0; for (let k = S.indexOf('{', i); k < S.length; k++) { if (S[k] === '{') n++; else if (S[k] === '}' && --n === 0) return S.slice(i, k + 1); } return ''; };

/* 1 · La prueba no espera al Hub */
const UI = leer('js/sa-prueba.js'), conf = cuerpoDe(UI, 'confirmar'), guarda = cuerpoDe(UI, 'elegirGuardar');
ok(conf && !/\.then\(|Guardando|bt\.disabled = true/.test(conf), '1 · confirmar() no espera al Hub (sin .then, sin «Guardando…», sin apagar el botón)',
  'marca la elección en el acto y mándala con elegirGuardar(cuerpo, clave); la respuesta del Hub no se espera aquí');
const iG = conf.indexOf('elegirGuardar(cuerpo'), iM = conf.indexOf('S.anot.eleccion[g] = '), iH = conf.indexOf('herramientas()');
ok(iG > 0 && iM > iG && iH > iM && /invitarVolver\(\)/.test(conf), '1 · confirmar() la guarda en la cola, la marca y repinta en el mismo toque, e invita a volver');
ok(/ALMA\.cola\.mandar|cola\.mandar\("pruebaElegir"/.test(guarda) && /cola\.mandar\("pruebaElegir", cuerpo, clave\)/.test(guarda), '1 · elegirGuardar() usa la cola sin pérdidas (ALMA.cola.mandar)');
ok(/\.sap-atras\.invita/.test(UI) && /prefers-reduced-motion:reduce\)\{\.sap-atras\.invita::after\{animation:none/.test(UI), '1 · Atrás se ilumina (.invita) y con «reducir movimiento» no pulsa');
ok(/enCola\(\)/.test(UI) && /pendientes\("pruebaElegir"\)/.test(cuerpoDe(UI, 'enCola')), '1 · al abrir, lo que espera en el aparato ya cuenta como elegido (enCola)');

/* 2 · La cola, corrida de verdad con un fetch de mentira */
(async () => {
  const CLI = leer('js/alma-client.js');
  const mundo = (o) => {
    const ls = {}, timers = [], fetches = [];
    const w = {
      console, JSON, Math, Date, Object, Array, String, Number, RegExp, Promise, Error, TypeError, AbortController,
      localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; } },
      navigator: { onLine: true, userAgent: 'node' },
      document: { hidden: false, addEventListener() {} },
      addEventListener() {},
      setTimeout: (f) => { timers.push(f); return timers.length; }, clearTimeout() {},
      SAAuth: { session: () => (o.sesion === false ? null : 'ses'), checkResponse: r => r },
      fetch: (u, op) => { const b = JSON.parse(op.body); fetches.push(b); const r = o.responde(b); return r === 'red' ? Promise.reject(new TypeError('sin red')) : Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(r)) }); }
    };
    w.window = w; vm.createContext(w); vm.runInContext(CLI, w, { filename: 'alma-client.js' });
    const correr = async (n) => { for (let i = 0; i < (n || 3); i++) { const l = timers.splice(0); l.forEach(f => f()); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r)); } };
    const cola = () => JSON.parse(ls['alma-cola-envios'] || '[]');
    const adelantar = () => { const l = cola(); l.forEach(x => { x.proximo = 0; }); ls['alma-cola-envios'] = JSON.stringify(l); };   // pasa el tiempo de espera
    return { w, A: w.ALMA, fetches, correr, cola, adelantar };
  };
  /* sin red: queda en el aparato y no se pierde */
  let red = true, m = mundo({ responde: () => (red ? 'red' : { ok: true }) });
  const r1 = m.A.cola.mandar('pruebaElegir', { proyecto_id: 'p1', grupo: 'g', opcion: 'B' }, 'p1|g');
  ok(r1.ok && r1.cid && m.cola().length === 1 && m.cola()[0].body.cid === r1.cid, '2 · mandar responde en el acto con su cid y queda en el aparato');
  await m.correr();
  ok(m.cola().length === 1 && m.cola()[0].intentos >= 1 && m.fetches.length >= 1, '2 · sin red, queda en el aparato con su intento anotado');
  /* la misma clave se queda con lo último */
  m.A.cola.mandar('pruebaElegir', { proyecto_id: 'p1', grupo: 'g', opcion: '' }, 'p1|g');
  ok(m.cola().length === 1 && m.cola()[0].body.opcion === '', '2 · la misma pregunta se queda con lo último (Deshacer reemplaza a B)');
  const llegaron = []; m.A.cola.oir(x => llegaron.push(x));
  red = false; m.fetches.length = 0; m.A.cola.vaciar(); await m.correr(4);
  ok(m.cola().length === 0 && m.fetches.length === 1 && m.fetches[0].opcion === '' && m.fetches[0].cid && llegaron.length === 1 && llegaron[0].ok, '2 · con red sale una vez, con su cid, se borra del aparato y avisa');
  ok(m.A.cola.mandar('opEnviar', { texto: 'hola' }).ok === false, '2 · una acción que el Hub no sabe repetir sin duplicar no entra a la cola (COLA_SI)');
  /* sin sesión no sale */
  m = mundo({ sesion: false, responde: () => ({ ok: true }) });
  m.A.cola.mandar('pruebaElegir', { proyecto_id: 'p1', grupo: 'g', opcion: 'A' }, 'p1|g'); await m.correr();
  ok(m.fetches.length === 0 && m.cola().length === 1, '2 · sin sesión no sale y espera en el aparato');
  /* el Hub la rechaza de verdad: 5 veces y se suelta, con aviso */
  m = mundo({ responde: () => ({ ok: false, error: 'Esa opción no existe.' }) });
  const no = []; m.A.cola.oir(x => no.push(x));
  m.A.cola.mandar('pruebaElegir', { proyecto_id: 'p1', grupo: 'g', opcion: 'Z' }, 'p1|g');
  for (let i = 0; i < 8; i++) { await m.correr(2); m.adelantar(); m.A.cola.vaciar(); }
  ok(m.cola().length === 0 && m.fetches.length === 5 && no.length === 1 && !no[0].ok && /no existe/.test(no[0].error), '2 · el Hub que la rechaza 5 veces la suelta y avisa (' + m.fetches.length + ' envíos)');
  ok(/keepalive: seguir/.test(CLI) && /COLA_SI\[action\] === 1/.test(CLI), '2 · lo de la cola termina de salir aunque se cierre la página (keepalive)');
  ok(/addEventListener\('online'/.test(CLI) && /visibilitychange/.test(CLI), '2 · la cola se vacía al volver la red y al volver a la app');

  /* 3 · El Hub no guarda dos veces el mismo cid */
  const PG = leer('apps-script/pruebaguiada.js'), pe = cuerpoDe(PG, 'pruebaElegir_'), PH = leer('apps-script/pruebahistorial.js');
  const iCid = pe.indexOf('if (cid && pruebaNotaPorCid_('), iOtra = pe.indexOf('if (otra) {');
  ok(iCid > 0 && iCid < iOtra, '3 · pruebaElegir_ mira el cid de TODA elección antes de guardar (no solo «tu versión»)', 'pon el if (cid && pruebaNotaPorCid_(…)) antes de if (otra)');
  ok(/candadoTomar_[\s\S]*\(m\.ajustes \|\| \[\]\)\.some\(function \(x\) \{ return x && x\.cid === cid; \}\)/.test(pe) && /if \(cid\) a\.cid = cid;/.test(pe), '3 · dentro del candado lo vuelve a mirar y guarda el cid con la elección');
  ok(/opcion: k, cid: cid \}/.test(pe) && /if \(b\.cid\) a\.cid = b\.cid;/.test(cuerpoDe(PH, 'pvElegir_')) && /a\.cid && l\.some\(function \(x\) \{ return x && x\.cid === a\.cid; \}\)/.test(cuerpoDe(PH, 'pvNotaGuardar_')), '3 · un prototipo solo (pv:) también guarda el cid y no lo repite');
  if (fallo) process.exit(1);
  console.log('Elegir instantáneo: OK.');
})().catch(e => { console.log('::error::' + (e && e.stack || e)); process.exit(1); });
