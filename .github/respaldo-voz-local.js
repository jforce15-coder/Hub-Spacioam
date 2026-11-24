/* Respaldo de voz local (apps-script/vozlocal.js; Juan, 23-nov-2026: «cuando los créditos de ElevenLabs llegan a su límite,
   deberíamos pasar inmediatamente a voz local»). Con dobles de ElevenLabs y de Google (sin internet). Revisa:
   1. la decisión: con créditos, disponible; con el uso en el tope (ELEVENLABS_TOPE_CREDITOS o el límite del plan), no;
   2. un fallo por créditos que avisa la app vale hasta que se renueva el plan y después vuelve solo;
   3. la prueba ligera: una cada 6 h como mucho mientras está sin créditos por un fallo (nunca por el tope);
   4. la acción vozLocal: solo con sesión, anota el registro, eleven_fallo apaga, eleven_ok enciende;
   5. la ficha de la voz trae elevenlabs_disponible y, sin créditos, no pide la URL firmada (no tarda);
   6. alertas a Juan: una sola vez por periodo al pasar el 80 % y al pasar a voz local por créditos;
   7. sin créditos, calleAudio_ no pide la voz a ElevenLabs (habla la voz local de la app);
   8. el cableado: la acción en el Hub, en el cupo de la voz y en voz_estado.
   node .github/respaldo-voz-local.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

let mem = {}, cache = {}, pedidos = [], avisos = [], plan = { character_count: 100, character_limit: 1000, next_character_count_reset_unix: 0 };
const ctx = vm.createContext({ console: { log() {}, error() {} }, JSON, Math, Date, String, Number, Object, Array, isNaN });
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; } }) };
ctx.CacheService = { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) };
ctx.uf_ = url => { pedidos.push(String(url)); return { getResponseCode: () => 200, getContentText: () => JSON.stringify(plan) }; };
const JUAN = { email: 'juan@x', principal: true, tels: ['50211110000'] };
ctx.vozWebAdmin_ = s => (s && s.email === 'juan@x' ? JUAN : null);
ctx.chatPrincipal_ = () => JUAN;
ctx.avisoPoner_ = (adm, tipo, d, id, o) => { avisos.push({ tipo, d, id, o }); return ''; };
vm.runInContext(leer('vozlocal.js'), ctx);
const R = c => vm.runInContext(c, ctx);
const H = 3600000, D = 86400000, AHORA = Date.UTC(2026, 10, 23, 16), RENUEVA = Date.UTC(2026, 10, 30, 12);
const dec = o => R('vozLocalDecidir_(' + JSON.stringify(Object.assign({ ahora: AHORA }, o)) + ')');

/* 1. La decisión */
ok(dec({ usados: 500, limite: 1000 }).disponible === true, '1 · con créditos, ElevenLabs disponible');
ok(dec({ usados: 1000, limite: 1000 }).disponible === false && dec({ usados: 1000, limite: 1000 }).por === 'tope', '1 · el uso llegó al límite del plan: voz local');
ok(dec({ usados: 900, limite: 1000, tope: 850 }).disponible === false, '1 · con ELEVENLABS_TOPE_CREDITOS, el tope manda (antes del límite)');
ok(dec({ usados: 1100, limite: 1000, tope: 2000 }).disponible === true, '1 · un tope más alto que el plan deja seguir con ElevenLabs');
ok(dec({ usados: 800, limite: 1000 }).pct === 80, '1 · dice el porcentaje del tope');

/* 2. El fallo por créditos */
const f = dec({ usados: 100, limite: 1000, reinicio: RENUEVA, fallo: AHORA - 1 * H });
ok(f.disponible === false && f.por === 'fallo' && /30 de noviembre/.test(f.motivo), '2 · la última llamada falló por créditos: voz local hasta la renovación (' + f.motivo + ')');
ok(dec({ usados: 0, limite: 1000, reinicio: RENUEVA + 30 * D, fallo: AHORA - 1 * H, ahora: RENUEVA + H }).disponible === true, '2 · ya se renovó (el reinicio es el del mes que viene): vuelve sola a ElevenLabs');
ok(dec({ usados: 100, limite: 1000, reinicio: 0, fallo: AHORA - 2 * H }).disponible === false, '2 · sin fecha de renovación, el fallo vale 24 h');
ok(dec({ usados: 100, limite: 1000, reinicio: 0, fallo: AHORA - 25 * H }).disponible === true, '2 · y a las 24 h se vuelve a probar ElevenLabs');

