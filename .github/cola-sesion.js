/* La cola de sesión (Juan, 17-dic-2026: «Sí» a que cada 3 horas se tomen los 3 pedidos más viejos que esperan a una sesión,
   los chicos primero; Decisión 098). Que no vuelva lo que pasaba (65 proyectos quietos) ni lo que podría romperse:
   1. UNA función pura elige (colaSesionElegir_): los 3 correctos, chicos primero y luego el más viejo, y salta lo que debe.
   2. Dos corridas nunca toman el mismo: la marca (colaSesionMarcar_) va dentro del mismo candado que elige, y la elección
      de después de la marca ya no lo ve.
   3. Se lo pasa a Claude por el camino de siempre (paraClaudeCrear_), con el tope de Claudio, el interruptor y lo de Juan en
      «privado» (el issue es público).
   4. El activador: cada hora con compuerta de 3 h (Apps Script no deja cada 3), lo asegura aprender() y el robot.
   node .github/cola-sesion.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, 'apps-script', f), 'utf8');
const COLA = leer('colasesion.js'), COD = leer('Código.js'), LLA = leer('llaves.js');
function fuente(T, nombre) {
  const i = T.indexOf('function ' + nombre + '(');
  if (i < 0 || T.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;
  let j = T.indexOf('{', i), n = 0, k = j;
  for (; k < T.length; k++) { if (T[k] === '{') n++; else if (T[k] === '}' && --n === 0) break; }
  return T.slice(i, k + 1);
}

/* 1 · la función pura, con dobles */
const fe = fuente(COLA, 'colaSesionElegir_'), fm = fuente(COLA, 'colaSesionMarcar_');
const fo = fuente(COLA, 'colaSesionOrden_');
const elegir = fe && fo ? new Function(fo + fe + '; return colaSesionElegir_;')() : null, marcar = fm ? new Function(fm + '; return colaSesionMarcar_;')() : null;
ok(!!elegir && !!marcar, '1 · una sola colaSesionElegir_ y una sola colaSesionMarcar_');
if (elegir && marcar) {
  const H = 3600000, ahora = 1000 * H;
  const fila = (id, o) => Object.assign({ id, nombre: 'Proyecto ' + id, origen: 'sesion_claude_code', estado: 'en trabajo', quien_espera: 'sesión', sesion: '', donde: '',
    que_falta: 'Construir la pantalla nueva con todo lo que dice el spec, sus tres vistas, el banco de prueba y la evidencia en el PR para que Juan lo vea sin tener que abrir nada más',
    actualizado: 500 * H, ajustes: [{ de: 'sesion', ts: 500 * H, texto: 'Creado.' }] }, o);
  const filas = () => [
    fila('grande-viejo', { actualizado: 100 * H }),
    fila('chico-eleccion', { actualizado: 300 * H, ajustes: [{ de: 'juan', ts: 300 * H, tipo: 'eleccion', grupo: 'q1', opcion: 'B' }] }),
    fila('chico-corto', { actualizado: 200 * H, que_falta: 'Cambiar el color del botón Hecho' }),
    fila('chico-nuevo', { actualizado: 900 * H, que_falta: 'Quitar el texto repetido', ajustes: [{ de: 'juan', ts: 900 * H, texto: 'B' }] }),
    fila('grande-nuevo', { actualizado: 800 * H }),
    fila('pausa', { estado: 'en pausa', actualizado: 10 * H }), fila('bloq', { estado: 'bloqueado', actualizado: 10 * H }),
    fila('externo', { estado: 'espera externa', actualizado: 10 * H }),
    fila('pasado', { sesion: 'mp:mp123', actualizado: 10 * H }),
    fila('tomado-hace-2h', { sesion: 'cola:' + (ahora - 2 * H), actualizado: 10 * H }),
    fila('marca-hace-3h', { actualizado: 10 * H, ajustes: [{ de: 'juan', ts: ahora - 3 * H, texto: 'A' }, { de: 'sesion', ts: ahora - 3 * H, texto: 'Lo tomó la sesión automática 17 dic 09:00 y se lo pasa a Claude.' }] }),
    fila('sesion-hace-1h', { actualizado: 10 * H, ajustes: [{ de: 'sesion', ts: ahora - 1 * H, texto: 'Empecé la rama' }] }),
    fila('con-pr', { actualizado: 10 * H, donde: 'https://github.com/x/Hub-Spacioam/pull/77' }),
    fila('pago', { actualizado: 10 * H, que_falta: 'Que Juan haga el pago de la suscripción' }),
    fila('mensaje', { actualizado: 10 * H, que_falta: 'Mandarle un mensaje a recepción con la nueva regla' }),
    fila('whatsapp', { actualizado: 10 * H, que_falta: 'Escribirle a Gustavo por WhatsApp' }),
    fila('llave', { actualizado: 10 * H, que_falta: 'Falta la llave de Stripe' }),
    fila('de-juan', { quien_espera: 'Juan', actualizado: 10 * H }), fila('de-claudio', { estado: 'espera a Claudio', quien_espera: 'Claudio', actualizado: 10 * H }),
    fila('app', { origen: 'app_claudio', actualizado: 10 * H }), fila('archivado', { estado: 'archivado', actualizado: 10 * H }),
  ];
  const prs = [{ url: 'https://github.com/x/Hub-Spacioam/pull/77', titulo: 'Algo' }];
  const L = filas(), r = elegir(L, ahora, prs, { max: 3, repetirH: 6, chico: 140 }), ids = r.elegidos.map((m) => m.id);
  ok(ids.join() === 'chico-corto,chico-eleccion,chico-nuevo', '1 · elige 3: los chicos primero y el más viejo antes (salió: ' + ids.join() + ')');
  const salt = {}; r.saltados.forEach((s) => { salt[s.id] = s.por; });
  const deben = ['pausa', 'bloq', 'externo', 'pasado', 'tomado-hace-2h', 'marca-hace-3h', 'sesion-hace-1h', 'con-pr', 'pago', 'mensaje', 'whatsapp', 'llave'];
  ok(deben.every((k) => salt[k]), '1 · salta pausa, bloqueado, externo, lo ya pasado, lo tomado hace menos de 6 h, lo que una sesión tocó, el PR abierto y lo que pide algo de Juan (faltó: ' + deben.filter((k) => !salt[k]).join(', ') + ')');
  ok(!['de-juan', 'de-claudio', 'app', 'archivado'].some((k) => ids.indexOf(k) >= 0), '1 · nunca lo que espera a Juan o a Claudio, lo de Claudio de la app ni lo archivado');
  const viejo = elegir([fila('tomado-hace-7h', { sesion: 'cola:' + (ahora - 7 * H) })], ahora, [], {}).elegidos.length;
  ok(viejo === 1, '1 · lo tomado hace más de 6 h que no salió vuelve a la cola');
  const r4 = elegir(filas(), ahora, prs, { max: 4, repetirH: 6, chico: 140 }).elegidos.map((m) => m.id);
  ok(r4[3] === 'grande-viejo', '1 · después de los chicos, el grande más viejo (salió: ' + r4.join() + ')');

  /* 2 · dos corridas no toman el mismo */
  const T = filas(), p1 = elegir(T, ahora, [], { max: 3 }).elegidos;
  p1.forEach((m) => marcar(m, ahora, '17 dic 12:00'));
  const p2 = elegir(T, ahora + 60000, [], { max: 3 }).elegidos.map((m) => m.id);
  ok(p1.length === 3 && !p1.some((m) => p2.indexOf(m.id) >= 0), '2 · la segunda corrida no toma ninguno de la primera (primera: ' + p1.map((m) => m.id).join() + ' · segunda: ' + p2.join() + ')');
  ok(p1.every((m) => m.estado === 'espera a Claudio' && m.quien_espera === 'Claudio' && /^cola:\d+$/.test(m.sesion) && /^Lo tomó la sesión automática/.test(m.ajustes.slice(-1)[0].texto)), '2 · la marca: espera a Claudio, sesion «cola:<hora>» y «Lo tomó la sesión automática» en su historial');
  const p3 = elegir(T, ahora + 7 * H, [], { max: 3 }).elegidos.map((m) => m.id);
  ok(!p1.some((m) => p3.indexOf(m.id) >= 0), '2 · ni siquiera después de 6 h, mientras sigue en espera a Claudio');
}
const tomar = fuente(COLA, 'colaSesionTomar_') || '';
const iC = tomar.indexOf('candadoTomar_('), iE = tomar.indexOf('colaSesionElegir_('), iM = tomar.indexOf('colaSesionMarcar_('), iS = tomar.indexOf('soltar()'), iP = tomar.indexOf('paraClaudeCrear_(');
ok(iC > 0 && iC < iE && iE < iM && iM < iS && iS < iP, '2 · elegir y marcar van dentro del mismo candado; se lo pasa a Claude después de soltarlo');
ok(!/LockService/.test(COLA), '2 · el candado es el único del Hub (candadoTomar_ / conCandado_), nunca LockService a mano');

