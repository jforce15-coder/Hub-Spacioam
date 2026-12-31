/* Perfil de oficio (Juan, 17-dic-2026; Decisión 088 (docs/decisiones/088-perfil-de-oficio.md)): el perfil de la persona en
   Cocina y Música (Skills · Herramientas · Logros) con UNA pieza del Núcleo común. Sin navegador, con dobles:
   1. La pieza (js/sa-perfil-oficio.js): escapa lo de la persona, no acepta fotos de fuera ni atributos que no sean data-*,
      la línea ELEGIDA es A, B o C y cada oficio tiene su línea en las tres.
   2. Nadie la copia: las clases .spo-* solo se definen en la pieza; Cocina y Jam Studio la cargan.
   3. Música (js/jam-oficio.js): cuenta solo números, cada logro de LOGROS pasa el filtro del Hub (PO_MUSICA_CLAVE_) y el
      perfil tiene las tres pestañas.
   4. El Hub (apps-script/perfiloficio.js): niega claves de música que no son de la lista, recorta los puntos a 5 y la
      acción perfil_oficio está en Código.js; logros.js acepta el módulo musica.
   5. La línea de Juan (17-dic-2026): ELEGIDA es la C y el Papel es beige (sin el rojizo #B5624E), con su texto a 4.5:1.
   6. Tu estilo: el bloque TEMA es UNO (igual en la pieza y en el Hub, salvo la sangría); el tema solo acepta #RRGGBB, una
      letra de la lista y textos cortos, y tira todo lo demás (CSS, HTML); el Hub guarda por persona y módulo, cuenta el
      límite del día y nunca guarda lo que el modelo devuelve sin validarlo.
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

/* ── 5 · la línea de Juan ── */
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
ok(P.ELEGIDA === 'C' && P.lineaDe('cocina') === 'papel' && P.lineaDe('musica') === 'papel', '5 · Juan eligió la C: Cocina y Música en Papel');
const papel = P.LINEAS.papel;
ok(!/B5624E/i.test(JSON.stringify(papel)), '5 · el Papel ya no lleva el acento rojizo');
ok(cr(papel.acentoTexto, papel.fondo) >= 4.5 && cr(papel.tinta, papel.fondo) >= 4.5 && cr(papel.suave, papel.fondo) >= 4.5, '5 · en el Papel, la tinta, lo suave y el beige del texto se leen (4.5:1)');

