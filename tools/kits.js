#!/usr/bin/env node
/* Los kits (kits/README.md): valida las recetas, arma el catálogo y abre trabajos en specs/.
     node tools/kits.js --revisar              recetas válidas, catálogo al día, trabajos sanos y sin datos personales
     node tools/kits.js --catalogo             vuelve a escribir kits/catalogo.json y apps-script/kitsdatos.js (nunca a mano)
     node tools/kits.js --abiertos             los trabajos sin veredicto, con su kit y su fase
     node tools/kits.js --nuevo <id> "<nombre>" "<para qué>"   receta nueva con fases de partida (recibir … cierre)
     node tools/kits.js --trabajo <kit> <nombre> [AAAA-MM-DD]  abre specs/<fecha>-<nombre>/ con su estado.json
   Un kit es «probado» si tiene al menos un trabajo cerrado con un veredicto bueno; si no, «nuevo» (se calcula, no se marca).
   «para» dice quién lo usa: «sesion» (Claude Code, por omisión) y/o «alma». Los de Alma viajan dentro del Apps Script
   (apps-script/kitsdatos.js, con el qué hace y el hecha cuando de cada fase): Alma no lee el repo (kits/README.md). */
'use strict';
const fs = require('fs'), path = require('path');

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const TEL = /(?:\+\d[\d\s-]{7,}\d|\b\d{4}[\s-]\d{4}\b)/;   // un teléfono (+502 …, 5555-5555)
const CORREO = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PARA = ['sesion', 'alma'];
const ALMA_JS = path.join('apps-script', 'kitsdatos.js');

function leerJSON(f) { return JSON.parse(fs.readFileSync(f, 'utf8')); }
function carpetas(d) { return fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).filter(x => x.isDirectory()).map(x => x.name).sort() : []; }

/* Lo que hay en disco: las recetas (kits/<id>/kit.json), las fases que se reusan (kits/fases/*.md) y los trabajos (specs/). */
function cargar(raiz) {
  const dk = path.join(raiz, 'kits'), ds = path.join(raiz, 'specs');
  const fases = fs.existsSync(path.join(dk, 'fases')) ? fs.readdirSync(path.join(dk, 'fases')).filter(f => f.endsWith('.md')).map(f => f.slice(0, -3)).sort() : [];
  const kits = carpetas(dk).filter(d => d !== 'fases').map(d => {
    const f = path.join(dk, d, 'kit.json');
    if (!fs.existsSync(f)) return { _dir: d, _error: 'kits/' + d + ' no tiene kit.json' };
    try {
      const k = leerJSON(f); k._dir = d;
      const fp = path.join(dk, d, 'fases');   // fases propias del kit, si de verdad hacían falta
      k._propias = fs.existsSync(fp) ? fs.readdirSync(fp).filter(x => x.endsWith('.md')).map(x => x.slice(0, -3)) : [];
      return k;
    } catch (e) { return { _dir: d, _error: 'kits/' + d + '/kit.json no es JSON: ' + e.message }; }
  });
  const trabajos = carpetas(ds).map(d => {
    const f = path.join(ds, d, 'estado.json'), archivos = fs.readdirSync(path.join(ds, d), { withFileTypes: true }).filter(x => x.isFile()).map(x => x.name);   // las carpetas (capturas/) no son archivos del trabajo
    if (!fs.existsSync(f)) return { _dir: d, _archivos: archivos, _error: 'specs/' + d + ' no tiene estado.json' };
    try { return Object.assign(leerJSON(f), { _dir: d, _archivos: archivos }); }
    catch (e) { return { _dir: d, _archivos: archivos, _error: 'specs/' + d + '/estado.json no es JSON: ' + e.message }; }
  });
  return { raiz, fases, kits, trabajos };
}

function paraDe(k) { return Array.isArray(k.para) && k.para.length ? k.para : ['sesion']; }

