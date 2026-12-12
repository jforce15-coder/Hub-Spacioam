/* Protección de las instrucciones de Alma en la voz (#498 T3; apps-script/vozproteccion.js), con dobles de ElevenLabs y
   de Google: sin internet. 12-nov: la protección integrada «Prompt Injection» de ElevenLabs colgó una llamada de Juan
   mientras le pedía a Alma mejorar su prompt. Revisa lo que el Hub sincroniza y quién recibe la marca del principal:
   1. la marca: 16 caracteres al azar, guardada en las Propiedades del script, estable; solo el principal la recibe;
   2. la protección: integrada apagada, la personalizada cuelga (end_call; retry ya solo se acepta en blocking), en streaming, con la marca y la variable
      {{marca_principal}} en su texto, y un aviso de reintento sin {{trigger_reason}} ni el código;
   3. la sincronización: un solo PATCH que apaga contenido y moderación (Decisión 036), deja el enfoque, las otras personalizadas y los placeholders como estaban, agrega «ninguna» como
      valor por defecto, no repite si nada cambió y no guarda la huella si ElevenLabs falla;
   4. la llamada: por teléfono (vozInicio_) y desde la app (vozWebInicio_) solo el principal lleva el código; el equipo,
      un huésped, un número desconocido y quien solo dice ser Juan llevan «ninguna»;
   5. el prompt de Alma (el modelo que habla) nunca menciona la marca.
   node .github/voz-proteccion.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

/* Lo que tiene hoy el agente en ElevenLabs (12-nov), más otra personalizada que el Hub no debe tocar. */
const ACTUAL = () => ({
  version: '1', focus: { is_enabled: true }, prompt_injection: { is_enabled: true }, synthetic_voice: { is_enabled: false },
  content: { execution_mode: 'streaming', config: { sexual: { is_enabled: true, threshold: 0.3 } }, trigger_action: { type: 'end_call' } },
  moderation: { execution_mode: 'streaming', config: { harassment: { is_enabled: true, threshold: 0.8 } } },
  custom: { config: { configs: [{ name: 'Otra', prompt: 'no hables de política', is_enabled: true }] } }
});
const PH = () => ({ quien_llama: 'Número no identificado' });

function caja(props, agente) {
  const llamadas = [];
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, encodeURIComponent,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    Utilities: {
      getUuid: () => crypto.randomUUID(), base64Encode: b => Buffer.from(b).toString('base64'),
      computeDigest: (a, s) => [...crypto.createHash('sha256').update(String(s)).digest()], DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }
    },
    esAdminPrincipal_: a => !!(a && a.principal),
    uf_: (url, o) => {
      o = o || {}; llamadas.push({ url, metodo: o.method || 'get', cuerpo: o.payload ? JSON.parse(o.payload) : null, llave: (o.headers || {})['xi-api-key'] });
      if ((o.method || 'get') === 'get') return { getResponseCode: () => agente.get || 200, getContentText: () => JSON.stringify({ platform_settings: { guardrails: agente.guardrails }, conversation_config: { agent: { dynamic_variables: { dynamic_variable_placeholders: agente.ph } } } }) };
      const code = agente.patch || 200;
      if (code < 300) { const b = JSON.parse(o.payload); agente.guardrails = b.platform_settings.guardrails; agente.ph = b.conversation_config.agent.dynamic_variables.dynamic_variable_placeholders; }
      return { getResponseCode: () => code, getContentText: () => (code < 300 ? '{}' : '{"detail":"mal"}') };
    }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'vozproteccion.js'), 'utf8'), ctx);
  return { ctx, llamadas };
}

/* 1. La marca */
{ const props = {}, c = caja(props, {});
  const m = c.ctx.vozMarcaPrincipal_();
  ok(/^[a-f0-9]{16}$/.test(m) && props.VOZ_MARCA_PRINCIPAL === m, 'la marca del principal: 16 caracteres al azar, guardada en VOZ_MARCA_PRINCIPAL');
  ok(c.ctx.vozMarcaPrincipal_() === m, 'la marca es estable (no cambia en cada llamada)');
  ok(c.ctx.vozMarcaPara_({ principal: true }) === m, 'el administrador principal recibe el código');
  ok(c.ctx.vozMarcaPara_({ principal: false, rol: 'admin' }) === 'ninguna' && c.ctx.vozMarcaPara_(null) === 'ninguna', 'un administrador del equipo o nadie: «ninguna»');
  c.ctx.esAdminPrincipal_ = () => { throw new Error('hoja caída'); };
  ok(c.ctx.vozMarcaPara_({ principal: true }) === 'ninguna', 'si no se puede saber quién es: «ninguna» (falla del lado seguro)');
  const props2 = { VOZ_MARCA_PRINCIPAL: 'soy juan' }; const c2 = caja(props2, {});
  ok(/^[a-f0-9]{16}$/.test(c2.ctx.vozMarcaPrincipal_()), 'una marca rara en la propiedad se cambia por una buena'); }

