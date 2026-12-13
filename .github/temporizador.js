/* Temporizadores con Alma (Juan, 12-dic-2026; apps-script/temporizador.js, specs/2026-12-12-temporizadores) con dobles,
   sin Google, sin navegador y sin la app. Revisa:
   1. la lista: cuánto (segundos, minutos y horas), de 5 s a 12 h, como mucho 5 a la vez, cuáles quita «cual» y cuánto
      se guarda uno que ya sonó;
   2. dónde suena: el Hub nunca lo adivina; lo anota la app del aparato que lo pidió (reclamar en 2 min o el iPhone) y
      el chat lo dice en palabras;
   3. el halo: AlmaTemporizador (js/sa-nav.js) le da al MISMO halo de la Cocina (rocaTjEstado) el que termina primero,
      con su largo exacto, «¡listo!» al terminar, y la cocción del Joule gana;
   4. los ganchos: la acción del Hub, la herramienta del chat y la de la voz (con su línea en alma.json), el latido del
      iPhone con la huella, el chat que avisa a la página y la voz de las web apps.
   node .github/temporizador.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const AS = leer('apps-script/temporizador.js');
const ctx = { Math, Date, JSON, String, Number, Object, Array, isFinite, console };
vm.createContext(ctx); vm.runInContext(AS, ctx, { filename: 'temporizador.js' });
const T = ctx, H = 1e12;

/* 1 · la lista */
ok(T.tempoSegundos_({ minutos: 10 }) === 600 && T.tempoSegundos_({ horas: 1, minutos: '5' }) === 3900 && T.tempoSegundos_({ segundos: 45 }) === 45, '1 · cuánto: segundos, minutos y horas se suman');
ok(T.tempoSegundos_({ minutos: '1,5' }) === 90 && T.tempoSegundos_({ minutos: -3 }) === 0 && T.tempoSegundos_({}) === 0, '1 · con coma, y lo negativo o vacío no cuenta');
ok(T.tempoTexto_(45) === '45 s' && T.tempoTexto_(600) === '10 min' && T.tempoTexto_(3900) === '1 h 5 min' && T.tempoTexto_(3600) === '1 h' && T.tempoTexto_(61) === '2 min', '1 · el tiempo en palabras (hacia arriba, como el halo)');
let r = T.tempoNuevo_([], { segundos: 600, nombre: ' pasta <b> ' }, H, 'a');
ok(r.ok && r.t.fin === H + 600000 && r.t.seg === 600 && r.t.nombre === 'pasta b' && r.lista.length === 1, '1 · uno nuevo: termina en su fin y el nombre va limpio');
ok(!T.tempoNuevo_([], {}, H, 'x').ok && !T.tempoNuevo_([], { segundos: 2 }, H, 'x').ok && !T.tempoNuevo_([], { horas: 13 }, H, 'x').ok, '1 · sin tiempo, menos de 5 s o más de 12 h: no');
let l = []; for (let i = 0; i < 5; i++) l = T.tempoNuevo_(l, { minutos: i + 1 }, H, 'i' + i).lista;
ok(l.length === 5 && !T.tempoNuevo_(l, { minutos: 9 }, H, 'z').ok, '1 · como mucho 5 a la vez');
ok(l[0].id === 'i0' && l[4].id === 'i4', '1 · ordenados por el que termina primero');
ok(T.tempoPodar_(l, H + 60000 + 119000).some(t => t.id === 'i0') && !T.tempoPodar_(l, H + 60000 + 121000).some(t => t.id === 'i0'), '1 · uno que ya sonó se guarda 2 min y luego se va');
const dos = T.tempoNuevo_(T.tempoNuevo_([], { minutos: 10, nombre: 'Pasta' }, H, 'p').lista, { minutos: 3, nombre: 'Huevos' }, H, 'h').lista;
ok(T.tempoQuitar_(dos, 'pasta', H).quitados.map(t => t.id).join() === 'p' && T.tempoQuitar_(dos, 'huevo', H).quitados.map(t => t.id).join() === 'h', '1 · quita por nombre, sin mayúsculas y con parte del nombre');
ok(T.tempoQuitar_(dos, 'todos', H).lista.length === 0 && T.tempoQuitar_(dos, '', H).quitados.length === 0, '1 · «todos» los quita; sin decir cuál y con dos, ninguno');
ok(T.tempoQuitar_(T.tempoNuevo_([], { minutos: 4 }, H, 'u').lista, '', H).quitados.length === 1, '1 · sin decir cuál y con uno solo, ese');