/* El archivo de una fase: la propia del kit primero, si no la que se reusa. */
function archivoFase(c, k, id) {
  const propia = path.join(c.raiz, 'kits', k._dir, 'fases', id + '.md');
  return fs.existsSync(propia) ? propia : path.join(c.raiz, 'kits', 'fases', id + '.md');
}
/* «Qué hace» y «Hecha cuando» de una fase, como texto plano (lo que Alma lee de cada fase). */
function textoFase(c, k, id) {
  const f = archivoFase(c, k, id), md = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  const linea = et => { const m = md.match(new RegExp('\\*\\*' + et + ':\\*\\*\\s*(.+)')); return m ? m[1].replace(/`/g, '').trim() : ''; };
  return { que_hace: linea('Qué hace'), hecha_cuando: linea('Hecha cuando') };
}

function esBueno(k, t) { return !!(t.veredicto && k && k.veredictos && (k.veredictos.bueno || []).includes(t.veredicto)); }

/* La lista corta que lee /kit para elegir. Mismo orden siempre (por id) para que el check compare texto. */
function catalogo(c) {
  return {
    _: 'Lo arma node tools/kits.js --catalogo desde kits/<id>/kit.json y specs/; no se edita a mano (kits/README.md).',
    kits: c.kits.filter(k => !k._error).map(k => {
      const ts = c.trabajos.filter(t => t.kit === k.id);
      return { id: k.id, nombre: k.nombre, para_que: k.para_que, cuando: k.cuando, no_cuando: k.no_cuando || [], para: paraDe(k),
        fases: k.fases.map(f => f.id), estado: ts.some(t => esBueno(k, t)) ? 'probado' : 'nuevo',
        usos: ts.length, abiertos: ts.filter(t => !t.veredicto).length };
    })
  };
}

/* Lo que Alma lleva dentro del Apps Script: solo los kits «para» alma, con el texto de cada fase. Sus trabajos viven en el
   registro de proyectos (privado), no en specs/ (kitsalma.js). */
function alma(c) {
  const cat = catalogo(c).kits;
  return {
    kits: c.kits.filter(k => !k._error && paraDe(k).includes('alma')).map(k => {
      const e = cat.find(x => x.id === k.id) || {};
      return { id: k.id, nombre: k.nombre, para_que: k.para_que, cuando: k.cuando, no_cuando: k.no_cuando || [], estado: e.estado || 'nuevo',
        veredictos: { bueno: k.veredictos.bueno, otros: k.veredictos.otros || [] }, sigue_con: k.sigue_con || '',
        fases: k.fases.map(f => Object.assign({ id: f.id }, f.opcional ? { opcional: true } : {}, f.repite_hasta ? { repite_hasta: f.repite_hasta } : {}, textoFase(c, k, f.id))) };
    })
  };
}
function almaJS(c) {
  return '/* Los kits que usa Alma (kits/README.md). Lo arma node tools/kits.js --catalogo desde kits/; no se edita a mano.\n' +
    '   La herramienta «kit» (kitsalma.js) los lee de aquí: el Apps Script no lee el repo. */\n' +
    'var KITS_DATOS_ = ' + JSON.stringify(alma(c), null, 1) + ';\n';
}

/* Todo lo que está mal, como frases que dicen qué hacer. Vacío = OK. */
function revisar(c) {
  const mal = [], ids = new Set();
  for (const k of c.kits) {
    if (k._error) { mal.push(k._error); continue; }
    const dn = 'kits/' + k._dir + '/kit.json';
    if (k.id !== k._dir) mal.push(dn + ': su id («' + k.id + '») debe ser el nombre de su carpeta');
    if (!ID.test(k.id || '')) mal.push(dn + ': el id va en minúsculas con guiones (p. ej. «propiedad-nueva»)');
    if (ids.has(k.id)) mal.push(dn + ': id repetido'); ids.add(k.id);
    for (const campo of ['nombre', 'para_que']) if (!k[campo] || typeof k[campo] !== 'string') mal.push(dn + ': falta «' + campo + '»');
    if (!Array.isArray(k.cuando) || !k.cuando.length) mal.push(dn + ': «cuando» necesita al menos un ejemplo de pedido (así /kit lo elige)');
    if (!Array.isArray(k.fases) || !k.fases.length) { mal.push(dn + ': sin fases'); continue; }
    const vistas = new Set();
    k.fases.forEach(f => {
      if (!f || !f.id) { mal.push(dn + ': una fase sin id'); return; }
      if (vistas.has(f.id)) mal.push(dn + ': la fase «' + f.id + '» está dos veces'); vistas.add(f.id);
      if (!c.fases.includes(f.id) && !k._propias.includes(f.id))
        mal.push(dn + ': la fase «' + f.id + '» no existe: úsala de kits/fases/ o escríbela en kits/' + k._dir + '/fases/' + f.id + '.md');
    });
    if (k.fases[k.fases.length - 1].id !== 'cierre') mal.push(dn + ': la última fase es «cierre» (veredicto y retro del kit)');
    if (!k.veredictos || !Array.isArray(k.veredictos.bueno) || !k.veredictos.bueno.length) mal.push(dn + ': falta «veredictos.bueno» (con cuál se da por probado)');
    if (k.para != null && (!Array.isArray(k.para) || !k.para.length || k.para.some(p => !PARA.includes(p)))) mal.push(dn + ': «para» es una lista con ' + PARA.join(' y/o '));
    k.fases.forEach(f => {
      if (!f || !f.id || !fs.existsSync(archivoFase(c, k, f.id))) return;
      const t = textoFase(c, k, f.id);
      if (!t.que_hace || !t.hecha_cuando) mal.push(path.relative(c.raiz, archivoFase(c, k, f.id)) + ': le falta la línea **Qué hace:** o **Hecha cuando:** (es lo que lee Alma)');
    });
    if (k.sigue_con && !c.kits.some(x => x.id === k.sigue_con)) mal.push(dn + ': «sigue_con» nombra un kit que no existe: ' + k.sigue_con);
  }
  for (const t of c.trabajos) {
    if (t._error) { mal.push(t._error); continue; }
    const dn = 'specs/' + t._dir;
    if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(t._dir)) mal.push(dn + ': la carpeta va como AAAA-MM-DD-nombre (node tools/kits.js --trabajo)');
    const k = c.kits.find(x => x.id === t.kit);
    if (!k) { mal.push(dn + '/estado.json: el kit «' + t.kit + '» no existe'); continue; }
    const fs_ = (k.fases || []).map(f => f.id);
    if (t.fase && !fs_.includes(t.fase)) mal.push(dn + '/estado.json: «fase» debe ser una de ' + fs_.join(', '));
    for (const h of Object.keys(t.hechas || {})) if (!fs_.includes(h)) mal.push(dn + '/estado.json: «' + h + '» no es fase del kit ' + k.id);
    const todos = (k.veredictos.bueno || []).concat(k.veredictos.otros || []);
    if (t.veredicto && !todos.includes(t.veredicto)) mal.push(dn + '/estado.json: el veredicto debe ser uno de ' + todos.join(', '));
    // Repo público: nada de teléfonos ni correos en los trabajos (se nombra a la persona como la conoce Alma).
    for (const a of t._archivos) {
      const txt = fs.readFileSync(path.join(c.raiz, 'specs', t._dir, a), 'utf8');
      txt.split('\n').forEach((l, i) => {
        if (TEL.test(l) || CORREO.test(l)) mal.push(dn + '/' + a + ':' + (i + 1) + ': parece un teléfono o un correo; el repo es público (nombra a la persona como la conoce Alma)');
      });
    }
  }
  const f = path.join(c.raiz, 'kits', 'catalogo.json');
  const quiero = JSON.stringify(catalogo(c), null, 2) + '\n';
  if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== quiero) mal.push('kits/catalogo.json no está al día: corre node tools/kits.js --catalogo');
  const fa = path.join(c.raiz, ALMA_JS);
  if (fs.existsSync(path.join(c.raiz, 'apps-script')) && (!fs.existsSync(fa) || fs.readFileSync(fa, 'utf8') !== almaJS(c))) mal.push(ALMA_JS + ' no está al día: corre node tools/kits.js --catalogo');
  return mal;
}

function escribirCatalogo(c) {
  fs.writeFileSync(path.join(c.raiz, 'kits', 'catalogo.json'), JSON.stringify(catalogo(c), null, 2) + '\n');
  if (fs.existsSync(path.join(c.raiz, 'apps-script'))) fs.writeFileSync(path.join(c.raiz, ALMA_JS), almaJS(c));
}

function nuevoKit(raiz, id, nombre, paraQue) {
  if (!ID.test(id || '')) throw new Error('el id va en minúsculas con guiones');
  const d = path.join(raiz, 'kits', id);
  if (fs.existsSync(d)) throw new Error('ya existe kits/' + id);
  fs.mkdirSync(d, { recursive: true });
  const k = { id, nombre: nombre || id, para_que: paraQue || '', cuando: [], no_cuando: [],
    fases: [{ id: 'recibir' }, { id: 'especificar' }, { id: 'aclarar' }, { id: 'tareas' }, { id: 'construir' }, { id: 'cierre' }],
    veredictos: { bueno: ['hecho'], otros: ['abandonado'] }, origen: 'pedido de Juan, ' + hoy() };
  fs.writeFileSync(path.join(d, 'kit.json'), JSON.stringify(k, null, 2) + '\n');
  return 'kits/' + id + '/kit.json';
}

function hoy() { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }); }

function abrirTrabajo(raiz, kit, nombre, fecha) {
  const c = cargar(raiz), k = c.kits.find(x => x.id === kit);
  if (!k || k._error) throw new Error('no existe el kit «' + kit + '» (node tools/kits.js --abiertos lista los kits)');
  if (!ID.test(nombre || '')) throw new Error('el nombre va en minúsculas con guiones');
  const dir = (fecha || hoy()) + '-' + nombre, d = path.join(raiz, 'specs', dir);
  if (fs.existsSync(d)) throw new Error('ya existe specs/' + dir);
  fs.mkdirSync(d, { recursive: true });
  const e = { kit, nombre, abierto: fecha || hoy(), fase: k.fases[0].id, hechas: {}, veredicto: null, prs: [], registro: null };
  fs.writeFileSync(path.join(d, 'estado.json'), JSON.stringify(e, null, 2) + '\n');
  return 'specs/' + dir;
}

module.exports = { cargar, catalogo, alma, almaJS, revisar, nuevoKit, abrirTrabajo };

if (require.main === module) {
  const raiz = path.resolve(__dirname, '..'), [op, ...a] = process.argv.slice(2);
  try {
    if (op === '--revisar') {
      const mal = revisar(cargar(raiz));
      if (mal.length) { console.error('Kits: ' + mal.length + ' cosa(s) que arreglar:\n- ' + mal.join('\n- ')); process.exit(1); }
      console.log('Kits OK');
    } else if (op === '--catalogo') { escribirCatalogo(cargar(raiz)); console.log('kits/catalogo.json y ' + ALMA_JS + ' al día'); }
    else if (op === '--abiertos') {
      const c = cargar(raiz), ab = c.trabajos.filter(t => !t._error && !t.veredicto);
      console.log(ab.length ? ab.map(t => 'specs/' + t._dir + ' · ' + t.kit + ' · fase ' + t.fase).join('\n') : 'Ningún trabajo abierto.');
      console.log('Kits: ' + catalogo(c).kits.map(k => k.id + ' (' + k.estado + ', ' + k.usos + ' usos)').join(' · '));
    } else if (op === '--nuevo') { console.log(nuevoKit(raiz, a[0], a[1], a[2])); escribirCatalogo(cargar(raiz)); }
    else if (op === '--trabajo') { console.log(abrirTrabajo(raiz, a[0], a[1], a[2])); escribirCatalogo(cargar(raiz)); }
    else { console.error('Uso: --revisar | --catalogo | --abiertos | --nuevo <id> "<nombre>" "<para qué>" | --trabajo <kit> <nombre> [AAAA-MM-DD]'); process.exit(2); }
  } catch (e) { console.error(e.message); process.exit(1); }
}