/* ── 6 · Tu estilo ── */
const bloque = (txt) => { const i = txt.indexOf('/* ── TEMA · inicio'), j = txt.indexOf('/* ── TEMA · fin ── */'); return i < 0 || j < 0 ? '' : txt.slice(i, j).split('\n').map((l) => l.replace(/^\s+/, '')).join('\n'); };
ok(bloque(PO) && bloque(PO) === bloque(SRV), '6 · el bloque TEMA es el mismo en js/sa-perfil-oficio.js y en apps-script/perfiloficio.js (cámbialo en los dos)');
const V = P.temaValidar, bueno = { nombre: 'Salvia', fondo: '#F4F6F1', tinta: '#1F2A22', acento: '#9DB59A', tarjeta: '#FFFFFF', letra: 'cormorant', forma: 'recta', detalle: 'pespunte', cap: 'Cocinera de domingo', nota: 'Pan los sábados.' };
const vb = V(Object.assign({ css: 'body{display:none}', html: '<script>x</script>', fondoImagen: 'url(x)' }, bueno));
ok(vb.ok && !('css' in vb.tema) && !('html' in vb.tema) && !('fondoImagen' in vb.tema), '6 · un tema bueno pasa y lo que no es del tema se tira');
ok(vb.ok && cr(vb.tema.acentoTexto, vb.tema.fondo) >= 4.5 && cr(vb.tema.suave, vb.tema.fondo) >= 4.5, '6 · el acento claro baja a un tono que se lee para el texto (4.5:1)');
ok(!V(Object.assign({}, bueno, { fondo: 'red;background:url(x)' })).ok && !V(Object.assign({}, bueno, { acento: 'rgb(1,2,3)' })).ok, '6 · un color que no es #RRGGBB se niega');
ok(!V(Object.assign({}, bueno, { letra: 'Comic Sans' })).ok && !V(Object.assign({}, bueno, { letra: 'constructor' })).ok, '6 · una letra fuera de la lista se niega');
ok(!V(Object.assign({}, bueno, { nota: 'x'.repeat(141) })).ok && !V(Object.assign({}, bueno, { cap: { a: 1 } })).ok, '6 · un texto largo o que no es texto se niega');
ok(!V(Object.assign({}, bueno, { tinta: '#EEEEEE' })).ok, '6 · si el texto no se lee, se niega');
ok(!P.estiloValidar({ linea: 'neon' }).ok && P.estiloValidar({ linea: 'crema' }).ok && P.estiloValidar(null).estilo === null, '6 · un estilo es null (de fábrica), una línea de la casa o un tema');
const lineasT = (PO.match(/PO_TEMA_LINEAS_ = \[([^\]]+)\]/) || [])[1] || '';
ok(lineasT.split(',').map((x) => x.trim().replace(/'/g, '')).sort().join() === Object.keys(P.LINEAS).sort().join(), '6 · las líneas que acepta el tema son las de LINEAS');
const hT = P.html({ modulo: 'cocina', nombre: 'Ana', cap: 'Cocina', estilo: { tema: Object.assign({}, bueno, { nota: '<img src=x onerror=alert(1)>' }) }, pestanas: [] });
ok(/--spo-fondo:#F4F6F1/.test(hT) && /--spo-serif:var\(--letra-alma,/.test(hT) && /spo-recta/.test(hT) && /spo-pes/.test(hT) && /COCINERA DE DOMINGO|Cocinera de domingo/.test(hT), '6 · un tema propio pinta sus colores, su letra, su forma, su detalle y su texto');
ok(!/<img src=x/.test(hT), '6 · los textos del tema se escapan');
ok(/style="[^"]*--spo-serif:var\(--letra-alma,Montserrat,sans-serif\)[^"]*color-scheme:light"/.test(hT), '6 · la letra va entera en el atributo style');
ok(['valky', 'cormorant', 'montserrat', '', undefined].every((x) => { const r = V(Object.assign({}, bueno, { letra: x })); return r.ok && r.tema.letra === 'alma' && r.tema.fondo === bueno.fondo; }) && V(Object.assign({}, bueno, { letra: 'sistema' })).tema.letra === 'sistema', '6 · un estilo guardado con una letra de antes se lee con la letra de Alma y conserva sus colores (Decisión 266)');
const hMal = P.html({ modulo: 'cocina', nombre: 'Ana', estilo: { tema: { fondo: '#000;}*{x:1', tinta: '#FFF', acento: '#F00', tarjeta: '#111' } }, pestanas: [] });
ok(/data-linea="papel"/.test(hMal) && !/x:1/.test(hMal), '6 · un tema roto no se pinta: queda el de fábrica');
ok(/data-spo="estilo"/.test(P.html({ modulo: 'musica', pestanas: [] })) && /aria-label="Tu estilo"/.test(PO), '6 · el perfil tiene el botón «Tu estilo»');

const props = {}, usos = [];
let respuestas = [];
const ctx2 = { logroOtorgar_: (e, l) => l, logrosLeer_: () => [], logrosQuien_: (s) => (s && s.email) || '', candadoTomar_: () => () => {}, console,
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
  Utilities: { formatDate: () => '2026-12-17' },
  claude_: (m, n, sys, user) => { usos.push({ sys, user }); return respuestas.shift() || ''; } };
vm.runInNewContext(SRV, ctx2);
const yo = { email: 'a@b.c', nombre: 'Ana' }, api = (b) => ctx2.perfilOficioApi_(yo, b);
ok(!api({ modulo: 'cocina', que: 'estilo', estilo: { tema: { fondo: 'javascript:x' } } }).ok, '6 · el Hub niega un tema roto');
const g1 = api({ modulo: 'musica', que: 'estilo', estilo: { linea: 'cuero' } });
ok(g1.ok && ctx2.poEstiloDe_('a@b.c', 'musica').estilo.linea === 'cuero' && ctx2.poEstiloDe_('a@b.c', 'cocina').estilo === null, '6 · el estilo se guarda por persona y por módulo');
ok(!api({ modulo: 'otro', que: 'estilo', estilo: null }).ok && ctx2.perfilOficioApi_({}, { modulo: 'cocina', que: 'estilo' }).error === 'session', '6 · sin sesión o en un oficio que no existe, no se guarda');
ok(/"rol"/.test(ctx2.PO_ESTILO_SYS_) && /"formato_de_respuesta"/.test(ctx2.PO_ESTILO_SYS_) && /"restricciones"/.test(ctx2.PO_ESTILO_SYS_), '6 · el prompt de «Diseña el tuyo» va en JSON (rol, tarea, contexto, pasos, restricciones, formato_de_respuesta)');
respuestas = ['Aquí va: {"nombre":"Mar","fondo":"#EEF4F7","tinta":"#13232E","acento":"#5B8FB0","tarjeta":"#FFFFFF","letra":"sistema","css":"*{}"}'];
const d1 = api({ modulo: 'cocina', que: 'estilo_disenar', texto: 'azul de mar' });
ok(d1.ok && d1.estilo.tema.fondo === '#EEF4F7' && !('css' in d1.estilo.tema) && d1.tema_propio && d1.quedan === ctx2.PO_ESTILO_DIA_ - 1, '6 · «Diseña el tuyo» devuelve un tema validado, lo guarda y dice cuántos quedan');
respuestas = ['{"fondo":"#FFFFFF","tinta":"#FAFAFA","acento":"#000000","tarjeta":"#FFFFFF"}', '{"nombre":"Claro","fondo":"#FFFFFF","tinta":"#222222","acento":"#000000","tarjeta":"#FAFAFA"}'];
const d2 = api({ modulo: 'cocina', que: 'estilo_disenar', texto: 'blanco total' });
ok(d2.ok && usos.length === 3 && /no pasó la revisión/.test(usos[2].user), '6 · si el tema no pasa, Alma lo intenta una vez más diciendo por qué');
respuestas = ['nada', 'nada'];
const antes = JSON.stringify(ctx2.poEstiloDe_('a@b.c', 'cocina'));
ok(!api({ modulo: 'cocina', que: 'estilo_disenar', texto: 'algo raro' }).ok && JSON.stringify(ctx2.poEstiloDe_('a@b.c', 'cocina')) === antes, '6 · lo que el modelo devuelve sin forma no se guarda');
for (let i = 0; i < 20; i++) { respuestas = ['{"fondo":"#FFFFFF","tinta":"#222222","acento":"#000000","tarjeta":"#FAFAFA"}']; api({ modulo: 'cocina', que: 'estilo_disenar', texto: 'otro más' }); }
const tope = api({ modulo: 'cocina', que: 'estilo_disenar', texto: 'uno más' });
ok(!tope.ok && tope.quedan === 0 && usos.length <= 3 + 1 + 2 + ctx2.PO_ESTILO_DIA_, '6 · hay un límite de diseños por día y no se llama al modelo pasándolo');
ok(/poEstiloDisenar_: 'Perfil de oficio · Tu estilo'/.test(COD), '6 · el consumo de «Tu estilo» tiene su nombre en el registro de la IA');

if (fallo) { console.log('Perfil de oficio: hay que corregir lo marcado.'); process.exit(1); }
console.log('OK · Perfil de oficio');