/* 2 · dónde suena */
const chat = T.tempoNuevo_([], { minutos: 10, aparato: 'web', donde: 'casa' }, H, 'c').t;
ok(chat.dueno === '' && chat.donde === '' && /si estás en casa/.test(T.tempoDondeTexto_(chat)), '2 · por chat el Hub no adivina: sin dueño, «en las bocinas si estás en casa, o en tu celular»');
const voz = T.tempoNuevo_([], { minutos: 10, aparato: 'iPhone', donde: 'casa', suena: 'bocina' }, H, 'v').t;
ok(voz.dueno === 'iPhone' && voz.donde === 'casa' && /bocinas de casa/.test(T.tempoDondeTexto_(voz)), '2 · por voz la app dice el aparato y dónde');
ok(/celular/.test(T.tempoDondeTexto_({ donde: 'casa', suena: 'celular' })) && /celular/.test(T.tempoDondeTexto_({ donde: 'afuera' })), '2 · si la bocina no lo tomó, o está afuera: el celular');
let rc = T.tempoReclamar_([chat], { aparato: 'iPad', donde: 'casa', reclamar: 'nuevos' }, H + 60000);
ok(rc.cambio && rc.lista[0].dueno === 'iPad' && rc.lista[0].donde === 'casa', '2 · el aparato que lo pidió por chat lo toma en los 2 min');
ok(!T.tempoReclamar_([chat], { aparato: 'iPad', donde: 'casa', reclamar: 'nuevos' }, H + 180000).cambio && !T.tempoReclamar_([chat], { aparato: 'iPad', donde: 'casa', reclamar: 'viejos' }, H + 180000).cambio, '2 · el iPad no toma uno viejo (pudo ser de otro aparato)');
ok(T.tempoReclamar_([chat], { aparato: 'iPhone', donde: 'afuera', reclamar: 'viejos' }, H + 40000).lista[0].dueno === 'iPhone', '2 · el iPhone toma uno sin dueño pasados 30 s (pedido desde la computadora)');
ok(!T.tempoReclamar_([chat], { aparato: 'iPhone', donde: 'casa', reclamar: 'viejos' }, H + 10000).cambio, '2 · uno recién pedido no se lo gana el latido del iPhone (es del aparato que lo pidió)');
ok(!T.tempoReclamar_([chat], { aparato: 'iPhone', donde: 'casa' }, H).cambio && !T.tempoReclamar_([chat], { aparato: 'Mac', reclamar: 'nuevos' }, H).cambio && !T.tempoReclamar_([chat], { aparato: 'iPad', reclamar: true }, H).cambio, '2 · sin reclamar, con un valor raro o con un aparato raro, no toma nada');
rc = T.tempoReclamar_([voz], { aparato: 'iPhone', marcas: [{ id: 'v', suena: 'celular' }, { id: 'v', suena: 'tele' }] }, H);
ok(rc.lista[0].suena === 'celular' && !T.tempoReclamar_([voz], { aparato: 'iPad', marcas: [{ id: 'v', suena: 'celular' }] }, H).cambio, '2 · solo su dueño anota dónde suena, y solo bocina o celular');
const vista = T.tempoVista_([voz], H + 30000);
ok(vista[0].falta === '10 min' && vista[0].de === '10 min' && T.tempoVista_([voz], H + 601000)[0].falta === 'ya sonó', '2 · lo que ve la herramienta: cuánto falta o que ya sonó');

