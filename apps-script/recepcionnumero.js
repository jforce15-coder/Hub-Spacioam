/* El WhatsApp nuevo de la recepción de un edificio (Juan, 4-dic-2026, tras el «número caído» de #1240). Antes solo se
   cambiaba a mano en el panel de Hola (pestaña Estaciones). Ahora el Hub lo cambia con la llave del robot: lee las
   estaciones de Hola (listStations), en las propiedades cuyo nombre contiene `propiedad` cambia el teléfono viejo (el que
   termina en `viejo`, o si no se dice, el que está caído) por el nuevo (saveStation), olvida la caché de números de
   recepción y quita el nuevo de los caídos. `probar: true` solo dice qué cambiaría. Robot dsBot · «recepcion_numero»
   {propiedad, nuevo, viejo?, probar?}. Nunca escribe el número entero en la respuesta: solo sus 4 últimas cifras. */
function recepcionNumeroCambiar_(b) {
  b = b || {};
  var prop = String(b.propiedad || '').toLowerCase().trim(), nuevo = normTel_(b.nuevo), viejo = String(b.viejo || '').replace(/\D/g, '');
  if (prop.length < 3) return { ok: false, error: 'falta «propiedad» (parte del nombre del edificio, 3 letras o más)' };
  if (!nuevo) return { ok: false, error: 'el número nuevo no es válido' };
  if (viejo && viejo.length < 4) return { ok: false, error: '«viejo» necesita al menos sus 4 últimas cifras' };
  var llave = llaveRobot_(); if (!llave) return { ok: false, error: 'falta ROBOT_TOKEN en el Hub' };
  var hola = function (o) {
    var r = uf_(holaUrl_(), { method: 'post', contentType: 'text/plain;charset=utf-8', muteHttpExceptions: true, followRedirects: true,
      payload: JSON.stringify(Object.assign({ robot: llave }, o)) }, 'Hola');
    try { return JSON.parse(r.getContentText()); } catch (e) { return { ok: false, error: 'Hola no respondió' }; }
  };
  var l = hola({ action: 'listStations' });
  if (!l.ok) return { ok: false, error: 'Hola: ' + (l.error || 'no dio las estaciones') };
  var cuatro = function (n) { var d = String(n || '').replace(/\D/g, ''); return d ? '…' + d.slice(-4) : ''; };
  var esViejo = function (t) {
    var d = String(t || '').replace(/\D/g, ''); if (!d) return false;
    if (viejo) return d.slice(-viejo.length) === viejo || normTel_(d).slice(-viejo.length) === viejo;
    try { return !!waCaido_(normTel_(d)); } catch (e) { return false; }
  };
  var cambiadas = [], sinCambio = [];
  (l.stations || []).filter(function (s) { return String(s.propertyName || '').toLowerCase().indexOf(prop) >= 0; }).forEach(function (s) {
    var tels = [s.phone1, s.phone2], i = esViejo(tels[0]) ? 0 : esViejo(tels[1]) ? 1 : -1;
    if (i < 0 && tels.some(function (t) { return fin8_(t) && fin8_(t) === fin8_(nuevo); })) { sinCambio.push({ propiedad: s.propertyName, por: 'ya tiene el número nuevo' }); return; }
    if (i < 0) { sinCambio.push({ propiedad: s.propertyName, por: viejo ? 'ningún teléfono termina en ' + viejo.slice(-4) : 'ningún teléfono está caído (di «viejo»)', tels: tels.map(cuatro) }); return; }
    var antes = tels[i]; tels[i] = nuevo;
    if (!b.probar) {
      var g = hola({ action: 'saveStation', propertyId: s.propertyId || '', propertyName: s.propertyName, email1: s.email1 || '', email2: s.email2 || '', phone1: tels[0] || '', phone2: tels[1] || '' });
      if (!g.ok) { sinCambio.push({ propiedad: s.propertyName, por: 'Hola: ' + (g.error || 'no guardó') }); return; }
    }
    cambiadas.push({ propiedad: s.propertyName, antes: cuatro(antes), ahora: cuatro(nuevo) });
  });
  if (cambiadas.length && !b.probar) {
    try { CacheService.getScriptCache().remove('recep_nums'); } catch (e) {}
    try { waCaidoQuitar_(nuevo); } catch (e) {}
  }
  return { ok: cambiadas.length > 0, probar: !!b.probar, cambiadas: cambiadas, sin_cambio: sinCambio,
    error: cambiadas.length ? '' : 'no cambié nada: ninguna estación de Hola con «' + prop + '» tiene el número viejo' };
}
