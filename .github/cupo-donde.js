/* Dónde corre lo de fondo y la reserva de huéspedes (Juan, 18-dic-2026; apps-script/cupodonde.js), con dobles y sin Google:
   1. la función única cupoDonde_: huéspedes siempre en Google; lo que tiene camino en GitHub se va a GitHub desde el 40 %
      (solo si su workflow dijo que tiene la llave); lo de fondo espera desde el 60 %; lo pedido, desde el 85 %; en el
      último 6 % solo huéspedes; CUPO_PAUSAR = 0 solo cuenta;
   2. cupoPermite_ le pregunta a ella (y nadie más decide con CUPO_PAUSAS_);
   3. la reserva de huéspedes en uf_: en el último 6 % solo salen huéspedes, WhatsApp y entrar, nada de una tarea de fondo
      aunque corra en el canal «Huéspedes», y la URL firmada de la voz sigue pasando;
   4. cada paso de procesarCola tiene su clase en CUPO_TAREAS_; uno de fondo o pedido fuera de la pausa pregunta adentro
      (cupoPermite_ o cupoDondeHoy_, en su cuerpo o en lo que llama directo) o dice «sin red»: una función de fondo nueva
      no se salta la función que decide;
   5. subir a KV por GitHub: el Hub dice «github» solo con la llave y el cupo alto, anota sin subir nada, y los filtros de
      .github/cupo_kv.py son los mismos del Hub;
   6. el aviso a Juan (isla) sale solo con la reserva en peligro y una vez al día.
   node .github/cupo-donde.js [carpeta apps-script]
   Decisión 130 (docs/decisiones/130-reserva-de-huespedes-y-fondo-en-github.md) */
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const TODO = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).map(f => ({ f, s: leer(f) }));
const cuerpo = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre.replace(/\$/g, '\\$') + '\\s*\\([^)]*\\)\\s*\\{[\\s\\S]*?\\n\\}').exec('\n' + src); return m ? m[0] : ''; };
const cuerpoDe = nombre => { for (const x of TODO) { const b = cuerpo(x.s, nombre); if (b) return b; } return ''; };

function caja(o) {
  o = o || {};
  const props = Object.assign({}, o.props || {}), cache = Object.assign({}, o.cache || {}), avisos = [], gh = [], fetches = [];
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, isNaN, Error,
    CFG: { TZ: 'America/Guatemala', HUB_URL: 'https://hub' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; },
      getAll: ks => { const r = {}; ks.forEach(k => { if (k in cache) r[k] = cache[k]; }); return r; }, putAll: m => Object.assign(cache, m) }) },
    Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) },
    UrlFetchApp: { fetch: (u) => { fetches.push(u); return { getResponseCode: () => 200, getContentText: () => '{}' }; }, fetchAll: l => l.map(() => ({ getResponseCode: () => 200 })) },
    agPrincipal_: () => ({ email: 'juan@x' }), avisoPoner_: (adm, tipo, d, id, op) => { avisos.push({ tipo, d, op }); return ''; },
    paraAlmaAvisoLlave_: () => 'COMPARTIDA', paraAlmaLlaveIgual_: (a, b) => a === b, paraAlmaGh_: (m, r, b) => { gh.push({ m, r, b }); return { code: r.indexOf('/compare/') >= 0 ? 200 : 204, json: { status: 'ahead' } }; },
    UNIR_DUENO_: 'dueno', PARA_ALMA_REPO_: 'dueno/Hub-Spacioam', ssAlma_: () => ({ getSheetByName: () => null }), hojaCrear_: () => null
  };
  vm.createContext(ctx);
  ['cupo.js', 'cupodonde.js'].concat(o.mas || []).forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  return { ctx, props, cache, avisos, gh, fetches, R: c => vm.runInContext(c, ctx) };
}

