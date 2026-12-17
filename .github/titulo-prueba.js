/* El título corto (Juan, 17-dic-2026: «tenemos que asegurarnos que sean títulos que quepan en el espacio… ponerlo como regla
   para que esos títulos siempre tengan 4 palabras»; y también en las tarjetas del Centro de mando) y la pantalla de la prueba (Alma con aire en
   la cápsula del título, abajo minimizado al abrir, material blanco hueso y el marco completo). Revisa:
     1. UNA sola regla: apps-script/pruebaguiada.js define TITULO_MAX_PALABRAS_ = 4, tituloValidar_ y tituloEnCuatro_, y
        nadie más los define; funcionan (4 palabras pasa, 5 no; lo viejo se recorta por palabras, sin terminar en «de»/«y»);
     2. el robot se niega a un título largo (guion.titulo en proyecto_upsert, «titulo» en prueba_visual_subir); sin título,
        le pone el del nombre recortado y lo avisa; prueba_titulo existe en Código.js; lo que se muestra sale de pruebaTituloDe_;
     3. js/sa-prueba.js: el título en una línea (nowrap, «…») y encajarTitulo; la roca del título con el tamaño «encajada»;
        abajo empieza minimizado (S.min = true al armar) y los pasos solo se narran con el panel abierto; el marco deja
        MARCO_AIRE y no tiene sombras de borde por fuera que se recorten; el material hueso (sin el gris lavanda #D6D7E0).
   node .github/titulo-prueba.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), lee = f => fs.readFileSync(path.join(R, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const PG = lee('apps-script/pruebaguiada.js'), PV = lee('apps-script/pruebavisual.js'), PH = lee('apps-script/pruebahistorial.js'), CO = lee('apps-script/Código.js'), UI = lee('js/sa-prueba.js');
/* 1 · una sola regla */
ok(/var TITULO_MAX_PALABRAS_ = 4;/.test(PG), '1 · TITULO_MAX_PALABRAS_ = 4 en apps-script/pruebaguiada.js (Juan: 4 palabras)');
const otros = fs.readdirSync(path.join(R, 'apps-script')).filter(f => f.endsWith('.js') && f !== 'pruebaguiada.js').filter(f => /function (tituloValidar_|tituloEnCuatro_)\b|var TITULO_MAX_PALABRAS_\b/.test(lee('apps-script/' + f)));
ok(!otros.length, '1 · la regla del título vive en un solo lugar: usa tituloValidar_ / tituloEnCuatro_ de pruebaguiada.js, no la copies (' + otros.join(', ') + ')');
let tituloValidar_, tituloEnCuatro_;
try {
  const ini = PG.indexOf('var TITULO_MAX_PALABRAS_'), fin = PG.indexOf('/* Robot dsBot · prueba_titulo');
  ({ tituloValidar_, tituloEnCuatro_ } = new Function(PG.slice(ini, fin) + '; return { tituloValidar_, tituloEnCuatro_ };')());
} catch (e) { ok(false, '1 · no pude leer tituloValidar_: ' + e.message); }
if (tituloValidar_) {
  ok(tituloValidar_('Ícono de Alma').ok && tituloValidar_('Moments · qué grabar').ok, '1 · un título de 4 palabras o menos pasa');
  const r5 = tituloValidar_('Correo deslizar y responder rápido');
  ok(!r5.ok && /4 palabras o menos/.test(r5.error), '1 · uno de 5 palabras se niega y el mensaje dice qué hacer');
  ok(!tituloValidar_('').ok, '1 · sin título, se niega');
  ok(tituloEnCuatro_('Alma App › Moments · Qué grabar en la isla') === 'Moments · Qué grabar' && tituloEnCuatro_('Correo: deslizar y responder rápido') === 'Correo: deslizar', '1 · lo viejo se recorta por palabras, sin terminar en «de» ni «y»');
}
/* 2 · el robot se niega */
ok(/var tt = tituloValidar_\(g\.titulo\); if \(!tt\.ok\) return \{ ok: false/.test(PG), '2 · proyecto_upsert con un guion.titulo largo se niega (pruebaGuion_ → tituloValidar_)');
ok(/m\.guion\.titulo = tAuto = tituloEnCuatro_\(m\.nombre\)/.test(lee('apps-script/registro.js')) && /out\.aviso_titulo = /.test(lee('apps-script/registro.js')), '2 · sin guion.titulo, proyecto_upsert le pone el del nombre recortado y lo avisa (nunca se ve uno largo)');
ok(/var tt = tituloValidar_\(b\.titulo\)/.test(PV) && /titulo: tVe, aviso_titulo:/.test(PV), '2 · prueba_visual_subir valida «titulo» y avisa el título que se ve');
ok(/case 'prueba_titulo': return json_\(pruebaTituloRobot_\(body\)\)/.test(CO), '2 · el robot prueba_titulo existe (para acortar los títulos que ya están)');
ok((PH.match(/titulo: pruebaTituloDe_\(/g) || []).length >= 2 && /titulo: pruebaTituloDe_\(/.test(PG), '2 · lo que se muestra arriba de la prueba sale de pruebaTituloDe_ (detalle y empezar)');
/* 3 · la pantalla */
ok(/"\.sap-h\{[^"]*white-space:nowrap;overflow:hidden;text-overflow:ellipsis/.test(UI) && /function encajarTitulo\(\)/.test(UI) && /r\.prueba\.titulo \|\| r\.prueba\.nombre/.test(UI), '3 · el título va en una línea (encajarTitulo baja la letra antes de cortar) y usa prueba.titulo');
ok(/rc\.setAttribute\("data-sa-hueco", "encajada"\)/.test(UI) && /"\.sap-roca\{flex:none;width:38px;height:38px/.test(UI), '3 · Alma en la cápsula del título con el tamaño «encajada» (38 px): no toca los bordes');
ok(/S\.min = true; root\.classList\.add\("grande"\)/.test(UI) && /S\.herr === "instr" && !S\.min\) return narrarInstr/.test(UI), '3 · abajo empieza minimizado y los pasos se narran solo al abrirlo');
ok(/var MARCO_AIRE = (\d+)/.test(UI) && +UI.match(/var MARCO_AIRE = (\d+)/)[1] >= 8 && /"\.sap\.mat:not\(\.full\) \.sap-esc\{padding:" \+ MARCO_AIRE/.test(UI) && !/\.sap\.mat \.sap-marco\{[^"]*0 0 0 9px/.test(UI), '3 · el marco completo: el escenario deja MARCO_AIRE por los 4 lados (nada se recorta)');
ok(!/#D6D7E0|#CBCCD7/i.test(UI) && /--lav:#F1EBE0/.test(UI), '3 · el material del prototipo es blanco hueso, no gris lavanda');
process.exit(fallo);
