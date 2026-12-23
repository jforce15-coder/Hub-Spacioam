/* La lista de Alma (apps-script/lista.js, #1036; Juan, 25-nov-2026) con dobles: sin Google, internet ni IA. Revisa:
   1. el puntaje P = 100 × (0.35·Plazo + 0.25·Importancia + 0.15·Espera + 0.15·Área + 0.10·Novedad) × Afinidad, con sus
      partes como las decidió Juan, y que la afinidad nunca baja un nivel 1 ni un plazo vencido;
   2. lo operativo va antes que lo administrativo y lo financiero cuando lo demás es igual;
   3. una sola lista: las tarjetas «Necesita tu sí», los temas por retomar sin tarjeta (ligados por ret_id), las decisiones
      del equipo y las promesas (una decisión y una promesa de la misma conversación son UN elemento), todo por vigFiltrar_;
      quien no es el principal no ve lo financiero, lo personal ni Desarrollo;
   4. las 4 salidas: posponer (vuelve antes con actividad nueva), pasar a alguien («esperando a»), descartar con motivo y
      hacer; el aprendizaje suave por tipo se queda entre 0.7 y 1.3;
   5. al final de una interacción (listaDecir_): como mucho 1, con P ≥ 60, no dicho en 4 h ni pospuesto; la urgencia
      primero y sin umbral; en el descanso, solo nivel 1;
   6. el recorrido sin IA: «¿qué tengo pendiente?» da el total por área y el primero; «siguiente», «ya está», «posponlo»,
      «descártalo»; cada 3 pregunta «¿seguimos?»; el orden no cambia y solo entra arriba un nivel 1 nuevo; sin recorrido,
      «siguiente» no es de La lista;
   7. los caminos: la voz la lee en lugar de VOZ_RET (retFicha_), la app la dice solo en el Modo calle o en conferencia
      (vozAvisos con b.ahora), la respuesta llega al chat con lo que era (calleAviso_) y la pantalla y el robot existen.
   node .github/lista.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const H = 3600000, AHORA = Date.parse('2026-11-25T16:00:00Z');   // 17:00 en España, 10:00 en Guatemala (hora pico)
const JUAN = { email: 'juan@prueba', nombre: 'Juan Prueba', principal: true }, ANA = { email: 'ana@prueba', nombre: 'Ana Prueba', principal: false };

function caja(o) {
  o = o || {};
  const props = {}, cache = {}, cerradas = [], marcas = { vig: 0 };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Boolean, Infinity,
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(ctx._ahora); } static now() { return ctx._ahora; } static parse(s) { return Date.parse(s); } },
    _ahora: AHORA,
    CFG: { TZ: 'America/Guatemala', HUB_URL: 'https://hub.prueba' },
    Utilities: { formatDate: (d, tz, f) => { const g = new Date(d.getTime() + (tz === 'Europe/Madrid' ? 1 : -6) * H).toISOString(); return f === 'H' ? String(+g.slice(11, 13)) : g.slice(0, 10); } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), getAll: ks => { const r = {}; ks.forEach(k => { if (k in cache) r[k] = cache[k]; }); return r; }, put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    CALLE_ORIGEN_URGENTE_: ['rojo', 'escalado', 'promesa'], PROM_NO_APLICA_: 'ya no aplica',
    esAdminPrincipal_: a => !!(a && a.principal), adminsOp_: () => [JUAN, ANA], chatPrincipal_: () => JUAN, adminPorEmail_: e => [JUAN, ANA].filter(a => a.email === e)[0] || null,
    jornadaClave_: a => String(a.email).replace(/\W/g, ''), jornadaPila_: n => String(n || '').split(/\s+/)[0], jornadaZona_: () => 'Europe/Madrid',
    jornadaUrgencias_: () => o.urgencias || [], jornadaFase_: () => ({ fase: o.fase || 'pico' }),
    pendFilas_: () => o.pends || [], pendVivo_: x => String(x.estado) === 'abierto', pendCerrarCon_: (x, e, m) => { x.estado = e; x.motivo = m; cerradas.push(['pendiente', x.id, m]); },
    pcDesarrollo_: () => ({ ok: true, lista: o.dev || [] }), pendDesarrolloSeccion_: p => (p.estado === 'pregunta' ? 'atencion' : 'leer'),
    retLeer_: () => o.rets || [], retTema_: x => x.tema || '', retResolver_: (a, ids) => { cerradas.push(['retomar', ids[0]]); }, retCambiar_() {},
    decFilas_: () => ({ sh: {}, filas: o.decs || [] }), decEnlace_: id => 'https://hub.prueba/?conv=' + id, decisionCerrar_: (conv, q) => { cerradas.push(['decision', conv, q]); },
    promFilas_: () => ({ sh: {}, filas: o.proms || [] }), promViva_: f => f.estado === 'abierta' || f.estado === 'vencida', promEsInterna_: () => false,
    promCerrar_: (sh, f, e, m) => { f.estado = e; cerradas.push(['promesa', f.id, e, m]); }, promInboxSync_() {},
    vigFiltrar_: (fuente, l) => { marcas.vig++; return (l || []).filter(x => !(o.noVigente || []).includes(String(x.id))); },
    vigConvDe_: t => { const m = /conv=([^\s&]+)/.exec(String(t || '')); return m ? m[1] : ''; },
    vigCerradosLeer_: () => o.vigCerradas || [], vigReabrir_: (f, id) => ({ ok: true, fuente: f, id }), pcSucio_() { cache.pc_sucio = String(ctx._ahora); }
  };
  vm.createContext(ctx); require('./privado-dobles')(ctx);   // la puerta de lo privado: aquí nada es privado (privado.js)
  const inst = leer('instantaneas.js');
  vm.runInContext(inst.slice(inst.indexOf('function instNorm_('), inst.indexOf('/* Arma una regla de frase completa')), ctx);   // instNorm_ tal cual
  const pr = leer('promesas.js'); vm.runInContext(pr.slice(pr.indexOf('var PROM_TIPOS_'), pr.indexOf('/* Palabras con contenido')), ctx);   // solo el tipo (promTipo_, promTipoNombre_): los dobles de la hoja siguen
  { const de = leer('decisiones.js'), m = /\nfunction decMotivoLegible_\([^)]*\) \{[\s\S]*?\n\}/.exec(de); vm.runInContext(m[0] + '\n' + /\nfunction decCtx_\([^)]*\) \{[^\n]*\}/.exec(de)[0], ctx); }   // el motivo en palabras, tal cual (decisiones.js)
  vm.runInContext(leer('lista.js'), ctx);
  return { X: ctx, props, cache, cerradas, marcas };
}
const pend = (id, o) => Object.assign({ id, ts: AHORA - 2 * H, email: JUAN.email, tipo: 'atencion', area: 'proposito', proyecto: 'Spacio AM', titulo: 'Tarjeta ' + id, resumen: 'Resumen ' + id, detalle: '', estado: 'abierto', origen: 'segundo_plano', ret_id: '', importancia: 2, tema_id: '' }, o || {});
const iso = ms => new Date(ms).toISOString();

/* 1 · El puntaje */
{ const { X } = caja();
  const base = { nivel: 2, area: 'operativo', creado: AHORA, actividad: AHORA };
  const p0 = X.listaPuntaje_(Object.assign({}, base), AHORA);
  ok(p0.partes.plazo === 0 && p0.partes.importancia === 0.6 && p0.partes.espera === 0 && p0.partes.area === 1 && p0.partes.novedad === 1 && p0.P === 40, '1 · nuevo, nivel 2, operativo y sin plazo: P = 100 × (0.25·0.6 + 0.15·1 + 0.10·1) = 40 (' + p0.P + ')');
  ok(X.listaPuntaje_(Object.assign({}, base, { vence: AHORA - 1 }), AHORA).partes.plazo === 1, '1 · plazo vencido vale 1');
  ok(X.listaPuntaje_(Object.assign({}, base, { vence: AHORA + 24 * H }), AHORA).partes.plazo === 0.5 && X.listaPuntaje_(Object.assign({}, base, { vence: AHORA + 60 * H }), AHORA).partes.plazo === 0, '1 · plazo: 1 − horas/48 (24 h = 0.5; más de 48 h = 0)');
  ok(X.listaPuntaje_(Object.assign({}, base, { nivel: 1 }), AHORA).partes.importancia === 1 && X.listaPuntaje_(Object.assign({}, base, { nivel: 3 }), AHORA).partes.importancia === 0.2 && X.listaPuntaje_(Object.assign({}, base, { nivel: 3, riesgo: true }), AHORA).partes.importancia === 0.4, '1 · importancia: nivel 1 = 1, 3 = 0.2, + 0.2 con dinero o reseña');
  ok(X.listaPuntaje_(Object.assign({}, base, { espera: AHORA - 12 * H }), AHORA).partes.espera === 0.5 && X.listaPuntaje_(Object.assign({}, base, { espera: AHORA - 30 * H }), AHORA).partes.espera === 1, '1 · espera: horas/24, hasta 1');
  ok(X.listaPuntaje_(Object.assign({}, base, { actividad: AHORA - 12 * H }), AHORA).partes.novedad === 0.5, '1 · novedad: 2^(−horas/12)');
  ok(X.listaPuntaje_(Object.assign({}, base, { area: 'administrativo' }), AHORA).partes.area === 0.5 && X.listaPuntaje_(Object.assign({}, base, { area: 'financiero' }), AHORA).partes.area === 0.4, '1 · área: operativo 1 · administrativo 0.5 · financiero 0.4');
  ok(X.listaPuntaje_(Object.assign({}, base), AHORA, 5).af === 1.3 && X.listaPuntaje_(Object.assign({}, base), AHORA, 0.1).af === 0.7, '1 · la afinidad queda entre 0.7 y 1.3');
  ok(X.listaPuntaje_(Object.assign({}, base, { nivel: 1 }), AHORA, 0.7).af === 1 && X.listaPuntaje_(Object.assign({}, base, { vence: AHORA - 1 }), AHORA, 0.7).af === 1, '1 · el aprendizaje nunca baja un nivel 1 ni un plazo vencido');
  /* 2 · operativo primero */
  ok(X.listaPuntaje_(Object.assign({}, base), AHORA).P > X.listaPuntaje_(Object.assign({}, base, { area: 'administrativo' }), AHORA).P && X.listaPuntaje_(Object.assign({}, base, { area: 'administrativo' }), AHORA).P > X.listaPuntaje_(Object.assign({}, base, { area: 'financiero' }), AHORA).P, '2 · con lo demás igual: operativo > administrativo > financiero');
}

