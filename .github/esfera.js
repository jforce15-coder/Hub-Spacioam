/* Prueba de la esfera de encargo (apps-script/esfera.js, js/sa-esfera.js; specs/2026-12-13-esfera-pestana). Con dobles: el
   motor de Los 4 es el de verdad (apps-script/cuatro.js, en memoria), lanzar de verdad (cuatroLanzarPedido_) es de mentira y
   cuenta cada llamada; nada sale a la red ni gasta.
   1. Lo puro: el título de 2 o 3 palabras (sin enlaces, teléfonos ni correos), las opciones (de 2 a 4, solo https).
   2. En qué va cada esfera: trabaja · fila (con su número) · toca · decide (elegir o gasto) · lista.
   3. La tinta de Juan (13-dic-2026): hasta 3 a la vez (la cuarta no nace y Alma lo dice); cada esfera es un pedido con el
      tope por pedido de hoy; al llegar al tope pregunta antes de seguir y solo con su sí sale otro pedido; elegir sigue con
      esa opción hasta el pago.
   4. Solo el principal; el simulacro nunca lanza; la nota de voz de la mesa va al pedido que le toca.
   5. Estático: rutas en Código.js, el Coordinador cierra con opciones y avisa a la esfera, el gesto en sa-nav (antes de la
      rueda) y el inicio carga la pieza.
   node .github/esfera.js [carpeta raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const MOTOR = leer('apps-script/cuatro.js'), SRC = leer('apps-script/esfera.js');
const PRINCIPAL = { email: 'principal@ejemplo.test', nombre: 'Principal', principal: true }, OTRO = { email: 'otro@ejemplo.test', nombre: 'Otro', principal: false };

function caja() {
  const props = {}, x = { lanzados: [], contexto: {} };
  const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math, isFinite, Error,
    CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'm', MODELO_CLASIFICADOR: 'c' }, precioIA_: () => [1, 5],
    Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    celdaSegura_: x => x, conCandado_: fn => fn(), hojaCrear_: () => ({ getLastRow: () => 1, getRange: () => ({ setValues: () => {}, getValues: () => [] }) }),
    adminPorEmail_: e => e === PRINCIPAL.email ? PRINCIPAL : OTRO, esAdminPrincipal_: a => !!(a && a.principal), vozWebAdmin_: () => null, agPrincipal_: () => PRINCIPAL,
    CUATRO_L_CTX_MAX_: 6000,
    cuatroLContexto_: id => x.contexto[id] || '',
    cuatroLContextoPoner_: b => { x.contexto[b.pedido] = b.texto; return { ok: true }; }
  };
  vm.createContext(ctx); vm.runInContext(MOTOR, ctx); vm.runInContext(SRC, ctx);
  /* lanzar de verdad: el mismo motor (en CUATRO_ESTADO), sin disparador ni red */
  ctx.cuatroLanzarPedido_ = (adm, objetivo, origen, opc) => {
    x.lanzados.push({ objetivo, origen, opc });
    const r = ctx.cuatroCon_(ctx.CUATRO_PROP_, (e, ahora, topes) => { if (!ctx.cuatroEncendido_(e, ahora)) ctx.cuatroEncender_(e, ahora, topes, 'prueba'); return ctx.cuatroPedir_(e, ahora, objetivo, origen, opc); });
    return r.ok ? { ok: true, pedido: r.pedido, en_cola: !!r.en_cola, posicion: r.posicion || 0 } : r;
  };
  return { ctx, x, props };
}
const SES = { email: PRINCIPAL.email }, SES_OTRO = { email: OTRO.email };

/* 1 · Lo puro */
{
  const { ctx } = caja();
  const t1 = ctx.esferaTitulo_('Búscame las tiendas de ropa deportiva de Valencia que vendan zapatos On');
  ok(t1.split(' ').length >= 2 && t1.split(' ').length <= 3 && /^Ropa/.test(t1), 'título de 2 o 3 palabras sin «Búscame las tiendas» (' + t1 + ')');
  const t2 = ctx.esferaTitulo_('Necesito que me busques https://ejemplo.test/x una cafetera, llama al +502 5555 1234 o a nadie@ejemplo.test');
  ok(!/https|5555|@/.test(t2) && /Cafetera/.test(t2), 'el título va limpio: sin enlaces, teléfonos ni correos (' + t2 + ')');
  ok(ctx.esferaTitulo_('') === 'Encargo', 'sin palabras: «Encargo»');
  const ops = ctx.esferaOpciones_([{ nombre: 'Tienda A', precio: '149 €', enlace: 'https://a.test/x' }, { nombre: 'Tienda B', enlace: 'javascript:alert(1)' }, { nombre: 'C' }, 'Tienda D', { nombre: 'EE' }, { nombre: 'FF' }]);
  ok(ops.length === 4 && ops[0].enlace === 'https://a.test/x' && ops[1].enlace === '' && ops[2].nombre === 'Tienda D' && ops[3].nombre === 'EE', 'opciones: hasta 4, solo enlaces https');
  ok(ctx.esferaOpciones_([{ nombre: 'Sola' }]).length === 0 && ctx.esferaOpciones_(null).length === 0, 'una sola opción no es una decisión');
}

