/* Prueba con dobles de los Saludos grabados con la voz nivelada (apps-script/saludosgrabados.js; Juan, 27-nov-2026, «A», y neutral de
   base, 23-dic-2026: serena y cálida, pareja, sin picos ni gritos; la misma regla v_etiquetas de playbooks/alma.json),
   sin ElevenLabs ni Drive de verdad.
   1. Textos: cada saludo (con nombre y sin nombre) lleva como mucho una exclamación y solo al saludar: «¡Hola…!» o «¡Juan!».
   2. Tonos: ninguno baja de la estabilidad mínima (SG_ESTABLE_MIN_, al menos 0.5) ni sube del style máximo
      (SG_ESTILO_MAX_, como mucho 0.4); lo que de verdad va a ElevenLabs al grabar también.
   3. Regrabar: un archivo de una versión vieja se vuelve a grabar entero con la lista nueva, por vueltas, y guarda el nombre.
   4. Robot saludos_estado: dice cuántos clips tiene cada archivo y si está al día, sin audio.
   5. Sigo conectando (guardia 2-dic-2026): cuenta para la versión (3-dic-2026) y solo la recibe la app que la pide
      (conecta); una app de antes no la ve.
   6. «Te escucho» (Juan, 3-dic-2026): Alma ya escucha mientras conecta, así que ninguna frase grabada dice «conectando»,
      «un momentito», «dame un segundo» ni «espera»; todas invitan a hablar con un solo tono parejo.
   node .github/saludos-nivelados.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const JUAN = { email: 'juan@x', nombre: 'Juan Pérez', principal: true };

function caja(archivoInicial) {
  const red = [], props = { ELEVENLABS_KEY: 'k', SG_CARPETA_ID: 'c1' };
  const archivo = { nombre: 'saludos-juan.json', cont: archivoInicial || '{}', fecha: new Date(0) };
  archivo.getName = () => archivo.nombre;
  archivo.getBlob = () => ({ getDataAsString: () => archivo.cont });
  archivo.setContent = t => { archivo.cont = t; archivo.fecha = new Date(); };
  archivo.getLastUpdated = () => archivo.fecha;
  const iter = l => { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; };
  const carpeta = { getFilesByName: n => iter(n === archivo.nombre ? [archivo] : []), getFiles: () => iter([archivo]), createFile: () => archivo };
  const ctx = {
    console: { log() {}, error() {} }, JSON, Math, Date, Object, Array, String, Number, RegExp, encodeURIComponent,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    DriveApp: { getFolderById: () => carpeta, createFolder: () => carpeta },
    Utilities: { computeDigest: (a, t) => Array.from(crypto.createHash('md5').update(t).digest()).map(b => b > 127 ? b - 256 : b),
      DigestAlgorithm: { MD5: 1 }, Charset: { UTF_8: 1 }, base64Encode: b => Buffer.from(b).toString('base64') },
    uf_: (url, o) => { red.push({ url, cuerpo: JSON.parse(o.payload) }); return { getResponseCode: () => 200, getContentText: () => '', getBlob: () => ({ getBytes: () => Buffer.from('mp3') }) }; },
    vozVozId_: () => 'AlmaVoz0000000000001', vozWebAdmin_: s => s === 'juan' ? JUAN : null, VOZ_SIN_SESION_: 'sin sesión',
    candadoTomar_: () => () => {}
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'saludosgrabados.js'), 'utf8') +
    '\nthis.__ = { SG_SALUDOS_: SG_SALUDOS_, SG_TONOS_: SG_TONOS_, SG_ESTABLE_MIN_: typeof SG_ESTABLE_MIN_ === \'number\' ? SG_ESTABLE_MIN_ : 0.5, SG_ESTILO_MAX_: typeof SG_ESTILO_MAX_ === \'number\' ? SG_ESTILO_MAX_ : 0.4 };', ctx);
  return { ctx, red, archivo, v: ctx.__ };
}

/* Una exclamación como mucho, y solo al saludar: «¡Hola…!» o el nombre solo («¡Juan!»). */
function nivelado(t, nom) {
  const ab = (t.match(/¡/g) || []).length, ce = (t.match(/!/g) || []).length;
  if (!ab && !ce) return true;
  if (ab !== 1 || ce !== 1) return false;
  const m = t.match(/^¡([^!]*)!/); if (!m) return false;
  return /^Hola\b/.test(m[1]) || (nom && m[1] === nom);
}