/* 3 · Una sola lista, con vigencia y permisos */
const DATOS = () => ({
  pends: [pend('p1', { origen: 'escalado', titulo: 'Huésped del 1106 reportó una taza rota', ret_id: 'rt1' }), pend('p2', { area: 'finanzas', titulo: 'Pagar la factura de la luz' }), pend('p3', { titulo: 'Ya resuelto' }), pend('p4', { email: ANA.email, titulo: 'De Ana' }), pend('p5', { area: 'relaciones', titulo: 'Llamar a la familia' })],
  rets: [{ id: 'rt1', ts: AHORA - H, texto: 'el mismo de la tarjeta', imp: 2, origen: 'segundo_plano' }, { id: 'rt2', ts: AHORA - H, texto: 'Revisar el reporte del mes', tema: 'el reporte del mes', imp: 2, origen: 'segundo_plano' }],
  decs: [{ id: 'd1', resId: 'res-1', creado: iso(AHORA - 3 * H), estado: 'abierta', origen: 'escalado', motivo: 'horario del parqueo', contexto: JSON.stringify({ huesped: 'Marcela Prueba', propiedad: 'Edificio 1104' }) }],
  proms: [{ id: 'pr1', creada: iso(AHORA - 5 * H), conv_id: 'res-1', huesped: 'Marcela Prueba', propiedad: 'Edificio 1104', que: 'confirmar el parqueo', vence: iso(AHORA - H), estado: 'vencida' },
    { id: 'pr2', creada: iso(AHORA - H), conv_id: 'res-2', huesped: 'Luis Prueba', propiedad: 'Edificio 703', que: 'mandar la factura', vence: iso(AHORA + 30 * H), estado: 'abierta' }],
  dev: [{ id: 'mp:1', titulo: 'Claudio pregunta por el botón', estado: 'pregunta' }],
  noVigente: ['p3']
});
{ const c = caja(DATOS()), l = c.X.listaArmar_(JUAN, {}), ids = l.items.map(x => x.id);
  ok(c.marcas.vig >= 4, '3 · todo pasa por vigFiltrar_ (tarjetas, temas por retomar, decisiones y promesas)');
  ok(!ids.includes('pd:p3') && !ids.includes('pd:p4'), '3 · lo que ya no es vigente y lo de otro administrador no entran');
  ok(!ids.includes('rt:rt1') && ids.includes('rt:rt2'), '3 · un tema por retomar con su tarjeta (ret_id) sale una sola vez');
  ok(ids.includes('dc:d1') && !ids.includes('pr:pr1') && ids.includes('pr:pr2'), '3 · la decisión y la promesa de la misma conversación son un solo elemento');
  const d1 = l.items.filter(x => x.id === 'dc:d1')[0];
  ok(d1 && d1.nivel === 1 && d1.vence && /Promesa \(Información · Confirmación\): confirmar el parqueo/.test(d1.detalle), '3 · al juntarse lleva el plazo vencido, el nivel 1 y lo prometido');
  ok(ids.includes('dv:mp:1') && l.items.filter(x => x.id === 'pd:p2')[0].area === 'financiero' && l.items.filter(x => x.id === 'pd:p5')[0].area === 'administrativo', '3 · el principal ve Desarrollo, lo financiero y lo personal');
  ok(l.items.every((x, i, a) => !i || a[i - 1].P >= x.P), '3 · la lista va por puntaje');
  { const dv = DATOS(); dv.decs[0].creado = iso(AHORA - 30 * H); dv.proms = [];
    const cv = caja(dv), lv = cv.X.listaArmar_(JUAN, {}), dvi = lv.items.filter(x => x.id === 'dc:d1')[0];
    ok(dvi && dvi.nivel === 2 && dvi.callada === true, '3 · una decisión del equipo de más de 24 h sin movimiento baja a nivel 2 y queda callada (Juan, 25-nov: A)');
    const dichoV = cv.X.listaDecir_(JUAN, {});
    ok(!dichoV || dichoV.id.indexOf('dc:d1') < 0, '3 · Alma no dice sola una decisión callada; sigue en La lista'); }
  ok(l.items[0].porque && l.areas.length === 3 && l.areas[0].k === 'operativo', '3 · cada uno trae «por qué» y las áreas van en orden: operativo, administrativo, financiero');
  ok(!JSON.stringify(l).includes('Prueba'), '3 · solo el nombre de pila del huésped (nada de apellidos)');
  const a = caja(Object.assign(DATOS(), { pends: DATOS().pends.map(p => Object.assign({}, p, { email: ANA.email })) })).X.listaArmar_(ANA, {}), ia = a.items.map(x => x.id);
  ok(!ia.includes('pd:p2') && !ia.includes('pd:p5') && !ia.some(x => /^dv:/.test(x)) && ia.includes('dc:d1'), '3 · otro administrador: lo operativo sí; lo financiero, lo personal y Desarrollo no');
}

