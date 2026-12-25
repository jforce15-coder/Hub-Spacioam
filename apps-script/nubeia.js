/* ═══ IA LOCAL EN LA NUBE Decisión 120 (docs/decisiones/120-ia-local-en-la-nube.md) ═══════════════════════════════════════════
   Juan, 18-dic-2026: «Sí: Google Cloud, GPU L4 en modo spot, tope de US$30 al mes, medir un mes. Todo el desarrollo de
   videos, motions y lo audiovisual debe usar IA local».
   La Mac de IA local, pero en una máquina con GPU (L4) de nuestro Google Cloud: ComfyUI con Wan 2.2 (video) y FLUX.1 schnell
   (imagen), Whisper y Ollama. La máquina vive APAGADA; el Hub la prende cuando hay un trabajo y ella se apaga sola a los
   15 min sin trabajo (su vigía, sin depender del Hub). No abre puertos: su puente le pregunta al Hub (como el Puente de
   escritorio de la Mac, escritorio.js) con su llave propia NUBE_IA_LLAVE (la crea docs/infra/nube-ia-setup.sh).

   Quién hace qué:
   · Prender y apagar: el Hub, con la cuenta de servicio del cerebro (cerConfig_ y cerToken_ de cerebro.js) y un rol hecho a
     la medida que solo deja ver, prender y apagar máquinas (lo da la guía). Crear la máquina: el workflow «IA local en la
     nube» (.github/workflows/nube-ia-local.yml), que el robot lanza con nube_ia_preparar.
   · Pedir trabajos: el robot de Claude (nube_ia_pedir) y la Ruta propia (generarImagen_ y generarVideo_ con ruta «local»,
     generador.js). Pedir prende la máquina si el tope lo deja.
   · Tomar y entregar: solo la máquina, con su llave. doPost { nubeIa: 1, llave, maquina, op: hola | tomar | entregar | adios }.

   El tope (NUBE_TOPE_MAX_, US$30 al mes, Juan): lo gastado en el mes (horas de la máquina × la tarifa, más los discos del
   mes completo) nunca lo pasa. Con menos de media hora de margen, el Hub se NIEGA a prender, y si la máquina pregunta por
   trabajo con el tope alcanzado, le dice que se apague. La propiedad NUBE_IA_TOPE solo puede bajarlo.
   Gasto en IA_USO (gastoGenFuncion_ de gasto.js): cada trabajo «Generación · <imagen|video|texto> · local» con sus segundos de
   GPU × tarifa, y al apagarse la máquina «Generación · maquina · local» con el resto de la sesión (arranque y espera).

   Texto con Ollama: UNA sola función elige el modelo (nubeModeloTexto_) y se NIEGA si el canal no es interno creativo
   (NUBE_CANALES_INTERNOS_). El modelo de pocas negativas (alma-creativo, pack 90 con uai) nunca responde a huéspedes, equipo
   ni terceros, nunca lee mensajes de afuera y nunca tiene herramientas: solo escribe prompts, guiones y pruebas. */
var NUBE_TOPE_MAX_ = 30;                    // US$ al mes: el techo de Juan. Ninguna propiedad lo sube.
var NUBE_TARIFA_HORA_ = 0.30;               // US$ por hora encendida (g2-standard-4 + L4 en SPOT, estimado); propiedad NUBE_IA_TARIFA_HORA
var NUBE_DISCOS_MES_ = 10;                  // US$ al mes de los discos (30 GB + 70 GB pd-balanced); propiedad NUBE_IA_DISCOS_MES
var NUBE_MARGEN_H_ = 0.5;                   // no prende si no queda al menos media hora de tope
var NUBE_VM_ = 'ia-local';
var NUBE_LLAVE_PROP_ = 'NUBE_IA_LLAVE', NUBE_ENCENDIDO_PROP_ = 'NUBE_IA_ENCENDIDO';
var NUBE_COLA_PROP_ = 'NUBE_COLA', NUBE_TAREA_PROP_ = 'NUBE_T_', NUBE_RES_PROP_ = 'NUBE_R_';
var NUBE_TIPOS_ = ['imagen', 'video', 'texto'];
var NUBE_ASPECTOS_ = { imagen: ['1:1', '4:3', '3:4', '16:9', '9:16'], video: ['16:9', '9:16', '1:1'] };
/* Los canales donde la IA local puede escribir: solo trabajo interno creativo y audiovisual. Los mismos en nube-puente.py. */
var NUBE_CANALES_INTERNOS_ = ['estudio', 'guion', 'prompt', 'prueba'];
var NUBE_MODELOS_TEXTO_ = ['qwen3:4b', 'alma-creativo', 'alma-rapido'];
var NUBE_TEXTO_MAX_ = 1500, NUBE_RES_MAX_ = 6000;
var NUBE_VENCE_PENDIENTE_MS_ = 75 * 60000;  // el primer encendido instala (hasta ~45 min); después, nadie la tomó: vencida
var NUBE_VENCE_TOMADA_MS_ = 50 * 60000;     // un video largo tarda; a los 50 min sin noticias, fallo (no se repite solo: gasta)
var NUBE_MAX_PENDIENTES_ = 6, NUBE_MAX_GUARDADAS_ = 15, NUBE_GUARDAR_DIAS_ = 7;
// La guía de una sola vez, sin datos que copiar (Juan, 20-dic-2026: «Todavía no» la había pegado): abre Cloud Shell y pega
// esta línea; la guía encuentra sola el proyecto y la cuenta del Hub y pregunta antes de crear nada. Igual en el README.
var NUBE_GUIA_ABRIR_ = 'https://shell.cloud.google.com/?show=terminal';
var NUBE_GUIA_LINEA_ = '(git clone -q --depth 1 https://github.com/jforce15-coder/Hub-Spacioam ~/hub-spacioam 2>/dev/null || (git -C ~/hub-spacioam fetch -q --depth 1 origin main && git -C ~/hub-spacioam checkout -q -f FETCH_HEAD)) && bash ~/hub-spacioam/docs/infra/nube-ia-setup.sh';

