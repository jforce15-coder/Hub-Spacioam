/* Lo que se guarda en la caché es idéntico entre dos pedidos distintos (ahorro, 23-dic-2026; apps-script/cachegeneral.js).
   Con todo apps-script cargado, dobles de Google y sin red, se arma el pedido real de dos huéspedes distintos y se compara:
   1. redactor y control de calidad: las partes con la marca de caché son iguales letra por letra en dos propiedades y por
      WhatsApp; la hora, el nivel y la propiedad van después; nunca más de 4 marcas;
   2. no se pierde nada: cada línea de la base llega una sola vez, y la de otra propiedad no llega nunca;
   3. si a una propiedad se le corta una entrada general, solo ella queda como siempre; las demás siguen con la caché;
   4. clasificador: con y sin reserva, lo que lleva la marca es lo mismo;
   5. chat: la marca es la de 5 minutos salvo con IA_CHAT_CACHE_1H = 1, y nunca una de 1 h después de una de 5 min.
   node .github/cache-prefijo.js [carpeta apps-script] */
const path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const ctx = require('./prompts-armados.js').armar(DIR)._ctx, R = c => vm.runInContext(c, ctx);

const BASE = [
  { tema: 'Mascotas · Torre A', contenido: 'En Torre A se aceptan mascotas pequeñas.', aplica_a: 'Torre A' },
  { tema: 'Factura', contenido: 'Sí emitimos factura.\n\nPide los datos completos.', aplica_a: '*' },
  { tema: 'Gimnasio · Torre B', contenido: 'El gimnasio de Torre B abre a las 6.', aplica_a: 'Torre B' },
  { tema: 'Early check-in', contenido: 'Desde las 15:00; antes, según disponibilidad.', aplica_a: '' },
  { tema: 'Parqueo · Torre A', contenido: 'NO DEBE LLEGAR: el parqueo va en la ficha.', aplica_a: '*' },
  { tema: 'Apagada', contenido: 'NO DEBE LLEGAR: está inactiva.', aplica_a: '*', activo: 'NO' }];
let base = BASE; const cuerpos = [], props = {};
ctx.leerTabla_ = n => n === R('CFG.TAB_CONOCIMIENTO') ? base : [];
ctx.memoriaTexto_ = p => p && p !== '*' ? '## Memoria\n- Dato de ' + p : ''; ctx.amenBloque_ = () => ''; ctx.registrarUso_ = () => {};
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty() {}, deleteProperty() {}, getKeys: () => [] }) };
ctx.iaMensajes_ = c => { cuerpos.push(JSON.parse(JSON.stringify(c))); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ content: [{ type: 'text', text: '{"ok":true,"nivel":"VERDE"}' }], usage: {} }) }; };

const turno = (prop, o) => Object.assign({ nivel: 'VERDE', escalar: false, hoy: '2026-12-23', horaLocal: '10:05', estado: 'accepted', reservaConfirmada: true, propiedad: prop, checkin: '2026-12-22', checkout: '2026-12-26',
  formStatus: 'completo', momento: 'en casa', codigos: null, fotos: [], conocimiento: R('conocimiento_(' + JSON.stringify(prop) + ')'), propiedadInfo: 'WiFi: red de ' + prop, instrucciones: 'Aviso general', ultimosNuestros: [], hiloTexto: '[HUÉSPED] hola', texto: '¿Hay factura?', ultimoGuestTexto: '¿Hay factura?' }, o || {});
const pedir = (fn, c, extra) => { cuerpos.length = 0; ctx.C_ = c; R(fn + '(C_' + (extra || '') + ')'); return cuerpos[0]; };
/* Los bloques en el orden en que los lee el modelo (herramientas, system, mensajes), y lo que queda hasta la última marca. */
const bloques = c => (Array.isArray(c.system) ? c.system : [{ type: 'text', text: String(c.system || '') }]).concat(...c.messages.map(m => Array.isArray(m.content) ? m.content : [{ type: 'text', text: m.content }]));
const marcas = c => bloques(c).filter(b => b.cache_control);
const prefijo = c => { const b = bloques(c); let u = -1; b.forEach((x, i) => { if (x.cache_control) u = i; }); return JSON.stringify(b.slice(0, u + 1)); };
const todo = c => bloques(c).map(b => b.text || '').join('\n');
const veces = (t, x) => t.split(x).length - 1;

