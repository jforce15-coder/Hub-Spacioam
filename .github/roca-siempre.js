/* LA ROCA SIEMPRE VISIBLE (Juan, 4-dic-2026): «Una regla general, una ley para cualquier pantalla […]: en cualquier
   pantalla siempre tiene que estar el botón roca de Alma presente, visible. Si se pone una notificación, nunca tapa al
   botón roca. […] Cualquier nuevo diseño siempre tiene que incluir al botón roca.»
   El diseño (escalón 1 de docs/PIRAMIDE.md) está en js/sa-nav.js: la roca tiene su capa por encima de CAPA.tope y, si algo
   la tapa, sube; con una hoja encima se va a una esquina libre (tapaCheck). Esta revisión, sin navegador y en segundos:
   1. Toda página .html que sirve GitHub Pages carga la roca: sa-nav.js (o, en el Kindle de tinta, la roca quieta
      kindle/roca.svg que sale de ds/tokens/roca.json), salvo las de EXCEPCIONES, cada una con su razón.
   2. Ningún z-index fijo de una página, un script o una hoja de estilos pasa CAPA.tope (el de las hojas, los velos y los
      avisos de la página); la capa de la roca queda arriba del tope y debajo del máximo del navegador.
   3. El mecanismo sigue en sa-nav: tapaCheck en cada revisión y con cada cambio de clase, la capa san-encima, la esquina
      libre en dos tiempos (nunca cambia de tamaño mientras se mueve), sin siesta ni viaje con la hoja encima, sin volver
      a la ranura mientras está tapada, los avisos que se apartan y SANav.capa() / SANav.tapada().
   5. Lo que cae o la roca lleva pasa por debajo de ella, nunca por delante (la apertura del inicio y la siesta): la capa de
      vuelo (CAPA.base + 9, SANav.capa().vuelo) queda debajo de la escena de la roca y encima del velo de la escena;
      js/alma-fisica.js baja ahí la capa de cada botón mientras vuela (o la roca de paseo lo tiene o lo toca) y lo devuelve
      después; en la escena de sa-nav los botones con física van antes que la piedra en el DOM y sin z-index propio; y el
      fundido de la apertura no va en #sa-nav-root (un fundido en la raíz la deja en z-index 0 mientras dura).
   La parte con navegador (abrir el inicio y cada hoja y mirar con elementFromPoint) es .github/roca-siempre-navegador.js:
   tarda, así que se corre a mano y la repiten los bots después de unir (docs/mapa-funciones.json, «roca-siempre»).
   node .github/roca-siempre.js [raíz] */
const fs = require('fs'), path = require('path');