/* 4 · Las 4 salidas y el aprendizaje */
{ const c = caja(DATOS()), X = c.X;
  ok(X.listaSalida_(JUAN, 'pd:p2', 'posponer').ok && !X.listaArmar_(JUAN, {}).items.some(x => x.id === 'pd:p2'), '4 · posponer lo saca de la lista');
  const d = DATOS(); d.pends[1].ts = AHORA + 10 * 60000;
  const c2 = caja(d); c2.props[c2.X.listaClave_(JUAN)] = c.props[X.listaClave_(JUAN)];
  c2.X._ahora = AHORA + 20 * 60000;
  ok(c2.X.listaArmar_(JUAN, {}).items.some(x => x.id === 'pd:p2'), '4 · con actividad nueva, lo pospuesto vuelve antes');
  ok(X.listaSalida_(JUAN, 'pr:pr2', 'pasar', { a: 'Gabriel' }).ok && !X.listaArmar_(JUAN, {}).items.some(x => x.id === 'pr:pr2') && X.listaArmar_(JUAN, {}).esperando.some(x => x.esperando === 'Gabriel'), '4 · pasar a alguien: sale de la lista y queda «esperando a Gabriel» (nada sale a nadie)');
  ok(X.listaSalida_(JUAN, 'pd:p5', 'descartar', { motivo: 'ya llamé' }).ok && c.cerradas.some(x => x[0] === 'pendiente' && x[1] === 'p5' && /descartó: ya llamé/.test(x[2])), '4 · descartar cierra la tarjeta con su motivo');
  ok(X.listaSalida_(JUAN, 'dc:d1', 'hacer').ok && c.cerradas.some(x => x[0] === 'decision' && x[1] === 'res-1'), '4 · hacer cierra la decisión del equipo');
  ok(!X.listaSalida_(JUAN, 'pd:no', 'hacer').ok && !X.listaSalida_(JUAN, 'pd:p1', 'borrar').ok, '4 · un elemento que no existe o una salida que no es de las 4: no');
  const e = X.listaEst_(JUAN);
  ok(e.afin.decision === 1.05 && e.afin['pend:otro'] === undefined && e.afin['pend:segundo_plano'] === 0.91, '4 · aprende suave por tipo: hacer sube (decisión 1.05); posponer y descartar bajan (tarjetas 1 − 0.03 − 0.06 = 0.91)');
  const e2 = { afin: { t: 1.29 } }; X.listaAprender_(e2, 't', 'hacer'); const e3 = { afin: { t: 0.72 } }; X.listaAprender_(e3, 't', 'descartar');
  ok(e2.afin.t === 1.3 && e3.afin.t === 0.7, '4 · y nunca sale de 0.7 a 1.3');
  ok(X.listaReabrir_(JUAN, 'pendiente', 'pd:p5').ok, '4 · lo descartado se puede reabrir');
}

