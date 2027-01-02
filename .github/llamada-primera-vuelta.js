/* La primera vuelta de la secretaria en una llamada (apps-script/agente.js, opAgenteBucle_ y agVueltaTarda_; voz.js), con
   dobles: sin Google y sin Anthropic. Guardia 1-ene-2027 (conv_1501mb8rsj3xf2kamqq0857g5ntw, voz_traza 14:00:32 UTC): lo de
   antes (1633 ms), la preparación (3232 ms) y el portero dejaron la primera vuelta de Claude empezando a los 7,8 s con 1,7 s
   de plazo (plazo_fin 9558 ms); tardó 9,4 s en frío y la secretaria contestó a los 20,7 s (el plazo duro es 15 s). Revisa:
   1. con esos tiempos, la llamada pasa a segundo plano sin llamar al modelo y anota corte_primera en el cronómetro;
   2. el margen es lo que suele tardar una primera vuelta (aprendido): con 9,4 s aprendidos y 8 s de plazo, también corta;
      con 11 s, corre; sin nada aprendido vale 6 s (AGENTE_MARGEN_VUELTA_), con piso de 3 s y tope de 12 s;
   3. cada primera vuelta con plazo enseña cuánto tardó (promedio que se mueve, como agHerrAprender_);
   4. al retomar en segundo plano (seguir) no se corta antes de la primera vuelta, y sin la bandera de la llamada todo
      sigue como antes (chat y otros turnos con plazo);
   5. vozSecretaria_ prende la bandera junto al plazo y la apaga al terminar.
   node .github/llamada-primera-vuelta.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function caja() {
  const nada = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : nada, apply: () => nada });
  const mem = {}, cache = {};
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, Date, JSON, Math, String, Number, Array, Object, RegExp, Error, isNaN, encodeURIComponent, decodeURIComponent,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; }, getKeys: () => Object.keys(mem) }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    Utilities: { formatDate: d => new Date(d).toISOString(), getUuid: () => 'u', sleep() {} },
    SpreadsheetApp: nada, LockService: nada, ScriptApp: nada, Session: nada, UrlFetchApp: nada, DriveApp: nada, GmailApp: nada, MailApp: nada,
    CalendarApp: nada, HtmlService: nada, ContentService: nada, DocumentApp: nada, LanguageApp: nada, XmlService: nada, Logger: nada
  };
  vm.createContext(ctx);
  fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort().forEach(f => { try { vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }); } catch (e) { console.error('carga ' + f + ': ' + e.message); } });
  return { X: ctx, cache };
}
const JUAN = { email: 'juan@x', nombre: 'Juan Prueba', principal: true };
const msgs = () => [{ role: 'user', content: 'Abre el área de entretenimiento' }], ctxT = () => ({ hechas: [], llamadas: [] });

const { X, cache } = caja(); let modelo = 0, espera = 0;
X.claudeTools_ = () => { modelo++; const t = Date.now(); while (Date.now() - t < espera) {} return { content: [{ type: 'text', text: 'Hecho.' }], stop_reason: 'end_turn' }; };
X.vozSeguirGuardar_ = () => 'seg-1';
const correr = (queda, o) => {
  o = o || {}; X.AG_VUELTA_MEMO_ = null; X.AG_MS_ = {};
  X.AGENTE_PLAZO_ = Date.now() + queda; X.AGENTE_PLAZO_LLAMADA_ = o.llamada !== false;
  try { return X.opAgenteBucle_(JUAN, 'sys', msgs(), [], ctxT(), 0, !!o.seguir, false); } finally { X.AGENTE_PLAZO_ = 0; X.AGENTE_PLAZO_LLAMADA_ = false; }
};

/* 1 · los tiempos de la llamada real */
{ const antes = modelo, r = correr(1700), ms = X.AG_MS_;
  ok(r.seguira === true && modelo === antes, '1 · 1,7 s de plazo antes de la primera vuelta (la llamada del 1-ene): pasa a segundo plano sin llamar al modelo');
  ok(ms.corte_primera === 6000 && ms.corte > 0, '1 · el cronómetro dice que cortó antes de la primera vuelta y con qué margen (corte_primera, corte)'); }

/* 2 · el margen aprendido */
{ cache.vuelta1_ms = '9400'; let antes = modelo;
  ok(correr(8000).seguira === true && modelo === antes, '2 · con 9,4 s aprendidos y 8 s de plazo, también corta (no cabe una vuelta en frío)');
  ok(!correr(11000).seguira && modelo === antes + 1, '2 · con 11 s de plazo, la primera vuelta corre');
  delete cache.vuelta1_ms; X.AG_VUELTA_MEMO_ = null;
  ok(X.agVueltaTarda_() === 6000, '2 · sin nada aprendido, el margen es AGENTE_MARGEN_VUELTA_ (6 s)');
  antes = modelo; ok(!correr(7000).seguira && modelo === antes + 1, '2 · sin nada aprendido y 7 s de plazo, corre');
  cache.vuelta1_ms = '40000'; X.AG_VUELTA_MEMO_ = null; ok(X.agVueltaTarda_() === 12000, '2 · tope de 12 s');
  cache.vuelta1_ms = '500'; X.AG_VUELTA_MEMO_ = null; ok(X.agVueltaTarda_() === 3000, '2 · piso de 3 s'); }

/* 3 · aprende de cada primera vuelta con plazo */
{ cache.vuelta1_ms = '9400'; espera = 40; correr(30000); espera = 0;
  const n = Number(cache.vuelta1_ms);
  ok(n < 9400 && n > 5000, '3 · una primera vuelta rápida baja lo aprendido poco a poco (9400 → ' + n + ')');
  delete cache.vuelta1_ms; espera = 5; correr(30000, { llamada: false }); espera = 0;
  ok(cache.vuelta1_ms != null, '3 · también aprende en otros turnos con plazo (Modo calle)');
  delete cache.vuelta1_ms; X.AG_VUELTA_MEMO_ = null; X.AGENTE_PLAZO_ = 0; X.opAgenteBucle_(JUAN, 'sys', msgs(), [], ctxT(), 0, false, false);
  ok(cache.vuelta1_ms == null, '3 · sin plazo (el chat) no aprende'); }

/* 4 · lo que no cambia */
{ let antes = modelo;
  ok(!correr(1700, { seguir: true }).seguira && modelo === antes + 1, '4 · al retomar en segundo plano no se corta antes de la primera vuelta');
  antes = modelo; ok(!correr(1700, { llamada: false }).seguira && modelo === antes + 1, '4 · sin la bandera de la llamada, la primera vuelta corre como antes'); }

/* 5 · vozSecretaria_ prende y apaga la bandera */
{ const voz = fs.readFileSync(path.join(DIR, 'voz.js'), 'utf8');
  ok(/AGENTE_PLAZO_ = plazoFin; AGENTE_PLAZO_LLAMADA_ = true;/.test(voz), '5 · la llamada prende la bandera junto con su plazo');
  ok(/finally \{[^}]*AGENTE_PLAZO_LLAMADA_ = false;/.test(voz), '5 · y la apaga al terminar (no se cuela en otro turno)'); }

process.exit(fallo);
