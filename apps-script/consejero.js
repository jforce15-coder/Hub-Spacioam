/* Spacio AM · Consejero (Juan, 10-dic-2026: «Consejero Fable solo para lo difícil», ajustes del mapa «Una conversación con
   Alma», lo que adaptamos de Chase AI).
   El modelo más fuerte NO hace el trabajo: le da a Claude Sonnet (la secretaria, opAgenteBucle_) un plan cuando lo difícil
   lo pide (herramienta consejo, agente.js). Reglas:
   · Solo por escrito (AG_SOLO_ESCRITO_): la llamada y el Modo calle no pueden esperar a un modelo lento.
   · Una vez por pedido (ctx.consejos).
   · El recibo lo anota (RECIBO_.consejero → el cerebro termina en «+ consejero», recibos.js); IA_USO lo nombra «Consejero».
   · La propiedad CONSEJERO_MODELO cambia el modelo; '0' lo apaga. */

var CONSEJERO_MODELO_ = 'claude-fable-5-2';
var CONSEJERO_PROMPT_ = 'Eres el consejero de Alma (Spacio AM). No haces el trabajo ni usas herramientas: le das a Claude Sonnet un plan. ' +
  'Responde en español, máximo 12 líneas: 1) qué es lo difícil, 2) el plan en 3 a 6 pasos con qué herramienta o dato usar, ' +
  '3) qué verificar antes de dar por hecho algo, 4) qué NO hacer. Si algo envía, gasta o publica, recuerda que necesita el sí de Juan.';

function consejeroModelo_() {
  var p = ''; try { p = String(PropertiesService.getScriptProperties().getProperty('CONSEJERO_MODELO') || '').trim(); } catch (e) {}
  return p === '0' ? '' : (p || CONSEJERO_MODELO_);
}
function consejeroPedir_(adm, inp, ctx) {
  inp = inp || {}; ctx = ctx || {};
  var modelo = consejeroModelo_();
  if (!modelo) return { ok: false, error: 'El consejero está apagado.' };
  if ((ctx.consejos || 0) >= 1) return { ok: false, error: 'Ya pediste consejo en este turno: sigue con ese plan.' };
  ctx.consejos = (ctx.consejos || 0) + 1;
  if (typeof RECIBO_ !== 'undefined' && RECIBO_) RECIBO_.consejero = 1;
  var t = '';
  try {
    t = claude_(modelo, 1200, CONSEJERO_PROMPT_, 'EL PROBLEMA:\n' + String(inp.problema || '').slice(0, 3000) + '\n\nLO QUE YA SÉ:\n' + String(inp.contexto || '').slice(0, 6000), null);
  } catch (e) { console.error('consejeroPedir_: ' + e); }
  t = String(t || '').trim();
  if (!t) return { ok: false, error: 'El consejero no contestó; sigue con tu mejor plan.' };
  return { ok: true, plan: t };
}