const A = () => turno('Torre A 101'), B = () => turno('Torre B 202', { nivel: 'AMARILLO', horaLocal: '21:40', hoy: '2026-12-24', texto: 'No abre la puerta', hiloTexto: '[HUÉSPED] ayuda' });
const W = () => turno('*', { nivel: 'VERDE', horaLocal: '12:00', instrucciones: 'RUTA: HUÉSPED\nAviso general', sinReserva: true, canal: 'whatsapp' });

[['redactar_', '', 'redactor'], ['verificar_', ', "borrador"', 'control de calidad']].forEach(([fn, extra, nom]) => {
  const a = pedir(fn, A(), extra), b = pedir(fn, B(), extra), w = pedir(fn, W(), extra), p = prefijo(a);
  ok(p === prefijo(b) && p === prefijo(w), '1 · ' + nom + ': lo guardado en la caché es idéntico en dos propiedades y por WhatsApp (' + p.length + ' letras)');
  ok(/Sí emitimos factura/.test(p) && /Early check-in/.test(p), '1 · ' + nom + ': la base general va dentro de lo guardado');
  ok(!/10:05|2026-12-23|Torre A|Torre B|Dato de/.test(p), '1 · ' + nom + ': ni la hora, ni la fecha, ni la propiedad van dentro de lo guardado');
  ok(marcas(a).length >= 1 && marcas(a).length <= 4 && marcas(a).every(x => x.cache_control.ttl === '1h'), '1 · ' + nom + ': de 1 a 4 marcas (' + marcas(a).length + '), todas de 1 h');
  const ta = todo(a);
  ok(['Sí emitimos factura.', 'Pide los datos completos.', 'Desde las 15:00; antes, según disponibilidad.', 'En Torre A se aceptan mascotas pequeñas.', 'Dato de Torre A 101', 'Aviso general', 'WiFi: red de Torre A 101', '[HUÉSPED] hola'].every(x => veces(ta, x) >= 1)
    && veces(ta, 'Sí emitimos factura.') === 1 && veces(ta, 'En Torre A se aceptan') === 1, '2 · ' + nom + ': llega todo lo de antes, una sola vez');
  ok(!/NO DEBE LLEGAR|gimnasio de Torre B/.test(ta), '2 · ' + nom + ': lo de otra propiedad, el parqueo y lo apagado no llegan');
  base = [{ tema: 'Larga · Torre B', contenido: 'x'.repeat(8000), aplica_a: 'Torre B' }].concat(BASE);
  const ga = pedir(fn, A(), extra), kbB = B().conocimiento, gb = pedir(fn, B(), extra);
  ok(prefijo(ga) === p, '3 · ' + nom + ': la base larga de otro edificio no le quita la caché a esta propiedad');
  ok(!/Sí emitimos factura/.test(prefijo(gb)) && todo(gb).indexOf(kbB) > 0, '3 · ' + nom + ': a la que se le corta la base, toda le va en el mensaje, como siempre');
  base = BASE;
});

/* 4 · el clasificador (con un prompt del tamaño real: la hoja de verdad trae más de 4000 letras) */
const ped = ctx.prompt_; ctx.prompt_ = k => k === 'CLASIFICADOR' ? 'Regla del clasificador. '.repeat(400) : ped(k);
ctx.waRuta_ = undefined;
const ca = pedir('clasificar_', A()), sys = (sin) => { cuerpos.length = 0; const c = turno('*', { sinReserva: sin }); ctx.C_ = c; try { R('clasificar_(C_)'); } catch (e) {} return cuerpos[cuerpos.length - 1]; };
const cs = sys(true);
ok(ca && cs && /CONTACTO SIN RESERVA/.test(todo(cs)) && !/CONTACTO SIN RESERVA/.test(todo(ca)) && prefijo(ca) === prefijo(cs), '4 · clasificador: con y sin reserva, lo que lleva la marca es lo mismo');
ctx.prompt_ = ped;

/* 5 · el chat */
const chat = () => { ctx.S_ = 'FIJO' + R('AG_CORTE_CACHE_') + 'HOY: 9:00'; cuerpos.length = 0; R('claudeTools_("claude-sonnet-4-6", S_, [{ role: "user", content: "hola" }], [], 100)'); return marcas(cuerpos[0]).map(b => b.cache_control.ttl || '5m').join(); };
ok(chat() === '5m,5m', '5 · chat: de fábrica, las dos marcas son de 5 minutos');
props.IA_CHAT_CACHE_1H = '1';
ok(chat() === '1h,5m', '5 · chat: con IA_CHAT_CACHE_1H, lo fijo dura 1 h y la conversación sigue en 5 min, en ese orden');

if (fallo) process.exit(1);
console.log('Lo guardado en la caché: OK.');