/* Las únicas pantallas sin la roca de sa-nav, con su razón. Agregar una aquí es una decisión de Juan. */
const EXCEPCIONES = {
  'pagar/index.html': 'Pagar a Spacio AM (14-dic-2026): la abren socios y clientes sin sesión con un Enlace de pago; sin menú del Hub ni roca, para que nadie de fuera entre al Hub. Los 4 están en su isla liviana (AlmaIslaReglas.forma).',
  'sala/index.html': 'Sala de Alma (videollamada, 14-dic-2026; v3 15-dic-2026, Decisión 060): la abren invitados externos sin sesión con un enlace; sin menú del Hub ni botón roca, para que nadie de fuera entre al Hub. Carga js/sa-nav.js sin montarlo solo para usar las piezas de la roca (gelatina, pulso, ritmo) en los halos de las personas. Alma toma notas en el escenario y todos las ven en la isla; el iPad entra como control (?rol=control).',
  'alma/base-los4.html': 'La Base de Los 4 (Decisión 083): la abre la pestaña de un agente de Los 4 que se trabó, adentro de la app, que ya pone la roca y el menú alrededor de la pestaña; liviana a propósito (sin sa-nav ni datos del Hub: lo suyo viene en el #).',
  'alma/google.html': 'Puente de «Continuar con Google»: en el mismo instante manda a Google o de vuelta a la app (alma://), dentro de la hoja segura de Safari que abre la app; no se queda en pantalla ni hay sesión todavía.',
  'alma/kindle-bienvenida.html': 'Configuración en el celular de un Kindle de familia (#1170 T4): es para alguien que no es del equipo y Juan decidió que va sin menú del Hub ni entrar al Hub; el botón roca de sa-nav trae el menú (.github/kindle-pantalla.js, paso 13, lo prohíbe). Cómo queda la ley aquí lo decide Juan.',
  'alma/guia.html': 'Páginas que te guían (28-dic-2026, Decisión 239; Juan eligió el prototipo: «Impleméntalos, me gustan»): la abre también gente de fuera sin sesión, y sa-nav traería el menú del Hub. La roca oficial quieta va sobre cada pregunta y la casita vuelve al inicio, donde está la viva.',
  'alma/wearables.html': 'Pruébate unas gafas (28-dic-2026, Decisión 236): aquí corre la cámara en vivo, así que va sin sesión y con las salidas cerradas; sa-nav lee la sesión y le habla al Hub. Tiene su casita para volver al inicio, donde está la roca.',
  'alma/escaneo-prueba.html': 'Escaneo de prueba (Juan, 29-dic-2026): aquí corre la cámara con el cuerpo de la persona y las fotos se guardan solo en su teléfono, así que va sin sesión y con las salidas cerradas, igual que Pruébate unas gafas (Decisión 236); sa-nav lee la sesión y le habla al Hub. Se abre por enlace directo y tiene su casita para volver al inicio, donde está la roca.',
  'docs/plantillas/banco-prueba.html': 'Plantilla para las sesiones de Claude (la copian a su scratchpad); no es una pantalla de la app. La prueba guiada la muestra dentro de una página que ya tiene la roca.',
  'infra/cloudflare/ontai/index.html': 'Ontai (ontai.app), un negocio aparte de Spacio AM: la página pública con su lista de espera la sirve su propio Worker de Cloudflare (infra/cloudflare/ontai/ontai.js), sin sesión ni Hub; la roca y el menú de Alma no van en la marca de otro negocio.',
  'docs/plantillas/banco-mapa.html': 'Plantilla de la escena de un banco con mapa en estilo clay (Decisión 042), para las sesiones de Claude; no es una pantalla de la app. La prueba guiada la muestra dentro de una página que ya tiene la roca.'
};
/* Cargan sa-nav pero pintan la roca dentro de su contenido (SANav.roca), sin el botón: si el botón va además, se verían dos
   rocas a la vez (Una sola roca, #1067). Cómo queda la ley aquí lo decide Juan; mientras, quedan anotadas. */
const ROCA_SUELTA = {
  'alma/lista.html': 'La lista de Alma pinta la roca en el cuadro de Alma (SANav.roca, tam «lista») junto a «Recorrer»; en la app se ve dentro del navegador, que pone su roca encima (alma/roca.html).',
  'health/index.html': 'Health pinta la roca al conectar el anillo y en Respira (SANav.roca, tam «salud»); fuera de esos momentos no hay roca a la vista.'
};
/* z-index por encima del tope que sí van: el aviso de error del runtime generado (js/support.js, dc-runtime) solo aparece
   en desarrollo, cuando la plantilla tiene un error de lógica. */
const Z_EXCEPCIONES = { 'js/support.js': 'Aviso de error del runtime generado (dc-runtime): solo en desarrollo.' };
const NO_SON_PAGINAS = /^(apps-script|pruebas|tools|node_modules|\.github|\.claude)(\/|$)|(^|\/)\./;

