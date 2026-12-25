/* Voice ID: lo que actúa (enviar, pagar, abrir puertas) solo con la voz de Juan. apps-script/vozid.js, #2011.
   Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md). Con dobles: nada sale a la red.
   1. Solo el principal manda veredictos; se guardan limpios (sin huella) y «borrada» los quita.
   2. Frena solo con «otra» reciente, en un turno de voz, y solo lo que actúa; lo escrito, lo aprobado en el Centro de mando, lo
      viejo, «tuya», «dudosa» o sin dato no frenan nunca.
   3. Lo que tiene borrador queda como borrador (corre con VOZID_SIN_ACTUAR_: ni envío directo ni sin freno); lo demás no se hace.
   4. Está conectado: agEjecutar_ lo corre antes que todo, enviar_confirmado antes de la cola y el router tiene vozId.
   5. Una herramienta que envía (ventana para deshacer, freno de Notas) está en VOZID_ACTUAN_ o en la lista de las que no
      le escriben a nadie de fuera.
   node .github/voz-id.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const cache = {};
const JUAN = { email: 'principal@ejemplo.com', principal: true }, OTRO = { email: 'equipo@ejemplo.com', principal: false };
const llamadas = []; let dormido = 0;
const S = {
  console: { log() {}, error() {} }, JSON, String, Number, Object, Array, RegExp, isFinite, Math, Date,
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
  vozWebAdmin_: s => (s === 'ses-juan' ? JUAN : s === 'ses-otro' ? OTRO : null),
  esAdminPrincipal_: a => !!a && !!a.principal,
  agEjecutar_: (adm, nombre, inp) => { llamadas.push({ nombre, inp, sinActuar: S.VOZID_SIN_ACTUAR_ }); return { ok: true, borrador: true, nota: 'Quedó el borrador. ¿Lo envío?' }; },
  Utilities: { sleep: ms => { dormido += ms; } },
  AGENTE_CANAL_: '', ENVIO_FONDO_: false, CONSULTA_APROBADA_: false, ENVIO_ESPERA_ACTIVA_: false
};
vm.createContext(S); vm.runInContext(leer('vozid.js'), S);
const ahora = Date.now();

/* ── 1. Guardar ── */
ok(S.vozIdGuardar_(null, {}).error === 'session', 'sin sesión no se guarda');
ok(S.vozIdGuardar_('ses-otro', { voz: { estado: 'otra' } }).codigo === 'no_principal', 'solo el principal manda su veredicto');
ok(S.vozIdGuardar_('ses-juan', { voz: { estado: 'quien-sabe' } }).error === 'veredicto', 'un estado raro no se guarda');
ok(S.vozIdGuardar_('ses-juan', { voz: { estado: 'otra', distancia: 3.214, semitonos: 9.9, timbre: [1, 2, 3] } }).ok, 'el principal guarda «otra»');
const guardado = JSON.parse(cache[S.vozIdClave_(JUAN.email)]);
ok(guardado.estado === 'otra' && guardado.distancia === 3.21 && guardado.timbre === undefined, 'se guarda limpio, sin huella: ' + JSON.stringify(guardado));
ok(S.vozIdGuardar_('ses-juan', { voz: { estado: 'borrada' } }).borrada && !cache[S.vozIdClave_(JUAN.email)], '«borrada» quita el veredicto');
ok(S.vozIdLimpio_({ estado: 'tuya', distancia: -1, semitonos: 'x' }, ahora).distancia === null, 'números fuera de rango: null');
S.vozIdGuardar_('ses-juan', { voz: { estado: 'otra', orden: 2000 } });
ok(S.vozIdGuardar_('ses-juan', { voz: { estado: 'tuya', orden: 1000 } }).viejo && JSON.parse(cache[S.vozIdClave_(JUAN.email)]).estado === 'otra', 'un reintento viejo («tuya» de antes) no pisa un «otra» nuevo');
for (const k in cache) delete cache[k];
S.vozIdGuardar_('ses-juan', { voz: { estado: 'tuya', orden: 3000 } });
ok(S.vozIdGuardar_('ses-juan', { voz: { estado: 'otra', orden: 2000 } }).viejo && S.vozIdUltimo_(JUAN).estado === 'tuya' && S.vozIdUltimaOtra_(JUAN).estado === 'otra', 'un «otra» que llega tarde no pisa el veredicto nuevo, pero el segundo plano lo ve');
S.vozIdGuardar_('ses-juan', { voz: { estado: 'borrada' } });

