/* El armazón de las pruebas, en un navegador de verdad (Juan, 5-dic-2026: «está demasiado pequeña la visualización del mock»,
   «en todas las pruebas debemos usar este diseño», «seleccionar una opción necesita un botón adicional» y «un micrófono en
   todos lados»). Abre js/sa-prueba.js con datos inventados (un banco con su .cab y su .dock, una pantalla sola de Kindle, una
   prueba sin archivo y un prototipo sin proyecto) en 390 × 844 y 820 × 1180, y revisa:
     1. el prototipo GRANDE: en el teléfono el marco mide al menos el 60 % del alto; en el iPad, la mitad del ancho o más;
     2. el banco entra al armazón sin redibujarse: su cabecera y su dock se esconden y sus pestañas salen en la tira;
     3. el micrófono se ve en TODA prueba (con banco, sin banco, sin proyecto, en Comentar) y una nota sin proyecto se guarda;
     4. tocar una opción solo la muestra; «Elegir» la manda; «Deshacer» la quita;
     5. pantalla completa cubre la pantalla y «Listo» vuelve; sin errores de consola.
   Necesita playwright (npm i playwright; npx playwright install chromium). La corren los bots al unir (bots-prueba.yml) y a
   mano: node .github/armazon-prueba-navegador.js */
const fs = require('fs'), path = require('path'), os = require('os');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(__dirname, '..', 'pruebas', 'node_modules', 'playwright'))); } catch (e2) { console.log('::error::Falta playwright: npm i playwright && npx playwright install chromium'); process.exit(1); } }
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + ' (arréglalo en armazon() de js/sa-prueba.js; el tamaño está en PROTO)'); fallo = 1; } };

