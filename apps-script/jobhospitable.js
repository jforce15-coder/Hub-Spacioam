/* ═══ Trabajo en la nube: la bandeja de Hospitable (Servidor A, rebanada 1; Juan, 26-nov-2026) ═══
   El respaldo de la bandeja (sincronizarInbox_, Código.js) lee de Hospitable las conversaciones que se movieron en las
   últimas 48 h: unas 1 225 llamadas al día del cupo de Google del Hub. Con la bandera JOB_HOSPITABLE_ON = 1 (propiedad
   del script) esas lecturas las hace un trabajo de Google Cloud (Cloud Run Job «hub-hospitable-bandeja», cada 5 min;
   el código está en trabajos/hospitable-bandeja/ y se despliega con .github/workflows/cloud-run-hospitable.yml).

   Cómo se reparten (la **lectura adelantada**):
   1. El trabajo elige las mismas conversaciones que elegía el Hub (las 15 más recientes de 48 h, la cola y el log; la
      quieta como mucho cada 60 min), hace en Hospitable los mismos GET que haría el Hub y deja las respuestas en la
      pestaña ALMA_JOB_HOSP con un solo batchUpdate, más su corrida en ALMA_JOBS.
   2. El Hub, en su pasada de siempre, ve la corrida nueva y relee esas conversaciones con el MISMO código de siempre
      (hiloConv_, preContexto_, inboxUpsert_ con el candado); hosp_ contesta esos GET con lo que dejó el trabajo en vez de
      ir a internet (jobHospMemo_), solo durante esa pasada. Lo que el trabajo no trajo, el Hub lo pide como antes.
   Así solo el Hub escribe en ALMA_INBOX (con su candado): el trabajo nunca la toca, y no hay dos escritores a la vez.

   La bandera:
   · Sin JOB_HOSPITABLE_ON = 1 el Hub hace todo como antes; el trabajo ve «activo = 0» en ALMA_JOBS y no llama a
     Hospitable (el Hub copia la bandera a la hoja cuando cambia: jobHospEspejo_).
   · Con 1: el Hub ya no llama a Hospitable para esto. Si el trabajo deja de correr (sin corrida en 30 min), el Hub
     vuelve solo a sondear como antes hasta que el trabajo regrese: un mensaje perdido nunca se queda sin respaldo.
   · repararConsultas y repararHilosConsultas (las consultas sin nombre o sin hilo, cada 10 min) siguen en el Hub.

   Robots (dsBot): job_estado (la bandera y la última corrida, solo números), job_prender { on } (la bandera, solo cuando
   Juan lo pide: la pantalla de Propiedades del script ya no deja agregar más) y job_compartir { email } (comparte la hoja
   de Alma con la cuenta de servicio del trabajo, sin correo de aviso). Prueba con dobles: .github/job-hospitable.js. */

var JOBH_NOMBRE_ = 'hospitable_bandeja';
var JOBS_TAB_ = 'ALMA_JOBS';
var JOBS_CAB_ = ['job', 'activo', 'corrida', 'ok', 'resumen', 'error', 'ids', 'estado', 'filas', 'version', 'actualizado'];
var JOBH_TAB_ = 'ALMA_JOB_HOSP';
var JOBH_PARTES_ = 20;   // el JSON de una respuesta va en trozos de 45 000 caracteres (una celda guarda 50 000)
var JOBH_CAB_ = ['ruta', 'code', 'leido'].concat(Array.from({ length: JOBH_PARTES_ }, function (_, i) { return 'json_' + (i + 1); }));
var JOBH_REVISAR_MIN_ = 2;    // cada cuánto el Hub mira si hay una corrida nueva (solo hoja, sin internet)
var JOBH_CAIDO_MIN_ = 30;     // sin corrida en este tiempo, el Hub vuelve a sondear solo
var JOBH_FRESCA_MIN_ = 12;    // una respuesta del trabajo sirve hasta este tiempo
var JOBH_MEMO_ = null;        // las respuestas de la corrida, solo durante la pasada del respaldo
var JOBH_CUENTA_ = { usadas: 0, fuera: 0 };

