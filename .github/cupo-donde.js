/* Dónde corre lo de fondo y la reserva de cupo para huéspedes (Juan, 18-dic-2026; apps-script/cupodonde.js), con dobles y sin Google:
   1. la función única cupoDonde_: huéspedes, la voz y el chat siempre en Google; lo que tiene camino en GitHub se va a GitHub
      desde el 40 % (solo si GitHub está listo); lo de fondo espera desde el 60 %; lo pedido, desde el 85 %; desde el 94 %
      (reserva de cupo para huéspedes) esperan lo de fondo y lo pedido; CUPO_PAUSAR = 0 solo cuenta;
   2. cupoPermite_ siempre le pregunta a ella (y nadie más decide con CUPO_PAUSAS_, el nivel suelto ni la cuenta de la
      reserva); iaErrorCupo_ reconoce las tres reservas;
   3. la reserva de cupo para huéspedes en uf_: desde el 94 % se paran lo de fondo, lo pedido y el Modo inicio (también una tarea de
      fondo en el canal «Huéspedes»); huéspedes, WhatsApp, entrar, la voz, el chat, Epi, Hola y las otras apps siguen; la
      propiedad va de 0 a 20; el respaldo de la bandeja corre la mitad de seguido;
   4. cada paso de procesarCola tiene su clase en CUPO_TAREAS_; uno de fondo o pedido fuera de la pausa pregunta adentro
      (cupoPermite_ o cupoDondeHoy_, en su cuerpo o en lo que llama directo) o dice «sin red»: una función de fondo nueva
      no se salta la función que decide;
   5. subir a KV por GitHub: al workflow se le deja probar con la llave y el cupo alto; el Hub le deja el trabajo solo tras una
      subida buena; los fallos vuelven a Google y, a los 2 seguidos, avisan; la llave de Cloudflare solo en el paso que la usa;
      los filtros de .github/cupo_kv.py son los mismos del Hub;
   6. el aviso a Juan (isla, nivel 2) sale desde cupoAvisarSiToca_, solo con la reserva en peligro, una vez al día y se marca
      solo si salió.
   node .github/cupo-donde.js [carpeta apps-script]
   Decisión 133 (docs/decisiones/133-reserva-de-huespedes-y-fondo-en-github.md) */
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
    pendAvisar_: (adm, texto) => { avisos.push({ tipo: 'notificacion', texto }); }, pushA_: () => {},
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
ok(D({ clase: 'alma', pct: 88, nivel: 'critico' }).donde === 'google' && D({ clase: 'alma', pct: 95, nivel: 'critico' }).donde === 'google', '1 · la voz y el chat no se pausan, tampoco en la reserva de cupo para huéspedes (Juan, 1-nov)');
let d = D({ clase: 'pedido', pct: 95, nivel: 'critico' });
ok(d.donde === 'espera' && d.reserva && /huéspedes/.test(d.por) && D({ clase: 'fondo', pct: 95, nivel: 'critico' }).donde === 'espera', '1 · desde el 94 % lo de fondo y lo pedido esperan y dicen por qué');
ok(D({ clase: 'fondo', pct: 100, nivel: 'agotado', github: true }).donde === 'github', '1 · Google sin cupo: lo que tiene camino se va a GitHub');
ok(D({ clase: 'fondo', pct: 95, nivel: 'critico', pausar: false }).donde === 'google', '1 · CUPO_PAUSAR = 0: solo cuenta, nada se mueve');
ok(D({ clase: 'fondo', pct: 50, nivel: 'verde', github: true, umbralGithub: 60 }).donde === 'google' && D({ clase: 'pedido', pct: 95, nivel: 'fondo', reservaHuespedes: 0 }).donde === 'google', '1 · los umbrales se ajustan sin PR (CUPO_GITHUB_PCT, CUPO_RESERVA_HUESPEDES_PCT = 0 la apaga)');
ok(D({ clase: 'nada', pct: 62, nivel: 'fondo' }).donde === 'espera', '1 · una clase desconocida cuenta como fondo (nunca como huéspedes)');