/* 3. La prueba ligera */
ok(dec({ usados: 100, limite: 1000, reinicio: RENUEVA, fallo: AHORA - 1 * H }).probar === false, '3 · recién falló: no se prueba otra vez (nada de sondeos frecuentes)');
ok(dec({ usados: 100, limite: 1000, reinicio: RENUEVA, fallo: AHORA - 7 * H }).probar === true, '3 · a las 6 h se deja una prueba ligera de inicio');
ok(dec({ usados: 100, limite: 1000, reinicio: RENUEVA, fallo: AHORA - 7 * H, prueba: AHORA - 2 * H }).probar === false, '3 · si hubo otra prueba hace 2 h, espera');
ok(dec({ usados: 1000, limite: 1000, reinicio: RENUEVA, fallo: AHORA - 9 * H }).probar === false, '3 · por el tope nunca se prueba (gastaría créditos de más)');

/* 4. La acción vozLocal */
const api = (b, ses) => { ctx.B_ = b; ctx.S_ = ses === undefined ? { email: 'juan@x' } : ses; return R('vozLocalApi_(S_, B_)'); };
mem = { ELEVENLABS_KEY: 'k' }; cache = {}; avisos = []; plan = { character_count: 100, character_limit: 1000, next_character_count_reset_unix: Math.floor((Date.now() + 7 * D) / 1000) };
ok(api({ evento: 'entra' }, null).ok === false && api({ evento: 'entra' }, { email: 'otro@x' }).ok === false, '4 · sin la sesión de un administrador no anota nada');
ok(api({ evento: 'borrar' }).ok === false, '4 · solo los eventos conocidos');
const r1 = api({ evento: 'eleven_fallo', causa: 'creditos', modo: 'llamada', detalle: 'cierre 3000' });
ok(r1.ok && r1.elevenlabs_disponible === false && mem.ELEVENLABS_FALLO_CUOTA, '4 · la app avisó un fallo por créditos: ElevenLabs queda en falso');
const ficha1 = R('vozLocalFicha_()');
ok(ficha1.elevenlabs_disponible === false && !ficha1.elevenlabs_probar && /créditos/.test(ficha1.elevenlabs_motivo), '4 · la ficha lo dice: elevenlabs_disponible falso, con su motivo');
api({ evento: 'entra', causa: 'creditos', modo: 'calle', voz: 'voz gratis' });
const reg = JSON.parse(mem.VOZ_LOCAL_REGISTRO || '[]');
ok(reg.length === 2 && reg[1].evento === 'entra' && reg[1].modo === 'calle' && reg[1].t, '4 · el registro anota cuándo entra la voz local, por qué y en qué modo');
const r2 = api({ evento: 'eleven_ok', modo: 'llamada' });
ok(r2.elevenlabs_disponible === true && !mem.ELEVENLABS_FALLO_CUOTA, '4 · la prueba ligera conectó: vuelve ElevenLabs');
mem.VOZ_LOCAL_REGISTRO = JSON.stringify(Array.from({ length: 70 }, (_, i) => ({ evento: 'entra', i })));
api({ evento: 'sale' });
ok(JSON.parse(mem.VOZ_LOCAL_REGISTRO).length === 60, '4 · el registro guarda las últimas 60');

/* 6. Alertas */
mem = { ELEVENLABS_KEY: 'k' }; cache = {}; avisos = []; plan.character_count = 850;
R('vozLocalEstado_(true)'); R('vozLocalEstado_(true)');
ok(avisos.filter(a => a.tipo === 'voz_uso_80').length === 1 && avisos[0].d.pct === 85 && avisos[0].d.renueva && avisos[0].o.nivel === 2, '6 · al pasar el 80 % del tope, una alerta a Juan (una sola por periodo)');
plan.character_count = 100; avisos = []; cache = {};
api({ evento: 'eleven_fallo', causa: 'creditos' }); api({ evento: 'entra', causa: 'creditos' }); api({ evento: 'entra', causa: 'creditos' });
ok(avisos.filter(a => a.tipo === 'voz_local').length === 1, '6 · al pasar a voz local por créditos, un aviso a Juan (no uno por llamada)');
avisos = []; api({ evento: 'entra', causa: 'red' });
ok(!avisos.length, '6 · por mala señal no se avisa (eso no gasta créditos)');
const tx = fs.readFileSync(path.join(DIR, 'avisotexto.js'), 'utf8');
ok(/case 'voz_uso_80'/.test(tx) && /case 'voz_local'/.test(tx), '6 · los dos avisos tienen su texto humano (avisotexto.js)');
ok(!/whatsapp|waEnviar|enviarWa/i.test(leer('vozlocal.js').replace(/sin WhatsApp a terceros/g, '')), '6 · la alerta va a Pendientes, sin WhatsApp a terceros');

