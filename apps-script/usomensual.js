/* ═══ REPORTE MENSUAL DE CONSUMO DE IA ═════════════════════════════════════════════════════════════════════
   El día 1 de cada mes Alma le manda a Juan por WhatsApp cuánto gastó la IA el mes anterior, y el Hub lo consulta con
   la acción «usoMensual». Sale de IA_USO (la misma hoja del tablero «usoIA»).
   · Por esfera y subcategoría: la esfera se asigna por función con la hoja IA_CATEGORIAS (patrón · esfera · subcategoría),
     que Juan puede corregir; la primera fila que coincida con «app · función» gana. Lo que no coincide queda en «Sin esfera».
   · A Juan se le dice por Proyecto › Subproyecto (Juan, 8-dic-2026: nunca por esfera; proyectoRuta_ de «app · función» con
     su subcategoría, proyectoruta.js). La esfera sigue en los datos (esferas) para el archivo.
   · Por app y por tipo de consumo (entrada, salida, caché). «Llamadas a herramientas» y «contexto del sistema» aún no se miden. */

var USOM_CAB_ = ['patron', 'esfera', 'subcategoria'];
var USOM_SEMILLA_ = [
  ['Alma voz|Notas de voz|Modo conferencia', 'Esencia', 'Hablar con Alma'],
  ['Redactar|Clasificar|Consultas|Control de calidad|decidir ruta|sin respuesta|Reviews|Hub · ajustar|^Hola', 'Propósito', 'Huéspedes'],
  ['Chat operativo|^EPI', 'Propósito', 'Operación'],
  ['Mejoras|Auto mejora|Hub · redactar', 'Propósito', 'Mejora continua'],
  ['^mi ', 'Finanzas', 'Facturas']
];
var USOM_ESFERAS_ = ['Propósito', 'Relaciones', 'Finanzas', 'Health', 'Comunidad', 'Esencia'];

function usoMesReglas_() {
  var sh = hojaCrear_('IA_CATEGORIAS', USOM_CAB_);
  if (sh.getLastRow() < 2) USOM_SEMILLA_.forEach(function (f) { sh.appendRow(celdaSegura_(f)); });
  return sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().filter(function (r) { return r[0]; }).map(function (r) {
    var re = null; try { re = new RegExp(String(r[0]), 'i'); } catch (e) {}
    var sub = String(r[2] || 'General');
    return { re: re, esfera: usoMesEsfera_(String(r[1] || 'Sin esfera'), sub), sub: sub };
  });
}
/* La esfera de una subcategoría la dice el mapa del chat (CHAT_SUBCATS_, chat.js): una sola fuente. Juan (1-dic-2026, #1164):
   «Huéspedes no debe de ir en relaciones, va en propósito pues está dentro del proyecto de Spacio AM». La hoja
   IA_CATEGORIAS ya sembrada decía Relaciones · Huéspedes: con esto vale lo del mapa aunque la fila vieja siga así. */
function usoMesEsfera_(esfera, sub) {
  var M = typeof CHAT_SUBCATS_ === 'undefined' ? {} : CHAT_SUBCATS_, ks = Object.keys(M);
  for (var i = 0; i < ks.length; i++) if ((M[ks[i]] || []).indexOf(sub) >= 0) return ks[i];
  return esfera;
}