/* ── 2 · cupoPermite_ le pregunta a la función única ── */
const CUPO = leer('cupo.js'), DONDE = leer('cupodonde.js');
ok(/cupoDonde_\(/.test(cuerpo(CUPO, 'cupoPermite_')), '2 · cupoPermite_ le pregunta a cupoDonde_');
const otros = TODO.filter(x => x.f !== 'cupo.js' && x.f !== 'cupodonde.js' && /CUPO_PAUSAS_/.test(x.s)).map(x => x.f);
ok(!otros.length, '2 · nadie más decide con la tabla de pausas (CUPO_PAUSAS_)' + (otros.length ? ': ' + otros.join(', ') : ''));
const nivelSuelto = TODO.filter(x => x.f !== 'cupo.js' && x.f !== 'cupodonde.js' && /\.nivel\s*[!=]==?\s*'(fondo|critico|agotado|verde)'/.test(x.s)).map(x => x.f);
ok(!nivelSuelto.length, '2 · nadie decide con el nivel suelto (x.nivel === \'fondo\'…) fuera de cupo.js y cupodonde.js' + (nivelSuelto.length ? ': ' + nivelSuelto.join(', ') + ' → pregúntale a cupoPermite_, cupoDondeHoy_ o cupoEsAgotado_' : ''));
const sinDesde = s => s.replace(cuerpo(s, 'cupoReservaHuespedesDesde_'), '');
const cuentaSuelta = TODO.filter(x => /\b100\s*-\s*(res|resH|pctH|cupoReservaHuespedesPct_\(\))\b/.test(x.f === 'cupodonde.js' ? sinDesde(x.s) : x.s)).map(x => x.f);
ok(!cuentaSuelta.length, '2 · la cuenta de la reserva de cupo para huéspedes (100 - …) vive solo en cupoReservaHuespedesDesde_' + (cuentaSuelta.length ? ': ' + cuentaSuelta.join(', ') + ' → usa cupoEnReservaHuespedes_(pct) o cupoReservaHuespedesDesde_(res)' : ''));
ok(!/CUPO_PAUSAS_\[que\]/.test(cuerpo(CUPO, 'cupoPermite_')), '2 · cupoPermite_ siempre le pregunta a cupoDonde_ (sin atajos antes)');
{
  const c = caja({ cache: { cupo_nivel: JSON.stringify({ pct: 62, nivel: 'fondo' }) } });
  ok(!c.R("cupoPermite_('fondo')") && c.R("cupoPermite_('pedido')") && c.R("cupoPermite_('huespedes')") && c.R("cupoPermite_('alma')"), '2 · en el 62 %: lo de fondo para, lo pedido, huéspedes y Alma siguen');
  const c2 = caja({ cache: { cupo_nivel: JSON.stringify({ pct: 95, nivel: 'critico' }) } });
  ok(!c2.R("cupoPermite_('fondo')") && !c2.R("cupoPermite_('pedido')") && c2.R("cupoPermite_('alma')") && c2.R("cupoPermite_('huespedes')") && c2.R("cupoPermite_('limpieza')") && c2.R("cupoPermite_('voz')"),
    '2 · en el 95 %: lo de fondo y lo pedido esperan; Alma, huéspedes, limpieza y lo que no es una clase siguen');
  const IA = TODO.find(x => x.f === 'ia.js'); c2.R(cuerpo(IA ? IA.s : '', 'iaErrorCupo_'));
  ok(IA && ['CUPO_RESERVA_ERROR_', 'CUPO_RESERVA_VOZ_ERROR_', 'CUPO_RESERVA_HUESPEDES_ERROR_'].every(k => c2.R('iaErrorCupo_(new Error(' + k + '))')) && !c2.R("iaErrorCupo_(new Error('otra cosa'))"),
    '2 · iaErrorCupo_ (ia.js) reconoce las tres reservas: la de entrar, la de la voz y la de huéspedes');
}

/* ── 3 · la reserva de cupo para huéspedes en uf_ ── */
{
  const c = caja({ cache: { cupo_nivel: JSON.stringify({ pct: 95, nivel: 'critico' }) } });
  const sale = (canal, fn, esencial) => { c.R("CUPO_RESERVA_MEMO_ = null; cupoFuncion_('" + fn + "')"); try { c.R("uf_('https://x', {}, '" + canal + "', " + !!esencial + ")"); return true; } catch (e) { return /reserva/.test(e.message) ? false : 'otro: ' + e.message; } };
  ok(sale('Huéspedes', 'procesarColaNucleo_') === true && sale('Huéspedes', 'webhook Hospitable') === true && sale('WhatsApp', 'doPost') === true && sale('Login', 'doPost') === true && sale('Huéspedes', 'promesasEscalar_') === true,
    '3 · en el 95 %: responder a huéspedes (la cola, el webhook, WhatsApp, escalar promesas) y entrar salen');
  ok(sale('Voz', 'hub · vozWeb') === true && sale('Chat de Alma', 'opEnviar') === true && sale('Epi', 'epi') === true && sale('Hola', 'hub · hola') === true && sale('Otras apps', 'cupoApps_') === true && sale('Huéspedes', 'limpiezas') === true,
    '3 · en el 95 %: la voz, el chat, Epi, Hola, la lectura de las otras apps y la limpieza siguen (1-nov, CUPO_NUNCA_, #836)');
  ok(sale('Mejoras y fondo', 'microRevisar_') === false && sale('Modo inicio', 'hub · pendientes') === false && sale('Huéspedes', 'promesasRevisar_') === false && sale('Chat de Alma', 'paraAlmaRevisar_') === false,
    '3 · en el 95 %: lo de fondo, el Modo inicio y lo pedido esperan, también una tarea de fondo en el canal «Huéspedes»');
  ok(sale('Voz', 'vozUrlFirmada_', true) === true, '3 · la URL firmada de la voz pasa siempre (esencial, #737)');
  const DEJA = c.R('CUPO_HUESPEDES_DEJA_'), PARA = c.R('CUPO_HUESPEDES_PARA_'), falta = c.R('CUPO_VOZ_DEJA_.concat(CUPO_NUNCA_)').filter(x => DEJA.indexOf(x) < 0);
  ok(!falta.length && !PARA.some(x => DEJA.indexOf(x) >= 0), '3 · CUPO_HUESPEDES_DEJA_ tiene todo CUPO_VOZ_DEJA_ y CUPO_NUNCA_, y nada de lo que se para' + (falta.length ? ': falta ' + falta.join(', ') : ''));
  const c98 = caja({ cache: { cupo_nivel: JSON.stringify({ pct: 98, nivel: 'critico' }) } });
  const sale98 = (canal, fn) => { c98.R("CUPO_RESERVA_MEMO_ = null; cupoFuncion_('" + fn + "')"); try { c98.R("uf_('https://x', {}, '" + canal + "')"); return true; } catch (e) { return false; } };
  ok(sale98('Voz', 'hub · vozWeb') && sale98('Huéspedes', 'procesarColaNucleo_') && !sale98('Huéspedes', 'sincronizarInbox_'), '3 · en el 98 % (reserva de la voz) la voz y huéspedes siguen y el respaldo de la bandeja se para');
  const c2 = caja({ cache: { cupo_nivel: JSON.stringify({ pct: 91, nivel: 'critico' }) } });
  let paso = true; try { c2.R("cupoFuncion_('paraAlmaRevisar_'); uf_('https://x', {}, 'Chat de Alma')"); } catch (e) { paso = false; }
  ok(paso, '3 · en el 91 % lo pedido todavía sale (la reserva de cupo para huéspedes empieza en el 94 %)');
  const c3 = caja({ cache: { cupo_nivel: JSON.stringify({ pct: 95, nivel: 'critico' }) }, props: { CUPO_RESERVA_HUESPEDES_PCT: '0' } });
  paso = true; try { c3.R("cupoFuncion_('paraAlmaRevisar_'); uf_('https://x', {}, 'Chat de Alma')"); } catch (e) { paso = !/huéspedes/.test(e.message); }
  ok(paso, '3 · CUPO_RESERVA_HUESPEDES_PCT = 0 la apaga');
  const pctCon = v => caja({ props: { CUPO_RESERVA_HUESPEDES_PCT: v } }).R('cupoReservaHuespedesPct_()');
  ok(pctCon('10') === 10 && pctCon('20') === 20 && pctCon('50') === 6 && pctCon('-3') === 6 && pctCon('x') === 6 && pctCon('0') === 0, '3 · CUPO_RESERVA_HUESPEDES_PCT va de 0 a 20; fuera de eso, el 6 de fábrica');
  ok(c.R("CUPO_RESERVA_MEMO_ = null; cupoRespaldoMin_()") === 2 * c.R("cupoIntervalo_('CUPO_RESPALDO_MIN')") && caja().R('cupoRespaldoMin_()') === caja().R("cupoIntervalo_('CUPO_RESPALDO_MIN')")
    && /cupoRespaldoMin_\(\)/.test(cuerpo(leer('Código.js'), 'sincronizarInbox_')), '3 · en la reserva de cupo para huéspedes el respaldo de la bandeja corre la mitad de seguido (sincronizarInbox_)');
  const cv = caja({ cache: { cupo_nivel_ult: JSON.stringify({ nivel: 'critico', pct: 95 }) } });
  ok(cv.R('cupoRespaldoMin_()') === 2 * cv.R("cupoIntervalo_('CUPO_RESPALDO_MIN')"), '3 · con la caché del nivel vencida (solo el último conocido) el respaldo igual sabe que está en la reserva');
  ok(/reservaHuespedes/.test(cuerpo(CUPO, 'cupoCalcular_')) && /reserva_huespedes_pct/.test(cuerpo(CUPO, 'cupoRobot_')), '3 · «Uso» y el robot cupo_top dicen si estamos en la reserva de cupo para huéspedes');
  ok(/reservaDuraH/.test(cuerpo(CUPO, 'cupoCalcular_')) && /la reserva[^']*dura/.test(cuerpo(CUPO, 'cupoUso_')) && /la reserva dura/.test(cuerpo(CUPO, 'cupoRobot_')), '3 · «Uso» y cupo_top dicen «a este ritmo la reserva dura X h»');
  /* cupoApps_: si una app no contesta, su última lectura buena; y cada app recibe el nivel del Hub. */
  const ca = caja({ cache: { cupo_apps_bueno: JSON.stringify({ porApp: { hola: { '1700000000000': 40 } } }), cupo_nivel_ult: JSON.stringify({ nivel: 'critico', pct: 95, reserva_huespedes: true }) } });
  let cargas = [];
  Object.assign(ca.ctx, { llaveRobot_: () => 'R', ACCESOS_APPS_: { hola: () => 'h', epi: () => 'e', grow: () => 'g', docs: () => 'd', mi: () => 'm' } });
  ca.ctx.UrlFetchApp.fetchAll = l => { cargas = l.map(x => JSON.parse(x.payload)); return l.map(() => ({ getResponseCode: () => 500, getContentText: () => '' })); };
  const A = ca.R('cupoApps_()');
  ok(A.horas['1700000000000'] && A.horas['1700000000000']['App Hola'] === 40 && A.sinDatos.length === 5 && cargas[0].hub && cargas[0].hub.reserva_huespedes === true && cargas[0].hub.nivel === 'critico',
    '3 · si una app no contesta se usa su última lectura buena (no un nivel vacío 60 min), y cada app recibe { nivel, reserva_huespedes } del Hub');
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
  const hoy = (t) => { c.R('CUPO_PROPS_ = null'); return c.R("cupoDondeHoy_('" + (t || 'publicarKv_') + "')").donde; };
  let r = c.R("publicarKv_({ llave: 'COMPARTIDA', donde: 1, tiene_llave: false })");
  ok(r.ok && r.donde !== 'github', '5 · sin la llave de Cloudflare en GitHub, sube el Hub (aunque el cupo esté alto)');
  r = c.R("publicarKv_({ llave: 'COMPARTIDA', donde: 1, tiene_llave: true })");
  ok(r.ok && r.donde === 'github' && r.bueno === 'b'.repeat(40) && r.kv.cuenta && r.kv.espacio && r.tipos.html && !JSON.stringify(r).match(/CF|Bearer/), '5 · con la llave y el cupo en 69 %: el workflow prueba; el Hub le da lo último publicado, la cuenta y los tipos (nunca una llave)');
  ok(hoy() !== 'github', '5 · tener la llave no basta: el Hub no le deja el trabajo a GitHub hasta una subida que salió bien');
  ok(c.R("publicarKv_({ llave: 'MAL', donde: 1, tiene_llave: true })").error === 'llave incorrecta', '5 · sin la llave compartida no contesta');
  c.R("publicarKv_({ llave: 'COMPARTIDA', sha: '" + 'f'.repeat(40) + "', marcar_github: 1, sin_probar: 1 })");
  ok(hoy() !== 'github', '5 · «nada que subir» sin la llave confirmada anota el commit pero no da a GitHub por listo');
  c.gh.length = 0; c.fetches.length = 0;
  r = c.R("publicarKv_({ llave: 'COMPARTIDA', sha: '" + 'c'.repeat(40) + "', marcar_github: 1 })");
  ok(r.ok && r.marcado && c.props.PUBLICAR_KV_SHA === 'c'.repeat(40) && c.gh.length === 1 && !c.fetches.length, '5 · «GitHub ya subió»: el Hub solo anota el commit (una llamada, la comparación), sin subir nada');
  ok(hoy() === 'github' && hoy('pubWebRevisar_') !== 'github', '5 · tras una subida buena de las páginas, GitHub está listo para las páginas (kv_hub), no para las web apps (kv_web): cada camino lleva su estado');
  const est = JSON.parse(c.props.CUPO_GITHUB_KV_HUB); est.ok_t = Date.now() - 3 * 3600000; c.props.CUPO_GITHUB_KV_HUB = JSON.stringify(est);
  ok(hoy() !== 'github', '5 · sin una subida buena en 2 h, el Hub ya no le deja el trabajo');
  const PY2 = fs.readFileSync(path.join(__dirname, 'publicar-paginas.py'), 'utf8');
  ok(/if not lista:\n\s+sirve = cupo_kv\.llave_sirve/.test(PY2) && /'sin_probar'/.test(PY2), '5 · publicar-paginas.py: con nada que subir pregunta a Cloudflare por la llave antes de decir «listo»');
  /* Las web apps: fallos por app; un ok de una app no borra los de otra; «listo» solo al final de una corrida sin fallos. */
  const cw = caja({ mas, cache: { cupo_nivel: JSON.stringify({ pct: 69, nivel: 'fondo' }) } });
  const W2 = q => cw.R('pubWebApi_(' + JSON.stringify(Object.assign({ llave: 'COMPARTIDA' }, q)) + ')');
  const estW = () => JSON.parse(cw.props.CUPO_GITHUB_KV_WEB || '{}');
  W2({ donde: 1, tiene_llave: true });
  W2({ fallo: 1, apps: ['hola'] });
  W2({ marcar: { epi: 'a'.repeat(40) } });
  ok(estW().apps.hola.fallos === 1 && !estW().ok_t, '5 · web apps: anotar una app que subió bien no borra el fallo de otra ni da a GitHub por listo');
  W2({ fallo: 1, apps: ['hola'] });
  ok(W2({ donde: 1, tiene_llave: true }).donde !== 'github' && cw.avisos.some(a => a.tipo === 'notificacion' && /web apps \(hola\)/.test(a.texto) && /las sube el Hub/.test(a.texto)) && cw.props.CUPO_GITHUB_AVISO_KV_WEB,
    '5 · 2 fallos seguidos de una app: el Hub deja de probar las web apps, vuelve a subir él y avisa a Juan diciendo qué pasa mientras tanto');
  ok(!cw.props.CUPO_GITHUB_KV_HUB || !JSON.parse(cw.props.CUPO_GITHUB_KV_HUB).fallos, '5 · los fallos de las web apps no tocan el estado de las páginas');
  W2({ marcar: {}, ok: 1 });
  ok(!Object.keys(estW().apps).length && estW().ok_t, '5 · una corrida sin fallos (ok al final) deja a GitHub listo y limpia los fallos');
  const ce = caja({ mas, cache: { cupo_nivel: JSON.stringify({ pct: 95, nivel: 'critico' }) } });
  ce.R("cupoGithubAnotar_('kv_hub', { fallo: true }); cupoGithubAnotar_('kv_hub', { fallo: true })");
  ok(ce.avisos.some(a => a.tipo === 'notificacion' && /esperan/.test(a.texto) && !/las sube el Hub/.test(a.texto)), '5 · en la reserva el aviso no dice «las sube el Hub»: dice que esperan');
  /* pubSoloWeb_: GitHub sin subida buena en 1 h vuelve a preguntar sin GitHub; en el 95 % espera, en el 69 % sube Google. */
  const solo = (pct, okHace) => {
    const s = caja({ mas, cache: { cupo_nivel: JSON.stringify({ pct, nivel: pct >= 85 ? 'critico' : 'fondo' }) }, props: { CUPO_GITHUB_KV_WEB: JSON.stringify({ llave: true, ok_t: Date.now() - okHace }) } });
    let subio = 0, desp = 0; s.ctx.pubWebRevisar_ = () => { subio++; return {}; }; s.ctx.pubWebDespachar_ = () => { desp++; };
    return { r: s.R('pubSoloWeb_(true)'), subio, desp };
  };
  let x = solo(69, 30 * 60000); ok(x.r === 'github' && x.desp === 1 && !x.subio, '5 · pubSoloWeb_: GitHub subió bien hace 30 min → se lo pide a GitHub');
  x = solo(69, 90 * 60000); ok(x.r === 'google' && x.subio === 1, '5 · pubSoloWeb_: GitHub sin subida buena en 1 h y cupo en 69 % → sube Google');
  x = solo(95, 90 * 60000); ok(x.r === 'espera' && !x.subio && !x.desp, '5 · pubSoloWeb_: lo mismo en el 95 % → espera (no se salta la reserva)');
  ok(caja().R("CUPO_TAREAS_.pubSoloAviso_[0]") === 'fondo', '5 · pubSoloAviso_ está registrado como de fondo');
  const cb = caja({ mas, cache: { cupo_nivel: JSON.stringify({ pct: 30, nivel: 'verde' }) } });
  ok(cb.R("publicarKv_({ llave: 'COMPARTIDA', donde: 1, tiene_llave: true })").donde === 'google', '5 · con el cupo bajo (30 %), sube el Hub como siempre');
  r = c.R("pubWebApi_({ llave: 'COMPARTIDA', donde: 1, tiene_llave: true })");
  ok(r.ok && r.donde === 'github' && r.apps.hola && r.apps.hola.v === 'hola1' && r.dueno, '5 · las web apps: el Hub dice «github» y da lo último publicado de cada una');
  r = c.R("pubWebApi_({ llave: 'COMPARTIDA', marcar: { hola: '" + 'd'.repeat(40) + "', mala: '" + 'e'.repeat(40) + "', epi: 'no-es-sha' } })");
  ok(r.ok && r.marcadas.join() === 'hola' && JSON.parse(c.props.PUBLICAR_WEB_SHAS).hola === 'd'.repeat(40), '5 · anotar lo que GitHub subió: solo apps conocidas y commits de verdad');
  /* pubSoloRevisar_: con GitHub listo no sube las web apps; con el aviso de una app, se lo pide a GitHub en una llamada. */
  const SOLO = leer('publicarsolo.js');
  ok(/pubSoloWeb_\(/.test(cuerpo(SOLO, 'pubSoloRevisar_')) && !/pubWebRevisar_\(/.test(cuerpo(SOLO, 'pubSoloRevisar_')) && /cupoDondeHoy_\('pubWebRevisar_'\)/.test(cuerpo(SOLO, 'pubSoloWeb_')), '5 · pubSoloRevisar_ sube las web apps solo por pubSoloWeb_, que pregunta a cupoDondeHoy_');
  /* Los filtros de lo servido: los de Python son los del Hub. */
  const RUTAS = ['alma/inicio.html', 'js/sa-nav.js', 'apps-script/x.js', 'docs/y.html', '.well-known/apple-app-site-association', '.clasp.json', '.claude/a.json',
    'README.md', 'img/a.PNG', 'fuentes/a.woff2', 'node_modules/x.js', 'kits/a.json', 'tools/b.js', 'a.jsx', 'b.mp3', 'assets/alma/sonidos/alma-clave.wav', 'assets/alma/sonidos/musica-espera-1.m4a', 'c.pdf', 'app.build.v', 'specs/x.html', 'trabajos/a.js',
    'js/vendor/a.wasm'];
  const tipos = c.R('PUBLICAR_KV_TIPOS_');
  const py = spawnSync('python3', ['-I', path.join(__dirname, 'cupo_kv.py'), 'probar'], { input: RUTAS.join('\n'), env: Object.assign({}, process.env, { KV_TIPOS: JSON.stringify(tipos) }), encoding: 'utf8' });
  const filas = (py.stdout || '').trim().split('\n').map(l => l.split('\t'));
  const distintos = RUTAS.filter((f, i) => !filas[i] || filas[i][1] !== (c.R('publicarKvServido_(' + JSON.stringify(f) + ')') ? '1' : '0') || filas[i][2] !== (c.R('pubWebServido_(' + JSON.stringify(f) + ')') ? '1' : '0'));
  ok(py.status === 0 && filas.length === RUTAS.length && !distintos.length, '5 · .github/cupo_kv.py sube lo mismo que el Hub (publicarKvServido_ y pubWebServido_)' + (distintos.length ? ': distintos ' + distintos.join(', ') : '') + (py.stderr ? ' ' + py.stderr.slice(0, 200) : ''));
  /* Lo que una página o un js/ nombra de assets/ tiene que publicarse (Hub #1856: los sonidos .wav, .mp3 y .m4a no estaban entre los tipos
     servidos y en hub.spacioam.com daban 404). Un tipo nuevo en assets/ va a publicarKvServido_, cupo_kv.py y PUBLICAR_KV_TIPOS_. */
  const enAssets = [], verAssets = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const f = path.join(d, e.name); if (e.isDirectory()) verAssets(f); else if (!e.name.startsWith('.')) enAssets.push(path.relative(path.join(__dirname, '..'), f).split(path.sep).join('/')); });
  if (fs.existsSync(path.join(__dirname, '..', 'assets'))) verAssets(path.join(__dirname, '..', 'assets'));
  const paginas = require('child_process').execSync('git ls-files "*.html" "js/*.js"', { cwd: path.join(__dirname, '..'), encoding: 'utf8' }).split('\n').filter(Boolean)
    .map(f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return ''; } }).join('\n');
  const sinPublicar = enAssets.filter(f => /\.[a-z0-9]+$/i.test(f) && paginas.includes(f.split('/').pop())).filter(f => !c.R('publicarKvServido_(' + JSON.stringify(f) + ')') || !c.R('publicarKvTipo_(' + JSON.stringify(f) + ')'));
  ok(!sinPublicar.length, '5 · todo lo de assets/ se publica en hub.spacioam.com con su tipo' + (sinPublicar.length ? ': falta ' + sinPublicar.slice(0, 5).join(', ') + ' (agrega su extensión en publicarKvServido_, EXT_HUB de cupo_kv.py y PUBLICAR_KV_TIPOS_)' : ''));
  /* Lo mismo para js/vendor/ (Hub #2331: el motor .wasm de Wearables daba 404). Sus licencias y LEEME (.md, .txt) no se sirven. */
  const enVendor = [], verVendor = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const f = path.join(d, e.name); if (e.isDirectory()) verVendor(f); else if (!e.name.startsWith('.') && !/\.(md|txt)$/i.test(e.name)) enVendor.push(path.relative(path.join(__dirname, '..'), f).split(path.sep).join('/')); });
  if (fs.existsSync(path.join(__dirname, '..', 'js', 'vendor'))) verVendor(path.join(__dirname, '..', 'js', 'vendor'));
  const vendorSin = enVendor.filter(f => /\.[a-z0-9]+$/i.test(f) && paginas.includes(f.split('/').pop())).filter(f => !c.R('publicarKvServido_(' + JSON.stringify(f) + ')') || !c.R('publicarKvTipo_(' + JSON.stringify(f) + ')'));
  ok(!vendorSin.length, '5 · todo lo de js/vendor/ que nombra una página se publica en hub.spacioam.com con su tipo' + (vendorSin.length ? ': falta ' + vendorSin.slice(0, 5).join(', ') + ' (agrega su extensión en publicarKvServido_, EXT_HUB de cupo_kv.py y PUBLICAR_KV_TIPOS_)' : ''));
  const W = fs.readFileSync(path.join(__dirname, 'workflows', 'publicar-web.yml'), 'utf8'), P = fs.readFileSync(path.join(__dirname, 'workflows', 'publicar-paginas.yml'), 'utf8');
  ok(/cupo_kv\.py web/.test(W) && /publicar-web/.test(W) && /secrets\.CLOUDFLARE_KV_TOKEN/.test(W) && /secrets\.CLOUDFLARE_KV_TOKEN/.test(P), '5 · los workflows existen y la llave de Cloudflare viene de los secretos de GitHub');
  const arriba = [W, P].some(y => y.split('\n').some(l => /CLOUDFLARE_KV_TOKEN:/.test(l) && l.search(/\S/) < 10));
  ok(!arriba, '5 · CLOUDFLARE_KV_TOKEN va solo en el env del paso que la usa, nunca del workflow ni del job');
  ok(/merge-base --is-ancestor "\$SHA" origin\/main/.test(P) && !/ref: \$\{\{ env\.SHA \}\}/.test(P) && /ref: main/.test(W), '5 · con la llave corre el script de main y solo un commit que ya está en main');
  const PY = fs.readFileSync(path.join(__dirname, 'cupo_kv.py'), 'utf8');
  ok(/'checkout', '-q', sha\]/.test(PY) && !/git', 'show', sha/.test(PY) && /'apps': malas/.test(PY), '5 · cupo_kv.py baja los archivos de una vez (checkout del sha) y dice qué apps fallaron');
  ok(/'fallo': 1/.test(PY) && /'ok': 1/.test(PY) && /except Exception as e:\n\s+print\('::warning::%s: no se pudo leer su repo/.test(PY), '5 · cupo_kv.py: si clonar falla sigue con la siguiente app, y le dice al Hub el fallo o la subida buena');
  ok(!/[0-9a-f]{20,}/i.test(fs.readFileSync(path.join(__dirname, 'cupo_kv.py'), 'utf8')), '5 · cupo_kv.py no trae cuentas ni llaves escritas (las da el Hub o los secretos)');
}

/* ── 6 · el aviso a Juan (isla) ── */
{
  const c = caja();
  const toca = o => { c.R('CUPO_EN_AVISO_ = false'); c.R('cupoAvisarSiToca_(' + JSON.stringify(Object.assign({ nivel: 'verde', proyeccion: 10, alcanza: true }, o)) + ')'); return c.avisos.filter(a => a.tipo === 'cupo_huespedes').length; };
  ok(toca({ pct: 30 }) === 0, '6 · con el cupo en 30 % y alcanzando, no hay aviso');
  ok(toca({ pct: 90, nivel: 'critico', proyeccion: 60 }) === 1 && c.avisos.find(a => a.tipo === 'cupo_huespedes').op.nivel === 2, '6 · a 4 puntos de la reserva: un aviso en la isla, nivel 2 (cupo_huespedes)');
  ok(toca({ pct: 96, nivel: 'critico', alcanza: false, proyeccion: 120 }) === 1, '6 · uno al día como mucho');
  const c2 = caja(); c2.ctx.avisoPoner_ = () => { throw new Error('sin red'); };
  c2.R("cupoAvisarSiToca_({ pct: 92, nivel: 'critico', proyeccion: 60, alcanza: true })");
  ok(!/huespedes/.test(c2.props.CUPO_ESTADO || ''), '6 · si el aviso no salió, no se marca: se intenta otra vez');
  const c3 = caja();
  ok(c3.R("cupoHuespedesAvisar_({ pct: 70, nivel: 'fondo', alcanza: false, proyeccion: 96, horaAgotado: '20:11' }, 6)") && c3.avisos[0].d.hora === '20:11' && !c3.R('CUPO_EN_AVISO_'), '6 · si a este ritmo se llega hoy, también avisa, con la hora (y suelta CUPO_EN_AVISO_)');
  ok(!caja().R("cupoHuespedesPeligro_({ pct: 100, nivel: 'agotado' }, 6)"), '6 · con Google ya cortado no repite (ese aviso ya lo da cupoAgotadoMarcar_)');
  const M = leer('mensajes.js');
  ok(/cupo_huespedes:\s*\[/.test(M), '6 · cupo_huespedes pide algo en la isla (MENSAJE_ACCION_, Decisión 117)');
  const llaman = TODO.filter(x => /cupoHuespedesAvisar_\(/.test(x.s.replace(cuerpo(x.s, 'cupoHuespedesAvisar_'), '').replace(/function cupoHuespedesAvisar_/, ''))).map(x => x.f);
  ok(llaman.join() === 'cupo.js' && /cupoHuespedesAvisar_\(/.test(cuerpo(CUPO, 'cupoAvisarSiToca_')), '6 · el aviso sale de un solo lugar: cupoAvisarSiToca_');
}
ok(/Decisión 133 \(docs\/decisiones\/133-/.test(DONDE), 'la decisión queda en el código (Decisión 133)');
process.exit(fallo);
