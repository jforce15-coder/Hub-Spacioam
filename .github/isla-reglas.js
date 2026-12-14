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
  ok(fs1.every((f) => f.h === ap.isla.h && f.y >= 0 && f.y + f.h <= ap.arriba), '2 · ' + n + ': un aviso de texto cabe en la franja de la barra de estado sin pasarse');
  ok(fs1.every((f) => f.x >= REG.IPAD.izq - 0.01 && f.x + f.w <= ap.ancho - REG.IPAD.der + 0.01), '2 · ' + n + ': crece hacia los lados sin tapar la hora ni la batería de iOS');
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
ok(asign.length > 0 && asign.every((x) => /\bfo\.h\b|\bI\.h\b/.test(x)), '3 · js/alma-isla.js: cada alto que pone sale de forma() (fo.h) o del alto de la isla (I.h): ' + asign.join(' · '));
ok(!/\.i4-f \{[^}]*\bheight:/.test(ISLA) && !/\.i4-f[^{]*\{[^}]*min-height/.test(ISLA), '3 · el CSS no le da alto a la forma (.i4-f): lo pone forma()');
ok([...ISLA.matchAll(/(?<!function )ponerForma\(([^;]+)\);/g)].every((m) => /^(REG\.forma\(|llenarLinea\()/.test(m[1])), '3 · ponerForma solo recibe lo que devuelve REG.forma');
ok(/hora\(false\)/.test(ISLA) && /accion: "isla", hora: visible/.test(ISLA) && /S\.ap\.tipo === "iphone"\) hora\(false\)/.test(ISLA), '3 · en el iPhone la app esconde la hora de iOS mientras la isla crece (Puente «isla»), nunca en el iPad');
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

if (fallo) process.exit(1);
console.log('Los 4 en la isla: todo bien');
