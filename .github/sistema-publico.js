/* El Sistema del público (Decisión 153 (docs/decisiones/153-sistema-del-publico.md)): las páginas que ve el Público de Alma
   usan UNA pieza hecha con el sistema del inicio (ds/publico.css + js/sa-publico.js) y nadie arma otro sistema.
   Revisa, sin navegador:
   1. Cada página de PUBLICO carga los tokens del inicio (ds/tokens/colors.css), ds/publico.css y js/sa-publico.js.
   2. Cada una tiene un botón de Modo calma (data-calma-toggle) o lo arma con SAPublico.cabeza.
   3. Su :root no pinta su propia paleta: --tinta, --durazno, --crema, --papel, --negro o --panel con un hex (usa los
      tokens de ds/tokens/colors.css vía ds/publico.css; los nombres viejos pueden quedar solo como alias de un var()).
   4. La pieza existe y tiene lo suyo: la cabecera, los segmentos, el Aro cronómetro con un solo setInterval y el Modo
      calma recordado en el aparato; y su CSS respeta «reducir movimiento».
   5. La lista de abajo es la misma que dice el comentario de ds/publico.css.
   node .github/sistema-publico.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const PUBLICO = ['alma/cocina.html', 'alma/musica-estudio.html', 'alma/musica-aprender.html'];
const CSS = leer('ds/publico.css'), JS = leer('js/sa-publico.js');

PUBLICO.forEach((f) => {
  const h = leer(f);
  ok(/href="\.\.\/ds\/tokens\/colors\.css"/.test(h), f + ' carga los colores del inicio (ds/tokens/colors.css)');
  ok(/href="\.\.\/ds\/publico\.css\?v=/.test(h) && /src="\.\.\/js\/sa-publico\.js\?v=/.test(h), f + ' carga el Sistema del público (ds/publico.css y js/sa-publico.js, con su ?v=)');
  const usa = [];
  ['alma-cocina-mia.js'].forEach((j) => { if (h.indexOf('js/' + j) >= 0) usa.push(leer('js/' + j)); });
  ok(/<[^>]*\sdata-calma-toggle[\s>]/.test(h) || usa.some((t) => /SAPublico\.cabeza\(/.test(t)), f + ' tiene el botón de Modo calma (data-calma-toggle)');
  const raices = h.match(/:root\s*\{[^}]*\}/g) || [];
  const malos = [];
  raices.forEach((r) => { (r.match(/--(tinta|durazno|crema|papel|negro|panel|fondo)\s*:\s*(#[0-9a-f]{3,8}|rgba?\()/gi) || []).forEach((m) => malos.push(m)); });
  ok(!malos.length, f + ' no pinta su propia paleta en :root' + (malos.length ? ' (' + malos.join(', ') + '): usa los tokens de ds/tokens/colors.css vía ds/publico.css' : ''));
});

ok(/function cabeza\(/.test(JS) && /function segmentos\(/.test(JS) && /function aro\(/.test(JS) && /calma/.test(JS), 'js/sa-publico.js tiene la cabecera, los segmentos, el Aro cronómetro y el Modo calma');
ok((JS.match(/setInterval\(/g) || []).length === 1 && !/requestAnimationFrame/.test(JS), 'el Aro cronómetro corre con un solo setInterval y sin bucle de animación');
ok(/localStorage/.test(JS) && /try\s*\{[^}]*localStorage/.test(JS), 'Modo calma se recuerda en el aparato, dentro de try (si no se puede, solo no se recuerda)');
ok(/prefers-reduced-motion:\s*reduce/.test(CSS), 'ds/publico.css respeta «reducir movimiento»');
ok(!/#[0-9a-f]{3,8}\b/i.test(CSS.replace(/^\[data-sp-tono="noche"\]\s*\{[^}]*\}/m, '').replace(/var\([^)]*\)/g, '')), 'ds/publico.css toma sus colores de los tokens (solo el tono de la noche lleva los del vidrio de la noche)');
ok(PUBLICO.every((f) => CSS.indexOf(f) >= 0), 'ds/publico.css nombra las mismas páginas que esta revisión');
process.exit(fallo);
