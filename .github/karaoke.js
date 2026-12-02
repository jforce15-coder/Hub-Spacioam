/* EL KARAOKE B DE LA LLAMADA (Juan, 2-dic-2026, eligió B; alma-app Alma/KaraokeReglas.swift tiene la misma regla). En la
   roca del inicio (js/sa-nav.js), con la app de iPhone y ElevenLabs, lo que Alma dice llega palabra por palabra con su
   momento. Revisa con un DOM mínimo, sin navegador: nada antes de que suene, dos renglones de 30 letras como mucho, la
   palabra que suena aparte (coral) y que el texto entero no salga de golpe en los subtítulos. node .github/karaoke.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
let fallo = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '::error::') + m); if (!c) fallo = 1; };
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'sa-nav.js'), 'utf8');
const ini = src.indexOf('  var KAR = {'), fin = src.indexOf('  function karSalir()');
ok(ini > 0 && fin > ini, 'sa-nav.js tiene el karaoke (KAR, karRenglones, karVista)');
const ctx = {}; vm.createContext(ctx); vm.runInContext(src.slice(ini, fin) + '\nthis.karVista = karVista; this.karRenglones = karRenglones;', ctx);
/* palabras de mentira: cada letra 60 ms y el espacio 40 ms */
const pal = (f, base) => { let t = base, out = []; f.split(' ').forEach(w => { const n = Array.from(w).length; out.push({ t: w, a: t, b: t + n * 60 }); t += n * 60 + 40; }); return out; };
const ps = pal('Listo, Juan. Mañana entran dos huéspedes en Mónaco a las tres de la tarde. ¿Quieres que le avise a recepción?', 1000);
ok(ctx.karVista(ps, 999) === null, 'antes de la primera palabra no se ve nada (nada prematuro)');
const v0 = ctx.karVista(ps, 1001);
ok(v0 && v0.ahora === 'Listo,' && v0.dicho === '' && v0.falta === ' Juan.', 'la primera palabra suena aparte y lo que falta del renglón va después');
const rs = ctx.karRenglones(ps);
ok(rs.every(r => r.map(i => ps[i].t).join(' ').length <= 30), 'ningún renglón pasa de 30 letras (' + rs.length + ' renglones)');
const k = ps.findIndex(p => p.t === 'tres'), v = ctx.karVista(ps, ps[k].a + 5);
ok(v.ahora === 'tres' && v.antes === 'Mañana entran dos huéspedes en' && v.dicho === 'Mónaco a las ' && v.falta === ' de la tarde.', 'en medio: el renglón de antes y en el de ahora lo dicho, «tres» y lo que falta');
ok(ctx.karVista(ps, ps[ps.length - 1].b + 1700) === null, 'un momento después de la última palabra, se va');
ok(/message: function \(src, x, op\)/.test(src) && /!\(op && op\.sinSub\)\) caption\(x\)/.test(src), 'con el karaoke, el texto entero va al chat pero no a los subtítulos');
const inicio = fs.readFileSync(path.join(__dirname, '..', 'alma', 'inicio.html'), 'utf8');
ok(/VN\.karaoke \? \{ sinSub: true \}/.test(inicio) && /e\.tipo === "karaoke"\) \{ if \(h\.karaoke\) h\.karaoke\(e\)/.test(inicio), 'el inicio pasa el karaoke de la app a la roca y, con él, no pone el texto entero en los subtítulos');
process.exit(fallo);
