/* La Receta de piel se exige de verdad (Juan, 30-dic-2026: «no reaprendemos»): corre el validador de /foto-json con
   tres prompts y comprueba que se niega sin la receta, que pasa con ella y que una foto sin gente no la pide. También
   que la receta existe y trae sus piezas (luz, capas, cláusulas, prueba de 6 puntos).
     node .github/foto-json.js */
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), { validar } = require(path.join(raiz, '.claude/skills/foto-json/validar.js'));
let mal = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) mal = 1; };
const base = () => ({ purpose: 'x', photo_type: 'candid', camera: { body: 'a', lens: '85mm', aperture: 'f/2', shutter: '1/200', iso: '400' },
  composition: { angle: 'eye', framing: 'chest', focus: 'eyes' }, scene: { place: 'studio', details: ['wall'], imperfection: 'crease' },
  light: { source: 'softbox', direction: '45', quality: 'soft' }, color: 'cream', realism: 'grain, creased linen', avoid: 'readable text, logos' });
const persona = { role: 'host', age: '35', skin: 'warm brown', clothing: 'linen', action: 'laughing', gaze: 'off camera' };
const receta = fs.readFileSync(path.join(raiz, '.claude/skills/foto-json/piel.md'), 'utf8');
const clausula = k => { const m = receta.match(new RegExp('`' + k + '`: `([^`]+)`')); return m ? m[1].replace(/\s+/g, ' ') : ''; };

ok(validar(base()).length === 0, 'una foto sin gente no pide la receta');
const sin = Object.assign(base(), { people: [persona] }), e = validar(sin).join(' · ');
ok(/poros/.test(e) && /brillo de grasa/.test(e) && /tono que varía/.test(e) && /retoque de piel/.test(e), 'con gente y sin la receta, se niega y dice qué copiar');
const con = Object.assign(base(), { people: [persona], realism: clausula('realism'), avoid: 'readable text, logos, ' + clausula('avoid') });
ok(clausula('realism') && clausula('avoid') && validar(con).length === 0, 'con las cláusulas tal como están en piel.md, pasa');
ok(['5600 K', 'tres capas', 'prueba de 6 puntos', 'Motor propio', 'Video con gente'].every(x => receta.includes(x)), 'la receta trae la luz, las capas, la prueba y sus tres salidas');
['.claude/skills/foto-json/SKILL.md', '.claude/skills/estudio/SKILL.md'].forEach(f =>
  ok(fs.readFileSync(path.join(raiz, f), 'utf8').includes('piel.md'), f + ' manda a la receta'));
console.log(mal ? 'NO' : 'Receta de piel: todo bien.'); process.exit(mal);