function nubeP_() { return PropertiesService.getScriptProperties(); }
function nubeJson_(k, def) { try { var v = JSON.parse(nubeP_().getProperty(k) || 'null'); return v == null ? def : v; } catch (e) { return def; } }
function nubeR2_(x) { return Math.round((Number(x) || 0) * 100) / 100; }

/* ¿Encendida? Con la llave guardada y sin NUBE_IA_ENCENDIDO = 0 (Juan ya dijo que sí, 18-dic-2026). */
function nubeEncendido_() {
  var v = String(nubeP_().getProperty(NUBE_ENCENDIDO_PROP_) || '').trim();
  return llave_(NUBE_LLAVE_PROP_).length >= 32 && !/^(0|no|false)$/i.test(v);
}

/* La configuración: proyecto y zona (los aprende de la máquina o los busca), tarifa, discos y el tope (nunca más de 30). */
function nubeConfig_() {
  var P = nubeP_(), u = nubeJson_('NUBE_IA_UBICACION', {}) || {}, c = typeof cerConfig_ === 'function' ? cerConfig_() : null;
  var tope = Number(P.getProperty('NUBE_IA_TOPE')); tope = tope > 0 ? Math.min(tope, NUBE_TOPE_MAX_) : NUBE_TOPE_MAX_;
  var tarifa = Number(P.getProperty('NUBE_IA_TARIFA_HORA')) || NUBE_TARIFA_HORA_, dp = P.getProperty('NUBE_IA_DISCOS_MES');
  var discos = dp != null && dp !== '' && Number(dp) >= 0 ? Number(dp) : NUBE_DISCOS_MES_;
  var proy = String(P.getProperty('NUBE_IA_PROYECTO') || u.proyecto || (c && c.proyecto) || '').trim();
  return { proyecto: /^[a-z][a-z0-9-]{4,61}[a-z0-9]$/.test(proy) ? proy : '', zona: /^[a-z]+-[a-z]+\d-[a-z]$/.test(u.zona || '') ? u.zona : '',
    vm: NUBE_VM_, tarifa: tarifa, discos: discos, tope: tope, cuenta: c };
}

/* Compute Engine por REST con la cuenta del cerebro. Devuelve { code, json }. */
function nubeGcp_(cfg, metodo, ruta, cuerpo) {
  if (!cfg.cuenta) return { code: 0, json: { error: { message: 'Falta la cuenta de servicio del cerebro (BQ_CUENTA y BQ_PROYECTO).' } } };
  var o = { method: metodo, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + cerToken_(cfg.cuenta) } };
  if (cuerpo) { o.contentType = 'application/json'; o.payload = JSON.stringify(cuerpo); }
  var r = uf_('https://compute.googleapis.com/compute/v1/projects/' + cfg.proyecto + ruta, o, 'Otros');
  var j = {}; try { j = JSON.parse(r.getContentText() || '{}'); } catch (e) {}
  return { code: r.getResponseCode(), json: j };
}
/* Lo que dice Google, en simple. Pura. */
function nubeErrorTexto_(code, j) {
  var m = String(((j || {}).error || {}).message || '').slice(0, 200);
  if (code === 403 || /permission|denied/i.test(m)) return 'La cuenta del Hub no tiene permiso para ver o prender la máquina: falta correr docs/infra/nube-ia-setup.sh en Cloud Shell.';
  if (code === 404) return 'La máquina ia-local todavía no existe: córrela con el robot nube_ia_preparar (workflow «IA local en la nube»).';
  if (/ZONE_RESOURCE_POOL_EXHAUSTED|does not have enough resources|STOCKOUT/i.test(m)) return 'Google no tiene una L4 spot libre en esa zona ahora: prueba de nuevo en unos minutos.';
  if (/QUOTA|quota/i.test(m)) return 'El proyecto no tiene cupo de GPU L4 spot: hay que pedirlo (la guía dice dónde y cuánto).';
  if (/billing/i.test(m)) return 'El proyecto no tiene la facturación activa para Compute Engine.';
  return 'Google respondió ' + code + (m ? ': ' + m : '');
}