/* 2 y 3 · La API con el motor de verdad */
{
  const { ctx, x } = caja();
  ok(ctx.esferaApi_(SES_OTRO, { op: 'estado' }).ok === false, 'solo el administrador principal');
  const r1 = ctx.esferaApi_(SES, { op: 'lanzar', texto: 'Búscame las tiendas de Valencia que vendan zapatos On', lado: 'der' });
  ok(r1.ok && x.lanzados.length === 1 && x.lanzados[0].origen === 'esfera', 'soltar con encargo: un pedido a Los 4 con origen «esfera»');
  ok(x.lanzados[0].opc.tope_usd === ctx.cuatroTopes_().tope_tarea_usd && ctx.cuatroTopes_().tope_tarea_usd === 3, 'cada esfera lleva el tope por pedido de hoy (US$3)');
  ok(r1.esferas.length === 1 && r1.esferas[0].estado === 'trabaja' && r1.esferas[0].lado === 'der', 'la primera trabaja en su lado');
  ok(/ya están en eso/.test(r1.dice), 'Alma confirma con una frase corta');
  const r2 = ctx.esferaApi_(SES, { op: 'lanzar', texto: 'Busca una cafetera italiana de seis tazas para el viernes', lado: 'izq' });
  const v2 = r2.esferas.filter(s => s.id === r2.id)[0];
  ok(r2.ok && r2.en_cola && v2.estado === 'fila' && v2.posicion === 1, 'la segunda espera en fila con su número (1)');
  const r3 = ctx.esferaApi_(SES, { op: 'lanzar', texto: 'Reserva una mesa para cuatro el sábado en un italiano', lado: 'izq' });
  ok(r3.ok && r3.esferas.filter(s => s.id === r3.id)[0].posicion === 2, 'la tercera, número 2');
  const r4 = ctx.esferaApi_(SES, { op: 'lanzar', texto: 'Busca un regalo para el cumpleaños del sábado', lado: 'der' });
  ok(r4.ok === false && r4.tres && /tres encargos/.test(r4.error) && x.lanzados.length === 3, 'con 3 vivas la cuarta no nace y Alma lo dice (no se lanza)');
  ok(ctx.esferaApi_(SES, { op: 'lanzar', texto: 'corto', lado: 'der' }).ok === false, 'un encargo de menos de 8 letras no se lanza');

  /* toca: el Coordinador duerme esperando a Juan */
  const id1 = r1.id, s1 = JSON.parse(ctx.PropertiesService.getScriptProperties().getProperty('ESFERA_ESTADO')).filter(s => s.id === id1)[0];
  ctx.cuatroCon_(ctx.CUATRO_PROP_, (e, ahora) => ctx.cuatroEsperar_(e, ahora, 'coordinador', { que: 'persona', ref: 'listo-x', nota: 'Espero a que Juan entre a su cuenta de la tienda.' }));
  let v = ctx.esferaApi_(SES, { op: 'estado' }).esferas.filter(s => s.id === id1)[0];
  ok(v.estado === 'toca' && /Te toca a ti/.test(v.toca), 'pide entrar a la cuenta: la esfera dice «te toca»');

  /* decide · elegir: el Coordinador cierra con opciones */
  ctx.cuatroCon_(ctx.CUATRO_PROP_, (e, ahora) => ctx.cuatroCerrarPedido_(e, ahora, s1.pedido, 'terminado', 'listo'));
  ctx.esferaCierre_(s1.pedido, { hecho: 'Encontré 3 tiendas.', necesito: '¿En cuál compramos?', opciones: [{ nombre: 'Tienda de running', precio: '149,95 €' }, { nombre: 'Gran almacén' }, { nombre: 'Outlet' }] });
  v = ctx.esferaApi_(SES, { op: 'estado' }).esferas.filter(s => s.id === id1)[0];
  ok(v.estado === 'decide' && v.tipo === 'elegir' && v.opciones.length === 3 && v.pregunta === '¿En cuál compramos?', 'el resultado es elegir: las opciones salen en la esfera');
  const v2b = ctx.esferaApi_(SES, { op: 'estado' }).esferas.filter(s => s.id === r2.id)[0];
  ok(v2b.estado === 'trabaja', 'al cerrar la primera, la de la fila empieza');
  const n0 = x.lanzados.length, el = ctx.esferaApi_(SES, { op: 'elegir', id: id1, i: 0 });
  ok(el.ok && x.lanzados.length === n0 + 1 && /Tienda de running/.test(x.lanzados[n0].objetivo) && /pago/.test(x.lanzados[n0].objetivo), 'elegir: Los 4 siguen con esa opción hasta el pago');
  ok(/vamos con Tienda de running/.test(el.dice), 'Alma dice con cuál sigue');
  ok(ctx.esferaApi_(SES, { op: 'elegir', id: id1, i: 1 }).ok === false, 'una decisión se elige una vez');

  /* decide · gasto: el pedido llegó a su tope */
  const sL = JSON.parse(ctx.PropertiesService.getScriptProperties().getProperty('ESFERA_ESTADO')), s2 = sL.filter(s => s.id === r2.id)[0];
  ctx.cuatroCon_(ctx.CUATRO_PROP_, (e, ahora) => ctx.cuatroCerrarPedido_(e, ahora, s2.pedido, 'tope', 'No alcanza el tope del pedido.'));
  v = ctx.esferaApi_(SES, { op: 'estado' }).esferas.filter(s => s.id === r2.id)[0];
  ok(v.estado === 'decide' && v.tipo === 'gasto' && /¿Sigo con hasta US\$3 más\?/.test(v.pregunta), 'en su tope pregunta antes de seguir («¿Sigo con hasta US$3 más?»)');
  const n1 = x.lanzados.length, no = ctx.esferaApi_(SES, { op: 'seguir', id: r2.id, si: false });
  ok(no.ok && x.lanzados.length === n1 && no.esferas.filter(s => s.id === r2.id)[0].estado === 'lista', 'sin su sí no se gasta más: queda lista');
  ok(ctx.esferaApi_(SES, { op: 'seguir', id: r2.id, si: true }).ok === false, 'la pregunta se contesta una vez');

  /* nota de voz de la mesa */
  const nt = ctx.esferaApi_(SES, { op: 'nota', texto: 'Para la mesa del sábado que sea con terraza' });
  ok(nt.ok && nt.a && /terraza/.test(x.contexto[nt.a.pedido] || '') && /Se lo paso al/.test(nt.dice), 'la nota va como contexto al pedido que le toca y Alma dice a quién');
}