/* mes = 'yyyy-MM' (por omisión, el mes anterior en hora de Guatemala) */
function usoMensual_(mes) {
  var ahora = new Date();
  if (!/^\d{4}-\d{2}$/.test(String(mes || ''))) mes = Utilities.formatDate(new Date(ahora.getTime() - Number(Utilities.formatDate(ahora, CFG.TZ, 'd')) * 86400000), CFG.TZ, 'yyyy-MM');
  var y = +mes.slice(0, 4), m = +mes.slice(5, 7), ant = Utilities.formatDate(new Date(Date.UTC(y, m - 2, 15)), 'UTC', 'yyyy-MM');
  var reglas = usoMesReglas_(), esf = {}, proy = {}, apps = {}, items = {}, tipo = { entrada: 0, salida: 0, cache: 0 }, tot = { usd: 0, n: 0 }, usdAnt = 0;
  var sh = ssAlma_().getSheetByName('IA_USO');
  if (sh && sh.getLastRow() >= 2) {
    var n = sh.getLastRow(), ini = Math.max(2, n - 60000);
    sh.getRange(ini, 1, n - ini + 1, USO_CAB_.length).getValues().forEach(function (v) {
      var t = v[0] instanceof Date ? v[0] : new Date(v[0]); if (isNaN(t)) return;
      var mm = Utilities.formatDate(t, CFG.TZ, 'yyyy-MM'), usd = +v[10] || 0;
      if (mm === ant) { usdAnt += usd; return; }
      if (mm !== mes) return;
      var app = String(v[1] || 'ALMA'), fn = String(v[2] || 'Otro'), clave = app + ' · ' + fn;
      var r = reglas.filter(function (x) { return x.re && x.re.test(clave); })[0] || { esfera: 'Sin esfera', sub: 'General' };
      var E = esf[r.esfera] = esf[r.esfera] || { esfera: r.esfera, usd: 0, subs: {} };
      E.usd += usd; E.subs[r.sub] = (E.subs[r.sub] || 0) + usd;
      var ru = proyectoRuta_({ titulo: clave, subcategoria: r.sub, esfera: r.esfera === 'Sin esfera' ? '' : r.esfera }), Pr = proy[ru.proyecto] = proy[ru.proyecto] || { proyecto: ru.proyecto, usd: 0, subs: {} };
      Pr.usd += usd; Pr.subs[ru.subproyecto] = (Pr.subs[ru.subproyecto] || 0) + usd;
      apps[app] = (apps[app] || 0) + usd; items[clave] = (items[clave] || 0) + usd;
      tipo.entrada += +v[6] || 0; tipo.salida += +v[7] || 0; tipo.cache += (+v[8] || 0) + (+v[9] || 0);
      tot.usd += usd; tot.n++;
    });
  }
  var r2 = function (x) { return Math.round(x * 100) / 100; }, orden = function (o) { return Object.keys(o).map(function (k) { return { nombre: k, usd: r2(o[k]) }; }).sort(function (a, b) { return b.usd - a.usd; }); };
  return { ok: true, mes: mes, total: { usd: r2(tot.usd), llamadas: tot.n }, mes_anterior: { mes: ant, usd: r2(usdAnt) },
    esferas: Object.keys(esf).map(function (k) { var E = esf[k]; return { esfera: E.esfera, usd: r2(E.usd), subcategorias: orden(E.subs) }; }).sort(function (a, b) { return b.usd - a.usd; }),
    proyectos: Object.keys(proy).map(function (k) { var P = proy[k]; return { proyecto: P.proyecto, usd: r2(P.usd), subproyectos: orden(P.subs) }; }).sort(function (a, b) { return b.usd - a.usd; }),
    apps: orden(apps), tipos: tipo, mayores: orden(items).slice(0, 5),
    pendiente: 'Aún no se miden las llamadas a herramientas ni el contexto del sistema por separado.' };
}

function usoMensualTexto_(r) {
  var d = r.total.usd - r.mes_anterior.usd, tend = !r.mes_anterior.usd ? '' : (d >= 0 ? 'subió ' : 'bajó ') + '$' + Math.abs(Math.round(d * 100) / 100) + ' frente al mes anterior ($' + r.mes_anterior.usd + ')';
  var L = ['Consumo de IA de ' + r.mes + ': $' + r.total.usd + ' en ' + r.total.llamadas + ' llamadas' + (tend ? ', ' + tend : '') + '.', '', 'Por proyecto:'];
  (r.proyectos || []).forEach(function (e) { L.push('• ' + e.proyecto + ' $' + e.usd + ' (' + e.subproyectos.slice(0, 3).map(function (s) { return s.nombre + ' $' + s.usd; }).join(', ') + ')'); });
  L.push('', 'Por app: ' + r.apps.map(function (a) { return a.nombre + ' $' + a.usd; }).join(', '));
  L.push('Lo que más gastó: ' + r.mayores.slice(0, 3).map(function (a) { return a.nombre + ' $' + a.usd; }).join('; '));
  L.push('Tokens: entrada ' + r.tipos.entrada + ', salida ' + r.tipos.salida + ', caché ' + r.tipos.cache + '.');
  return L.join('\n');
}

/* procesarCola: el día 1, desde las 8:00 de Guatemala, una sola vez por mes. */
function usoMensualSiToca_() {
  var P = PropertiesService.getScriptProperties(), ahora = new Date();
  if (Utilities.formatDate(ahora, CFG.TZ, 'd') !== '1' || +Utilities.formatDate(ahora, CFG.TZ, 'H') < 8) return;
  var mesHoy = Utilities.formatDate(ahora, CFG.TZ, 'yyyy-MM'); if (P.getProperty('USOM_ENVIADO') === mesHoy) return;
  P.setProperty('USOM_ENVIADO', mesHoy);
  var r = usoMensual_(), adm = adminsOp_().filter(function (a) { return a.principal; })[0], tel = adm && adm.tels[0];
  if (!tel) { console.error('usoMensualSiToca_: el administrador principal no tiene WhatsApp'); return; }
  /* Es un reporte: por WhatsApp solo si la conversación está abierta (Decisión 025); si no, a la app. */
  var w = null; try { w = waEnviar_(tel, usoMensualTexto_(r), { conversa: true }); } catch (e) { console.error('usoMensualSiToca_: ' + e); }
  if (!w || !w.id) { try { pushA_(adm.email ? [adm.email] : null, 'Uso del mes', usoMensualTexto_(r), CFG.HUB_URL + '/alma/uso.html', { origen: 'uso' }); } catch (e) { console.warn('usoMensual push: ' + e); } }   // sin conv: el uso del mes
}