/* ── 1 · la función única ── */
const { R } = caja();
const D = s => R('cupoDonde_(' + JSON.stringify(s) + ')');
ok(D({ clase: 'huespedes', pct: 99, nivel: 'critico' }).donde === 'google' && D({ clase: 'huespedes', pct: 100, nivel: 'agotado' }).donde === 'google', '1 · responder a huéspedes corre siempre en Google, aun en el 99 % (la reserva es suya)');
ok(D({ clase: 'fondo', pct: 30, nivel: 'verde' }).donde === 'google', '1 · lo de fondo con el cupo bajo: en Google, como siempre');
ok(D({ clase: 'fondo', pct: 62, nivel: 'fondo' }).donde === 'espera', '1 · lo de fondo sin camino en GitHub espera desde el 60 % (como antes)');
ok(D({ clase: 'fondo', pct: 45, nivel: 'verde', github: true }).donde === 'github', '1 · con camino en GitHub, se va a GitHub desde el 40 %, antes de la pausa del 60 %');
ok(D({ clase: 'fondo', pct: 39, nivel: 'verde', github: true }).donde === 'google', '1 · por debajo del 40 %, aunque tenga camino, en Google');
ok(D({ clase: 'pedido', pct: 70, nivel: 'fondo', github: false }).donde === 'google' && D({ clase: 'pedido', pct: 86, nivel: 'critico' }).donde === 'espera', '1 · lo que Juan pidió: sigue en el 70 %, espera en crítico (Decisión 049)');
ok(D({ clase: 'pedido', pct: 86, nivel: 'critico', github: true }).donde === 'github', '1 · lo pedido con camino en GitHub no espera: va por GitHub');
ok(D({ clase: 'alma', pct: 88, nivel: 'critico' }).donde === 'google', '1 · la voz y el chat no se pausan antes de la reserva (Juan, 1-nov)');
let d = D({ clase: 'alma', pct: 95, nivel: 'critico' });
ok(d.donde === 'espera' && d.reserva && /huéspedes/.test(d.por), '1 · en el último 6 % solo huéspedes: lo demás espera y dice por qué');
ok(D({ clase: 'fondo', pct: 100, nivel: 'agotado', github: true }).donde === 'github', '1 · Google sin cupo: lo que tiene camino se va a GitHub');
ok(D({ clase: 'fondo', pct: 95, nivel: 'critico', pausar: false }).donde === 'google', '1 · CUPO_PAUSAR = 0: solo cuenta, nada se mueve');
ok(D({ clase: 'fondo', pct: 50, nivel: 'verde', github: true, umbralGithub: 60 }).donde === 'google' && D({ clase: 'alma', pct: 97, nivel: 'critico', reservaHuespedes: 0 }).donde === 'google', '1 · los umbrales se ajustan sin PR (CUPO_GITHUB_PCT, CUPO_RESERVA_HUESPEDES_PCT = 0 la apaga)');
ok(D({ clase: 'nada', pct: 62, nivel: 'fondo' }).donde === 'espera', '1 · una clase desconocida cuenta como fondo (nunca como huéspedes)');

