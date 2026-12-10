/* Catálogo de skills (Juan, 10-dic-2026, de lo que adaptamos de Chase AI): docs/skills-alma.json.
   Regla: lo que se repite 2 veces se vuelve skill; lo que sale bien 5 veces se puede automatizar; lo que envía, gasta o
   publica se queda manual a propósito (con tu sí), salvo una excepción escrita de Juan.
   1. El JSON parsea y trae regla, estados y skills.
   2. Ids únicos en minúsculas-con-guiones.
   3. Cada estado es uno de los 4.
   4. envia_gasta_publica + automatizada exige «excepcion» escrita.
   5. Si «donde» apunta a apps-script/ o docs/, el archivo existe.
   6. Sin correos ni teléfonos (el repo es público).
   node .github/skills-catalogo.js */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..'), ARCH = path.join(RAIZ, 'docs', 'skills-alma.json');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const ESTADOS = ['a-mano', 'probada', 'automatizada', 'manual-a-proposito'];
let d = null, txt = '';
try { txt = fs.readFileSync(ARCH, 'utf8'); d = JSON.parse(txt); } catch (e) { ok(false, '1 · docs/skills-alma.json no se puede leer: ' + e.message); process.exit(1); }
ok(d.regla && d.estados && Array.isArray(d.skills) && d.skills.length, '1 · trae regla, estados y ' + (d.skills || []).length + ' skills');
ok(ESTADOS.every(e => d.estados && d.estados[e]), '1 · los 4 estados tienen su explicación (' + ESTADOS.join(', ') + ')');
const vistos = {};
(d.skills || []).forEach(s => {
  const id = String(s.id || '');
  ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) && !vistos[id], '2 · «' + id + '»: id único en minúsculas-con-guiones'); vistos[id] = 1;
  ok(ESTADOS.includes(s.estado), '3 · «' + id + '»: estado «' + s.estado + '» es uno de ' + ESTADOS.join(', '));
  if (s.envia_gasta_publica === true && s.estado === 'automatizada')
    ok(String(s.excepcion || '').trim(), '4 · «' + id + '» envía, gasta o publica y está automatizada: pásala a manual-a-proposito o escribe la excepción de Juan en "excepcion"');
  const donde = String(s.donde || '');
  if (/^(apps-script|docs)\//.test(donde)) ok(fs.existsSync(path.join(RAIZ, donde.split(/[\s:]/)[0])), '5 · «' + id + '»: existe ' + donde);
});
ok(!/[\w.+-]+@[\w-]+\.[\w.]+/.test(txt) && !/\d{8,}/.test(txt.replace(/\s|-/g, '')), '6 · sin correos ni teléfonos');
process.exit(fallo);
