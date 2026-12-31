/* LOS 4 EN LA ISLA (specs/2026-12-14-los-4-en-la-isla; Juan eligió «B · Isla anfitriona» el 14-dic-2026 en el banco
   pv:1krdDL5LjVvKLqcO7xYyNLGqbqMgpN-hS, con su ajuste: «que las notificaciones fueran lo más pequeño posible… y que solo
   aparecieran notificaciones altas cuando mostremos alguna imagen en la notificación o algún archivo»).
   Decisión 058 (docs/decisiones/058-los-4-en-la-isla.md). Esta revisión cuida:
   1. Dónde vive la isla (AlmaIslaReglas.aparato): iPhone con isla (vertical, zona segura de 51 a 70) y iPad (barra de
      estado de 18 a 32, pantalla ancha); en Safari, la computadora, un iPhone con muesca o acostado, no (los 4 siguen en
      la barra de la app).
   2. La regla del alto, en UNA sola función (AlmaIslaReglas.forma): un aviso normal es una línea del alto mínimo de la
      isla (iPhone 37,33; iPad, dentro de la franja de la barra de estado), por largo que sea su texto; crece hacia abajo
      SOLO con una imagen o un archivo válidos. En el iPhone crece hacia los lados, centrada en la isla y sin salirse de la
      pantalla; en el iPad, sin salirse de la franja libre (ni sobre la hora ni sobre la batería).
   3. js/alma-isla.js no pone ningún alto por su cuenta: todo alto sale de forma() (fo.h) o del alto de la isla (I.h).
   4. Los avisos (avisosDe): lo que espera a Juan sale aunque la página recién abra y no se repite; terminó, se trabó y un
      paso nuevo salen solo al cambiar; apagados, nada.
   5. El inicio carga las reglas antes que la isla y barraPintar le pasa la píldora a AlmaIsla.pintar.
   6. La entrada de todos (Juan, 14-dic-2026: la isla será también la del En vivo del Estudio de música y la de los avisos
      en general): AlmaIslaReglas.avisoDe deja cualquier aviso en una línea (sin saltos, con tope), con hasta 2 botones,
      un color seguro y el adjunto válido; la misma regla del alto vale para él (botones, fijo o estado no lo hacen alto);
      js/alma-isla.js expone avisar, estado y quitar, y la respuesta va a responder(valor) y al evento «alma-isla-respuesta».
   7. Alma vive en la isla (Decisión 059, docs/decisiones/059-alma-vive-en-la-isla.md; Juan, 14-dic-2026): tres tamaños
      (escucha, acompaña, aviso), los tres de UNA línea; escucha es del tamaño de la isla (la roca a su lado y un pulso),
      acompaña crece poco hacia los lados, nunca alto (ni con un adjunto); la roca va junto a la isla de la cámara, nunca
      encima; con Alma escuchando no se esconde la hora; sa-nav la manda a la isla al minimizarse y la saca al tocarla; la
      app (Alma/AlmaEnIslaReglas.swift) usa los mismos números. Decisión 059 (docs/decisiones/059-alma-vive-en-la-isla.md)
   10. La Isla simulada (Decisión 069): isla() dice «verdad» o «simulada»; la simulada, arriba al centro en el iPad, el
      iPhone con muesca y acostado; el morph elástico (elastica) termina exacto en la barrita y, con reducir movimiento, va
      directo; la guardia la devuelve. Decisión 069 (docs/decisiones/069-isla-simulada.md)
   11. O Los 4 o el texto (Decisión 142): queSeVe decide una sola cosa (texto, los4 o nada); js/alma-isla.js la pone en
      data-ve desde una sola función (verQue) y su CSS esconde a Los 4 con «texto» y el texto con todo lo demás; tapada por
      una pantalla de la app, nada. La hora de iOS sale de UNA cuenta (horaVisible) y se vuelve a mandar al volver a la página.
      Decisión 142 (docs/decisiones/142-o-los-4-o-el-texto.md)
   12. La barra real del iPhone (Decisión 211, que reemplazó a la 157): en el iPhone de pie la isla no se ensancha, Los 4 van
       debajo de la isla y la hora de iOS se ve. Lo que queda de la isla con señal y batería (Decisión 157): la señal de 0 a 3 sale de UNA regla (senalNivel); la isla ancha solo en
      el inicio del iPhone con Dynamic Island y con datos de la app (sin datos, nada cambia); Los 4 caben a su derecha en
      toda pantalla con isla y, si no cupieran, la pila se pasa a la izquierda; con ella la hora de iOS se esconde; con el
      texto de un aviso, tapada o la isla grande, no se ve. Decisión 211 (docs/decisiones/211-la-barra-real-del-iphone.md): reemplazó a la 157, que ya no se pinta en el iPhone de pie
   16. La línea del trámite (Juan, 29-dic-2026: «B · Línea de pasos»): en reposo la isla se ensancha con un punto por paso, sin
      tapar la cámara, la hora ni la pila; con muesca o sin isla, no. Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md)
   Uso: node .github/isla-reglas.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const REG = require(path.join(R, 'js/alma-isla-reglas.js'));

/* 1 · dónde vive */
const tel = REG.aparato({ ancho: 393, alto: 852, arriba: 59 }), pro = REG.aparato({ ancho: 402, alto: 874, arriba: 62 });
ok(tel && tel.tipo === 'iphone' && tel.isla.x === 133.5 && tel.isla.y === 11 && tel.isla.w === 126, '1 · iPhone 15 (393 × 852, zona 59): la isla de 126 pt al centro, 11 pt abajo');
ok(pro && pro.tipo === 'iphone' && pro.isla.y === 14, '1 · iPhone Pro de zona 62: la isla empieza 14 pt abajo');
ok(REG.aparato({ ancho: 390, alto: 844, arriba: 47 }) === null, '1 · iPhone con muesca (zona 47): sin isla, los 4 siguen en la barra');
ok(REG.aparato({ ancho: 852, alto: 393, arriba: 0 }) === null, '1 · iPhone acostado: sin isla arriba');
ok(REG.aparato({ ancho: 393, alto: 852, arriba: 0 }) === null, '1 · Safari del iPhone (la página no llega debajo de la hora): no');
const padV = REG.aparato({ ancho: 820, alto: 1180, arriba: 24 }), padH = REG.aparato({ ancho: 1180, alto: 820, arriba: 24 }), pad20 = REG.aparato({ ancho: 768, alto: 1024, arriba: 20 });
ok(padV && padV.tipo === 'ipad' && padH && padH.tipo === 'ipad' && pad20 && pad20.tipo === 'ipad', '1 · iPad vertical, horizontal y con botón de inicio (barra de 20): la isla propia de Alma');
ok(REG.aparato({ ancho: 1180, alto: 820, arriba: 0 }) === null && REG.aparato({ ancho: 1440, alto: 900, arriba: 0 }) === null, '1 · Safari del iPad y la computadora: no');