/* 5 · Lo que la app dice al terminar */
{ const c = caja(DATOS()), X = c.X;
  const a = X.listaDecir_(JUAN, {});
  ok(a && /^ls:dc:d1:\d+$/.test(a.id) && a.texto === 'Tenemos pendiente una decisión del equipo (Marcela, Edificio 1104): horario del parqueo. ¿Lo retomamos?' && a.lista === true, '5 · el más alto, con «Tenemos pendiente X. ¿Lo retomamos?» (' + (a && a.texto) + ')');
  ok(X.listaDecir_(JUAN, {}) === null || X.listaDecir_(JUAN, {}).id.indexOf('dc:d1') < 0, '5 · lo dicho no vuelve en 4 h');
  const c3 = caja(DATOS()); c3.X._ahora = AHORA;
  const bajo = caja({ pends: [pend('b1', { origen: 'otro', ts: AHORA - 40 * H })] });
  ok(bajo.X.listaDecir_(JUAN, {}) === null, '5 · nada con P menor que 60');
  const u = caja(Object.assign(DATOS(), { urgencias: [{ por: 'espera', texto: 'Ana (1104) espera respuesta hace 20 min' }] }));
  const au = u.X.listaDecir_(JUAN, { sinPregunta: true });
  ok(au && /^ls:urg:/.test(au.id) && au.nivel === 1 && au.texto === 'Ana (1104) espera respuesta hace 20 min.', '5 · con Urgencia, la urgencia va primero y sin umbral; en el Modo calle, sin pregunta (' + (au && au.texto) + ')');
  ok(u.X.listaDecir_(JUAN, {}) === null, '5 · la urgencia no se repite enseguida (y nada más se dice mientras hay urgencia)');
  const des = caja(Object.assign(DATOS(), { fase: 'descanso', pends: [pend('n2', { titulo: 'Algo normal', ts: AHORA })], decs: [], proms: [], dev: [] }));
  ok(des.X.listaDecir_(JUAN, {}) === null, '5 · en el descanso no se dice lo que no es nivel 1');
  const pos = caja(DATOS()); pos.X.listaSalida_(JUAN, 'dc:d1', 'posponer'); const ap = pos.X.listaDecir_(JUAN, {});
  ok(!ap || ap.id.indexOf('dc:d1') < 0, '5 · lo pospuesto no se dice');
}

