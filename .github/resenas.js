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
   8. resenasRespuestaProponer_: la de 2 ★ de hace 12 días → 1 aviso con «publícala» y el tono general, 0 publicaciones,
      0 WhatsApp; la segunda corrida no repite; la de hace 5 días y la de 5 ★ no; la de hace 40 días se marca sin aviso.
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

function caja(o) {
  o = o || {};
  const props = {}, cache = {}, llamadas = { epi: 0, apel: 0, pend: [], wa: [], push: 0, resp: [], pub: [] };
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
    hubRespuestaReview_: (rev, contexto, ajuste, previo) => { llamadas.resp.push({ rev, contexto, ajuste, previo }); return { ok: true, texto: 'Gracias por quedarte con nosotros' + (ajuste ? ' (' + ajuste + ')' : '') + '.' }; },
    hubPublicarRespuesta_: (uuid, texto) => { llamadas.pub.push({ uuid, texto }); return { ok: true }; },
    esAdminPrincipal_: a => !!(a && a.principal)
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'reportemes.js'), 'utf8'), ctx, { filename: 'reportemes.js' });
  ctx.rmesFilas_ = () => ['2026-08', '2026-09', '2026-10', '2026-11'].map((mes, i) => ({ prop: i ? 'Z15 - Bonadiez - 1001' : 'Otra - 0001', mes, bruto: [9999, 2000, 2400, 2600][i], noches: 10, adr: 100, ocupAj: 0.5 }))
    .concat([{ prop: 'Z15 - Bonadiez - 1001', mes: '2026-06', bruto: 50, noches: 1, adr: 50, ocupAj: 0.1 }]);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'resenas.js'), 'utf8'), ctx, { filename: 'resenas.js' });
  return { ctx, llamadas, props, cache };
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
  c.ctx.resenasRespuestaProponer_();
  const ids = JSON.parse(c.props.RESENAS_RESP_PROPUESTAS || '[]');
  ok(c.llamadas.pend.length === 1 && /publícala/.test(c.llamadas.pend[0].texto) && /Bonadiez/.test(c.llamadas.pend[0].texto), '8 · a los 12 días: un aviso con el borrador y «publícala»');
  ok(c.llamadas.resp.length === 1 && c.llamadas.resp[0].contexto === c.ctx.RESENAS_TONO_, '8 · el borrador se pide en tono general');
  ok(c.llamadas.pub.length === 0 && c.llamadas.wa.length === 0, '8 · nunca publica ni manda WhatsApp');
  ok(ids.indexOf('p1') >= 0 && ids.indexOf('p4') >= 0 && ids.indexOf('p2') < 0 && ids.indexOf('p3') < 0, '8 · la de hace 40 días se marca sin aviso; la de 5 días y la de 5 ★ no');
  c.ctx.resenasRespuestaProponer_();
  ok(c.llamadas.pend.length === 1, '8 · la segunda corrida no repite');
  /* ── 9 ── (sigue con el borrador guardado) */
  const r = c.ctx.responderResena_(JUAN, { propiedad: 'bonadiez 1001', id: 'p1' });
  ok(r.ok && /Gracias/.test(r.texto) && r.resena.id === 'p1' && c.llamadas.pub.length === 0 && c.llamadas.resp.length === 1, '9 · sin confirmado: el borrador guardado, sin publicar ni redactar otra vez');
  const a = c.ctx.responderResena_(JUAN, { id: 'p1', ajuste: 'más corto' });
  ok(a.ok && /más corto/.test(a.texto) && c.llamadas.resp[1].previo && c.llamadas.pub.length === 0, '9 · con ajuste: texto nuevo sobre el anterior, sin publicar');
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