/* 2 · la regla del alto */
const AV = (o) => Object.assign({ rol: 'buscador', tipo: 'termino', etiqueta: 'terminó', texto: 'Lee precios, página 2' }, o || {});
const IMG = { tipo: 'imagen', url: 'https://hub.spacioam.com/alma/img/ejemplo.png', nombre: 'foto.png' }, ARCH = { tipo: 'archivo', nombre: 'precios.pdf', peso: '210 KB' };
const medidas = [{ izq: 40, der: 30 }, { izq: 90, der: 400 }, { izq: 2000, der: 2000 }, {}];
const lineasIpad = [{ linea: 60 }, { linea: 260 }, { linea: 5000 }, {}];
[tel, pro].forEach((ap, k) => {
  const n = k ? 'iPhone Pro' : 'iPhone';
  const fs1 = medidas.map((m) => REG.forma(AV(), ap, m));
  ok(fs1.every((f) => f.h === ap.isla.h && f.y === ap.isla.y), '2 · ' + n + ': un aviso de texto es UNA línea del alto de la isla (' + ap.isla.h + '), por largo que sea');
  ok(fs1.every((f) => f.x >= REG.MARGEN - 0.01 && f.x + f.w <= ap.ancho - REG.MARGEN + 0.01), '2 · ' + n + ': la isla crece hacia los lados sin salirse de la pantalla');
  ok(fs1.every((f) => Math.abs(f.x + f.w / 2 - (ap.isla.x + ap.isla.w / 2)) < 0.01 && f.w >= ap.isla.w), '2 · ' + n + ': crece centrada en la isla de verdad, nunca más chica que ella');
  const fi = REG.forma(AV({ adjunto: IMG }), ap, medidas[0]), fa = REG.forma(AV({ adjunto: ARCH }), ap, medidas[0]);
  ok(fi.h === ap.isla.h + REG.ALTO_ADJUNTO.iphone && fi.adjunto && fi.adjunto.tipo === 'imagen', '2 · ' + n + ': con una imagen, alta (' + fi.h.toFixed(2) + ')');
  ok(fa.h === ap.isla.h + REG.ALTO_ADJUNTO.iphone && fa.adjunto && fa.adjunto.tipo === 'archivo', '2 · ' + n + ': con un archivo, alta');
  const sinIsla = REG.forma(null, ap);
  ok(sinIsla.h === ap.isla.h && sinIsla.w === ap.isla.w && sinIsla.x === ap.isla.x, '2 · ' + n + ': sin aviso, la forma es la isla misma (no se ve)');
});
[padV, padH, pad20].forEach((ap) => {
  const n = 'iPad ' + ap.ancho + ' (barra ' + ap.arriba + ')';
  const fs1 = lineasIpad.map((m) => REG.forma(AV(), ap, m));
  /* Decisión 108 (docs/decisiones/108-el-aviso-del-ipad-debajo-de-la-hora.md): con un aviso, la forma baja debajo de la
     barra de estado, pegada a la isla; así nunca tapa la hora (ni «◀ TestFlight», la fecha o la batería) */
  ok(fs1.every((f) => f.h === ap.isla.h && f.y >= ap.arriba + 1 && f.y <= ap.arriba + REG.IPAD.bajo + 0.01), '2 · ' + n + ': un aviso de texto va debajo de la barra de estado, pegado a la isla (nunca en la franja de la hora)');
  ok(fs1.every((f) => f.x >= REG.IPAD.izq - 0.01 && f.x + f.w <= ap.ancho - REG.IPAD.der + 0.01) && REG.forma(null, ap).y === ap.isla.y, '2 · ' + n + ': crece hacia los lados sin llegar al título ni a los botones de la página; plegada sigue en la franja (Decisión 087, Decisión 108)');
  ok(REG.forma(AV({ adjunto: IMG }), ap, lineasIpad[0]).h === ap.isla.h + REG.ALTO_ADJUNTO.ipad && REG.forma(AV({ adjunto: ARCH }), ap, lineasIpad[0]).h === ap.isla.h + REG.ALTO_ADJUNTO.ipad, '2 · ' + n + ': con imagen o archivo, alta');
});
/* nada más que un adjunto válido hace alto un aviso */
const raros = [null, {}, { tipo: 'imagen' }, { tipo: 'imagen', url: 'http://inseguro.example/x.png' }, { tipo: 'imagen', url: 'javascript:alert(1)' }, { tipo: 'archivo' }, { tipo: 'archivo', nombre: '   ' }, { tipo: 'video', url: 'https://x.example/v.mp4' }, 'imagen'];
let altos = 0;
['pide', 'termino', 'trabado', 'paso'].forEach((tipo) => [tel, padV].forEach((ap) => raros.forEach((adj) => [0, 1].forEach((fijo) => {
  const f = REG.forma({ rol: 'navegador', tipo, etiqueta: 'x', texto: 'y'.repeat(300), fijo: !!fijo, adjunto: adj, imagen: IMG, archivo: ARCH, alto: 99, h: 99 }, ap, { izq: 999, der: 999, linea: 999 });
  if (f.h !== ap.isla.h) altos++;
}))));
ok(altos === 0, '2 · ningún aviso sin imagen o archivo válidos es alto (ni pide, ni terminó, ni texto largo, ni un adjunto roto o inseguro): ' + altos + ' altos');
ok(REG.adjuntoDe({ tipo: 'imagen', url: 'data:image/png;base64,AAAA' }) && !REG.adjuntoDe({ tipo: 'imagen', url: 'data:text/html;base64,AAAA' }), '2 · imágenes: https o data:image; nada de otros esquemas');