/* 6 · El recorrido sin IA */
{ const c = caja(DATOS()), X = c.X, r1 = X.listaInstantanea_(JUAN, '¿Qué tengo pendiente?', 'llamada');
  ok(r1 && /^Tienes \d+ pendientes: \d+ operativos?/.test(r1.texto) && /El primero:/.test(r1.texto) && /¿Lo hacemos, lo pospongo o lo descarto\?$/.test(r1.texto), '6 · «¿qué tengo pendiente?»: el total por área y el primero (' + (r1 && r1.texto.slice(0, 90)) + '…)');
  ok(r1 && !/[()·]/.test(r1.texto) && !/Está arriba porque/.test(r1.texto), '6 · en voz, sin paréntesis ni el «por qué» con puntos (compuerta 30-nov, p05: no se seguían al oído)');
  const orden = JSON.parse(c.cache[X.listaRecClave_(JUAN)]).ids.slice();
  const r2 = X.listaInstantanea_(JUAN, 'siguiente', 'llamada');
  ok(r2 && /El 2:/.test(r2.texto), '6 · «siguiente» pasa al 2');
  const r3 = X.listaInstantanea_(JUAN, 'ya está', 'llamada');
  ok(r3 && /^Listo, quedó hecho\. El 3:/.test(r3.texto), '6 · «ya está» lo hace y sigue');
  const r4 = X.listaInstantanea_(JUAN, 'posponlo', 'llamada');
  ok(r4 && /^Lo pospuse\. Van 3\. Quedan \d+\. ¿Seguimos\?$/.test(r4.texto), '6 · cada 3, «¿seguimos?» (' + (r4 && r4.texto) + ')');
  ok(JSON.parse(c.cache[X.listaRecClave_(JUAN)]).ids.slice(0, orden.length).join() === orden.join(), '6 · el orden del recorrido no cambia');
  const r5 = X.listaInstantanea_(JUAN, 'sí', 'llamada');
  ok(r5 && /El 4:/.test(r5.texto), '6 · «sí» sigue con el 4');
  ok(X.listaInstantanea_(JUAN, 'hazlo', 'llamada') === null && /RECORRIDO DE LA LISTA \(vas en el 4 de/.test(X.listaRecTurno_(JUAN)), '6 · «hazlo» va a la IA, que sabe en cuál van');
  const r6 = X.listaInstantanea_(JUAN, 'luego', 'llamada');
  ok(r6 && /lo dejamos aquí/.test(r6.texto) && X.listaInstantanea_(JUAN, 'siguiente', 'llamada') === null, '6 · «luego» lo termina; sin recorrido, «siguiente» no es de La lista');
  const n = caja(DATOS()), rh = n.X.listaInstantanea_(JUAN, 'mis pendientes', 'hub');
  ok(rh && /^Tienes \d+ \(.*operativo/.test(rh.texto) && /El 1 de \d+:/.test(rh.texto), '6 · por escrito sigue igual: el total por área y «El 1 de N» con sus datos');
  const st = JSON.parse(n.cache[n.X.listaRecClave_(JUAN)]); n.cache['lista_c_' + n.X.listaClave_(JUAN)] = JSON.stringify({ t: AHORA + 1, l: { items: [{ id: 'pd:nuevo', nivel: 1, titulo: 'Nuevo urgente', P: 99 }] } });
  n.X.listaInstantanea_(JUAN, 'siguiente', 'hub');
  const st2 = JSON.parse(n.cache[n.X.listaRecClave_(JUAN)]);
  ok(st2.ids[1] === 'pd:nuevo' && st2.ids.length === st.ids.length + 1, '6 · solo entra arriba (en el que sigue) un nivel 1 nuevo');
  ok(X.listaInstantanea_(JUAN, 'descártalo porque ya no aplica', 'hub') === null, '6 · sin recorrido, «descártalo» no toca nada');
  /* La compuerta de la voz híbrida (30-nov-2026) dice lo mismo pero en solo leer: no empieza ni mueve un recorrido. */
  const s = caja(DATOS()), rs = s.X.listaInstantanea_(JUAN, 'el listado de pendientes', 'llamada', { soloLeer: true });
  ok(rs && /^Tienes \d+/.test(rs.texto) && !s.cache[s.X.listaRecClave_(JUAN)], '6 · solo leer («el listado de pendientes»): dice el total y el primero sin guardar el recorrido');
  s.X.listaInstantanea_(JUAN, 'mis pendientes', 'llamada');
  const antes = s.cache[s.X.listaRecClave_(JUAN)];
  ok(s.X.listaInstantanea_(JUAN, 'ya está', 'llamada', { soloLeer: true }) === null && s.cache[s.X.listaRecClave_(JUAN)] === antes, '6 · solo leer: «ya está» con un recorrido a medias no hace nada');
}

/* 6b · La lista para la voz (compuerta de la voz híbrida 30-nov, segunda ronda, p05: tardó 8,3 s y dijo códigos) */
{ const v = caja(DATOS()), X = v.X;
  ok(X.listaHablable_('Decidir: reembolso parcial (HM2K8XQ4Z) · nivel 1') === 'Decidir: reembolso parcial, nivel 1' && X.listaHablable_('Revisar PR #1036 de conv_abc123') === 'Revisar PR' &&
     X.listaHablable_('Limpieza B7 y C4 del 1104') === 'Limpieza B7 y C4 del 1104' && X.listaHablable_('Pago 50212345678 pendiente') === 'Pago pendiente', '6b · el título dicho: sin paréntesis, códigos ni números largos (B7, C4 y 1104 sí)');
  ok(X.listaVozResumen_(JUAN) === '', '6b · sin La lista en la caché, el prompt de la voz no la arma (nunca lee hojas en el turno)');
  let armadas = 0; const fu = X.listaFuentes_; X.listaFuentes_ = (a, o) => { armadas++; return fu(a, o); };
  X.listaFicha_(JUAN);   // al empezar la llamada (retFicha_)
  const r = X.listaInstantanea_(JUAN, 'el listado de pendientes', 'calle', { soloLeer: true });
  ok(armadas === 1 && r && /^Tienes \d+ pendientes/.test(r.texto), '6b · la voz usa la que armó el inicio de la llamada: no la vuelve a armar (' + armadas + ' vez)');
  X._ahora = AHORA + 10 * 60000; X.listaInstantanea_(JUAN, 'el listado de pendientes', 'calle', { soloLeer: true });
  ok(armadas === 1, '6b · 10 min después sigue sirviendo para la voz (la de un minuto ya venció)');
  X.pcSucio_(); X._ahora += 1000; X.listaInstantanea_(JUAN, 'el listado de pendientes', 'calle', { soloLeer: true });
  ok(armadas === 2, '6b · si algo cambió (pc_sucio), se vuelve a armar');
  const rv = X.listaVozResumen_(JUAN);
  ok(/^\nLA LISTA \(pendientes de este administrador, \d+: /.test(rv) && !/[()]/.test(rv.slice(rv.indexOf('): ') + 3)) && /1\. /.test(rv), '6b · el prompt de la voz trae lo más alto, hablable, solo de la caché');
  X._ahora = AHORA + 20 * 60000; X.listaInstantanea_(JUAN, 'el listado de pendientes', 'hub', { soloLeer: true });
  ok(armadas === 3, '6b · por escrito, la lista siempre fresca');
}

/* 7 · Los caminos */
{ const cuerpo = (archivo, fn) => { const s = leer(archivo), i = s.indexOf('function ' + fn + '('); if (i < 0) return ''; const j = s.indexOf('\nfunction ', i + 10); return s.slice(i, j < 0 ? undefined : j); };
  ok(/listaFicha_\(/.test(cuerpo('retomar.js', 'retFicha_')), '7 · la voz lee La lista en lugar de VOZ_RET (retFicha_)');
  ok(/b\.ahora === true[\s\S]{0,80}listaDecir_/.test(cuerpo('voz.js', 'vozAvisos_')) && /o\.lista = true/.test(cuerpo('voz.js', 'vozAvisoSalida_')), '7 · la app la recibe solo en el Modo calle o en conferencia (b.ahora) y marcada para decirla una vez');
  ok(/\^ls:/.test(cuerpo('calle.js', 'calleAviso_')) && /listaRapida_/.test(cuerpo('calle.js', 'calleAviso_')), '7 · «sí, lo retomamos» llega al chat con lo que era (calleAviso_)');
  ok(/listaInstantanea_\(/.test(cuerpo('instantaneas.js', 'instResponder_')), '7 · el recorrido va antes que las demás respuestas instantáneas');
  const cod = leer('Código.js');
  ok(/case 'lista':\s*return json_\(listaApi_\(ses/.test(cod) && /case 'lista_ver':/.test(cod), '7 · la pantalla (acción lista, con la sesión) y el robot lista_ver');
  ok(/vigFiltrar_\(/.test(cuerpo('lista.js', 'listaFuentes_')) && !/claude_|uf_\(|UrlFetchApp|hiloConv_/.test(leer('lista.js')), '7 · armar La lista no va a internet ni al modelo, y pasa por la vigencia');
  ok(fs.existsSync(path.join(DIR, '..', 'alma', 'lista.html')) && /Tablero[\s\S]*Lista/.test(fs.readFileSync(path.join(DIR, '..', 'alma', 'lista.html'), 'utf8')), '7 · la pantalla C+B existe (alma/lista.html, «Tablero | Lista»)');
}
process.exit(fallo);
