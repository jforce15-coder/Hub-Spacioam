/* Prueba de «Revisar deslizando» en Correos (Juan, 16-dic-2026, specs/2026-12-17-correo-deslizar), sin red ni Gmail.
   1. Los gestos (alma/correos.html, bloque GESTO): derecha = Listo, izquierda = Después, arriba = Responder; un
      arrastre corto o en diagonal no hace nada; el tinte crece con el arrastre.
   2. La pila: primero lo que pide respuesta, luego autorización y para leer, sin repetidos.
   3. «Mejorar con Alma» (apps-script/correo.js) devuelve el texto mejorado y NUNCA envía (no encola nada en el puente).
   4. «Enviar» desde la hoja manda TU texto al hilo de ese correo por el puente y deja el hilo como enviado.
   5. Solo el administrador principal; sin texto o sin correo, dice qué pasa.
   node .github/correo-deslizar.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

/* 1 y 2 · el bloque puro de la página */
const html = fs.readFileSync(path.join(RAIZ, 'alma', 'correos.html'), 'utf8');
const blq = html.match(/\/\* GESTO-INICIO[\s\S]*?\/\* GESTO-FIN \*\//);
ok(!!blq, 'correos.html trae el bloque GESTO');
vm.runInThisContext(fs.readFileSync(path.join(RAIZ, 'js', 'sa-deslizar.js'), 'utf8'));   // la regla única de los gestos (Decisión 093)
ok(/sa-deslizar\.js/.test(html), 'correos.html carga la regla única de los gestos (js/sa-deslizar.js)');
const G = new Function(blq[0] + '\nreturn CORREO_GESTO;')();
ok(G.decidir(140, 10) === 'listo', 'derecha = Listo');
ok(G.decidir(-140, 20) === 'despues', 'izquierda = Después');
ok(G.decidir(10, -140) === 'responder', 'arriba = Responder');
ok(G.decidir(30, -40) === '', 'un arrastre corto no hace nada');
ok(G.decidir(0, 160) === '', 'hacia abajo no hace nada');
ok(G.decidir(-120, -130) === 'responder' && G.decidir(130, -120) === 'listo', 'en diagonal gana el eje más largo');
const t1 = G.tinte(45, 0), t2 = G.tinte(0, -200);
ok(t1.k === 'listo' && t1.f === 0.5, 'el tinte de Listo crece con el arrastre');
ok(t2.k === 'responder' && t2.f === 1, 'el tinte de Responder llega a 1 y no pasa');
const P = G.pila({ responder: [{ id: 'a' }, { id: 'b' }], autorizacion: [{ id: 'b' }, { id: 'c' }], proyectos: [{ correos: [{ id: 'd' }, { id: 'a' }] }] });
ok(P.map(x => x.id).join() === 'a,b,c,d', 'la pila: responder, autorización y para leer, sin repetidos');
ok(P[0].tipo === 'responder' && P[2].tipo === 'autorizacion' && P[3].tipo === 'leer', 'cada ficha sabe de qué tipo es');
ok(G.pila(null).length === 0, 'sin datos, la pila está vacía');
ok(G.iniciales('Banco de ejemplo') === 'BD' && G.iniciales('ana@socio.test') === 'AS', 'iniciales del remitente');

/* la hoja: «Mejorar con Alma» solo pide «mejorar»; «Enviar» es otro botón */
const mej = html.match(/boton\("Mejorar con Alma", "si", function \(b\) \{[\s\S]*?\}\)\);\n/);
ok(!!mej && /accion: "mejorar"/.test(mej[0]) && !/accion: "(contestar|involucrar|hilo)"/.test(mej[0]), 'Mejorar con Alma nunca envía: solo trae el texto mejorado');
ok(/boton\("Enviar", "", function \(b\) \{[\s\S]{0,300}accion: "contestar"/.test(html), 'Enviar es su propio botón');
ok(/vuelve mañana a las 8/.test(html) && /archivado en Gmail/.test(html), 'Listo dice que se archiva en Gmail y Después cuándo vuelve');

/* 3, 4 y 5 · el servidor con dobles */
function caja(o) {
  o = o || {};
  const encolados = [], guardados = [], modelo = [];
  const correos = [['m1', 'juan@ejemplo.test', 'h1', 'ana@socio.test', 'Ana', 'Llegada el viernes', '2026-12-16', '¿Puedo llegar a las 3?', 'normal']];
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp,
    CFG: { MODELO_REDACTOR: 'redactor' },
    areasAdmin_: () => o.admin !== false,
    hojaCrear_: () => ({ getLastColumn: () => 99, getLastRow: () => correos.length + 1, getRange: () => ({ getValues: () => correos.map(r => { const x = r.slice(); while (x.length < 40) x.push(''); return x; }) }) }),
    agFilas_: () => o.hilos || [], agGuardar_: (sh, cab, h) => guardados.push(Object.assign({}, h)),
    audienciaBloque_: () => '',
    claude_: (mod, max, sys, usr) => { modelo.push({ sys, usr }); return o.sinRespuesta ? '' : 'Hola Ana, claro que sí: te esperamos a las 3.'; }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'correo.js'), 'utf8'), ctx, { filename: 'correo.js' });
  ctx.correoCuenta_ = c => (c === 'juan@ejemplo.test' ? { cuenta: c } : null);
  ctx.correoEncolar_ = (c, accs) => encolados.push(...accs);
  return { ctx, encolados, guardados, modelo };
}
let c = caja();
let r = c.ctx.correoApi_({}, { accion: 'mejorar', id: 'm1', texto: 'si puede llegar a las 3' });
ok(r.ok && /Ana/.test(r.texto), 'Mejorar con Alma devuelve el texto mejorado');
ok(c.encolados.length === 0 && c.guardados.length === 0, 'Mejorar con Alma no envía ni guarda nada');
ok(/No inventes datos/.test(c.modelo[0].sys) && /Llegada el viernes/.test(c.modelo[0].usr), 'Alma mejora con el asunto y sin inventar datos');
ok(!c.ctx.correoApi_({}, { accion: 'mejorar', id: 'm1', texto: '  ' }).ok, 'sin texto, pide escribir algo primero');
ok(!caja({ sinRespuesta: true }).ctx.correoApi_({}, { accion: 'mejorar', id: 'm1', texto: 'x' }).ok, 'si el modelo no responde, lo dice');
ok(!caja({ admin: false }).ctx.correoApi_({}, { accion: 'mejorar', id: 'm1', texto: 'x' }).ok, 'mejorar es solo del administrador principal');

c = caja();
r = c.ctx.correoApi_({}, { accion: 'contestar', id: 'm1', texto: 'Hola Ana, sí.' });
ok(r.ok && r.estado === 'enviado', 'Enviar deja el hilo como enviado');
ok(c.encolados.length === 1 && c.encolados[0].accion === 'responder' && c.encolados[0].hilo === 'h1' && c.encolados[0].texto === 'Hola Ana, sí.', 'Enviar manda TU texto al hilo de ese correo por el puente');
ok(c.guardados[0].borrador === 'Hola Ana, sí.' && c.guardados[0].sola === '', 'el hilo guarda lo que mandaste y no queda en «responde sola»');
ok(!c.ctx.correoApi_({}, { accion: 'contestar', id: 'nada', texto: 'x' }).ok, 'un correo que no existe no se envía');
ok(!c.ctx.correoApi_({}, { accion: 'contestar', id: 'm1', texto: '' }).ok, 'sin texto no se envía');
ok(!caja({ admin: false }).ctx.correoApi_({}, { accion: 'contestar', id: 'm1', texto: 'x' }).ok, 'contestar es solo del administrador principal');

process.exit(fallo);
