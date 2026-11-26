/* El cuerpo del PR sigue la plantilla (26-nov-2026, /verify): Resumen · Evidencia (antes y después) · Peligros al unir ·
   Cómo probarlo con pasos numerados, y cada paso dice qué tiene que pasar con «Debería…». Así Juan (o el bot) prueba
   sin adivinar qué es «que funcione».
     node .github/pr-cuerpo.js                    lee el cuerpo de CUERPO (en GitHub) y avisa (::warning::), no falla
     node .github/pr-cuerpo.js --archivo f.md     lee el cuerpo de un archivo (el borrador del PR, antes de abrirlo)
     node .github/pr-cuerpo.js --estricto         sale con 1 si falta algo (lo usa /verify en .claude/skills/verify)
     node .github/pr-cuerpo.js --prueba           sus propios casos (dobles) */
const fs = require('fs');

const SECCIONES = [
  { id: 'resumen', re: /^##+\s*resumen\b/i, nombre: 'Resumen' },
  { id: 'evidencia', re: /^##+\s*(evidencia|prueba)\b/i, nombre: 'Evidencia' },
  { id: 'peligros', re: /^##+\s*peligros\b/i, nombre: 'Peligros al unir' },
  { id: 'probar', re: /^##+\s*c[oó]mo probarlo\b/i, nombre: 'Cómo probarlo' }
];
const PASO = /^\s*\d+[.)]\s+\S/;
const DEBERIA = /deber[ií]a/i;

function sinComentarios(t) { return String(t || '').replace(/<!--[\s\S]*?-->/g, ''); }

function partes(cuerpo) {
  const out = {}; let actual = null;
  for (const l of sinComentarios(cuerpo).split(/\r?\n/)) {
    if (/^##+\s/.test(l)) { const s = SECCIONES.find((x) => x.re.test(l.trim())); actual = s ? s.id : null; if (actual) out[actual] = []; continue; }
    if (actual) out[actual].push(l);
  }
  return out;
}

function revisar(cuerpo) {
  const p = partes(cuerpo), faltas = [];
  for (const s of SECCIONES) {
    if (!p[s.id]) { faltas.push('Falta la sección «## ' + s.nombre + '» (ver .github/pull_request_template.md).'); continue; }
    const lleno = p[s.id].filter((l) => l.trim() && !/^\s*-\s*\*\*(antes|despu[eé]s):\*\*\s*$/i.test(l));
    if (!lleno.length) faltas.push('La sección «' + s.nombre + '» está vacía.');
  }
  if (p.probar) {
    const pasos = p.probar.filter((l) => PASO.test(l));
    if (!pasos.length) faltas.push('«Cómo probarlo» no tiene pasos numerados (1. 2. 3.): escribe lo que se hace, en orden.');
    pasos.filter((l) => !DEBERIA.test(l)).forEach((l) => faltas.push('Este paso de «Cómo probarlo» no dice qué tiene que pasar («Debería…»): ' + l.trim().slice(0, 120)));
  }
  return faltas;
}

function prueba() {
  const bueno = '## Resumen\nAlgo.\n## Evidencia\n- **Antes:** x\n- **Después:** y\n## Peligros al unir\nNinguno.\n## Cómo probarlo\n1. Abre Pendientes. Debería verse la tarjeta.\n2) Toca «Ya está». Debería desaparecer.\n';
  const casos = [
    ['plantilla completa', bueno, 0],
    ['sin Debería en un paso', bueno.replace('Debería desaparecer.', 'Listo.'), 1],
    ['sin pasos numerados', bueno.replace(/1\. .*\n2\) .*\n/, '- Abre Pendientes y mira.\n'), 1],
    ['sin Peligros', bueno.replace('## Peligros al unir\nNinguno.\n', ''), 1],
    ['Evidencia solo con la plantilla', bueno.replace('- **Antes:** x\n- **Después:** y\n', '- **Antes:**\n- **Después:**\n'), 1],
    ['los comentarios de la plantilla no cuentan', bueno.replace('Algo.', '<!-- La imagen más chica posible -->'), 1],
    ['«Deberia» sin acento vale', bueno.replace('Debería desaparecer', 'Deberia desaparecer'), 0]
  ];
  let fallo = 0;
  for (const [n, c, esperadas] of casos) {
    const f = revisar(c).length;
    const ok = esperadas ? f >= esperadas : f === 0;
    console.log((ok ? '✓ ' : '::error::') + n + (ok ? '' : ' (faltas: ' + f + ')'));
    if (!ok) fallo = 1;
  }
  return fallo;
}

if (require.main === module) {
  const a = process.argv.slice(2);
  if (a.includes('--prueba')) process.exit(prueba());
  const i = a.indexOf('--archivo');
  const cuerpo = i >= 0 ? fs.readFileSync(a[i + 1], 'utf8') : (process.env.CUERPO || '');
  const estricto = a.includes('--estricto');
  if (!cuerpo.trim()) { console.log(estricto ? '::error::No hay cuerpo del PR que revisar.' : 'Sin cuerpo del PR: nada que revisar.'); process.exit(estricto ? 1 : 0); }
  const faltas = revisar(cuerpo);
  if (!faltas.length) { console.log('OK: el cuerpo del PR sigue la plantilla.'); process.exit(0); }
  faltas.forEach((f) => console.log((estricto ? '::error::' : '::warning::') + f));
  process.exit(estricto ? 1 : 0);
}
module.exports = { revisar };
