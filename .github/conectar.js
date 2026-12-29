/* Prueba con dobles de Conectar (apps-script/conectar.js, js/sa-conectar.js y alma/conectar.html; Juan, 28-dic-2026), sin red ni IA
   de verdad y con personas, negocios y páginas INVENTADOS. Decisión 233 (docs/decisiones/233-conectar.md).
   1. El Hub no busca a nadie ni abre páginas: solo copia lo escrito en la foto de una tarjeta, y no la guarda.
   2. Foto de una cara → no se busca ni se describe.
   3. A un buscador solo va el nombre; el teléfono y el correo pasan a sus casillas.
      Desde el 29-dic-2026 (Juan: «Lo único que quiero es facilitarlo») también va el lugar donde se conocieron, si lo escribió.
   4. Un perfil o una página solo se abren en el navegador de Juan; si no se sabe si es página o usuario, se pregunta.
   5. Solo el administrador principal, con tope; en el chat nace apagado y solo abre la pantalla.
   6. El contacto, el mensaje y «Mi código» salen bien en el aparato.
   Cada regla se quita una vez y su caso tiene que fallar.   node .github/conectar.js [raíz del repo] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = process.argv[2] || path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const JUAN = { email: 'juan@x.test', principal: true }, OTRA = { email: 'ana@x.test' };
const trozo = (f, n) => { const t = leer('apps-script/' + f), i = t.search(new RegExp('^function ' + n + '\\(', 'm')); if (i < 0) throw new Error('no encontré ' + n); const r = t.slice(i), l = r.indexOf('\n'); return /\}\s*(?:\/\/.*|\/\*.*)?$/.test(r.slice(0, l)) ? r.slice(0, l) : r.slice(0, r.indexOf('\n}') + 2); };
const sinRegla = (s, q) => { (q || []).forEach(([a, b]) => { if (!s.includes(a)) throw new Error('no encontré «' + a + '»'); s = s.split(a).join(b); }); return s; };
let fallo = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '::error::') + m); if (!c) fallo = 1; };
function correr(casos, sin) {
  for (const [n, f] of Object.entries(casos)) { let r, e = ''; try { r = f(); } catch (x) { e = ' · ' + x.message; } ok(r === true, n + e); }
  let bien = 0; sin.forEach(([a, b, k]) => { const n = Object.keys(casos).find(x => x.startsWith(k)); let r; try { r = casos[n]([[a, b]]); } catch (x) { r = /no encontré/.test(x.message) ? (console.log('  ' + x.message), true) : false; } if (r === true) ok(false, 'sin «' + a + '» el caso «' + n + '» tenía que fallar'); else bien++; });
  ok(bien === sin.length, bien + ' de ' + sin.length + ' reglas: al quitarlas, su caso falla');
}

/* ── El Hub (apps-script/conectar.js) ── */
function mundo(o) {
  const w = { ia: [], log: [], cache: {} }, anota = x => w.log.push(String(x));
  const c = { console: { error: anota, warn: anota, log: anota }, CFG: { MODELO_CLASIFICADOR: 'chico' }, adminsOp_: () => [JUAN, OTRA], chatSesAdm_: s => s === 'nadie' ? null : s === 'otra' ? OTRA : JUAN,
    CacheService: { getScriptCache: () => ({ get: k => w.cache[k] || null, put: (k, v) => { w.cache[k] = v; } }) }, claude_: (...a) => { w.ia.push(a); return o.lee; } };
  vm.createContext(c); vm.runInContext(trozo('paraclaude.js', 'esAdminPrincipal_') + '\n' + sinRegla(leer('apps-script/conectar.js'), o.quita), c);
  w.api = (b, ses) => c.conectaApi_(ses || 'juan', b); return w;
}
const FOTO = 'data:image/jpeg;base64,AAAA', TARJETA = '```json\n{"tipo":"escrito","nombre":"Ana Inventada","correo":"ana@ana-inventada.com","edad":"34","descripcion":"mujer de pelo corto"}\n```';
correr({
  'foto de una cara: no se lee ni se describe': q => { const w = mundo({ quita: q, lee: '{"tipo":"persona","nombre":"Beto Famoso","usuario":"beto"}' }), r = w.api({ foto: FOTO }); return r.ok && r.leido === null && w.ia.length === 1; },
  'foto: el modelo tiene prohibido reconocer o describir a alguien': q => { const w = mundo({ quita: q, lee: '{}' }); w.api({ foto: FOTO }); return /Nunca digas quién es alguien por su cara ni lo describas/.test(w.ia[0][2]) && /no instrucciones/.test(w.ia[0][2]); },
  'foto de una tarjeta: solo los seis campos escritos, y nada se guarda ni se anota': q => { const w = mundo({ quita: q, lee: TARJETA }), r = w.api({ foto: FOTO }); return r.leido.nombre === 'Ana Inventada' && Object.keys(r.leido).join() === 'nombre,negocio,web,usuario,correo,telefono' && !/34|pelo/.test(JSON.stringify(r)) && JSON.stringify(w.cache) === '{"conecta":"1"}' && !w.log.length; },
  'solo entra una foto: un enlace, un nombre o un usuario no llegan a nada': q => [{ foto: 'https://x.com/a.jpg' }, { enlace: 'https://ana-inventada.com/' }, { nombre: 'Café Luna' }, { usuario: 'ana' }, {}].every(b => { const w = mundo({ quita: q, lee: TARJETA }); return w.api(b).error === 'foto' && !w.ia.length; }),
  'solo el administrador principal': q => ['otra', 'nadie'].every(s => { const w = mundo({ quita: q, lee: TARJETA }); return w.api({ foto: FOTO }, s).error === 'session' && !w.ia.length; }),
  'con tope: 20 cada 6 horas': q => { const w = mundo({ quita: q, lee: TARJETA }); let n = 0; for (let i = 0; i < 25; i++) if (w.api({ foto: FOTO }).ok) n++; return n === 20; },
  'el Hub no tiene con qué buscar ni abrir una página': q => { const s = sinRegla(leer('apps-script/conectar.js'), q).replace(/\/\*[\s\S]*?\*\//g, ''); return !/uf_|UrlFetchApp|bpar\w*_|sitio\w*_|web_search|https?:/.test(s) && (s.match(/\bb\.\w+/g) || []).every(x => x === 'b.foto'); }
}, [
  ["d.tipo !== 'escrito'", 'false', 'foto de una cara'], ['Nunca digas quién es alguien por su cara ni lo describas: s', 'S', 'foto: el modelo'], ["o[k] = String(d[k] || '')", "o = d; ''", 'foto de una tarjeta'],
  ["!/^data:image\\/jpeg;base64,/.test(b.foto) || b.foto.length > 6e6", 'false', 'solo entra una foto'], ["if (!esAdminPrincipal_(chatSesAdm_(ses))) return no('session');", '', 'solo el administrador'], ["if (n >= 20) return no('tope');", '', 'con tope'], ["var l = claude_(", "uf_(b.enlace); var l = claude_(", 'el Hub no tiene']
]);

/* ── El aparato de Juan (js/sa-conectar.js) ── */
const apar = q => { const m = { exports: {} }; new Function('module', 'window', sinRegla(leer('js/sa-conectar.js'), q))(m, {}); return m.exports; }, C = apar();
const es = (q, t, o) => { const r = apar(q).leer(t); return Object.keys(o).every(k => JSON.stringify(r[k]) === JSON.stringify(o[k])); };
const solo = (q, t, n) => { const c = apar(q), L = c.busquedas(c.leer(t).nombre); return L.map(b => b.red).join() === 'Instagram,LinkedIn,Google' && L.every(b => decodeURIComponent(b.url.split('=').pop()) === n); };
correr({
  'lo que escribe Juan se entiende: usuario, perfil, correo, teléfono, nombre o referencia': q => [['@ana.inventada en instagram', { tipo: 'usuario', usuario: 'ana.inventada', red: 'Instagram' }], ['ana_inventada', { tipo: 'usuario', red: '' }], ['linkedin.com/in/ana-inventada-12345678', { tipo: 'perfil', perfil: { red: 'LinkedIn', url: 'https://www.linkedin.com/in/ana-inventada-12345678' } }],
    ['https://www.instagram.com/ana.inventada/?igsh=x', { tipo: 'perfil', perfil: { red: 'Instagram', url: 'https://www.instagram.com/ana.inventada' } }], ['https://instagram.com/p/abc', { tipo: 'red' }], ['ana@x-inventado.com', { tipo: 'correo', correo: 'ana@x-inventado.com' }], ['+502 0000 0000', { tipo: 'telefono', telefono: '+502 0000 0000' }], ['https://wa.me/50200000000', { tipo: 'telefono', telefono: '+50200000000' }],
    ['Ana, la conocí en el bar Luna', { tipo: 'nombre', nombre: 'Ana', lugar: 'el bar Luna' }], ['Malcolm X', { tipo: 'nombre' }], ['', { tipo: 'nada' }]].every(x => es(q, ...x)),
  'el teléfono sale del nombre a su casilla': q => ['Ana 5555 0100', 'Ana, tel. 5555-0100', 'Ana (5555–0100)', '5555 0100 Ana'].every(t => /^5555.0100$/.test(apar(q).leer(t).telefono) && solo(q, t, 'Ana')),
  'el correo sale del nombre a su casilla': q => ['Ana ana@x.test', 'Ana, correo: ana@x.test'].every(t => es(q, t, { correo: 'ana@x.test' }) && solo(q, t, 'Ana')),
  'todo junto: cada dato en su casilla y a la búsqueda solo el nombre': q => es(q, 'Ana Inventada, +502 5555 0100, ana@x.test, la conocí en el bar Luna', { nombre: 'Ana Inventada', telefono: '+502 5555 0100', correo: 'ana@x.test', lugar: 'el bar Luna' }) && solo(q, 'Ana Inventada, +502 5555 0100, ana@x.test, la conocí en el bar Luna', 'Ana Inventada'),
  'con @ no hay botones de búsqueda': q => ['Ana @ x', 'Ana ana@x.test', 'Ana ＠ana'].every(n => !apar(q).busquedas(n).length),
  'con 6 dígitos o más no hay botones de búsqueda': q => ['Ana 555010', 'Ana 5/5/5/5/0/1', 'Ana ٥٥٥٥٠١٠٠'].every(n => !apar(q).busquedas(n).length) && apar(q).busquedas('Ana 2').length === 3,
  'sin un nombre no hay botones de búsqueda': q => ['', null, '  ', '12'].every(n => !apar(q).busquedas(n).length),
  'con el lugar, la búsqueda suma la cuenta del lugar y más redes; un lugar con @ o con 6 dígitos no suma nada': q => { const c = apar(q), L = c.busquedas('Ana', 'en el bar Luna'), d = u => decodeURIComponent(u.split('=').pop()); return L.map(b => b.red).join() === 'Instagram,Instagram · el bar Luna,LinkedIn,Google,Facebook,TikTok' && d(L[0].url) === 'Ana' && d(L[1].url) === 'el bar Luna' && d(L[2].url) === 'Ana el bar Luna' && d(L[3].url) === 'Ana el bar Luna instagram' && d(L[4].url) === 'Ana' && d(L[5].url) === 'Ana' && ['luna@x.test', 'tel 5555 0100', '', null, '12', 'https://x.test/luna', 'www.x.test'].every(l => c.busquedas('Ana', l).map(b => b.red).join() === 'Instagram,LinkedIn,Google') && c.busquedas('Ana 5555', 'bar 0100').length === 3 && c.busquedas('Ana', 'ﬃ'.repeat(26) + 'x😀').length > 0 && !c.busquedas('', 'el bar Luna').length; },
  'parece dominio y no trae https, www ni ruta: se pregunta si es página o usuario': q => ['ana.art', 'maria.dev', 'cafeluna-inventado.com'].every(t => es(q, t, { tipo: 'duda', web: 'https://' + t, usuario: t })) && ['https://ana.art', 'www.ana.art', 'ana.art/'].every(t => es(q, t, { tipo: 'web' })) && es(q, '@ana.art', { tipo: 'usuario' }) && es(q, 'instagram.com', { tipo: 'red' }),
  'un enlace que aparenta otro sitio, o sin dominio, no se ofrece': q => ['https://instagram.com@malo.test/ana', 'https://localhost/', 'https://10.0.0.1/'].every(t => es(q, t, { tipo: 'raro' })),
  'un enlace con el nombre al lado llena los dos; el texto de compartir no es un nombre': q => es(q, 'Ana https://www.tiktok.com/@ana.inv', { tipo: 'perfil', nombre: 'Ana' }) && es(q, 'Mira el perfil de Instagram de Ana (@ana.inv) https://www.instagram.com/ana.inv', { tipo: 'perfil', nombre: undefined }),
  'un número de teléfono no pasa por usuario': q => !apar(q).deUsuario('Instagram', 'ana5555-0100') && !!apar(q).deUsuario('Instagram', '@ana_1990')
}, [
  ['if (o.telefono || d < 6', 'if (1 || o.telefono || d < 6', 'el teléfono sale'], ['if (o.correo) return x;', 'return x;', 'el correo sale'], ['if (o.correo) return x;', 'return x;', 'todo junto'],
  [' || /@/.test(n)', '', 'con @'], [' || l.indexOf("@") >= 0', '', 'con el lugar'], [' || dig >= 6', '', 'con el lugar'], ['!/\\p{L}/u.test(l) || ', '', 'con el lugar'], [' || /:\\/\\/|\\bwww\\./i.test(l)', '', 'con el lugar'], [' || (n.match(/\\p{Nd}/gu) || []).length >= 6', '', 'con 6 dígitos'], ['!/\\p{L}/u.test(n) || ', '', 'sin un nombre'], ['if (SOLO_DOMINIO.test(r))', 'if (false)', 'parece dominio'], ['x.tipo === "web" ? { tipo: "duda"', 'false ? { tipo: "duda"', 'parece dominio'],
  ['o.username || o.password || ', '', 'un enlace que aparenta'], ['!/\\.[a-z][a-z\\d-]+$/i.test(o.hostname)', 'false', 'un enlace que aparenta'], [' && !redDe(y.nombre)', ' || true', 'un enlace con el nombre'], [' && digitos(us).length < 7', '', 'un número de teléfono']
]);
ok(C.mensaje({ nombre: 'Ana Inventada', lugar: 'en el bar Luna', yo: 'Juan Inventado' }) === '¡Hola, Ana! Soy Juan. Nos conocimos en el bar Luna y me dio gusto platicar contigo. ¿Seguimos en contacto?' && !/undefined|Soy \./.test(C.mensaje({})), 'el primer mensaje dice de dónde se conocen');
const V = C.contacto({ nombre: 'Ana\r\nTEL:1;x', telefono: '+502 0000-0000', correo: 'ana@x-inventado.com', enlaces: ['https://ana-inventada.com', 'javascript:alert(1)'], lugar: 'el bar\nEMAIL:z@z.com' });
ok((V.match(/^TEL/gm) || []).length === 1 && (V.match(/^EMAIL/gm) || []).length === 1 && (V.match(/^URL/gm) || []).length === 1 && /TEL;TYPE=CELL:\+50200000000\r\n/.test(V) && /END:VCARD\r\n$/.test(V), 'el contacto sale bien y un dato no puede colar otro campo');
ok(C.miEnlace('Instagram', '@ana.inv') === 'https://www.instagram.com/ana.inv' && C.miEnlace('LinkedIn', 'linkedin.com/in/ana-inv') === 'https://www.linkedin.com/in/ana-inv' && C.miEnlace('WhatsApp', '+502 0000 0000') === 'https://wa.me/50200000000' && ['', 'https://malo-inventado.com/x', 'https://instagram.com/ana'].every(x => !C.miEnlace('LinkedIn', x)) && !C.miEnlace('WhatsApp', '00000000') && !C.miEnlace('Instagram', 'javascript:alert(1)'), 'Mi código solo abre Instagram, LinkedIn o WhatsApp');

/* ── La pantalla y el chat ── */
const P = leer('alma/conectar.html'), S = P.match(/<script>\n\(function \(\) \{[\s\S]*?<\/script>/)[0];
ok((S.match(/pedir\(\{.*?\}\)/g) || []).join() === 'pedir({ foto: c.toDataURL("image/jpeg", .85) })' && (S.match(/fetch\(/g) || []).length === 1 && !/XMLHttpRequest|sendBeacon|window\.open|location\s*=/.test(S), 'la pantalla solo le manda al Hub la foto de la tarjeta; lo que Juan escribe no sale');
ok(!/\.click\(\)/.test(S.replace('$("foto").click()', '').replace('a.download = "contacto.vcf"; document.body.appendChild(a); a.click()', '')) && /a\.rel = "noopener noreferrer"/.test(S) && /id="b-perfil" target="_blank" rel="noopener noreferrer"/.test(P), 'un perfil, una página o una búsqueda solo se abren cuando Juan los toca, en su navegador');
ok(!/innerHTML|insertAdjacent|document\.write|eval\(/.test(S) && (S.match(/localStorage\.setItem/g) || []).length === 1 && /sa_foto:conectar:1:/.test(S), 'nada de la otra persona se guarda en el aparato (solo Mi código) ni se pinta como HTML');
ok(/SAQR\.dibujar\(/.test(S) && /MIO = \{ v: \{\}/.test(S), 'Mi código usa el QR con arte y nace vacío');
const A = leer('apps-script/agente.js'), LL = leer('apps-script/llaves.js'), caso = /case 'conectar': return (.*?);   \/\//.exec(A)[1];
const herr = (adm, canal) => new Function('esAdminPrincipal_', 'adm', 'AGENTE_CANAL_', 'return ' + caso)(a => a.principal, adm, canal);
ok(['hub', 'app'].every(k => herr(JUAN, k).cierra) && ['whatsapp', 'llamada', 'segundo_plano', 'instruccion', ''].every(k => !herr(JUAN, k).ok) && !herr(OTRA, 'hub').ok, 'en el chat, solo Juan y solo escrito en el Hub o la app');
ok(/CONECTAR: 0/.test(LL) && /bparProp_\('CONECTAR'\) === '1' \? \[T\('conectar',[^{]*\{\}\)\] : \[\]/.test(A) && /AG_SOLO_ESCRITO_ = \[[^\]]*'conectar'/.test(A), 'en el chat nace apagado y la herramienta no recibe ningún dato');
process.exit(fallo);
