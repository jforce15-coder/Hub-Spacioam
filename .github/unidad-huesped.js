/* Prueba de «huésped de <edificio> <unidad>» y de buscar en las fotos de las últimas limpiezas, con dobles (sin Google,
   Hospitable ni Epi). Datos inventados: ningún edificio, unidad ni huésped real.
   4-dic-2026: Juan pidió «mándale un mensaje al huésped de <edificio> <unidad>» y «busca en Epi las últimas limpiezas del
   <unidad>, mira las fotos y encuentra una donde se vea la numeración»; Alma no identificó al huésped ni encontró la foto.
   1. unidadResolver_ (apps-script/unidad.js): edificio + unidad, la unidad sola, el edificio solo, letra y número dichos
      («cu siete», «be siete»), el edificio mal oído (V/B) y relleno («huésped del…»); varias opciones si de verdad hay
      varias; no adivina si dijo otro edificio que existe.
   2. agBuscarReservasEn_ (buscar_reservas y enviar_a_huesped): con una propiedad, solo sus reservas: la en curso primero,
      luego la próxima y al final la última; con nombre, ese huésped primero.
   3. ruta_del_dia con propiedad y buscar_foto: revisa las fotos de las últimas limpiezas (entrada primero) y devuelve la
      que el modelo con visión eligió, como imagen y en pantalla; sin fecha ya no se queda en «hoy».
   4. Las fotos van al chat también en el Modo calle y en segundo plano (antes solo en la llamada).
   node .github/unidad-huesped.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const fn = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('falta ' + n); return src.slice(i, src.indexOf('\n}', i) + 2); };
const cod = leer('Código.js'), ag = leer('agente.js'), fuentes = leer('fuentes.js');

/* ── 1 · El resolvedor ── */
const PROPS = ['Z10 - Lirio - 1808', 'Z10 - Lirio - 705', 'Z10 - Nogal - 901', 'Z4 - EdificioQ7 - 304', 'Z2 - Bernal - 1103', 'Z7 - Pino - B7',
  'Z7 - Pino - D2', 'Z1 - Centro Sol - 1102', 'Z10 - Roble - 1102', 'Z10 - Roble - 506', 'Z14 - T9 - 703', 'Z14 - T9 - 703', 'Casa del Lago', 'Montaña - Valle - 64B'];
const c1 = { console }; vm.createContext(c1);
vm.runInContext(leer('buscar.js') + '\n' + leer('unidad.js'), c1);
const R = q => c1.unidadResolver_(q, PROPS) || {};
const es = (q, p, por) => { const r = R(q); ok(r.propiedad === p && (!por || r.por === por), '1 · «' + q + '» → ' + p + ' (' + JSON.stringify(r) + ')'); return r; };
es('Lirio 1808', 'Z10 - Lirio - 1808', 'edificio y unidad');
es('huésped del 1808', 'Z10 - Lirio - 1808', 'unidad');
es('el huésped del 901 de NU', 'Z10 - Nogal - 901', 'unidad');   // el edificio mal oído: manda la unidad
es('edificio cu siete 304', 'Z4 - EdificioQ7 - 304');
es('huésped del edificio Q7', 'Z4 - EdificioQ7 - 304', 'edificio');   // un edificio con una sola unidad
es('Vernal 1103', 'Z2 - Bernal - 1103', 'edificio y unidad');
es('Pino be siete', 'Z7 - Pino - B7');
es('huésped de T9', 'Z14 - T9 - 703', 'edificio');   // dos anuncios con el mismo nombre son una unidad
es('Casa del Lago', 'Casa del Lago');
es('Valle 64 B', 'Montaña - Valle - 64B');
const conNombre = es('Carmela de Lirio 1808', 'Z10 - Lirio - 1808');
ok(conNombre.resto === 'carmela', '1 · lo que sobra es el nombre del huésped (' + conNombre.resto + ')');
const varias = R('1102');
ok(!varias.propiedad && varias.opciones && varias.opciones.length === 2, '1 · «1102» está en dos edificios: opciones, sin elegir (' + JSON.stringify(varias) + ')');
const ed = R('huésped de Lirio');
ok(!ed.propiedad && ed.opciones && ed.opciones.length === 2, '1 · «Lirio» (dos unidades): opciones');
const otro = R('Roble 1808');
ok(!otro.propiedad && otro.conflicto, '1 · «Roble 1808»: Roble existe y no tiene 1808, no adivina por la unidad (' + JSON.stringify(otro) + ')');
ok(!c1.unidadResolver_('Carmela', PROPS), '1 · un nombre solo no es una propiedad');
ok(c1.unidadClave_('Z10 - Lirio - 1808') === c1.unidadClave_('Lirio 1808') && c1.unidadClave_('Z4 - EdificioQ7 - 304') === c1.unidadClave_('Q7 304'),
  '1 · el mismo apartamento con el nombre de Hospitable y el de Epi es la misma unidad');

