/* El Dialecto medido y la caché de instrucciones (apps-script/dialecto.js, Juan, 5-dic-2026), con dobles y sin red:
   · contar usa el contador de la API (count_tokens) por ia.js, nunca una llamada de mensajes;
   · correr solo con los modelos permitidos y con el TOPE FIJO de US$5: el gasto se anota antes de seguir y, al llegar, se niega;
   · no guarda ningún texto (solo IA_USO con números);
   · ia_cache dice cuándo la marca de caché no hace nada (prefijo bajo el mínimo del modelo) y cuándo escribe más de lo que lee.
   node .github/dialecto.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const props = {}, pedidos = [], usos = [], hojas = [];
const ctx = { console: { log() {}, error() {} }, JSON, Object, Array, String, Number, Date, RegExp, Math, isNaN, Boolean,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); } }) },
  CacheService: { getScriptCache: () => null },
  uf_: (url, o) => { pedidos.push({ url, cuerpo: JSON.parse(o.payload) });
    if (/count_tokens$/.test(url)) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ input_tokens: String(JSON.parse(o.payload).messages[0].content).length }) };
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ content: [{ type: 'text', text: 'hecho' }], usage: { input_tokens: 1000, output_tokens: 100 } }) }; },
  precioIA_: m => /haiku-5-5/.test(m) ? [0.1, 0.5] : /sonnet-5/.test(m) ? [2, 10] : /haiku/.test(m) ? [1, 5] : [3, 15],
  costoIA_: (m, u) => ((u.input_tokens || 0) * 2 + (u.output_tokens || 0) * 10) / 1e6,
  registrarUso_: o => usos.push(o), hojaCrear_: n => { hojas.push(n); return { appendRow() {} }; } };
vm.createContext(ctx);
['ia.js', 'dialecto.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }));
const R = (n, ...a) => vm.runInContext(n, ctx)(...a);

/* 1 · contar */
let r = R('dialectoRobot_', { accion: 'contar', textos: { hoy: 'abcdef', compacto: 'abc' } });
ok(r.ok && r.tokens.hoy === 6 && r.tokens.compacto === 3, '1 · contar devuelve los tokens de cada texto');
ok(pedidos.length === 2 && pedidos.every(p => p.url === 'https://api.anthropic.com/v1/messages/count_tokens'), '1 · contar va al contador de la API (count_tokens), no a mensajes');
ok(R('dialectoRobot_', { accion: 'contar', textos: { a: 'x' }, modelo: 'claude-opus-5-5' }).ok === false, '1 · un modelo fuera de la lista se niega');
ok(!usos.length && !hojas.length, '1 · contar no gasta ni guarda nada');

/* 2 · correr con tope */
pedidos.length = 0;
r = R('dialectoRobot_', { accion: 'correr', modelo: 'claude-sonnet-5-5', casos: [{ id: 'c1', system: 'Eres el receptor.', texto: 'Haz esto.' }] });
ok(r.ok && r.salidas.c1.texto === 'hecho' && pedidos[0].url === 'https://api.anthropic.com/v1/messages' && pedidos[0].cuerpo.system === 'Eres el receptor.', '2 · correr llama al modelo con su system y devuelve la salida');
ok(!('temperature' in pedidos[0].cuerpo) && pedidos[0].cuerpo.output_config.effort === 'low', '2 · sin temperature (los 5.5 la rechazan) y con esfuerzo bajo');
ok(Number(props.DIALECTO_GASTO) > 0 && usos.length === 1 && usos[0].funcion === 'Dialecto · medición', '2 · el gasto se anota (propiedad e IA_USO como «Dialecto · medición»)');
props.DIALECTO_GASTO = '4.999';
pedidos.length = 0;
r = R('dialectoRobot_', { accion: 'correr', modelo: 'claude-sonnet-5-5', casos: [{ id: 'c2', texto: 'x'.repeat(3000) }] });
ok(!r.ok && r.tope && !pedidos.length, '2 · cerca del tope de US$5 se niega antes de llamar');
ok(vm.runInContext('DIALECTO_TOPE_USD_', ctx) === 5 && !/DIALECTO_TOPE_USD_\s*=\s*[^;]*(getProperty|b\.)/.test(fs.readFileSync(path.join(DIR, 'dialecto.js'), 'utf8')), '2 · el tope es fijo: no se sube desde el robot ni desde una propiedad');
ok(R('dialectoRobot_', { accion: 'gasto' }).gasto_usd === 4.999, '2 · gasto dice lo gastado');