function jobHospOn_() {
  try { return PropertiesService.getScriptProperties().getProperty('JOB_HOSPITABLE_ON') === '1'; } catch (e) { return false; }
}
function jobHospHojas_() {
  return { jobs: hojaCrear_(JOBS_TAB_, JOBS_CAB_), hosp: hojaCrear_(JOBH_TAB_, JOBH_CAB_) };
}
/* La fila del trabajo en ALMA_JOBS (la crea si falta). */
function jobHospFila_(sh) {
  var n = sh.getLastRow();
  if (n >= 2) {
    var col = sh.getRange(2, 1, n - 1, 1).getValues();
    for (var i = 0; i < col.length; i++) if (String(col[i][0]) === JOBH_NOMBRE_) return i + 2;
  }
  sh.appendRow(JOBS_CAB_.map(function (k) { return k === 'job' ? JOBH_NOMBRE_ : k === 'activo' ? '0' : ''; }));
  return sh.getLastRow();
}
function jobHospLeerFila_(sh, fila) {
  var v = sh.getRange(fila, 1, 1, JOBS_CAB_.length).getValues()[0], o = {};
  JOBS_CAB_.forEach(function (k, i) { o[k] = v[i] instanceof Date ? v[i].toISOString() : v[i]; });
  return o;
}
/* La bandera, copiada a la hoja solo cuando cambia (el trabajo no lee las Propiedades del script). */
function jobHospEspejo_(on) {
  var P = PropertiesService.getScriptProperties(), quiere = on ? '1' : '0';
  if (P.getProperty('JOB_HOSP_ESPEJO') === quiere) return false;
  var h = jobHospHojas_(), fila = jobHospFila_(h.jobs);
  h.jobs.getRange(fila, JOBS_CAB_.indexOf('activo') + 1).setValue(quiere);
  P.setProperty('JOB_HOSP_ESPEJO', quiere);
  return true;
}
function jobHospMs_(x) { var t = x instanceof Date ? x.getTime() : new Date(String(x || '')).getTime(); return isNaN(t) ? 0 : t; }

/* La pasada del respaldo con el trabajo (la llama sincronizarInbox_):
   null → el Hub sondea como antes (bandera apagada o el trabajo no corre) · { esperar } → nada nuevo ·
   { ids, cerrar } → relee esas conversaciones con las respuestas del trabajo; cerrar() al terminar. */
function jobHospPasada_(props) {
  var on = jobHospOn_();
  try { jobHospEspejo_(on); } catch (e) { console.error('jobHospEspejo_: ' + e); }
  if (!on) return null;
  var ahora = Date.now(), vivo = Number(props.getProperty('JOB_HOSP_VIVO') || 0);
  if (ahora - Number(props.getProperty('JOB_HOSP_REVISADO') || 0) < JOBH_REVISAR_MIN_ * 60000) return vivo && ahora - vivo < JOBH_CAIDO_MIN_ * 60000 ? { esperar: true } : null;
  props.setProperty('JOB_HOSP_REVISADO', String(ahora));
  var h = jobHospHojas_(), est = jobHospLeerFila_(h.jobs, jobHospFila_(h.jobs)), corrida = String(est.corrida || '');
  var tc = jobHospMs_(corrida);   // «corrida» es la última que salió bien (el trabajo no la mueve si falla)
  if (!tc || ahora - tc >= JOBH_CAIDO_MIN_ * 60000) { props.setProperty('JOB_HOSP_VIVO', '0'); return null; }   // el trabajo no corre: el Hub vuelve a sondear
  props.setProperty('JOB_HOSP_VIVO', String(tc));
  if (corrida === props.getProperty('JOB_HOSP_APLICADA')) return { esperar: true };
  var ids = []; try { ids = JSON.parse(String(est.ids || '[]')); } catch (e) {}
  JOBH_MEMO_ = jobHospMemoCargar_(h.hosp, ahora); JOBH_CUENTA_ = { usadas: 0, fuera: 0 };
  return {
    ids: Array.isArray(ids) ? ids.map(String).filter(Boolean) : [],
    cerrar: function () {
      JOBH_MEMO_ = null;
      props.setProperty('JOB_HOSP_APLICADA', corrida);
      props.setProperty('JOB_HOSP_ULTIMA', JSON.stringify({ corrida: corrida, aplicada: new Date().toISOString(), conversaciones: ids.length, usadas: JOBH_CUENTA_.usadas, fuera: JOBH_CUENTA_.fuera }));
    }
  };
}
/* Las respuestas de la corrida: { ruta: { code, texto } } (el JSON se lee cuando se usa). */
function jobHospMemoCargar_(sh, ahora) {
  var memo = {}, n = sh.getLastRow(); if (n < 2) return memo;
  sh.getRange(2, 1, n - 1, JOBH_CAB_.length).getValues().forEach(function (v) {
    var ruta = String(v[0] || ''), code = Number(v[1]) || 0, t = jobHospMs_(v[2]);
    if (!ruta || code !== 200 || !t || ahora - t > JOBH_FRESCA_MIN_ * 60000) return;
    memo[ruta] = { code: code, texto: v.slice(3).map(function (x) { return x == null ? '' : String(x); }).join('') };
  });
  return memo;
}
/* hosp_ pregunta aquí antes de ir a internet: solo un GET, solo durante la pasada del respaldo. */
function jobHospMemo_(metodo, ruta) {
  if (!JOBH_MEMO_ || String(metodo).toLowerCase() !== 'get') return null;
  var m = JOBH_MEMO_[String(ruta)];
  if (!m) { JOBH_CUENTA_.fuera++; return null; }
  var json = null; try { json = JSON.parse(m.texto); } catch (e) { JOBH_CUENTA_.fuera++; return null; }
  JOBH_CUENTA_.usadas++;
  return { code: m.code, json: json };
}

