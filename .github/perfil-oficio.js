/* Perfil de oficio (Juan, 17-dic-2026; Decisión 088 (docs/decisiones/088-perfil-de-oficio.md)): el perfil de la persona en
   Cocina y Música (Skills · Herramientas · Logros) con UNA pieza del Núcleo común. Sin navegador, con dobles:
   1. La pieza (js/sa-perfil-oficio.js): escapa lo de la persona, no acepta fotos de fuera ni atributos que no sean data-*,
      la línea ELEGIDA es A, B o C y cada oficio tiene su línea en las tres.
   2. Nadie la copia: las clases .spo-* solo se definen en la pieza; Cocina y Jam Studio la cargan.
   3. Música (js/jam-oficio.js): cuenta solo números, cada logro de LOGROS pasa el filtro del Hub (PO_MUSICA_CLAVE_) y el
      perfil tiene las tres pestañas.
   4. El Hub (apps-script/perfiloficio.js): niega claves de música que no son de la lista, recorta los puntos a 5 y la
      acción perfil_oficio está en Código.js; logros.js acepta el módulo musica.
   node .github/perfil-oficio.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const PO = leer('js/sa-perfil-oficio.js'), JO = leer('js/jam-oficio.js'), SRV = leer('apps-script/perfiloficio.js');
const LOG = leer('apps-script/logros.js'), COD = leer('apps-script/Código.js');

/* ── 1 · la pieza ── */
const w = {}; vm.runInNewContext(PO, { window: w, document: {} });
const P = w.SAPerfilOficio;
ok(P && typeof P.montar === 'function' && typeof P.html === 'function', 'SAPerfilOficio expone montar y html');
ok(['A', 'B', 'C'].indexOf(P.ELEGIDA) >= 0, 'la línea ELEGIDA es A, B o C (hoy ' + P.ELEGIDA + ')');
['A', 'B', 'C'].forEach((e) => ['cocina', 'musica', 'bodyskills'].forEach((m) => ok(!!P.LINEAS[P.lineaDe(m, e)], m + ' tiene su línea en ' + e)));
const h = P.html({ modulo: 'cocina', nombre: '<img src=x onerror=alert(1)>', nota: '"><script>', portada: { foto: 'javascript:alert(1)' }, retrato: { foto: 'https://otro.sitio/x.jpg' },
  pestanas: [{ id: 'skills', t: 'Skills', grupos: [{ titulo: 'T', tarjetas: [{ titulo: '<b>x</b>', foto: 'data:text/html;base64,AAAA', attrs: { onclick: 'x()', 'data-v': '"y' } }] }] }] });
ok(!/<img src=x|<script>|<b>x<\/b>/.test(h), 'lo de la persona se escapa (nombre, nota, títulos)');
ok(!/javascript:|otro\.sitio|data:text/.test(h), 'solo fotos del Hub o data:image');
ok(!/onclick/.test(h) && /data-v="&quot;y"/.test(h), 'en una tarjeta solo entran atributos data-*, escapados');
ok(/data-spo-tab="skills"/.test(h), 'pinta las pestañas');

/* ── 2 · nadie la copia ── */
const usan = [['alma/cocina.html', 'js/alma-cocina-mia.js'], ['alma/musica-estudio.html', 'js/jam-oficio.js']];
usan.forEach(([pag, js]) => {
  ok(/<script src="\.\.\/js\/sa-perfil-oficio\.js/.test(leer(pag)), pag + ' carga la pieza del Núcleo común');
  ok(!/\.spo[-{ ]/.test(leer(pag)) && !/['"]\.spo[-{]/.test(leer(js).replace(/querySelector(All)?\(['"][^'"]*['"]\)/g, '')), pag + ' y ' + js + ' no copian el CSS del perfil');
});

/* ── 3 · Música ── */
const mem = {}, ls = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
const wj = { SAPerfilOficio: P }; vm.runInNewContext(JO, { window: wj, document: {}, localStorage: ls, setTimeout: () => 0, clearTimeout: () => {} });
const J = wj.JamOficio, CLAVE = new RegExp(SRV.match(/PO_MUSICA_CLAVE_ = \/(.+?)\/,/)[1]);
ok(J && J.LOGROS.length >= 8, 'Jam Studio tiene su lista de logros (' + (J ? J.LOGROS.length : 0) + ')');
J.LOGROS.forEach((l) => ok(CLAVE.test(l.clave) && l.puntos <= 5, 'el logro ' + l.clave + ' lo acepta el Hub'));
J.anotar('nota', 'kal'); J.anotar('nota', '<x>'); J.anotar('pista', 2);
const x = J.datos();
ok(x.notas.kal === 1 && !('<x>' in x.notas) && x.pistas === 1, 'cuenta solo números y niega un instrumento raro');
ok(J.ganados().some((l) => l.clave === 'primera-pista'), 'grabar una pista gana «Tu primera pista»');
const c = J.cfg({}, { nombre: 'Ana' });
ok(c.pestanas.map((p) => p.id).join() === 'skills,herramientas,logros', 'el perfil de música tiene Skills · Herramientas · Logros');

/* ── 4 · el Hub ── */
const dados = [];
const ctx = { logroOtorgar_: (e, l) => { dados.push(l); return l; }, logrosLeer_: () => [], logrosQuien_: () => 'a@b.c', candadoTomar_: () => () => {} };
vm.runInNewContext(SRV, ctx);
const r = ctx.perfilOficioApi_({ nombre: 'Ana Pérez' }, { modulo: 'musica', ganados: [{ clave: 'primera-pista', puntos: 99 }, { clave: 'tecnica:poche', puntos: 3 }, { clave: 'x;y' }] });
ok(r.ok && dados.length === 1 && dados[0].clave === 'primera-pista' && dados[0].puntos === 5 && dados[0].modulo === 'musica', 'el Hub acepta solo claves de música y recorta los puntos a 5');
ok(r.nombre === 'Ana', 'el nombre que vuelve es solo el primero');
ok(!ctx.perfilOficioApi_({}, { modulo: 'otro' }).ok, 'un oficio sin perfil se niega');
ok(/LOGROS_MODULOS_ = \[[^\]]*'musica'/.test(LOG), 'logros.js acepta el módulo musica');
ok(/case 'perfil_oficio': return json_\(perfilOficioApi_\(ses, body\)\);/.test(COD), 'Código.js atiende perfil_oficio');

if (fallo) { console.log('Perfil de oficio: hay que corregir lo marcado.'); process.exit(1); }
console.log('OK · Perfil de oficio');