/* ── 2 · Las reservas de esa propiedad ── */
const HOY = '2026-12-04';
const filas = [
  { code: 'R1', guest_first_name: 'Ana', guest_last_name: 'Uno', property_name: 'Z10 - Lirio - 1808', checkin_date: '2026-11-20', checkout_date: '2026-11-25' },
  { code: 'R2', guest_first_name: 'Beto', guest_last_name: 'Dos', property_name: 'Z10 - Lirio - 1808', checkin_date: '2026-12-10', checkout_date: '2026-12-12' },
  { code: 'R3', guest_first_name: 'Carmela', guest_last_name: 'Tres', property_name: 'Z10 - Lirio - 1808', checkin_date: '2026-12-02', checkout_date: '2026-12-06' },
  { code: 'R4', guest_first_name: 'Dora', guest_last_name: 'Cuatro', property_name: 'Z10 - Lirio - 705', checkin_date: '2026-12-01', checkout_date: '2026-12-08' },
  { code: 'R5', guest_first_name: 'Eva', guest_last_name: 'Cinco', property_name: 'Z10 - Nogal - 901', checkin_date: '2026-12-03', checkout_date: '2026-12-05' }];
const c2 = { console, CFG: { TAB_RESERVAS: 'Reservas', TZ: 'America/Guatemala' }, leerTabla_: () => filas,
  Utilities: { formatDate: (d) => d.toISOString().slice(0, 10) } };
vm.createContext(c2);
vm.runInContext([fn(cod, 's_'), fn(cod, 'fecha_'), leer('buscar.js'), leer('unidad.js'), fn(ag, 'agBuscarReservasEn_')].join('\n'), c2);
const codigos = q => c2.agBuscarReservasEn_(q, '', false, HOY, 12).map(x => x.item.code + ':' + x.coincidencia[0]).join(',');
const l1 = codigos('huésped de Lirio 1808');
ok(l1 === 'R3:e,R2:e,R1:e', '2 · «huésped de Lirio 1808»: la en curso, la próxima y la última, solo de esa unidad (' + l1 + ')');
const l2 = codigos('el del 901 de NU');
ok(/^R5/.test(l2) && l2.split(',').length === 1, '2 · «el del 901 de NU»: la reserva del 901 (' + l2 + ')');
const l3 = codigos('Beto del 1808');
ok(/^R2:e/.test(l3), '2 · con nombre, ese huésped primero (' + l3 + ')');
const l4 = codigos('Pedro del 1808');
ok(l4 === 'R3:a,R2:a,R1:a', '2 · el nombre no coincide (el dictado lo cambió): las de esa unidad, como aproximadas (' + l4 + ')');
const l5 = codigos('Dora');
ok(/^R4/.test(l5), '2 · sin propiedad, la búsqueda de siempre por nombre (' + l5 + ')');
const br = ag.slice(ag.indexOf("case 'buscar_reservas'"), ag.indexOf("case 'cancelaciones'"));
ok(/unidadUltima_\(inp\.texto\)/.test(br) && /momento:/.test(br), '2 · buscar_reservas dice qué propiedad entendió (o las opciones) y si cada reserva está en curso, es próxima o pasada');

/* ── 3 · Buscar en las fotos de las últimas limpiezas ── */
const reps = [
  { id: 'a', categoria: 'Limpieza', propiedad: 'Lirio 1808', fecha: '2026-12-03', reportadoPor: 'Técnica Uno', createdAt: 3 },
  { id: 'b', categoria: 'Limpieza', propiedad: 'Lirio 1808', fecha: '2026-11-28', reportadoPor: 'Técnica Dos', createdAt: 2 },
  { id: 'c', categoria: 'Limpieza', propiedad: 'Lirio 1808', fecha: '2026-11-20', reportadoPor: 'Técnica Uno', createdAt: 1 },
  { id: 'd', categoria: 'Limpieza', propiedad: 'Lirio 18080', fecha: '2026-12-03', reportadoPor: 'Otra' },
  { id: 'e', categoria: 'Limpieza', propiedad: 'Lirio 705', fecha: '2026-12-03', reportadoPor: 'Otra' }];
const u = id => 'https://drive.google.com/uc?id=' + id;
const full = {
  a: Object.assign({}, reps[0], { fotosCocinaGeneral: [u('COCINA_A_0001')], fotosBanos: [u('BANO_A_00001')] }),
  b: Object.assign({}, reps[1], { fotosPrimeraImpresion: [u('PUERTA_B_0001')], fotosLimpieza: { fotosSalaGeneral: [u('SALA_B_00001')] } }),
  c: Object.assign({}, reps[2], { fotosPrimeraImpresion: [u('PUERTA_C_0001')] }) };