/* 3 · la caché por función */
const ahora = Date.now(), fila = (fn, mod, sin, lee, esc, usd) => [new Date(ahora - 3600000), 'ALMA', fn, '', '', mod, sin, 100, lee, esc, usd, 1, 'si'];
const filas = [];
for (let i = 0; i < 5; i++) filas.push(fila('Clasificar', 'claude-haiku-4-5-20251001', 3400, 0, 0, 0.004));
for (let i = 0; i < 4; i++) filas.push(fila('Redactar', 'claude-sonnet-4-6', 3000, i ? 0 : 8000, i ? 8000 : 0, 0.03));
for (let i = 0; i < 4; i++) filas.push(fila('Chat', 'claude-sonnet-4-6', 2000, i ? 20000 : 0, i ? 500 : 20000, 0.03));
filas.push(fila('Viejo', 'claude-sonnet-4-6', 9000, 0, 0, 0.03).map((v, k) => k ? v : new Date(ahora - 40 * 86400000)));
const c = R('iaCacheResumen_', filas, ahora - 7 * 86400000);
const f = n => c.funciones.find(x => x.funcion === n);
ok(c.total.n === 13 && !f('Viejo'), '3 · solo cuenta lo de los días pedidos');
ok(/bajo el mínimo/.test(f('Clasificar').nota) && f('Clasificar').minimo_cache === 4096, '3 · Haiku 4.5 con 3400 tokens por llamada: bajo el mínimo de 4096, la marca no hace nada');
ok(/escribe más de lo que lee/.test(f('Redactar').nota), '3 · escribe más de lo que lee: lo marca');
ok(f('Chat').lee_pct > 50 && !f('Chat').nota, '3 · el chat que lee de la caché no lleva nota');
ok(R('iaCacheMinimo_', 'claude-haiku-5-5') === 512 && R('iaCacheMinimo_', 'claude-sonnet-5-6') === 512 && R('iaCacheMinimo_', 'claude-sonnet-5') === 1024 && R('iaCacheMinimo_', 'claude-sonnet-4-6') === 1024 && R('iaCacheMinimo_', 'claude-opus-4-7') === 2048, '3 · los mínimos de caché por modelo');

/* 3b · cuántos arranques en frío salvaría la caché de 1 h (IA_CHAT_CACHE_1H) */
const fria = (min, canal, lee) => { const v = fila('Chat frío', 'claude-sonnet-4-6', 0, lee, lee ? 100 : 20000, 0.03); v[0] = new Date(ahora - 5 * 3600000 + min * 60000); v[3] = canal; return v; };
const cf = R('iaCacheResumen_', [fria(0, 'canal hub', 0), fria(2, 'canal hub', 20000), fria(30, 'canal whatsapp', 0), fria(32, 'canal hub', 0), fria(200, 'canal hub', 0)], ahora - 7 * 86400000).funciones[0];
ok(cf.frias === 4 && cf.frias_que_salva_1h === 1, '3b · 4 arranques en frío y solo 1 a menos de una hora del anterior de su canal');

/* 4 · el robot */
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
ok(/case 'dialecto_medir': return json_\(dialectoRobot_\(body\)\)/.test(cod) && /case 'ia_cache': return json_\(iaCacheRobot_\(body\)\)/.test(cod), '4 · el robot tiene dialecto_medir e ia_cache');

if (fallo) process.exit(1);
console.log('Dialecto medido: OK.');
