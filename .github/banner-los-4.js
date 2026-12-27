/* El banner de Los 4 (js/alma-banner.js, apps-script/bannerpersona.js; Decisión 201 (docs/decisiones/201-fotos-y-banner-de-alma.md)):
   1. Los temas se cuentan sin guardar ni mandar un solo texto de la persona.
   2. Siempre los mismos cuatro ejemplos, uno de cada tipo, con su foto; cambian con la persona; nada fuera de lugar (ni surf
      sin mar ni tren desde Guatemala) y ningún texto con huecos.
   3. La colección existe, pesa poco y no hay ninguna sin usar.
   4. La página lo monta, «Pruébalo» lleva el ejemplo escrito y sigue el vínculo para navegar.
   node .github/banner-los-4.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(R, f), 'utf8');

/* 1 · el Hub */
const CACHE = {}; let NOTAS = [], cae = false;
const c = vm.createContext({ console: { error() {} }, JSON, String, Object, KP_CIUDADES_: { 'Europe/Madrid': { n: 'Valencia' } },
  CacheService: { getScriptCache: () => ({ get: k => CACHE[k] || null, put: (k, v) => { CACHE[k] = v; } }) },
  jornadaZona_: a => a.z, vivoClave_: e => 'k' + e.length, notasMias_: () => { if (cae) throw new Error('x'); return NOTAS; }, cuatroInformesLeer_: () => [{ objetivo: 'Entradas para un concierto' }] });
vm.runInContext(leer('apps-script/bannerpersona.js'), c);
NOTAS = [{ tema: 'Música', texto: 'Secreto de ejemplo: la canción del piano', estado: 'lista' }, { tema: 'Mar', texto: 'surf', estado: 'quitada' }];
const p1 = c.bannerPersona_({ email: 'a@ejemplo.test', principal: true, z: 'Europe/Madrid' }, ['Recetario de cenas']);
ok(p1.ciudad === 'Valencia' && p1.temas.musica === 2 && p1.temas.cocina === 1 && !p1.temas.mar, 'cuenta notas, Los 4 y proyectos; una nota quitada no cuenta');
ok(!/Secreto|canci|piano|concierto|Recetario/i.test(JSON.stringify(p1) + JSON.stringify(CACHE)), 'ningún texto de la persona sale del Hub ni queda en la caché: solo números por tema');
cae = true; const p2 = c.bannerPersona_({ email: 'otra@ejemplo.test', z: 'America/Bogota' }, []);
ok(p2 && p2.ciudad === '' && Object.keys(CACHE).length === 1, 'si las notas fallan, va sin temas y no se guarda a medias');
ok(c.bannerPersona_({}, []) === null, 'sin persona, nada');

/* 2 · la elección */
const w = vm.createContext({}); w.window = w; vm.runInContext(leer('js/alma-banner.js'), w); const B = w.AlmaBanner;
const gente = { nadie: {}, deporte: { zona: 'Europe/Madrid', ciudad: 'Valencia', temas: { deporte: 9, mar: 3 } }, cafe: { zona: 'America/Guatemala', ciudad: 'Guatemala', temas: { cafe: 8, negocio: 2 } },
  musica: { zona: 'America/Guatemala', ciudad: 'Guatemala', temas: { musica: 9 } }, familia: { zona: 'Europe/Madrid', ciudad: 'Madrid', temas: { familia: 9, arte: 2 } }, lejos: { zona: 'Asia/Tokyo', temas: { mar: 9 } } };
let mal = [];
Object.keys(gente).forEach(g => { for (let s = 0; s < 6; s++) { const l = B.elegir(gente[g], s), f = l.map(x => x.f);
  if (l.map(x => x.tipo).sort().join() !== 'compra,proyecto,reserva,viaje') mal.push(g + ' tipos');
  if (l.some(x => /[{}|]|undefined|en ,|desde ,|de {2}/.test(x.e + x.t + x.p) || x.e.length > 280)) mal.push(g + ' texto');
  if (f.includes('surf') && gente[g].ciudad !== 'Valencia') mal.push(g + ' surf sin mar'); if (f.includes('tren') && !/^Europe/.test(gente[g].zona || '')) mal.push(g + ' tren'); if (f.includes('patio') && !/Guatemala/.test(gente[g].zona || '')) mal.push(g + ' patio'); } });
ok(!mal.length, 'uno de cada tipo, en su lugar y sin huecos' + (mal.length ? ': ' + [...new Set(mal)].join(', ') : ''));
const de = g => B.elegir(gente[g], 0).map(x => x.f);
ok(de('musica').join().includes('audifonos') && de('musica').includes('escena') && de('musica').includes('estudio') && de('deporte').includes('zapatos') && de('deporte').includes('surf') && de('cafe').includes('cafe') && de('cafe').includes('local') && de('familia').includes('bici') && de('familia').includes('museo'), 'cada persona ve lo suyo');
ok(B.elegir(gente.familia, 0).some(x => /Madrid/.test(x.e)) && B.elegir(gente.musica, 0).some(x => /Guatemala/.test(x.e)), 'con su ciudad');

const sc = {}; sc.window = sc; vm.runInContext(leer('js/sa-copia.js'), vm.createContext(sc));
const co = sc.SACopia.progreso({ ok: true, pedidos: [], banner: { zona: 'Europe/Madrid', ciudad: 'Valencia', temas: { musica: 3, 'Secreto de ejemplo': 2 }, notas: 'Secreto de ejemplo' } });
ok(co.banner.temas.musica === 3 && !/Secreto/.test(JSON.stringify(co)) && !/localStorage/.test(leer('js/alma-banner.js')), 'en el teléfono, solo la zona, la ciudad y un número por tema de la lista fija; el banner no guarda por su cuenta');

/* 3 · la colección */
const DIR = path.join(R, 'assets/alma/fotos'), hay = fs.readdirSync(DIR).filter(f => /\.jpg$/.test(f)).map(f => f.slice(0, -4)).sort(), usa = B.FICHAS.map(x => x.f).sort();
ok(hay.join() === usa.join(), 'una foto por ejemplo y ninguna suelta en assets/alma/fotos');
const pesa = hay.filter(f => fs.statSync(path.join(DIR, f + '.jpg')).size > 200 * 1024); ok(!pesa.length, 'cada foto pesa menos de 200 KB' + (pesa.length ? ': ' + pesa : ''));

/* 4 · la página */
const js = leer('js/alma-banner.js'), pag = leer('alma/progreso.html');
ok(/AlmaBanner\.montar\(\$\("banner"\), \{ alProbar: navegar, antes: laCopia/.test(pag) && /texto: texto/.test(pag) && /banner\.persona\(j\.banner\)/.test(pag) && /js\/alma-banner\.js\?v=/.test(pag), 'el Progreso monta el banner y «Pruébalo» lleva el ejemplo escrito');
ok(/pasos >= L\.length\) \{ para\(\)/.test(js) && /if \(quieto \|\| tocado\) return;/.test(js) && !/backdrop-filter|filter:\s*blur/.test(js), 'da una vuelta y se queda quieto; tocarlo o «reducir movimiento» lo paran; sin vidrio');
if (fallo) { console.log('El banner de Los 4: corrige lo de arriba (Decisión 201).'); process.exit(1); }
console.log('OK · El banner de Los 4');