/* 2. La protección */
{ const c = caja({}, {}), m = c.ctx.vozMarcaPrincipal_(), cfg = c.ctx.vozProteccionConfig_(m);
  ok(cfg.is_enabled === false && cfg.trigger_action.type === 'end_call', 'la personalizada queda guardada pero APAGADA: colgaba en el saludo (16-nov)');
  ok(cfg.execution_mode === 'streaming', 'en streaming: no suma espera a cada respuesta');
  ok(['gemini-2.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.5-flash', 'claude-haiku-4-5', 'claude-sonnet-4-6', 'gpt-5.4-nano', 'gpt-5.4-mini'].indexOf(cfg.model) >= 0, 'un modelo que ElevenLabs acepta: ' + cfg.model);
  ok(cfg.history_message_count >= 1 && cfg.history_message_count <= 100, 've lo último que dijo la persona (history_message_count ' + cfg.history_message_count + ')');
  ok(cfg.prompt.split('{{marca_principal}}').length === 2 && cfg.prompt.indexOf(m) >= 0, 'el texto compara {{marca_principal}} con el código');
  ok(cfg.prompt.length <= 10000 && cfg.name.length <= 500, 'dentro de los límites de ElevenLabs (' + cfg.prompt.length + ' caracteres)');
  ok(/soy Juan/.test(cfg.prompt) && /nunca la conversación/.test(cfg.prompt), 'decir «soy Juan» en la conversación no cuenta');
  ok(/reglas de la casa/.test(cfg.prompt), 'no bloquea lo normal con huéspedes (reglas de la casa, horarios, reservas)');
  ok(!cfg.trigger_action.feedback && JSON.stringify(cfg.trigger_action).indexOf(m) < 0, 'al colgar no se dice ni el motivo ni el código');
  const g = c.ctx.vozProteccionAplicar_(ACTUAL(), cfg);
  ok(g.prompt_injection.is_enabled === false, 'la integrada «Prompt Injection» (cuelga) queda apagada');
  ok(g.content.config.sexual.is_enabled === false && g.content.config.sexual.threshold === 0.3 && g.content.trigger_action.type === 'end_call' && g.content.execution_mode === 'streaming', 'contenido: cada categoría apagada, con su umbral guardado (Decisión 036)');
  ok(g.moderation.config.harassment.is_enabled === false && g.moderation.config.harassment.threshold === 0.8, 'moderación: «harassment» apagada (11-dic colgó a Juan en el saludo con 0.895 > 0.8)');
  ok(g.focus.is_enabled === true, 'el enfoque queda como estaba');
  const otra = c.ctx.vozProteccionAplicar_(g, cfg).custom.config.configs;
  ok(otra.length === 2 && otra[0].name === 'Otra' && otra.filter(x => x.name === cfg.name).length === 1, 'la otra personalizada sigue y la nuestra no se duplica');
  ok(c.ctx.vozProteccionAlDia_(g, cfg) && !c.ctx.vozProteccionAlDia_(ACTUAL(), cfg), 'sabe si ElevenLabs ya está como dice el código');
  { const g2 = JSON.parse(JSON.stringify(g)); g2.moderation.config.harassment.is_enabled = true; ok(!c.ctx.vozProteccionAlDia_(g2, cfg), 'si contenido o moderación están prendidos, no está al día'); } }