/* ── 2 · cupoPermite_ le pregunta a la función única ── */
const CUPO = leer('cupo.js'), DONDE = leer('cupodonde.js');
ok(/cupoDonde_\(/.test(cuerpo(CUPO, 'cupoPermite_')), '2 · cupoPermite_ le pregunta a cupoDonde_');
const otros = TODO.filter(x => x.f !== 'cupo.js' && x.f !== 'cupodonde.js' && /CUPO_PAUSAS_/.test(x.s)).map(x => x.f);
ok(!otros.length, '2 · nadie más decide con la tabla de pausas (CUPO_PAUSAS_)' + (otros.length ? ': ' + otros.join(', ') : ''));
const nivelSuelto = TODO.filter(x => x.f !== 'cupo.js' && x.f !== 'cupodonde.js' && /cupoNivel_\(\)\.nivel\s*[!=]==?\s*'(fondo|critico|verde)'/.test(x.s)).map(x => x.f);
ok(!nivelSuelto.length, '2 · nadie decide con el nivel suelto (cupoNivel_().nivel === …): se pregunta a cupoPermite_ o cupoDondeHoy_' + (nivelSuelto.length ? ': ' + nivelSuelto.join(', ') : ''));
{
  const c = caja({ cache: { cupo_nivel: JSON.stringify({ pct: 62, nivel: 'fondo' }) } });
  ok(!c.R("cupoPermite_('fondo')") && c.R("cupoPermite_('pedido')") && c.R("cupoPermite_('huespedes')") && c.R("cupoPermite_('alma')"), '2 · en el 62 %: lo de fondo para, lo pedido, huéspedes y Alma siguen');
  const c2 = caja({ cache: { cupo_nivel: JSON.stringify({ pct: 95, nivel: 'critico' }) } });
  ok(!c2.R("cupoPermite_('pedido')") && c2.R("cupoPermite_('huespedes')") && c2.R("cupoPermite_('limpieza')"), '2 · en la reserva de huéspedes: lo pedido espera; huéspedes (y lo de CUPO_NUNCA_ al preguntar) sigue');
}

/* ── 3 · la reserva de huéspedes en uf_ ── */
{
  const c = caja({ cache: { cupo_nivel: JSON.stringify({ pct: 95, nivel: 'critico' }) } });
  const sale = (canal, fn, esencial) => { c.R("CUPO_RESERVA_MEMO_ = null; cupoFuncion_('" + fn + "')"); try { c.R("uf_('https://x', {}, '" + canal + "', " + !!esencial + ")"); return true; } catch (e) { return /reserva/.test(e.message) ? false : 'otro: ' + e.message; } };
  ok(sale('Huéspedes', 'procesarColaNucleo_') === true && sale('Huéspedes', 'webhook Hospitable') === true && sale('WhatsApp', 'doPost') === true && sale('Login', 'doPost') === true,
    '3 · en el 95 %: responder a huéspedes (la cola, el webhook, WhatsApp) y entrar salen');
  ok(sale('Voz', 'hub · vozWeb') === false && sale('Chat de Alma', 'opEnviar') === false && sale('Mejoras y fondo', 'microRevisar_') === false && sale('Epi', 'epiSnapSiToca_') === false,
    '3 · en el 95 %: la voz, el chat, lo de fondo y Epi esperan (el último 6 % es de huéspedes)');
  ok(sale('Huéspedes', 'promesasEscalar_') === false && sale('Huéspedes', 'promesasRevisar_') === false, '3 · una tarea de fondo no se cuela por el canal «Huéspedes»');
  ok(sale('Voz', 'vozUrlFirmada_', true) === true, '3 · la URL firmada de la voz pasa siempre (esencial, #737)');
  const c2 = caja({ cache: { cupo_nivel: JSON.stringify({ pct: 91, nivel: 'critico' }) } });
  let paso = true; try { c2.R("cupoFuncion_('hub · vozWeb'); uf_('https://x', {}, 'Voz')"); } catch (e) { paso = false; }
  ok(paso, '3 · en el 91 % la voz todavía sale (la reserva de huéspedes empieza en el 94 %)');
  const c3 = caja({ cache: { cupo_nivel: JSON.stringify({ pct: 95, nivel: 'critico' }) }, props: { CUPO_RESERVA_HUESPEDES_PCT: '0' } });
  paso = true; try { c3.R("cupoFuncion_('microRevisar_'); uf_('https://x', {}, 'Voz')"); } catch (e) { paso = !/huéspedes/.test(e.message); }
  ok(paso, '3 · CUPO_RESERVA_HUESPEDES_PCT = 0 la apaga');
  ok(/reservaHuespedes/.test(cuerpo(CUPO, 'cupoCalcular_')) && /reserva_huespedes_pct/.test(cuerpo(CUPO, 'cupoRobot_')), '3 · «Uso» y el robot cupo_top dicen si estamos en la reserva de huéspedes');
}

/* ── 4 · cada paso de procesarCola tiene su clase y nadie se salta la función que decide ── */
{
  const COD = leer('Código.js'), pc = cuerpo(COD, 'procesarCola');
  const ini = pc.indexOf("if (cupoPermite_('fondo')) {"), fin = ini >= 0 ? pc.indexOf('\n  }\n', ini) : -1;
  const pasos = [...pc.matchAll(/cupoFuncion_\('([^']+)'\)/g)].map(m => ({ n: m[1], dentro: m.index > ini && m.index < fin }));
  const { R: R2 } = caja(), T = R2('CUPO_TAREAS_'), CL = R2('CUPO_CLASES_');
  ok(ini > 0 && fin > ini && pasos.length >= 50, '4 · procesarCola: ' + pasos.length + ' pasos y su bloque de fondo');
  const sinClase = pasos.filter(p => !T[p.n] || CL.indexOf(T[p.n][0]) < 0).map(p => p.n);
  ok(!sinClase.length, '4 · cada paso de procesarCola tiene su clase en CUPO_TAREAS_ (cupodonde.js)' + (sinClase.length ? '. Falta: ' + sinClase.join(', ') + ' → agrégalo con huespedes · alma · pedido · fondo' : ''));
  const malDentro = pasos.filter(p => p.dentro && T[p.n] && T[p.n][0] !== 'fondo').map(p => p.n);
  ok(!malDentro.length, '4 · lo que está dentro de la pausa de fondo es de clase fondo' + (malDentro.length ? ': ' + malDentro.join(', ') : ''));
  const PREGUNTA = /cupoPermite_\(|cupoDondeHoy_\(|cupoDonde_\(/;
  const pregunta = n => { const b = cuerpoDe(n); if (PREGUNTA.test(b)) return true; return [...new Set([...b.matchAll(/\b([A-Za-z]\w*_)\(/g)].map(m => m[1]))].filter(x => x !== n).some(x => PREGUNTA.test(cuerpoDe(x))); };
  const preguntaEn = n => { const m = /^pregunta en (\w+)$/.exec(T[n][2] || ''); return !!m && PREGUNTA.test(cuerpoDe(m[1])); };
  const saltan = pasos.filter(p => !p.dentro && T[p.n] && T[p.n][0] === 'fondo' && T[p.n][2] !== 'sin red' && !preguntaEn(p.n) && !pregunta(p.n)).map(p => p.n);
  ok(!saltan.length, '4 · un paso de fondo fuera de la pausa pregunta adentro (cupoPermite_ o cupoDondeHoy_) o dice «sin red»' + (saltan.length ? '. Se la saltan: ' + saltan.join(', ') + ' → muévelo dentro de «if (cupoPermite_(\'fondo\'))» o pregúntale a cupoDondeHoy_' : ''));
  const sinRedConRed = Object.keys(T).filter(n => T[n][2] === 'sin red' && /\buf_\(|ufAll_\(|UrlFetchApp/.test(cuerpoDe(n))).map(n => n);
  ok(!sinRedConRed.length, '4 · lo que dice «sin red» no llama a internet en su cuerpo' + (sinRedConRed.length ? ': ' + sinRedConRed.join(', ') : ''));
  const huerfanas = Object.keys(T).filter(n => !cuerpoDe(n));
  ok(!huerfanas.length, '4 · cada tarea registrada existe' + (huerfanas.length ? ': ' + huerfanas.join(', ') : ''));
}

/* ── 5 · subir a KV por GitHub ── */
{
  const mas = ['publicarkv.js', 'publicarweb.js', 'publicarsolo.js'];
  const c = caja({ mas, cache: { cupo_nivel: JSON.stringify({ pct: 69, nivel: 'fondo' }) }, props: { PUBLICAR_KV_SHA: 'b'.repeat(40) } });
  let r = c.R("publicarKv_({ llave: 'COMPARTIDA', donde: 1, tiene_llave: false })");
  ok(r.ok && r.donde !== 'github', '5 · sin la llave de Cloudflare en GitHub, sube el Hub (aunque el cupo esté alto)');
  r = c.R("publicarKv_({ llave: 'COMPARTIDA', donde: 1, tiene_llave: true })");
  ok(r.ok && r.donde === 'github' && r.bueno === 'b'.repeat(40) && r.kv.cuenta && r.kv.espacio && r.tipos.html && !JSON.stringify(r).match(/CF|Bearer/), '5 · con la llave y el cupo en 69 %: sube GitHub; el Hub le da lo último publicado, la cuenta y los tipos (nunca una llave)');
  ok(c.R("publicarKv_({ llave: 'MAL', donde: 1, tiene_llave: true })").error === 'llave incorrecta', '5 · sin la llave compartida no contesta');
  c.gh.length = 0; c.fetches.length = 0;
  r = c.R("publicarKv_({ llave: 'COMPARTIDA', sha: '" + 'c'.repeat(40) + "', marcar_github: 1 })");
  ok(r.ok && r.marcado && c.props.PUBLICAR_KV_SHA === 'c'.repeat(40) && c.gh.length === 1 && !c.fetches.length, '5 · «GitHub ya subió»: el Hub solo anota el commit (una llamada, la comparación), sin subir nada');
  const cb = caja({ mas, cache: { cupo_nivel: JSON.stringify({ pct: 30, nivel: 'verde' }) } });
  ok(cb.R("publicarKv_({ llave: 'COMPARTIDA', donde: 1, tiene_llave: true })").donde === 'google', '5 · con el cupo bajo (30 %), sube el Hub como siempre');
  r = c.R("pubWebApi_({ llave: 'COMPARTIDA', donde: 1, tiene_llave: true })");
  ok(r.ok && r.donde === 'github' && r.apps.hola && r.apps.hola.v === 'hola1' && r.dueno, '5 · las web apps: el Hub dice «github» y da lo último publicado de cada una');
  r = c.R("pubWebApi_({ llave: 'COMPARTIDA', marcar: { hola: '" + 'd'.repeat(40) + "', mala: '" + 'e'.repeat(40) + "', epi: 'no-es-sha' } })");
  ok(r.ok && r.marcadas.join() === 'hola' && JSON.parse(c.props.PUBLICAR_WEB_SHAS).hola === 'd'.repeat(40), '5 · anotar lo que GitHub subió: solo apps conocidas y commits de verdad');
  /* pubSoloRevisar_: con GitHub listo no sube las web apps; con el aviso de una app, se lo pide a GitHub en una llamada. */
  const SOLO = leer('publicarsolo.js');
  ok(/cupoDondeHoy_\('pubWebRevisar_'\)/.test(cuerpo(SOLO, 'pubSoloRevisar_')) && /pubWebDespachar_\(/.test(cuerpo(SOLO, 'pubSoloRevisar_')), '5 · pubSoloRevisar_ pregunta a cupoDondeHoy_ antes de subir las web apps');
  /* Los filtros de lo servido: los de Python son los del Hub. */
  const RUTAS = ['alma/inicio.html', 'js/sa-nav.js', 'apps-script/x.js', 'docs/y.html', '.well-known/apple-app-site-association', '.clasp.json', '.claude/a.json',
    'README.md', 'img/a.PNG', 'fuentes/a.woff2', 'node_modules/x.js', 'kits/a.json', 'tools/b.js', 'a.jsx', 'b.mp3', 'c.pdf', 'app.build.v', 'specs/x.html', 'trabajos/a.js'];
  const tipos = c.R('PUBLICAR_KV_TIPOS_');
  const py = spawnSync('python3', ['-I', path.join(__dirname, 'cupo_kv.py'), 'probar'], { input: RUTAS.join('\n'), env: Object.assign({}, process.env, { KV_TIPOS: JSON.stringify(tipos) }), encoding: 'utf8' });
  const filas = (py.stdout || '').trim().split('\n').map(l => l.split('\t'));
  const distintos = RUTAS.filter((f, i) => !filas[i] || filas[i][1] !== (c.R('publicarKvServido_(' + JSON.stringify(f) + ')') ? '1' : '0') || filas[i][2] !== (c.R('pubWebServido_(' + JSON.stringify(f) + ')') ? '1' : '0'));
  ok(py.status === 0 && filas.length === RUTAS.length && !distintos.length, '5 · .github/cupo_kv.py sube lo mismo que el Hub (publicarKvServido_ y pubWebServido_)' + (distintos.length ? ': distintos ' + distintos.join(', ') : '') + (py.stderr ? ' ' + py.stderr.slice(0, 200) : ''));
  const W = fs.readFileSync(path.join(__dirname, 'workflows', 'publicar-web.yml'), 'utf8'), P = fs.readFileSync(path.join(__dirname, 'workflows', 'publicar-paginas.yml'), 'utf8');
  ok(/cupo_kv\.py web/.test(W) && /publicar-web/.test(W) && /secrets\.CLOUDFLARE_KV_TOKEN/.test(W) && /secrets\.CLOUDFLARE_KV_TOKEN/.test(P), '5 · los workflows existen y la llave de Cloudflare viene de los secretos de GitHub');
  ok(!/[0-9a-f]{20,}/i.test(fs.readFileSync(path.join(__dirname, 'cupo_kv.py'), 'utf8')), '5 · cupo_kv.py no trae cuentas ni llaves escritas (las da el Hub o los secretos)');
}

/* ── 6 · el aviso a Juan (isla) ── */
{
  const c = caja();
  const av = o => c.R('cupoHuespedesAvisar_(' + JSON.stringify(o) + ')');
  ok(!av({ pct: 69, nivel: 'fondo', alcanza: true, proyeccion: 50 }) && !c.avisos.length, '6 · con el cupo en 69 % y alcanzando, no hay aviso');
  ok(av({ pct: 90, nivel: 'critico', alcanza: true, proyeccion: 60 }) && c.avisos.length === 1 && c.avisos[0].tipo === 'cupo_huespedes' && c.avisos[0].op.nivel === 1, '6 · a 4 puntos de la reserva: un aviso que pide algo (cupo_huespedes)');
  ok(!av({ pct: 96, nivel: 'critico', alcanza: false, proyeccion: 120 }) && c.avisos.length === 1, '6 · uno al día como mucho');
  const c2 = caja();
  ok(c2.R("cupoHuespedesAvisar_({ pct: 70, nivel: 'fondo', alcanza: false, proyeccion: 96, horaAgotado: '20:11' })") && c2.avisos[0].d.hora === '20:11', '6 · si a este ritmo se llega hoy, también avisa, con la hora');
  ok(!caja().R("cupoHuespedesAvisar_({ pct: 100, nivel: 'agotado' })"), '6 · con Google ya cortado no repite (ese aviso ya lo da cupoAgotadoMarcar_)');
  const M = leer('mensajes.js');
  ok(/cupo_huespedes:\s*\[/.test(M), '6 · cupo_huespedes pide algo en la isla (MENSAJE_ACCION_, Decisión 117)');
  ok(/cupoHuespedesAvisar_\(o\)/.test(cuerpo(CUPO, 'cupoNivel_')), '6 · cupoNivel_ lo revisa al recalcular el nivel');
}
ok(/Decisión 130 \(docs\/decisiones\/130-/.test(DONDE), 'la decisión queda en el código (Decisión 130)');
process.exit(fallo);
