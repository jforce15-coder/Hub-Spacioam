/* Gestos en la pantalla (Juan, 12-dic-2026; Decisión 051 (docs/decisiones/051-gestos-niveles.md)): las reglas de la mano (js/sa-gestos-reglas.js), los niveles de
   Tu equipo (js/sa-niveles.js) y la privacidad de la cámara. Corre en Node, sin red:
     node .github/gestos-pantalla.js
   Si falla: lo que dice cada línea es lo que se rompió y qué hacer. */
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const R = require(path.join(raiz, 'js/sa-gestos-reglas.js'));
const A = require(path.join(raiz, 'js/sa-niveles.js'));
let fallos = 0;
function ok(c, m) { if (!c) { fallos++; console.log('FALLA: ' + m); } }

/* Una mano de prueba: la muñeca abajo, la palma de 0,2 de alto; cada dedo con su apertura (0 doblado … 1 estirado). */
function mano(dedos, o) {
  o = o || {};
  const W = [0.5, 0.8], base = { indice: [0.44, 0.6], medio: [0.5, 0.6], anular: [0.56, 0.6], menique: [0.61, 0.62] };
  const p = { muneca: W };
  const mix = (a, b, t) => a + (b - a) * t;
  const nom = { indice: 'indice', medio: 'medio', anular: 'anular', menique: 'menique' };
  Object.keys(base).forEach(k => {
    const f = dedos[k] == null ? 0 : dedos[k], b = base[k], largo = k === 'menique' ? 0.14 : 0.18;
    p[nom[k] + 'Base'] = b;
    p[nom[k] + 'PIP'] = [b[0], b[1] - mix(0.04, 0.06, f)];
    p[nom[k] + 'Punta'] = [b[0] + (o.dx || 0), mix(b[1] + 0.06, b[1] - largo, f) + (o.dy || 0)];
  });
  p.pulgarIP = [0.42, 0.7];
  p.pulgarPunta = o.pellizco ? [p.indicePunta[0] + 0.01, p.indicePunta[1] + 0.02] : [0.47, 0.68];
  if (o.mover) Object.keys(p).forEach(k => { p[k] = [p[k][0] + o.mover[0], p[k][1] + o.mover[1]]; });
  return { p, aspecto: 1 };
}
const SENALA = { indice: 1 }, ABIERTA = { indice: 1, medio: 1, anular: 1, menique: 1 }, PUNO = {};
const MEDIA = { indice: 1, medio: 0.5, anular: 0.5, menique: 0.5 };

// La forma
ok(R.forma(mano(SENALA)).forma === 'senala', 'solo el índice estirado: señala');
ok(R.forma(mano(ABIERTA)).forma === 'abierta', 'los cuatro dedos estirados: mano abierta');
ok(R.forma(mano(PUNO)).forma === 'puno', 'todos doblados: puño');
ok(R.forma(mano({ indice: 0.8 }, { pellizco: true })).forma === 'pellizco', 'pulgar con índice: pellizco (es de la voz)');
ok(R.forma(mano(MEDIA)).forma === 'otra', 'a medio abrir: otra');
ok(R.forma(mano(SENALA)).apertura < 0.15 && R.forma(mano(ABIERTA)).apertura > 0.9, 'la apertura va de 0 (señala) a 1 (abierta)');
ok(R.forma(null).forma === 'nada', 'sin mano: nada');
const lejos = mano(SENALA); Object.keys(lejos.p).forEach(k => { lejos.p[k] = [0.5 + (lejos.p[k][0] - 0.5) * 0.1, 0.5 + (lejos.p[k][1] - 0.5) * 0.1]; });
ok(R.forma(lejos).forma === 'nada', 'una mano diminuta (muy lejos): no cuenta');

// De MediaPipe y de la app
const lm = []; for (let i = 0; i < 21; i++) lm.push({ x: 0.1 + i * 0.01, y: 0.5 });
const mp = R.deMediaPipe(lm, 4 / 3, true);
ok(mp && Math.abs(mp.p.indicePunta[0] - (1 - 0.18)) < 1e-9 && Math.abs(mp.p.muneca[0] - 0.9) < 1e-9, 'MediaPipe: el punto 8 es la punta del índice y el espejo voltea x');
ok(R.deMediaPipe(lm.slice(0, 20)) === null, 'MediaPipe: con menos de 21 puntos, nada');
const lista = []; R.PUNTOS.forEach(k => { const q = mano(SENALA).p[k]; lista.push(q[0], q[1]); });
ok(R.forma(R.deApp(lista, 1)).forma === 'senala', 'la app manda los 15 puntos en orden y se leen igual');
ok(R.deApp(lista.slice(1), 1) === null && R.deApp(lista.concat([NaN, NaN]).slice(2).concat([NaN, 0]), 1) === null, 'la app: una lista incompleta o con huecos no cuenta');
ok(R.PUNTOS.length === 15 && R.PUNTOS[0] === 'muneca' && R.PUNTOS[3] === 'indicePunta', 'los mismos 15 puntos y el mismo orden que alma-app (Gestos.Punto)');