/* 1 · Textos */
{ const b = caja(), malos = [];
  ['Juan', ''].forEach(nom => b.ctx.sgLista_(nom, true).forEach(s => { if (!nivelado(s.texto, nom)) malos.push(s.id + ' «' + s.texto + '»'); }));
  ok(!malos.length, '1 · cada saludo lleva como mucho una exclamación y solo al saludar (con y sin nombre)' + (malos.length ? ': ' + malos.join(' · ') : ''));
  ok(b.v.SG_SALUDOS_.length === 8 && b.ctx.sgLista_('Juan')[0].id === 'aviso', '1 · las 8 frases de «Te escucho» y el aviso primero');
  ok(!b.v.SG_SALUDOS_.some(x => /emocionad|jaja|\[/i.test(x[1])), '1 · sin «emocionada», risas ni etiquetas'); }

/* 2 · Tonos */
{ const b = caja(), T = b.v.SG_TONOS_;
  ok(b.v.SG_ESTABLE_MIN_ >= 0.5 && b.v.SG_ESTILO_MAX_ <= 0.4, '2 · la estabilidad mínima es al menos 0.5 y el style máximo como mucho 0.4');
  const malos = Object.keys(T).filter(k => !(T[k].stability >= b.v.SG_ESTABLE_MIN_ && T[k].style <= b.v.SG_ESTILO_MAX_));
  ok(!malos.length, '2 · ningún tono baja de stability ' + b.v.SG_ESTABLE_MIN_ + ' ni sube de style ' + b.v.SG_ESTILO_MAX_ + (malos.length ? ': ' + malos.join(', ') : ''));
  ok(T.aviso && T.escucha && b.v.SG_SALUDOS_.every(x => x[0] === 'escucha'), '2 · un solo tono parejo para las frases (escucha) y el del aviso'); }

/* 3 · Regrabar: un archivo viejo se graba entero de nuevo, por vueltas */
{ const viejo = JSON.stringify({ version: 'viejo1', clips: { aviso: 'x', s01: 'x' } });
  const b = caja(viejo); let r, vueltas = 0, tiene = [];
  do { r = b.ctx.saludosGrabadosApi_('juan', { version: r && r.version, tiene }); tiene = tiene.concat(r.clips.map(c => c.id)); vueltas++; } while (r.ok && !r.completo && vueltas < 10);
  ok(r.ok && r.completo && r.total === 10 && b.red.length === 10, '3 · la versión vieja se regraba entera: ' + b.red.length + ' de 10 en ' + vueltas + ' vueltas');
  ok(r.version !== 'viejo1' && JSON.parse(b.archivo.cont).nombre === 'Juan', '3 · el archivo queda con la versión nueva y el nombre de quien llama');
  const pico = b.red.filter(x => x.cuerpo.voice_settings.stability < b.v.SG_ESTABLE_MIN_ || x.cuerpo.voice_settings.style > b.v.SG_ESTILO_MAX_);
  ok(!pico.length, '3 · lo que va a ElevenLabs respeta la estabilidad mínima y el style máximo');
  const malos = b.red.filter(x => !nivelado(x.cuerpo.text, 'Juan'));
  ok(!malos.length, '3 · lo que se graba lleva como mucho una exclamación, al saludar' + (malos.length ? ': ' + malos.map(x => x.cuerpo.text).join(' · ') : ''));
  ok(b.red.every(x => /AlmaVoz0000000000001/.test(x.url) && !/\[/.test(x.cuerpo.text)), '3 · con la voz de Alma y sin etiquetas');

  /* 4 · Robot saludos_estado */
  const e = typeof b.ctx.sgEstado_ === 'function' ? b.ctx.sgEstado_() : { archivos: [] }, a = e.archivos[0];
  ok(e.ok && a && a.clips === 10 && a.total === 10 && a.al_dia === true && !/mp3|bXAz/.test(JSON.stringify(e)), '4 · saludos_estado: 10 de 10, al día y sin audio');
  const cc = caja(viejo).ctx, c = typeof cc.sgEstado_ === 'function' ? cc.sgEstado_().archivos[0] : {};
  ok(c.clips === 2 && c.al_dia === null, '4 · un archivo viejo sin nombre sale como «no se sabe» (al_dia null) hasta que la app lo pida'); }

/* 5 · Sigo conectando */
{ const b0 = caja(), v = b0.ctx.sgVersion_('Juan'), clips = {};
  b0.ctx.sgLista_('Juan', true).forEach(s => { clips[s.id] = 'eA=='; });
  const b = caja(JSON.stringify({ version: v, nombre: 'Juan', clips }));
  const tiene = Object.keys(clips).filter(id => id !== 'conecta');
  const viejaApp = b.ctx.saludosGrabadosApi_('juan', { version: v, tiene });
  ok(viejaApp.ok && viejaApp.completo && b.red.length === 0 && !viejaApp.clips.some(c => c.id === 'conecta'), '5 · una app de antes no recibe Sigo conectando (podría sonarla como saludo)');
  const nueva = b.ctx.saludosGrabadosApi_('juan', { version: v, tiene, conecta: true });
  ok(nueva.clips.length === 1 && nueva.clips[0].id === 'conecta' && b.red.length === 0, '5 · la app nueva la pide (conecta) y la recibe sin grabar otra vez');
  const otro = caja(); otro.ctx.SG_CONECTA_.texto = 'Otro texto, {n}.';
  ok(otro.ctx.sgVersion_('Juan') !== v, '5 · cambiar el texto de Sigo conectando cambia la versión (se vuelve a grabar)'); }

/* 6 · «Te escucho»: nada de esperas */
{ const b = caja(), espera = /conectand|conecto|momentito|un momento|segundit|un segundo|ratito|espera|instante|cargando/i;
  const malas = b.ctx.sgLista_('Juan', true).filter(s => s.id !== 'aviso' && espera.test(s.texto));
  ok(!malas.length, '6 · ninguna frase grabada pide esperar: Alma ya escucha (di «Sí, cuéntame»)' + (malas.length ? ': ' + malas.map(s => s.id + ' «' + s.texto + '»').join(' · ') : ''));
  ok(b.ctx.sgLista_('Juan', true).filter(s => s.id !== 'aviso').every(s => /escuch|cuént|dime/i.test(s.texto)), '6 · cada frase invita a hablar (escucho, cuéntame o dime)'); }

/* El robot llama a sgEstado_ */
{ const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  ok(/case 'saludos_estado': return json_\(sgEstado_\(\)\)/.test(cod), 'robot: saludos_estado en dsBotApi_'); }

process.exit(fallo);
