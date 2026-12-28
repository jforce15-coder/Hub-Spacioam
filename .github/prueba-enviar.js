/* Prueba con dobles de los prototipos que llegan a Pruebas por «para-alma» (tools/prueba-enviar.js y pvPreparada_): sin red.
   Decisión 241 (docs/decisiones/241-prototipos-siempre-en-pruebas.md) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
let malas = 0; const ok = (c, t) => { if (!c) { malas++; console.error('::error::' + t); } };
const sacar = (f, n) => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(leer('apps-script/' + f)); if (!m) throw new Error('falta ' + n); return m[0]; };
const SHA = 'a'.repeat(40), HTML = '<meta name="viewport" content="x"><main data-una-pantalla><button>A · Uno</button><button>B · Dos</button></main>';
const J = () => ({ titulo: 'Dos vistas', proyecto: { nombre: 'Dos vistas', estado: 'listo', quien_espera: 'externo', kit: { id: 'x' }, guion: { banco: 'ajeno', opciones: [{ grupo: 'v', opciones: [{ k: 'A', t: 'Uno' }, { k: 'B', t: 'Dos' }] }], pasos: [{ haces: 'a', deberia: 'b' }, { haces: 'c', deberia: 'd' }] } } });
function caja(o) {
  o = Object.assign({ html: HTML, j: J() }, o); const v = { gh: [], sube: [], guarda: [] };
  const b64 = t => Buffer.from(t).toString('base64').replace(/(.{60})/g, '$1\n');
  const ctx = { JSON, String, Object, Date, Array, Number, PARA_ALMA_REPO_: 'd/r', PARA_ALMA_VIGENCIA_: 1000, ENCARGO_NOMBRE_RE_: /^[a-z0-9-]{3,}$/,
    Utilities: { base64Decode: x => Buffer.from(x, 'base64'), newBlob: b => ({ getDataAsString: () => b.toString('utf8') }) },
    paraAlmaGh_: (m, r) => { v.gh.push(m + ' ' + r); const c = /banco\.html/.test(r) ? o.html : JSON.stringify(o.j); return o.falta && r.includes(o.falta) ? { code: 404, json: null } : { code: 200, json: { type: 'file', content: b64(c) } }; },
    paraAlmaPublico_: x => x.replace(/\d{8}/g, '[número]'), microFilasTodas_: () => o.filas || [], REG_ORIGEN_SESION_: 'sesion', PRUEBA_SALE_: [], pvId_: x => String(x || ''), pruebaDonde_: () => 'app', pruebaMuestra_: () => ({}),
    regBuscar_: (t, b) => t.filter(m => b.id ? m.id === b.id : m.nombre === b.nombre)[0] || null, tituloValidar_: t => String(t || '').split(' ').length > 4 ? { ok: false, error: 'El título no cabe' } : { ok: true, titulo: t }, pruebaEnlace_: id => 'https://x/?id=' + id,
    pvSubirRobot_: b => { v.sube.push(b); return o.sube || { ok: true, id: 'banco-1', titulo: b.titulo }; }, regUpsert_: b => { v.guarda.push(b); return o.guarda || { ok: true, id: 'pj1' }; } };
  vm.createContext(ctx); vm.runInContext(sacar('paraalma.js', 'paraAlmaLeer_') + sacar('pruebaguiada.js', 'pruebaOpciones_') + sacar('pruebaguiada.js', 'pruebaGuion_') + sacar('pruebaguiada.js', 'pruebaBancoBotonesDe_') + sacar('registro.js', 'regPersonal_') + sacar('pruebavisual.js', 'pvPreparada_'), ctx);
  v.lee = j => ctx.paraAlmaLeer_(JSON.stringify(j), Date.now()); v.corre = () => ctx.pvPreparada_({ commit: SHA, carpeta: 'prototipos/dos' }); return v;
}
{ const c = caja(), p = { commit: SHA, carpeta: 'prototipos/dos' };
  ok(c.lee({ prueba: p }).ok && c.lee({ prueba: p }).prueba.commit === SHA, 'un commit completo y su carpeta entran');
  [{ commit: 'main', carpeta: p.carpeta }, { commit: SHA, carpeta: '../apps-script' }, { commit: SHA, carpeta: 'prototipos/a/../b' }, { commit: SHA + '&x=1', carpeta: p.carpeta }].forEach(x => ok(!c.lee({ prueba: x }).ok, 'se niega a ' + JSON.stringify(x)));
  ok(!c.lee({ prueba: p, instruccion: 'x' }).ok && !c.lee({ prueba: p, encargo: 'uno-dos' }).ok, 'va sola'); ok(c.lee({ instruccion: 'x' }).ok && c.lee({ instruccion: 'x' }).prueba === null, 'una instrucción sigue igual'); }
{ const c = caja(), r = c.corre(), g = c.guarda[0];
  ok(r.ok && /id=pr:pj1/.test(r.texto) && c.gh.length === 2 && c.gh.every(x => x.startsWith('get /repos/d/r/contents/prototipos/dos/') && x.endsWith('?ref=' + SHA)), 'lee solo esos dos archivos del commit y da el enlace');
  ok(c.sube[0].html === HTML && g.guion.banco === 'banco-1' && g.estado === 'por probar' && g.quien_espera === 'Juan' && !('kit' in g), 'queda por probar, con el banco que se acaba de subir'); }
{ const j = J(); delete j.proyecto.guion.opciones; const c = caja({ j }); ok(!c.corre().ok && !c.sube.length, 'sin opciones no sube nada'); }
{ const c = caja({ falta: 'banco.html' }); ok(!c.corre().ok && !c.sube.length, 'sin banco no sube nada'); }
{ const c = caja({ sube: { ok: false, error: 'Ya hay uno parecido 55512345' } }), r = c.corre(); ok(!r.ok && !c.guarda.length && !/55512345/.test(r.texto), 'lo que niega el robot se dice limpio y no se registra'); }
{ const c = caja({ sube: { ok: false, parecidas: [1, 2], error: 'Ya hay: «Tema secreto» (idprivado)' } }), r = c.corre(); ok(!r.ok && /ya hay 2/.test(r.texto) && !/secreto|idprivado/.test(r.texto + r.error), 'los títulos de otros prototipos no salen al issue'); }
{ const uno = f => { const j = J(); f(j); return j; };
  [['un paso sin «deberia»', { j: uno(j => { delete j.proyecto.guion.pasos[0].deberia; }) }], ['un botón que falta', { html: HTML.replace('B · ', '') }], ['un título largo', { j: uno(j => { j.titulo = 'uno dos tres cuatro cinco'; }) }],
    ['un correo', { j: uno(j => { j.proyecto.nombre = 'a@b.co'; }) }], ['un id que no existe', { j: uno(j => { j.proyecto.id = 'pj9'; }) }],
    ['un proyecto de la app', { filas: [{ id: 'mp1', nombre: 'Dos vistas', origen: 'app' }] }], ['el banco de otro', { j: uno(j => { j.reemplaza = 'b9'; }), filas: [{ id: 'pj2', nombre: 'Otro', origen: 'sesion', guion: { banco: 'b9' } }] }]
  ].forEach(([t, o]) => { const c = caja(o); ok(!c.corre().ok && !c.sube.length && !c.guarda.length, 'no escribe nada con ' + t); });
  const c = caja({ j: uno(j => { j.reemplaza = 'b9'; }), filas: [{ id: 'pj2', nombre: 'Dos vistas', origen: 'sesion', guion: { banco: 'b9' } }] }); ok(c.corre().ok && c.sube[0].reemplaza === 'b9', 'su propio banco sí se actualiza'); }
{ const { revisar } = require('../tools/prueba-enviar.js');
  ok(!revisar(HTML, J(), 'dos').length, 'una carpeta buena pasa: ' + revisar(HTML, J(), 'dos'));
  ok(revisar(HTML.replace('B · ', ''), J(), 'dos').length === 1 && revisar(HTML + '<img src="https://x/y.png">', J(), 'dos').length === 1 && revisar(HTML, Object.assign(J(), { titulo: 'Uno dos tres cuatro cinco' }), 'dos').length === 1, 'avisa del botón que falta, de lo de fuera y del título largo'); }
{ const { revisar } = require('../tools/prueba-enviar.js'), con = t => revisar(HTML + t, J(), 'dos'), falsa = 'gh' + 'p_' + 'a1'.repeat(12);
  [falsa, 'ana@ejemplo.com', '+502 5555 0000'].forEach(t => { const m = con('<p>' + t + '</p>'); ok(m.length === 1 && /pública/.test(m[0]) && !m[0].includes(t), 'no sube ' + t.slice(0, 4) + '… ni lo repite'); });
  ok(!con('<style>@font-face{src:url(data:font/woff2;base64,' + 'aB3'.repeat(30) + ')}</style>').length, 'la letra de la marca no es una llave');
  ok(con('<p>https://ejemplo.com/x?k=' + 'aB3'.repeat(16) + '</p>').join().includes('llave'), 'una clave larga dentro de una dirección también se ve'); }
if (malas) process.exit(1); console.log('Prototipos a Pruebas: OK');
