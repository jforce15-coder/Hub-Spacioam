/* ═══ EL PELDAÑO DE LA MAC (Juan, 20-dic-2026: «Tener el modelo Mac Mini en la Mac Mini y aparte tenemos que tener un modelo en la
   nube y … en los dispositivos») ═════════════════════════════════════════════════════════════════════════════════════════════
   La ruta «mac-local» de la tabla de rutas (IA_RUTAS_, ia.js): un modelo abierto (Ollama, el mismo qwen3:4b que la nube) que corre en
   la Mac de IA local. La Mac no abre puertos (Decisión 085): su puente le pregunta al Hub. Para que una consulta no espere los 20 s
   del puente de escritorio, la pregunta de texto es una espera larga: el puente pregunta «texto_tomar» y el Hub le contesta en cuanto
   hay una consulta (o a los 20 s, sin nada). Lo que va y vuelve tiene la forma de los modelos abiertos (iaAbiertoCuerpo_ y
   iaAbiertoRespuesta_, ia.js): un solo traductor para la nube y la Mac. Decisión 192 (docs/decisiones/192-peldano-de-la-mac.md)

   Reglas que este archivo no deja romper:
   · Solo consultas (datos 'consulta' en la tabla): nada de huéspedes, envíos ni pagos. Lo que viaja ya pasó por iaCuerpoLimpio_.
   · Apagada de fábrica: IA_MAC = 1 en Ajustes › Diagnóstico la enciende. Sin un latido de la Mac en el último minuto, la ruta no se
     usa (no se espera a una Mac dormida).
   · Cada consulta la toma una sola Mac, y solo esa Mac puede entregarla. Lo que vuelve se corta a MAC_TX_BYTES_ y es dato del modelo:
     lo lee iaAbiertoRespuesta_ y, en las consultas, lo revisan los supervisores (cerebroabierto.js).
   · Todo en la caché (vence sola en minutos): la consulta nunca queda guardada en una hoja ni en las Propiedades.
   · Nada aquí guarda o imprime el texto de la consulta en el registro. */
var MAC_TX_ENCIENDE_ = 'IA_MAC';
var MAC_TX_MODELO_ = 'mac:qwen3:4b';     // el nombre con que se anota en IA_USO (la Mac corre el modelo que dice su puente.json)
var MAC_TX_ESPERA_MS_ = 30000;           // lo que el Hub espera la respuesta de la Mac (el tope del cerebro de respaldo es 60 s)
var MAC_TX_LARGO_MS_ = 20000;            // lo que dura la espera larga de «texto_tomar» sin nada que hacer
var MAC_TX_LATIDO_MS_ = 60000;           // una Mac que no preguntó en este tiempo cuenta como dormida
var MAC_TX_PASO_MS_ = 1000;
var MAC_TX_ESPERAS_MAX_ = 2;              // esperas largas a la vez: no se comen las ejecuciones del Hub que usa el chat
var MAC_TX_MAX_ = 4;                     // consultas esperando a la vez
var MAC_TX_BYTES_ = 90000;               // la caché guarda hasta 100 kB por valor
var MAC_TX_VIDA_S_ = 120;                // lo que vive en la caché una consulta o su respuesta