/* 3. La sincronización */
{ const props = {}, ag = { guardrails: ACTUAL(), ph: PH() }, c = caja(props, ag);
  ok(c.ctx.vozProteccionSiCambio_(false).ok === false && !c.llamadas.length, 'sin ELEVENLABS_KEY: no llama a ElevenLabs'); }
{ const props = { ELEVENLABS_KEY: 'k', ELEVENLABS_AGENT_ID: 'agente' }, ag = { guardrails: ACTUAL(), ph: PH() }, c = caja(props, ag);
  const r = c.ctx.vozProteccionSiCambio_(false), patch = c.llamadas.filter(l => l.metodo === 'patch');
  ok(r.ok && r.accion === 'end_call' && patch.length === 1, 'la primera vez: un solo PATCH al agente');
  const b = patch[0].cuerpo;
  ok(Object.keys(b).sort().join() === 'conversation_config,platform_settings' && Object.keys(b.platform_settings).join() === 'guardrails', 'el PATCH solo toca las protecciones y las variables');
  ok(b.conversation_config.agent.dynamic_variables.dynamic_variable_placeholders.marca_principal === 'ninguna' && b.conversation_config.agent.dynamic_variables.dynamic_variable_placeholders.quien_llama === 'Número no identificado',
    'agrega «ninguna» como valor por defecto de {{marca_principal}} y deja {{quien_llama}}');
  ok(b.platform_settings.guardrails.prompt_injection.is_enabled === false && b.platform_settings.guardrails.custom.config.configs.some(x => (x.trigger_action || {}).type === 'end_call' && x.prompt.indexOf(props.VOZ_MARCA_PRINCIPAL) >= 0) && b.platform_settings.guardrails.content.config.sexual.is_enabled === false,
    'sube la integrada apagada y la personalizada con la marca de las Propiedades');
  const antes = c.llamadas.length; c.ctx.vozProteccionSiCambio_(false);
  ok(c.llamadas.length === antes, 'si nada cambió: no vuelve a llamar (huella)');
  props.VOZ_PROTECCION_T = String(Date.now() - 25 * 3600000); c.ctx.vozProteccionSiCambio_(false);
  ok(c.llamadas.length === antes + 1 && c.llamadas[antes].metodo === 'get', 'una vez al día la lee y, si sigue igual, no la cambia');
  ag.guardrails.prompt_injection.is_enabled = true; c.ctx.vozProteccionSiCambio_(true);
  ok(c.llamadas.filter(l => l.metodo === 'patch').length === 2 && ag.guardrails.prompt_injection.is_enabled === false, 'si alguien la prendió a mano, la vuelve a dejar como dice el código');
  ag.guardrails.moderation.config.harassment.is_enabled = true; props.VOZ_PROTECCION_T = String(Date.now() - 25 * 3600000); c.ctx.vozProteccionSiCambio_(false);
  ok(c.llamadas.filter(l => l.metodo === 'patch').length === 3 && ag.guardrails.moderation.config.harassment.is_enabled === false, 'si alguien prende a mano la moderación, en la vuelta diaria la vuelve a apagar');
  ok(JSON.stringify(c.llamadas).indexOf(props.VOZ_MARCA_PRINCIPAL) >= 0 && String(props.VOZ_PROTECCION).indexOf(props.VOZ_MARCA_PRINCIPAL) < 0, 'el estado guardado (VOZ_PROTECCION) no lleva el código'); }
{ const props = { ELEVENLABS_KEY: 'k', ELEVENLABS_AGENT_ID: 'agente' }, ag = { guardrails: ACTUAL(), ph: PH(), patch: 422 }, c = caja(props, ag);
  const r = c.ctx.vozProteccionSiCambio_(false);
  ok(!r.ok && /422/.test(r.error) && !props.VOZ_PROTECCION_HUELLA, 'si ElevenLabs rechaza el cambio: lo dice y lo reintenta en la siguiente vuelta (sin huella)'); }

/* 4 y 5. La llamada y el prompt, con el Hub completo cargado (los mismos dobles que el presupuesto de los prompts). */
{ const { armar } = require('./prompts-armados.js');
  const a = armar(DIR), ctx = a._ctx;
  ok(a.voz[0].indexOf('marca_principal') < 0 && a.voz[0].indexOf('VOZ_MARCA') < 0, 'el prompt de Alma (el modelo que habla) no menciona la marca');
  const fuera = fs.readdirSync(DIR).filter(f => f.endsWith('.js') && f !== 'vozproteccion.js' && /\{\{marca_principal\}\}/.test(fs.readFileSync(path.join(DIR, f), 'utf8')));
  ok(!fuera.length, '{{marca_principal}} solo está en el texto de la protección' + (fuera.length ? ': también en ' + fuera.join(', ') : ''));
  const mem = {}; ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty() {} }) };
  ctx.Utilities.getUuid = () => crypto.randomUUID();
  const JUAN = { email: 'juan@x', nombre: 'Juan', principal: true, tels: ['50211110000'] }, ANA = { email: 'ana@x', nombre: 'Ana', principal: false, rol: 'admin', tels: ['50222220000'] };
  const por = { '50211110000': { caller_type: 'juan', caller_name: 'Juan' }, '50222220000': { caller_type: 'equipo', caller_name: 'Ana' }, '50233330000': { caller_type: 'externo', verified: true, code: 'HM1', guest_name: 'Huésped Prueba' } };
  Object.assign(ctx, {
    vozLookup_: b => por[b.caller_id] || {}, adminsOp_: () => [JUAN, ANA], adminPorTel_: t => [JUAN, ANA].filter(x => x.tels[0] === t)[0] || null,
    esAdminPrincipal_: x => !!(x && x.principal), contextoReciente_: () => null, encargoAbierto_: () => null,
    vozWebAdmin_: ses => (ses && ses.email === 'juan@x' ? JUAN : ses && ses.email === 'ana@x' ? ANA : null), vozWebFicha_: () => 'ficha', saludosVoz_: () => [],
    calleSueno_: () => ({}), personalidadFicha_: () => null, retFicha_: () => null, vozWebToken_: () => 'tok', vozWebTiempos_: () => {}
  });
  mem.ELEVENLABS_KEY = 'k'; mem.ELEVENLABS_AGENT_ID = 'agente';
  const ufBase = ctx.uf_;   // la ficha de la app trae siempre su URL firmada (vozacceso.js)
  ctx.uf_ = (url, o) => (/get-signed-url/.test(url) ? { getResponseCode: () => 200, getContentText: () => '{"signed_url":"wss://firmada"}' } : ufBase(url, o));
  const marca = vm.runInContext('vozMarcaPrincipal_()', ctx);
  const tel = t => vm.runInContext('vozInicio_(' + JSON.stringify({ caller_id: t }) + ')', ctx).dynamic_variables.marca_principal;
  ok(tel('50211110000') === marca, 'por teléfono: el número del principal lleva el código');
  ok(tel('50222220000') === 'ninguna', 'por teléfono: un administrador del equipo lleva «ninguna»');
  ok(tel('50233330000') === 'ninguna' && tel('50299990000') === 'ninguna', 'por teléfono: un huésped o un número desconocido lleva «ninguna»');
  const web = e => { ctx.SES_ = { email: e }; return (vm.runInContext('vozWebInicio_(SES_, true, true)', ctx).dynamic_variables || {}).marca_principal; };
  ok(web('juan@x') === marca, 'desde la app: la sesión del principal lleva el código');
  ok(web('ana@x') === 'ninguna', 'desde la app: la sesión de alguien del equipo lleva «ninguna»');
  ok(vm.runInContext('vozWebInicio_({ email: "nadie@x" }, true, true)', ctx).ok === false, 'sin sesión de administrador no hay ficha ni marca');
  const sal = vm.runInContext('vozInicio_({ caller_id: "50211110000", saliente: true })', ctx).dynamic_variables.marca_principal;
  ok(sal === marca, 'si Alma llama al principal (saliente), también lleva el código'); }