// En el tiempo
function correr(d, cuadros, objetivo) { let ev = []; cuadros.forEach(([m, t]) => { ev = ev.concat(d.paso(m, t, objetivo).map(e => Object.assign({ t }, e))); }); return ev; }
function serie(m, desde, hasta, cada) { const r = []; for (let t = desde; t <= hasta + 1e-9; t += cada || 0.05) r.push([typeof m === 'function' ? m(t) : m, +t.toFixed(3)]); return r; }
const sobre = () => 'area:finanzas';
let d = new R.Detector();
let ev = correr(d, serie(mano(SENALA), 0, 0.5), sobre);
ok(ev.some(e => e.tipo === 'cursor' && e.id === 'area:finanzas'), 'señalar: aparece el cursor y resalta lo de abajo');
ok(!ev.some(e => e.tipo === 'cursor' && e.t < R.N.senalarTras - 1e-9), 'el cursor espera ' + R.N.senalarTras + ' s de señalar (no salta con un dedo de paso)');
ev = correr(d, serie(mano(MEDIA), 0.55, 0.7).concat(serie(mano(ABIERTA), 0.75, 1.1)), () => null);
const zooms = ev.filter(e => e.tipo === 'zoom');
ok(zooms.length > 0 && zooms[0].id === 'area:finanzas' && zooms[0].valor > 0, 'abrir la mano: el zoom va hacia lo último señalado (aunque el dedo ya no esté encima)');
ok(zooms.every((z, i) => i === 0 || z.valor >= zooms[i - 1].valor - 0.01), 'el zoom crece mientras la mano se abre (continuo)');
const ent = ev.filter(e => e.tipo === 'entrar');
ok(ent.length === 1 && ent[0].id === 'area:finanzas', 'mano abierta estable: entra una vez en lo señalado');
ok(ent.length && ent[0].t >= 0.75 + R.N.abiertaTras - 1e-9, 'entra tras ' + R.N.abiertaTras + ' s con la mano abierta');
ev = correr(d, serie(mano(ABIERTA), 1.15, 2), sobre);
ok(!ev.some(e => e.tipo === 'entrar'), 'la mano abierta quieta no vuelve a entrar');
ev = correr(d, serie(mano({ indice: 0.4, medio: 0.4, anular: 0.4, menique: 0.4 }), 2.05, 2.15).concat(serie(mano(PUNO), 2.2, 2.7)), sobre);
ok(ev.some(e => e.tipo === 'zoom' && e.valor < 0), 'cerrar la mano: el zoom se aleja antes de subir (continuo)');
ok(ev.filter(e => e.tipo === 'salir').length === 1, 'puño estable: sube un nivel, una vez');
ev = correr(d, serie(mano(PUNO), 2.75, 3.5), sobre);
ok(!ev.some(e => e.tipo === 'salir'), 'el puño quieto no sube otra vez (para otra, abre o señala)');

