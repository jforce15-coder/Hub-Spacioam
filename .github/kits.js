#!/usr/bin/env node
/* Los kits (kits/README.md, tools/kits.js): el repo de verdad pasa la revisión y, con dobles en una carpeta temporal, la
   revisión encuentra lo que debe (fase que no existe, sin cierre, catálogo viejo, teléfono en un trabajo) y calcula solo
   «nuevo» → «probado». Lo corre estandares.yml. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const K = require('../tools/kits.js');

let fallos = 0;
function revisa(ok, que) { if (ok) console.log('✓ ' + que); else { fallos++; console.log('✗ ' + que); } }

// 1. El repo de verdad
const real = K.revisar(K.cargar(path.resolve(__dirname, '..')));
revisa(real.length === 0, 'kits/ y specs/ del repo pasan la revisión' + (real.length ? ':\n  - ' + real.join('\n  - ') : ''));
const cat = K.catalogo(K.cargar(path.resolve(__dirname, '..')));
revisa(['construir', 'arreglar', 'evaluar-idea'].every(id => cat.kits.some(k => k.id === id)), 'los tres kits de spec-kit están en el catálogo');

// 2. Dobles
const t = fs.mkdtempSync(path.join(os.tmpdir(), 'kits-'));
const w = (f, s) => { fs.mkdirSync(path.dirname(path.join(t, f)), { recursive: true }); fs.writeFileSync(path.join(t, f), typeof s === 'string' ? s : JSON.stringify(s, null, 2)); };
const fase = f => '# Fase: ' + f + '\n\n**Qué hace:** hace ' + f + '.\n\n**Hecha cuando:** ' + f + ' quedó.\n';
['recibir', 'construir', 'cierre'].forEach(f => w('kits/fases/' + f + '.md', fase(f)));
const base = { id: 'propiedad-nueva', nombre: 'Propiedad nueva', para_que: 'Poner en marcha un apartamento', cuando: ['tenemos un apartamento nuevo'],
  fases: [{ id: 'recibir' }, { id: 'visita' }, { id: 'construir' }, { id: 'cierre' }], veredictos: { bueno: ['hecho'], otros: ['abandonado'] } };
w('kits/propiedad-nueva/kit.json', base);
let c = K.cargar(t), mal = K.revisar(c);
revisa(mal.some(m => /fase «visita» no existe/.test(m)), 'una fase que no existe se pide escribir en kits/<kit>/fases/');
w('kits/propiedad-nueva/fases/visita.md', '# Fase: visita');
revisa(K.revisar(K.cargar(t)).some(m => /visita\.md: le falta la línea \*\*Qué hace:\*\*/.test(m)), 'una fase sin «Qué hace» o «Hecha cuando» no pasa (es lo que lee Alma)');
w('kits/propiedad-nueva/fases/visita.md', fase('visita'));
fs.writeFileSync(path.join(t, 'kits/catalogo.json'), JSON.stringify(K.catalogo(K.cargar(t)), null, 2) + '\n');
revisa(K.revisar(K.cargar(t)).length === 0, 'con su fase propia y el catálogo al día, el kit nuevo pasa');
revisa(K.catalogo(K.cargar(t)).kits[0].estado === 'nuevo', 'sin trabajos cerrados, el kit es «nuevo»');

// Alma: solo los kits «para» alma viajan al Apps Script, con el texto de cada fase (la propia del kit primero).
revisa(K.alma(K.cargar(t)).kits.length === 0, 'sin «para», el kit es solo de las sesiones: Alma no lo ve');
w('kits/propiedad-nueva/kit.json', Object.assign({}, base, { para: ['alma'] }));
fs.mkdirSync(path.join(t, 'apps-script'));
fs.writeFileSync(path.join(t, 'kits/catalogo.json'), JSON.stringify(K.catalogo(K.cargar(t)), null, 2) + '\n');
revisa(K.revisar(K.cargar(t)).some(m => /kitsdatos\.js no está al día/.test(m)), 'un kit para Alma pide rehacer apps-script/kitsdatos.js');
fs.writeFileSync(path.join(t, 'apps-script/kitsdatos.js'), K.almaJS(K.cargar(t)));
const ka = K.alma(K.cargar(t)).kits[0];
revisa(K.revisar(K.cargar(t)).length === 0 && ka.fases[1].id === 'visita' && ka.fases[1].que_hace === 'hace visita.', 'con kitsdatos.js al día pasa, y Alma lee el «Qué hace» de la fase propia');
w('kits/propiedad-nueva/kit.json', Object.assign({}, base, { para: ['huesped'] }));
revisa(K.revisar(K.cargar(t)).some(m => /«para» es una lista con sesion y\/o alma/.test(m)), '«para» solo acepta sesion y alma');
fs.rmSync(path.join(t, 'apps-script'), { recursive: true });
w('kits/propiedad-nueva/kit.json', base);
fs.writeFileSync(path.join(t, 'kits/catalogo.json'), JSON.stringify(K.catalogo(K.cargar(t)), null, 2) + '\n');

w('kits/propiedad-nueva/kit.json', Object.assign({}, base, { fases: base.fases.slice(0, 3) }));
revisa(K.revisar(K.cargar(t)).some(m => /última fase es «cierre»/.test(m)), 'sin cierre, la revisión lo pide');
w('kits/propiedad-nueva/kit.json', base);

const dir = K.abrirTrabajo(t, 'propiedad-nueva', 'torre-norte', '2026-12-03');
revisa(dir === 'specs/2026-12-03-torre-norte' && fs.existsSync(path.join(t, dir, 'estado.json')), 'abrir un trabajo crea specs/<fecha>-<nombre>/estado.json');
revisa(K.revisar(K.cargar(t)).some(m => /catalogo.json no está al día/.test(m)), 'un trabajo nuevo pide rehacer el catálogo');
w(dir + '/recibir.md', 'La recepción: +502 5555 1234');
revisa(K.revisar(K.cargar(t)).some(m => /teléfono o un correo/.test(m)), 'un teléfono en un trabajo no pasa (repo público)');
w(dir + '/recibir.md', 'La recepción del edificio');
const e = JSON.parse(fs.readFileSync(path.join(t, dir, 'estado.json'), 'utf8'));
e.veredicto = 'listo'; w(dir + '/estado.json', e);
revisa(K.revisar(K.cargar(t)).some(m => /veredicto debe ser uno de hecho, abandonado/.test(m)), 'un veredicto que el kit no tiene no pasa');
e.veredicto = 'hecho'; e.hechas = { recibir: '2026-12-03' }; e.fase = 'cierre'; w(dir + '/estado.json', e);
c = K.cargar(t);
revisa(K.catalogo(c).kits[0].estado === 'probado' && K.catalogo(c).kits[0].usos === 1, 'con su primer veredicto bueno, el kit pasa solo a «probado»');

revisa(/ya existe/.test((() => { try { K.nuevoKit(t, 'propiedad-nueva'); } catch (x) { return x.message; } })()), 'no se pisa un kit que ya existe');
revisa(/minúsculas/.test((() => { try { K.nuevoKit(t, 'Propiedad Nueva'); } catch (x) { return x.message; } })()), 'el id va en minúsculas con guiones');

fs.rmSync(t, { recursive: true, force: true });
if (fallos) { console.error(fallos + ' prueba(s) fallaron'); process.exit(1); }
console.log('Kits: todas las pruebas pasan');