const BANCO = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
html,body{height:100%;margin:0}main.banco{height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto}.escena{display:grid;place-items:center}
.tel{width:200px;height:400px;border-radius:30px;background:#222}.fila{display:none}.fila.on{display:flex}</style></head><body>
<main class="banco" data-una-pantalla><header class="cab"><h1>Banco inventado</h1><button id="ayuda-abrir">Qué es y cómo probar</button><button id="reiniciar">Reiniciar</button></header>
<section class="escena"><div class="tel" id="tel"></div></section>
<nav class="dock"><div class="tabs" role="tablist"><button role="tab" aria-selected="true" data-tab="f1"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg><span>Probar</span></button>
<button role="tab" aria-selected="false" data-tab="f2"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/></svg><span>Color</span></button></div>
<div class="fila on" id="f1"><button class="op" id="rec">Recorrido de ejemplo</button></div>
<div class="fila" id="f2"><button class="op" data-c="#a33" aria-pressed="true">Rojo</button><button class="op" data-c="#33a" aria-pressed="false">Azul</button></div></nav></main>
<dialog id="ayuda"><h2>Qué es y cómo probar</h2><p>Un banco inventado para la revisión.</p></dialog>
<script>
document.querySelectorAll('[role=tab]').forEach(function(t){t.onclick=function(){document.querySelectorAll('[role=tab]').forEach(function(x){x.setAttribute('aria-selected',String(x===t));document.getElementById(x.dataset.tab).classList.toggle('on',x===t)})}});
document.querySelectorAll('[data-c]').forEach(function(b){b.onclick=function(){document.querySelectorAll('[data-c]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});document.getElementById('tel').style.background=b.dataset.c}});
</script></body></html>`;
const PLANO = '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="alma:aparato" content="kindle"></head><body style="margin:0;height:100vh;background:#eee;display:grid;place-items:center"><p>Página de Kindle</p></body></html>';
const GUION = { pasos: [{ haces: 'Toca Color y luego Azul', deberia: 'Debería verse el teléfono azul' }, { haces: 'Toca Recorrido', deberia: 'Debería moverse' }],
  opciones: [{ grupo: 'forma', titulo: 'Dónde va el botón', opciones: [{ k: 'A', t: 'A · Abajo (recomendado)' }, { k: 'B', t: 'B · Arriba' }] }] };

function arnes() {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0">
<script>window.SANav={roca:function(el){el.innerHTML='<div style="width:100%;height:100%;border-radius:50%;background:#ddd"></div>'}};</script>
<script src="file://${path.join(RAIZ, 'js', 'sa-prueba.js')}"></script><script>
var D={banco:${JSON.stringify(BANCO).replace(/<\//g, '<\\/')},plano:${JSON.stringify(PLANO).replace(/<\//g, '<\\/')}},G=${JSON.stringify(GUION)},q=new URLSearchParams(location.search),k=q.get('k'),LOG=window.LOG=[];
var el={};function an(){return{notas:[],eleccion:JSON.parse(JSON.stringify(el))}}
var api={empezar:function(){return Promise.resolve({ok:true,decir:'',prueba:{id:'t1',proyecto_id:'p1',nombre:'Prueba inventada',paso:0,banco:k==='nada'?'':'b1',pasos:G.pasos.map(function(p){return{haces:p.haces,deberia:p.deberia}}),opciones:G.opciones,anotaciones:an()}})},
 paso:function(b){LOG.push(['paso',b]);return Promise.resolve({ok:true,i:b.i,respuesta:b.respuesta,siguiente:b.i+1,fin:b.i+1>=G.pasos.length,decir:''})},
 terminar:function(){return Promise.resolve({ok:true,resumen:'Listo.'})},
 visual:function(){return Promise.resolve({ok:true,nombre:'x',html:k==='plano'?D.plano:D.banco})},
 detalle:function(id){var pv=k!=='bancover';return Promise.resolve({ok:true,prueba:{id:id,proyecto_id:pv?'':'p1',nombre:'Ver',linea:'Para ver',banco:'b1',opciones:pv?[]:G.opciones,anotaciones:an(),pasos:[]}})},
 nota:function(b){LOG.push(['nota',b]);return Promise.resolve({ok:true,nota:{ts:Date.now(),texto:b.texto}})},
 elegir:function(b){LOG.push(['elegir',b]);if(b.opcion)el[b.grupo]={k:b.opcion};else delete el[b.grupo];return Promise.resolve({ok:true,anotaciones:an()})},
 dictar:function(){return Promise.resolve({ok:true,texto:'x'})}};
setTimeout(function(){(q.get('m')==='ver'?SAPrueba.ver:SAPrueba.abrir)({id:k==='plano'||k==='pv'?'pv:abc':'pr:p1',titulo:'Prueba inventada'},api)},30);
</script></body></html>`;
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'armazon-')), H = path.join(dir, 'arnes.html');
  fs.writeFileSync(H, arnes());
  const b = await chromium.launch();
  /* el escenario (donde vive el prototipo) y el marco del aparato, que lo llena a lo ancho o a lo alto */
  const medir = p => p.evaluate(() => { const e = document.querySelector('.sap .sap-esc').getBoundingClientRect(), r = document.querySelector('.sap .sap-marco').getBoundingClientRect();
    return { ew: e.width, eh: e.height, w: r.width, h: r.height, W: innerWidth, Hh: innerHeight, llena: Math.max(r.width / e.width, r.height / e.height) }; });
  const mic = p => p.evaluate(() => { const b = document.querySelector('.sap-top .sap-mic'); if (!b) return false; const r = b.getBoundingClientRect(), s = getComputedStyle(b); return r.width >= 40 && r.height >= 36 && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.5 && r.top >= 0 && r.bottom <= innerHeight; });
  for (const [W, Hh] of [[390, 844], [820, 1180]]) {
    const ipad = W >= 700, nom = W + '×' + Hh;
    const abre = async (k, m) => {
      const p = await b.newPage({ viewport: { width: W, height: Hh }, hasTouch: true }); p.errs = [];
      p.on('pageerror', e => p.errs.push(e.message)); p.on('console', x => { if (x.type() === 'error') p.errs.push(x.text()); });
      await p.goto('file://' + H + '?k=' + k + '&m=' + (m || 'abrir')); await p.waitForTimeout(1200); return p;
    };
    const grande = (r, que) => {
      if (ipad) ok(r.ew / r.W >= 0.5, nom + ' · 1 · ' + que + ': el prototipo ocupa la mitad del ancho o más (' + Math.round(r.ew / r.W * 100) + ' %)');
      else ok(r.eh / r.Hh >= 0.6 && r.ew / r.W >= 0.9, nom + ' · 1 · ' + que + ': el prototipo usa todo el ancho y al menos el 60 % del alto (' + Math.round(r.eh / r.Hh * 100) + ' %)');
      ok(r.llena >= 0.97, nom + ' · 1 · ' + que + ': el aparato llena su espacio a lo ancho o a lo alto (' + Math.round(r.llena * 100) + ' %)');
    };
    /* Con banco */
    let p = await abre('banco');
    grande(await medir(p), 'con banco');
    const fr = p.frames()[1];
    const esc = fr && await fr.evaluate(() => ['.cab', '.dock'].map(s => getComputedStyle(document.querySelector(s)).display));
    ok(esc && esc.every(x => x === 'none'), nom + ' · 2 · la cabecera y el dock del banco se esconden (los pone el armazón)');
    const tira = await p.$$eval('.sap-tira button', bs => bs.map(x => x.dataset.k + ':' + x.textContent.trim()));
    ok(tira[0] === 'probar:Probar' && tira.some(t => /^d:forma/.test(t)) && tira.some(t => /^b:1:Color/.test(t)), nom + ' · 2 · la tira: Probar, la pregunta del guion y las pestañas del banco (' + tira.join(', ') + ')');
    ok(await mic(p), nom + ' · 3 · el micrófono se ve (con banco)');
    await p.click('.sap-tira button[data-k="b:1"]'); await p.waitForTimeout(400);
    await p.click('.sap-panel .sap-op:has-text("Azul")'); await p.waitForTimeout(400);
    ok(await fr.evaluate(() => document.getElementById('tel').style.background) === 'rgb(51, 51, 170)', nom + ' · 2 · una píldora de abajo toca el botón del banco');
    await p.click('.sap-tira button[data-k="d:forma"]'); await p.waitForTimeout(200);
    await p.click('.sap-panel .sap-op:has-text("B · Arriba")'); await p.waitForTimeout(200);
    ok(!(await p.evaluate(() => LOG.some(x => x[0] === 'elegir'))) && await p.isVisible('.sap-elige.si'), nom + ' · 4 · tocar una opción solo la muestra y aparece «Elegir»');
    await p.click('.sap-elige.si'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => JSON.stringify(LOG.filter(x => x[0] === 'elegir').map(x => x[1].opcion))) === '["B"]' && await p.isVisible('.sap-elige.no'), nom + ' · 4 · «Elegir B» la manda y aparece «Deshacer»');
    await p.click('.sap-elige.no'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => JSON.stringify(LOG.filter(x => x[0] === 'elegir').map(x => x[1].opcion))) === '["B",""]', nom + ' · 4 · «Deshacer» la quita');
    await p.click('.sap-com'); await p.waitForTimeout(200);
    ok(await mic(p) && await p.isVisible('.sap-chat .sap-mic'), nom + ' · 3 · en Comentar se ven los dos micrófonos');
    await p.click('.sap-grande'); await p.waitForTimeout(300);
    const fe = await p.evaluate(() => { const r = document.querySelector('.sap-esc').getBoundingClientRect(); return r.width * r.height / (innerWidth * innerHeight); });
    ok(fe > 0.95 && await p.isVisible('.sap-fbar button:has-text("Listo")'), nom + ' · 5 · pantalla completa cubre la pantalla y trae «Listo»');
    ok(await p.isVisible('.sap-fbar .sap-mic'), nom + ' · 3 · en pantalla completa también se ve el micrófono');
    await p.click('.sap-fbar button:has-text("Listo")'); await p.waitForTimeout(300);
    ok(!(await p.evaluate(() => document.querySelector('.sap').classList.contains('full'))), nom + ' · 5 · «Listo» vuelve');
    ok(!p.errs.length, nom + ' · 5 · sin errores de consola (' + p.errs.slice(0, 2).join(' · ') + ')'); await p.close();
    /* Una pantalla sola (Kindle), un prototipo sin proyecto, una prueba sin archivo */
    p = await abre('plano', 'ver');
    const r = await medir(p); grande(r, 'pantalla sola');
    ok(await p.evaluate(() => document.querySelector('.sap-marco').classList.contains('dev')) && Math.abs(r.w / r.h - 648 / 848) < 0.05, nom + ' · 1 · la pantalla sola va en el marco de su aparato (Kindle)');
    ok(await mic(p), nom + ' · 3 · el micrófono se ve (prototipo sin proyecto)');
    await p.click('.sap-com'); await p.waitForTimeout(200); await p.fill('.sap-chat textarea', 'más grande'); await p.click('.sap-chat .env'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => LOG.some(x => x[0] === 'nota' && x[1].prueba_id === 'pv:abc' && !x[1].proyecto_id)), nom + ' · 3 · la nota de un prototipo sin proyecto se manda con su id');
    ok(!p.errs.length, nom + ' · 5 · sin errores (pantalla sola)'); await p.close();
    p = await abre('nada');
    grande(await medir(p), 'sin archivo');
    ok(await mic(p) && await p.isVisible('.sap-sola'), nom + ' · 3 · sin archivo: el teléfono con la roca y el micrófono');
    await p.close();
  }
  await b.close(); fs.rmSync(dir, { recursive: true, force: true });
  if (fallo) process.exit(1);
  console.log('Armazón de las pruebas en el navegador: OK.');
})();
