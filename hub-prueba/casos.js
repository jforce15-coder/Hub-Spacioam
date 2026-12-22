/* Prueba desechable del acortado (Decisión 021): los casos difíciles de .github/tamano-apps-script.js. No va a main. */
var global1 = 10, tabla = { largo: 1, otro: 2 };
function sumar(primero, segundo) { var total = primero + segundo + global1; return total; }
function tapa(valor) { var a = valor, bb = a + 1; return function (interno) { return a + bb + interno + valor; }(1); }
function catcher() { var error = 1; try { null.x; } catch (error) { error = 5; } return error; }
function atajo(uno, dos) { var hecho = { uno, dos, tres: uno }; var { uno: otro, dos: dosB, ...resto } = hecho; return [hecho, otro, dosB, resto]; }
function bloques() { let salida = []; for (let indice = 0; indice < 3; indice++) { salida.push(() => indice); } { let salida2 = 1; salida.push(() => salida2); } return salida.map(function (cada) { return cada(); }); }
function conEval(secreto) { return eval("secreto + 1"); }
function porDefecto(base, extra = base + global1) { var base2 = base; return base2 + extra; }
function conArgs(primero) { return [1, 2].map(function () { return arguments.length; }).concat(arguments.length, primero); }
function conThis() { return [1].map(function () { return this.marca; }, { marca: 7 })[0]; }
function enBloque(si) { if (si) { function dentro() { return 1; } } return typeof dentro; }
function porNombre(tarea) { var tareaLocal = function () { return new Error().stack.split("\n")[1].match(/at ([\w$.]+)/)[1]; }; return [tareaLocal.name, tareaLocal(), tarea]; }
function objeto() { return [3, 1, 2].map(function (numero) { return { numero: numero, si: true, no: false }; }).map(function (cosa) { return cosa.numero, cosa; }); }
function etiqueta(limite) { var cuenta = 0; limite: for (;;) { if (++cuenta > limite) break limite; } if (cuenta); return cuenta; }
function lineas(texto) {
  var salida = texto;
  (function () { salida += "!"; })();
  var lista = [salida];
  [1].forEach(function (numero) { lista.push(numero); });
  do { lista.push(true); } while (lista.length < 4);
  return lista;
}
function elegir(caso) { switch (caso) { case true: let nombre = "si"; return nombre; default: return typeof nombreGlobal; } }
function sinDeclarar(valor) { creada = valor; return typeof a + typeof b + creada; }
function K(C) { return new C(4); }
function H(C) { C.prototype.z = 1; return new C().z; }
function constructores() { return [K(function (v) { return { v: v }; }), H(function () {})]; }
function nombresStack(si) {
  var quien = function () { return new Error().stack.split("\n")[2].replace(/\(.*/, ""); }, caja = {}, otraCaja = {};
  var elegida = si ? function () { return quien(); } : null, oTal = si && function () { return quien(); }, sino = null || function () { return quien(); };
  var ultima = (1, function () { return quien(); }), enLista = [function () { return quien(); }], yaCorrida = (function () { return quien(); })();
  caja.toma = si ? function () { return quien(); } : null; otraCaja.a = { b: function () { return quien(); } };
  var primera, segunda = primera = si && function () { return quien(); }, honda = { lista: [function () { return quien(); }] };
  return [primera(), segunda(), honda.lista[0](), elegida(), oTal(), sino(), ultima(), enLista[0](), yaCorrida, (0, caja.toma)(), (0, otraCaja.a.b)(), [1].map(function (cada) { return quien(cada); })[0]];
}
function quienFalla(dato) {
  var otroDato = dato;
  // línea de comentario
  return otroDato.no.existe;
}