/* Si no sabe la zona, busca la máquina por su nombre en todo el proyecto (la primera vez, antes de su «hola»). */
function nubeUbicar_(cfg) {
  if (cfg.zona || !cfg.proyecto) return cfg;
  var r = nubeGcp_(cfg, 'get', '/aggregated/instances?filter=' + encodeURIComponent('name = "' + NUBE_VM_ + '"'));
  if (r.code !== 200) return cfg;
  Object.keys(r.json.items || {}).forEach(function (k) {
    var l = (r.json.items[k] || {}).instances || [];
    if (l.length && !cfg.zona) { cfg.zona = k.replace(/^zones\//, ''); nubeP_().setProperty('NUBE_IA_UBICACION', JSON.stringify({ proyecto: cfg.proyecto, zona: cfg.zona })); }
  });
  return cfg;
}
function nubeInstancia_(cfg) {
  nubeUbicar_(cfg);
  if (!cfg.proyecto) return { error: 'No sé en qué proyecto de Google Cloud está la máquina (BQ_PROYECTO o NUBE_IA_PROYECTO).' };
  if (!cfg.zona) return { error: nubeErrorTexto_(404, {}) };
  var r = nubeGcp_(cfg, 'get', '/zones/' + cfg.zona + '/instances/' + NUBE_VM_);
  if (r.code !== 200) return { error: nubeErrorTexto_(r.code, r.json), code: r.code };
  var j = r.json;
  return { estado: String(j.status || ''), inicio: j.lastStartTimestamp ? Date.parse(j.lastStartTimestamp) : 0,
    fin: j.lastStopTimestamp ? Date.parse(j.lastStopTimestamp) : 0, tipo: String(j.machineType || '').split('/').pop(),
    spot: ((j.scheduling || {}).provisioningModel || '') === 'SPOT' };
}

/* ── El gasto del mes. Pura: registro = { mes, usd } (lo cerrado), sesion = { inicio } (la que corre), ahora. ── */
function nubeMesClave_(ahora) { return Utilities.formatDate(new Date(ahora), 'UTC', 'yyyy-MM'); }
function nubeGastoDe_(registro, sesion, ahora, cfg, mesClave) {
  var cerrado = registro && registro.mes === mesClave ? Number(registro.usd) || 0 : 0;
  var corre = sesion && sesion.inicio ? Math.max(0, ahora - Math.max(sesion.inicio, Date.parse(mesClave + '-01T00:00:00Z'))) / 3600000 * cfg.tarifa : 0;
  var total = cerrado + corre + cfg.discos;
  return { mes: mesClave, horas_usd: nubeR2_(cerrado + corre), discos_usd: nubeR2_(cfg.discos), total_usd: nubeR2_(total), tope_usd: cfg.tope,
    queda_usd: nubeR2_(cfg.tope - total), horas_que_quedan: Math.max(0, Math.floor((cfg.tope - total) / cfg.tarifa * 10) / 10) };
}
/* ¿Se puede prender? Pura: no, si no queda al menos NUBE_MARGEN_H_ de tope. */
function nubePuedePrender_(gasto, cfg) {
  if (gasto.total_usd + NUBE_MARGEN_H_ * cfg.tarifa > cfg.tope) return 'Se llegó al tope de US$' + cfg.tope + ' de este mes (van US$' + gasto.total_usd + ' contando los discos): la IA local no se prende hasta el mes que viene.';
  return '';
}
function nubeGasto_(cfg, ahora) { return nubeGastoDe_(nubeJson_('NUBE_IA_MES', null), nubeJson_('NUBE_IA_SESION', null), ahora || Date.now(), cfg, nubeMesClave_(ahora || Date.now())); }

/* Cuadra la sesión con lo que dice Google: si la máquina se apagó, anota la sesión UNA vez (IA_USO y el mes). */
function nubeCuadrar_(cfg, inst) {
  if (!inst || inst.error) return;
  var P = nubeP_(), s = nubeJson_('NUBE_IA_SESION', null), corre = inst.estado === 'RUNNING' || inst.estado === 'STAGING' || inst.estado === 'PROVISIONING';
  /* Se apagó y se volvió a prender sin que el Hub lo viera: la sesión vieja se cierra en su apagado y nace otra. */
  if (corre && s && inst.inicio > s.inicio + 60000 && inst.fin > s.inicio && inst.fin <= inst.inicio) { nubeCerrarSesion_(cfg, s, inst.fin); s = null; }
  if (corre && !s) { P.setProperty('NUBE_IA_SESION', JSON.stringify({ inicio: inst.inicio || Date.now(), trabajos_usd: 0 })); return; }
  if (!corre && s && (!inst.estado || inst.estado === 'TERMINATED' || inst.estado === 'STOPPED' || inst.estado === 'SUSPENDED')) {
    var fin = inst.fin && inst.fin > s.inicio ? inst.fin : Date.now();
    nubeCerrarSesion_(cfg, s, fin);
  }
}
function nubeCerrarSesion_(cfg, s, fin) {
  var P = nubeP_(), horas = Math.max(0, fin - s.inicio) / 3600000, usd = horas * cfg.tarifa, mes = nubeMesClave_(fin);
  var reg = nubeJson_('NUBE_IA_MES', null); if (!reg || reg.mes !== mes) reg = { mes: mes, usd: 0, sesiones: 0, horas: 0 };
  reg.usd = Math.round((reg.usd + usd) * 10000) / 10000; reg.sesiones++; reg.horas = Math.round((reg.horas + horas) * 100) / 100;
  P.setProperty('NUBE_IA_MES', JSON.stringify(reg));
  P.deleteProperty('NUBE_IA_SESION');
  try { genAnotar_({ tipo: 'maquina', ruta: 'local', modelo: 'g2-standard-4 + L4 spot', usd: Math.max(0, usd - (Number(s.trabajos_usd) || 0)), ms: fin - s.inicio,
    para: 'IA local en la nube', detalle: Math.round(horas * 60) + ' min encendida' }); } catch (e) {}
}

/* ── Prender y apagar ── */
function nubeEncender_(motivo) {
  var cfg = nubeConfig_();
  if (!nubeEncendido_()) return { ok: false, error: 'La IA local está apagada: falta la llave NUBE_IA_LLAVE (Ajustes › Llaves) o está apagada en Ajustes › Diagnóstico.' };
  var inst = nubeInstancia_(cfg); if (inst.error) return { ok: false, error: inst.error };
  nubeCuadrar_(cfg, inst);
  if (inst.estado === 'RUNNING' || inst.estado === 'STAGING' || inst.estado === 'PROVISIONING') return { ok: true, ya: true, estado: inst.estado };
  var g = nubeGasto_(cfg), no = nubePuedePrender_(g, cfg); if (no) return { ok: false, error: no, gasto: g };
  if (inst.estado === 'STOPPING' || inst.estado === 'SUSPENDING') return { ok: false, error: 'La máquina se está apagando; prueba en un minuto.' };
  var r = nubeGcp_(cfg, 'post', '/zones/' + cfg.zona + '/instances/' + NUBE_VM_ + '/start');
  if (r.code >= 300) return { ok: false, error: nubeErrorTexto_(r.code, r.json) };
  nubeP_().setProperty('NUBE_IA_SESION', JSON.stringify({ inicio: Date.now(), trabajos_usd: 0, motivo: String(motivo || '').slice(0, 60) }));
  return { ok: true, prendiendo: true, gasto: g };
}
function nubeApagar_(motivo) {
  var cfg = nubeConfig_(), inst = nubeInstancia_(cfg); if (inst.error) return { ok: false, error: inst.error };
  if (inst.estado !== 'RUNNING' && inst.estado !== 'STAGING' && inst.estado !== 'PROVISIONING') { nubeCuadrar_(cfg, inst); return { ok: true, ya: true, estado: inst.estado }; }
  var r = nubeGcp_(cfg, 'post', '/zones/' + cfg.zona + '/instances/' + NUBE_VM_ + '/stop');
  return r.code >= 300 ? { ok: false, error: nubeErrorTexto_(r.code, r.json) } : { ok: true, apagando: true, motivo: String(motivo || '') };
}

/* ── El modelo de texto: la ÚNICA que lo elige. Se niega para todo canal que no sea interno creativo. Pura. ── */
/* Decisión 194 (docs/decisiones/194-ia-local-mas-rapida.md): con «alma-rapido» (Qwen3 4B con Qwen3 0.6B que adelanta; el pack 07 lo deja solo si midió que gana), lo
   de siempre va por él: escribe el mismo Qwen3 4B, más rápido. El creativo pedido manda sobre el rápido. */
function nubeModeloTexto_(canal, creativo, hayCreativo, hayRapido) {
  canal = String(canal || '').trim().toLowerCase();
  if (NUBE_CANALES_INTERNOS_.indexOf(canal) < 0) return { error: 'La IA local solo escribe para trabajo interno creativo y audiovisual (' + NUBE_CANALES_INTERNOS_.join(', ') + '). Para huéspedes, equipo, terceros o mensajes de afuera, Alma usa su cerebro de siempre.' };
  return { modelo: creativo && hayCreativo ? 'alma-creativo' : (hayRapido ? 'alma-rapido' : 'qwen3:4b') };
}

/* ── La cola (como escritorio.js: ids en NUBE_COLA, cada trabajo en NUBE_T_<id>, el texto de vuelta en NUBE_R_<id>) ── */
function nubeOrdenar_(cola, ahora) {
  cola = Array.isArray(cola) ? cola : [];
  cola.forEach(function (t) {
    if (t.estado === 'pendiente' && ahora - t.creada > NUBE_VENCE_PENDIENTE_MS_) { t.estado = 'vencida'; t.resumen = 'La máquina no la tomó en 75 min (¿sin cupo de GPU, tope o apagada?).'; t.fin_t = ahora; }
    else if (t.estado === 'tomada' && ahora - t.tomada_t > NUBE_VENCE_TOMADA_MS_) { t.estado = 'fallo'; t.resumen = 'La máquina la tomó y no avisó cómo terminó (¿la paró Google por ser spot?). No se repite sola.'; t.fin_t = ahora; }
  });
  var vivas = cola.filter(function (t) { return t.estado === 'pendiente' || t.estado === 'tomada'; });
  var hechas = cola.filter(function (t) { return vivas.indexOf(t) < 0 && ahora - (t.fin_t || t.creada) < NUBE_GUARDAR_DIAS_ * 86400000; })
    .sort(function (a, b) { return (b.fin_t || 0) - (a.fin_t || 0); }).slice(0, NUBE_MAX_GUARDADAS_);
  return vivas.concat(hechas);
}
function nubeCola_() {
  var P = nubeP_(), ids = nubeJson_(NUBE_COLA_PROP_, []) || [], cola = [];
  ids.forEach(function (id) { var s = P.getProperty(NUBE_TAREA_PROP_ + id); if (!s) return; try { var t = JSON.parse(s); Object.defineProperty(t, '_g', { value: s, enumerable: false }); cola.push(t); } catch (e) {} });
  Object.defineProperty(cola, '_ids', { value: ids, enumerable: false });
  return cola;
}
function nubeGuardar_(cola, antes) {
  var P = nubeP_(), ids = cola.map(function (t) { return t.id; });
  cola.forEach(function (t) { var s = JSON.stringify(t); if (s !== t._g) P.setProperty(NUBE_TAREA_PROP_ + t.id, s); });
  ((antes && antes._ids) || []).forEach(function (id) { if (ids.indexOf(id) < 0) { P.deleteProperty(NUBE_TAREA_PROP_ + id); P.deleteProperty(NUBE_RES_PROP_ + id); } });
  if (JSON.stringify(ids) !== JSON.stringify((antes && antes._ids) || [])) P.setProperty(NUBE_COLA_PROP_, JSON.stringify(ids));
}
function nubeConCandado_(fn) {
  return conCandado_(function () { var antes = nubeCola_(), cola = nubeOrdenar_(antes, Date.now()); var r = fn(cola); nubeGuardar_(cola, antes); return r; },
    { espera: 10000, ocupado: { ok: false, error: 'La cola de la IA local está ocupada; prueba de nuevo en unos segundos.' } });
}
function nubePublica_(t) {
  var o = { id: t.id, tipo: t.tipo, estado: t.estado, para: t.para, creada: t.creada };
  ['aspecto', 'segundos', 'canal', 'modelo', 'resumen', 'archivo', 'segundos_gpu', 'usd', 'fin_t', 'detalle'].forEach(function (k) { if (t[k] != null && t[k] !== '') o[k] = t[k]; });
  return o;
}

/* Revisa un pedido (pura): '' si puede ir, o por qué no. Contraseñas y llaves nunca van (cuatroSecreto_). */
function nubeRevisar_(o, hayCreativo, hayRapido) {
  var tipo = String(o.tipo || ''), texto = String(o.texto || '').trim();
  if (NUBE_TIPOS_.indexOf(tipo) < 0) return { error: 'tipo: imagen, video o texto.' };
  if (!texto) return { error: 'Falta el texto (el prompt).' };
  if (texto.length > NUBE_TEXTO_MAX_) return { error: 'El texto es muy largo (máximo ' + NUBE_TEXTO_MAX_ + ' letras).' };
  if (!String(o.para || '').trim()) return { error: 'Falta «para»: quién lo pide (así el gasto dice en qué se fue).' };
  var s = typeof cuatroSecreto_ === 'function' ? cuatroSecreto_(texto) : ''; if (s) return { error: s };
  var r = { tipo: tipo, texto: texto, para: String(o.para).trim().slice(0, 60) };
  if (tipo === 'texto') { var m = nubeModeloTexto_(o.canal, o.creativo === true, hayCreativo, hayRapido); if (m.error) return m; r.canal = String(o.canal).trim().toLowerCase(); r.modelo = m.modelo; }
  else { r.aspecto = NUBE_ASPECTOS_[tipo].indexOf(o.aspecto) >= 0 ? o.aspecto : (tipo === 'video' ? '9:16' : '1:1'); }
  if (tipo === 'video') r.segundos = Math.max(1, Math.min(5, Math.round(Number(o.segundos) || 2)));
  return r;
}

/* Pedir un trabajo: entra a la cola y, si la máquina está apagada y el tope lo deja, la prende. */
function nubePedir_(o, por) {
  var maq = nubeJson_('NUBE_IA_MAQUINA', {}) || {};
  var r = nubeRevisar_(o || {}, !!(maq.modelo_creativo && maq.modelo_creativo.ollama), !!(maq.modelo_rapido && maq.modelo_rapido.ollama));
  if (r.error) return { ok: false, error: r.error };
  var t = nubeConCandado_(function (cola) {
    if (cola.filter(function (x) { return x.estado === 'pendiente'; }).length >= NUBE_MAX_PENDIENTES_) return { error: 'Ya hay ' + NUBE_MAX_PENDIENTES_ + ' trabajos esperando a la IA local.' };
    var ahora = Date.now(), x = Object.assign({ id: 'nia' + ahora.toString(36) + Math.floor(Math.random() * 1296).toString(36), estado: 'pendiente', creada: ahora, por: String(por || '').slice(0, 60) }, r);
    cola.unshift(x); return x;
  });
  if (t.error || t.ok === false) return { ok: false, error: t.error };
  var e = nubeEncender_('trabajo ' + t.id);
  return { ok: true, tarea: nubePublica_(t), maquina: e.ok ? (e.ya ? 'encendida' : 'prendiendo') : 'no prendió', aviso: e.ok ? '' : e.error };
}

/* El resultado de un trabajo (para el robot y para generarVideoEstado_). */
function nubeResultado_(id) {
  id = String(id || '');
  var t = nubeOrdenar_(nubeCola_(), Date.now()).filter(function (x) { return x.id === id; })[0];
  if (!t) return { ok: false, error: 'No conozco ese trabajo de la IA local (se guardan 7 días).' };
  var o = nubePublica_(t); if (t.tipo === 'texto' && t.estado === 'hecha') o.texto = nubeP_().getProperty(NUBE_RES_PROP_ + id) || '';
  return Object.assign({ ok: true }, o);
}

/* ── doPost { nubeIa: 1, llave, maquina, op }: la máquina. Sin la llave no hace nada y nunca la devuelve. ── */
function nubePuenteApi_(b) {
  b = b || {};
  var llave = llave_(NUBE_LLAVE_PROP_);
  if (llave.length < 32) return { ok: false, error: 'Falta la llave de la IA local (Ajustes › Llaves › ' + NUBE_LLAVE_PROP_ + ').' };
  if (!sesLlaveIgual_(String(b.llave || ''), llave)) return { ok: false, error: 'llave incorrecta' };
  var maquina = String(b.maquina || '').replace(/[^\w.\-]/g, '').slice(0, 40) || NUBE_VM_;
  if (b.op === 'hola') return nubeHola_(maquina, b);
  if (b.op === 'tomar') return nubeTomar_();
  if (b.op === 'entregar') return nubeEntregar_(b);
  if (b.op === 'adios') { try { CacheService.getScriptCache().put('nube_adios', JSON.stringify({ t: Date.now(), motivo: String(b.motivo || '').slice(0, 120) }), 21600); } catch (e) {} return { ok: true }; }
  return { ok: false, error: 'op: hola, tomar, entregar o adios' };
}
function nubeHola_(maquina, b) {
  var P = nubeP_(), info = { maquina: maquina, version: String(b.version || '').slice(0, 10), gpu: String(b.gpu || '').slice(0, 120), t: Date.now(),
    instalado_s: Number(b.instalado_s) || 0, fallo: String(b.fallo || '').slice(0, 300) };
  var mc = b.modelo_creativo;
  if (mc && typeof mc === 'object') info.modelo_creativo = { ollama: mc.ollama === 'alma-creativo' ? 'alma-creativo' : '', nombre: String(mc.nombre || '').slice(0, 80),
    quant: String(mc.quant || '').slice(0, 12), size_gb: Number(mc.size_gb) || 0, num_ctx: Number(mc.num_ctx) || 0, tokens_por_s: Number(mc.tokens_por_s) || 0, licencia: String(mc.licencia || '').slice(0, 40) };
  var mr = b.modelo_rapido;
  if (mr && typeof mr === 'object') info.modelo_rapido = { ollama: mr.ollama === 'alma-rapido' ? 'alma-rapido' : '', base_tps: Number(mr.base_tps) || 0,
    rapido_tps: Number(mr.rapido_tps) || 0, veces: Number(mr.veces) || 0, motivo: String(mr.motivo || '').slice(0, 200), medido: String(mr.medido || '').slice(0, 25) };
  if (/^[a-z][a-z0-9-]{4,61}[a-z0-9]$/.test(String(b.proyecto || '')) && /^[a-z]+-[a-z]+\d-[a-z]$/.test(String(b.zona || ''))) P.setProperty('NUBE_IA_UBICACION', JSON.stringify({ proyecto: b.proyecto, zona: b.zona }));
  P.setProperty('NUBE_IA_MAQUINA', JSON.stringify(info));
  var cfg = nubeConfig_(), inst = null; try { inst = nubeInstancia_(cfg); } catch (e) {}
  if (inst && !inst.error) nubeCuadrar_(cfg, inst);
  else if (!nubeJson_('NUBE_IA_SESION', null)) P.setProperty('NUBE_IA_SESION', JSON.stringify({ inicio: Date.now() - (info.instalado_s * 1000), trabajos_usd: 0 }));
  return { ok: true };
}
function nubeTomar_() {
  var cfg = nubeConfig_(), g = nubeGasto_(cfg);
  if (g.total_usd >= cfg.tope) return { ok: true, tarea: null, apagar: true, motivo: 'tope del mes alcanzado (US$' + cfg.tope + ')' };
  if (!nubeEncendido_()) return { ok: true, tarea: null, apagar: true, motivo: 'IA local apagada en el Hub' };
  var hay = nubeCola_().some(function (t) { return t.estado === 'pendiente'; });
  if (!hay) return { ok: true, tarea: null, espera: 10 };
  return nubeConCandado_(function (cola) {
    var t = cola.filter(function (x) { return x.estado === 'pendiente'; }).sort(function (a, b) { return a.creada - b.creada; })[0];
    if (!t) return { ok: true, tarea: null, espera: 10 };
    t.estado = 'tomada'; t.tomada_t = Date.now();
    var o = { id: t.id, tipo: t.tipo, texto: t.texto };
    ['aspecto', 'segundos', 'canal', 'modelo'].forEach(function (k) { if (t[k] != null) o[k] = t[k]; });
    return { ok: true, tarea: o };
  });
}
function nubeEntregar_(b) {
  var cfg = nubeConfig_(), id = String(b.id || ''), archivo = null, res = '';
  var seg = Math.max(0, Math.min(7200, Number(b.segundos_gpu) || 0)), usd = Math.round(seg / 3600 * cfg.tarifa * 10000) / 10000;
  var t0 = nubeCola_().filter(function (x) { return x.id === id; })[0];
  if (!t0 || t0.estado !== 'tomada') return { ok: false, error: 'Ese trabajo ya no está tomado (venció o se borró).' };
  if (b.ok === true && t0.tipo !== 'texto' && b.archivo_b64) {
    try {
      var ext = /^(png|jpg|jpeg|webp|mp4|webm)$/.test(String(b.extension || '')) ? b.extension : (t0.tipo === 'video' ? 'mp4' : 'png');
      var bytes = Utilities.base64Decode(String(b.archivo_b64));
      var nombre = 'local-' + t0.tipo + '-' + Utilities.formatDate(new Date(), CFG.TZ, 'yyyyMMdd-HHmmss') + '-' + genSlug_(t0.para) + '.' + ext;
      archivo = genGuardar_(Utilities.newBlob(bytes, t0.tipo === 'video' ? 'video/mp4' : 'image/' + (ext === 'jpg' ? 'jpeg' : ext)), nombre);
    } catch (e) { b.ok = false; b.resumen = 'No pude guardar el archivo: ' + String(e).slice(0, 100); }
  }
  if (b.ok === true && t0.tipo !== 'texto' && !archivo) { b.ok = false; b.resumen = b.resumen || 'La máquina dijo que terminó pero no mandó el archivo.'; }
  if (b.ok === true && t0.tipo === 'texto') res = secretosTexto_(String(b.texto || '')).slice(0, NUBE_RES_MAX_);
  var r = nubeConCandado_(function (cola) {
    var t = cola.filter(function (x) { return x.id === id; })[0];
    if (!t || t.estado !== 'tomada') return { ok: false, error: 'Ese trabajo ya no está tomado.' };
    t.estado = b.ok === true ? 'hecha' : 'fallo'; t.fin_t = Date.now(); t.segundos_gpu = seg; t.usd = usd;
    t.resumen = secretosTexto_(String(b.resumen || '')).slice(0, 300); if (b.detalle) t.detalle = String(b.detalle).slice(0, 60);
    if (archivo) t.archivo = archivo;
    return { ok: true };
  });
  if (!r.ok) return r;
  if (res) nubeP_().setProperty(NUBE_RES_PROP_ + id, res);
  var s = nubeJson_('NUBE_IA_SESION', null); if (s) { s.trabajos_usd = Math.round(((Number(s.trabajos_usd) || 0) + usd) * 10000) / 10000; nubeP_().setProperty('NUBE_IA_SESION', JSON.stringify(s)); }
  try { genAnotar_({ tipo: t0.tipo, ruta: 'local', modelo: t0.tipo === 'video' ? 'Wan 2.2 TI2V 5B (local)' : t0.tipo === 'imagen' ? 'FLUX.1 schnell (local)' : t0.modelo, usd: usd, ms: seg * 1000,
    para: t0.para, detalle: (b.detalle || '') + ' · ' + seg + ' s de GPU', ok: b.ok === true }); } catch (e) {}
  return { ok: true };
}

/* La guía de Cloud Shell: hace falta sin la llave del puente o si Google dice que la cuenta del Hub no tiene permiso.
   «linea_datos» lleva el proyecto y la cuenta ya puestos (solo si pasan su forma; va a Juan por Alma, nunca al repo). Pura. */
function nubeGuia_(proyecto, cuentaEmail, llaveOk, instCode) {
  var p = /^[a-z][a-z0-9-]{4,61}[a-z0-9]$/.test(String(proyecto || '')) ? proyecto : '';
  var c = /^[a-z0-9-]+@[a-z0-9-]+\.iam\.gserviceaccount\.com$/.test(String(cuentaEmail || '')) ? cuentaEmail : '';
  var datos = (p ? 'PROJECT_ID=' + p + ' ' : '') + (c ? 'CUENTA_HUB=' + c + ' ' : '');
  return { hace_falta: !llaveOk || instCode === 403, abrir: NUBE_GUIA_ABRIR_, linea: NUBE_GUIA_LINEA_,
    linea_datos: datos ? NUBE_GUIA_LINEA_.replace(/bash (~\/hub-spacioam\/docs\/infra\/nube-ia-setup\.sh)$/, datos + 'bash $1') : NUBE_GUIA_LINEA_ };
}

/* ── El estado: todo lo que hace falta saber, sin llaves ni ids sensibles en la respuesta pública. ── */
function nubeEstado_() {
  var cfg = nubeConfig_(), inst = cfg.proyecto ? nubeInstancia_(cfg) : { error: 'Falta el proyecto.' };
  if (!inst.error) nubeCuadrar_(cfg, inst);
  var falta = [];
  var llaveOk = llave_(NUBE_LLAVE_PROP_).length >= 32;
  if (!llaveOk) falta.push('La llave NUBE_IA_LLAVE en Ajustes › Llaves (la muestra UNA vez docs/infra/nube-ia-setup.sh).');
  if (!cfg.cuenta) falta.push('La cuenta de servicio del cerebro (BQ_CUENTA y BQ_PROYECTO).');
  if (inst.error) falta.push(inst.error);
  var adios = null; try { adios = JSON.parse(CacheService.getScriptCache().get('nube_adios') || 'null'); } catch (e) {}
  return { ok: true, encendida: nubeEncendido_(), maquina: inst.error ? null : { estado: inst.estado, tipo: inst.tipo, spot: inst.spot, zona: cfg.zona },
    gasto: nubeGasto_(cfg), tarifa_hora: cfg.tarifa, registro_mes: nubeJson_('NUBE_IA_MES', null), sesion: nubeJson_('NUBE_IA_SESION', null),
    info: nubeJson_('NUBE_IA_MAQUINA', null), ultimo_adios: adios, falta: falta,
    cuenta_hub: cfg.cuenta ? cfg.cuenta.email : '', proyecto: cfg.proyecto,
    guia: nubeGuia_(cfg.proyecto, cfg.cuenta ? cfg.cuenta.email : '', llaveOk, inst.code || 0),
    cola: nubeOrdenar_(nubeCola_(), Date.now()).map(nubePublica_) };
}

/* Robot de Claude: nube_ia_estado · nube_ia_pedir { tipo, texto, para, aspecto?, segundos?, canal?, creativo? } ·
   nube_ia_resultado { tarea } · nube_ia_encender · nube_ia_apagar · nube_ia_preparar (crea o actualiza la máquina). */
function nubeRobot_(b) {
  b = b || {};
  switch (b.action) {
    case 'nube_ia_pedir': return nubePedir_(b, 'Claude (robot)');
    case 'nube_ia_resultado': return nubeResultado_(b.tarea);
    case 'nube_ia_encender': return nubeEncender_('robot');
    case 'nube_ia_apagar': return nubeApagar_('robot');
    case 'nube_ia_preparar': {
      var r = paraAlmaGh_('POST', '/repos/' + PARA_ALMA_REPO_ + '/dispatches', { event_type: 'nube-ia', client_payload: { accion: b.borrar_maquina === true ? 'borrar-maquina' : 'crear-o-actualizar', packs_extra: /^\d{2}(,\d{2})*$/.test(String(b.packs_extra || '')) ? b.packs_extra : '' } });
      return { ok: !!r && (r.code === 204 || r.code === 200), lanzado: r ? r.code : 0, mensaje: 'Workflow «IA local en la nube» lanzado: crea o actualiza la máquina; el primer encendido instala (~45 min) y se apaga sola.' };
    }
  }
  return nubeEstado_();
}
