/* ═══ EL INFORME DE LOS BOTS DE PRUEBA ═══
   Lo que encontraron los bots (bots.mjs), en salida/informe.md (el aviso) y salida/informe.json. Vive aparte porque los bots
   se reparten en partes que corren a la vez (.github/workflows/bots-prueba.yml): todo junto pasaba de los 45 minutos y GitHub
   lo cancelaba a medias (27-dic-2026). Aquí se juntan en UN informe, igual al de una sola corrida.
   Uso:  node informe.mjs <carpeta>     junta las partes (cada parte.json, con sus capturas al lado) en salida/
   Si falta una parte, o algo del trabajo que ninguna hizo, termina en error y no escribe el informe: un informe incompleto
   diría «todo está bien» y cerraría el aviso sin haber probado todo. No necesita el navegador. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* «2/4» → { i: 2, n: 4 }; algo mal escrito truena: nunca correr de menos en silencio. */
export function leerParte(t) {
  const m = /^(\d+)\/(\d+)$/.exec(String(t || '')), i = m ? +m[1] : 0, n = m ? +m[2] : 0;
  if (!m || i < 1 || i > n) throw new Error('--parte va como 1/4 (llegó «' + t + '»)');
  return { i, n };
}
/* Si el trabajo número k (desde 0) es de esta parte; sin partes, todo es suyo. */
export function meToca(k, parte) { return !parte || k % parte.n === parte.i - 1; }

/* Las partes juntas, en el orden de una sola corrida. Truena si falta algo o si no son de la misma corrida. */
export function juntar(partes) {
  if (!partes.length) throw new Error('No hay ninguna parte que juntar');
  const p0 = partes[0], igual = (p) => JSON.stringify([p.de, p.vivo, p.soloMapa, p.trabajo, p.paginas, p.usuarios]), vistas = new Set(partes.map((p) => p.parte));
  if (partes.some((p) => igual(p) !== igual(p0))) throw new Error('Las partes no son de la misma corrida');
  const faltan = Array.from({ length: p0.de }, (_, k) => k + 1).filter((k) => !vistas.has(k));
  if (faltan.length) throw new Error('Faltan partes: ' + faltan.join(', ') + ' de ' + p0.de);
  const hechos = new Set(partes.flatMap((p) => p.hechos)), sin = Array.from({ length: p0.trabajo }, (_, k) => k).filter((k) => !hechos.has(k));
  if (sin.length) throw new Error('Quedó trabajo sin hacer: ' + sin.length + ' de ' + p0.trabajo);
  const orden = (a, b) => a.orden - b.orden;
  return { ...p0, todos: partes.flatMap((p) => p.todos).sort(orden), mapa: partes.flatMap((p) => p.mapa).sort(orden) };
}

export function escribirInforme(SALIDA, c) {
  const sinOrden = ({ orden, ...x }) => x, todos = c.todos.map(sinOrden), mapa = c.mapa.map(sinOrden);
  /* El mismo problema visto por varios bots se cuenta una vez (con quiénes lo vieron). */
  const unidos = {};
  for (const h of todos) { const k = h.pagina + '|' + h.nivel + '|' + h.que + '|' + h.detalle.replace(/ — \S+\.png$/, '').slice(0, 120); (unidos[k] = unidos[k] || { ...h, bots: [] }).bots.push(h.bot); }
  const L = Object.values(unidos).sort((a, b) => ['grave', 'media', 'leve'].indexOf(a.nivel) - ['grave', 'media', 'leve'].indexOf(b.nivel) || a.pagina.localeCompare(b.pagina));
  const cuenta = (n) => L.filter((h) => h.nivel === n).length;
  const icono = { grave: '🔴', media: '🟠', leve: '🟡' };
  let md = '## 🤖 Bots de prueba · ' + (c.vivo ? 'hub.spacioam.com publicado' : 'esta versión') + '\n\n' +
    (c.soloMapa ? '' : c.paginas.length + ' páginas × ' + c.usuarios.length + ' usuarios ficticios (' + c.usuarios.join(' · ') + '). ') + 'Sin registros: todo lo que iba al servidor se contestó con datos de prueba.\n\n' +
    '**Mapa de funciones** (docs/mapa-funciones.json): ' + mapa.filter((r) => r.ok).length + ' de ' + mapa.length + ' funciones se ven' + (mapa.some((r) => !r.ok) ? ' · faltan: ' + mapa.filter((r) => !r.ok).map((r) => r.funcion).join(', ') : ' ✅') + '\n\n' +
    '**' + cuenta('grave') + ' graves · ' + cuenta('media') + ' medios · ' + cuenta('leve') + ' leves**\n\n';
  if (!L.length) md += 'Todo bien: ningún bot encontró problemas. ✅\n';
  for (const nivel of ['grave', 'media', 'leve']) {
    const g = L.filter((h) => h.nivel === nivel); if (!g.length) continue;
    md += '### ' + icono[nivel] + ' ' + { grave: 'Graves', media: 'Medios', leve: 'Leves' }[nivel] + '\n\n';
    for (const h of g.slice(0, nivel === 'leve' ? 25 : 60)) md += '- **' + h.pagina + '** · ' + h.que + ' — ' + h.detalle + ' _(' + [...new Set(h.bots)].map((b) => b.split(' · ')[0]).join(', ') + ')_\n';
    if (g.length > (nivel === 'leve' ? 25 : 60)) md += '- …y ' + (g.length - (nivel === 'leve' ? 25 : 60)) + ' más en informe.json\n';
    md += '\n';
  }
  fs.writeFileSync(path.join(SALIDA, 'informe.md'), md);
  fs.writeFileSync(path.join(SALIDA, 'informe.json'), JSON.stringify({ vivo: c.vivo, paginas: c.paginas, mapa, graves: cuenta('grave'), medios: cuenta('media'), leves: cuenta('leve'), hallazgos: L }, null, 1));
  return md;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const SALIDA = path.join(path.dirname(fileURLToPath(import.meta.url)), 'salida'), de = path.resolve(process.argv[2] || 'partes');
  const dirs = fs.readdirSync(de, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(de, d.name, 'parte.json'))).map((d) => path.join(de, d.name));
  const c = juntar(dirs.map((d) => JSON.parse(fs.readFileSync(path.join(d, 'parte.json'), 'utf8'))));
  fs.rmSync(SALIDA, { recursive: true, force: true }); fs.mkdirSync(SALIDA, { recursive: true });
  for (const d of dirs) for (const f of fs.readdirSync(d)) if (f !== 'parte.json') fs.copyFileSync(path.join(d, f), path.join(SALIDA, f));
  console.log('\n' + escribirInforme(SALIDA, c));
}
