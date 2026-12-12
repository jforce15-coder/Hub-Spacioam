/* «Cómo probarlo» en pasos numerados con «Debería…» (Pruebas guiadas, Juan, 26-nov-2026, #1063): de ahí sale el guion de
   la prueba guiada (los pasos que Alma le lee a Juan). Hoy es prosa libre y nadie la puede seguir paso a paso. Revisa el
   cuerpo del PR (CUERPO, solo en GitHub):
   · la sección «## Cómo probarlo» existe;
   · trae de 2 a 6 pasos numerados («1. …», «2. …»);
   · cada paso dice lo que debería pasar («Debería …»), en la misma línea o en la siguiente.
   Si falla, el mensaje dice qué escribir. Un PR sin nada que Juan pueda ver (solo revisiones, documentos) escribe en esa
   sección «Nada que probar: <por qué>».
     CUERPO="…" node .github/como-probarlo.js     revisa el PR
     node .github/como-probarlo.js --prueba          sus propios casos */
function revisar(cuerpo) {
  const t = String(cuerpo || '').replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const m = /^#{2,3}\s*C[oó]mo probarlo\s*$([\s\S]*?)(?=^#{1,3}\s|\s*$(?![\s\S]))/im.exec(t);
  const como = 'Escribe «## Cómo probarlo» con 2 a 6 pasos numerados, cada uno con lo que debería pasar. Ejemplo:\n' +
    '1. En la app, abre Pendientes y toca la pestaña Pruebas. Debería verse la prueba agrupada por proyecto.\n' +
    '2. Toca «Probar». Debería abrirse la prueba guiada y Alma leer el paso 1.\n' +
    'Si no hay nada que Juan pueda ver, escribe «Nada que probar: <por qué>».';
  if (!m) return { ok: false, error: 'El PR no tiene la sección «Cómo probarlo». ' + como };
  const sec = m[1].trim();
  if (/^nada que probar\s*:\s*\S/i.test(sec)) return { ok: true, nada: true };
  const lineas = sec.split('\n'), pasos = [];
  lineas.forEach((l, i) => {
    const p = /^\s*(\d+)[.)]\s+(.+)$/.exec(l);
    if (p) pasos.push({ n: Number(p[1]), texto: p[2], sigue: (lineas[i + 1] || '') });
    else if (pasos.length && /^\s{2,}\S/.test(l)) pasos[pasos.length - 1].texto += ' ' + l.trim();
  });
  if (pasos.length < 2 || pasos.length > 6) return { ok: false, error: '«Cómo probarlo» lleva de 2 a 6 pasos numerados (trae ' + pasos.length + '). ' + como };
  const sin = pasos.filter(p => !/\bdeber[ií]a[sn]?\b/i.test(p.texto) && !/^\s*(?:[-*]\s*)?deber[ií]a[sn]?\b/i.test(p.sigue));   // Debería · Deberías · Deberían
  if (sin.length) return { ok: false, error: 'En «Cómo probarlo», los pasos ' + sin.map(p => p.n).join(', ') + ' no dicen lo que debería pasar («Debería …»). ' + como };
  return { ok: true, pasos: pasos.length };
}

function prueba() {
  let f = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); f = 1; } };
  ok(!revisar('## Resumen\nAlgo').ok, 'sin la sección, falla');
  ok(!revisar('## Cómo probarlo\nAbre la app y mira que funcione.').ok, 'prosa libre, falla');
  ok(!revisar('## Cómo probarlo\n1. Abre Pendientes. Debería verse.\n2. Toca Probar.').ok, 'un paso sin «Debería», falla y dice cuál');
  ok(/pasos 2 no dicen/.test(revisar('## Cómo probarlo\n1. Abre Pendientes. Debería verse.\n2. Toca Probar.').error), 'el mensaje nombra el paso');
  ok(revisar('## Cómo probarlo\n<!-- nota -->\n1. Abre Pendientes y toca Pruebas. Debería verse la prueba.\n2. Toca «Probar».\n   Debería abrirse la prueba guiada.\n\n🤖 Generated').ok, 'pasos numerados con «Debería» (en la misma línea o la siguiente) pasan');
  ok(revisar('## Cómo probarlo\nNada que probar: solo cambia una revisión automática.\n').ok, '«Nada que probar: …» pasa');
  ok(!revisar('## Cómo probarlo\n1. a. Debería b\n2. c. Debería d\n3. e. Debería\n4. f. Debería\n5. g. Debería\n6. h. Debería\n7. i. Debería').ok, 'más de 6 pasos, falla');
  ok(revisar('## Cómo probarlo\n1. Uno. Deberia salir.\n2. Dos. Debería salir.\n\n## Otra\nx').ok, 'la sección termina en la siguiente');
  ok(revisar('## Cómo probarlo\n1. Toca Antes. Deberías oír la diferencia.\n2. Toca Después. Deberían sonar dos voces.').ok, '«Deberías» y «Deberían» también dicen lo que debería pasar');
  return f;
}

if (require.main === module) {
  if (process.argv.includes('--prueba')) process.exit(prueba());
  const r = revisar(process.env.CUERPO || '');
  if (!r.ok) { console.log('::error::' + r.error.replace(/\n/g, '%0A')); process.exit(1); }
  console.log(r.nada ? '«Cómo probarlo»: nada que probar.' : '«Cómo probarlo»: ' + r.pasos + ' pasos con lo que debería pasar.');
}
module.exports = { revisar };