/* ── 2. Decidir (pura) ── */
const otra = { estado: 'otra', ts: ahora - 5000 };
const D = (nombre, inp, canal, fondo, reg, t) => S.vozIdDecide_(nombre, inp || {}, canal, !!fondo, reg, t || ahora);
ok(D('enviar_correo', {}, 'llamada', false, otra) !== '', 'en la llamada, «otra» frena un correo');
ok(D('pago_enlace', {}, 'llamada', false, otra) !== '', '«otra» frena un enlace de pago');
ok(D('pago_enlace', {}, 'calle', false, otra) === '', 'el Modo calle todavía no manda veredictos: ahí no frena');
ok(D('codigo_acceso', {}, 'llamada', false, otra) !== '', '«otra» frena dar el código de una puerta');
ok(D('mensaje_personal', {}, 'app', true, otra) !== '', 'lo que la voz dejó en segundo plano también');
ok(D('enviar_a_huesped', { confirmado: true }, 'llamada', false, otra) !== '', 'enviar a un huésped confirmado: frena');
ok(D('enviar_a_huesped', {}, 'llamada', false, otra) !== '' && D('escribir_a_equipo', { texto: 'x' }, 'llamada', false, otra) !== '', 'la orden directa («mándale…», sale sin confirmado): frena');
ok(D('enviar_a_huesped', { borrador: true }, 'llamada', false, otra) === '', 'pedir solo el borrador no frena');
ok(D('dar_acceso_mi_ayudante', { aplicar: true }, 'llamada', false, otra) !== '' && D('dar_acceso_mi_ayudante', {}, 'llamada', false, otra) === '', 'dar acceso: solo al aplicar');
ok(D('enviar_correo', {}, 'app', false, otra) === '' && D('enviar_correo', {}, 'hub', false, otra) === '' && D('enviar_correo', {}, 'whatsapp', false, otra) === '', 'lo escrito (chat, Hub, WhatsApp) nunca frena');
ok(D('buscar_reservas', {}, 'llamada', false, otra) === '' && D('leer_correo', {}, 'llamada', false, otra) === '', 'platicar y consultar nunca frena');
ok(['tuya', 'dudosa'].every(e => D('enviar_correo', {}, 'llamada', false, { estado: e, ts: ahora }) === ''), '«tuya» y «dudosa» no frenan');
ok(D('enviar_correo', {}, 'llamada', false, null) === '', 'sin huella o sin veredicto: no frena');
ok(D('enviar_correo', {}, 'llamada', false, { estado: 'otra', ts: ahora - S.VOZID_VIGENCIA_MS_ - 1 }) === '', 'un «otra» de hace más de 2 min ya no frena');
ok(D('enviar_correo', {}, 'app', true, { estado: 'otra', ts: ahora - 5 * 60000 }) !== '', 'en segundo plano (corre más tarde), un «otra» de hace 5 min todavía frena');
ok(D('enviar_correo', {}, 'llamada', false, { estado: 'otra', ts: ahora + 60000 }) === '' && D('enviar_correo', {}, 'llamada', false, { estado: 'otra' }) === '', 'sin hora o con hora del futuro: no frena');

