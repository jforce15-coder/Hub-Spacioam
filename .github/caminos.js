/* Prueba del plan antes de ejecutar (apps-script/caminos.js; specs/2026-12-13-alma-orquestadora, T2). Sin red ni IA.
   1. caminoPlan_ con 3 pedidos de ejemplo: el enlace público de un anuncio → Hospitable por API, sin navegador; un cambio
      en el editor de Hospitable → la receta del editor; las fotos de dos anuncios → Navegador, un anuncio por aparato, con
      el Revisor mirando la página pública.
   2. caminoRevisar_: un camino más lento sin porqué se devuelve; nada secreto ni pagos; ninguna parte repetida; reservar
      se detiene antes de confirmar; los roles que el pedido permite.
   3. Estático: la herramienta repartir se niega sin plan y la planear pasa por caminoRevisar_.
   node .github/caminos.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math };
vm.createContext(ctx);
vm.runInContext(leer('cuatro.js'), ctx, { filename: 'cuatro.js' });
vm.runInContext(leer('caminos.js'), ctx, { filename: 'caminos.js' });

/* 1. Tres pedidos de ejemplo */
const a = ctx.caminoPlan_('Pásame el enlace público de Airbnb del anuncio del apartamento de prueba');
ok(a.camino === 'api' && /Hospitable por API.*sin abrir pestañas/.test(a.texto), 'enlace público de un anuncio → Hospitable por API, sin navegador');
const b = ctx.caminoPlan_('Cambia en Hospitable el texto de la regla de bienvenida');
ok(b.camino === 'receta' && /receta del editor.*esperar 4 s/i.test(b.texto), 'cambio en el editor de Hospitable → la receta del editor (reemplazar, tecla, esperar, salir)');
const c = ctx.caminoPlan_('Sube las fotos corregidas de los anuncios de prueba 1111111 y 2222222');
ok(c.camino === 'navegador' && /un anuncio por aparato; el Revisor/.test(c.texto), 'fotos de anuncios → Navegador, un anuncio por aparato, con el Revisor en la página pública');
ok(ctx.caminoPlan_('Bloquear el calendario de Mónaco por la transición de venta').camino === 'api' && /bloquear_calendario/.test(ctx.caminoPlan_('Bloquea en Hospitable todas las fechas disponibles de Mónaco').texto), 'bloquear el calendario → Hospitable por API (el Navegador prepara y Juan aprueba), sin pestañas');
ok(ctx.caminoPlan_('Busca 3 hoteles en Antigua con su precio').camino === 'api', 'una búsqueda en la web → la búsqueda web (sin pestaña)');

/* 2. La revisión */
const R = (p, ped, sug) => ctx.caminoRevisar_(p, ped || null, sug || a);
const parte = (rol, objetivo, aparato) => ({ rol, objetivo, aparato });
ok(!R({ texto: 'Abrir Airbnb en la pestaña y copiar el enlace', camino: 'navegador', partes: [parte('navegador', 'Abrir el anuncio en Airbnb y copiar el enlace')] }).ok, 'navegar lo que la API ya trae se devuelve (sin porqué)');
ok(R({ texto: 'Abrir Airbnb en la pestaña y copiar el enlace', camino: 'navegador', porque_no: 'El anuncio todavía no está conectado a Hospitable', partes: [parte('navegador', 'Abrir el anuncio en Airbnb y copiar el enlace')] }).ok, 'con el porqué del camino más lento, pasa');
const bueno = R({ texto: 'Hospitable por API, sin navegador', camino: 'api', partes: [parte('navegador', 'Traer el enlace con ver_propiedad', 'ipad')] });
ok(bueno.ok && bueno.plan.partes[0].aparato === 'ipad' && bueno.plan.texto === 'Hospitable por API, sin navegador', 'un plan bueno sale limpio, con el aparato si el plan lo fija');
ok(!R({ texto: 'corto', camino: 'api', partes: [parte('navegador', 'Traer el enlace con ver_propiedad')] }).ok, 'sin la frase del plan (la píldora), no pasa');
ok(!R({ texto: 'Hospitable por API, sin navegador', camino: 'atajo', partes: [parte('navegador', 'Traer el enlace con ver_propiedad')] }).ok, 'el camino es un escalón de la escalera');
ok(!R({ texto: 'Hospitable por API, sin navegador', camino: 'api', partes: [] }).ok, 'sin partes, no pasa');
ok(!R({ texto: 'Hospitable por API, sin navegador', camino: 'api', partes: [parte('navegador', 'Traer el enlace con ver_propiedad'), parte('navegador', 'Traer  el enlace con ver_propiedad')] }).ok, 'una parte repetida no pasa: nada se hace dos veces');
ok(!R({ texto: 'Entrar con la contraseña del anuncio', camino: 'api', partes: [parte('navegador', 'Traer el enlace con ver_propiedad')] }).ok, 'una contraseña en el plan no pasa');
ok(!R({ texto: 'Pagar la noche de hotel', camino: 'api', partes: [parte('navegador', 'Pagar la noche de hotel en la página')] }, null, { camino: 'navegador' }).ok, 'un pago no es una parte (se detiene en Aprobar pago)');
const rs = R({ texto: 'Reservar el hotel elegido', camino: 'navegador', partes: [parte('navegador', 'Reservar el hotel más barato en la página')] }, null, { camino: 'navegador' });
ok(rs.ok && /sin confirmar: se detiene antes de reservar/.test(rs.plan.partes[0].objetivo) && rs.avisos.length, 'reservar: la parte llega hasta antes de confirmar (el sí es de Juan)');
ok(!R({ texto: 'Buscar el horario del museo en la web', camino: 'api', partes: [parte('navegador', 'Buscar el horario del museo')] }, { roles: ['buscador'] }).ok, 'solo los roles que el pedido permite');
ok(!R({ texto: 'Muchas partes a la vez', camino: 'api', partes: [1, 2, 3, 4, 5, 6, 7].map(i => parte('buscador', 'Buscar el dato número ' + i)) }).ok, 'máximo 6 partes');
ok(!R({ texto: 'Un anuncio por aparato', camino: 'navegador', partes: [parte('navegador', 'Subir las fotos del anuncio 1', 'android')] }, null, c).ok, 'el aparato es ipad, iphone o vacío');

/* 3. Estático */
const L = leer('cuatrolanzar.js');
ok(/nombre === 'repartir' && !\(ped && ped\.plan && !ped\.plan\.solo_previos\)\) return \{ ok: false, seguir: true, error: 'Primero el plan/.test(L), 'repartir se niega sin plan (cuatrolanzar.js)');
ok(/caminoRevisar_\(inp, ped, caminoPlan_\(/.test(L) && L.indexOf("T('planear'") >= 0 && L.indexOf("T('planear'") < L.indexOf("T('repartir'"), 'planear pasa por caminoRevisar_ y va antes de repartir');
ok(/cuatroLHerramientas_\(como, arr\.ped, base\)/.test(L), 'quien ayuda con una parte usa las herramientas del rol de esa parte');

if (fallo) { console.log('::error::El plan antes de ejecutar no cumple (apps-script/caminos.js).'); process.exit(1); }
console.log('Plan antes de ejecutar: cumple.');
