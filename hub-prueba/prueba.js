/* Prueba desechable: no va a main. ESPERADO_ salió del código sin acortar. */
var ESPERADO_ = {"sumar":13,"tapa":11,"catcher":1,"atajo":[{"uno":1,"dos":2,"tres":1},1,2,{"tres":1}],"bloques":[0,1,2,1],"conEval":5,"porDefecto":20,"conArgs":[3,3,1,6],"conThis":7,"enBloque":["function","undefined"],"porNombre":["tareaLocal","tareaLocal",1],"objeto":[{"numero":3,"si":true,"no":false},{"numero":1,"si":true,"no":false},{"numero":2,"si":true,"no":false}],"etiqueta":4,"lineas":["x!",1,true,true],"elegir":["si","undefined"],"sinDeclarar":"undefinedundefinedz","constructores":[{"v":4},1],"nombresStack":["primera","primera","honda.lista","elegida","oTal","sino","ultima","Array.enLista","","caja.toma","b",""],"lineaDelError":40,"nombreEnElStack":["prQuien_","prConIA_"]};
/* Corre cada caso y lo compara con lo que dio el código sin acortar en Node. Sin permisos, sin datos. */
function prCasos_() {
  var resultados = {}, tareas = {
    sumar: function () { return sumar(1, 2); }, tapa: function () { return tapa(3); }, catcher: function () { return catcher(); },
    atajo: function () { return atajo(1, 2); }, bloques: function () { return bloques(); }, conEval: function () { return conEval(4); },
    porDefecto: function () { return porDefecto(5); }, conArgs: function () { return conArgs(6); }, conThis: function () { return conThis(); },
    enBloque: function () { return [enBloque(true), enBloque(false)]; }, porNombre: function () { return porNombre(1); }, objeto: function () { return objeto(); },
    etiqueta: function () { return etiqueta(3); }, lineas: function () { return lineas('x'); }, elegir: function () { return [elegir(true), elegir(1)]; },
    sinDeclarar: function () { return sinDeclarar('z'); }, constructores: function () { return constructores(); },
    nombresStack: function () { return nombresStack(true).map(function (n) { return (n.match(/at (?:new )?([\w$.]+) *$/) || [])[1] || ''; }); }, lineaDelError: function () { return prLinea_(); }, nombreEnElStack: function () { return prConIA_('x', function (dato) { return prQuien_(dato); }); }
  };
  Object.keys(tareas).forEach(function (nombre) {
    try { resultados[nombre] = tareas[nombre](); } catch (error) { resultados[nombre] = 'error: ' + error; }
  });
  return resultados;
}
function prLinea_() {
  try { quienFalla({}); } catch (error) { return Number((String(error.stack).match(/quienFalla[^\n]*?:(\d+)(?::\d+)?\)?/) || [])[1]); }
}
/* Igual que funcionIA_ del Hub: qué funciones con nombre hay en el stack. */
function prQuien_(dato) {
  return String(new Error().stack || '').split('\n').map(function (l) { return (l.match(/at ([\w$.]+) /) || [])[1]; }).filter(function (n) { return n && /^pr[A-Z]/.test(n); }).slice(0, 2);
}
function prConIA_(dato, hacer) { var respuesta = hacer(dato); return respuesta; }
function doGet() {
  var dieron = prCasos_(), mal = Object.keys(ESPERADO_).filter(function (nombre) { return JSON.stringify(dieron[nombre]) !== JSON.stringify(ESPERADO_[nombre]); });
  return ContentService.createTextOutput(JSON.stringify({ ok: !mal.length, casos: Object.keys(ESPERADO_).length, mal: mal, dieron: dieron, stack: prConIA_('x', function (dato) { return new Error().stack; }) }))
    .setMimeType(ContentService.MimeType.JSON);
}
