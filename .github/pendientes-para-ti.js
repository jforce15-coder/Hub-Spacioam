/* Para ti · «Lo que necesito de ti» (Juan, 17-dic-2026; Decisión 075). Que no vuelva:
   1. Pendientes abre siempre en Para ti (PV.vista "para", primera del menú) y la lista sale de pvParaJuntar: solo Decidir y
      pruebas de elegir (A · B · C) «por probar». Ninguna prueba de producto.
   2. Cada tarjeta lleva su CTA en grande (pvCta / pendCta_ del Hub), el control ahí mismo y el estado vacío digno.
   3. El Hub solo manda a Pendientes y a pruebas_para_juan las pruebas de elegir (pendPruebasDeJuan_, PJ_PRODUCTO_);
      proyecto_upsert avisa cuando guarda una prueba de producto. El número del botón es lo que de verdad espera a Juan.
   4. El título de cada tarjeta: 4 palabras o menos, en una línea, sin «…» (Juan, 17-dic-2026). Sale de titulo_corto, que
      el Hub arma con la ÚNICA regla (tituloValidar_ / tituloEnCuatro_ de pruebaguiada.js, nadie más la define); la tarjeta
      no recorta ni desborda (nowrap, overflow hidden, sin ellipsis) y el título largo pasa al porqué.
   5. Pendientes NUNCA se abre solo al entrar a la app, ni con algo urgente (Juan, 17-dic-2026): solo cuenta el número del
      botón. Lo que carga, pinta o cuenta no abre la hoja, y en el inicio cada SANav.pendientes( nace de un toque de Juan.
   6. Lo que Juan ya respondió se ve leído (Juan, 17-dic-2026): la tarjeta muestra en grande lo que eligió, pasa a leída (UNA
      pieza, pvLeida, sin CTA ni botones) y baja a «Ya respondiste» (las de hoy, plegable) en Para ti y en las demás vistas
      del Centro de mando. El número no las cuenta. El Hub trae «respondidas» de una sola fuente (pendRespondidas_: ajustes
      de Juan en el registro, anotaciones.eleccion de la prueba, y lo que pasó por pendResponderAnotado_).
   7. Lo que se repite va en UNA tarjeta por tipo y subproyecto (Juan, 17-dic-2026; Decisión 076): promesas vencidas, encargos
      listos y lo del mismo título (pendAgrupar_ en el Hub, pvParaGrupos en la app); la red de salidas, solo la más nueva. Más
      de PEND_PARA_TI_MAX_ tarjetas sueltas o dos iguales y para_juan lo avisa.
   8. El Centro de mando nunca cambia solo (Juan, 24-dic-2026; Decisión 199): si el Hub falla o contesta sin su forma, se queda lo
      último en su orden, con una línea que lo dice. No hay una segunda vista a donde caer.
   node .github/pendientes-para-ti.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const NAV = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8');
const leer = (f) => fs.readFileSync(path.join(R, 'apps-script', f), 'utf8');
const PEN = leer('pendientes.js'), PH = leer('pruebahistorial.js'), REG = leer('registro.js'), COD = leer('Código.js');
function fuente(T, nombre) {
  const i = T.indexOf('function ' + nombre + '(');
  if (i < 0 || T.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;
  let j = T.indexOf('{', i), n = 0, k = j;
  for (; k < T.length; k++) { if (T[k] === '{') n++; else if (T[k] === '}' && --n === 0) break; }
  return T.slice(i, k + 1);
}
const fn = (T, n) => { const f = fuente(T, n); return f ? new Function(f + '; return ' + n + ';')() : null; };

/* 1 · abre en Para ti y la lista no trae pruebas de producto */
ok(/PV\.vista = "para";/.test(NAV) && /var PV_MENU = \[\["para", "Para ti"/.test(NAV), '1 · Pendientes abre en «Para ti», la primera del menú del Centro de mando');
ok(/else PV\.vista = "para";/.test(fuente(NAV, 'pendDesdeBoton') || ''), '1 · el botón de Pendientes (sin pestaña) siempre vuelve a «Para ti»');
const juntar = fn(NAV, 'pvParaJuntar');
ok(!!juntar, '1 · una sola pvParaJuntar');
if (juntar) {
  const L = juntar([
    { tipo: 'decidir', id: 'a', ts: 1, p: {} }, { tipo: 'decidir', id: 'b', ts: 2, urgente: true, p: {} },
    { tipo: 'probar', id: 'c', ts: 9, p: { tipo: 'elegir', estado: 'por probar' } }, { tipo: 'probar', id: 'd', ts: 9, p: { tipo: 'funciona', estado: 'por probar' } },
    { tipo: 'probar', id: 'e', ts: 9, p: { estado: 'por probar' } }, { tipo: 'leer', id: 'f', ts: 9, p: {} }, { tipo: 'curso', id: 'g', ts: 9, p: {} }]);
  ok(L.map((x) => x.id).join() === 'b,a,c', '1 · Para ti: lo urgente, luego Decidir, luego las pruebas de elegir; nada de producto, Leer ni En curso (salió ' + L.map((x) => x.id).join() + ')');
}
/* 2 · el CTA y el control ahí mismo */
const cta = fn(NAV, 'pvCta'), rec = fn(NAV, 'pvRecomendada'), tar = fuente(NAV, 'pvParaTarjeta') || '', para = fuente(NAV, 'pvParaTi') || '';
ok(!!cta && cta({ tipo: 'probar', p: {} }) === 'Mira la prueba y elige' && cta({ tipo: 'decidir', p: { cta: 'Pon la llave' } }) === 'Pon la llave' && cta({ tipo: 'decidir', p: { responder: true } }) === 'Responde', '2 · pvCta: el del Hub, o el mismo cálculo');
ok(!!rec && rec({ tarjeta: { tipo: 'pregunta', opciones: ['X', 'Y'] }, contexto: { propone: 'Te recomiendo: Y' } }) === 'Y', '2 · pvRecomendada marca la opción que se recomienda');
ok(/san-pt-cta", pvCta\(x\)/.test(tar) && /pendOpciones\(/.test(tar) && /pendResponder\(/.test(tar) && /pruebaAbrir\(p\)/.test(tar) && /cerrarHueco\(c,/.test(tar), '2 · cada tarjeta: CTA en grande, opciones, responder escrito o dictado, abrir la prueba, y se va con su hueco cerrándose');
ok(/Nada te espera\./.test(para) && /Alma sigue trabajando\./.test(para), '2 · el estado vacío: «Nada te espera. Alma sigue trabajando.»');
ok(/Proyecto › Subproyecto|" › " \+ pvSub/.test(para) && !/esfera/i.test(para), '2 · agrupado por Proyecto › Subproyecto, nunca por esfera');
/* 3 · el Hub */
const pc = fn(PEN, 'pendCta_');
ok(!!pc && pc({ tipo: 'elegir' }) === 'Mira la prueba y elige' && pc({ tipo_tarjeta: 'desbloquear', acciones: [{ url: 'https://x/alma/inicio.html#ajustes-llaves' }] }) === 'Pon la llave' && pc({ tarjeta: { tipo: 'pregunta', opciones: ['a', 'b'] }, responder: true }) === 'Elige una', '3 · pendCta_ da un verbo claro');
ok(/pruebas = pendPruebasDeJuan_\(adm\)/.test(fuente(PEN, 'pendientesTodo_') || '') && /si\[p\.id\] === 'elegir'/.test(fuente(PEN, 'pendPruebasDeJuan_') || ''), '3 · Pendientes solo recibe pruebas de elegir (pendPruebasDeJuan_)');
ok(/x\.tipo !== 'elegir'[^\n]*PJ_PRODUCTO_/.test(fuente(PH, 'pruebasParaJuan_') || ''), '3 · pruebas_para_juan deja fuera las de producto (PJ_PRODUCTO_)');
ok(/pruebaTipo_\(phGuion_\(m\)\) !== 'elegir'\) out\.aviso/.test(fuente(REG, 'regUpsert_') || ''), '3 · proyecto_upsert avisa que una prueba de producto no va a Juan');
ok(/case 'para_juan': return json_\(pendParaJuanRobot_\(\)\)/.test(COD), '3 · el robot para_juan dice lo que Juan ve en Para ti');
ok(/n = pendNumero\(\)/.test(fuente(NAV, 'pendPintar') || '') && /pruebas\.lista[^\n]*elegir/.test(fuente(NAV, 'pendNumero') || ''), '3 · el número del botón es lo que espera a Juan (Decidir + pruebas de elegir)');
/* 4 · el título corto */
const PG = leer('pruebaguiada.js');
const copias = fs.readdirSync(path.join(R, 'apps-script')).filter(f => f.endsWith('.js') && f !== 'pruebaguiada.js' && /function (tituloValidar_|tituloEnCuatro_)\b|var TITULO_MAX_PALABRAS_\b/.test(leer(f)));
ok(/var TITULO_MAX_PALABRAS_ = 4;/.test(PG) && !copias.length && !/function (tituloValidar_|tituloEnCuatro_)\b/.test(NAV), '4 · la regla del título vive solo en apps-script/pruebaguiada.js (usa tituloValidar_ / tituloEnCuatro_, no la copies' + (copias.length ? ': ' + copias.join(', ') : '') + ')');
let T4 = null;
try { const a = PG.indexOf('var TITULO_MAX_PALABRAS_'), b = PG.indexOf('function pruebaTituloDe_'); T4 = new Function(PG.slice(a, b) + '; return { tituloValidar_, tituloEnCuatro_ };')(); } catch (e) { ok(false, '4 · no pude leer la regla del título: ' + e.message); }
if (T4) {
  const largos = ['Alma App › Pendientes › Lo que necesito de ti en un solo lugar', 'Responder a la recepción sobre la tarjeta perdida del apartamento', 'Ícono de Alma', 'Supercalifragilisticoespialidosamente largo'];
  const cortos = largos.map(T4.tituloEnCuatro_);
  ok(cortos.every(t => T4.tituloValidar_(t).ok && t.indexOf('…') < 0 && !/\s(de|del|y|a|la|el|en)$/i.test(t)), '4 · tituloEnCuatro_ deja 4 palabras o menos, sin «…» ni terminar en «de»/«y» (' + cortos.join(' | ') + ')');
  /* Nunca termina en una palabra débil (Juan, 17-dic-2026: «Mañana: 2 salidas sin» quedaba cojo). */
  const debiles = { 'Mañana: 2 salidas sin limpieza confirmada': 'Mañana: 2 salidas', 'Envío prometido no se envió a tiempo': 'Envío prometido', 'WhatsApp a Recepción sin respuesta todavía': 'WhatsApp a Recepción', 'Mensaje a huésped no llegó': 'Mensaje a huésped', 'Pago de la limpieza con tarjeta': 'Pago de la limpieza' };
  const malos = Object.keys(debiles).filter(k => T4.tituloEnCuatro_(k) !== debiles[k] || /\s(de|del|sin|con|para|por|a|al|el|la|los|las|y|o|en|un|una|que)$/i.test(T4.tituloEnCuatro_(k)));
  ok(!malos.length, '4 · tituloEnCuatro_ nunca termina en de, del, sin, con, para, por, a, al, el, la, los, las, y, o, en, un, una, que' + (malos.length ? ': ' + malos.map(k => k + ' → ' + T4.tituloEnCuatro_(k)).join(' | ') : ''));
}
const vestir = fuente(PEN, 'pendVestir_') || '';
ok(/x\.titulo_corto = [^\n]*tituloValidar_\(x\.titulo_corto\)[^\n]*tituloEnCuatro_\((String\()?x\.titulo\b/.test(vestir) && /forEach\(pendVestir_\)/.test(fuente(PEN, 'pendientesTodo_') || '') && /pendVestir_\(x\)/.test(fuente(PEN, 'pendParaJuanRobot_') || ''), '4 · el Hub le pone a cada tarjeta su titulo_corto (pendVestir_ en Pendientes y en el robot para_juan)');
ok(/titulo_corto: tituloEnCuatro_\(p\.nombre\)/.test(fuente(REG, 'regTarjetas_') || '') && /titulo_corto: pruebaTituloDe_\(g, m\.nombre\)/.test(PG), '4 · un registro con nombre largo trae su título corto aparte (el del proyecto o el guion.titulo de la prueba)');
const tarjeta = fuente(NAV, 'pvParaTarjeta') || '';
ok(/p\.titulo_corto \|\| p\.titulo/.test(tarjeta) && /porque = largo \+/.test(tarjeta), '4 · la tarjeta pinta titulo_corto y el título largo pasa al porqué');
const css = (NAV.match(/\.san-scope \.san-pt-t\{[^}]*\}/) || [''])[0];
ok(/white-space:nowrap/.test(css) && /overflow:hidden/.test(css) && !/ellipsis/.test(css) && !/overflow-wrap:anywhere/.test(css), '4 · el título va en una línea que no desborda y nunca con «…» (nowrap, overflow hidden, sin ellipsis)');
/* 5 · nunca se abre solo */
const abre = /pendAbrir\(true\)|pendDesdeBoton\(|SANav\.pendientes\(/;
const sueltas = ['pendCargar', 'pendPintar', 'pendNumeroPoner', 'pvParaTi', 'pendLista', 'pendTemas'].filter(n => abre.test(fuente(NAV, n) || ''));
ok(!sueltas.length, '5 · cargar, pintar o contar Pendientes no abre la hoja (Juan: nunca se abre solo, ni con algo urgente)' + (sueltas.length ? ': ' + sueltas.join(', ') : ''));
const INI = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8').split('\n');
const solas = INI.map((l, i) => ({ l, i })).filter(z => /SANav\.pendientes\(/.test(z.l) && !/toque\(|e\.target|#reportes|onclick|addEventListener|abrir: function/.test(INI.slice(Math.max(0, z.i - 4), z.i + 1).join('\n')));
ok(!solas.length, '5 · en el inicio, cada SANav.pendientes( nace de un toque (botón, Tablero, Ajustes › Reportes): nada lo abre al entrar' + (solas.length ? ': líneas ' + solas.map(z => z.i + 1).join(', ') : ''));
/* 6 · ya respondiste */
const SC = leer('calle.js'), UIJ = leer('ui.js');
ok(/case 'pendienteResponder': return json_\(pendResponderAnotado_\(ses, body\)\)/.test(COD) && /pendResponderAnotado_\(ses, \{ id: pd\.id/.test(SC) && /'pendiente\.responder'\) return pendResponderAnotado_\(/.test(UIJ), '6 · las tres puertas de una respuesta (app, superficie, calle) la anotan (pendResponderAnotado_)');
ok(/respondidas: respondidas/.test(fuente(PEN, 'pendientesTodo_') || '') && /pendRespondidas_\(\)/.test(fuente(PEN, 'pendientesTodo_') || ''), '6 · el Hub manda «respondidas» con lo de Pendientes');
const rd = fuente(PEN, 'pendRespondidas_') || '';
ok(/a\.tipo === 'eleccion'/.test(rd) && /a\.de !== 'juan'/.test(rd) && /PEND_RESP_/.test(rd), '6 · una sola fuente: ajustes de Juan del registro (respuesta y elección de la prueba) y lo anotado al responder');
let RT = null; try { RT = new Function('var PRUEBA_OTRA_ = "otra";' + fuente(PEN, 'pendRespTexto_') + '; return pendRespTexto_;')(); } catch (e) { ok(false, '6 · no pude leer pendRespTexto_: ' + e.message); }
if (RT) ok(RT({ tipo: 'eleccion', grupo: 'g', opcion: 'B' }, { g: [{ k: 'A', t: 'Tablero' }, { k: 'B', t: 'Lista' }] }) === 'Elegiste B · Lista' && RT({ tipo: 'eleccion', grupo: 'g', opcion: 'otra' }) === 'Pediste otra versión' && RT({ texto: 'A «¿Cuál voz?»: La pausada' }) === 'Respondiste: La pausada' && RT({ texto: 'Ya lo hice.' }) === 'Dijiste: Ya lo hice', '6 · el texto grande: «Elegiste B · Lista», «Respondiste: …», «Dijiste: Ya lo hice»');
const pvRT = fn(NAV, 'pvRespTexto');
ok(!!pvRT && pvRT('Una más pausada', 'opcion') === 'Elegiste Una más pausada' && pvRT('Mañana', 'texto') === 'Respondiste: Mañana', '6 · en la app, lo recién respondido se dice igual (pvRespTexto)');
const leida = fuente(NAV, 'pvLeida') || '';
ok(!!leida && /san-pt-leida/.test(leida) && /san-pt-ok/.test(leida) && /san-pt-resp/.test(leida) && !/"button"|san-pt-cta|san-pt-acc/.test(leida), '6 · una sola pieza leída (pvLeida): marca de listo, lo elegido en grande, sin CTA ni botones');
ok(/pvYaRespondiste\(l\)/.test(fuente(NAV, 'pvParaTi') || '') && /pvYaRespondiste\(l\)/.test(fuente(NAV, 'pendTemas') || '') && /pvLeida\(r\)/.test(fuente(NAV, 'pvYaRespondiste') || '') && /cerrada/.test(fuente(NAV, 'pvYaRespondiste') || ''), '6 · «Ya respondiste» (plegable) al final de Para ti y de las demás vistas del Centro de mando, con la misma pieza');
const pt = fuente(NAV, 'pvParaTarjeta') || '';
ok(/quita\.ya = true/.test(pt) && /pvLeida\(pvRespAnotar\(p, t, tipo\)\)/.test(pt) && /setTimeout\(saca, 1500\)/.test(pt), '6 · al responder, la tarjeta no se va de golpe: pasa a leída con lo elegido y después baja');
ok(/!ya\[p\.id\]/.test(fuente(NAV, 'pendNumero') || '') && /todos\.filter\(function \(x\) \{ return !ya\[x\.id\]; \}\)/.test(fuente(NAV, 'pvParaTi') || ''), '6 · el número y la lista de arriba solo cuentan lo que no tiene respuesta');
const cssL = (NAV.match(/\.san-scope \.san-pt-leida\{[^}]*\}/) || [''])[0];
ok(/background:#[0-9A-Fa-f]{6}/.test(cssL) && !/backdrop-filter|background:rgba/.test(cssL), '6 · la leída es sólida y apagada (se distingue a simple vista)');
/* 7 · agrupado (Juan, 17-dic-2026: «todo lo que necesitamos de mí, ordenado, claro y fácil»; Decisión 076 (docs/decisiones/076-para-ti-agrupado.md)). Con lo que había
   ese día (66 tarjetas: 24 «Promesa vencida», 19 «Ticket … listo», 5 «Hoy/Mañana: N salidas…»), Para ti no puede pasar de
   PEND_PARA_TI_MAX_ tarjetas sueltas ni tener dos con el mismo título y subproyecto. */
let AG = null;
try { AG = new Function((PEN.match(/var PEND_PARA_TI_MAX_ = \d+;/) || [''])[0] + ['pendGrupoDe_', 'pendAgrupar_', 'pendParaTiTarjetas_', 'pendParaTiAvisos_'].map(n => fuente(PEN, n)).join('\n') + '; return { pendAgrupar_, pendParaTiTarjetas_, pendParaTiAvisos_, max: PEND_PARA_TI_MAX_ };')(); } catch (e) { ok(false, '7 · no pude leer pendAgrupar_ / pendParaTiTarjetas_ / pendParaTiAvisos_ (una sola de cada una en pendientes.js): ' + e.message); }
if (AG) {
  const ruta = (t) => ({ texto: t }), F = [];
  let ts = 1000;
  ['Z1', 'Z1', 'Z7', 'Z10', 'Z10', 'Casa', 'Z2', 'Z7', 'Z13', 'Z1', 'Z10', '', 'Z7', 'Z2', 'Z10', 'Z13', 'Z13', 'Z13', '', 'Z13', 'Z4', 'Z10', 'Z7', 'Z7'].forEach((z, i) =>
    F.push({ id: 'pr' + i, origen: 'promesa', titulo: 'Promesa vencida' + (z ? ' · ' + z : ''), titulo_corto: 'Promesa vencida' + (z ? ' · ' + z : ''), cta: 'Elige una', ruta: ruta('Spacio AM › Operación'), ts: ts++ }));
  ['Operación', 'Operación', 'Huéspedes', 'Web app Epi'].forEach((sub, j) => { for (let i = 0; i < [8, 1, 7, 3][j]; i++) F.push({ id: 'tk' + j + i, origen: 'segundo_plano', titulo: 'Ticket T-SEC listo · Encargo ' + i, titulo_corto: 'Ticket T-SEC listo', cta: 'Responde', ruta: ruta('Spacio AM › ' + sub), ts: ts++ }); });
  ['Hoy: 3 salidas', 'Mañana: 5 salidas', 'Hoy: 1 salida', 'Mañana: 1 salida', 'Mañana: 2 salidas'].forEach((t, i) => F.push({ id: 'rs' + i, origen: 'red_salidas', titulo: t + ' sin limpieza confirmada', titulo_corto: t, cta: 'Responde', ruta: ruta('Spacio AM › Web app Epi'), ts: ts++ }));
  for (let i = 0; i < 13; i++) F.push({ id: 'su' + i, origen: 'chat', titulo: 'Cosa suelta ' + i, titulo_corto: 'Cosa suelta ' + i, cta: 'Responde', ruta: ruta('Spacio AM › Huéspedes'), ts: ts++ });
  F.push({ id: 'du1', origen: 'chat', titulo: 'Reseña negativa', titulo_corto: 'Reseña negativa', cta: 'Responde', ruta: ruta('Spacio AM › Huéspedes'), ts: ts++ }, { id: 'du2', origen: 'chat', titulo: 'Reseña negativa', titulo_corto: 'Reseña negativa', cta: 'Responde', ruta: ruta('Spacio AM › Huéspedes'), ts: ts++ });
  const antes = AG.pendParaTiTarjetas_(F.map(x => Object.assign({}, x)));
  ok(AG.pendParaTiAvisos_(antes).length >= 2, '7 · sin agrupar, para_juan avisa (más de ' + AG.max + ' sueltas y dos iguales): ' + antes.length + ' tarjetas');
  const L = AG.pendAgrupar_(F.map(x => Object.assign({}, x))), T = AG.pendParaTiTarjetas_(L), av = AG.pendParaTiAvisos_(T);
  const sueltas = T.filter(t => !t.n).length, pro = T.filter(t => /promesas vencidas/.test(t.titulo)), enc = T.filter(t => /encargos listos/.test(t.titulo)), sal = L.filter(x => x.origen === 'red_salidas');
  ok(sueltas <= AG.max && !av.length, '7 · Para ti: ' + F.length + ' cosas quedan en ' + T.length + ' tarjetas, ' + sueltas + ' sueltas (máximo ' + AG.max + ') y ninguna repetida' + (av.length ? ': ' + av.join(' | ') : ''));
  ok(pro.length === 1 && pro[0].titulo === '24 promesas vencidas' && pro[0].cta === 'Elige en cada una' && pro[0].ids.length === 24, '7 · las promesas vencidas: UNA tarjeta por subproyecto, «24 promesas vencidas · Elige en cada una», con cada una adentro');
  ok(enc.length === 3 && enc.every(t => t.cta === 'Revísalos') && L.filter(x => x.grupo && /encargo/.test(x.grupo.k)).every(x => x.grupo.todas === 'Ya los revisé'), '7 · los «Ticket … listo»: una tarjeta por subproyecto, «N encargos listos · Revísalos» con «Ya los revisé» para todos');
  ok(sal.length === 1 && sal[0].id === 'rs4', '7 · la red de salidas: solo la revisión más nueva (las viejas ya no dicen la verdad)');
  ok(T.filter(t => t.titulo === 'Reseña negativa').length === 1, '7 · dos tarjetas con el mismo título y subproyecto van juntas');
  ok(AG.pendAgrupar_([{ id: 'a', origen: 'promesa', titulo: 'Promesa vencida', titulo_corto: 'Promesa vencida', ruta: ruta('X') }])[0].grupo === undefined, '7 · una sola no se agrupa');
}
let SA = null;
try { SA = new Function((PEN.match(/var PEND_PIDE_ALGO_ = .*;/) || [''])[0] + (PEN.match(/var PEND_SIN_SI_ = .*;/) || [''])[0] + fuente(PEN, 'pendEncargoSoloAvisa_') + '; return pendEncargoSoloAvisa_;')(); } catch (e) { ok(false, '7 · no pude leer pendEncargoSoloAvisa_: ' + e.message); }
if (SA) {
  const e = (resumen, detalle, extra) => Object.assign({ tipo: 'atencion', origen: 'segundo_plano', titulo: 'Ticket T-4A21 listo · Inventario', resumen, detalle: detalle || '' }, extra || {});
  ok(SA(e('Ya terminé el inventario de toallas: faltan 6.')) && !SA(e('¿Compro las 6 toallas que faltan?')) && !SA(e('Listo el mensaje.', 'Quedó como borrador, no salió nada: ¿lo envío?')) && !SA(e('No pude terminar el encargo.')) &&
    !SA(e('Listo.', '', { tarjeta: JSON.stringify({ tipo: 'pregunta', opciones: ['A', 'B'] }) })) && !SA(e('Ya terminé.', '', { origen: 'chat' })), '7 · un encargo listo que solo avisa va a Notificaciones; se queda en Para ti si pregunta, pide algo, dejó un borrador o falló (pendEncargoSoloAvisa_)');
}
ok(/pendEncargoSoloAvisa_\(x\) \? 'leer'/.test(fuente(PEN, 'pendItems_') || '') && /replace\(\/\^Ticket T-/.test(fuente(PEN, 'pendVestir_') || ''), '7 · pendItems_ manda a Leer lo que solo avisa y el título corto de un encargo dice qué se encargó, no «Ticket T-… listo»');
const pjr = fuente(PEN, 'pendParaJuanRobot_') || '';
ok(/pendAgrupar_\(items\)/.test(fuente(PEN, 'pendientesTodo_') || '') && /pendAgrupar_\(items\)/.test(pjr) && /avisos: pendParaTiAvisos_\(l\)/.test(pjr), '7 · Pendientes y el robot para_juan agrupan con la misma pendAgrupar_, y para_juan trae «avisos»');
ok(/pendReemplazar_\('red_salidas'/.test(leer('redsalidas.js')), '7 · la red de salidas cierra sus tarjetas viejas al hacer la revisión nueva (pendReemplazar_)');
const pg = fn(NAV, 'pvParaGrupos');
if (pg) {
  const g = { k: 'promesa|X', titulo: '3 promesas vencidas', cta: 'Elige en cada una' };
  const R = pg([{ id: 'a', ts: 3, p: { grupo: g } }, { id: 'b', ts: 2, p: {} }, { id: 'c', ts: 1, urgente: true, p: { grupo: g } }, { id: 'd', ts: 1, p: { grupo: { k: 'sola' } } }]);
  ok(R.length === 3 && R[0].tipo === 'grupo' && R[0].miembros.length === 2 && R[0].urgente && R[1].id === 'b' && R[2].id === 'd', '7 · la app junta lo agrupado en UNA tarjeta en el lugar de su primera (pvParaGrupos); si queda una sola, va suelta');
} else ok(false, '7 · una sola pvParaGrupos en js/sa-nav.js');
ok(/pvParaGrupos\(pvParaJuntar\(todos\)\)/.test(fuente(NAV, 'pvParaTi') || '') && /pvParaGrupo\(x, D\)/.test(fuente(NAV, 'pvParaTi') || '') && /gr\[k\]/.test(fuente(NAV, 'pendNumero') || ''), '7 · Para ti pinta la tarjeta agrupada (pvParaGrupo) y el número del botón la cuenta una vez');
/* 8 · una respuesta que falla nunca cambia la pantalla. Decisión 199 (docs/decisiones/199-el-centro-de-mando-no-cambia-solo.md) */
const M8 = 'Decisión 199: una sola forma en el Centro de mando. Si el Hub falla, pendAplicar deja AL.pendData como estaba y prende AL.pendMal; nunca pinta otra lista.';
const ap = fuente(NAV, 'pendAplicar'), pl = fuente(NAV, 'pendLista') || '';
ok(!!ap, '8 · una sola pendAplicar');
if (ap) {
  const corre = (AL, r) => { new Function('AL', 'pendSinTocados', 'pendPintar', ap + '; return pendAplicar;')(AL, (x) => x, () => {})(r); return AL; };
  const bien = { ok: true, areas: [], atencion: [{ id: 'a' }], leer: [], listo: [] };
  const malas = [['nada', undefined], ['error', { ok: false, error: 'x' }], ['sin forma', { ok: true, lista: [{ id: 'z' }] }], ['solo «igual»', { ok: true, igual: true }]];
  malas.forEach(([n, r]) => {
    const con = corre(corre({}, bien), r), sin = corre({}, r);
    ok(con.pendData === bien && con.pend.length === 1 && con.pend[0].id === 'a' && con.pendMal === true, '8 · respuesta mala (' + n + ') con la lista ya puesta: no se mueve nada. ' + M8);
    ok(!sin.pendData && !sin.pendCargado && sin.pendMal === true, '8 · respuesta mala (' + n + ') al abrir: lo dice, no inventa una lista. ' + M8);
  });
  ok(corre(corre({}, malas[0][1]), bien).pendMal === false, '8 · cuando llega bien, el aviso se quita');
}
ok(/pendMalAviso\(lz\)/.test(pl) && /pendTemas\(lz, D\)/.test(pl) && !/AL\.pend\.forEach|san-seg|pendPestanas/.test(pl), '8 · pendLista solo pinta pendTemas. ' + M8);
ok(/if \(D\.ultima\)[^\n]*x\.inert = true/.test(fuente(NAV, 'pendLista') || '') && /AL\.pendUlt = r;/.test(fuente(NAV, 'pendUltima') || '') && !/pendAplicar/.test(fuente(NAV, 'pendUltima') || ''), '8 · la última lista del Hub solo se lee: nada se contesta con ella. Decisión 199');
const pTem = fuente(NAV, 'pendTemas') || '', pe = fuente(NAV, 'pvEspera') || '';
ok(/if \(D\.copia && [^\n]*\{ pvEspera\(l\); return; \}/.test(pTem) && pTem.indexOf('pvEspera(l)') < pTem.indexOf('pvParaTi(l') && /san-esq/.test(pe) && !/pvParaTarjeta|pvCta/.test(pe),
  '8 · con la copia del teléfono (sin textos) no se arman tarjetas vacías: se ve la espera (Juan, 24-dic-2026: 34 iguales, «Sin proyecto · Revísalo»). Decisión 199');
ok(/function \(\) \{ pendAplicar\(null\); \}/.test(fuente(NAV, 'pendCargar') || ''), '8 · sin señal también se dice (pendCargar)');
process.exit(fallo);
