/* Alma se queda en la Cocina (Juan, 12-dic-2026; js/alma-cocina.js, specs/2026-12-12-cocina-alma-se-queda) con dobles,
   sin navegador ni la app. Revisa:
   1. dónde quedó la Cocina: una sola función lo guarda (solo campos conocidos, cortos) y vence a las 4 h salvo con la
      cocción del Joule en curso;
   2. el cambio de tema: otro tema en la Cocina → el inicio; de vuelta a la cocina fuera de ella → la Cocina donde quedó
      (#volver), sin otra llamada al modelo (herramienta tema_cocina);
   3. lo que Alma sabe: en la Cocina (aviso «COCINA», con la receta, el paso, el término y la cocción) y en el inicio
      (aviso «COCINA EN PAUSA», solo si quedó algo vigente);
   4. tocar la roca en la Cocina (app) abre la llamada de siempre con el contexto y sin salir de la página; fuera de la
      app, nada; con la llamada abierta, cada cambio se cuenta una vez;
   5. los ganchos: la herramienta en la voz (voz.js y alma.json), Cocina con una sola función que restaura y que usa solo
      la API del Recetario, y el inicio que pasa el contexto y el evento.
   node .github/cocina-alma.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const JS = leer('js/alma-cocina.js');

function caja(o) {
  o = o || {};
  const guardado = {}, mensajes = [], idas = [], relojes = [];
  const w = {
    localStorage: { getItem: k => (k in guardado ? guardado[k] : null), setItem: (k, v) => { guardado[k] = String(v); } },
    location: { pathname: o.ruta || '/alma/cocina.html', href: '' },
    AlmaCoccion: o.coccion === undefined ? undefined : { estado: () => o.coccion }
  };
  if (o.app !== false) w.webkit = { messageHandlers: { alma: { postMessage: m => mensajes.push(m) } } };
  const ctx = { window: w, JSON, Math, String, Number, Object, Array, RegExp, Date, isNaN, console,
    setTimeout: (f, ms) => { relojes.push({ f, ms }); return relojes.length; }, clearTimeout: id => { if (relojes[id - 1]) relojes[id - 1].f = null; } };
  vm.createContext(ctx);
  vm.runInContext(JS, ctx, { filename: 'alma-cocina.js' });
  const A = w.AlmaCocina; A._ir = u => idas.push(u);
  const correr = () => { const r = relojes.splice(0); r.forEach(x => x.f && x.f()); };
  return { A, w, guardado, mensajes, idas, correr };
}
const PASO6 = { pagina: 'recetario', pant: 6, term: 56, receta: 'Hamburguesa sous vide', paso: 'Espera', de: 8, termino: 'Rosada pareja', minimo: 135 };
const COCINANDO = { activa: true, fase: 'cocinando', receta: 'Hamburguesa sous vide', objetivo: 56, fin: Date.now() / 1000 + 80 * 60 };

/* 1 · dónde quedó */
{
  const c = caja();
  const g = c.A.guardar(Object.assign({ huesped: 'Ana', telefono: '+50255550000', html: '<b>x</b>' }, PASO6), 1000);
  const s = JSON.parse(c.guardado[c.A.CLAVE]);
  ok(s.pant === 6 && s.term === 56 && s.receta === 'Hamburguesa sous vide' && s.paso === 'Espera' && s.t === 1000, '1 · guarda la pantalla, el paso, el término y la receta');
  ok(!('huesped' in s) && !('telefono' in s) && !('html' in s), '1 · solo campos conocidos: nada de otra cosa');
  ok(c.A.guardar({ pagina: 'recetario', pant: '<script>', receta: 'x'.repeat(300) }).pant === 'biblioteca' && c.A.limpio({ receta: 'x'.repeat(300) }).receta.length <= 80, '1 · una pantalla rara cae en la biblioteca y el texto va corto');
  ok(c.A.guardar({ pagina: 'joule', receta: 'Huevo' }).pagina === 'joule', '1 · Ajustes del Joule también es un lugar');
  c.A.guardar(PASO6, 1000);
  ok(!!c.A.donde(null, 1000 + c.A.VIGENCIA - 1) && c.A.donde(null, 1000 + c.A.VIGENCIA + 1) === null, '1 · vence a las 4 h');
  ok(!!c.A.donde({ activa: true }, 1000 + c.A.VIGENCIA * 5), '1 · con la cocción en curso no vence');
  ok(caja().A.donde(null) === null, '1 · sin nada guardado, nada');
}
/* 2 · cambio de tema */
{
  const A = caja().A;
  ok(A.decidir(false, true) === 'inicio', '2 · otro tema estando en la Cocina → el inicio');
  ok(A.decidir(true, false) === 'cocina', '2 · de vuelta a la cocina fuera de ella → la Cocina');
  ok(A.decidir(true, true) === '' && A.decidir(false, false) === '' && A.decidir(undefined, true) === '', '2 · lo demás no mueve nada');
  ok(A.enCocina('/alma/cocina.html') && !A.enCocina('/alma/inicio.html') && !A.enCocina('/alma/cocina.html.bak'), '2 · sabe si está en la Cocina');
  const c1 = caja({ ruta: '/alma/cocina.html' }); c1.A.evento({ tipo: 'tema_cocina', cocina: false });
  ok(c1.idas[0] === 'https://hub.spacioam.com/alma/inicio.html', '2 · el evento de la app (cocina=false) lleva al inicio');
  const c2 = caja({ ruta: '/alma/inicio.html' }); c2.A.guardar(PASO6); c2.A.evento({ tipo: 'tema_cocina', cocina: true });
  ok(c2.idas[0] === 'https://hub.spacioam.com/alma/cocina.html#volver', '2 · cocina=true en el inicio vuelve a la Cocina donde quedó (#volver)');
  const c3 = caja({ ruta: '/alma/inicio.html' }); c3.A.evento({ tipo: 'tema_cocina', cocina: true });
  ok(c3.idas[0] === 'https://hub.spacioam.com/alma/cocina.html', '2 · sin nada guardado, la Cocina desde el principio');
  const c4 = caja({ ruta: '/alma/inicio.html' }); c4.A.evento({ tipo: 'tema_cocina', cocina: 'no' });
  ok(!c4.idas.length, '2 · un valor que no es sí o no no mueve nada');
}
/* 3 · lo que Alma sabe */
{
  const A = caja().A, ahora = Date.now();
  const t = A.contexto(A.limpio(PASO6), COCINANDO, ahora);
  ok(/^COCINA \(/.test(t) && /«Hamburguesa sous vide», paso 6 de 8: «Espera»/.test(t) && /término 56 °C \(Rosada pareja\), mínimo 2 h 15 min en el agua \(congelada, 1 h más\)/.test(t), '3 · en la Cocina: la receta, el paso y el término');
  ok(/El Joule: «Hamburguesa sous vide» a 56 °C, cocinando, faltan 1 h 20 min/.test(t), '3 · y la cocción con lo que falta');
  ok(/tema_cocina con cocina=false/.test(t) && /tema_cocina con cocina=true/.test(t), '3 · dice cuándo llamar tema_cocina (las reglas van en el contexto, no en el prompt)');
  ok(/Ajustes del Joule \(para «Huevo»\)/.test(A.contexto(A.limpio({ pagina: 'joule', receta: 'Huevo' }), null)), '3 · en Ajustes del Joule lo dice');
  ok(/agua está lista/.test(A.contexto(A.limpio(PASO6), { activa: true, fase: 'agua_lista' })) && /lista: hay que sacarla/.test(A.contexto(null, { activa: true, fase: 'termino' })), '3 · las fases de la cocción en palabras');
  const p = A.paraInicio(A.limpio(PASO6), COCINANDO, ahora);
  ok(/^COCINA EN PAUSA/.test(p) && /cocina=true/.test(p) && !/cocina=false/.test(p), '3 · en el inicio: «COCINA EN PAUSA» y solo cómo volver');
  ok(A.paraInicio(null, COCINANDO) === '', '3 · en el inicio sin nada guardado: nada');
  const ci = caja({ ruta: '/alma/inicio.html', coccion: null }); ci.A.guardar(PASO6);
  ok(/^COCINA EN PAUSA/.test(ci.A.inicio()), '3 · inicio() arma el aviso con lo guardado');
}
/* 4 · la roca en la Cocina */
{
  const c = caja({ coccion: COCINANDO });
  ok(c.A.hablar(PASO6) === true && c.mensajes[0].accion === 'voz' && c.mensajes[0].que === 'hablar' && c.mensajes[0].quedarse === true && /^COCINA/.test(c.mensajes[0].contexto), '4 · un toque: la llamada de siempre con lo que se ve y sin salir de la página');
  ok(!!c.guardado[c.A.CLAVE], '4 · al tocarla, guarda dónde quedó');
  const f = caja({ app: false });
  ok(f.A.hablar(PASO6) === false && !f.mensajes.length, '4 · fuera de la app no hace nada (la página hace lo de antes)');
  const m = caja();
  m.A.contar(PASO6); m.correr();
  ok(!m.mensajes.length && !!m.guardado[m.A.CLAVE], '4 · sin llamada: guarda y no le cuenta nada a Alma');
  m.A.evento({ tipo: 'estado', estado: 'hablando' });
  m.A.contar(Object.assign({}, PASO6, { pant: 7, paso: 'Seca' })); m.A.contar(Object.assign({}, PASO6, { pant: 8, paso: 'Sella' })); m.correr();
  ok(m.mensajes.length === 1 && m.mensajes[0].que === 'contexto' && /paso 8 de 8: «Sella»/.test(m.mensajes[0].texto), '4 · con la llamada abierta, una ráfaga de cambios se cuenta una vez, lo último');
  m.A.contar(Object.assign({}, PASO6, { pant: 8, paso: 'Sella' })); m.correr();
  ok(m.mensajes.length === 1, '4 · lo mismo otra vez no se repite');
  const v = caja(); v.A.contar(PASO6, true); v.correr();
  ok(v.mensajes.length === 1 && v.mensajes[0].quedarse === true, '4 · al volver a la Cocina (#volver) se cuenta enseguida y la pantalla de la llamada se baja');
}
/* 5 · los ganchos */
{
  const VOZ = fs.readFileSync(path.join(DIR, 'voz.js'), 'utf8');
  ok(/vozTemaCocina_\(\)/.test(VOZ.split('function vozDefHerramientas_')[1] || '') && /name: 'tema_cocina', expects_response: false/.test(VOZ), '5 · tema_cocina es herramienta de la voz (voz.js) y no espera respuesta');
  ok(/"tema_cocina": \{ "canales": \["voz"\]/.test(leer('playbooks/alma.json')), '5 · tiene su línea en playbooks/alma.json (sin en_prompt: no suma al prompt)');
  const C = leer('alma/cocina.html');
  ok((C.match(/function restaurar\(/g) || []).length === 1 && /location\.hash === "#volver"/.test(C), '5 · Cocina: una sola función restaura, con #volver');
  ok(!/\.rc-(doc|bib)|querySelector\([^)]*\.rc/.test((C.split('function restaurar(')[1] || '').split('Recetario.montar(')[0]), '5 · restaurar usa solo la API del Recetario (no el diseño)');
  ok(/js\/alma-cocina\.js/.test(C) && /alToques: window\.KToques/.test(C) && /AlmaCocina\.hablar\(dondeAhora\(\)\)/.test(C), '5 · Cocina carga alma-cocina.js y la roca llama a AlmaCocina.hablar');
  ok(/cambio: function \(\) \{ contar\(\); \}/.test(C), '5 · cada pantalla nueva del Recetario guarda dónde quedó');
  ok((JS.match(/setItem\(CLAVE/g) || []).length === 1, '5 · una sola función escribe dónde quedó (guardar)');
  const I = leer('alma/inicio.html');
  ok(/js\/alma-cocina\.js/.test(I) && /AlmaCocina\.inicio\(\)/.test(I) && /AlmaCocina\.evento\(e\)/.test(I), '5 · el inicio pasa «COCINA EN PAUSA» al abrir la llamada y atiende tema_cocina');
  const R = leer('js/alma-recetario.js');
  ok(/function ir\(k, dia, op\)/.test(R) && /dia: E\.abierto && E\.dpant === 'chef'/.test(R), '5 · el Recetario restaura el término y la ficha del Chef del día');
}
process.exit(fallo);