function macTxEncendida_() { try { return PropertiesService.getScriptProperties().getProperty(MAC_TX_ENCIENDE_) === '1'; } catch (e) { return false; } }
function macTxCache_() { try { return CacheService.getScriptCache(); } catch (e) { return null; } }
function macTxBytes_(s) { return Utilities.newBlob(String(s)).getBytes().length; }
function macTxCola_(c) { try { var l = JSON.parse(c.get('mactx_cola') || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
/* ¿Hay una Mac despierta preguntando? */
function macTxViva_(c) { c = c || macTxCache_(); return !!c && Date.now() - Number(c.get('mactx_lat') || 0) < MAC_TX_LATIDO_MS_; }

/* ── El lado del Hub ── r: la ruta; cuerpo: el de la API de Claude. → { codigo, texto } con la forma de la API de Claude, o null si la
   Mac no está (apagada, dormida o el pedido no se puede pasar a un modelo abierto): entonces sigue la próxima ruta sin esperar. */
function macTxPedir_(r, cuerpo) {
  var c = macTxCache_(); if (!c || !(macTxEncendida_() || IA_RUTAS_PRUEBA_) || !macTxViva_(c)) return null;   // el robot la prueba antes de encenderla (abiertoProbar_)
  var x = iaAbiertoCuerpo_(cuerpo, MAC_TX_MODELO_); if (!x) return null;
  var s = JSON.stringify(x); if (macTxBytes_(s) > MAC_TX_BYTES_) return null;
  var id = 'm' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);
  var puesto = conCandado_(function () {
    var l = macTxCola_(c); if (l.length >= MAC_TX_MAX_) return false;
    c.put('mactx_q_' + id, s, MAC_TX_VIDA_S_); l.push(id); c.put('mactx_cola', JSON.stringify(l), MAC_TX_VIDA_S_); return true;
  }, { espera: 3000, ocupado: false });
  if (!puesto) return null;
  var fin = Date.now() + MAC_TX_ESPERA_MS_;
  while (Date.now() < fin) {
    Utilities.sleep(MAC_TX_PASO_MS_);
    var v = c.get('mactx_r_' + id);
    if (v) { c.remove('mactx_r_' + id); return macTxLeer_(v); }
  }
  /* No llegó a tiempo: se saca de la cola si nadie la tomó; si ya la tomó, su entrega se ignora (la respuesta ya no se espera). */
  conCandado_(function () { c.put('mactx_cola', JSON.stringify(macTxCola_(c).filter(function (k) { return k !== id; })), MAC_TX_VIDA_S_); }, { espera: 2000, ocupado: null });
  c.remove('mactx_q_' + id); c.put('mactx_fuera_' + id, '1', MAC_TX_VIDA_S_);
  return { codigo: 504, texto: JSON.stringify({ error: { message: 'La Mac no contestó a tiempo.' } }) };
}
/* Lo que entregó la Mac: { ok, respuesta } (la respuesta, tal cual la dio Ollama). */
function macTxLeer_(v) {
  var o = {}; try { o = JSON.parse(v) || {}; } catch (e) {}
  if (o.ok !== true || typeof o.respuesta !== 'string') return { codigo: 502, texto: JSON.stringify({ error: { message: 'La Mac no pudo contestar.' } }) };
  return iaAbiertoRespuesta_(o.respuesta, MAC_TX_MODELO_);
}

/* ── El lado de la Mac ── op del puente (escritorio.js con su llave, o reddispositivos.js sellado). mac: quién pregunta.
   texto_tomar: espera larga; → { ok, texto: { id, cuerpo } | null, espera }. Sin nada que hacer no toma el candado. */
function macTxTomar_(mac) {
  if (!macTxEncendida_()) return { ok: true, texto: null, apagado: true, espera: 300 };
  var c = macTxCache_(); if (!c) return { ok: true, texto: null, espera: 60 };
  /* Tope de esperas a la vez: un contador que sube al empezar y baja al terminar (vence a los 30 s si una ejecución se cae). */
  var n = Number(c.get('mactx_esp') || 0);
  if (n >= MAC_TX_ESPERAS_MAX_) return { ok: true, texto: null, espera: 10 };
  c.put('mactx_esp', String(n + 1), 30);
  try { return macTxEsperar_(c, mac); } finally { c.put('mactx_esp', String(Math.max(0, Number(c.get('mactx_esp') || 1) - 1)), 30); }
}
function macTxEsperar_(c, mac) {
  var fin = Date.now() + MAC_TX_LARGO_MS_;
  c.put('mactx_lat', String(Date.now()), 600);   // una vez por pregunta: la espera dura 20 s y la Mac cuenta como dormida al minuto
  do {
    if (macTxCola_(c).length) {
      var t = conCandado_(function () {
        var l = macTxCola_(c);
        while (l.length) {
          var id = l.shift(), s = c.get('mactx_q_' + id);
          if (!s) continue;   // venció mientras esperaba
          c.put('mactx_cola', JSON.stringify(l), MAC_TX_VIDA_S_); c.remove('mactx_q_' + id); c.put('mactx_m_' + id, mac, MAC_TX_VIDA_S_);
          return { id: id, cuerpo: JSON.parse(s) };
        }
        c.put('mactx_cola', '[]', MAC_TX_VIDA_S_); return null;
      }, { espera: 3000, ocupado: null });
      if (t) return { ok: true, texto: t };
    }
    Utilities.sleep(MAC_TX_PASO_MS_);
  } while (Date.now() < fin);
  return { ok: true, texto: null, espera: 1 };
}
/* texto_entregar { id, ok, respuesta }: solo la Mac que la tomó, y solo si el Hub todavía la espera. */
function macTxEntregar_(mac, b) {
  b = b || {};
  var c = macTxCache_(), id = String(b.id || ''); if (!c || !/^m[0-9a-z]{4,20}$/.test(id)) return { ok: false, error: 'id' };
  if (c.get('mactx_m_' + id) !== mac) return { ok: false, error: 'Esa consulta no es de esta Mac (la tomó otra o ya venció).' };
  c.remove('mactx_m_' + id);
  if (c.get('mactx_fuera_' + id)) return { ok: false, error: 'Llegó tarde: el Hub ya siguió con otra ruta.' };
  var resp = b.ok === true && typeof b.respuesta === 'string' ? b.respuesta : '';   // un «no pude» no guarda nada
  if (macTxBytes_(resp) > MAC_TX_BYTES_) return { ok: false, error: 'La respuesta es demasiado larga.' };
  c.put('mactx_r_' + id, JSON.stringify({ ok: b.ok === true && !!resp, respuesta: resp }), MAC_TX_VIDA_S_);
  return { ok: true };
}
/* El estado para el robot (ia_rutas_estado): encendida y si hay una Mac despierta. Sin textos. */
function macTxEstado_() { var c = macTxCache_(); return { encendida: macTxEncendida_(), mac_despierta: !!c && macTxViva_(c), esperando: c ? macTxCola_(c).length : 0 }; }