// Dos zooms seguidos, ya lejos del cero del reloj: entra las dos veces (el tiempo de abrir se mide desde que empezó a abrir)
d = new R.Detector();
ev = correr(d, serie(mano(SENALA), 10, 10.5).concat(serie(mano(ABIERTA), 10.55, 10.9)).concat(serie(mano(SENALA), 11, 11.6)).concat(serie(mano(ABIERTA), 11.65, 12)), sobre);
ok(ev.filter(e => e.tipo === 'entrar').length === 2, 'señalar y abrir dos veces seguidas: entra dos niveles');
// Abrir sin haber señalado algo: no entra
d = new R.Detector();
ev = correr(d, serie(mano(SENALA), 0, 0.4).concat(serie(mano(ABIERTA), 0.45, 1.2)), () => null);
ok(!ev.some(e => e.tipo === 'entrar' || (e.tipo === 'zoom' && e.valor > 0)), 'abrir la mano sin nada señalado: nada');
// Del puño a la mano abierta: no entra (no hay nada señalado)
d = new R.Detector();
ev = correr(d, serie(mano(PUNO), 0, 0.5).concat(serie(mano(ABIERTA), 0.55, 1.2)), sobre);
ok(!ev.some(e => e.tipo === 'entrar'), 'del puño a la mano abierta: no entra (solo desde señalar)');
// Empieza a abrir y vuelve a señalar: se cancela
d = new R.Detector();
ev = correr(d, serie(mano(SENALA), 0, 0.4).concat(serie(mano(MEDIA), 0.45, 0.6)).concat(serie(mano(SENALA), 0.65, 1)), sobre);
ok(ev.some(e => e.tipo === 'zoom' && e.valor > 0) && ev.some(e => e.tipo === 'zoom' && e.valor === 0) && !ev.some(e => e.tipo === 'entrar'), 'empieza a abrir y vuelve a señalar: el zoom vuelve y no entra');
// La mano se va: se suelta todo
d = new R.Detector();
ev = correr(d, serie(mano(SENALA), 0, 0.4).concat(serie(null, 0.45, 1.3)), sobre);
ok(ev.some(e => e.tipo === 'suelta') && d.estado === 'libre', 'sin mano ' + R.N.sinMano + ' s: el cursor se va');
// El pellizco es de la voz
d = new R.Detector();
ev = correr(d, serie(mano({ indice: 0.8 }, { pellizco: true }), 0, 1.5), sobre);
ok(!ev.length, 'el pellizco (hablarle a Alma) no mueve la pantalla');
// El cursor no tiembla
d = new R.Detector();
const tiembla = t => mano(SENALA, { mover: [Math.sin(t * 90) * 0.003, 0] });
ev = correr(d, serie(tiembla, 0, 1.5), sobre).filter(e => e.tipo === 'cursor');
const xs = ev.slice(5).map(e => e.x);
ok(xs.length > 5 && Math.max(...xs) - Math.min(...xs) < 0.02, 'el cursor quieto no tiembla (suavizado)');
ok(R.cursor(mano(SENALA, { mover: [0.4, 0] })).x === 1, 'la caja: no hay que estirar el brazo hasta el borde de la imagen');
// Un hueco largo (la cámara se pausó)
d = new R.Detector();
correr(d, serie(mano(SENALA), 0, 0.4), sobre);
ev = correr(d, [[mano(MEDIA), 3]], sobre);
ok(!ev.some(e => e.tipo === 'zoom' && e.valor > 0), 'tras un hueco sin cuadros lo señalado ya no vale');

// Los niveles
const datos = { equipos: [
  { k: 'finanzas', n: 'Finanzas', quien: '', hizo: 'Pagó a 3 limpiadoras.', cuando: 'hace 2 h', trabaja: 'Trabaja en el cierre.', items: [{ id: '7', tipo: 'propuesta', titulo: 'Subir el depósito' }] },
  { k: 'marketing', n: 'Marketing', items: [] },
  { k: 'desarrollo', n: 'Desarrollo', quien: 'Claudio', items: [] }
] };
const mapas = [{ id: 'epi-pagos', esfera: 'Dinero', titulo: 'Pago en lote y adelantos' }, { id: 'todo', esfera: 'Spacio AM', titulo: 'El mapa de todo' },
  { id: 'publicar', esfera: 'Plataforma', titulo: 'Cómo publicamos un cambio' }];