/* 3 · el halo (js/sa-nav.js) */
const NAV = leer('js/sa-nav.js');
const ROCA = JSON.parse(NAV.match(/var ROCA = (\{.*\});/)[1]);
const tj = (() => { const c = { ROCA, Math, Date, Array, Object, Number, String, JSON }; vm.createContext(c); vm.runInContext(NAV.slice(NAV.indexOf('function rocaTjColores('), NAV.indexOf('function rocaTjCss(')) + '\nthis.f = rocaTjEstado;', c); return c.f; })();
const i0 = NAV.indexOf('(function temporizadorAlma(');
ok(i0 > 0 && (NAV.match(/function temporizadorAlma\(/g) || []).length === 1, '3 · una sola pieza de Temporizadores en sa-nav');
function pagina(o) {
  o = o || {};
  const pintados = [], mensajes = [], eventos = {};
  const w = { location: { hash: '' }, setTimeout: () => 0, setInterval: () => 1, clearInterval: () => {}, addEventListener: (k, f) => { eventos[k] = f; }, dispatchEvent: () => {},
    SANav: { rocaTemporizador: (el, c) => { pintados.push(c); return tj(c, Date.now() / 1000); } }, AlmaCoccion: o.coccion ? { estado: () => o.coccion } : undefined };
  if (o.app) w.webkit = { messageHandlers: { alma: { postMessage: m => mensajes.push(m) } } };
  const c = { window: w, document: { visibilityState: 'visible', addEventListener: () => {} }, Date, Math, JSON, String, Number, Object, Array, CustomEvent: function (t, x) { this.type = t; this.detail = x && x.detail; }, setTimeout: w.setTimeout, setInterval: w.setInterval, clearInterval: w.clearInterval };
  vm.createContext(c); vm.runInContext(NAV.slice(i0, NAV.indexOf('})(window, document);', i0) + 21), c);
  return { A: w.AlmaTemporizador, pintados, mensajes, eventos };
}
{
  const n = Date.now(), p = pagina({ app: true });
  p.A.evento({ lista: [{ id: 'b', nombre: 'Huevos', seg: 600, fin: n + 300000 }, { id: 'a', nombre: 'Pasta', seg: 30, fin: n + 20000 }] });
  const h = p.A.halo(), x = tj(h, n / 1000);
  ok(h && h.fase === 'cocinando' && h.total_s === 30 && x.tipo === 'arco' && x.p > 0.6 && x.p < 0.7, '3 · el halo es el del que termina primero, con su largo exacto (30 s, no 1 min)');
  ok(p.pintados.length && p.pintados[p.pintados.length - 1] && p.pintados[p.pintados.length - 1].fin === h.fin, '3 · lo pinta con SANav.rocaTemporizador (la misma pieza de la Cocina)');
  p.A.evento({ lista: [{ id: 'a', seg: 30, fin: n - 1000 }], sonando: ['a'] });
  const f = tj(p.A.halo(), n / 1000);
  ok(f.tipo === 'lleno' && f.clase === 'fin' && f.texto === '¡listo!', '3 · al terminar: se cierra, late en coral y dice «¡listo!»');
  p.A.evento({ lista: [{ id: 'a', seg: 30, fin: n - 41000 }] });
  ok(p.A.halo() === null, '3 · pasado lo que dura la alarma, el halo vuelve a ser el de siempre');
  ok(tj({ activa: true, fase: 'termino', alarma: true }, n / 1000).texto === '¡lista!', '3 · la cocción sigue diciendo «¡lista!»');
  p.A.refrescar(true);
  ok(p.mensajes.some(m => m.accion === 'temporizador' && m.que === 'sincronizar' && m.reclamar === true), '3 · en la app, refrescar le pide a la app que sincronice (y tome lo del chat)');
}
{
  const n = Date.now(), p = pagina({ app: true, coccion: { activa: true, fase: 'cocinando', fin: n / 1000 + 900 } });
  const antes = p.pintados.length; p.A.evento({ lista: [{ id: 'a', seg: 60, fin: n + 30000 }] });
  ok(p.pintados.length === antes, '3 · con la cocción del Joule en curso, el halo es de la cocción (el temporizador no lo pisa)');
}
ok(/var c = E && E\.activa \? E : \(w\.AlmaTemporizador && w\.AlmaTemporizador\.halo\(\)\) \|\| E;/.test(NAV), '3 · la cocción, al terminar, le deja el halo al temporizador (coccionJoule)');

/* 4 · los ganchos */
const COD = leer('apps-script/Código.js'), AG = leer('apps-script/agente.js'), VOZ = leer('apps-script/voz.js'), VIVO = leer('apps-script/vivo.js');
ok(/case 'temporizador': return json_\(tempoApi_\(ses, body\)\);/.test(COD), '4 · la acción del Hub (con la sesión)');
ok(/T\('temporizador',/.test(AG) && /case 'temporizador': \{ var rTm = tempoHerramienta_\(adm, inp\);/.test(AG), '4 · la herramienta del chat');
ok(/vozTemaCocina_\(\), vozTemporizador_\(\)/.test(VOZ) && /name: 'temporizador', expects_response: true/.test(VOZ) && /nunca secretaria/.test(VOZ), '4 · la herramienta de la voz (de cliente, contesta, nunca secretaria)');
const A = JSON.parse(leer('playbooks/alma.json'));
ok(A.herramientas.lista.temporizador && !A.herramientas.lista.temporizador.en_prompt, '4 · su línea en alma.json, sin sumar al prompt de la voz');
ok(/tempo = tempoHuellaDe_\(adm\.email\)/.test(VIVO), '4 · el latido del iPhone trae la huella de la lista');
ok(/tipo === "temporizador"/.test(leer('js/sa-chat.js')) && /alma-temporizador-cambio/.test(leer('js/sa-chat.js')), '4 · el chat avisa a la página cuando pone o quita uno');
ok(/temporizador: function \(p\) \{ return w\.AlmaTemporizador \? w\.AlmaTemporizador\.herramienta\(p\)/.test(leer('js/alma-voz.js')), '4 · la voz de las web apps lo pide a AlmaTemporizador');
ok(fs.existsSync(path.join(RAIZ, 'assets/alma/sonidos/temporizador-fin.mp3')) && fs.existsSync(path.join(RAIZ, 'assets/alma/sonidos/silencio-10min.mp3')), '4 · la alarma y el silencio que toca la bocina están publicados');
process.exit(fallo);
