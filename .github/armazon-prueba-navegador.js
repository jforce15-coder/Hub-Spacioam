/* El armazón de las pruebas, en un navegador de verdad (Juan, 5-dic-2026: «está demasiado pequeña la visualización del mock»,
   «en todas las pruebas debemos usar este diseño», «seleccionar una opción necesita un botón adicional» y «un micrófono en
   todos lados»). Abre js/sa-prueba.js con datos inventados (un banco con su .cab y su .dock, una pantalla sola de Kindle, una
   prueba sin archivo y un prototipo sin proyecto) en 390 × 844 y 820 × 1180, y revisa:
     1. el prototipo GRANDE: en el teléfono el marco mide al menos el 60 % del alto; en el iPad, la mitad del ancho o más
        (una prueba sin archivo es «en la app», #1414: sin prototipo, con los pasos e «Ir a probarlo»);
     2. el banco entra al armazón sin redibujarse: su cabecera y su dock se esconden y sus pestañas salen en la tira;
     3. arriba ya NO hay micrófono en ninguna prueba (Juan, 10-dic-2026: «va a aparecer como una opción»); está en la barra
        píldora de «Anotar un ajuste» y una nota sin proyecto se guarda; al grabar (micrófono falso de Chromium) se ve que
        graba: suena el inicio, pasa al cuadrado y se mueve con la voz; tocar el cuadrado termina y la nota se guarda;
     4b. TU VERSIÓN: «Otra · Tu versión» abre la barra píldora «Escribe o narra tu versión» (en una línea), sin el círculo de
        Elegir; mandar el texto la elige (k «otra»), Deshacer la quita, y narrarla la manda por la cola de las notas de voz;
     4c. EL AVISO de lo que está pasando sale junto al micrófono, no arriba, y se mueve mientras escucha o guarda;
     4. tocar una opción solo la muestra; «Elegir» la manda; «Deshacer» la quita;
     5. pantalla completa cubre la pantalla y «Listo» vuelve; sin errores de consola;
     6. una pregunta del guion y la pestaña del banco que la muestra son UNA herramienta: tocar B la muestra en el prototipo;
        ninguna píldora ni herramienta queda cortada (envuelven);
     7. en la vista REAL de la app (alma/prueba.html?id=…, la página directa de la prueba, con el Hub simulado) el prototipo mide lo mismo (Juan, 5-dic-2026:
        «no puedo tomar decisiones, a penas se mira la pantalla del mockup»); y una sola pantalla viva: con la prueba abierta lo
        de debajo (el inicio y Pendientes) no se pinta y su física se detiene; al salir vuelve (Juan, 5-dic-2026: «se cae cada
        vez que toco una opción»). Salvo la roca de verdad (Juan, 7-dic-2026: «Alma está como estática en esta pantalla»): se
        ve en su hueco junto a Atrás (sin taparlo), encima, se mueve con lo que dice Alma, un toque llega a la prueba, se
        arrastra a otro lugar libre y, soltada sobre Atrás, no se queda ahí; al salir deja el hueco y vuelve a su lugar;
     8. el tope de .github/prueba-liviana.js deja pasar una prueba liviana y atrapa una pesada (vidrio, una sombra gigante y
        temporizadores y bucles que deja andando un botón del banco, 11-dic-2026).
   Necesita playwright (npm i playwright; npx playwright install chromium). La corren los bots al unir (bots-prueba.yml) y a
   mano: node .github/armazon-prueba-navegador.js */
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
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
<button role="tab" aria-selected="false" data-tab="f2"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/></svg><span>Color</span></button>
<button role="tab" aria-selected="false" data-tab="f3"><svg viewBox="0 0 24 24"><path d="M4 12h16"/></svg><span>Botón</span></button></div>
<div class="fila on" id="f1"><button class="op" id="rec">Recorrido de ejemplo</button></div>
<div class="fila" id="f2"><button class="op" data-c="#a33" aria-pressed="true">Rojo</button><button class="op" data-c="#33a" aria-pressed="false">Azul</button></div>
<div class="fila" id="f3"><span class="etq">Dónde va el botón</span><button class="op" data-f="A" aria-pressed="true">A · Abajo</button><button class="op" data-f="B" aria-pressed="false">B · Arriba</button><button class="op" id="simular">Simular un toque</button></div></nav></main>
<dialog id="ayuda"><h2>Qué es y cómo probar</h2><p>Un banco inventado para la revisión.</p></dialog>
<script>
document.querySelectorAll('[role=tab]').forEach(function(t){t.onclick=function(){document.querySelectorAll('[role=tab]').forEach(function(x){x.setAttribute('aria-selected',String(x===t));document.getElementById(x.dataset.tab).classList.toggle('on',x===t)})}});
document.querySelectorAll('[data-f]').forEach(function(b){b.onclick=function(){document.querySelectorAll('[data-f]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});document.getElementById('tel').dataset.forma=b.dataset.f}});
document.querySelectorAll('[data-c]').forEach(function(b){b.onclick=function(){document.querySelectorAll('[data-c]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});document.getElementById('tel').style.background=b.dataset.c}});
</script></body></html>`;
/* Un prototipo solo como «Tablero que se llena» (Juan, 9-dic-2026): sus A · B · C son botones de una letra fuera de las filas */
const PROTO = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
html,body{height:100%;margin:0}main.banco{height:100%;display:grid;grid-template-rows:minmax(0,1fr) auto}.fila{display:none}.fila.on{display:flex}</style></head><body>
<main class="banco" data-una-pantalla><section class="escena"><div id="v">A</div></section>
<section class="dock"><div class="barra"><div class="seg" role="group"><button data-v="A" aria-pressed="true">A</button><button data-v="B" aria-pressed="false">B</button><button data-v="C" aria-pressed="false">C</button></div><button id="sig">Siguiente</button></div>
<div class="tabs" role="tablist"><button role="tab" aria-selected="true" data-tab="et">Etapas</button></div>
<div class="fila on" id="et"><button data-e="1" aria-pressed="true">1 · Buscando</button><button data-e="2" aria-pressed="false">2 · Opciones</button></div></section></main>
<script>document.querySelectorAll('[data-v]').forEach(function(b){b.onclick=function(){document.querySelectorAll('[data-v]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});document.getElementById('v').textContent=b.dataset.v}});</script></body></html>`;
/* Un banco como «Loops del tema» (Juan, 10-dic-2026: «al seleccionarlas no pasa nada en el prototipo»): la pregunta del guion
   no tiene pestaña propia; sus A · B · C viven en la barra de arriba del dock, fuera de las filas */
const SUELTO = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
html,body{height:100%;margin:0}main.banco{height:100%;display:grid;grid-template-rows:minmax(0,1fr) auto}.fila{display:none}.fila.on{display:flex}</style></head><body>
<main class="banco" data-una-pantalla><section class="escena"><div id="v">A</div></section>
<section class="dock"><div class="barra-ad"><div class="seg" role="group"><button data-v="A" aria-pressed="true">A · Papel</button><button data-v="B" aria-pressed="false">B · Tinta</button><button data-v="C" aria-pressed="false">C · Geometría</button></div><button id="parar">Pausa</button></div>
<div class="tabs" role="tablist"><button role="tab" aria-selected="true" data-tab="temas" aria-controls="temas">Tema</button><button role="tab" aria-selected="false" data-tab="ver" aria-controls="ver">Ver</button></div>
<div class="fila on" id="temas"><button class="op" aria-pressed="true">Huésped</button><button class="op" aria-pressed="false">Limpieza</button></div>
<div class="fila" id="ver"><button class="op" aria-pressed="true">Teléfono</button><button class="op" aria-pressed="false">iPad</button></div></section></main>
<script>document.querySelectorAll('[data-v]').forEach(function(b){b.onclick=function(){document.querySelectorAll('[data-v]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});document.getElementById('v').textContent=b.dataset.v}});
document.querySelectorAll('[role=tab]').forEach(function(t){t.onclick=function(){document.querySelectorAll('[role=tab]').forEach(function(x){x.setAttribute('aria-selected',String(x===t));document.getElementById(x.dataset.tab).classList.toggle('on',x===t)})}});</script></body></html>`;
/* Un banco como «Ficha o Historias» (Juan, 17-dic-2026: «al seleccionar una de las opciones o cambiar de opción no hace
   display de la opción seleccionada»): su pestaña se llama «Opciones», no comparte palabras con la pregunta del guion y,
   al abrir, el armazón muestra «Probar». Tocar B abajo tiene que tocar el «B · …» de la pestaña «Opciones». */
const OPCIONES = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
html,body{height:100%;margin:0}main.banco{height:100%;display:grid;grid-template-rows:minmax(0,1fr) auto}.fila{display:none}.fila.on{display:flex}</style></head><body>
<main class="banco" data-una-pantalla><section class="escena"><div id="v">B</div></section>
<section class="dock"><div class="tabs" role="tablist"><button role="tab" aria-selected="true" data-tab="opciones" aria-controls="opciones">Opciones</button><button role="tab" aria-selected="false" data-tab="probar" aria-controls="probar">Probar</button></div>
<div class="fila on" id="opciones"><button class="op" data-o="A">A · Interruptor<small>arriba</small></button><button class="op" data-o="B" aria-pressed="true">B · Ficha primero<small>abajo</small></button><button class="op" data-o="C">C · Según cómo lo tienes</button></div>
<div class="fila" id="probar"><button class="op" id="emp">Empezar a cocinar</button><button class="op" id="sig">Siguiente paso</button></div></section></main>
<script>document.querySelectorAll('[data-o]').forEach(function(b){b.onclick=function(){document.querySelectorAll('[data-o]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});document.getElementById('v').textContent=b.dataset.o}});
document.querySelectorAll('[role=tab]').forEach(function(t){t.onclick=function(){document.querySelectorAll('[role=tab]').forEach(function(x){x.setAttribute('aria-selected',String(x===t));document.getElementById(x.dataset.tab).classList.toggle('on',x===t)})}});</script></body></html>`;
const GUION_OPC = { opciones: [{ grupo: 'ficha', titulo: '¿Cómo quieres pasar de la Ficha a la Historia de una receta?', opciones: [{ k: 'A', t: 'A · Interruptor' }, { k: 'B', t: 'B · Ficha primero' }, { k: 'C', t: 'C · Según cómo lo tienes' }] }] };
const GUION_SUELTO = { opciones: [{ grupo: 'estilo', titulo: 'Estilo de los loops del tema', opciones: [{ k: 'A', t: 'A · Papel recortado' }, { k: 'B', t: 'B · Tinta' }, { k: 'C', t: 'C · Geometría' }] }] };
const PLANO = '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="alma:aparato" content="kindle"></head><body style="margin:0;height:100vh;background:#eee;display:grid;place-items:center"><p>Página de Kindle</p></body></html>';
const GUION = { pasos: [{ haces: 'Toca Color y luego Azul', deberia: 'Debería verse el teléfono azul' }, { haces: 'Toca Recorrido', deberia: 'Debería moverse' }],
  opciones: [{ grupo: 'forma', titulo: 'Dónde va el botón', opciones: [{ k: 'A', t: 'A · Abajo (recomendado)' }, { k: 'B', t: 'B · Arriba' }, { k: 'C', t: 'C · Una opción con un nombre largo para ver que las píldoras envuelven y nunca se cortan' }] }] };

function arnes() {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0">
<script>window.SANav={roca:function(el){el.innerHTML='<div style="width:100%;height:100%;border-radius:50%;background:#ddd"></div>'},
gelatina:function(){return{paso:function(t,n){var b=1+Math.min(1,n*2.6)*.15;return{sx:b,sy:b,voz:n}}}}};</script>
<link rel="stylesheet" href="file://${path.join(RAIZ, 'ds', 'movimiento.css')}"><script src="file://${path.join(RAIZ, 'ds', 'movimiento.js')}"></script>
<script src="file://${path.join(RAIZ, 'js', 'sa-record.js')}"></script>${/* el Botón Record (Decisión 159) va antes de sa-prueba.js, como en alma/prueba.html y alma/inicio.html: el nivel de la voz es suyo */''}
<script src="file://${path.join(RAIZ, 'js', 'sa-prueba.js')}"></script><script>
var D={proto:${JSON.stringify(PROTO).replace(/<\//g, '<\\/')},banco:${JSON.stringify(BANCO).replace(/<\//g, '<\\/')},plano:${JSON.stringify(PLANO).replace(/<\//g, '<\\/')},suelto:${JSON.stringify(SUELTO).replace(/<\//g, '<\\/')},opc:${JSON.stringify(OPCIONES).replace(/<\//g, '<\\/')}},G=${JSON.stringify(GUION)},GS=${JSON.stringify(GUION_SUELTO)},GO=${JSON.stringify(GUION_OPC)},q=new URLSearchParams(location.search),k=q.get('k'),LOG=window.LOG=[];
var el=q.get('ya')?{estilo:{k:q.get('ya')}}:{};function an(){return{notas:[],eleccion:JSON.parse(JSON.stringify(el))}}
var api={empezar:function(){return Promise.resolve({ok:true,decir:'',prueba:{id:'t1',proyecto_id:'p1',nombre:'Prueba inventada',paso:0,banco:k==='nada'?'':'b1',pasos:G.pasos.map(function(p){return{haces:p.haces,deberia:p.deberia}}),opciones:k==='suelto'?GS.opciones:k==='opc'?GO.opciones:G.opciones,anotaciones:an()}})},
 paso:function(b){LOG.push(['paso',b]);return Promise.resolve({ok:true,i:b.i,respuesta:b.respuesta,siguiente:b.i+1,fin:b.i+1>=G.pasos.length,decir:''})},
 terminar:function(){return Promise.resolve({ok:true,resumen:'Listo.'})},
 visual:function(){return Promise.resolve({ok:true,nombre:'x',html:k==='plano'?D.plano:k==='proto'?D.proto:k==='suelto'?D.suelto:k==='opc'?D.opc:D.banco})},
 detalle:function(id){var pv=k!=='bancover';return Promise.resolve({ok:true,prueba:{id:id,proyecto_id:pv?'':'p1',nombre:'Ver',linea:'Para ver',banco:'b1',opciones:pv?[]:G.opciones,anotaciones:an(),pasos:[]}})},
 nota:function(b){LOG.push(['nota',b]);return new Promise(function(si){setTimeout(function(){si({ok:true,nota:{ts:Date.now(),texto:b.texto}})},window.LENTO||0)})},
 elegir:function(b){LOG.push(['elegir',b]);if(b.opcion)el[b.grupo]=b.opcion==='otra'?{k:'otra',texto:b.texto||''}:{k:b.opcion};else delete el[b.grupo];return Promise.resolve({ok:true,anotaciones:an()})},
 dictar:function(){return Promise.resolve({ok:true,texto:'x'})}};
setTimeout(function(){(q.get('m')==='ver'?SAPrueba.ver:SAPrueba.abrir)({id:k==='plano'||k==='pv'||k==='proto'?'pv:abc':'pr:p1',titulo:'Prueba inventada'},api)},30);
</script></body></html>`;
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'armazon-')), H = path.join(dir, 'arnes.html');
  fs.writeFileSync(H, arnes());
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const WAV = fs.readFileSync(path.join(RAIZ, 'assets', 'alma', 'sonidos', 'alma-inicio.wav'));
  /* el escenario (donde vive el prototipo) y el marco del aparato, que lo llena a lo ancho o a lo alto */
  const medir = p => p.evaluate(() => { const es = document.querySelector('.sap .sap-esc'), cs = getComputedStyle(es), e0 = es.getBoundingClientRect(), e = { left: e0.left + parseFloat(cs.paddingLeft), top: e0.top + parseFloat(cs.paddingTop), width: e0.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), height: e0.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) }, r = document.querySelector('.sap .sap-marco').getBoundingClientRect(); /* el marco va MARCO_AIRE px adentro del escenario (Juan, 17-dic-2026): se mide contra el espacio sin ese aire */
    return { ew: e0.width, eh: e0.height, w: r.width, h: r.height, W: innerWidth, Hh: innerHeight, llena: Math.max(r.width / e.width, r.height / e.height) }; });
  /* arriba solo «Más»: ningún micrófono en la barra de arriba (Juan, 10-dic-2026); el micrófono va en la barra píldora */
  const sinMicArriba = p => p.evaluate(() => { if (document.querySelector('.sap-top .sap-mic')) return false; const b = document.querySelector('.sap-top .sap-mas'); if (!b) return false; const r = b.getBoundingClientRect(), s = getComputedStyle(b); return r.width >= 40 && s.display !== 'none' && s.visibility !== 'hidden' && r.top >= 0 && r.bottom <= innerHeight; });
  const cortadas = p => p.evaluate(() => [...document.querySelectorAll('.sap-op, .sap-elige, .sap-tira button')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1 || e.scrollWidth > e.clientWidth + 1); }).map(e => e.textContent.trim().slice(0, 24)).join(', '));
  for (const [W, Hh] of [[430, 932], [390, 844], [820, 1180]]) {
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
    /* 6 · deslizar hacia abajo para regresar, solo desde la barra de arriba (Juan, 7-dic-2026: A) */
    if (W === 390) {
      const desliza = (p, sel, dy) => p.evaluate(async ([sel, dy]) => { const e = document.querySelector(sel), r = e.getBoundingClientRect(), x = r.left + r.width * .55, y = r.top + r.height / 2;
        const ev = (t, yy, tg) => (tg || e).dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: yy, pointerId: 1, pointerType: 'touch' }));
        const ms = Math.abs(dy) > 150 ? 600 : 300, n = 6;   // lento, con su tiempo entre movimientos: sin tirón (C)
        ev('pointerdown', y); for (let i = 1; i <= n; i++) { await new Promise(r => setTimeout(r, ms / n)); e.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: x, clientY: y + dy * i / n, pointerId: 1, pointerType: 'touch' })); }
        ev('pointerup', y + dy, e); }, [sel, dy]);
      const sigue = p => p.evaluate(() => !!document.querySelector('.sap'));
      let p = await abre('banco');
      await desliza(p, '.sap .sap-esc', 160); await p.waitForTimeout(400);
      ok(await sigue(p), nom + ' · 6 · deslizar hacia abajo en el prototipo NO cierra la prueba (B no)');
      await desliza(p, '.sap .sap-top', 30); await p.waitForTimeout(400);
      ok(await sigue(p), nom + ' · 6 · un deslizar cortito en la barra de arriba no cierra');
      /* C: a medio camino la prueba va con el dedo y deja ver lo de abajo; si la sueltas antes, regresa y lo vuelve a tapar */
      const dedo = (que, dy) => p.evaluate(async ([que, dy]) => { const e = document.querySelector('.sap .sap-top'), r = e.getBoundingClientRect(), x = r.left + r.width * .55, y = que === 'baja' ? (window.__y0 = r.top + r.height / 2) : window.__y0;   // al soltar, la barra ya bajó: se mide desde donde empezó
        const ev = (t, yy) => e.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: yy, pointerId: 1, pointerType: 'touch' }));
        if (que === 'baja') { ev('pointerdown', y); for (let i = 1; i <= 4; i++) { await new Promise(z => setTimeout(z, 70)); ev('pointermove', y + dy * i / 4); } }
        else { ev('pointerup', y + dy); await new Promise(z => setTimeout(z, 800)); }
        const sap = document.querySelector('.sap'); return { ty: sap ? new DOMMatrix(getComputedStyle(sap).transform).m42 : null, tapa: document.documentElement.classList.contains('sap-tapa') }; }, [que, dy]);
      const m1 = await dedo('baja', 140);
      if (process.env.CAPTURA_DESLIZA) await p.screenshot({ path: process.env.CAPTURA_DESLIZA });
      const m2 = await dedo('suelta', 140);
      ok(m1.ty > 100 && !m1.tapa && Math.abs(m2.ty) < 2 && m2.tapa, nom + ' · 6 · C: la prueba baja con el dedo (' + Math.round(m1.ty) + ' px) y deja ver lo de abajo; soltada antes, regresa a su lugar (' + Math.round(m2.ty) + ' px)');
      await desliza(p, '.sap .sap-top', 260); await p.waitForTimeout(800);
      ok(!(await sigue(p)) && !p.errs.length, nom + ' · 6 · deslizar hacia abajo desde la barra de arriba regresa (A, siguiendo al dedo: C)' + (p.errs.length ? ': ' + p.errs[0] : ''));
      await p.close();
    }
    /* Con banco (Juan, 16-dic-2026): dos pestañas, Instrucciones y Ajustes; las decisiones pegadas debajo del prototipo;
       los Ajustes ocupan un poco menos de la mitad y, al tocar el prototipo, se minimizan y el prototipo crece */
    let p = await abre('banco');
    const caja = () => p.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(), e = q('.sap-esc'), d = q('.sap-dec'), l = q('.sap-lado'), c = document.querySelector('.sap-cuerpo');
      return { esc: e.height / innerHeight, lado: l.height / innerHeight, ladoPx: Math.round(l.height), pegado: Math.abs(d.top - e.bottom) <= 16 && d.height > 40, abajo: l.bottom <= innerHeight + 1 && l.top >= d.bottom - 1, scroll: c.scrollHeight - c.clientHeight, grande: document.querySelector('.sap').classList.contains('grande') }; });
    /* Juan, 17-dic-2026: abajo empieza SIEMPRE minimizado (las instrucciones no se ven ni se dicen hasta tocarlo); las
       opciones para elegir se ven igual, pegadas debajo del prototipo */
    const cm = await caja();
    ok(cm.grande && cm.ladoPx <= 70 && cm.pegado && cm.abajo && cm.scroll <= 1 && await p.isVisible('.sap-dec .sap-lente .sap-op') && !(await p.evaluate(() => !!document.querySelector('.sap-pi.dice'))), nom + ' · 9 · al abrir, Instrucciones y Ajustes están minimizados, las opciones se ven y Alma no narra los pasos (' + JSON.stringify(cm) + ')');
    /* El marco completo (Juan, 17-dic-2026: «el borde… sale cortado… se tiene que ver el cuadro»): el marco y su anillo caben
       en el escenario por los 4 lados, y el botón de pantalla completa queda dentro de la pantalla, sin pisar el borde */
    const mc = await p.evaluate(() => { const e = document.querySelector('.sap-esc').getBoundingClientRect(), m = document.querySelector('.sap-marco').getBoundingClientRect(), g = document.querySelector('.sap-grande').getBoundingClientRect(), c = document.querySelector('.sap-cuerpo').getBoundingClientRect();
      return { aire: Math.min(m.left - e.left, m.top - e.top, e.right - m.right, e.bottom - m.bottom), caja: Math.min(m.left - c.left, m.top - c.top, c.right - m.right), boton: Math.min(g.left - m.left, g.top - m.top, m.right - g.right, m.bottom - g.bottom) }; });
    ok(mc.aire >= 7 && mc.caja >= 7 && mc.boton >= 6, nom + ' · 1 · el marco se ve completo: su anillo cabe por los 4 lados y el botón de pantalla completa no pisa el borde (' + JSON.stringify(mc) + ')');
    /* Alma en la cápsula del título, con aire (Juan, 17-dic-2026: «que no toque los bordes de la barra de título») y el
       título en una línea, sin cortarse */
    const tt = await p.evaluate(() => { const t = document.querySelector('.sap-tit'), r = document.querySelector('.sap-tit .sap-roca').getBoundingClientRect(), tr = t.getBoundingClientRect(), b = parseFloat(getComputedStyle(t).borderTopWidth) || 0, h = document.querySelector('.sap-h');
      return { aire: Math.min(r.top - tr.top - b, tr.bottom - b - r.bottom, r.left - tr.left - b), corta: h.scrollWidth > h.clientWidth + 1, txt: h.textContent }; });
    ok(tt.aire >= 3 && !tt.corta, nom + ' · 7 · Alma no toca los bordes de la cápsula del título y el título cabe en una línea (' + JSON.stringify(tt) + ')');
    const lm = await (await p.$('.sap-lado')).boundingBox(); await p.mouse.click(lm.x + lm.width / 2, lm.y + lm.height - 6); await p.waitForTimeout(900);
    const c0 = await caja();
    ok(c0.lado >= 0.3 && c0.lado <= 0.5 && c0.pegado && c0.abajo && c0.scroll <= 1 && !c0.grande, nom + ' · 9 · tocarlo lo abre: arriba el prototipo, justo debajo las decisiones y abajo los Ajustes (un poco menos de la mitad), sin bajar (' + JSON.stringify(c0) + ')');
    ok((await medir(p)).llena >= 0.97, nom + ' · 1 · con banco: el aparato llena su espacio a lo ancho o a lo alto');
    const fr = p.frames()[1];
    const esc = fr && await fr.evaluate(() => ['.cab', '.dock'].map(s => getComputedStyle(document.querySelector(s)).display));
    ok(esc && esc.every(x => x === 'none'), nom + ' · 2 · la cabecera y el dock del banco se esconden (los pone el armazón)');
    const tira = await p.$$eval('.sap-tira button', bs => bs.map(x => x.dataset.k + ':' + x.textContent.trim()));
    ok(tira.join(',') === 'instr:Instrucciones,ajustes:Ajustes', nom + ' · 2 · la tira: solo Instrucciones y Ajustes (' + tira.join(', ') + ')');
    ok(await sinMicArriba(p), nom + ' · 3 · arriba no hay micrófono, solo «Más» (con banco)');
    /* Instrucciones: «Paso 1», «Paso 2» con lo que haces (nunca el «Debería»), narradas paso por paso resaltando el que dice */
    const ins = await p.evaluate(() => [...document.querySelectorAll('.sap-pasos .sap-pi')].map(li => li.innerText.replace(/\s+/g, ' ').trim()));
    ok(ins.length === 2 && /^Paso 1 Toca Color y luego Azul$/i.test(ins[0]) && /^Paso 2 Toca Recorrido$/i.test(ins[1]) && !ins.some(t => /deber/i.test(t)), nom + ' · 10 · Instrucciones: «Paso 1», «Paso 2» con lo que haces, sin el «Debería» (' + ins.join(' · ') + ')');
    await p.click('.sap-voz'); await p.waitForTimeout(200);
    const v1 = await p.evaluate(() => ({ t: document.querySelector('.sap-voz').innerText.trim(), ls: localStorage.getItem('sap-callar'), dice: !!document.querySelector('.sap-pi.dice') }));
    await p.reload(); await p.waitForTimeout(1400);
    const lr = await (await p.$('.sap-lado')).boundingBox(); await p.mouse.click(lr.x + lr.width / 2, lr.y + lr.height - 6); await p.waitForTimeout(900);   // al volver a abrir empieza minimizado
    const v2 = await p.evaluate(() => document.querySelector('.sap-voz').innerText.trim());
    ok(v1.t === 'Escuchar a Alma' && v1.ls === '1' && !v1.dice && v2 === 'Escuchar a Alma', nom + ' · 10 · «Callar a Alma» la calla y se recuerda al volver a abrir (' + JSON.stringify(v1) + ' · ' + v2 + ')');
    await p.evaluate(() => { window.DICE = []; new MutationObserver(() => { const d = document.querySelector('.sap-pi.dice'); if (d && window.DICE[window.DICE.length - 1] !== d.dataset.k) window.DICE.push(d.dataset.k); }).observe(document.querySelector('.sap'), { subtree: true, attributes: true, childList: true, attributeFilter: ['class'] }); });
    await p.click('.sap-voz'); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => document.querySelector('.sap-voz').innerText.trim() === 'Callar a Alma' && localStorage.getItem('sap-callar') === null), nom + ' · 10 · «Escuchar a Alma» la vuelve a oír');
    const dice = await p.evaluate(() => window.DICE.join(','));
    ok(/0,1/.test(dice), nom + ' · 10 · Alma narra las instrucciones paso por paso y resalta el que dice (' + dice + ')');
    const frR = p.frames().find(f => f !== p.mainFrame());
    /* Ajustes: todas las demás pestañas del banco en una sola, cada una con su título */
    await p.click('.sap-tira button[data-k="ajustes"]'); await p.waitForTimeout(400);
    const secs = await p.$$eval('.sap-ajustes .sap-sec', ss => ss.map(s => (s.querySelector('h3,b,.t') || s).textContent.trim().split('\n')[0]));
    ok(secs.length >= 2 && !(await p.isVisible('.sap-ajustes .sap-op:has-text("Recorrido de ejemplo")')), nom + ' · 2 · Ajustes junta las pestañas del banco en una sola (' + secs.join(' · ') + ')');
    await p.click('.sap-ajustes .sap-op:has-text("Azul")'); await p.waitForTimeout(400);
    ok(await frR.evaluate(() => document.getElementById('tel').style.background) === 'rgb(51, 51, 170)', nom + ' · 2 · una píldora de los Ajustes toca el botón del banco');
    ok(await p.isVisible('.sap-ajustes .sap-op:has-text("Simular un toque")') && (await p.$$('.sap-ajustes .sap-op:has-text("Abajo")')).length === 0, nom + ' · 6 · lo demás de la pestaña de la pregunta sale en Ajustes, sin repetir A · B (van debajo del prototipo)');
    ok(await cortadas(p) === '', nom + ' · 6 · ninguna píldora ni herramienta queda cortada (' + await cortadas(p) + ')');
    await p.click('.sap-dec .sap-op:has-text("B · Arriba")'); await p.waitForTimeout(500);
    ok(await frR.evaluate(() => document.getElementById('tel').dataset.forma) === 'B', nom + ' · 6 · tocar B debajo del prototipo la muestra en el prototipo');
    ok(await frR.evaluate(() => document.querySelector('[data-tab=f3]').getAttribute('aria-selected')) === 'true', nom + ' · 6 · la pregunta del guion abre su pestaña en el banco');
    ok(!(await p.evaluate(() => LOG.some(x => x[0] === 'elegir'))) && await p.isVisible('.sap-dec .sap-elige.si'), nom + ' · 4 · tocar una opción solo la muestra y aparece «Elegir»');
    /* Pruebas v2 (Juan, 16-dic-2026: estilo C Tarjetas, piel D): cada tarjeta dice su nombre siempre, la que se ve sube, y «Elegir»
       es el botón redondo naranja debajo de las tarjetas, pegado al prototipo */
    ok(await p.evaluate(() => { const on = document.querySelector('.sap-dec .sap-lente .sap-op.on'), pil = document.querySelector('.sap-dec .sa-pildora'), n = on && on.querySelector('.sap-no'), e = document.querySelector('.sap-dec .sap-gota > .sap-elige.si');
      return !!(on && pil && n && n.getBoundingClientRect().width > 30 && /B/.test(n.textContent) && e && e.getBoundingClientRect().top > on.getBoundingClientRect().bottom - 1 && e.getAttribute('aria-pressed') === 'false'); }), nom + ' · 7 · Tarjetas: «B» dice su nombre en su tarjeta y «Elegir» es el botón naranja de abajo, sin apretar');
    await p.click('.sap-elige.si'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => JSON.stringify(LOG.filter(x => x[0] === 'elegir').map(x => x[1].opcion))) === '["B"]' && await p.isVisible('.sap-elige.no[aria-pressed="true"]'), nom + ' · 4 · «Elegir B» la manda y el botón se queda abajo («Deshacer»)');
    await p.click('.sap-elige.no'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => JSON.stringify(LOG.filter(x => x[0] === 'elegir').map(x => x[1].opcion))) === '["B",""]', nom + ' · 4 · «Deshacer» la quita');
    /* Tocar el prototipo: crece, los Ajustes se minimizan y las decisiones siguen pegadas debajo; tocar los Ajustes los abre */
    const eb = await (await p.$('.sap-esc')).boundingBox(); await p.mouse.click(eb.x + eb.width / 2, eb.y + eb.height / 2); await p.waitForTimeout(900);
    const c1 = await caja(); grande(await medir(p), 'con banco, al tocarlo');
    ok(c1.grande && c1.ladoPx <= 70 && c1.esc > c0.esc + 0.1 && c1.pegado && c1.abajo && c1.scroll <= 1, nom + ' · 9 · tocar el prototipo lo agranda y minimiza los Ajustes; las decisiones siguen pegadas debajo (' + JSON.stringify(c1) + ')');
    const lb = await (await p.$('.sap-lado')).boundingBox(); await p.mouse.click(lb.x + lb.width / 2, lb.y + lb.height / 2); await p.waitForTimeout(900);
    const c2 = await caja();
    ok(!c2.grande && Math.abs(c2.lado - c0.lado) < 0.03 && c2.pegado, nom + ' · 9 · tocar los Ajustes minimizados los vuelve a abrir (' + JSON.stringify(c2) + ')');
    /* 4b · Tu versión (Juan, 10-dic-2026): «Otra» abre la barra píldora; mandar ES elegir */
    await p.click('.sap-dec .sap-op:has-text("Otra · Tu versión")'); await p.waitForTimeout(300);
    const bo = await p.evaluate(() => { const ta = document.querySelector('.sap-dec .sap-otra-bar textarea'), mi = document.querySelector('.sap-dec .sap-otra-bar .sap-mic'); if (!ta || !mi) return null;
      const cs = getComputedStyle(ta), c = document.createElement('canvas').getContext('2d'); c.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      return { ph: ta.placeholder, cabe: c.measureText(ta.placeholder).width <= ta.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), mic: mi.getBoundingClientRect().width >= 40, circulo: !!document.querySelector('.sap-gota > .sap-elige'), on: !!document.querySelector('.sap-gota .sap-op.sap-otra.on') }; });
    ok(bo && bo.ph === 'Escribe o narra tu versión' && bo.mic && bo.on && !bo.circulo, nom + ' · 4b · «Otra» abre la barra píldora «Escribe o narra tu versión» con su micrófono, sin el círculo de Elegir (' + JSON.stringify(bo) + ')');
    if (W <= 430) ok(bo && bo.cabe, nom + ' · 4b · «Escribe o narra tu versión» cabe en una línea (' + JSON.stringify(bo) + ')');
    ok(await cortadas(p) === '', nom + ' · 4b · con «Otra» ninguna píldora queda cortada (' + await cortadas(p) + ')');
    ok(!(await p.evaluate(() => LOG.some(x => x[0] === 'elegir' && x[1].opcion === 'otra'))), nom + ' · 4b · tocar «Otra» todavía no elige nada');
    if (process.env.CAPTURA_OTRA && W === 390) await p.screenshot({ path: process.env.CAPTURA_OTRA });
    await p.fill('.sap-otra-bar textarea', 'El papel de A con el color de B'); await p.click('.sap-otra-bar .env'); await p.waitForTimeout(300);
    const eo = await p.evaluate(() => { const l = LOG.filter(x => x[0] === 'elegir').pop(); return { op: l && l[1].opcion, tx: l && l[1].texto, g: l && l[1].grupo, des: !!document.querySelector('.sap-gota > .sap-elige.no'), el: !!document.querySelector('.sap-op.sap-otra.elegida'), tuya: (document.querySelector('.sap-tuya') || {}).textContent || '', barra: !!document.querySelector('.sap-otra-bar') }; });
    ok(eo.op === 'otra' && eo.tx === 'El papel de A con el color de B' && eo.g === 'forma' && eo.des && eo.el && /papel de A/.test(eo.tuya) && !eo.barra, nom + ' · 4b · mandar tu versión la elige (k «otra», con su texto) y queda «Deshacer» (' + JSON.stringify(eo) + ')');
    if (process.env.CAPTURA_OTRA2 && W === 390) await p.screenshot({ path: process.env.CAPTURA_OTRA2 });
    await p.click('.sap-elige.no'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => { const l = LOG.filter(x => x[0] === 'elegir').pop(); return l && l[1].opcion === '' && !document.querySelector('.sap-op.sap-otra.elegida'); }), nom + ' · 4b · «Deshacer» quita tu versión igual que una letra');
    await p.click('.sap-dec .sap-op:has-text("Otra · Tu versión")'); await p.waitForTimeout(250);
    await p.click('.sap-otra-bar .sap-mic'); await p.waitForTimeout(1400);
    /* 4c · el aviso, junto al micrófono y con vida mientras guarda (Juan, 28-dic-2026) */
    const av = () => p.evaluate(() => { const a = document.querySelector('.sap-aviso'), m = document.querySelector('.sap-otra-bar .sap-mic'); if (!a || !a.textContent || !m) return null; const r = a.getBoundingClientRect(), q = m.getBoundingClientRect(), i = a.querySelector('i');
      return { t: a.textContent, que: a.dataset.que, junto: Math.abs(r.right - q.left) <= 14 && r.bottom > q.top && r.bottom <= q.bottom + 6, tapa: r.right > q.left + 1, cabe: r.left >= 0 && a.scrollWidth <= a.clientWidth + 1, vivo: i.getAnimations({ subtree: true }).some(x => x.playState === 'running') }; });
    const a1 = await av(); await p.evaluate(() => { window.LENTO = 900; }); await p.click('.sap-otra-bar .sap-mic'); await p.waitForTimeout(650);
    const a2 = await av(); if (process.env.CAPTURA_AVISO) await p.screenshot({ path: process.env.CAPTURA_AVISO + W + '.png' }); await p.waitForTimeout(900); await p.evaluate(() => { window.LENTO = 0; });
    const a3 = await p.evaluate(() => { const a = document.querySelector('.sap-aviso'), g = document.querySelector('.sap-dec'); if (!a || !a.textContent) return null; const r = a.getBoundingClientRect(), i = a.querySelector('i'); return { t: a.textContent, que: a.dataset.que, junto: Math.abs(g.getBoundingClientRect().top - r.bottom) <= 14, vivo: i.getAnimations({ subtree: true }).some(x => x.playState === 'running') }; }); if (process.env.CAPTURA_AVISO) await p.screenshot({ path: process.env.CAPTURA_AVISO + W + '-ok.png' });
    ok(a1 && a1.que === 'oye' && a1.junto && !a1.tapa && a1.cabe && a1.vivo, nom + ' · 4c · al grabar, el aviso sale junto al micrófono sin taparlo y se mueve (' + JSON.stringify(a1) + ')');
    ok(a2 && a2.que === 'va' && a2.junto && !a2.tapa && a2.cabe && a2.vivo, nom + ' · 4c · «Guardando tu versión…» sale junto al micrófono y se mueve mientras guarda (' + JSON.stringify(a2) + ')');
    ok(a3 && a3.que === 'ok' && a3.junto && !a3.vivo, nom + ' · 4c · al quedar guardada lo dice y se queda quieto (' + JSON.stringify(a3) + ')');
    const nv = await p.evaluate(() => { const l = LOG.filter(x => x[0] === 'nota').pop(); return { otra: l && l[1].otra, audio: !!(l && l[1].audio), cid: !!(l && l[1].cid), el: !!document.querySelector('.sap-op.sap-otra.elegida') }; });
    ok(nv.otra === 'forma' && nv.audio && nv.cid && nv.el, nom + ' · 4b · narrar tu versión la manda por la cola de las notas de voz (con su cid) y queda elegida (' + JSON.stringify(nv) + ')');
    await p.click('.sap-mas'); await p.waitForTimeout(150); await p.click('.sap-com'); await p.waitForTimeout(200);
    ok(await sinMicArriba(p) && await p.isVisible('.sap-chat .sap-mic'), nom + ' · 3 · en «Anotar un ajuste» el micrófono está en la barra píldora (arriba no)');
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
    ok(await sinMicArriba(p), nom + ' · 3 · arriba no hay micrófono (prototipo sin proyecto)');
    await p.click('.sap-mas'); await p.waitForTimeout(150); await p.click('.sap-com'); await p.waitForTimeout(200); await p.fill('.sap-chat textarea', 'más grande'); await p.click('.sap-chat .env'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => LOG.some(x => x[0] === 'nota' && x[1].prueba_id === 'pv:abc' && !x[1].proyecto_id)) && await p.isVisible('.sap-chat .sap-mic'), nom + ' · 3 · la nota de un prototipo sin proyecto se manda con su id (y su barra píldora trae el micrófono)');
    ok(!p.errs.length, nom + ' · 5 · sin errores (pantalla sola)'); await p.close();
    /* La pregunta del guion sin pestaña propia (Juan, 10-dic-2026: «si escojo un diseño, debería mostrarse en el prototipo»):
       tocar B abajo toca «B · Tinta» del banco, y lo ya elegido (C) se ve al abrir */
    p = await abre('suelto'); await p.waitForTimeout(400);
    await p.click('.sap-dec .sap-op:has-text("B · Tinta")'); await p.waitForTimeout(500);
    const frS = p.frames().find(f => f !== p.mainFrame()), verS = frS ? await frS.evaluate(() => (document.getElementById('v') || {}).textContent || '') : '';
    ok(verS === 'B', nom + ' · 6 · pregunta sin pestaña: tocar B la muestra en el prototipo (se ve «' + verS + '»)');
    ok(await p.isVisible('.sap-dec .sap-elige.si') && await p.evaluate(() => (document.querySelector('.sap-tira button[aria-selected="true"]') || { dataset: {} }).dataset.k) === 'instr', nom + ' · 6 · pregunta sin pestaña: después de tocar B sigue en Instrucciones, con «Elegir» a la vista debajo del prototipo');
    ok(!p.errs.length, nom + ' · 5 · sin errores (pregunta sin pestaña)'); await p.close();
    /* La pestaña «Opciones» sin palabras en común con la pregunta (Juan, 17-dic-2026): tocar C, y luego A, se ve en el prototipo */
    p = await abre('opc'); await p.waitForTimeout(400);
    const frO = p.frames().find(f => f !== p.mainFrame()), verO = () => frO ? frO.evaluate(() => (document.getElementById('v') || {}).textContent || '') : '';
    await p.click('.sap-dec .sap-op:has-text("C · Según")'); await p.waitForTimeout(500); const vC = await verO();
    await p.click('.sap-dec .sap-op:has-text("A · Interruptor")'); await p.waitForTimeout(500); const vA = await verO();
    ok(vC === 'C' && vA === 'A', nom + ' · 6 · pestaña «Opciones» sin palabras de la pregunta: tocar C y luego A se ve en el prototipo (se ve «' + vC + '» y «' + vA + '»)');
    ok(!p.errs.length, nom + ' · 5 · sin errores (pestaña Opciones)'); await p.close();
    p = await b.newPage({ viewport: { width: W, height: Hh }, hasTouch: true }); await p.goto('file://' + H + '?k=suelto&ya=C'); await p.waitForTimeout(1600);
    const frY = p.frames().find(f => f !== p.mainFrame()), verY = frY ? await frY.evaluate(() => (document.getElementById('v') || {}).textContent || '') : '';
    ok(verY === 'C', nom + ' · 6 · pregunta sin pestaña: lo ya elegido (C) se ve al abrir (se ve «' + verY + '»)'); await p.close();
    /* Un prototipo solo con A · B · C (Juan, 9-dic-2026: «no me dejaba seleccionar ninguna»): «¿Cuál te quedas?» debajo del
       prototipo, tocar C lo muestra y «Elegir C» lo guarda con el id del prototipo */
    p = await abre('proto', 'ver'); await p.waitForTimeout(400);
    const decP = await p.evaluate(() => (document.querySelector('.sap-dec') || {}).innerText || '');
    ok(/¿Cuál te quedas\?/.test(decP) && /Elegir/.test(decP), nom + ' · 4 · prototipo solo: «¿Cuál te quedas?» y «Elegir» están debajo del prototipo');
    await p.click('.sap-dec .sap-op[role=radio]:has-text("C")'); await p.waitForTimeout(500);
    const frC = p.frames().find(f => f !== p.mainFrame()), verC = frC ? await frC.evaluate(() => (document.getElementById('v') || {}).textContent || '') : '';
    ok(verC === 'C', nom + ' · 4 · prototipo solo: tocar C lo muestra en el prototipo (se ve «' + verC + '»)');
    await p.click('.sap-elige.si'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => LOG.some(x => x[0] === 'elegir' && x[1].prueba_id === 'pv:abc' && x[1].grupo === 'prototipo' && x[1].opcion === 'C' && !x[1].proyecto_id)), nom + ' · 4 · prototipo solo: «Elegir C» se guarda con el id del prototipo');
    ok(await p.isVisible('.sap-elige.no'), nom + ' · 4 · prototipo solo: queda «Deshacer»');
    ok(!p.errs.length, nom + ' · 5 · sin errores (prototipo solo con A · B · C)'); await p.close();
    /* Una prueba sin archivo ni pasos con visual se hace EN LA APP (diseño A de Juan, 7-dic-2026, #1414): no carga prototipo;
       la pantalla explica los pasos con la roca viva arriba e «Ir a probarlo». Antes esperaba el teléfono de .sap-sola. */
    p = await abre('nada');
    const ea = await p.evaluate(() => { const s = document.querySelector('.sap'), v = document.querySelector('.sap-appv'), h = document.querySelector('.sap-appv [data-sa-hueco]'), pie = document.querySelector('.sap-apie');
      const rv = v && v.getBoundingClientRect(); return { app: !!(s && s.classList.contains('app')), ve: !!(rv && rv.width > 0 && rv.height > 0), roca: !!(h && h.getBoundingClientRect().width >= 100), ir: !!(pie && /Ir a probarlo/.test(pie.textContent)), esc: document.querySelector('.sap-esc') ? getComputedStyle(document.querySelector('.sap-esc')).display : 'none' }; });
    ok(ea.app && ea.ve && ea.roca && ea.ir && ea.esc === 'none', nom + ' · 1 · sin archivo: la prueba es en la app, sin prototipo: los pasos, la roca arriba e «Ir a probarlo» (' + JSON.stringify(ea) + ')');
    ok(await sinMicArriba(p), nom + ' · 3 · sin archivo: arriba no hay micrófono, solo «Más»');
    ok(!p.errs.length, nom + ' · 5 · sin errores (prueba en la app)');
    await p.close();
    /* El micrófono grabando: el sonido de inicio, el cuadrado y el movimiento con la voz (micrófono falso de Chromium) */
    p = await abre('nada'); const sonidos = [];
    await p.route('**/assets/alma/sonidos/**', r => { sonidos.push(r.request().url().split('/').pop()); r.fulfill({ status: 200, contentType: 'audio/wav', body: WAV }); });
    await p.click('.sap-mas'); await p.waitForTimeout(150); await p.click('.sap-com'); await p.waitForTimeout(200);   // sin preguntas, la nota va en «Anotar un ajuste»
    await p.click('.sap-chat .sap-mic'); await p.waitForTimeout(1400);
    const g = await p.evaluate(async () => { const b = document.querySelector('.sap-chat .sap-mic'), m = b.querySelector('.sap-mi-p'), esc = new Set();
      for (let i = 0; i < 25; i++) { esc.add(b.style.scale); await new Promise(r => setTimeout(r, 60)); }   // el micrófono falso pita cada medio segundo
      return { on: b.classList.contains('on'), para: b.classList.contains('sap-para'), cuadro: +getComputedStyle(m).opacity, et: b.getAttribute('aria-label'), escalas: esc.size, barras: document.querySelectorAll('.sap canvas').length + b.children.length - 2 }; });
    ok(g.on && g.para && g.cuadro > 0.9 && /Terminar/.test(g.et), nom + ' · 3 · grabando: el micrófono pasó al cuadrado de detener (' + JSON.stringify(g) + ')');
    ok(g.escalas > 1 && g.barras === 0, nom + ' · 3 · grabando: se mueve con la voz (gelatina) y sin barras de nivel');
    ok(sonidos.indexOf('alma-inicio.wav') >= 0, nom + ' · 3 · al empezar suena el inicio de Alma (' + (sonidos.join(', ') || 'nada') + ')');
    await p.click('.sap-chat .sap-mic'); await p.waitForTimeout(800);
    const q2 = await p.evaluate(() => { const b = document.querySelector('.sap-chat .sap-mic'); return { on: b.classList.contains('on'), para: b.classList.contains('sap-para'), escala: b.style.scale }; });
    ok(!q2.on && !q2.para && !q2.escala, nom + ' · 3 · tocar el cuadrado termina: vuelve el micrófono quieto (' + JSON.stringify(q2) + ')');
    ok(await p.evaluate(() => LOG.some(x => x[0] === 'nota' && x[1].nota_voz && x[1].audio)), nom + ' · 3 · la nota de voz se guarda');   // la marca viaja como nota_voz (nvMandar)
    ok(!p.errs.length, nom + ' · 5 · sin errores al grabar (' + p.errs.slice(0, 2).join(' · ') + ')');
    await p.close();
  }
  /* 7 · La vista REAL de la app: alma/prueba.html?id=pr:p1 (el enlace directo) servida de este repo, con el Hub simulado (nada sale a internet) */
  const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { let f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(l => srv.listen(0, '127.0.0.1', l)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
  const PR = { id: 't1', proyecto_id: 'p1', nombre: 'Prueba inventada', paso: 0, banco: 'b1', opciones: GUION.opciones, anotaciones: { notas: [], eleccion: {} }, pasos: GUION.pasos.map(x => ({ haces: x.haces, deberia: x.deberia, donde: 'app' })) };
  const RESP = { verify: { ok: true, profile: PERFIL }, pruebasHistorial: { ok: true, tipos: [], recientes: 5, lista: [{ id: 'pr:p1', proyecto_id: 'p1', titulo: PR.nombre, estado: 'por probar', tipo: 'elegir', ts: Date.now() }] },
    /* alma/prueba.html pregunta primero qué es (pruebaDetalle_, apps-script/pruebahistorial.js) y, si se puede probar, la empieza */
    pruebaDetalle: { ok: true, prueba: { ...PR, id: 'pr:p1', titulo: PR.nombre, tipo: 'elegir', estado: 'por probar', puede_probar: true } },
    pruebaEmpezar: { ok: true, prueba: PR, decir: '' }, pruebaVisual: { ok: true, nombre: 'banco', html: BANCO }, revisados: { ok: true, mapa: {} } };
  for (const [W, Hh] of [[430, 932], [390, 844], [820, 1180]]) {
    const nom = 'app ' + W + '×' + Hh, ipad = W >= 700;
    const ctx = await b.newContext({ viewport: { width: W, height: Hh }, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
    const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
    await ctx.addInitScript(x => { try { localStorage.setItem('sa_auth', x); } catch (e) {} window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } };
      /* una voz del navegador de mentira: tarda 800 ms en empezar a sonar (onstart) y cada frase suena 2,5 s (Chromium sin
         voces termina en el acto). La roca no puede moverse en esos 800 ms (Decisión 019, SAPrueba.narrar) */
      const V = { speaking: false, u: null, t: 0, s: 0, getVoices: () => [{ lang: 'es-MX', name: 'Paulina' }],
        speak(u) { V.cancel(); V.u = u; V.s = setTimeout(() => { V.speaking = true; window.__suena = window.__suena || performance.now(); if (u.onstart) u.onstart({}); V.t = setTimeout(() => { V.speaking = false; V.u = null; if (u.onend) u.onend(); }, 2500); }, 800); },
        cancel() { clearTimeout(V.s); clearTimeout(V.t); const u = V.u; V.u = null; V.speaking = false; if (u && u.onend) u.onend(); } };
      Object.defineProperty(window, 'speechSynthesis', { value: V, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    }, ses);
    await ctx.route('**/*', route => {
      const q = route.request(), u = q.url(), m = q.method();
      if (/script\.google(usercontent)?\.com/.test(u)) { let bd = {}; try { bd = JSON.parse(q.postData() || '{}'); } catch (e) {} return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(RESP[bd.action] || { ok: true, prueba: true }) }); }
      if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
      return u.startsWith(base) ? route.continue() : route.abort();
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/serviceWorker/.test(e.message)) errs.push(e.message); });
    await p.goto(base + 'alma/prueba.html?id=pr:p1', { waitUntil: 'load' });
    let abrio = true; try { await p.waitForSelector('.sap .sap-esc iframe', { timeout: 25000 }); } catch (e) { abrio = false; }
    ok(abrio, nom + ' · 7 · el enlace de la prueba la abre en la app');
    if (abrio) {
      await p.waitForTimeout(1500);
      const r = await medir(p);
      if (ipad) ok(r.ew / r.W >= 0.5, nom + ' · 7 · en la app el prototipo ocupa la mitad del ancho o más (' + Math.round(r.ew / r.W * 100) + ' %)');
      else ok(r.eh / r.Hh >= 0.6 && r.ew / r.W >= 0.9, nom + ' · 7 · en la app el prototipo usa todo el ancho y al menos el 60 % del alto (' + Math.round(r.ew) + ' × ' + Math.round(r.eh) + ', ' + Math.round(r.eh / r.Hh * 100) + ' %)');
      ok(await sinMicArriba(p), nom + ' · 7 · en la app arriba no hay micrófono, solo «Más»');
      ok(await cortadas(p) === '', nom + ' · 7 · en la app ninguna píldora ni herramienta queda cortada (' + await cortadas(p) + ')');
      /* Una pantalla viva a la vez: lo de debajo del armazón no se pinta y la física del inicio se detiene; al salir, vuelve */
      const tapa = await p.evaluate(() => { const otros = [].slice.call(document.body.children).filter(x => !x.classList.contains('sap') && x.id !== 'sa-nav-root' && x.getClientRects().length);
        const vivos = otros.concat([].slice.call(document.querySelectorAll('body > :not(.sap) *'))).filter(x => getComputedStyle(x).visibility !== 'hidden' && !x.closest('#sa-nav-root .san-ov > .san-rock')).length;
        return { clase: document.documentElement.classList.contains('sap-tapa'), otros: otros.length, vivos, fisica: window.AlmaFisica ? window.AlmaFisica.estado().corre : null, sap: getComputedStyle(document.querySelector('.sap')).visibility }; });
      ok(tapa.clase && tapa.otros > 0 && tapa.vivos === 0 && tapa.sap === 'visible', nom + ' · 7 · con la prueba abierta lo de debajo no se pinta (' + JSON.stringify(tapa) + ')');
      ok(tapa.fisica !== true, nom + ' · 7 · con la prueba abierta la física del inicio se detiene (' + JSON.stringify(tapa) + ')');
      /* La roca de verdad, viva en la prueba (js/sa-nav.js huecoDe; js/sa-prueba.js armazon y vozRoca) */
      const ROCA = '#sa-nav-root .san-ov > .san-rock';
      const roca = () => p.evaluate(s => { const st = document.querySelector(s), r = st.getBoundingClientRect(), at = document.querySelector('.sap-atras').getBoundingClientRect(), hu = document.querySelector('.sap [data-sa-hueco]');
        const c = { x: r.left + r.width / 2, y: r.top + r.height / 2 }, e = document.elementFromPoint(c.x, c.y), ea = document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2), h = hu && hu.getBoundingClientRect();
        return { x: c.x, y: c.y, w: r.width, vis: getComputedStyle(st).visibility, arriba: !!(e && e.closest(s)), atras: !!(ea && ea.closest('.sap-atras')), lejos: h ? Math.hypot(h.left + h.width / 2 - c.x, h.top + h.height / 2 - c.y) : 1e9,
          tapaAtras: !(r.right <= at.left || r.left >= at.right || r.bottom <= at.top || r.top >= at.bottom), lugar: SANav.tapada().lugar }; }, ROCA);
      let rc = await roca();   // la roca llega a su hueco con su resorte: se le da hasta 2 s para asentarse (antes se medía en pleno viaje)
      for (let i = 0; i < 20 && !(rc.lejos < 6 && rc.lugar === 'hueco'); i++) { await p.waitForTimeout(100); rc = await roca(); }
      ok(rc.vis === 'visible' && rc.arriba && rc.lejos < 6 && rc.lugar === 'hueco', nom + ' · 7 · la roca de verdad se ve en su hueco de la prueba, encima (' + JSON.stringify(rc) + ')');
      ok(rc.atras && !rc.tapaAtras, nom + ' · 7 · la roca no tapa Atrás ni le roba el toque (' + JSON.stringify(rc) + ')');
      const anchos = []; await p.evaluate(() => { window.__suena = 0; window.__habla = 0; const vf = SANav.vozFuera; SANav.vozFuera = function (v) { if (v > 0 && !window.__habla) window.__habla = performance.now(); return vf.apply(this, arguments); };
        SAPrueba.narrar('Hola, este es el paso uno: toca Color y luego Azul.'); }); await p.waitForTimeout(1900);   // el puente de la app no contesta: 0,9 s y va al navegador, que tarda 0,8 s en sonar
      for (let i = 0; i < 12; i++) { anchos.push((await roca()).w); await p.waitForTimeout(80); }
      const sinc = await p.evaluate(() => ({ suena: window.__suena, habla: window.__habla }));
      await p.evaluate(() => SAPrueba.voz.callar());
      ok(sinc.suena > 0 && sinc.habla >= sinc.suena, nom + ' · 7 · la roca empieza a hablar cuando la voz suena, no antes (Decisión 019: ' + Math.round(sinc.habla - sinc.suena) + ' ms)');
      ok(Math.max(...anchos) - Math.min(...anchos) > 3, nom + ' · 7 · la roca se mueve con lo que dice Alma, cuando suena (' + anchos.map(Math.round).join(' ') + ')');
      await p.evaluate(() => { window.__toque = 0; document.querySelector('.sap').addEventListener('sa-roca', () => window.__toque++); });
      rc = await roca(); await p.mouse.click(rc.x, rc.y); await p.waitForTimeout(200);
      ok(await p.evaluate(() => window.__toque) === 1, nom + ' · 7 · un toque a la roca llega a la prueba (sa-roca)');
      await p.evaluate(() => SAPrueba.voz.callar());
      const arrastra = async (x, y) => { const a = await roca(); await p.mouse.move(a.x, a.y); await p.mouse.down(); for (let i = 1; i <= 15; i++) { await p.mouse.move(a.x + (x - a.x) * i / 15, a.y + (y - a.y) * i / 15); await p.waitForTimeout(16); } await p.mouse.up(); await p.waitForTimeout(1300); return roca(); };
      rc = await arrastra(W - 50, Hh * 0.45);
      ok(rc.lejos > 100 && rc.lugar !== 'hueco' && rc.arriba, nom + ' · 7 · la roca se arrastra a otro lugar libre y se queda (' + JSON.stringify(rc) + ')');
      rc = await arrastra(30, 30);
      ok(!rc.tapaAtras && rc.atras, nom + ' · 7 · soltada sobre Atrás, la roca no se queda encima (' + JSON.stringify(rc) + ')');
      await p.click('.sap-atras'); await p.waitForTimeout(700);
      const afuera = () => p.evaluate(() => ({ clase: document.documentElement.classList.contains('sap-tapa'), sap: !!document.querySelector('.sap'), fisica: window.AlmaFisica ? window.AlmaFisica.estado().corre : null, roca: SANav.tapada(), hueco: document.getElementById('sa-nav-root').classList.contains('san-hueco') }));
      /* Al irse la hoja, la roca se queda encima un momento mientras se desvanece (TP_GRACIA de js/sa-nav.js) y luego viaja a su
         lugar: se le dan hasta 3 s. A los 700 ms todavía está de paso (on, hoja), y eso no es una falla. */
      let fuera = await afuera();
      for (let i = 0; i < 23 && (fuera.roca.on || fuera.hueco || fuera.roca.lugar !== null); i++) { await p.waitForTimeout(100); fuera = await afuera(); }
      ok(!fuera.clase && !fuera.sap && fuera.fisica !== false, nom + ' · 7 · al salir de la prueba el inicio vuelve a verse y a moverse (' + JSON.stringify(fuera) + ')');
      ok(!fuera.roca.on && !fuera.hueco && fuera.roca.lugar === null, nom + ' · 7 · al salir, la roca deja el hueco y vuelve a su lugar (' + JSON.stringify(fuera) + ')');
      ok(!errs.length, nom + ' · 7 · sin errores (' + errs.slice(0, 2).join(' · ') + ')');
    }
    await ctx.close();
  }
  srv.close();
  /* 8 · Liviana (Juan, 5-dic-2026: «la prueba del tablero hace crash»): el tope de .github/prueba-liviana.js deja pasar el banco
     inventado y atrapa uno pesado (40 tarjetas de vidrio con will-change, como el tablero que se caía); el armazón le quita
     will-change a toda prueba. */
  const L = require('./prueba-liviana.js');
  const tarjetas = Array.from({ length: 40 }, (_, i) => '<div class="vid" style="--i:' + i + '"></div>').join('');
  const PESADO = BANCO.replace('<div class="tel" id="tel"></div>', '<div class="tel" id="tel" style="position:relative;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:6px">' + tarjetas + '</div>')
    .replace('</style>', '.vid{height:40px;border-radius:10px;background:rgba(255,255,255,.3);backdrop-filter:blur(20px);will-change:transform}</style>');
  /* La sombra que crece con la altura (el tablero, 5-dic-2026): al tocar B la tarjeta «cae» desde 900 px y su sombra mide miles */
  const SOMBRA = BANCO.replace('</style>', '.cae{width:160px;height:90px;border-radius:20px;background:rgba(255,255,255,.6);backdrop-filter:blur(8px)}</style>').replace('<div class="tel" id="tel"></div>', '<div class="tel" id="tel"><div class="cae" id="cae"></div></div>')
    .replace('</script></body>', "document.querySelectorAll('[data-f]').forEach(function(b){b.addEventListener('click',function(){var t0=performance.now();(function f(t){var a=Math.max(0,900*(1-(t-t0)/1500));var c=document.getElementById('cae');c.style.translate='0 '+(-a)+'px';c.style.boxShadow='0 '+(20+a*1.8)+'px '+(40+a*2.6)+'px -28px rgba(0,0,0,.6)';if(a>0)requestAnimationFrame(f)})(t0)})});</script></body>");
  /* Lo pesado detrás de un botón del banco que NO es opción del guion (Juan, 11-dic-2026: «Tablero oficial: el teléfono
     (menú)» pasaba y en el iPhone la app se apagaba): «Simular un toque» arranca temporizadores y bucles que nadie para.
     Solo el recorrido de Juan (cada herramienta y cada botón) llega a él. */
  const DEMOS = BANCO.replace('</script></body>', "document.getElementById('simular').addEventListener('click',function(){for(var i=0;i<5;i++){setInterval(function(){},200);(function f(){requestAnimationFrame(f)})()}});</script></body>");
  for (const [W, Hh] of [[390, 844], [820, 1180]]) {
    const liv = await L.medir(b, BANCO, GUION, W, Hh), pes = await L.medir(b, PESADO, GUION, W, Hh), som = await L.medir(b, SOMBRA, GUION, W, Hh), dem = await L.medir(b, DEMOS, GUION, W, Hh);
    ok(!dem.pasa && dem.falla.some(x => /^temporizadores/.test(x)) && dem.falla.some(x => /^bucles/.test(x)), 'liviana ' + W + '×' + Hh + ' · 8 · lo que deja andando un botón del banco (no del guion) no pasa el tope (' + JSON.stringify(dem.max) + ' · ' + dem.toques + ' toques)');
    ok(!som.pasa && som.falla.some(x => /^capaMayor/.test(x)), 'liviana ' + W + '×' + Hh + ' · 8 · una sombra que crece con la altura en la caída no pasa el tope (' + JSON.stringify(som.max) + ')');
    ok(liv.pasa, 'liviana ' + W + '×' + Hh + ' · 8 · el banco inventado pasa el tope (' + JSON.stringify(liv.max) + (liv.falla.concat(liv.errores).join(' · ') ? ' · ' + liv.falla.concat(liv.errores).join(' · ') : '') + ')');
    ok(!pes.pasa && pes.falla.some(x => /^vidrio/.test(x)), 'liviana ' + W + '×' + Hh + ' · 8 · una prueba con 40 tarjetas de vidrio no pasa el tope (' + JSON.stringify(pes.max) + ')');
    ok(pes.max.capasFijas === 0, 'liviana ' + W + '×' + Hh + ' · 8 · el armazón le quita will-change a la prueba (capas fijas: ' + pes.max.capasFijas + ')');
  }
  await b.close(); fs.rmSync(dir, { recursive: true, force: true });
  if (fallo) process.exit(1);
  console.log('Armazón de las pruebas en el navegador: OK.');
})();