let pila = [{ nivel: 'equipo' }];
ok(A.contenido(pila[0], datos, mapas).items.length === 3, 'nivel 0: un proyecto por área');
let s = A.siguiente(pila, 'area:finanzas', datos, mapas); ok(s && s.nivel === 'adentro', 'zoom en un proyecto: lo que pasa adentro'); pila.push(s);
const adentro = A.contenido(s, datos, mapas).items;
ok(adentro.some(x => x.tipo === 'tarea') && adentro.filter(x => x.tipo === 'destello').length === 2 && adentro.some(x => x.tipo === 'puerta'), 'adentro: tareas, destellos y la puerta al equipo');
s = A.siguiente(pila, 'item:7', datos, mapas); ok(s && s.nivel === 'organigrama', 'zoom adentro: el equipo y su organigrama'); pila.push(s);
ok(A.contenido(s, datos, mapas).items.map(x => x.nombre).join('>') === 'Juan>Alma>Agente de Finanzas', 'organigrama: Juan → Alma → el agente del área');
s = A.siguiente(pila, 'org:finanzas', datos, mapas); ok(s && s.nivel === 'procesos', 'zoom en el equipo: sus procesos'); pila.push(s);
ok(A.contenido(s, datos, mapas).items.length === 1 && A.contenido(s, datos, mapas).items[0].id === 'mapa:epi-pagos', 'procesos de Finanzas: los mapas de su esfera (Dinero)');
s = A.siguiente(pila, 'mapa:epi-pagos', datos, mapas); ok(s && s.nivel === 'mapa', 'zoom en un proceso: su mapa'); pila.push(s);
ok(A.contenido(s, datos, mapas).marco === 'mapas.html#mapa-epi-pagos', 'el mapa es el de la librería (alma/mapas.html#mapa-<id>)');
ok(A.siguiente(pila, 'x', datos, mapas) === null, 'el mapa es el último nivel');
ok(A.migas(pila, datos, mapas).join(' › ') === 'Tu equipo › Finanzas › Equipo › Procesos › Pago en lote y…', 'las migas dicen dónde estás, corto');
ok(A.siguiente([{ nivel: 'equipo' }], 'area:nadie', datos, mapas) === null && A.siguiente([{ nivel: 'adentro', area: 'finanzas' }], 'item:no-existe', datos, mapas) === null, 'un id que no está en el nivel: no entra');
const pm = A.contenido({ nivel: 'procesos', area: 'marketing' }, datos, mapas).items;
ok(pm[0].pendiente && pm.some(x => x.id === 'mapa:todo'), 'un área sin mapa: «pendiente» y el enlace al Mapa de todo');
ok(A.siguiente([{ nivel: 'procesos', area: 'marketing' }], pm[0].id, datos, mapas) === null, 'el pendiente no abre nada');
ok(A.contenido({ nivel: 'organigrama', area: 'desarrollo' }, datos, mapas).items[2].nombre === 'Claudio', 'Desarrollo: el agente es Claudio');
ok(A.NIVELES.join(',') === 'equipo,adentro,organigrama,procesos,mapa', 'los cinco niveles, de afuera hacia adentro');
const pub = JSON.parse(fs.readFileSync(path.join(raiz, 'alma/mapas.json'), 'utf8')).mapas;
Object.keys(A.AREA_MAPAS).forEach(k => A.AREA_MAPAS[k].ids.forEach(id => ok(pub.some(m => m.id === id), 'AREA_MAPAS (' + k + ') apunta a un mapa que no está en alma/mapas.json: ' + id)));

// Privacidad y conexión con la página
const motor = fs.readFileSync(path.join(raiz, 'js/sa-gestos.js'), 'utf8');
ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|toDataURL|toBlob|getImageData|MediaRecorder|drawImage/.test(motor), 'js/sa-gestos.js no manda, no dibuja y no graba cuadros de la cámara (nada de fetch, XHR, canvas ni MediaRecorder)');
ok(/audio:\s*false/.test(motor), 'la cámara de los gestos no pide el micrófono');
ok(/localStorage\.getItem\(CLAVE\) === "1"/.test(motor), 'en la computadora viene apagado: solo con el interruptor encendido');
ok(/sag-aviso/.test(motor) && /Cámara · gestos/.test(motor), 'mientras la cámara está prendida se ve el aviso «Cámara · gestos»');
ok(/accion: "gestos", que: "pantalla"/.test(motor), 'en la app la página avisa cuándo hay una pantalla de niveles (la cámara es la de la app)');
const ini = fs.readFileSync(path.join(raiz, 'alma/inicio.html'), 'utf8');
ok(/js\/sa-niveles\.js\?v=/.test(ini) && /js\/sa-gestos-reglas\.js\?v=/.test(ini) && /js\/sa-gestos\.js\?v=/.test(ini), 'el inicio carga los niveles, las reglas y el motor de los gestos');
ok(/id="i-gestos-pc"/.test(ini), 'Ajustes › Voz y modos tiene el interruptor de la computadora');
const eq = fs.readFileSync(path.join(raiz, 'js/alma-equipo.js'), 'utf8');
ok(/data-nivel-id", "area:" \+ e\.k/.test(eq) && /datos: function/.test(eq), 'las esferas de Tu equipo se pueden señalar (data-nivel-id) y dan sus datos a los niveles');
const niv = fs.readFileSync(path.join(raiz, 'js/sa-niveles.js'), 'utf8');
ok(/z-index:875/.test(niv), 'el menú de niveles va debajo de la roca (Alma siempre a la vista en los menús de navegación)');

console.log(fallos ? fallos + ' fallos en los gestos de la pantalla.' : 'Gestos en la pantalla: todo bien.');
process.exit(fallos ? 1 : 0);