/* ── Robots ── */
function jobEstado_() {
  var P = PropertiesService.getScriptProperties(), h = jobHospHojas_(), est = jobHospLeerFila_(h.jobs, jobHospFila_(h.jobs));
  var ult = {}; try { ult = JSON.parse(P.getProperty('JOB_HOSP_ULTIMA') || '{}'); } catch (e) {}
  var ids = []; try { ids = JSON.parse(String(est.ids || '[]')); } catch (e) {}
  var tc = jobHospMs_(est.corrida), on = jobHospOn_();
  return {
    ok: true, bandera: on, en_hoja: String(est.activo) === '1',
    trabajo: { corrida: String(est.corrida || ''), hace_min: tc ? Math.round((Date.now() - tc) / 60000) : null, ultima_ok: String(est.ok) === '1', intento: String(est.actualizado || ''),
      resumen: String(est.resumen || ''), error: String(est.error || '').slice(0, 300), conversaciones: Array.isArray(ids) ? ids.length : 0,
      respuestas: Number(est.filas) || 0, version: String(est.version || '') },
    hub: { ultima_aplicada: ult, sondea_el_hub: !on || !(tc && Date.now() - tc < JOBH_CAIDO_MIN_ * 60000) },
    hoja_alma: CFG.SHEET_ALMA_ID   // ya está en Código.js (repo público); el trabajo la recibe como variable HUB_SHEET_ALMA_ID
  };
}
/* La bandera (Juan dice «prende» o «apaga» el trabajo de la bandeja). Apagarla devuelve todo al Hub al instante. */
function jobPrender_(on) {
  var v = on === true || on === 1 || on === '1' ? '1' : '0';
  PropertiesService.getScriptProperties().setProperty('JOB_HOSPITABLE_ON', v);
  try { jobHospEspejo_(v === '1'); } catch (e) { return { ok: false, error: 'la bandera quedó en ' + v + ' pero no pude copiarla a la hoja: ' + e }; }
  return jobEstado_();
}
/* Comparte la hoja de Alma con la cuenta de servicio del trabajo (editor, sin correo de aviso). Solo cuentas de servicio
   «hub-trabajos@<proyecto>.iam.gserviceaccount.com»: nunca una persona. */
function jobCompartir_(email) {
  email = String(email || '').trim().toLowerCase();
  if (!/^hub-trabajos@[a-z][a-z0-9-]{4,28}[a-z0-9]\.iam\.gserviceaccount\.com$/.test(email)) return { ok: false, error: 'solo la cuenta de servicio hub-trabajos@<proyecto>.iam.gserviceaccount.com' };
  jobHospHojas_();   // las pestañas que el trabajo escribe ya existen (la API de valores no crea pestañas)
  var url = 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(CFG.SHEET_ALMA_ID) + '/permissions?sendNotificationEmail=false&supportsAllDrives=true&fields=id,role';
  var r = uf_(url, { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    payload: JSON.stringify({ role: 'writer', type: 'user', emailAddress: email }) }, 'Otros');
  var code = r.getResponseCode(), j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (code >= 300) return { ok: false, code: code, error: String((j.error && j.error.message) || r.getContentText()).slice(0, 300) };
  return { ok: true, compartida: 'hoja de Alma', rol: j.role || 'writer' };
}
