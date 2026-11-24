/* Compuerta de calidad de la voz híbrida (#1012, T3). Se corre el 30-nov (créditos renovados), una vez, con el tope que
   fijó Juan: 25 000 créditos de ElevenLabs (el Hub tampoco deja pasar de ahí: VH_COMPUERTA_TOPE_ en vozhibrida.js).
   Qué hace, por cada pregunta real de docs/voz-hibrida/compuerta-preguntas.json (el texto lo lee el Hub en ElevenLabs):
     · la cascada contesta (solo lee: la respuesta rápida en especulativo; lo que pide hacer solo se enruta, nunca se ejecuta);
     · el juez (modelo rápido) la compara con lo que dijo el agente en esa llamada: mejor · igual · peor;
     · con --voz, además pide su audio con la voz de Alma (gasta letras: 0,5 créditos por letra) para la prueba ciega.
   Pasa si ninguna sale peor y no se cortó por el tope. La llave del robot va en la variable ROBOT_TOKEN (nunca en el repo).
     ROBOT_TOKEN=… node tools/compuerta-voz.js --prueba     sin voz y sin gastar créditos (se puede antes del 30-nov)
     ROBOT_TOKEN=… node tools/compuerta-voz.js --voz        el 30-nov: con voz, tope 25 000
   Opcional: --tope 10000 (solo para bajarlo), --solo p01,p05. Sale con 0 si pasa y 1 si no. */
const fs = require('fs'), path = require('path');
const HUB = process.env.HUB_EXEC || 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';
const TOPE = 25000;
const args = process.argv.slice(2), tiene = k => args.includes(k), valor = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const token = process.env.ROBOT_TOKEN;
if (!token) { console.error('Falta ROBOT_TOKEN (la llave del robot del Hub; nunca en el repo).'); process.exit(2); }
const voz = tiene('--voz'), prueba = tiene('--prueba') || !voz;
const tope = Math.min(TOPE, Number(valor('--tope')) || TOPE);
const conjunto = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'voz-hibrida', 'compuerta-preguntas.json'), 'utf8'));
const solo = (valor('--solo') || '').split(',').filter(Boolean);
const preguntas = conjunto.preguntas.filter(q => !solo.length || solo.includes(q.id));

async function robot(cuerpo) {
  const r = await fetch(HUB, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(Object.assign({ dsBot: 1, token }, cuerpo)), redirect: 'follow' });
  return r.json();
}

(async () => {
  const todos = [];
  let gastado = 0, corte = '';
  for (let i = 0; i < preguntas.length && !corte; i += 6) {
    const lote = preguntas.slice(i, i + 6);
    const r = await robot({ action: 'voz_compuerta', preguntas: lote, voz, prueba, tope });
    if (!r.ok) { console.error('El Hub no la corrió: ' + (r.error || JSON.stringify(r).slice(0, 200))); process.exit(1); }
    gastado = r.creditos_hoy || 0; corte = r.corte || '';
    for (const x of r.resultados) {
      todos.push(x);
      console.log([x.id, x.tipo, x.camino, (x.juez || {}).veredicto || '-', 'cascada ' + x.cascada_s + ' s', 'agente ' + (x.agente_s != null ? x.agente_s.toFixed(1) + ' s' : '-'), (x.juez || {}).razon || ''].join(' · '));
    }
    if (gastado >= tope) corte = corte || 'tope';
  }
  const peores = todos.filter(x => x.juez && x.juez.veredicto === 'peor').length;
  const caminoMal = todos.filter(x => (x.tipo === 'hacer' && x.camino !== 'hacer') || (x.tipo === 'completo' && x.camino === 'rapida')).length;
  const pasa = !corte && todos.length === preguntas.length && peores === 0 && caminoMal === 0;
  console.log('\nResultado: ' + (pasa ? 'PASA' : 'NO PASA') + ' · ' + todos.length + ' preguntas · peores: ' + peores + ' · camino equivocado: ' + caminoMal +
    ' · créditos de la compuerta hoy: ' + gastado + ' de ' + tope + (corte ? ' · se cortó: ' + corte : '') + (prueba ? ' · (prueba, sin voz)' : ''));
  console.log('Siguiente paso si pasa: VOZ_HIBRIDA_ON = principal (robot o Propiedades del script).');
  process.exit(pasa ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