/* 5 y 7. La ficha y la voz de la calle */
const voz = leer('voz.js'), calle = leer('calle.js');
ok(/sinEleven = app && el\.elevenlabs_disponible === false && !el\.elevenlabs_probar/.test(voz) && /sinEleven \? \{ ok: true, url: '' \} : vozFirmaSinCupo_\(\)/.test(voz), '5 · sin créditos la ficha no pide la URL firmada (empieza directo en local)');
ok(/if \(app\) Object\.assign\(out, el\)/.test(voz), '5 · la ficha de la app trae elevenlabs_disponible, elevenlabs_probar y el motivo');
ok(/!uf\.ok && app && !uf\.sin_cupo/.test(voz), '5 · si ElevenLabs no da la URL firmada, la app igual recibe la ficha (y sigue en local)');
ok(/if \(typeof vozLocalSinEleven_ === 'function' && vozLocalSinEleven_\(\)\) \{ CALLE_VOZ_MOTIVO_ = 'sin créditos de ElevenLabs: habla la voz local'; CALLE_VOZ_PAUSA_ = true; return ''; \}/.test(calle), '7 · sin créditos, la voz de la calle no se pide a ElevenLabs (pausa: la app no insiste)');

pedidos = []; mem = { ELEVENLABS_KEY: 'k', ELEVENLABS_FALLO_CUOTA: JSON.stringify({ t: Date.now() }) }; cache = {};
ok(R('vozLocalSinEleven_()') === true && pedidos.length === 0, '7 · la pregunta de calleAudio_ no llama a ElevenLabs (solo lo guardado)');
mem = { ELEVENLABS_KEY: 'k' }; ok(R('vozLocalSinEleven_()') === false, '7 · sin fallo ni tope, la voz de ElevenLabs sigue como siempre');

/* 8. Cableado */
const cod = leer('Código.js'), cupo = leer('cupo.js');
ok(/case 'vozLocal': return json_\(vozLocalApi_\(ses, body\)\)/.test(cod), '8 · la acción vozLocal está en el Hub (con la sesión)');
ok(/case 'voz_local':/.test(cod) && /o\.elevenlabs = vozLocalEstado_\(false\)/.test(voz), '8 · voz_estado y voz_local (robot) dicen si hay créditos y el registro');
ok(/'vozWeb', 'vozLocal'/.test(cupo) && /vozWeb vozLocal/.test(cupo), '8 · cuenta como voz en el cupo (no se pausa)');
const glos = fs.readFileSync(path.join(DIR, '..', 'docs', 'GLOSARIO.md'), 'utf8');
ok(/\*\*Respaldo de voz local\*\*/.test(glos), '8 · «Respaldo de voz local» está en el glosario');

/* 9. Voz local conversacional (24-nov-2026): la voz del iPhone solo de último recurso; si habla más de una vez en 7 días, Pendientes */
mem = { ELEVENLABS_KEY: 'k' }; cache = {}; avisos = [];
const ia = (l, ahora) => { ctx.L_ = l; ctx.A_ = ahora; return R('vozLocalIphoneAviso_(L_, A_)'); };
const hace = d => new Date(Date.now() - d * D).toISOString();
ok(!ia([{ evento: 'iphone', t: hace(1) }], Date.now()).avisar, '9 · una vez con la voz del iPhone: se anota, sin aviso');
ok(ia([{ evento: 'iphone', t: hace(1), detalle: 'a' }, { evento: 'entra', t: hace(1) }, { evento: 'iphone', t: hace(0), detalle: 'la voz neural falló' }], Date.now()).avisar
   && ia([{ evento: 'iphone', t: hace(1) }, { evento: 'iphone', t: hace(0), detalle: 'x' }], Date.now()).motivo === 'x', '9 · dos veces en 7 días: aviso, con el último motivo');
ok(!ia([{ evento: 'iphone', t: hace(9) }, { evento: 'iphone', t: hace(0) }], Date.now()).avisar, '9 · lo de hace más de 7 días no cuenta');
const ri = api({ evento: 'iphone', modo: 'llamada', detalle: 'la voz neural no está en el teléfono' });
ok(ri.ok && JSON.parse(mem.VOZ_LOCAL_REGISTRO).slice(-1)[0].evento === 'iphone' && !avisos.length, '9 · la acción vozLocal anota el evento iphone (sin la frase)');
api({ evento: 'iphone', modo: 'calle', detalle: 'la voz neural falló: Kokoro no pudo' }); api({ evento: 'iphone', modo: 'calle', detalle: 'otra' });
ok(avisos.filter(a => a.tipo === 'voz_iphone').length === 1 && avisos[0].d.veces >= 2 && avisos[0].o.nivel === 2, '9 · más de una vez: un aviso a Juan en Pendientes (uno por día)');
ok(/case 'voz_iphone'/.test(tx), '9 · el aviso tiene su texto humano (avisotexto.js)');
ok(/\*\*Voz local conversacional\*\*/.test(glos), '9 · «Voz local conversacional» está en el glosario');

if (fallo) process.exit(1);
console.log('Respaldo de voz local: todo bien.');
