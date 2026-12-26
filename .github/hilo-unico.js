/* Un solo hilo entre la sesión y el Claudio de la app (apps-script/hilounico.js), con dobles.
   Decisión 213 (docs/decisiones/213-un-solo-hilo-con-claudio.md) · node .github/hilo-unico.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = process.argv[2] || path.join(__dirname, '..', 'apps-script'), lee = f => fs.readFileSync(path.join(dir, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
let P = {}, cache = {}, mem = '', chat = [], ocupada = false, reloj = 0;
const JUAN = 'juan@prueba', adm = { email: JUAN, principal: true };
const it = l => { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; };
const archivo = (id, nombre, texto, duena) => { const o = { id, nombre, texto, t: ++reloj, getId: () => id, getName: () => nombre, getOwner: () => ({ getEmail: () => duena || JUAN }), getSize: () => o.texto.length,
  getDateCreated: () => new Date(o.t), getBlob: () => ({ getDataAsString: () => o.texto }), setContent: t => { o.texto = t; o.escrito = (o.escrito || 0) + 1; } }; return o; };
const dentro = [], carpeta = { searchFiles: () => it(dentro.filter(f => /sesion-/.test(f.nombre))), getFilesByName: n => it(dentro.filter(f => f.nombre === n)), createFile: (n, t) => { const f = archivo('a' + n, n, t, 'alma@prueba'); f.escrito = 1; dentro.push(f); return f; } };
let creada = 0; const raiz = { getFoldersByName: () => it(creada ? [carpeta] : []), createFolder: () => { creada++; return carpeta; }, getOwner: () => ({ getEmail: () => JUAN }) };
const ctx = vm.createContext({ console, JSON, Date, String, Array, Math,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => k in P ? P[k] : null, setProperty: (k, v) => { P[k] = String(v); } }) },
  CacheService: { getScriptCache: () => ({ get: k => k in cache ? cache[k] : null, put: (k, v) => { cache[k] = String(v); } }) },
  DriveApp: { getFolderById: () => raiz }, vvCarpetaDev_: () => 'dev', cupoPermite_: () => true, agPrincipal_: () => adm, CHAT_DESARROLLO_: {}, chatEsDesarrollo_: m => m.des,
  claudioMemoria_: b => { if (!b.linea) return { ok: true, texto: mem }; if (ocupada) return { ok: false, reintenta: true }; if (mem.indexOf(b.linea) < 0) mem += b.linea + '\n'; return { ok: true }; },
  claudioMemoriaLlave_: t => /sk-/.test(t), paraClaudeHuella_: t => String(t), opGuardar_: (a, de, canal, texto) => chat.push({ ts: 't' + chat.length, de, canal, texto, des: true }), opFilas_: () => chat });
vm.runInContext(lee('hilounico.js'), ctx);
const vuelta = () => { delete cache.hilo_t; return ctx.hiloUnicoRevisar_(); };
chat.push({ ts: 't0', de: 'yo', canal: 'claudio', texto: 'Hazlo azul', des: true }, { ts: 't1', de: 'yo', canal: 'whatsapp', texto: 'otra cosa', des: false });
dentro.push(archivo('s1', 'sesion-1.json', JSON.stringify({ recuerda: ['Juan eligió A'], mensaje: 'Ya quedó A' })));
ok(vuelta() === 1 && mem.includes('Juan eligió A') && chat.some(m => m.canal === 'claudio' && m.texto === 'Ya quedó A'), 'lo decidido llega a la Memoria y lo hecho al hilo de la app');
const app = dentro.find(f => f.nombre === 'app.txt');
ok(creada === 1 && app && /Juan: Hazlo azul/.test(app.texto) && /Juan eligió A/.test(app.texto) && !/otra cosa/.test(app.texto), 'la sesión recibe el hilo de Claudio y la Memoria, y nada de otros chats');
const n = chat.length; vuelta(); ok(chat.length === n && app.escrito === 1, 'cada archivo entra una sola vez y app.txt solo se escribe si cambió');
ok(ctx.hiloUnicoRevisar_() === 0, 'como mucho una vuelta cada 5 minutos');
dentro.push(archivo('x1', 'sesion-x.json', JSON.stringify({ recuerda: ['Ajeno'] }), 'otra@prueba'), archivo('x2', 'sesion-y.json', 'no es json'));
vuelta(); ok(!mem.includes('Ajeno'), 'un archivo de otra cuenta no cuenta y uno roto no traba la fila');
dentro.push(archivo('s2', 'sesion-2.json', JSON.stringify({ recuerda: ['Dos'], mensaje: 'Hecho dos' }))); ocupada = true;
vuelta(); ok(!chat.some(m => m.texto === 'Hecho dos'), 'con la Memoria ocupada no se pierde: espera'); ocupada = false;
vuelta(); ok(mem.includes('Dos') && chat.filter(m => m.texto === 'Hecho dos').length === 1, 'y entra en la vuelta siguiente, una vez');
dentro.push(archivo('s3', 'sesion-3.json', JSON.stringify({ mensaje: 'usa sk-abc' }))); vuelta(); ok(!chat.some(m => /sk-abc/.test(m.texto)), 'nunca una llave');
ok(/Juan eligió A/.test(ctx.hiloMemoriaBloque_()) && /nunca su sí/.test(ctx.hiloMemoriaBloque_()), 'la ficha de Claudio trae la Memoria como dato, no como permiso');
ok(/hiloMemoriaBloque_\(\)/.test(lee('claudio.js')) && /'hilo_mem'/.test(lee('claudiorelevo.js')) && /hiloUnicoRevisar_\(\)/.test(lee('Código.js')), 'está conectado: la ficha, la Memoria y la cola');
ok(!/waEnviar_|MailApp|GmailApp|unirCambio_|UrlFetchApp|\buf_\(/.test(lee('hilounico.js')), 'de aquí no sale ningún envío ni unión');
process.exit(fallo);