/* 3 · el camino de siempre, con tope, interruptor y lo privado fuera del issue */
ok(/paraClaudeCrear_\(adm, \{[^}]*que_quiere: t\.publico[^}]*privado: t\.privado/.test(tomar), '3 · paraClaudeCrear_ (issue + rutina) con que_quiere público y lo de Juan en privado: nada de una segunda forma de disparar');
const ped = fuente(COLA, 'colaSesionPedido_') || '', pub = (/var publico = ([\s\S]*?);\n/.exec(ped) || [])[1] || '';
ok(!!pub && !/microHistorialTexto_|pruebaAnotaciones_|eleccion|notas/.test(pub) && /microHistorialTexto_/.test(ped), '3 · el historial, las elecciones y las notas van en privado, no en el texto público del issue');
ok(/claudioDonde_\(claudioDondeEstado_\('pedido'/.test(tomar) && /donde\.nivel === 'espera'/.test(tomar), '3 · pregunta a claudioDonde_ dónde trabajar (Decisión 129): solo no dispara si ni el plan ni la API pueden');
ok(/COLA_SESION_ENCENDIDA/.test(COLA) && /nombre: 'COLA_SESION_ENCENDIDA'/.test(LLA), '3 · el interruptor COLA_SESION_ENCENDIDA está en Ajustes › Llaves');
ok(/avisoPoner_\(adm, 'cola_sesion'/.test(tomar), '3 · el aviso a Juan va por el canal de siempre (avisoPoner_)');
ok(!/ScriptApp\.newTrigger|routines\/|\/fire'/.test(COLA.replace(fuente(COLA, 'colaSesionAsegurarActivador_') || '', '')), '3 · no dispara rutinas por su cuenta');

/* 4 · el activador */
const act = fuente(COLA, 'colaSesionAsegurarActivador_') || '', hora = fuente(COLA, 'colaSesionHora') || '';
ok(/everyHours\(1\)/.test(act) && /COLA_SESION_CADA_H_ = 3;/.test(COLA) && /COLA_SESION_CADA_H_ \* 3600000/.test(hora), '4 · activador cada hora con compuerta de 3 h (Apps Script no deja everyHours(3))');
ok(/colaSesionAsegurarActivador_\(\)/.test(fuente(COD, 'aprender') || ''), '4 · aprender() asegura el activador');
ok(/case 'cola_sesion': return json_\(colaSesionTomar_\(\{ ensayo: body\.ensayo !== false/.test(COD) && /case 'cola_sesion_instalar'/.test(COD), '4 · robot cola_sesion (ensayo por defecto) y cola_sesion_instalar');

process.exit(fallo);
