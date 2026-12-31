#!/usr/bin/env node
/* Valida prompts de foto-json: un objeto o una lista. Sale con 1 si falta algo. */
const fs = require('fs');
const PIDE = { '': ['purpose', 'photo_type', 'camera', 'composition', 'scene', 'light', 'color', 'realism', 'avoid'],
  camera: ['body', 'lens', 'aperture', 'shutter', 'iso'], composition: ['angle', 'framing', 'focus'], scene: ['place', 'details', 'imperfection'], light: ['source', 'direction', 'quality'] };
const PERSONA = ['role', 'age', 'skin', 'clothing', 'action', 'gaze'];
const PIEL = [['poros', /pore/i], ['brillo de grasa', /sheen|oil|specular|dewy/i], ['tono que varía', /uneven|redness|tone variation|varied tone/i]];
const vacio = v => v == null || v === '' || (Array.isArray(v) && !v.length);
function validar(p) {
  const e = [];
  for (const k in PIDE) for (const c of PIDE[k]) { const o = k ? p[k] || {} : p; if (vacio(o[c])) e.push('falta ' + (k ? k + '.' : '') + c); }
  (p.people || []).forEach((x, i) => PERSONA.forEach(c => { if (vacio(x[c])) e.push('falta people[' + i + '].' + c); }));
  if (!/\d+ ?mm/.test((p.camera || {}).lens || '')) e.push('camera.lens sin milímetros');
  if (!/text|sign|letter/i.test(JSON.stringify(p.avoid || ''))) e.push('avoid no prohíbe texto inventado');
  /* Receta de piel (piel.md): con gente, la foto pide piel de verdad y prohíbe el retoque. Una sola receta para fotos, videos y el motor. */
  if ((p.people || []).length) {
    const r = JSON.stringify(p.realism || ''), v = JSON.stringify(p.avoid || '');
    PIEL.forEach(x => { if (!x[1].test(r)) e.push('realism sin ' + x[0] + ': copia las cláusulas de piel.md (punto 4)'); });
    if (!/smooth|airbrush|plastic|waxy|beauty filter/i.test(v)) e.push('avoid no prohíbe el retoque de piel: copia la cláusula de piel.md (punto 4)');
  }
  const n = JSON.stringify(p).length; if (n > 4000) e.push('mide ' + n + ' letras: el tope del Hub es 4000');
  return e;
}
module.exports = { validar };
if (require.main === module) {
  const d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), L = Array.isArray(d) ? d : [d]; let mal = 0;
  L.forEach((x, i) => { const p = x.prompt || x, e = validar(p); if (e.length) { mal = 1; console.log((x.id || i) + ': ' + e.join(' · ')); } });
  const t = L.flatMap(x => ((x.prompt || x).people || []).map(y => y.skin)); if (t.length > 2 && new Set(t).size < 3) { mal = 1; console.log('la serie repite el mismo tono de piel'); }
  console.log(mal ? 'NO' : 'OK · ' + L.length); process.exit(mal);
}