/* 4 · El simulacro nunca lanza de verdad */
{
  const { ctx, x } = caja();
  const r = ctx.esferaApi_(SES, { op: 'lanzar', simulacro: true, texto: 'Busca 3 hoteles en Antigua para el sábado', lado: 'izq' });
  ok(r.ok && x.lanzados.length === 0 && r.esferas[0].estado === 'trabaja', 'simulacro: el pedido va al motor en seco, sin lanzar ni gastar');
  ok(ctx.esferaApi_(SES, { op: 'estado' }).esferas.length === 0, 'lo del simulacro no se mezcla con lo real');
  ok(ctx.esferaApi_(SES, { op: 'nota', texto: 'hola' }).a === null, 'sin pedidos en curso la nota no va a nadie (la pantalla la lleva al chat)');
}

/* 5 · Estático */
{
  const cod = leer('apps-script/Código.js'), lz = leer('apps-script/cuatrolanzar.js'), nav = leer('js/sa-nav.js'), ini = leer('alma/inicio.html'), pz = leer('js/sa-esfera.js');
  ok(/case 'esfera': return json_\(esferaApi_\(ses, body\)\)/.test(cod) && /case 'esfera_estado': case 'esfera_seco': return json_\(esferaRobot_\(body\)\)/.test(cod), 'rutas en Código.js (app y robot)');
  ok(/opciones: \{ type: 'array', maxItems: 4/.test(lz) && /esferaCierre_\(af\.pedido, af\)/.test(lz), 'el Coordinador cierra con opciones y la esfera las recibe');
  ok(/cfg\.alDeslizar/.test(nav) && /esferaGesto/.test(nav), 'sa-nav pasa el deslizar a un lado a la página (cfg.alDeslizar)');
  const ge = nav.slice(nav.indexOf('function esferaGesto'), nav.indexOf('function esferaGesto') + 1600);
  ok(/LONG_MS/.test(ge) && /18/.test(ge), 'el gesto empieza antes de la rueda (420 ms) y pasados 18 px');
  ok(/sa-esfera\.js\?v=/.test(ini) && /alDeslizar:/.test(ini), 'el inicio carga la pieza y le pasa el gesto');
  ok(/SAPedal\.montar/.test(pz) && !/class="pboton"/.test(pz), 'la mesa usa el botón único de grabar (SAPedal), no una copia');
  ok(/prefers-reduced-motion/.test(pz) && /SANav\.resortes/.test(pz), 'el movimiento sale de los resortes de la roca y respeta «reducir movimiento»');
  ok(/function zonaDe\(a\)/.test(pz) && /apunta\(x\.zoom\.z, 100, rs\.levantar\)/.test(pz) && /apunta\(x\.zoom\.z, 0, rs\.soltar\)/.test(pz), 'zoom al área en la mesa: el navegador que necesita a Juan crece con «levantar» y vuelve con «soltar» (Juan, 13-dic-2026)');
}

if (fallo) { console.log('::error::La esfera de encargo no cumple: mira los ✗ de arriba.'); process.exit(1); }
console.log('Esfera de encargo: OK');