/* ── 3. El freno en agEjecutar_ ── */
cache[S.vozIdClave_(JUAN.email)] = JSON.stringify({ estado: 'otra', ts: Date.now() - 1000 });
S.AGENTE_CANAL_ = 'llamada';
const rd = S.vozIdFreno_(JUAN, 'enviar_correo', { para: 'x' }, {});
ok(rd && rd.ok === false && rd.voz_id === 'otra' && /NO SE HIZO/.test(rd.error) && /no lo envié \(el mensaje\)/.test(rd.error) && /chat/.test(rd.error), 'un correo por voz que no es de Juan: no se hace, dice qué no hizo y pide escribirlo: ' + (rd && rd.error));
ok(/no te lo di \(el código\)/.test(S.vozIdFreno_(JUAN, 'codigo_acceso', {}, {}).error), 'el código de una puerta: «no te lo di»');
const rb = S.vozIdFreno_(JUAN, 'enviar_a_huesped', { texto: 'hola' }, {});
ok(rb && rb.borrador && rb.voz_id === 'otra' && /borrador/.test(rb.nota) && !/¿Lo envío\?/.test(rb.nota) && /nunca digas que ya se hizo/.test(rb.nota), 'a un huésped: queda el borrador y la nota reemplaza el «¿Lo envío?»');
ok(llamadas.length === 1 && llamadas[0].inp.confirmado === false && llamadas[0].inp.borrador === true && llamadas[0].inp.texto === 'hola' && llamadas[0].sinActuar === true && S.VOZID_SIN_ACTUAR_ === false, 'el borrador corre con la misma entrada, sin confirmado y sin actuar (y se apaga al terminar)');
ok(S.vozIdFreno_(OTRO, 'enviar_correo', {}, {}) === null, 'la huella es la de Juan: a otra persona no la frena');
S.CONSULTA_APROBADA_ = true; ok(S.vozIdFreno_(JUAN, 'enviar_correo', {}, {}) === null, 'aprobado en el Centro de mando (tocó él): no frena'); S.CONSULTA_APROBADA_ = false;
S.ENVIO_ESPERA_ACTIVA_ = true; ok(S.vozIdFreno_(JUAN, 'enviar_correo', {}, {}) === null, 'al salir de la ventana para deshacer ya no se vuelve a frenar'); S.ENVIO_ESPERA_ACTIVA_ = false;
S.AGENTE_CANAL_ = 'app'; ok(S.vozIdFreno_(JUAN, 'enviar_correo', {}, {}) === null, 'escrito en la app: no frena'); S.AGENTE_CANAL_ = 'llamada';
cache[S.vozIdClave_(JUAN.email)] = JSON.stringify({ estado: 'tuya', ts: Date.now() - 10000 }); dormido = 0;
ok(S.vozIdFreno_(JUAN, 'enviar_correo', {}, {}) === null && dormido === S.VOZID_ESPERA_MS_, 'en la llamada, con un veredicto viejo se espera una vez el de la frase que pidió la acción');
cache[S.vozIdClave_(JUAN.email)] = JSON.stringify({ estado: 'otra', ts: Date.now() - 1000 });
ok(/No reconocí tu voz/.test(S.vozIdFrenoLlamada_(JUAN)) && S.vozIdFrenoLlamada_(OTRO) === '', 'enviar_confirmado en la llamada: frena con «otra» de Juan');
/* Segundo plano: solo el de la llamada, y con el último «otra» aunque Juan haya hablado después. */
S.AGENTE_CANAL_ = 'segundo_plano'; S.ENVIO_FONDO_ = true;
S.vozIdGuardar_('ses-juan', { voz: { estado: 'otra', orden: 5000 } }); S.vozIdGuardar_('ses-juan', { voz: { estado: 'tuya', orden: 6000 } });
S.VOZID_FONDO_VOZ_ = true; ok(S.vozIdFreno_(JUAN, 'enviar_correo', {}, {}) !== null, 'lo que la llamada dejó en segundo plano: frena con el último «otra» aunque después Juan hablara');
S.VOZID_FONDO_VOZ_ = false; ok(S.vozIdFreno_(JUAN, 'enviar_correo', {}, {}) === null, 'el segundo plano de lo escrito (cola de la IA, la app): no frena');
S.ENVIO_FONDO_ = false; S.AGENTE_CANAL_ = 'llamada';
S.vozIdGuardar_('ses-juan', { voz: { estado: 'borrada' } }); ok(!cache[S.vozIdClave_(JUAN.email) + '_otra'], '«borrada» quita también el último «otra»');
const vzr = leer('voz.js'), rt = leer('retomar.js');
ok(/envioFondoPoner_\(fondo\); VOZID_FONDO_VOZ_ = true;/.test(vzr) && /VOZID_FONDO_VOZ_ = !o\.app;/.test(rt), 'el segundo plano de la llamada se marca (voz.js y el turno cortado de retomar.js)');
delete cache[S.vozIdClave_(JUAN.email)];
ok(S.vozIdFreno_(JUAN, 'enviar_correo', {}, {}) === null && S.vozIdFrenoLlamada_(JUAN) === '', 'sin veredicto: todo como antes');

