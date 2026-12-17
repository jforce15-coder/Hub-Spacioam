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
}
const vestir = fuente(PEN, 'pendVestir_') || '';
ok(/x\.titulo_corto = [^\n]*tituloValidar_\(x\.titulo_corto\)[^\n]*tituloEnCuatro_\(x\.titulo\)/.test(vestir) && /forEach\(pendVestir_\)/.test(fuente(PEN, 'pendientesTodo_') || '') && /pendVestir_\(x\)/.test(fuente(PEN, 'pendParaJuanRobot_') || ''), '4 · el Hub le pone a cada tarjeta su titulo_corto (pendVestir_ en Pendientes y en el robot para_juan)');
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
process.exit(fallo);