function revisar(R) {
  let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
  const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
  const existe = (f) => fs.existsSync(path.join(R, f));
  const todos = [];
  (function andar(d) {
    for (const f of fs.readdirSync(path.join(R, d), { withFileTypes: true })) {
      const r = d ? d + '/' + f.name : f.name;
      if (NO_SON_PAGINAS.test(r)) continue;
      if (f.isDirectory()) andar(r); else if (/\.(html|js|css|mjs|jsx)$/.test(f.name)) todos.push(r);
    }
  })('');
  const NAV = leer('js/sa-nav.js');

  /* 1 · cada página carga la roca */
  const paginas = todos.filter((f) => f.endsWith('.html'));
  for (const e of Object.keys(EXCEPCIONES)) ok(existe(e) && EXCEPCIONES[e].length > 40, '1 · la excepción ' + e + ' existe y dice su razón');
  const sinRoca = paginas.filter((f) => !EXCEPCIONES[f] && !/sa-nav\.js/.test(leer(f)) && !(f === 'kindle/index.html' && /class="k-roca"[^>]*src="roca\.svg"/.test(leer(f))));
  ok(!sinRoca.length, '1 · las ' + paginas.length + ' páginas cargan la roca (sa-nav.js; si no tienen menú, SANav.pagina()) o están en EXCEPCIONES con su razón' +
    (sinRoca.length ? ': ' + sinRoca.join(', ') + ' — agrega <script src="…/js/sa-nav.js?v=…"></script> y SANav.pagina() (o la roca de la página)' : ''));
  const sinMontar = paginas.filter((f) => !EXCEPCIONES[f] && !ROCA_SUELTA[f] && /sa-nav\.js/.test(leer(f)) && !/SANav\.(pagina|mount)\(/.test(leer(f)));
  ok(!sinMontar.length, '1 · las páginas que cargan sa-nav montan el botón roca (SANav.pagina() o SANav.mount)' + (sinMontar.length ? ': ' + sinMontar.join(', ') + ' — agrega SANav.pagina()' : ''));
  for (const f of Object.keys(ROCA_SUELTA)) ok(existe(f) && /SANav\.roca\(/.test(leer(f)) && !/SANav\.(pagina|mount)\(/.test(leer(f)), '1 · ' + f + ' sigue con su roca de la página (anotada: ' + ROCA_SUELTA[f].slice(0, 50) + '…)');
  /* el Kindle: la roca quieta sale de roca.json, sin animación, y pasa a la cabecera de cada pantalla */
  const GEN = require(path.resolve(R, 'tools', 'roca-generar.js'));
  const T = GEN.tokens(path.resolve(R, 'ds', 'tokens', 'roca.json'));
  ok(existe('kindle/roca.svg') && leer('kindle/roca.svg') === GEN.kindleSVG(T) && !/animat|gradient/i.test(leer('kindle/roca.svg')), '1 · kindle/roca.svg es la roca quieta en grises que sale de roca.json (node tools/roca-generar.js)');
  ok(/function ponerRoca\(roca\)/.test(leer('kindle/kindle.js')) && /ponerRoca\(roca\);/.test(leer('kindle/kindle.js')), '1 · Kindle: la roca pasa a la cabecera de cada pantalla del Hub');

  /* 2 · las capas */
  const capa = NAV.match(/var CAPA = \{ tope: (\d+), z: (\d+), base: (\d+) \};/);
  ok(!!capa, '2 · sa-nav define CAPA = { tope, z, base } (una sola vez)');
  const TOPE = capa ? +capa[1] : 0, Z = capa ? +capa[2] : 0, MAX = 2147483647;
  const offs = (NAV.match(/calc\(var\(--san-z\) \+ (\d+)\)/g) || []).map((x) => +x.match(/(\d+)\)$/)[1]);
  const offMax = Math.max(0, ...offs);
  ok(Z > TOPE && Z + offMax <= MAX, '2 · la capa de la roca (' + Z + ' … ' + (Z + offMax) + ') queda arriba del tope (' + TOPE + ') y no pasa el máximo del navegador (' + MAX + ')');
  ok(/"\.san-scope\.san-encima\{--san-z:" \+ CAPA\.z \+ "\}/.test(NAV) && /:root\{--sa-capa-tope:" \+ CAPA\.tope/.test(NAV), '2 · encima, la roca usa CAPA.z; las páginas leen el tope en var(--sa-capa-tope)');
  const altos = [];
  for (const f of todos) {
    if (Z_EXCEPCIONES[f]) continue;
    const t = leer(f).replace(/\/\*[\s\S]*?\*\//g, '');
    const re = /z-index\s*:\s*(\d{4,})|zIndex\s*[:=]\s*["']?(\d{4,})/g; let m;
    while ((m = re.exec(t))) { const n = +(m[1] || m[2]); if (n > TOPE) altos.push(f + ' (' + n + ', línea ' + t.slice(0, m.index).split('\n').length + ')'); }
  }
  ok(!altos.length, '2 · ningún z-index fijo pasa el tope de la página (' + TOPE + '): las hojas, velos y avisos van debajo de la roca' +
    (altos.length ? ': ' + altos.slice(0, 8).join(' · ') + ' — usa z-index: var(--sa-capa-tope) o menos (SANav.capa().tope)' : ''));
  for (const z of Object.keys(Z_EXCEPCIONES)) ok(existe(z), '2 · la excepción de z-index ' + z + ' existe (' + Z_EXCEPCIONES[z].slice(0, 40) + '…)');

  /* 3 · el mecanismo */
  const una = (re) => (NAV.match(re) || []).length === 1;
  ok(una(/function tapaCheck\(\)/) && /tapaCheck\(\); avisosAparta\(\);   \/\/ la roca siempre visible/.test(NAV), '3 · tapaCheck corre en cada revisión (dockCheck), antes del encaje');
  ok(/attributeFilter: \["class", "hidden", "open", "inert"\]/.test(NAV) && /tapaSchedule\(\)/.test(NAV), '3 · una hoja que se abre con una clase (o hidden, open, inert) se ve al instante');
  ok(/function tapaDe\(c, roca\)[\s\S]{0,400}elementsFromPoint/.test(NAV) && /root\.classList\.add\("san-encima"\)/.test(NAV), '3 · lo que tapa el centro de la roca se mira con elementsFromPoint y la roca sube a su capa');
  ok(/if \(dock\.on\) setDocked\(false\); else if \(hosted\) hostOut\(\);/.test(NAV) && /function slotCheck\(t\) \{\n\s*if \([^)]*TP\.on\) return;/.test(NAV) && /if \(TP\.on && t && !\(TP\.el && TP\.el\.contains\(t\.el\)\)\) t = null;/.test(NAV),
    '3 · tapada en un hueco de la página (ranura o editor), sale a su capa y no vuelve mientras algo la tape');
  ok(/TP\.hoja = cp\.fija && rr\.width \* rr\.height >= TP_HOJA \* VW\(\) \* VH\(\)/.test(NAV) && /var TP_ESQ = \["br", "bl", "tr", "tl"\]/.test(NAV) && /function rocaLibreEn\(p, r\)/.test(NAV),
    '3 · con una hoja encima se va a una esquina sin botones de la hoja (rocaLibreEn)');
  ok(/function piedraDosTiempos\(t\)[\s\S]{0,900}if \(t\.s < aS\.x\) \{[^\n]*aS\.to\(t\.s, P\[0\], P\[1\]\)[^\n]*cuandoQuieta\([^\n]*piedraPorLinea\((?:t|rocaDestinoSigue\(t, q\) \? t : q), R, R\[2\]\)/.test(NAV) && /function navDosTiempos\(a\)[\s\S]{0,700}zoom\.to\(K\(\)[^\n]*cuandoQuieta/.test(NAV) && /var tn = stoneTarget\(\);[\s\S]{0,400}\) piedraViaje\(tn\);[^\n]*\n\s*else piedraDosTiempos\(tn\);/.test(NAV) && /function piedraViaje\(t\)[\s\S]{0,1200}fc: cm \/ \(plan\.ms \+ cm\)/.test(NAV),
    '3 · nunca cambia de tamaño mientras se mueve: se achica quieta y viaja (o viaja y crece quieta), también cuando la página la cambia de lugar (SANav.escena; en la llamada y al colgar, con su viaje: el tamaño quieto aparte, piedraViaje)');
  ok(/if \(TP\.pt\) return TP\.pt;/.test(NAV) && /function viajePuede\(casa\) \{\n\s*return !TP\.pt && /.test(NAV) && /function siestaPuede\(\) \{\n\s*return !TP\.pt && /.test(NAV),
    '3 · con la hoja encima la piedra se queda en su esquina: ni siesta ni viaje por la línea');
  ok(/\.san-scope\.san-encima \.san-ov:not\(\.chat\)\{pointer-events:none\}/.test(NAV) && /\.san-scope\.san-encima \.san-ov \.san-rock\{z-index:6\}/.test(NAV), '3 · encima, solo la piedra sube (la escena no atrapa toques) y queda sobre las hojas de sa-nav (Pendientes, Notificaciones)');
  ok(/AVISO_SEL = "\[data-sa-aviso\],\[role=status\],\[role=alert\]"/.test(NAV) && /function avisosAparta\(\)/.test(NAV) && /a\.style\.translate = /.test(NAV), '3 · los avisos (data-sa-aviso, role=status o alert) se apartan del rectángulo de la roca');
  ok(/capa: function \(\) \{ return \{ tope: CAPA\.tope, roca: CAPA\.z \+ 3, vuelo: CAPA\.base \+ \d+ \}; \}/.test(NAV) && /tapada: function \(\)/.test(NAV), '3 · SANav.capa() y SANav.tapada() para las páginas, las revisiones y los bots');
  ok(/"\.san-scope\.san-portal\{position:fixed;inset:0;z-index:" \+ CAPA\.tope/.test(NAV), '3 · el portal de la roca usa el tope (no un número suelto)');

  /* 4 · los bots la repiten después de unir */
  let mapa = null; try { mapa = JSON.parse(leer('docs/mapa-funciones.json')); } catch (e) {}
  const f = mapa && (mapa.funciones || []).find((x) => x.id === 'roca-siempre');
  ok(!!(f && f.bot && f.bot.roca_visible && (f.revisiones || []).includes('.github/roca-siempre.js')), '4 · el mapa de funciones tiene «roca-siempre» con roca_visible (los bots miran la roca con una hoja abierta)');
  ok(/b\.roca_visible/.test(leer('pruebas/bots.mjs')), '4 · pruebas/bots.mjs comprueba roca_visible');
  /* 5 · lo que cae o la roca lleva, debajo de ella (Juan, 4-dic-2026: «el botón roca siempre está visible en todas las pantallas») */
  {
    const BASE = capa ? +capa[3] : 0, num = (re) => { const m = NAV.match(re); return m ? +m[1] : NaN; };
    const ov = num(/"\.san-scope \.san-ov\{position:fixed;inset:0;z-index:calc\(var\(--san-z\) \+ (\d+)\)/);
    const vuelo = num(/capa: function \(\) \{ return \{ tope: CAPA\.tope, roca: CAPA\.z \+ 3, vuelo: CAPA\.base \+ (\d+) \}; \}/);
    const velo = num(/"\.san-scope \.san-velo\{position:fixed;inset:0;z-index:" \+ \(CAPA\.base \+ (\d+)\)/);
    ok(/"\.san-scope\{[^"]*--san-z:" \+ CAPA\.base \+ "/.test(NAV) && velo < vuelo - 1 && vuelo < ov && BASE + ov < TOPE,
      '5 · las capas en orden: el velo de la escena (base + ' + velo + ') < lo que vuela sin grupo (vuelo − 1) < la capa de vuelo de un grupo (base + ' + vuelo + ', SANav.capa().vuelo; Decisión 141) < la escena de la roca (base + ' + ov + ')' +
      (velo < vuelo - 1 && vuelo < ov ? '' : ' — lo que cae tiene que ir debajo de la escena de la roca y encima de su velo, con un escalón libre entre los dos'));
    ok(/"\.san-scope \.san-ov\.escena \.san-ov-bg\{background:none\}"/.test(NAV) && /"\.san-scope\.san-escena>:not\(\.san-ov\)[^"{]*:not\(\.san-velo\)[^"{]*\{display:none/.test(NAV) &&
      /velo\.className = "san-velo"; [^\n]*root\.appendChild\(velo\)/.test(NAV),
      '5 · el velo de la escena va en su capa (afuera de la escena): lo que cae detrás de la roca no se oscurece al pasar ni cambia de color al llegar');
    /* la escena de sa-nav: cada botón con física va antes que la piedra (el orden del DOM es el apilado) y sin z-index propio */
    const build = (NAV.match(/function almaBuild\(\) \{[\s\S]*?\n  \}\n/) || [''])[0];
    const iP = build.indexOf('piedraHTML("san-rock"'), malos = [];
    let m; const reF = /data-fisica/g;
    while ((m = reF.exec(build))) {
      const linea = build.slice(build.lastIndexOf('\n', m.index) + 1, build.indexOf('\n', m.index));
      if (!(m.index < iP || /piedraEl\.insertAdjacentHTML\("beforebegin"/.test(linea))) malos.push(((linea.match(/class="([^"]+)"/) || [])[1] || '?'));
    }
    ok(iP > 0 && build.indexOf('san-ov-ui') < iP && !malos.length, '5 · en la escena de la roca (almaBuild), los botones con física van antes que la piedra' + (malos.length ? ': ' + malos.join(', ') + ' — ponlos con piedraEl.insertAdjacentHTML("beforebegin", …)' : ''));
    const clases = [...new Set([...build.matchAll(/class="([\w -]+)"[^>]*data-fisica/g)].map((x) => x[1].split(' ')[0]))];
    const conZ = clases.filter((c) => new RegExp('"\\.san-scope \\.' + c + '\\{[^"]*z-index').test(NAV));
    ok(clases.length >= 2 && !conZ.length, '5 · los botones con física de la escena (' + clases.join(', ') + ') no traen z-index propio (si no, el DOM no los deja debajo de la piedra)' + (conZ.length ? ': ' + conZ.join(', ') : ''));
    /* js/alma-fisica.js: la capa de vuelo */
    const FIS = leer('js/alma-fisica.js'), INI = leer('alma/inicio.html');
    const vuela = (FIS.match(/function vuela\(f\) \{[^\n]*\}/) || [''])[0];
    ok(['f.espera > 0', 'f.d0', 'f.ag', 'f.lleva', 'f.px - x0'].every((x) => vuela.includes(x)), '5 · alma-fisica: vuela lo que espera o cae (la entrada), lo agarrado o llevado y lo que está fuera de su lugar');
    ok(/function conRoca\(b, o\) \{[\s\S]{0,120}o\.fuera[\s\S]{0,120}o\.ignora/.test(FIS), '5 · alma-fisica: con la roca de paseo (la siesta), lo que tiene en la escena o lo que toca también va debajo');
    ok(/z = w\.SANav && w\.SANav\.capa \? \+w\.SANav\.capa\(\)\.vuelo : null/.test(FIS) && /vuela\(b\.f\) \|\| conRoca\(b, o\) \? capaDe\(b\.el\)/.test(FIS) && /capaVuelo\(B, o\);/.test(FIS) && /if \(!\(zc > z\)\) return;/.test(FIS),
      '5 · alma-fisica: en cada cuadro la capa de lo que vuela baja a SANav.capa().vuelo (nunca sube nada) y vuelve a la suya después');
    const zSueltos = (FIS.replace(/\/\*[\s\S]*?\*\//g, '').match(/zIndex\s*=\s*[^;]+/g) || []).filter((x) => !/^zIndex = (String\(z\)|c\._fiZ \|\| "")$/.test(x));
    ok(!zSueltos.length, '5 · alma-fisica no pone otro z-index que la capa de vuelo' + (zSueltos.length ? ': ' + zSueltos.join(' · ') : ''));
    ok(/d\.addEventListener\("pointerdown", toqueVuelo, true\)/.test(FIS), '5 · un toque donde va cayendo lo asienta aunque otra capa lo tape mientras vuela');
    ok(/body\.abre > #sa-nav-root \{ animation: none; \}/.test(INI) && /body\.abre > #sa-nav-root > \* \{ animation: apEntra/.test(INI),
      '5 · inicio: el fundido de la apertura va en las capas de sa-nav, no en #sa-nav-root (si no, la roca queda en z-index 0 mientras dura y todo pasa por delante)');
  }

  return fallo;
}

module.exports = { EXCEPCIONES, ROCA_SUELTA, Z_EXCEPCIONES };
if (require.main === module) {
  const fallo = revisar(process.argv[2] || path.join(__dirname, '..'));
  if (fallo) process.exit(1);
  console.log('La roca siempre visible.');
}
