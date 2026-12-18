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
ok(/ALMA\.cola\.mandar|cola\.mandar\("pruebaElegir"/.test(guarda) && /cola\.mandar\("pruebaElegir", cuerpo, \{ clave: clave/.test(guarda), '1 · elegirGuardar() usa la cola sin pérdidas (ALMA.cola.mandar)');
ok(/\.sap-atras\.invita/.test(UI) && /prefers-reduced-motion:reduce\)\{\.sap-atras\.invita::after\{animation:none/.test(UI), '1 · Atrás se ilumina (.invita) y con «reducir movimiento» no pulsa');
ok(/enCola\(\)/.test(UI) && /pendientes\("pruebaElegir"\)/.test(cuerpoDe(UI, 'enCola')), '1 · al abrir, lo que espera en el aparato ya cuenta como elegido (enCola)');

/* 1b · Progreso de cada pedido (alma/progreso.html) también elige así: por la cola, sin esperar y sin desmarcar
   (Decisión 143 (docs/decisiones/143-progreso-por-secciones.md)) */
const PG = leer('alma/progreso.html'), pgE = cuerpoDe(PG, 'elegir');
ok(/<script src="\.\.\/js\/alma-client\.js\?v=/.test(PG) && /<script src="\.\.\/js\/sa-auth-client\.js\?v=/.test(PG), '1b · progreso.html carga alma-client.js (y su sesión) para la cola sin pérdidas',
  'agrega <script src="../js/sa-auth-client.js?v=…"> y <script src="../js/alma-client.js?v=…"> como en las otras páginas');
ok(pgE && /ALMA\.cola\.mandar\("pruebaElegir", cuerpo, \{ clave: /.test(pgE) && !/\.then\(|Guardando|aria-pressed", "false"|setAttribute\("aria-pressed", String\(false/.test(pgE),
  '1b · progreso.html elige por ALMA.cola.mandar con su clave, marca en el acto y no espera ni desmarca',
  'en elegir(): marcar(b) y ALMA.cola.mandar("pruebaElegir", cuerpo, { clave: proyecto|grupo, … }); nada de .then ni de volver a desmarcar');
ok(/pendientes\("pruebaElegir"\)/.test(cuerpoDe(PG, 'enCola')), '1b · progreso.html cuenta lo que espera en el aparato como ya elegido (enCola)');
ok(!/pedir\("pruebaElegir"/.test(PG.replace(/else pedir\("pruebaElegir", cuerpo\);/, '')), '1b · progreso.html no manda pruebaElegir por fuera de la cola (solo de respaldo si no cargó alma-client.js)');

/* 2 · La cola, corrida de verdad con un fetch de mentira (y un reloj de mentira) */
(async () => {
  const CLI = leer('js/alma-client.js');
  const ses64 = (e) => Buffer.from(JSON.stringify({ e })).toString('base64url') + '.firma';
  const mundo = (o) => {
    const ls = {}, timers = [], fetches = [], reloj = { ahora: Date.parse('2026-12-18T12:00:00Z') };
    const D = function (...a) { return a.length ? new Date(...a) : new Date(reloj.ahora); }; D.now = () => reloj.ahora; D.parse = Date.parse;
    const w = {
      console, JSON, Math, Date: D, Object, Array, String, Number, RegExp, Promise, Error, TypeError, AbortController,
      atob: (s) => Buffer.from(s, 'base64').toString('binary'),
      localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { if (o.lsMalo) throw new Error('QuotaExceeded'); ls[k] = String(v); }, removeItem: k => { delete ls[k]; } },
      navigator: { onLine: true, userAgent: 'node' },
      document: { hidden: false, addEventListener() {} },
      addEventListener() {},
      setTimeout: (f) => { timers.push(f); return timers.length; }, clearTimeout() {},
      SAAuth: { session: () => (o.ses === undefined ? ses64('juan@x') : o.ses), checkResponse: r => r },
      fetch: (u, op) => { const b = JSON.parse(op.body); fetches.push(b); const r = o.responde(b); if (r && r.then) return r.then(x => ({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(x)) })); return r === 'red' ? Promise.reject(new TypeError('sin red')) : Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(r)) }); }
    };
    w.window = w; vm.createContext(w); vm.runInContext(CLI, w, { filename: 'alma-client.js' });
    const correr = async (n) => { for (let i = 0; i < (n || 3); i++) { const l = timers.splice(0); l.forEach(f => f()); for (let j = 0; j < 4; j++) await new Promise(r => setImmediate(r)); } };
    const cola = () => JSON.parse(ls['alma-cola-envios'] || '[]');
    const pasar = (ms) => { reloj.ahora += ms; };
    const vueltas = async (n) => { for (let i = 0; i < n; i++) { await w.ALMA.cola.vaciar(); await correr(2); pasar(301e3); } };
    return { w, A: w.ALMA, fetches, correr, cola, pasar, vueltas, ls, o };
  };
  const P = (op, extra) => Object.assign({ proyecto_id: 'p1', grupo: 'g', opcion: op }, extra || {});
  /* sin red: queda en el aparato */
  let red = true, m = mundo({ responde: () => (red ? 'red' : { ok: true }) });
  const r1 = m.A.cola.mandar('pruebaElegir', P('B'), { clave: 'p1|g', titulo: 'Prueba', enlace: 'prueba.html?id=pr%3Ap1' });
  ok(r1.ok && r1.cid && r1.en_aparato && m.cola().length === 1 && m.cola()[0].body.cid === r1.cid && m.cola()[0].usuario === 'juan@x', '2 · mandar responde en el acto con su cid, queda en el aparato y guarda de quién es');
  await m.correr();
  ok(m.cola().length === 1 && m.cola()[0].intentos >= 1 && m.fetches.length >= 1, '2 · sin red, queda en el aparato con su intento anotado');
  ok(m.A.cola.mandar('pruebaElegir', P('B'), 'p1|g').repetido && m.cola().length === 1, '2 · doble toque con lo mismo: no encola otra');
  m.A.cola.mandar('pruebaElegir', P(''), 'p1|g');
  ok(m.cola().length === 1 && m.cola()[0].body.opcion === '', '2 · la misma pregunta se queda con lo último (Deshacer reemplaza a B, que no había salido)');
  const llegaron = []; m.A.cola.oir(x => llegaron.push(x));
  red = false; m.fetches.length = 0; m.A.cola.vaciar(); await m.correr(4);
  ok(m.cola().length === 0 && m.fetches.length === 1 && m.fetches[0].opcion === '' && m.fetches[0].cid && llegaron.length === 1 && llegaron[0].ok, '2 · con red sale una vez, con su cid, se borra del aparato y avisa');
  ok(m.A.cola.mandar('opEnviar', { texto: 'hola' }).ok === false, '2 · una acción que el Hub no sabe repetir sin duplicar no entra a la cola (COLA_SI)');
  /* ORDEN: B en camino falla y mientras tanto deshace → al final queda Deshacer, B nunca sale después */
  let suelta = null; m = mundo({ responde: (b) => (b.opcion === 'B' && !suelta ? new Promise(r => { suelta = () => r({ ok: false, error: 'red' }); }) : { ok: true }) });
  m.A.cola.mandar('pruebaElegir', P('B'), 'p1|g'); await m.correr(2);
  ok(typeof suelta === 'function' && m.cola().length === 1, '2 · orden: B va en camino');
  m.A.cola.mandar('pruebaElegir', P(''), 'p1|g');
  ok(m.cola().length === 2, '2 · orden: Deshacer espera detrás de B (en camino, no se reemplaza)');
  suelta(); await m.correr(3); await m.vueltas(3);
  const ops = m.fetches.map(f => f.opcion);
  ok(m.cola().length === 0 && JSON.stringify(ops) === '["B",""]', '2 · orden: B falla en camino, se suelta porque hay algo más nuevo, y queda Deshacer (' + JSON.stringify(ops) + ')');
  /* RECHAZO: lo que no es definitivo se reintenta sin tope; lo definitivo se suelta y va a «no llegó» */
  m = mundo({ responde: () => ({ ok: false, error: 'El Hub está ocupado, intenta otra vez.' }) });
  m.A.cola.mandar('pruebaElegir', P('B'), 'p1|g'); await m.vueltas(12);
  ok(m.cola().length === 1 && m.fetches.length >= 10, '2 · un rechazo que no es definitivo (candado, cuota, respuesta rara) se reintenta sin tope (' + m.fetches.length + ' envíos)');
  m = mundo({ responde: () => ({ ok: false, definitivo: true, error: 'Esa opción no existe.' }) });
  const no = []; m.A.cola.oir(x => no.push(x));
  m.A.cola.mandar('pruebaElegir', P('Z'), { clave: 'p1|g', titulo: 'Prueba', enlace: 'prueba.html?id=pr%3Ap1' }); await m.vueltas(3);
  const nl = m.A.cola.noLlego();
  ok(m.cola().length === 0 && m.fetches.length === 1 && no.length === 1 && !no[0].ok && nl.length === 1 && nl[0].titulo === 'Prueba' && nl[0].enlace && nl[0].opcion === 'Z', '2 · un rechazo definitivo se suelta al primero, avisa y queda en «no llegó» con su prueba y su enlace');
  m.A.cola.noLlegoVisto(nl[0].cid); ok(m.A.cola.noLlego().length === 0, '2 · «no llegó» se quita al avisarlo');
  /* SOLO PRINCIPAL: espera una sesión nueva */
  m = mundo({ responde: () => ({ ok: false, error: 'Solo el administrador principal.' }) });
  m.A.cola.mandar('pruebaElegir', P('B'), 'p1|g'); await m.vueltas(4);
  ok(m.fetches.length === 1 && m.cola().length === 1, '2 · «Solo el administrador principal.»: con la misma sesión no insiste enseguida');
  m.pasar(3600e3); await m.vueltas(1);
  ok(m.fetches.length === 2 && m.cola().length === 1, '2 · con la misma sesión lo vuelve a intentar a la hora');
  m.o.ses = ses64('juan@x') + 'nueva'; await m.vueltas(1);
  ok(m.fetches.length === 3, '2 · con una sesión nueva lo vuelve a intentar ya');
  /* DE QUIÉN: solo sale con la sesión de su dueño; sin sesión espera */
  m = mundo({ responde: () => ({ ok: true }) });
  m.A.cola.mandar('pruebaElegir', P('B'), 'p1|g'); m.o.ses = ses64('otra@x'); await m.vueltas(2);
  ok(m.fetches.length === 0 && m.cola().length === 1, '2 · con la sesión de otra persona no sale');
  m.o.ses = null; await m.vueltas(2);
  ok(m.fetches.length === 0 && m.cola().length === 1, '2 · sin sesión no sale y espera en el aparato');
  /* VENCE a los 7 días */
  m.pasar(8 * 864e5); m.A.cola.vaciar(); await m.correr(2);
  ok(m.cola().length === 0 && m.A.cola.noLlego().length === 1 && /7 días/.test(m.A.cola.noLlego()[0].error), '2 · a los 7 días se suelta y queda en «no llegó»');
  /* SIN LOCALSTORAGE: en memoria y lo dice */
  m = mundo({ lsMalo: true, responde: () => 'red' });
  const rm = m.A.cola.mandar('pruebaElegir', P('B'), 'p1|g'); await m.correr(2);
  ok(rm.ok && rm.en_aparato === false && m.A.cola.pendientes().length === 1 && m.A.cola.enAparato() === false, '2 · si el aparato no guarda, vive en memoria y en_aparato es false');
  /* COLA_MAX: lo que no cabe no se bota en silencio */
  m = mundo({ responde: () => 'red' });
  for (let i = 0; i < 61; i++) m.A.cola.mandar('pruebaElegir', P('B', { proyecto_id: 'p' + i }), 'p' + i + '|g');
  ok(m.cola().length === 60 && m.A.cola.noLlego().length === 1 && /No cupo/.test(m.A.cola.noLlego()[0].error), '2 · lo que no cabe (más de 60) va a «no llegó» con su aviso');
  ok(/keepalive: seguir/.test(CLI) && /COLA_SI\[action\] === 1/.test(CLI), '2 · lo de la cola termina de salir aunque se cierre la página (keepalive)');
  ok(/navigator\.locks\.request\('alma-cola', \{ ifAvailable: true \}/.test(CLI) && /COLA_YENDO_MS = 30e3/.test(CLI), '2 · una pestaña a la vez (navigator.locks y la marca «yendo» de 30 s)');
  ok(/addEventListener\('online'/.test(CLI) && /visibilitychange/.test(CLI), '2 · la cola se vacía al volver la red y al volver a la app');

  /* 3 · El Hub no guarda dos veces el mismo cid */
  const PG = leer('apps-script/pruebaguiada.js'), pe = cuerpoDe(PG, 'pruebaElegir_'), PH = leer('apps-script/pruebahistorial.js');
  const iCid = pe.indexOf('if (cid && pruebaNotaPorCid_('), iOtra = pe.indexOf('if (otra) {');
  ok(iCid > 0 && iCid < iOtra, '3 · pruebaElegir_ mira el cid de TODA elección antes de guardar (no solo «tu versión»)', 'pon el if (cid && pruebaNotaPorCid_(…)) antes de if (otra)');
  ok(/candadoTomar_[\s\S]*\(m\.ajustes \|\| \[\]\)\.some\(function \(x\) \{ return x && x\.cid === cid; \}\)/.test(pe) && /if \(cid\) a\.cid = cid;/.test(pe), '3 · dentro del candado lo vuelve a mirar y guarda el cid con la elección');
  ok(/opcion: k, cid: cid, creada: creada \}/.test(pe) && /if \(b\.cid\) a\.cid = b\.cid;/.test(cuerpoDe(PH, 'pvElegir_')) && /a\.cid && l\.some\(function \(x\) \{ return x && x\.cid === a\.cid; \}\)/.test(cuerpoDe(PH, 'pvNotaGuardar_')), '3 · un prototipo solo (pv:) también guarda el cid y no lo repite');
  ok(/definitivo: true, error: 'Ya no encuentro esa prueba\.'/.test(pe) && /definitivo: true, error: 'Esa opción no existe\.'/.test(pe) && /definitivo: true, error: 'Esa prueba no tiene ese grupo de opciones\.'/.test(pe) && (pe.match(/definitivo: true/g) || []).length === 3, '3 · el Hub marca definitivo solo la prueba que ya no existe, la opción o la pregunta que no existen');
  /* 4 · Lo que espera en el aparato cuenta como elegido en las listas, y lo soltado se avisa en el inicio */
  const NAV = leer('js/sa-nav.js'), INI = leer('alma/inicio.html');
  ok(/H\.lista = phEnCola\(H\.lista\);/.test(NAV) && /colaElecciones\(\)/.test(cuerpoDe(NAV, 'pvRespondidaIds')), '4 · Pruebas y Pendientes cuentan como elegido lo que espera en el aparato («guardando»)');
  ok(/SAPrueba\.noLlego\(\)/.test(INI) && /Elegir otra vez/.test(cuerpoDe(UI, 'noLlegoAvisar')), '4 · el inicio avisa lo que no llegó, con «Elegir otra vez»');
  ok(/Quédate un momento hasta que se guarde/.test(conf) && /S\.esperaOk/.test(cuerpoDe(UI, 'invitarVolver')) && /S\.previa\[cid\]/.test(conf), '4 · sin aparato, pide esperar y Atrás no invita hasta el ok; un rechazo repinta lo de antes');
  ok(/pageshow[\s\S]{0,80}colaFallas0\(\); colaAgenda\(\)/.test(CLI) && /setTimeout\(function \(\) \{ colaFallas0\(\); colaAgenda\(\); \}, 1500\);   \/\/ al cargar/.test(CLI), '2 · al cargar y en pageshow, lo que esperaba sale ya (colaFallas0 antes de colaAgenda)');
  ok(m.fetches.every(f => typeof f.creada === 'number' && f.creada > 0), '2 · cada envío lleva cuándo se eligió (creada) para que el Hub cuide el orden');

  /* 5 · El Hub cuida el orden: una elección más vieja (creada) no pisa a una más nueva de la misma pregunta */
  {
    const H = { console, JSON, Math, Date, Object, Array, String, Number, RegExp, Error };
    vm.createContext(H); vm.runInContext(PG, H); vm.runInContext(PH, H);
    const M = { ajustes: [] }, guardadas = [];
    Object.assign(H, { candadoTomar_: () => () => {}, pruebaProyecto_: () => M, pruebaGrupos_: () => [{ grupo: 'g', titulo: 'T', opciones: [{ k: 'A' }, { k: 'B' }] }],
      pruebaParaSesion_: () => {}, microGuardar_: () => {}, pruebaAnotaciones_: (m) => ({ n: (m.ajustes || []).length }) });
    const nueva = H.pruebaElegir_({}, { proyecto_id: 'p1', grupo: 'g', opcion: 'B', cid: 'c2', creada: 2000 });
    const vieja = H.pruebaElegir_({}, { proyecto_id: 'p1', grupo: 'g', opcion: 'A', cid: 'c1', creada: 1000 });
    const otraVez = H.pruebaElegir_({}, { proyecto_id: 'p1', grupo: 'g', opcion: 'B', cid: 'c2', creada: 2000 });
    ok(nueva.ok && !nueva.vieja && vieja.ok && vieja.vieja && otraVez.repetida && M.ajustes.length === 1 && M.ajustes[0].opcion === 'B' && M.ajustes[0].creada === 2000, '5 · proyecto: la vieja (A) llega tarde y responde ok con vieja sin guardarse; el mismo cid no se repite (' + JSON.stringify(M.ajustes.map(a => a.opcion)) + ')');
    const L = [];
    Object.assign(H, { pvNotasCrudas_: () => L.slice(), pvNotas_: () => [], pvEleccion_: () => ({}), pvAlProyecto_: () => {},
      PropertiesService: { getScriptProperties: () => ({ setProperty: (k, v) => { L.length = 0; JSON.parse(v).forEach(x => L.push(x)); } }) }, CacheService: { getScriptCache: () => ({ put() {} }) } });
    const pn = H.pvElegir_('f1', { grupo: 'prototipo', opcion: 'C', cid: 'd2', creada: 2000 }), pv = H.pvElegir_('f1', { grupo: 'prototipo', opcion: 'A', cid: 'd1', creada: 1000 });
    ok(pn.ok && pv.ok && L.length === 1 && L[0].opcion === 'C' && L[0].creada === 2000, '5 · prototipo solo: la vieja no pisa a la nueva (' + JSON.stringify(L.map(a => a.opcion)) + ')');
  }
  /* 6 · La lista marca elegida una prueba solo si con lo que espera quedaban todas sus preguntas elegidas (como invitarVolver) */
  ok(/p\.completa && vs\.length \? vs\.join\(" · "\) : ""/.test(cuerpoDe(NAV, 'colaElecciones')) && /var completa = S\.ops\.every/.test(conf) && /completa: !!completa/.test(guarda), '6 · colaElecciones agrupa por prueba y pregunta y marca solo lo completo');
  ok(/Ya no encuentro esa prueba/.test(cuerpoDe(UI, 'noLlegoAvisar')) && /!sinPrueba/.test(cuerpoDe(UI, 'noLlegoAvisar')), '6 · si la prueba ya no existe, el aviso solo dice «Cerrar»');
  if (fallo) process.exit(1);
  console.log('Elegir instantáneo: OK.');
})().catch(e => { console.log('::error::' + (e && e.stack || e)); process.exit(1); });