const pedidosEpi = [], vistasIA = [], chat = [];
let elige = 'PUERTA_B';
const c3 = { console, CFG: { MODELO_REDACTOR: 'm', TAB_PROPIEDADES: 'P' }, AGENTE_CANAL_: 'calle',
  Utilities: { formatDate: (d, tz, f) => f === 'yyyy-MM-dd' ? HOY : HOY + ' 10:00' },
  leerTabla_: () => [{ property_name: 'Z10 - Lirio - 1808' }, { property_name: 'Z10 - Lirio - 705' }, { property_name: 'Z10 - Roble - 1102' }],
  epiPost_: (a, p) => { pedidosEpi.push(a + (p.id ? ':' + p.id : '')); return a === 'getAll' ? { reports: reps } : { report: full[p.id] || null }; },
  fuentesImagenes_: l => l.map(f => 'data:image/jpeg;base64,' + f.url.split('=')[1]),
  claude_: (m, t, sys, user, temp, imgs) => {
    vistasIA.push(imgs.map(x => x.split(',')[1]));
    const i = imgs.findIndex(x => x.indexOf(elige) >= 0);
    return JSON.stringify({ foto: i + 1, se_ve: i >= 0 ? 'el número 1808 en la puerta' : '' });
  },
  opGuardar_: (adm, de, canal, texto) => chat.push(texto) };
vm.createContext(c3);
vm.runInContext([fn(cod, 's_'), fn(cod, 'tokProp_'), fn(cod, 'aplicaA_'), fn(fuentes, 'fuentesUrls_'), fn(fuentes, 'fuentesJson_'), leer('buscar.js'), leer('unidad.js'), leer('formlimpieza.js')].join('\n'), c3);
const ctx = {};
const f1 = c3.formularioLimpieza_({ propiedad: 'el 1808', buscar_foto: 'la numeración del apartamento' }, ctx);
ok(f1.ok && f1.encontrado === true && /primera impresión · limpieza del 2026-11-28/.test(f1.foto) && f1._imgs && f1._imgs.length === 1,
  '3 · encuentra la foto con la numeración en las últimas limpiezas del 1808 (' + JSON.stringify([f1.foto, f1.se_ve]) + ')');
ok(f1.limpiezas_revisadas.length === 3 && !pedidosEpi.some(x => /:[de]$/.test(x)), '3 · solo las 3 últimas limpiezas de esa unidad (no 18080 ni 705)');
ok(vistasIA[0][0].indexOf('PUERTA') === 0 && vistasIA[0][1].indexOf('PUERTA') === 0, '3 · la entrada se revisa primero (' + vistasIA[0].join(' ') + ')');
ok(ctx.fotosPantalla && ctx.fotosPantalla.length === 1 && ctx.fotosPantalla[0].id === 'PUERTA_B_0001' && /chat/.test(f1.en_pantalla || ''), '3 · la foto elegida va a la pantalla');
elige = 'NADA'; vistasIA.length = 0;
const f2 = c3.formularioLimpieza_({ propiedad: 'Lirio 1808', buscar_foto: 'la numeración' }, {});
ok(f2.ok && f2.encontrado === false && f2.revisadas === 5 && /Revisé 5 fotos de las últimas 3 limpiezas/.test(f2.nota) && !f2._imgs, '3 · si no está, lo dice con cuántas revisó, sin inventar (' + f2.nota + ')');
const f3 = c3.formularioLimpieza_({ propiedad: '1102 de la zona', buscar_foto: 'x' }, {});
ok(f3.ok && !f3.encontrado && (f3.ambiguo || /No hay/.test(f3.nota || '')), '3 · una unidad que no tiene limpiezas no se confunde con otra');
const f4 = c3.formularioLimpieza_({ propiedad: 'Lirio 1808' }, {});
ok(f4.ok && f4.encontrado && f4.fecha === '2026-12-03' && f4.recientes.length === 3, '3 · sin fecha, el último formulario y las últimas limpiezas (' + f4.fecha + ')');
const ruta = ag.slice(ag.indexOf("case 'ruta_del_dia'"), ag.indexOf("case 'tareas_abiertas'"));
ok(/fecha: inp\.fecha \|\| ''/.test(ruta) && /buscar_foto: inp\.buscar_foto/.test(ruta), '3 · ruta_del_dia con propiedad no fija la fecha en hoy y pasa buscar_foto');
ok(/T\('ruta_del_dia'[^\n]*\n[^\n]*buscar_foto: s\(/.test(ag), '3 · ruta_del_dia ofrece buscar_foto');

/* ── 4 · Las fotos llegan al chat desde el Modo calle y el segundo plano ── */
['calle', 'segundo_plano', 'llamada'].forEach(cn => {
  chat.length = 0; c3.AGENTE_CANAL_ = cn;
  const t = c3.flPantalla_({ email: 'x@y' }, 'Respuesta', { fotosPantalla: [{ t: 'puerta', id: 'PUERTA_B_0001' }] });
  ok(t === 'Respuesta' && chat.length === 1 && /\[\[fotos\]\]/.test(chat[0]), '4 · ' + cn + ': la foto va al chat en un mensaje aparte');
});
c3.AGENTE_CANAL_ = 'hub';
ok(/\[\[fotos\]\]/.test(c3.flPantalla_({ email: 'x@y' }, 'R', { fotosPantalla: [{ t: 'puerta', id: 'PUERTA_B_0001' }] })), '4 · en el chat, debajo de la respuesta (como antes)');
process.exit(fallo);