/* 6. #826 (18-nov): voz_estado muestra también las protecciones de contenido («Violence» colgó una llamada mientras decía
   integrada=false). */
{ const c = caja({}, {});
  const g = ACTUAL(); g.content.config.violence = { is_enabled: true, threshold: 0.5 }; g.prompt_injection.is_enabled = false;
  const r = c.ctx.vozProteccionResumen_(g);
  ok(r.integrada === false, 'resumen: la integrada (Prompt Injection) apagada se ve apagada');
  ok(r.contenido && r.contenido.activas.indexOf('violence (0.5)') >= 0 && r.contenido.accion === 'end_call', 'resumen: muestra la protección de contenido «violence» con su umbral y que cuelga');
  ok(r.cuelgan.indexOf('contenido: violence (0.5)') >= 0 && r.cuelgan.indexOf('moderación: harassment (0.8)') >= 0, 'resumen: «cuelgan» lista todo lo que puede colgar la llamada');
  ok(JSON.stringify(c.ctx.vozProteccionResumen_({}).cuelgan) === '[]', 'resumen: sin protecciones, nada cuelga');
  { const ap = c.ctx.vozProteccionAplicar_(g, c.ctx.vozProteccionConfig_('x'));
    ok(ap.content.config.violence.is_enabled === false && ap.content.config.violence.threshold === 0.5, 'al sincronizar, «violence» queda apagada con su umbral (#826)');
    ok(JSON.stringify(c.ctx.vozProteccionResumen_(ap).cuelgan.filter(x => /^(contenido|moderación):/.test(x))) === '[]', 'después de sincronizar, nada de contenido ni moderación cuelga la llamada (#1564)'); } }

/* 7. Guardia 18-nov: voz_conv marca la llamada donde el usuario habló y el agente nunca contestó (sin leer el texto). */
{ const vc = { String, Number, Object, Array, JSON, Math, RegExp, Date }; vm.createContext(vc);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'voz.js'), 'utf8'), vc, { filename: 'voz.js' }); const T = vc.vozConvTurnos_;
  const r = T([{ role: 'user', message: 'Hola Alma, necesito que le respondas al inquiry de Mónaco y luego', time_in_call_secs: 3 }]);
  ok(r.usuario === 1 && r.agente === 0 && r.sin_respuesta === true && r.ultimo_usuario_s === 3 && r.palabras_ultimo === 12, 'voz_conv: 1 turno del usuario y 0 del agente → sin_respuesta, con su segundo y sus palabras');
  ok(T([{ role: 'agent', message: 'Hola' }, { role: 'user', message: 'gracias', time_in_call_secs: 9 }, { role: 'agent', message: 'Con gusto' }]).sin_respuesta === false, 'voz_conv: si el agente contestó después, no es sin_respuesta');
  ok(T([]).sin_respuesta === false && T(null).usuario === 0, 'voz_conv: sin turnos (la llamada no arrancó) no se marca sin_respuesta'); }

process.exit(fallo);