/* 3 · la página no pone altos por su cuenta */
const ISLA = fs.readFileSync(path.join(R, 'js/alma-isla.js'), 'utf8');
const asign = [...ISLA.matchAll(/\.style\.height = ([^;]+);/g)].map((m) => m[1]);
ok(asign.length > 0 && asign.every((x) => /\bfo\.h\b|\bI\.h\b|\brc\.d\b|\bfi\.toque\.h\b|\bp\.toque\.h\b|\bli\.toque\.h\b/.test(x)), '3 · js/alma-isla.js: cada alto que pone sale de forma() (fo.h), del alto de la isla (I.h), del diámetro de la roca de Alma (rocaEn, rc.d) o de la zona del toque de la fila (fila().toque, 44 pt o más; Decisión 087) o de la línea del trámite (lineaTramite().toque; Decisión 124): ' + asign.join(' · '));
ok(!/\.i4-f \{[^}]*\bheight:/.test(ISLA) && !/\.i4-f[^{]*\{[^}]*min-height/.test(ISLA), '3 · el CSS no le da alto a la forma (.i4-f): lo pone forma()');
ok([...ISLA.matchAll(/(?<!function )ponerForma\(([^;]+)\);/g)].every((m) => /^(REG\.forma\(|REG\.formaReposo\(|reposoForma\(\)|llenarLinea\()/.test(m[1]) || /^S\.actual \? REG\.forma\([^:]+ : (REG\.formaReposo\(|reposoForma\(\))/.test(m[1])), '3 · ponerForma solo recibe lo que devuelve REG.forma (o la forma de reposo: REG.formaReposo, la isla grande de Los 4 al terminar, Decisión 062, o REG.fila, Decisión 077)');
ok(/function reposoForma\(\) \{ var an = anchaAhora\(\) \|\| lineaAhora\(\); if \(an\) return an\.forma; var f = filaAhora\(\); return f \? f\.forma : REG\.formaReposo\(S\.rep\.estado, S\.ap\); \}/.test(ISLA) && /function anchaAhora\(\) \{ return [^;]*\? REG\.aparatoAncho\(S\.ap, S\.dat, [^;]*\) : null; \}/.test(ISLA) && /function lineaAhora\(\) \{ return [^;]*\? REG\.lineaTramite\(S\.ap, S\.linea\.pasos\) : null; \}/.test(ISLA) && /function filaAhora\(\) \{\s*if \(!S\.fila \|\| !S\.ap\) return null;\s*if \([^\n]*\) return REG\.filaJunto\(S\.ap, S\.fo\);\s*var an = S\.actual \? null : anchaAhora\(\) \|\| lineaAhora\(\);[^\n]*\s*return an \? REG\.filaJunto\(S\.ap, an\.forma\) : REG\.fila\(S\.ap\);\s*\}/.test(ISLA), '3 · la forma de reposo sale de REG.aparatoAncho (la isla con señal y batería, Decisión 157), de REG.lineaTramite (los pasos del trámite, Decisión 124), de REG.fila (Los 4 a la vista, Decisión 077) o de REG.formaReposo: nada más');
ok(/accion: "isla", hora: visible/.test(ISLA) && /hora\(REG\.horaVisible\(\{/.test(ISLA) && /R\.horaVisible = function[\s\S]{0,400}R\.escondeHora\(o\.aviso, ap\)/.test(fs.readFileSync(path.join(R, 'js/alma-isla-reglas.js'), 'utf8')), '3 · en el iPhone la app esconde la hora de iOS mientras la isla crece (Puente «isla»), nunca en el iPad');
ok(/SANav\.rocaMs/.test(ISLA) && /prefers-reduced-motion: reduce/.test(ISLA), '3 · los tiempos pasan por el ritmo de Alma y con «reducir movimiento» no hay transiciones');
ok(!/requestAnimationFrame|setInterval/.test(ISLA), '3 · sin bucles propios: el movimiento es CSS');

/* 4 · los avisos */
const P = (on, est) => ({ ok: true, encendido: on, agentes: ['coordinador', 'buscador', 'navegador', 'revisor'].map((r, i) => Object.assign({ rol: r, estado: 'libre', progreso: 0, paso: '', espera: '' }, est[i] || {})) });
const pideNav = P(true, [{ estado: 'trabajando', paso: 'Reparte' }, {}, { estado: 'durmiendo', espera: 'aprobacion', paso: 'Borrar fotos' }, {}]);
const a1 = REG.avisosDe(null, pideNav);
ok(a1.length === 1 && a1[0].rol === 'navegador' && a1[0].tipo === 'pide' && a1[0].fijo && a1[0].etiqueta === 'espera tu sí', '4 · recién abierta: sale lo que espera a Juan (el Navegador espera tu sí), fijo hasta que contestes');
ok(REG.avisosDe(pideNav, pideNav).length === 0, '4 · lo mismo otra vez: no se repite');
const t2 = P(true, [{ estado: 'trabajando', paso: 'Junta resultados' }, { estado: 'terminado', paso: 'Precios listos' }, { estado: 'trabajando', paso: 'Borra las fotos' }, { estado: 'trabado', paso: 'Sin acceso' }]);
const a2 = REG.avisosDe(pideNav, t2), tipos = a2.map((x) => x.rol + ':' + x.tipo).join(',');
ok(/buscador:termino/.test(tipos) && /revisor:trabado/.test(tipos) && /coordinador:paso/.test(tipos) && /navegador:paso/.test(tipos) && a2[a2.length - 1].tipo === 'paso', '4 · terminó, se trabó y un paso nuevo salen al cambiar; los pasos al final (' + tipos + ')');
ok(REG.avisosDe(null, t2).length === 0, '4 · recién abierta, lo que no espera a Juan no sale de golpe');
ok(REG.avisosDe(pideNav, P(false, [])).length === 0 && REG.avisosDe(null, null).length === 0, '4 · apagados o sin datos: ningún aviso');
const conAdj = REG.avisosDe(P(true, [{}, { estado: 'trabajando', paso: 'a' }]), P(true, [{}, { estado: 'terminado', paso: 'b', adjunto: ARCH }]));
ok(conAdj.length === 1 && conAdj[0].adjunto && conAdj[0].adjunto.tipo === 'archivo', '4 · si el Hub un día manda un archivo o una imagen con el agente, el aviso lo lleva (y solo entonces es alto)');

/* 5 · el inicio */
const INI = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8');
const iReg = INI.indexOf('<script src="../js/alma-isla-reglas.js?v='), iIsla = INI.indexOf('<script src="../js/alma-isla.js?v='), iCol = INI.indexOf('<script src="../js/alma-cuatro-colores.js?v=');
ok(iCol > 0 && iReg > iCol && iIsla > iReg, '5 · el inicio carga los colores, las reglas y después la isla');
ok(/AlmaIsla\.pintar\(v, \{ chispa: chispa, sesiones: abrirSesiones, cargar: cargar \}\)/.test(INI) && /AlmaIsla\.pintar\(null\)/.test(INI), '5 · barraPintar le pasa la píldora (y null sin el principal) a AlmaIsla.pintar');
ok(/if \(enIsla\) h\.classList\.remove\("c4-puntos", "c4-trabaja"\)/.test(INI), '5 · con la isla, la barra de la app deja de pintar los puntitos (los 4 viven arriba)');

/* 6 · la entrada de todos */
const vivo = REG.avisoDe({ quien: 'En\nvivo', texto: '3 escuchan\n\ny algo más', color: 'red;background:url(x)', icono: 'vivo', botones: [{ texto: 'Aceptar', valor: 'si', principal: true }, { texto: 'No' }, { texto: 'Otro' }], adjunto: { tipo: 'imagen', url: 'javascript:alert(1)' } });
ok(vivo && vivo.quien === 'En vivo' && vivo.texto === '3 escuchan y algo más' && !/\n/.test(JSON.stringify(vivo)), '6 · avisoDe: quien y texto en UNA línea (los saltos se juntan)');
ok(vivo.botones.length === 2 && vivo.botones[0].valor === 'si' && vivo.botones[0].principal && vivo.botones[1].valor === 'No', '6 · avisoDe: hasta 2 botones, con su valor (o su texto) y cuál es el principal');
ok(vivo.color === '' && REG.avisoDe({ texto: 'x', color: '#FF453A' }).color === '#FF453A' && vivo.adjunto === null && vivo.icono === 'vivo', '6 · avisoDe: solo colores #rgb o #rrggbb y adjuntos válidos');
ok(REG.avisoDe({}) === null && REG.avisoDe({ quien: '  ', texto: '\n' }) === null && REG.avisoDe('hola') === null, '6 · avisoDe: sin quien ni texto, nada');
ok(REG.avisoDe({ texto: 'y'.repeat(500) }).texto.length === REG.MAX.texto, '6 · avisoDe: el texto se corta a su tope');
let altosOtro = 0;
[tel, pro, padV, padH].forEach((ap) => [{}, { fijo: true }, { botones: [{ texto: 'Aceptar' }, { texto: 'No' }] }, { tarjeta: { titulo: 't', texto: 'z'.repeat(400) } }, { icono: 'vivo', color: '#f00' }].forEach((o) => {
  const a = REG.avisoDe(Object.assign({ quien: 'Recepción', texto: 'quiere unirse · Piano '.repeat(9) }, o));
  if (REG.forma(a, ap, { izq: 999, der: 999, linea: 999 }).h !== ap.isla.h) altosOtro++;
}));
const conImg = REG.avisoDe({ quien: 'Estudio', texto: 'portada', adjunto: IMG });
ok(altosOtro === 0 && REG.forma(conImg, tel, medidas[0]).h === tel.isla.h + REG.ALTO_ADJUNTO.iphone, '6 · la misma regla del alto para todos: botones, fijo, estado o tarjeta larga no lo hacen alto (' + altosOtro + '); con imagen, sí');
ok(/avisar: function \(x\)/.test(ISLA) && /estado: function \(x\)/.test(ISLA) && /quitar: quitar/.test(ISLA) && /var a = REG\.avisoDe\(x\)/.test(ISLA), '6 · js/alma-isla.js expone AlmaIsla.avisar, estado y quitar, y todo aviso de fuera pasa por REG.avisoDe');
ok(/"alma-isla-respuesta"/.test(ISLA) && /a\.responder\(b\.valor\)/.test(ISLA), '6 · la respuesta de un botón va a responder(valor) y al evento «alma-isla-respuesta»');

/* 7 · Alma vive en la isla (Decisión 059) */
const ALMA = (t, o) => REG.avisoDe(Object.assign({ id: 'alma', alma: t, quien: 'Alma', texto: 'Leyendo contigo' }, o || {}));
ok(REG.TAMANOS.join() === 'escucha,acompana,aviso' && REG.tamanoDe({ alma: 'acompaña' }) === 'acompana' && REG.tamanoDe({ alma: 'gigante' }) === '', '7 · tres tamaños con nombre: escucha, acompaña y aviso (nada más)');
ok(REG.avisoDe({ alma: 'escucha' }) && REG.avisoDe({ alma: 'escucha' }).alma === 'escucha', '7 · Alma escuchando no necesita texto');
const textos = [{ der: 0, linea: 0 }, { der: 60, linea: 60 }, { der: 5000, linea: 5000 }, {}];
let altosAlma = 0, fueraAlma = 0;
[tel, pro, padV, padH, pad20].forEach((ap) => ['escucha', 'acompana'].forEach((t) => textos.forEach((m) => [null, IMG, ARCH].forEach((adj) => {
  const f = REG.forma(ALMA(t, { adjunto: adj, texto: 'y'.repeat(300) }), ap, m);
  if (f.h !== ap.isla.h || f.y !== ap.isla.y || f.adjunto) altosAlma++;
  if (ap.tipo === 'iphone' ? (f.x < REG.MARGEN - 0.01 || f.x + f.w > ap.ancho - REG.MARGEN + 0.01) : (f.x < REG.IPAD.izq - 0.01 || f.x + f.w > ap.ancho - REG.IPAD.der + 0.01)) fueraAlma++;
}))));
ok(altosAlma === 0, '7 · Alma en la isla es SIEMPRE de una línea, del alto de la isla: ni texto largo ni una imagen la hacen alta (' + altosAlma + ')');
ok(fueraAlma === 0, '7 · nunca se sale de la pantalla (iPhone) ni de la franja libre (iPad: ni la hora ni la batería) (' + fueraAlma + ')');
[tel, pro].forEach((ap) => {
  const e = REG.forma(ALMA('escucha'), ap, { der: 500 }), a0 = REG.forma(ALMA('acompana'), ap, { der: 0 }), a1 = REG.forma(ALMA('acompana'), ap, { der: 84 }), a2 = REG.forma(ALMA('acompana'), ap, { der: 900 });
  ok(e.w === ap.isla.w + 2 * REG.ALMA.lado.escucha && e.w <= ap.isla.w + 2 * 44 && Math.abs(e.x + e.w / 2 - ap.ancho / 2) < 0.01, '7 · iPhone: escucha es pequeñita, del tamaño de la isla más la roca (' + e.w + ' de ancho), centrada, por largo que sea el texto');
  ok(a0.w === e.w && a1.w > e.w && a2.w === ap.isla.w + 2 * REG.ALMA.lado.acompana && a2.w <= ap.ancho - 2 * REG.MARGEN, '7 · iPhone: acompaña crece poco hacia los lados (hasta ' + a2.w + '), nunca más que su tope');
  const rc = REG.rocaEn(e, ap);
  ok(rc.d === REG.ALMA.roca.iphone && rc.x + rc.d / 2 <= ap.isla.x - REG.PEGADO + 0.01 && rc.x - rc.d / 2 >= e.x && Math.abs(rc.y - (ap.isla.y + ap.isla.h / 2)) < 0.01, '7 · iPhone: la roca va a la izquierda de la isla de la cámara, dentro de la forma, nunca encima de la cámara');
  ok(!REG.escondeHora(ALMA('escucha'), ap) && REG.escondeHora(ALMA('acompana'), ap) && REG.escondeHora(REG.avisoDe({ quien: 'x', texto: 'y' }), ap), '7 · iPhone: con Alma escuchando la hora de iOS se queda; acompañando o con un aviso, se esconde');
});
[padV, padH].forEach((ap) => {
  const e = REG.forma(ALMA('escucha'), ap, {}), a2 = REG.forma(ALMA('acompana'), ap, { linea: 900 }), rc = REG.rocaEn(e, ap);
  ok(e.w === ap.isla.w && a2.w > e.w && a2.w <= REG.ALMA.ipad.acompana, '7 · iPad: escucha es la isla misma (' + e.w + '); acompaña crece poco (hasta ' + a2.w + ')');
  ok(rc.d === REG.ALMA.roca.ipad && rc.d <= ap.isla.h && rc.x - rc.d / 2 >= e.x && !REG.escondeHora(ALMA('acompana'), ap), '7 · iPad: la roca cabe dentro de su isla y la hora nunca se esconde');
});
ok(/function llenarAlma\(a\)/.test(ISLA) && /REG\.rocaEn\(fo, ap\)/.test(ISLA) && /SANav\.roca\(ro\.firstChild/.test(ISLA) && /typeof S\.actual\.tocar === "function"/.test(ISLA) && /lugarAlma: function/.test(ISLA), '7 · js/alma-isla.js pinta a Alma con su forma, pone su roca donde dice rocaEn (la de SANav.roca: una sola roca) y tocarla llama a tocar()');
const NAV = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8');
ok(/function islaAlma\(\)/.test(NAV) && /alma: "escucha"/.test(NAV) && /var il = islaLugar\(\); AL\.aIsla = !!il;/.test(NAV) && /deIsla = AL\.enIsla \? islaLugar\(\) : null/.test(NAV) && /stoneDrag \|\| AL\.aIsla \?/.test(NAV), '7 · sa-nav: minimizada viaja a la isla y se queda escuchando; tocarla la saca de ahí (almaOpen); al viajar no la encaja el área segura');
ok(/if \(il && RM\)/.test(NAV) && /"alma-isla-lleno"/.test(NAV) && /enIsla: function \(on\)/.test(NAV), '7 · sa-nav: con «reducir movimiento» sin viaje; la roca que viajó se esconde cuando la de la isla ya se ve; SANav.enIsla para la isla de la app');
const SW = path.join(R, '..', 'alma-app', 'Alma', 'AlmaEnIslaReglas.swift');
if (fs.existsSync(SW)) {
  const sw = fs.readFileSync(SW, 'utf8');
  ok(/escucha: CGFloat = 40/.test(sw) && /acompana: CGFloat = 108/.test(sw) && /ipadAcompana: CGFloat = 240/.test(sw), '7 · alma-app usa los mismos tamaños (AlmaEnIslaReglas.swift)');
}

/* 8 · La isla de una página sin isla de verdad (Decisión 060, docs/decisiones/060-sala-enlace-reunion-isla.md; Juan,
   15-dic-2026: «dijimos que iba en el Island Bar hasta arriba; también debería aparecer así en el iPad»): la Sala de Alma
   en Safari pinta su isla arriba al centro con forma(); una línea, chica escuchando y un poco más ancha con la nota.
   Decisión 060 (docs/decisiones/060-sala-enlace-reunion-isla.md) */
const vTel = REG.virtual({ ancho: 390, arriba: 0 }), vPad = REG.virtual({ ancho: 820, arriba: 24 });
ok(vTel && vTel.virtual && vTel.tipo === 'iphone' && vTel.isla.h === REG.ISLA.h && vTel.isla.y === REG.VIRTUAL.y && vPad && vPad.tipo === 'ipad' && vPad.isla.y === 24 + REG.VIRTUAL.y, '8 · isla virtual: iPhone con el alto de la isla de verdad, iPad con la suya, debajo de la barra de estado');
ok(REG.virtual({ ancho: 0 }) === null, '8 · sin ancho, sin isla virtual');
[vTel, vPad].forEach((ap) => {
  const n = ap.tipo === 'iphone' ? 'iPhone' : 'iPad';
  const e = REG.forma(ALMA('escucha'), ap, { linea: 900 }), a0 = REG.forma(ALMA('acompana'), ap, { linea: 10 }), a2 = REG.forma(ALMA('acompana'), ap, { linea: 5000 }), rc = REG.rocaEn(a2, ap);
  ok([e, a0, a2].every((f) => f.h === ap.isla.h && f.y === ap.isla.y && Math.abs(f.x + f.w / 2 - ap.ancho / 2) < 0.01), '8 · ' + n + ' virtual: siempre una línea, arriba al centro');
  ok(e.w === ap.isla.w && a2.w > e.w && a2.w <= ap.ancho - 2 * REG.MARGEN && a2.w <= (ap.tipo === 'iphone' ? ap.isla.w + 2 * REG.ALMA.lado.acompana : REG.ALMA.ipad.acompana), '8 · ' + n + ' virtual: escucha del tamaño de la isla (' + e.w + '); con la nota crece poco (hasta ' + a2.w.toFixed(0) + ')');
  ok(rc.x - rc.d / 2 >= a2.x && rc.x + rc.d / 2 <= a2.x + a2.w && rc.d <= ap.isla.h && !REG.escondeHora(ALMA('acompana'), ap), '8 · ' + n + ' virtual: la roca va adentro, a la izquierda; la hora no se esconde');
});
const SALA = fs.readFileSync(path.join(R, 'sala/index.html'), 'utf8');
ok(/REG\.virtual\(/.test(SALA) && /REG\.forma\(/.test(SALA) && /REG\.rocaEn\(/.test(SALA) && /AlmaIsla\.estado\(/.test(SALA) && !/id="tira"/.test(SALA), '8 · la Sala de Alma usa la isla (la de la app si vive ahí; si no, la virtual con forma) y ya no la franja de arriba');

/* 9 · Nunca dos islas (Decisión 061, docs/decisiones/061-nunca-dos-islas.md; Juan, 15-dic-2026: en el iPhone la isla
   virtual de la Sala quedaba justo debajo de la Dynamic Island, «no se ve bien»): en el iPhone en el navegador no hay
   píldora (la nota va en la fila de «En vivo»); desde inicio con isla, la forma va encima de la de verdad y solo crece con
   una nota; iPad y computadora, la virtual. Y la Sala se ve completa: metas de inicio, manifiesto sin start_url, primer
   toque y botón donde se puede, aviso en el iPhone.
   Decisión 061 (docs/decisiones/061-nunca-dos-islas.md) */
const D = (o) => REG.dondeVaLaIsla(o);
ok(D({ esIphone: true, standalone: false, tieneIsla: true }) === 'fila-superior' && D({ esIphone: true, standalone: false, tieneIsla: false }) === 'fila-superior', '9 · iPhone en una pestaña del navegador (con o sin isla): fila superior, sin píldora');
ok(D({ esIphone: true, standalone: true, tieneIsla: true }) === 'sobre-la-real' && D({ esIphone: true, standalone: true, tieneIsla: true, acostado: true }) === 'fila-superior', '9 · iPhone con isla desde inicio: sobre la de verdad; acostado, fila superior');
ok(D({ esIphone: true, standalone: true, tieneIsla: false }) === 'fila-superior', '9 · iPhone con muesca o sin isla desde inicio: fila superior');
ok(D({ esIphone: false, standalone: false }) === 'virtual' && D({ esIphone: false, standalone: true, tieneIsla: true }) === 'virtual' && D() === 'virtual', '9 · iPad y computadora: la virtual, como siempre');
ok([[393, 852], [852, 393], [430, 932], [402, 874], [440, 956]].every((p) => REG.tieneIslaReal({ ancho: p[0], alto: p[1] })) && ![[390, 844], [375, 812], [414, 896], [375, 667], [1024, 1366], [0, 0]].some((p) => REG.tieneIslaReal({ ancho: p[0], alto: p[1] })), '9 · tieneIslaReal: las pantallas con Dynamic Island sí (de pie o acostadas); las de muesca, botón de inicio, iPad, no');
const real = REG.aparato({ ancho: 393, alto: 852, arriba: 59 }), quieta = REG.forma(null, real), crece = REG.forma({ alma: 'acompana' }, real, { der: 300 });
ok(quieta.x === real.isla.x && quieta.y === 11 && quieta.w === 126 && quieta.h === REG.ISLA.h, '9 · sobre la real, escuchando: la forma ES la isla de verdad (x ' + quieta.x + ', y 11, 126 × ' + REG.ISLA.h + ')');
ok(crece.h === real.isla.h && crece.y === real.isla.y && crece.w > quieta.w && Math.abs(crece.x + crece.w / 2 - (real.isla.x + real.isla.w / 2)) < 0.01, '9 · sobre la real, con una nota: crece solo hacia los lados, centrada en la de verdad');
const conHora = REG.sobreLaReal('acompana', real, { der: 300 }, true), sinHora = REG.sobreLaReal('acompana', real, { der: 300 }, false), oye = REG.sobreLaReal('escucha', real, { der: 300 }, true);
ok(oye.w === real.isla.w && oye.x === real.isla.x, '9 · sobreLaReal escuchando: la isla misma, con o sin hora');
ok(conHora.x === real.isla.x - REG.ALMA.lado.escucha && conHora.x >= 90 && conHora.x + conHora.w <= 288 && conHora.h === real.isla.h && conHora.y === real.isla.y, '9 · sobreLaReal desde inicio (la hora de iOS arriba): crece la roca a la izquierda y el punto a la derecha (de ' + conHora.x + ' a ' + (conHora.x + conHora.w) + '), sin llegar a la hora (≈ 85) ni a la señal (≈ 288); la nota va en la fila');
const rcH = REG.rocaEn(conHora, real);
ok(rcH.x - rcH.d / 2 >= conHora.x && rcH.x + rcH.d / 2 <= real.isla.x, '9 · sobreLaReal desde inicio: la roca cabe a la izquierda de la isla, nunca encima de la cámara');
ok(sinHora.w > conHora.w && sinHora.h === real.isla.h && REG.sobreLaReal('acompana', REG.virtual({ ancho: 393 }), {}, false) === null, '9 · sobreLaReal en la app (sin hora): crece con la nota adentro (' + sinHora.w + '); nunca con una isla virtual');
const S9 = SALA;
ok(/REG\.dondeVaLaIsla\(/.test(S9) && /REG\.tieneIslaReal\(/.test(S9) && /REG\.sobreLaReal\(ISL\.modo, ap/.test(S9) && /donde === 'sobre-la-real'[^\n]*REG\.aparato\(/.test(S9) && /donde === 'fila-superior' \|\| !ap\) \{ e\.classList\.add\('oculto'\)/.test(S9), '9 · la Sala decide con dondeVaLaIsla: sobre la real usa aparato(); en la fila superior esconde la píldora');
ok(/id="notaFila"/.test(S9) && /function filaNota\(\)/.test(S9) && /messageHandlers\.alma && window\.AlmaIsla/.test(S9), '9 · la nota de la fila de «En vivo» existe, y la isla de la app solo con su puente (messageHandlers.alma)');
ok(/name="apple-mobile-web-app-capable" content="yes"/.test(S9) && /name="apple-mobile-web-app-status-bar-style" content="black-translucent"/.test(S9) && /rel="manifest" href="manifest\.json"/.test(S9), '9 · metas de inicio (standalone, barra black-translucent) y el manifiesto de la Sala');
const MAN = JSON.parse(fs.readFileSync(path.join(R, 'sala/manifest.json'), 'utf8'));
ok(MAN.display === 'standalone' && !('start_url' in MAN) && !('scope' in MAN) && !('id' in MAN), '9 · sala/manifest.json: standalone y sin start_url (desde inicio guarda la dirección con su ?s=)');
ok(/requestFullscreen\(\{ navigationUI: 'hide' \}\)/.test(S9) && /webkitRequestFullscreen/.test(S9) && /closest\('input, textarea, select, \[contenteditable\]'\)/.test(S9) && /saliendo = true; mi\.fase = 'fuera'; pantallaCompleta\(false\)/.test(S9), '9 · pantalla completa al primer toque (no en un campo de texto), con webkit, y se sale al salir de la llamada');
ok(/if \(!IPHONE \|\| independiente\(\) \|\| FS\.puede\(\) \|\| !sala\) return;/.test(S9) && /'sala-completa-' \+ sala/.test(S9), '9 · el aviso «Agregar a inicio» solo en el iPhone en el navegador, una vez por enlace');
ok(!/yo=escenario|q\.get\('yo'\)/.test(S9) && /enlace\('&llave=' \+ k\)/.test(S9), '9 · desde inicio el escenario se reconoce por su llave en su propia dirección (nada de yo=escenario; la llave la cuida .github/sala-llave.js)');

/* 10 · La Isla simulada (Decisión 069, docs/decisiones/069-isla-simulada.md; Juan, 16-dic-2026: «en mi iPad ya no viene el
   Island Bar… vamos a hacer un Island Bar simulado para las pantallas que no lo tienen… siempre arriba en el centro…
   súper elástico… siempre regresa a su estado original, que es la barrita»). UNA regla (isla) dice «verdad» o «simulada»;
   la simulada sale arriba al centro en el iPad, el iPhone con muesca y acostado (en la app o desde inicio, en el inicio),
   nunca junto a una Dynamic Island de pie ni en una pestaña del navegador; el morph elástico sale de UNA función
   (elastica) con el resorte y la gelatina de la roca, termina EXACTO en la barrita, se pasa con tope y, con reducir
   movimiento, va directo; la guardia la devuelve a la barrita si algo se corta.
   Decisión 069 (docs/decisiones/069-isla-simulada.md) */
const ROCA = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8'));
const I = (o) => REG.isla(Object.assign({ app: true, casa: true }, o));
const iPad = I({ ancho: 820, alto: 1180, arriba: 24 }), iMue = I({ ancho: 390, alto: 844, arriba: 47, pantalla: { ancho: 390, alto: 844 } }), iAco = I({ ancho: 844, alto: 390, arriba: 0, pantalla: { ancho: 390, alto: 844 } });
const iAcoIsla = I({ ancho: 852, alto: 393, arriba: 0, pantalla: { ancho: 393, alto: 852 } }), iVent = I({ ancho: 1180, alto: 820, arriba: 0 }), iSE = I({ ancho: 375, alto: 667, arriba: 20, pantalla: { ancho: 375, alto: 667 } });
ok(REG.ES.join() === 'verdad,simulada' && I({ ancho: 393, alto: 852, arriba: 59 }).es === 'verdad', '10 · isla(): el iPhone con Dynamic Island de pie tiene la isla de verdad');
ok(iPad && iPad.es === 'simulada' && !iPad.libre && iPad.tipo === 'ipad' && iPad.isla.w === REG.IPAD.base, '10 · iPad con barra de estado: la simulada, en la franja (la misma isla propia de siempre)');
ok([iMue, iAco, iAcoIsla, iVent, iSE].every((a) => a && a.es === 'simulada' && a.libre && Math.abs(a.isla.x + a.isla.w / 2 - a.ancho / 2) < 0.01), '10 · iPhone con muesca, acostado (con o sin Dynamic Island), iPad en ventana y un iPhone con botón: la simulada libre, arriba al centro');
/* la isla plegada vive en la barra de estado y mide su alto (Juan, 17-dic-2026: «el island bar tiene que ser de la misma
   altura que… la batería, el Wi-Fi, la hora»). Decisión 087 (docs/decisiones/087-los-4-del-tamano-de-los-semaforos.md) */
ok(iMue.muesca && [iMue, iSE, iAco, iVent, iPad].every((a) => a.isla.y === 0 && a.isla.h === (a.arriba >= 18 ? a.arriba : REG.BARRA_ESTADO)), '10 · plegada, la isla vive en la barra de estado y mide su alto exacto (sin barra, el de Apple: BARRA_ESTADO); con muesca sale de ella (una sola forma negra). Decisión 087');
ok(I({ ancho: 393, alto: 793, arriba: 0, pantalla: { ancho: 393, alto: 852 } }) === null && I({ ancho: 1180, alto: 820, arriba: 0, app: false }) === null && I({ ancho: 390, alto: 844, arriba: 47, casa: false, pantalla: { ancho: 390, alto: 844 } }) === null, '10 · nunca dos islas (Dynamic Island de pie), nunca en una pestaña del navegador, solo en la casa (el inicio)');
ok(REG.escondeHora(REG.avisoDe({ quien: 'x', texto: 'y' }), iMue) && !REG.escondeHora(REG.avisoDe({ alma: 'escucha' }), iMue) && !REG.escondeHora(REG.avisoDe({ quien: 'x', texto: 'y' }), iAco) && !REG.escondeHora(REG.avisoDe({ quien: 'x', texto: 'y' }), iPad), '10 · colgada de la muesca, un aviso esconde la hora de iOS (llega a ella); acostado y en el iPad, nunca');
ok(REG.banda(iMue) === 0 && REG.banda(iSE) === 0 && REG.banda(iAco) === REG.VIRTUAL.y + iAco.isla.h && REG.banda(iPad) === 0, '10 · la banda: dentro de la barra de estado la isla no empuja nada; sin barra de estado, su alto y su aire (Decisión 087)');
[iPad, iMue, iAco].forEach((ap) => {
  const b = REG.forma(null, ap), a = REG.forma({ quien: 'Cocina', texto: 'El pan está listo' }, ap, { linea: 160, izq: 60, der: 80 }), n = ap.tipo + (ap.libre ? ' libre' : '');
  ok(b.w === ap.isla.w && b.h === ap.isla.h && a.h === ap.isla.h && a.w > b.w && a.x >= 0 && a.x + a.w <= ap.ancho, '10 · ' + n + ': sin aviso, la barrita; con aviso crece hacia los lados, de una línea (forma)');
  const ida = REG.elastica(b, a), vuelta = REG.elastica(a, b), suave = REG.elastica(b, a, { suave: true });
  const ult = (m) => m.cuadros[m.cuadros.length - 1], igual = (c, f) => Math.abs(c.x - f.x) < 1e-9 && Math.abs(c.w - f.w) < 1e-9 && Math.abs(c.h - f.h) < 1e-9 && Math.abs(c.y - f.y) < 1e-9;
  ok(igual(ult(ida), a) && igual(ult(vuelta), b) && igual(ult(suave), a), '10 · ' + n + ': el morph termina EXACTO en su forma: nunca se queda deformada, siempre vuelve a la barrita');
  const maxW = Math.max(...ida.cuadros.map((c) => c.w)), minW = Math.min(...vuelta.cuadros.map((c) => c.w)), pasaAlto = Math.max(...ida.cuadros.map((c) => Math.abs(c.h - a.h)));
  ok(maxW > a.w + 4 && maxW <= a.w + REG.ELASTICA.pasa + REG.ELASTICA.vibra + 0.01 && minW < b.w - 4, '10 · ' + n + ': súper elástica: al crecer se pasa (hasta ' + (maxW - a.w).toFixed(1) + ' px, con tope) y al volver se encoge de más (' + (b.w - minW).toFixed(1) + ' px) antes de la barrita');
  ok(pasaAlto > 0.5 && ida.cuadros.every((c) => c.h > 0 && c.w >= c.h && c.r <= c.h / 2 + 1e-9 && c.y >= Math.min(b.y, a.y) - 1e-9 && c.y <= Math.max(b.y, a.y) + 1e-9), '10 · ' + n + ': gelatina (lo que se estira a lo ancho lo pierde a lo alto), siempre píldora y entre la barrita y su aviso (en el iPad el aviso baja debajo de la hora, Decisión 108)');
  ok(suave.cuadros.every((c, i, L) => i === 0 || c.w >= L[i - 1].w - 1e-9) && Math.max(...suave.cuadros.map((c) => c.w)) <= a.w + 1e-9 && suave.ms === REG.ELASTICA.suave_ms, '10 · ' + n + ': con reducir movimiento, directo y suave: nunca se pasa ni tiembla');
});
const E = REG.ELASTICA, G = ROCA.gelatina;
ok(E.amort === G.bamboleo_amortiguacion && E.aplasta === G.aplasta && E.amort < G.amortiguacion, '10 · la elasticidad es la de la roca, al máximo: amortiguación del bamboleo de roca.json (' + E.amort + ' < ' + G.amortiguacion + ') y su aplastón (' + E.aplasta + ')');
const brillo = REG.brilloAviso();
ok(E.brillo.ms >= 334 && E.brillo.fuerza <= 0.6 && brillo.cuadros[0].fuerza === 0 && Math.abs(brillo.cuadros[brillo.cuadros.length - 1].fuerza) < 1e-9 && REG.brilloAviso({ suave: true }) === null, '10 · el pulso de luz de cada aviso: una vez, suave (≥ 1/3 s, fuerza ≤ 0,6: nunca un destello); con reducir movimiento, sin pulso');
ok(REG.resorte(1, E.amort, 20) === 1 && REG.resorte(0.5) === REG.resorte(0.5, REG.LOS4.resorte_z, REG.LOS4.resorte_w), '10 · el resorte es el mismo del vuelo Weebo (ampliado con su amortiguación y su frecuencia), y llega justo a 1');
ok(/REG\.isla\(\{/.test(ISLA) && /function morph\(f, de, a\)/.test(ISLA) && /REG\.elastica\(de, a, \{ suave: quieto\(\) \}\)/.test(ISLA) && /function vuelve\(\)/.test(ISLA) && /function guardia\(t\)/.test(ISLA), '10 · js/alma-isla.js: mide con REG.isla, mueve la forma con REG.elastica (reducir movimiento: suave) y tiene la guardia que la devuelve');
ok(/golpe: que/.test(ISLA) && /REG\.brilloAviso\(/.test(ISLA) && /vuelve: function/.test(ISLA) && /cual: function/.test(ISLA), '10 · cada aviso: el pulso de luz y el golpe háptico de la app; AlmaIsla.cual y AlmaIsla.vuelve');
ok(/<html lang="es" data-isla-casa>/.test(INI) && /html\.isla-libre \{ --arr-top: calc\(max\(14px, calc\(env\(safe-area-inset-top\) \+ 6px\)\) \+ var\(--isla-banda, 0px\)\); \}/.test(INI), '10 · el inicio es la casa de la isla (data-isla-casa) y su barra de arriba baja lo que ocupa la simulada libre');
if (fs.existsSync(SW)) {
  const sw = fs.readFileSync(SW, 'utf8'), num = (re) => { const m = sw.match(re); return m ? Number(m[1]) : NaN; };
  ok(num(/static let ms: Double = ([\d.]+)/) === E.ms && num(/static let hz: Double = ([\d.]+)/) === E.hz && num(/static let amort: Double = ([\d.]+)/) === E.amort && num(/static let muesca: CGFloat = ([\d.]+)/) === REG.VIRTUAL.muesca, '10 · alma-app usa los mismos números de la Isla simulada (AlmaEnIslaReglas.Elastica y Simulada)');
}

/* 11 · o Los 4 o el texto, nunca los dos (Decisión 142) */
{
  const combos = [];
  [false, true].forEach((linea) => [false, true].forEach((escucha) => [false, true].forEach((tapada) => combos.push([linea, escucha, tapada, REG.queSeVe({ linea, escucha, tapada })]))));
  ok(combos.every(([l, e, t, v]) => REG.VE.indexOf(v) >= 0 && (t ? v === 'nada' : l && !e ? v === 'texto' : v === 'los4')), '11 · queSeVe da UNA cosa: con el texto de un aviso el texto, sin aviso o con Alma escuchando (roca y pulso, sin texto) Los 4, tapada por una pantalla de la app nada (Decisión 142)');
  // Decisión 231 (docs/decisiones/231-la-fecha-y-los-4-en-la-barra.md)
  ok(REG.queSeVe({ barra: true }) === 'barra' && REG.queSeVe({ barra: true, linea: true }) === 'texto' && REG.queSeVe({ barra: true, tapada: true }) === 'nada' && /\.isla4\[data-ve=\\"barra\\"\] \.i4-u[^{]*\{ opacity: 0 !important/.test(ISLA) && /barra: !!S\.ap && REG\.barraDeIos\(S\.ap\) && S\.casa && enBarra\(\)/.test(ISLA),
    '11 · en el iPhone de pie, con el saludo o un aviso en la barra de arriba Los 4 ceden su lugar («barra»): nunca encima de ese texto (Decisión 231)');
  const av = REG.avisoDe({ quien: 'Cocina', texto: 'El pan está listo' }), oye = REG.avisoDe({ alma: 'escucha' });
  const HV = (o) => REG.horaVisible(Object.assign({ ap: tel }, o));
  ok(HV({ fila: true }) && HV({}) && HV({ fila: true, aparato: true }) && !HV({ grande: true }) && !HV({ aviso: av, linea: true }) && !HV({ aviso: av, linea: true, fila: true }) && HV({ aviso: oye, linea: true }) && HV({ aviso: oye, linea: true, fila: true }) && HV({ aviso: av, linea: false, fila: true }) && HV({ grande: true, tapada: true }),
    '11 · la hora del iPhone en una cuenta: solo la esconden la línea de un aviso que llega a ella y la isla grande; la fila de Los 4 va debajo de la isla y no la toca (Decisión 211); con Alma escuchando o entrando un aviso, se ve; tapada, se ve');
  ok([iPad, iAco].every((ap) => REG.horaVisible({ ap, fila: true, aviso: av, linea: true })) && REG.horaVisible({ ap: null, fila: true }), '11 · en el iPad, acostado o sin isla, la hora nunca se esconde');
  const css = ISLA.slice(ISLA.indexOf('var CSS = ['), ISLA.indexOf('].join("\\n")'));
  ok(/\.isla4\[data-ve=\\"texto\\"\] \.i4-u, \.isla4\[data-ve=\\"nada\\"\] \.i4-u \{ opacity: 0 !important; transition-delay: 0s;/.test(css) && /\.isla4:not\(\[data-ve=\\"texto\\"\]\) \.i4-ln:not\(\.oye\), \.isla4:not\(\[data-ve=\\"texto\\"\]\) \.i4-adj \{ opacity: 0;/.test(css) && /"i4-ln alma" \+ \(oye \? " oye" : ""\)/.test(ISLA),
    '11 · el CSS de la isla esconde a Los 4 al instante con «texto» y el texto con todo lo demás (el pulso de Alma escuchando no es texto)');
  const sets = (ISLA.match(/setAttribute\("data-ve"/g) || []).length;
  ok(sets === 1 && /function verQue\(\)/.test(ISLA) && /REG\.queSeVe\(\{ linea: !!S\.actual && !S\.mira, escucha:/.test(ISLA), '11 · data-ve se pone en UN solo lugar (verQue, con REG.queSeVe)');
  const llamadas = ISLA.match(/[^.\w]hora\(/g) || [];
  ok(llamadas.length === 3 && /function hora\(visible\)/.test(ISLA) && /function horaPoner\(forzar\) \{[\s\S]{0,200}hora\(REG\.horaVisible\(\{/.test(ISLA) && /function horaSoltar\(\) \{ hora\(true\); \}/.test(ISLA),
    '11 · hora( solo vive en horaPoner (REG.horaVisible) y horaSoltar (al irse de la página o sin isla)');
  ok(/horaPoner\(true\); vuelve\(\); \}\);/.test(ISLA) && /"pagehide", function \(\) \{ S\.tapada = false; verQue\(\); horaSoltar\(\); \}/.test(ISLA) && /"pageshow", function \(ev\) \{ if \(ev && ev\.persisted\) \{ nativa\(\{ accion: "isla", tapada: "\?" \}\);/.test(ISLA) && /"alma:estacionado", function \(\) \{ AlmaIsla\.tapada\(true\); \}/.test(ISLA) && /"alma:volver-inicio", function \(\) \{ AlmaIsla\.tapada\(false\); horaPoner\(true\); \}/.test(ISLA),
    '11 · al volver a la página (pageshow, visible o alma:volver-inicio) la hora se manda otra vez; al irse, destapada y a la vista (verQue; del caché vuelve a preguntar); estacionada (alma:estacionado), tapada');
  ok(/function siguiente\(\) \{\s*if \(S\.actual \|\| S\.abierta \|\| !S\.ap \|\| S\.tapada\) return;/.test(ISLA) && /tapada: function[\s\S]{0,300}if \(!t\) \{ vuelve\(\); despues\(siguiente,/.test(ISLA),
    '11 · un aviso que llega con la isla tapada espera en la cola y sale al destaparse');
  ok(/nativa\(\{ accion: "isla", tapada: "\?" \}\)/.test(ISLA), '11 · al cargar, la página le pregunta a la app si está tapada (la app vuelve a decir el valor actual)');
  {
    const fo = REG.forma(oye, tel, {}), fj = REG.filaJunto(tel, fo), f0 = REG.fila(tel);
    ok(fo.x + fo.w > tel.isla.x + tel.isla.w && f0.debajo && fj.puntos.every((q, i) => q.x === f0.puntos[i].x && q.y === f0.puntos[i].y && q.y - fj.cara / 2 > fo.y + fo.h) && fj.forma.w === f0.forma.w && /REG\.filaJunto\(S\.ap, S\.fo\)/.test(ISLA),
      '11 · en el iPhone, con Alma escuchando Los 4 siguen a la vista debajo de la isla, sin moverse (nunca encima de la roca ni del pulso; filaJunto, Decisión 211)');
    const sim = Object.assign({}, padV), fs2 = REG.fila(sim), ancha = { x: sim.isla.x - 20, y: sim.isla.y, w: sim.isla.w + 60, h: sim.isla.h }, fj2 = REG.filaJunto(sim, ancha);
    ok(fs2 && !fs2.debajo && fj2.puntos.every((q) => q.x - fj2.cara / 2 >= ancha.x + ancha.w - 0.01) && fj2.forma.w === fs2.forma.w && REG.filaJunto(sim, REG.forma(null, sim)).puntos[0].x === fs2.puntos[0].x,
      '11 · en el iPad, junto a una forma más ancha Los 4 se corren a su derecha (filaJunto)');
  }
  ok(/var mudos = S\.el\.getAttribute\("data-ve"\) !== "los4";/.test(ISLA) && /volar\(u, i, p, dentro \? 0\.3 : 1, mudos \? 0 :[^;]*, mudos\);/.test(ISLA), '11 · sin verse (texto o tapada), Los 4 no vuelan: van directo');
}

/* 12 · Los 4 primero (Decisión 198): la palabra corta, el número que no se pierde y el avance sin texto */
{
  const MIN = 60000, T = 1e12, P = (id, mas) => Object.assign({ id, quien: 'Q', texto: 'algo ' + id, fijo: true }, mas);
  let r = REG.llega([], P('a'), 0, T); ok(r.entra && r.lista.length === 1, '12 · lo primero que pide algo entra');
  r = REG.llega(r.lista, P('b'), T, T + MIN); ok(!r.entra && r.lista.length === 2, '12 · otro al minuto no entra: suma al número (no se pierde)');
  r = REG.llega(r.lista, P('u', { urgente: true }), T, T + MIN); ok(r.entra && r.lista[0].id === 'u', '12 · lo urgente entra siempre y va primero');
  r = REG.llega(r.lista, P('u', { urgente: true }), T, T + 99 * MIN); ok(!r.entra && r.lista.length === 3, '12 · el mismo aviso no vuelve a entrar ni suma dos veces');
  r = REG.llega(r.lista, P('c', { texto: 'ALGO b ' }), T, T + 99 * MIN); ok(!r.entra && r.lista.length === 3, '12 · el mismo texto con otro id cuenta una vez');
  ok(REG.llega(r.lista, P('d'), T, T + 11 * MIN).entra && !REG.llega([], P('e', { callado: true }), 0, T).entra, '12 · a los 10 minutos entra otro; el callado solo suma');
  ok(REG.numero([]) === '' && REG.numero([{}, { cuantos: 4 }]) === '5' && REG.numero([{ cuantos: 30 }]) === '9+', '12 · el número suma lo de cada uno (9+ de tope)');
  ok(REG.palabra({ espera: 'pago' }) === 'Decide' && REG.palabra({ espera: 'persona' }) === 'Te toca' && REG.palabra({}) === 'Para ti' && REG.palabra({ corto: 'Resumen' }) === 'Resumen', '12 · la palabra dice qué toca hacer');
  ok(REG.seQueda({ alma: 'escucha' }) && REG.seQueda({ sigue: true }) && !REG.seQueda({ fijo: true }) && !REG.seQueda(REG.avisoDe({ quien: 'x', fijo: true })), '12 · solo Alma y lo que está en vivo se quedan en la isla');
  /* la palabra no llega a la hora (termina ~100 pt a la izquierda) ni sale de la pantalla; con muesca empieza después de ella */
  const mue = REG.isla({ ancho: 390, alto: 844, arriba: 47, app: true, casa: true, pantalla: { ancho: 390, alto: 844 } }), PAL = 55;
  [[393, 852, 59], [402, 874, 62], [430, 932, 59], [440, 956, 62]].forEach(([w, h, a]) => {
    const ap = REG.aparato({ ancho: w, alto: h, arriba: a }), f = REG.forma({ corta: true }, ap, { linea: PAL }), n = REG.numeroEn(ap, REG.fila(ap));
    ok(f.x >= 104 && f.x + f.w <= w - REG.MARGEN + 0.01 && f.h === ap.isla.h && f.tx >= ap.isla.x + ap.isla.w && f.tx + PAL + 1 <= f.x + f.w, '12 · iPhone ' + w + ': la palabra cabe entera, sin llegar a la hora ni ponerse debajo de la cámara');
    ok(n.x - n.d / 2 > REG.fila(ap).puntos[3].x + 6 && n.x + n.d / 2 <= w - 4 && n.y === REG.fila(ap).puntos[3].y && n.toque.x >= REG.fila(ap).puntos[3].x && n.toque.x <= n.x - n.d / 2 && n.toque.w >= 44 && n.toque.x + n.toque.w <= w - 110, '12 · iPhone ' + w + ': el número va después de Los 4, en su línea (debajo de la isla, Decisión 211), sin encimarse; su toque lo cubre entero y mide 44 pt sin pisar el botón de Notas (a 110 pt de la orilla; antes lo tapaba, Decisión 231)');
  });
  const fm = REG.forma({ corta: true }, mue, { linea: PAL }); ok(mue.muesca && fm.x === mue.isla.x && fm.tx >= 390 / 2 + REG.CORTA.muesca && fm.x + fm.w <= 382.01, '12 · con muesca, la palabra sale después de la muesca');
  [padV, padH].forEach((ap) => { const f = REG.forma({ corta: true }, ap, { linea: 80 }); ok(f.y === ap.isla.y && f.x > REG.IPAD.izq && f.x + f.w < ap.ancho - REG.IPAD.der, '12 · iPad ' + ap.ancho + ': la palabra vive en la franja, lejos de la hora y de la batería'); });
  ok(!REG.cabe(tel, { linea: 10 }) && !REG.cabe(mue, { linea: 10 }) && REG.cabe(padV, { linea: 200 }) && !REG.cabe(padV, { linea: 900 }), '12 · un texto largo solo sale entero donde cabe sin tapar la hora ni la señal');
  ok(REG.conAvance('libre', 'mueve') === 'trabajando' && REG.conAvance('trabado', 'mueve') === 'trabado' && REG.conAvance('libre', 'atorado') === 'trabado' && REG.conAvance('libre') === 'libre', '12 · el avance se ve en Los 4');
  ok(/if \(!REG\.seQueda\(a\) && !S\.abierta\) despues\(function \(\) \{ recoger\(a\); \}/.test(ISLA) && /if \(x\.avance\) \{/.test(ISLA) && /filter\(function \(a\) \{ return a\.fijo; \}\)/.test(ISLA) && !/S\.cola\.length = \d/.test(ISLA), '12 · js/alma-isla.js recoge todo lo que no se queda, el avance no escribe y la fila no bota avisos');
}

/* 13 · los botones de la tarjeta que baja miden al menos 44 pt (lo que pide Apple para un dedo), se hunden al tocarlos y,
   con reducir movimiento, sin transición (ronda del Equipo Isla, 24-dic-2026) */
{
  const bt = ISLA.match(/\.isla4 \.i4-tar \.bts button \{[^}]*\}/);
  const alto = bt && bt[0].match(/min-height: (\d+)px/);
  ok(alto && +alto[1] >= 44, '13 · los botones de la tarjeta miden al menos 44 px de alto (hoy: ' + (alto ? alto[1] : '?') + ')');
  ok(/\.isla4 \.i4-tar \.bts button:active:not\(:disabled\) \{ transform: scale\(\.9\d\); \}/.test(ISLA) && /prefers-reduced-motion: reduce\) \{[^}]*\.isla4 \.i4-tar \.bts button,/.test(ISLA), '13 · se hunden un poco al tocarlos y, con reducir movimiento, sin transición');
}

/* 14 · la isla con señal y batería (Decisión 157) */
{
  ok(typeof REG.senalNivel === 'undefined' && /static func senalNivel/.test(fs.existsSync(path.join(R, '../alma-app/Alma/IslaAparatoReglas.swift')) ? fs.readFileSync(path.join(R, '../alma-app/Alma/IslaAparatoReglas.swift'), 'utf8') : 'static func senalNivel'),
    '14 · la regla de la señal vive solo en alma-app (IslaAparatoReglas.senalNivel): la página recibe el nivel y lo pinta');
  const dat = { bateria: 84, cargando: false, senal: 3 };
  const t393 = REG.aparato({ ancho: 393, alto: 852, arriba: 59 });
  ok(REG.aparatoAncho(t393, null, { casa: true }) === null && REG.aparatoAncho(t393, dat, {}) === null && REG.aparatoAncho(t393, { bateria: 150, senal: 3 }, { casa: true }) === null,
    '14 · sin datos de la app, fuera del inicio o con datos raros, la isla queda como antes');
  const ipad = REG.aparato({ ancho: 1024, alto: 1366, arriba: 24 }), virt = REG.virtual({ ancho: 393, arriba: 47 });
  ok(REG.aparatoAncho(ipad, dat, { casa: true }) === null && REG.aparatoAncho(virt, dat, { casa: true }) === null,
    '14 · iPad, muesca y navegador (isla simulada o virtual) quedan como antes');
  /* Decisión 211 (docs/decisiones/211-la-barra-real-del-iphone.md): en el iPhone de pie la señal y la pila son las de iOS */
  let ninguna = true, debajo = true;
  REG.PANTALLAS_CON_ISLA.forEach(([w, h]) => [59, 62].forEach((a) => {
    const ap = REG.aparato({ ancho: w, alto: h, arriba: a }), f = REG.fila(ap), I = ap.isla;
    if (!REG.barraDeIos(ap) || REG.aparatoAncho(ap, dat, { casa: true, fila: true }) !== null || REG.aparatoAncho(ap, dat, { casa: true, fila: true, numero: true }) !== null) ninguna = false;
    const n = f && REG.numeroEn(ap, f);
    if (!f || !f.debajo || f.cara !== REG.SEMAFORO.punto || f.forma.w !== I.w || f.puntos.some((q) => q.y !== a + REG.FILA_DEBAJO.centro || q.y - f.cara / 2 < I.y + I.h || q.x - f.cara / 2 < I.x || q.x + f.cara / 2 > I.x + I.w) ||
      !n || n.y !== f.puntos[3].y || n.x - n.d / 2 < f.puntos[3].x + f.cara / 2 || n.x + n.d / 2 > w - REG.MARGEN / 2) debajo = false;
  }));
  ok(ninguna, '14 · en toda pantalla con isla (393 a 440) la isla no se ensancha con la señal y la pila: son las de iOS, en su lugar (Decisión 211)');
  ok(debajo, '14 · en toda pantalla con isla, Los 4 van debajo de la isla (nunca por la hora ni la pila de iOS), del tamaño del semáforo, y el número de la isla cabe después de ellos');
  ok(REG.barraDeIos(REG.isla({ ancho: 390, alto: 844, arriba: 47, app: true, casa: true, pantalla: { ancho: 390, alto: 844 } })) && !REG.barraDeIos(ipad) && !REG.barraDeIos(virt) && !REG.barraDeIos(null) && !REG.barraDeIos(REG.isla({ ancho: 852, alto: 393, arriba: 0, app: true, casa: true, pantalla: { ancho: 393, alto: 852 } })),
    '14 · la barra de iOS manda en el iPhone de pie (con isla o con muesca); no en el iPad, acostado ni en el navegador');
  ok(REG.horaVisible({ ap: t393, aparato: true }) === true && REG.horaVisible({ ap: t393, fila: true }) === true && REG.horaVisible({ ap: t393 }) === true,
    '14 · la hora de iOS se ve en reposo, con Los 4 y con datos de la app (Decisión 211)');
  ok(REG.aparatoSeVe({ ve: 'los4' }) && !REG.aparatoSeVe({ ve: 'texto' }) && !REG.aparatoSeVe({ ve: 'los4', tapada: true }) && !REG.aparatoSeVe({ ve: 'los4', grande: true }) && !REG.aparatoSeVe({ ve: 'los4', aviso: true }),
    '14 · con el texto de un aviso, tapada o la isla grande, la señal y la pila no se ven');
  ok(REG.aparatoDice({ bateria: 15, cargando: true, senal: 1 }) === 'Señal baja. Batería 15 por ciento, cargando' && REG.aparatoDice({ bateria: 50, senal: 0 }) === 'Sin internet. Batería 50 por ciento', '14 · VoiceOver lee la señal y la batería en palabras, en el orden en que se ven');
  ok(REG.bateriaColor({ bateria: 15, cargando: true, senal: 3 }) === REG.APARATO.carga && REG.bateriaColor({ bateria: 20, senal: 3 }) === REG.APARATO.baja && REG.bateriaColor({ bateria: 21, senal: 3 }) === '#fff', '14 · la pila: verde cargando, roja con 20 % o menos, si no blanca');
  ok(/aparato: function \(x\)/.test(ISLA) && /nativa\(\{ accion: "isla", aparato: "\?" \}\)/.test(ISLA) && /aparato: !!anchaAhora\(\) \}\)\);/.test(ISLA) && /pedirAparato\(\);   \/\/ y manda su batería/.test(ISLA) && /REG\.aparatoAncho\(/.test(ISLA),
    '14 · js/alma-isla.js recibe los datos (AlmaIsla.aparato), los pide al cargar y la hora sale de horaVisible con la isla ancha');
}

/* 15 · la isla con un aviso se toca con el dedo: 44 pt de alto aunque la forma sea de 20 o 24 (ronda del Equipo Isla, 28-dic-2026) */
{
  const ISLA15 = fs.readFileSync(path.join(R, 'js/alma-isla.js'), 'utf8');
  const aps = [REG.isla({ ancho: 375, alto: 667, arriba: 20, app: true, casa: true }), tel, padV, REG.isla({ ancho: 1280, alto: 800, arriba: 0, app: true, casa: true })].filter(Boolean);
  const chicos = aps.filter((ap) => { const fo = REG.forma({ quien: 'Recepción', texto: 'Llegó la limpieza' }, ap, { izq: 60, der: 80, linea: 140 }); const t = REG.toqueAviso(fo).toque; return !(t.h >= 44 && t.y >= 0 && t.w === fo.w && t.x === fo.x && t.y <= fo.y && t.y + t.h >= fo.y + fo.h); });
  ok(aps.length === 4 && chicos.length === 0, '15 · toqueAviso: la zona del toque del aviso es la forma a lo ancho, con 44 pt o más de alto, sin salirse por arriba (' + aps.length + ' aparatos, ' + chicos.length + ' chicos)');
  ok(/class="i4-dedo" aria-hidden="true"/.test(ISLA15) && /\.isla4\.avisa \.i4-dedo \{ display: block; \}/.test(ISLA15) && /REG\.toqueAviso\(fo\)/.test(ISLA15) && /!dd\.contains\(ev\.target\)/.test(ISLA15), '15 · js/alma-isla.js pinta .i4-dedo con toqueAviso en ponerForma y su toque no cierra la tarjeta por fuera');
}

/* 16 · la línea del trámite: la isla se ensancha (Juan, 29-dic-2026, banco «Trámite en la isla», B · Línea de pasos). Decisión 124 */
{
  const RG = fs.readFileSync(path.join(R, 'js/alma-isla-reglas.js'), 'utf8'), I16 = fs.readFileSync(path.join(R, 'js/alma-isla.js'), 'utf8');
  const cinco = ['l', 'l', 'w', '4', 't'].map((e) => ({ e, r: 'navegador' })), diez = Array.from({ length: 10 }, (_, i) => ({ e: i < 6 ? 'l' : i === 6 ? 'w' : '4', r: 'revisor' }));
  const isla = (ancho, alto, arriba) => REG.isla({ ancho, alto, arriba, app: true, casa: true, pantalla: { ancho, alto } });
  const cel = [[393, 852], [402, 874], [430, 932], [440, 956]].map((p) => isla(p[0], p[1], 59));
  /* que quepa y no toque las esquinas de iOS: la hora acaba hacia los 89 pt y la señal empieza a unos 105 pt de la derecha */
  const mal = cel.filter((ap) => [cinco, diez, cinco.slice(0, 2)].some((ps) => {
    const li = REG.lineaTramite(ap, ps); if (!li) return true;
    const f = li.forma, a = ap.isla, cam = li.puntos.some((q) => q.x + q.d / 2 > a.x && q.x - q.d / 2 < a.x + a.w), fuera = li.puntos.some((q) => q.x - q.d / 2 < f.x || q.x + q.d / 2 > f.x + f.w);
    return cam || fuera || f.h !== a.h || f.y !== a.y || f.w <= a.w || f.x < 90 || f.x + f.w > ap.ancho - 105 || li.toque.h < 44 || li.puntos.length > 5;
  }));
  ok(mal.length === 0, '16 · en el iPhone con isla (393 a 440) la isla se ensancha con los pasos: del mismo alto, ningún punto en la cámara, sin llegar a la hora ni a la señal de iOS y con 44 pt de toque (' + mal.length + ' mal)');
  ok(cel.every((ap) => REG.lineaTramite(ap, diez).puntos.some((q) => q.e === 'w')) && REG.lineaTramite(isla(820, 1180, 24), diez).puntos.length === 8, '16 · con más pasos de los que caben, el de ahora siempre se ve; en el iPad caben 8');
  const li = REG.lineaTramite(cel[0], cinco), d = (e) => li.puntos.filter((q) => q.e === e)[0].d;
  ok(d('w') > d('l') && d('t') > d('4') && li.puntos.map((q) => q.e).join('') === 'llw4t', '16 · los pasos en su orden y con el estado del Hub; el de ahora y el que te toca, más grandes');
  ok(REG.lineaTramite(isla(390, 844, 47), cinco) === null && REG.lineaTramite(isla(375, 667, 20), cinco) === null && REG.lineaTramite(cel[0], []) === null && REG.lineaTramite(null, cinco) === null, '16 · con muesca o sin isla, de pie, no se ensancha (taparía la hora); sin pasos, tampoco');
  ok(/S\.casa && S\.fila && S\.ap && !S\.virt && !S\.actual/.test(I16) && /linea:not\(\.avisa\):not\(\.crece\) \.i4-pasos/.test(I16) && /<button type="button" class="i4-pasos">/.test(I16) && /setAttribute\("aria-label", S\.linea\.quien/.test(I16),
    '16 · solo en reposo en el inicio (con un aviso o la isla grande se va) y es un botón que VoiceOver lee: su nombre y en qué paso va');
}

if (fallo) process.exit(1);
console.log('La isla (Los 4 y Alma): todo bien');
