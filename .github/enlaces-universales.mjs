/* ENLACES UNIVERSALES (Juan, 5-dic-2026): un enlace https://hub.spacioam.com/alma/… tocado en Mensajes, WhatsApp, Mail o
   Notas abre la app de Alma en esa página, no Safari. iOS lo decide con /.well-known/apple-app-site-association del Hub
   (este repo) y el permiso applinks:hub.spacioam.com de la app (alma-app: project.yml y EnlaceUniversalReglas.swift).
   Revisa que:
   1. el archivo es JSON válido, sin extensión, con «applinks» (el appID de la app y solo /alma/* y la Sala /sala/*: no todo
      el sitio, hola, login, kindle y lo demás siguen en Safari) y «appclips» (el App Clip de la Sala, Juan 15-dic-2026: quien
      no tiene la app ve la tarjeta «Abrir» de Apple; alma-app: AlmaClip y ClipReglas.swift);
   2. _config.yml publica .well-known en GitHub Pages (Jekyll se salta las carpetas que empiezan con punto);
   3. el Worker del KV (infra/cloudflare/hub-spacioam-kv.js, decisión 006) lo sirve tal cual: 200, JSON y sin redirigir
      (iOS no sigue redirecciones para este archivo).
   node .github/enlaces-universales.mjs */
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const RUTA = '.well-known/apple-app-site-association';
const APP_ID = 'P873UDT96V.com.spacioam.alma';
const CLIP_ID = APP_ID + '.Clip';   // el App Clip de la Sala (alma-app: ClipReglas.bundleClip, project.yml AlmaClip)
const abreApp = (r) => r.startsWith('/alma/') || r === '/sala' || r.startsWith('/sala/');   // solo /alma/… y la Sala
let fallo = 0;
const ok = (c, m) => { console.log((c ? '✓ ' : '::error::') + m); if (!c) fallo = 1; };

// 1. El archivo
const f = path.join(raiz, RUTA);
let txt = '', aasa = null;
try { txt = fs.readFileSync(f, 'utf8'); aasa = JSON.parse(txt); } catch (e) { ok(false, RUTA + ' existe y es JSON válido (' + e.message + ')'); }
if (aasa) {
  ok(true, RUTA + ' es JSON válido');
  ok(JSON.stringify(Object.keys(aasa)) === '["applinks","appclips"]', 'solo trae «applinks» y «appclips» (nada de webcredentials ni activitycontinuation)');
  ok(JSON.stringify(aasa.appclips) === JSON.stringify({ apps: [CLIP_ID] }), 'appclips trae solo el App Clip de la Sala (' + CLIP_ID + ')');
  const det = (aasa.applinks && aasa.applinks.details) || [];
  ok(Array.isArray(det) && det.length === 1, 'un solo bloque en applinks.details');
  const d = det[0] || {};
  ok(JSON.stringify(d.appIDs) === JSON.stringify([APP_ID]), 'el appID es ' + APP_ID + ' (equipo y bundle de la app de Alma)');
  ok(!('paths' in d) && !('appID' in d), 'sin el formato viejo («paths», «appID»): solo components');
  const comps = Array.isArray(d.components) ? d.components : [];
  ok(comps.length > 0, 'trae components');
  for (const c of comps) {
    const ruta = String((c && c['/']) || '');
    ok(abreApp(ruta) && !c.exclude,
      'components solo abre /alma/… y /sala (' + (ruta || 'sin «/»') + '): el resto del sitio sigue en Safari');
  }
  ok(comps.some(c => c && c['/'] === '/alma/*' && !c['?'] && !c['#']), '/alma/* entero, con cualquier ?prueba= (la Prueba guiada)');
  ok(['/sala', '/sala/*'].every(r => comps.some(c => c && c['/'] === r && !c['?'])), '/sala y /sala/* con cualquier ?s= (la Sala abre la app si está instalada)');
}

// 2. GitHub Pages (respaldo): Jekyll publica .well-known
const cfg = fs.existsSync(path.join(raiz, '_config.yml')) ? fs.readFileSync(path.join(raiz, '_config.yml'), 'utf8') : '';
ok(/^include:\s*\n(\s+-\s*.*\n)*?\s+-\s*["']?\.well-known["']?\s*$/m.test(cfg), '_config.yml incluye .well-known (si no, Jekyll de GitHub Pages no lo publica)');

// 3. El Worker del KV lo sirve tal cual
const w = (await import(pathToFileURL(path.join(raiz, 'infra', 'cloudflare', 'hub-spacioam-kv.js')).href)).default;
const KV = { ['h1:/' + RUTA]: { v: txt || '{}', ct: 'application/json' }, 'h1:/404.html': { v: 'no', ct: 'text/html; charset=utf-8' } };
const env = { P: { getWithMetadata: async (k) => (k in KV ? { value: new TextEncoder().encode(KV[k].v).buffer, metadata: { ct: KV[k].ct } } : null) } };
const r = await w.fetch(new Request('https://hub.spacioam.com/' + RUTA), env);
ok(r.status === 200, 'el Worker lo sirve con 200 y sin redirigir (dio ' + r.status + (r.headers.get('location') ? ' → ' + r.headers.get('location') : '') + ')');
ok((r.headers.get('content-type') || '').startsWith('application/json'), 'como application/json (súbelo al KV con metadata ct application/json)');
if (r.status === 200) ok((await r.text()) === txt, 'el mismo archivo del repo');
process.exit(fallo);