/* ── 4. Conectado ── */
const ag = leer('agente.js'), cuerpo = ag.slice(ag.indexOf('function agEjecutar_('), ag.indexOf('function agEjecutar_(') + 900);
ok(cuerpo.indexOf('vozIdFreno_(adm, nombre, inp, ctx)') > 0 && cuerpo.indexOf('vozIdFreno_(') < cuerpo.indexOf('envioEsperaAplica_('), 'agEjecutar_ corre Voice ID antes que todo (también antes de la ventana para deshacer)');
const vz = leer('voz.js'), fn = vz.slice(vz.indexOf('function vozEnviarConfirmado_('), vz.indexOf('function vozEnviarConfirmado_(') + 4000);
ok(fn.indexOf('vozIdFrenoLlamada_(adm)') > 0 && fn.indexOf('vozIdFrenoLlamada_(') < fn.indexOf('vozSecEncolar_('), 'enviar_confirmado mira Voice ID antes de ponerlo en la cola');
ok(/case 'vozId': return json_\(vozIdGuardar_\(ses, body\)\)/.test(leer('Código.js')), 'el router recibe vozId con la sesión');
ok(/function envioDirecto_\(adm\) \{\n.*\n  if \(typeof VOZID_SIN_ACTUAR_ !== 'undefined' && VOZID_SIN_ACTUAR_\) return false;/.test(leer('enviodirecto.js')), 'con Voice ID frenando, nada sale directo (enviodirecto.js)');
ok(/function envioFreno_\(adm, pregunta\) \{\n  if \(typeof VOZID_SIN_ACTUAR_ !== 'undefined' && VOZID_SIN_ACTUAR_\) return VOZID_NO_ES_;/.test(leer('envioconfirma.js')), 'con Voice ID frenando, el freno de envíos deja el borrador (envioconfirma.js)');
ok(/r\.voz_id === 'otra'/.test(leer('turnovivo.js')), 'el sí a un borrador en la conversación en vivo dice «No reconocí tu voz» (turnovivo.js)');

/* ── 5. Lo que envía está cubierto ── */
const NO_A_FUERA = ['decidir_propuestas', 'unir_cambio'];   // decisiones internas de Juan (propuestas del Hub, unir un PR): no le escriben a nadie de fuera
const esp = (leer('envioespera.js').match(/ENVIO_ESPERA_HERR_ = \[([^\]]*)\]/) || [])[1] || '';
const nota = (leer('envioconfirma.js').match(/ENVIO_NOTA_ESCRIBEN_ = \{([^}]*)\}/) || [])[1] || '';
const conFreno = (leer('envioconfirma.js').match(/ENVIO_NOTA_CON_FRENO_ = \{([^}]*)\}/) || [])[1] || '';
const nombres = (esp + ',' + nota + ',' + conFreno).match(/[a-z_]{4,}/g) || [];
ok(nombres.length > 8, 'se leyeron las herramientas que envían (' + nombres.length + ')');
const faltan = nombres.filter(n => !S.VOZID_ACTUAN_[n] && NO_A_FUERA.indexOf(n) < 0);
ok(!faltan.length, 'toda herramienta que envía está en VOZID_ACTUAN_ (vozid.js) o en NO_A_FUERA con su porqué' + (faltan.length ? ': faltan ' + faltan.join(', ') : ''));

if (fallo) process.exit(1);
console.log('Todo bien: Voice ID frena solo lo que actúa, solo por voz y solo si la voz claramente no es la de Juan.');
