/* Prueba de las reseñas (apps-script/resenas.js) con dobles: Epi, la apelación, los avisos y WhatsApp, sin red.
   10-dic-2026 (#1524): la reseña negativa de Bonadiez 1001 nunca le llegó a Juan y Alma no tenía cómo leerla.
   1. ver_resenas con «bonadiez 1001» (o «Bonadiez-1001») y max_estrellas 3: solo la de 2 ★ de esa propiedad.
   2. Sin ratingGeneral, las estrellas salen del promedio de las categorías.
   3. analizar:true llama a la apelación una vez y trae reporte.apelacion.viable.
   4. Nada que coincida: resenas vacío, nota y propiedades_parecidas.
   5. Epi falla: ok:false con «no inventes».
   6. Aviso de reseña negativa: la de 2 ★ de hace 2 días sí (chat y WhatsApp una vez); la de 5 ★ y la de hace 40 días no;
      la segunda corrida no repite; máximo 3 por corrida.
   7. Sin administrador: error.
   Reseñas difíciles (#1878, Juan, 10 y 12-dic-2026). Decisión 113 (docs/decisiones/113-resenas-dificiles.md)
   8. resenasResponder_. Decisión 168 (docs/decisiones/168-resenas-dificiles-se-responden-solas.md): la de 2 ★ de hace 12 días se publica sola UNA vez y se lo cuenta a Juan, 0 WhatsApp; la de
      5 días y la de 5 ★ no; la de 40 días se marca sin nada. Lo delicado, un texto que se disculpa dos veces o RESENAS_AUTO = no
      → no publica: tarjeta con sus 3 opciones; solo «Publicar esta respuesta» publica, y el texto que Juan vio.
   9. ver_resenas con responder: sin confirmado da el texto sin publicar; con confirmado y texto publica una vez ese texto en esa
      reseña; un administrador que no es el principal no puede.
   10. El aviso del día que llega trae el plan de acción (limpieza con Epi) y el tope US$ 117 (5 % de 2333.33).
   11. ver_resenas con para_socio: reporte_socio sin el nombre del huésped ni montos.
   node .github/resenas.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const AHORA = new Date('2026-12-10T15:00:00Z');
const hace = d => new Date(AHORA.getTime() - d * 864e5).toISOString().slice(0, 10);
const BASE = () => [
  { id: 'r1', propiedad: 'Z15 - Bonadiez - 1001', platform: 'airbnb', guest: 'Huésped Prueba', checkIn: hace(6), reviewedAt: hace(2), ratingGeneral: 2, ratingLimpieza: 2, llegada: 4, comentario: 'El apartamento estaba sucio.' },
  { id: 'r2', propiedad: 'Z15 - Bonadiez - 1001', platform: 'airbnb', guest: 'Otra Persona', checkIn: hace(12), reviewedAt: hace(5), ratingGeneral: 5, comentario: 'Todo perfecto.' },
  { id: 'r3', propiedad: 'Z10 - Airali - 1401', platform: 'booking', guest: 'Huésped Tres', checkIn: hace(8), reviewedAt: hace(3), ratingLimpieza: 2, exactitud: 3, comunicacion: 4, comentario: 'Regular.' },
  { id: 'r4', propiedad: 'Z10 - Airali - 1401', platform: 'airbnb', guest: 'Huésped Vieja', checkIn: hace(45), reviewedAt: hace(40), ratingGeneral: 2, comentario: 'Hace mucho.' }
];

const BUENO = 'Muchas gracias por tomarte el tiempo de contarnos cómo fue tu estadía. Ya estamos tomando medidas para mejorar.';
function caja(o) {
  o = o || {};
  const props = {}, cache = {}, llamadas = { epi: 0, apel: 0, pend: [], wa: [], push: 0, resp: [], pub: [] }, cards = [], resueltas = [];
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, isNaN, parseFloat, parseInt,
    CFG: { TZ: 'America/Guatemala', HUB_URL: 'https://hub.prueba' }, ahora_: () => AHORA,
    Utilities: { formatDate: d => new Date(d.getTime() - 6 * 3600000).toISOString().slice(0, 10) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = v; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; } }) },
    epiPost_: (a) => { llamadas.epi++; if (o.epiFalla) throw new Error('Epi HTTP 500'); return { ok: true, data: { reviews: JSON.stringify(o.reviews || BASE()) } }; },
    lista_: x => { if (Array.isArray(x)) return x; try { const p = JSON.parse(x); return Array.isArray(p) ? p : []; } catch (e) { return []; } },
    hubApelacion_: (rev, c) => { llamadas.apel++; llamadas.ultimaRev = rev; return { ok: true, data: { viable: true, probabilidad: 'media', resumen: 'La limpieza se puede discutir.', razones: [{ politica: 'Contenido irrelevante', porque: 'prueba' }], falta: '', mensaje: 'Hello Airbnb' } }; },
    agPrincipal_: () => ({ nombre: 'Juan', email: 'juan@prueba', tels: ['50200000000'], principal: true }),
    pendAvisar_: (adm, texto, op) => { llamadas.pend.push({ texto, op }); return true; },
    pushA_: () => { llamadas.push++; },
    waEnviar_: (n, t) => { llamadas.wa.push(t); },
    hubRespuestaReview_: (rev, contexto, ajuste, previo) => { llamadas.resp.push({ rev, contexto, ajuste, previo }); return { ok: true, texto: o.texto || (ajuste ? 'Gracias por tu comentario (' + ajuste + '): ya estamos tomando medidas.' : BUENO) }; },
    hubPublicarRespuesta_: (uuid, texto) => { llamadas.pub.push({ uuid, texto }); return o.pubError ? { ok: false, error: o.pubError } : { ok: true }; },
    conCandado_: (fn, op) => o.ocupado ? op.ocupado : fn(),
    claude_: (m, n, sys, usr) => { llamadas.clasif = (llamadas.clasif || 0) + 1; return o.clasif === undefined ? '{"delicada":false,"idioma":"inglés"}' : o.clasif; },
    PEND_CAB_: ['id', 'tarjeta', 'detalle'], pcSucio_() {}, pendResolver_: (ses, id) => { resueltas.push(id); },
    pendCrear_: (adm, c, op) => { if (!ctx.decisionContexto_(c.contexto)) return null; if (o.sinHoja) return { sin_hoja: true }; const x = { id: 'c' + cards.length, fila: cards.length + 2, tarjeta: JSON.stringify(c.tarjeta), detalle: op.detalle, origen: op.origen, ctx: c.contexto }; cards.push(x); return x; },
    hojaPend_: () => ({ getRange: (f, k) => ({ setValue: val => { cards[f - 2][['id', 'tarjeta', 'detalle'][k - 1]] = val; } }) }),
    decisionContexto_: x => x.pasaba && x.problema && x.necesito && x.opciones.length > 1 && x.opciones.indexOf(x.recomendada.texto) >= 0 && x.recomendada.porque,
    esAdminPrincipal_: a => !!(a && a.principal)
  };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'reportemes.js'), 'utf8'), ctx, { filename: 'reportemes.js' });
  ctx.rmesFilas_ = () => ['2026-08', '2026-09', '2026-10', '2026-11'].map((mes, i) => ({ prop: i ? 'Z15 - Bonadiez - 1001' : 'Otra - 0001', mes, bruto: [9999, 2000, 2400, 2600][i], noches: 10, adr: 100, ocupAj: 0.5 }))
    .concat([{ prop: 'Z15 - Bonadiez - 1001', mes: '2026-06', bruto: 50, noches: 1, adr: 50, ocupAj: 0.1 }]);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'resenas.js'), 'utf8'), ctx, { filename: 'resenas.js' });
  return { ctx, llamadas, props, cache, cards, resueltas };
}
const JUAN = { nombre: 'Juan', principal: true };

/* ── 1 ── */
{
  const c = caja(), r = c.ctx.verResenas_(JUAN, { propiedad: 'bonadiez 1001', max_estrellas: 3 });
  ok(r.ok && r.resenas.length === 1 && r.resenas[0].id === 'r1' && r.resenas[0].estrellas === 2 && r.resenas[0].categorias.limpieza === 2, '1 · «bonadiez 1001» con 3 ★ o menos: solo la de 2 ★');
  const g = c.ctx.verResenas_(JUAN, { propiedad: 'Bonadiez-1001', max_estrellas: 3 });
  ok(g.ok && g.resenas.length === 1 && g.resenas[0].id === 'r1', '1 · «Bonadiez-1001» con guion también');
  ok(c.llamadas.epi === 1, '1 · Epi se leyó una sola vez (caché)');
  ok(!r.reporte && c.llamadas.apel === 0, '1 · sin analizar no llama a la apelación');
}
/* ── 2 ── */
{
  const r = caja().ctx.verResenas_(JUAN, { propiedad: 'airali' });
  ok(r.ok && r.resenas.length === 1 && r.resenas[0].estrellas === 3, '2 · sin ratingGeneral: promedio de 2, 3 y 4 = 3 ★ (y la de hace 40 días no entra en 30)');
}
/* ── 3 ── */
{
  const c = caja(), r = c.ctx.verResenas_(JUAN, { propiedad: 'bonadiez 1001', max_estrellas: 3, analizar: true });
  ok(c.llamadas.apel === 1 && r.reporte && r.reporte.apelacion.viable === true && r.reporte.resena.id === 'r1' && /no lo leas entero/.test(r.nota), '3 · analizar: una apelación y el reporte con viable');
  ok(c.llamadas.ultimaRev.listing === 'Z15 - Bonadiez - 1001' && c.llamadas.ultimaRev.general === 2, '3 · la apelación recibe la propiedad y las estrellas');
}
/* ── 4 ── */
{
  const r = caja().ctx.verResenas_(JUAN, { propiedad: 'Bonadiez 2002' });
  ok(r.ok && r.resenas.length === 0 && /no inventes/.test(r.nota) && r.propiedades_parecidas.indexOf('Z15 - Bonadiez - 1001') >= 0, '4 · nada que coincida: vacío, nota y propiedades parecidas');
}
/* ── 5 ── */
{
  const r = caja({ epiFalla: true }).ctx.verResenas_(JUAN, { propiedad: 'bonadiez' });
  ok(r.ok === false && /no inventes/.test(r.error), '5 · Epi falla: error con «no inventes»');
}
/* ── 6 ── */
{
  const c = caja();
  c.ctx.resenasNegativasAvisar_();
  const ids = JSON.parse(c.props.RESENAS_AVISADAS || '[]');
  ok(c.llamadas.pend.length === 2 && c.llamadas.wa.length === 2 && /Bonadiez/.test(c.llamadas.pend[0].texto), '6 · avisa las 2 negativas recientes (la de Bonadiez primero), chat y WhatsApp una vez cada una');
  ok(/Apelación: viable/.test(c.llamadas.pend[0].texto) && /pídemelo/.test(c.llamadas.pend[0].texto) && !/Hello Airbnb/.test(c.llamadas.pend[0].texto), '6 · el reporte dice si la apelación es viable y ofrece el mensaje sin pegarlo');
  ok(ids.indexOf('r1') >= 0 && ids.indexOf('r4') >= 0 && ids.indexOf('r2') < 0, '6 · la de 5 ★ no se marca; la de hace 40 días se marca sin avisar');
  ok(!c.llamadas.pend.some(p => /Hace mucho/.test(p.texto)), '6 · la de hace 40 días no se avisa');
  c.ctx.resenasNegativasAvisar_();
  ok(c.llamadas.pend.length === 2 && c.llamadas.wa.length === 2, '6 · la segunda corrida no repite');
  const muchas = [1, 2, 3, 4, 5].map(i => ({ id: 'm' + i, propiedad: 'Z10 - Airali - 1401', guest: 'Huésped Prueba', reviewedAt: hace(i), ratingGeneral: 1 }));
  const d = caja({ reviews: muchas }); d.ctx.resenasNegativasAvisar_();
  ok(d.llamadas.pend.length === 3, '6 · como mucho 3 por corrida');
  d.ctx.resenasNegativasAvisar_();
  ok(d.llamadas.pend.length === 5, '6 · las que faltaban salen en la corrida siguiente');
}
/* ── 7 ── */
{
  const r = caja().ctx.verResenas_(null, { propiedad: 'bonadiez' });
  ok(r.ok === false && /administradores/.test(r.error), '7 · sin administrador: error');
}
/* ── 8 ── */
{
  const rv = [
    { id: 'p1', propiedad: 'Z15 - Bonadiez - 1001', platform: 'airbnb', guest: 'Huésped Prueba', reviewedAt: hace(12), ratingGeneral: 2, comentario: 'Sucio.' },
    { id: 'p2', propiedad: 'Z15 - Bonadiez - 1001', platform: 'airbnb', guest: 'Huésped Dos', reviewedAt: hace(5), ratingGeneral: 2, comentario: 'Reciente.' },
    { id: 'p3', propiedad: 'Z10 - Airali - 1401', platform: 'airbnb', guest: 'Huésped Tres', reviewedAt: hace(12), ratingGeneral: 5, comentario: 'Bien.' },
    { id: 'p4', propiedad: 'Z10 - Airali - 1401', platform: 'airbnb', guest: 'Huésped Vieja', reviewedAt: hace(40), ratingGeneral: 2, comentario: 'Vieja.' }
  ];
  const c = caja({ reviews: rv });
  c.ctx.resenasResponder_();
  const ids = JSON.parse(c.props.RESENAS_RESP_PROPUESTAS || '[]');
  ok(c.llamadas.pub.length === 1 && c.llamadas.pub[0].uuid === 'p1' && c.llamadas.pub[0].texto === BUENO, '8 · a los 12 días: la publica sola, una vez');
  ok(c.llamadas.resp.length === 1 && c.llamadas.resp[0].contexto.indexOf(c.ctx.RESENAS_TONO_) === 0 && /inglés/.test(c.llamadas.resp[0].contexto) && !('comentario' in c.llamadas.resp[0].rev) && c.llamadas.resp[0].rev.huesped === 'Huésped', '8 · pide el tono de Juan en el idioma de la reseña; quien escribe no ve la reseña, solo el primer nombre');
  ok(c.llamadas.pend.length === 1 && /Respondí en público/.test(c.llamadas.pend[0].texto) && c.llamadas.pend[0].op.clasif.tipo === 'aviso' && c.llamadas.wa.length === 0, '8 · se lo cuenta a Juan como aviso (no le pide nada) y sin WhatsApp');
  ok(ids.indexOf('p1') >= 0 && ids.indexOf('p4') >= 0 && ids.indexOf('p2') < 0 && ids.indexOf('p3') < 0, '8 · la de hace 40 días se marca sin nada; la de 5 días y la de 5 ★ no');
  c.ctx.resenasResponder_();
  ok(c.llamadas.pub.length === 1 && c.llamadas.pend.length === 1, '8 · la segunda corrida no repite');
  /* la que se propuso antes y seguía esperando «publícala» */
  const v = caja({ reviews: rv }); v.props.RESENAS_RESP_PROPUESTAS = '["p1"]'; v.props.RESENAS_BORRADORES = '{"p1":"Viejo."}'; v.ctx.resenasResponder_(); v.ctx.resenasResponder_();
  ok(v.llamadas.pub.length === 1 && v.llamadas.pub[0].texto === BUENO, '8 · la que esperaba un «publícala» sale sola una vez, con el tono nuevo');
  /* delicada, texto que se disculpa y apagado → decisión de Juan */
  const uno = (com, o) => { const k = caja(Object.assign({ reviews: [Object.assign({}, rv[0], { comentario: com })] }, o)); if (o && o.apagado) k.props.RESENAS_AUTO = 'no'; k.ctx.resenasResponder_(); k.ctx.resenasResponder_(); return k; };
  const del = uno('Me robaron la mochila y llamé a la policía.'), disc = uno('Sucio.', { texto: 'Gracias por tu comentario. Lamentamos mucho lo que pasó en tu estadía.' }), apa = uno('Sucio.', { apagado: true });
  [[del, 'lo delicado'], [disc, 'un texto que se disculpa'], [apa, 'RESENAS_AUTO = no']].forEach(([k, q]) => ok(k.llamadas.pub.length === 0 && k.cards.length === 1 && JSON.parse(k.cards[0].tarjeta).opciones.length === 3 && k.cards[0].ctx.recomendada.texto === 'Publicar esta respuesta', '8 · ' + q + ': no publica, UNA tarjeta con sus 3 opciones'));
  ok(disc.llamadas.resp.length === 2 && /se disculpa/.test(disc.llamadas.resp[1].ajuste), '8 · un texto que se disculpa se corrige una vez antes de preguntar');
  const x = del.cards[0], otra = del.ctx.resenaTarjetaRespondida_({}, JUAN, x, 'que diga que ya cambiamos la cerradura');
  ok(otra.ok && del.llamadas.pub.length === 0 && /¿La publico\?/.test(otra.respuesta) && del.resueltas.length === 0, '8 · su propia versión: la redacta y la muestra, sin publicar');
  const visto = JSON.parse(x.tarjeta).envio.texto, si = del.ctx.resenaTarjetaRespondida_({}, JUAN, x, 'Publicar esta respuesta');
  ok(si.ok && del.llamadas.pub.length === 1 && del.llamadas.pub[0].texto === visto && del.resueltas.length === 1, '8 · con «Publicar esta respuesta» sale el texto que vio');
  const no = apa.ctx.resenaTarjetaRespondida_({}, JUAN, apa.cards[0], 'No responder en público'); apa.ctx.resenasResponder_();
  ok(no.ok && apa.llamadas.pub.length === 0 && apa.resueltas.length === 1 && apa.cards.length === 1, '8 · «No responder»: no publica ni vuelve a preguntar');
  ok(apa.ctx.resenaTarjetaRespondida_({}, { principal: false }, apa.cards[0], 'Publicar esta respuesta').ok === false && apa.llamadas.pub.length === 0, '8 · otro administrador no puede publicar');
  const cerr = uno('Sucio.', { pubError: 'Hospitable no permite responder esta reseña.' }), perm = uno('Sucio.', { pubError: 'El token de Hospitable no tiene el permiso reviews:write.' });
  ok(cerr.llamadas.pend.length === 1 && /ya no acepta respuesta/.test(cerr.llamadas.pend[0].texto), '8 · si la plataforma ya no deja, se lo cuenta a Juan');
  const pasa = uno('Sucio.', { pubError: 'Hospitable respondió 503' }), sinIA = uno('Sucio.', { clasif: '' }), duda = uno('Texto en otro idioma.', { clasif: '{"delicada":true,"idioma":"alemán"}' }), ocup = uno('Sucio.', { ocupado: true }), perd = uno('Me robaron.', { sinHoja: true });
  ok(pasa.llamadas.pub.length === 2 && !pasa.cards.length && !pasa.llamadas.pend.length, '8 · un fallo pasajero se reintenta la hora siguiente, sin preguntar');
  ok(!sinIA.llamadas.pub.length && !sinIA.cards.length, '8 · sin clasificar no publica: espera la hora siguiente');
  ok(!duda.llamadas.pub.length && duda.cards.length === 1, '8 · lo que el clasificador ve delicado, en cualquier idioma, le toca a Juan');
  ok(!ocup.llamadas.pub.length && !ocup.cards.length, '8 · con el candado ocupado no publica');
  ok(!perd.props.RESENAS_ESPERAN, '8 · si la tarjeta no se guardó, no se da por preguntada');
  const dos = uno('Sucio.'); dos.props.RESENAS_RESP_PROPUESTAS = '[]'; dos.ctx.resenasResponder_(); ok(dos.llamadas.pub.length === 1 && dos.ctx.resenaPublicar_('p1', BUENO).ya === true && dos.llamadas.pub.length === 1, '8 · lo ya publicado nunca sale dos veces, aunque se pierda la marca');
  ok(cerr.llamadas.pub.length === 1 && !cerr.cards.length && perm.cards.length === 1, '8 · si ya tiene respuesta se da por hecha; si falta un permiso, se le dice a Juan');
  /* las reglas, con frases que sí y que no */
  const D = c.ctx.resenaDelicada_, M = c.ctx.resenaTextoMal_;
  ['Un hombre entró a robar', 'Se metieron ladrones', 'Me golpearon', 'Me sentí acosada', 'El guardia nos discriminó', 'Nos intoxicamos con la comida', 'Mi hija se quebró el brazo', 'Se lastimó la rodilla', 'Los demandaré', 'I am suing you', 'A burglar broke in', 'We ended in the emergency room', 'My wife was hurt', 'Se incendió la estufa', 'Fui roubado', 'Se metió un ladrón, nos robaron', 'I got injured in the shower', 'Había una cámara escondida', 'We felt discriminated', 'Fuga de gas en la cocina', 'Voy a poner una denuncia'].forEach(t => ok(!!D(t), '8 · delicada: ' + t));
  ['El robot de limpieza no servía', 'La cama era incómoda para acostarse', 'No me acostumbré al ruido', 'Se cayó el internet', 'Se quebró el vaso', 'El baño estaba sucio', 'No había agua caliente', 'The issue was the noise', 'Muy lejos del hospedaje anunciado', 'La cámara de la entrada no servía', 'Mucho ruido de la calle'].forEach(t => ok(!D(t), '8 · no delicada: ' + t));
  ['Gracias por tu comentario, vale la pena volver a leerlo: ya estamos tomando medidas.', 'Thank you so much for your feedback, we are already taking steps to improve.'].forEach(t => ok(!M(t), '8 · se puede publicar: ' + t));
  ['Gracias por escribir. Reconocemos que estaba sucio, fue nuestra culpa. Ya estamos tomando medidas.', 'Gracias. Te devolveremos tu dinero y ya estamos tomando medidas.', 'Gracias. Visita competencia.com, ya estamos tomando medidas.', 'Gracias, nos apena lo ocurrido; ya estamos tomando medidas.', 'Muchas gracias por tomarte el tiempo de escribirnos, un saludo.', 'Gracias. Te pedimos disculpas por lo ocurrido en tu estadía con nosotros.', 'Thank you. We are sorry about your stay and we will improve soon.', 'Gracias por escribir; te haremos un reembolso por los inconvenientes.', 'Gracias por tu comentario, escríbenos al 5555 1234 para ayudarte mejor.', 'Ya estamos tomando medidas para mejorar cada parte de la estadía.'].forEach(t => ok(!!M(t), '8 · no se publica (' + M(t) + '): ' + t));
}
{
  const c = caja({ reviews: [{ id: 'p1', propiedad: 'Z15 - Bonadiez - 1001', platform: 'airbnb', guest: 'Huésped Prueba', reviewedAt: hace(5), ratingGeneral: 2, comentario: 'Sucio.' }] });
  c.props.RESENAS_BORRADORES = JSON.stringify({ p1: BUENO });
  /* ── 9 ── (sigue con el borrador guardado) */
  const r = c.ctx.responderResena_(JUAN, { propiedad: 'bonadiez 1001', id: 'p1' });
  ok(r.ok && /gracias/i.test(r.texto) && r.resena.id === 'p1' && c.llamadas.pub.length === 0 && c.llamadas.resp.length === 0, '9 · sin confirmado: el borrador guardado, sin publicar ni redactar otra vez');
  const a = c.ctx.responderResena_(JUAN, { id: 'p1', ajuste: 'más corto' });
  ok(a.ok && /más corto/.test(a.texto) && c.llamadas.resp[0].previo && c.llamadas.pub.length === 0, '9 · con ajuste: texto nuevo sobre el anterior, sin publicar');
  const p = c.ctx.responderResena_(JUAN, { id: 'p1', texto: 'Texto aprobado.', confirmado: true });
  ok(p.ok && c.llamadas.pub.length === 1 && c.llamadas.pub[0].uuid === 'p1' && c.llamadas.pub[0].texto === 'Texto aprobado.', '9 · con confirmado: publica una vez ese texto en esa reseña');
  const n = c.ctx.responderResena_({ nombre: 'Equipo', principal: false }, { id: 'p1', texto: 'x', confirmado: true });
  ok(n.ok === false && c.llamadas.pub.length === 1, '9 · un administrador que no es el principal no puede');
}
/* ── 10 ── */
{
  const c = caja(); c.ctx.resenasNegativasAvisar_();
  const t = c.llamadas.pend[0].texto;
  ok(/Plan de acción:/.test(t) && /limpieza profunda.*\(Epi\)/.test(t) && /US\$ 117 /.test(t) && /hazlo/.test(t), '10 · el aviso trae el plan (limpieza con Epi) y el tope US$ 117 (últimos 3 meses de Mi)');
}
/* ── 11 ── */
{
  const r = caja().ctx.verResenas_(JUAN, { propiedad: 'bonadiez 1001', max_estrellas: 3, para_socio: true });
  ok(r.reporte_socio && /limpieza/.test(r.reporte_socio) && !/Huésped Prueba/.test(r.reporte_socio) && !/US\$/.test(r.reporte_socio) && !/sucio/i.test(r.reporte_socio) && /Nunca se lo mandes/.test(r.nota_socio), '11 · reporte para el socio sin huésped, sin comentario y sin montos');
}
process.exit(fallo);
