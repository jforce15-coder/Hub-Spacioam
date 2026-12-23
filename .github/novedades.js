/* Novedades en Ajustes (js/sa-novedades.js; specs/2026-12-13-novedades; Juan, 12-dic-2026: «las primeras siete con el estilo B
   y después el resto con el estilo C… filtrar por todas o por probar»). Prueba pura, sin navegador, con datos de mentira:
   1. Portadas: las 7 más nuevas (desde || ts). 2. El resto de 10 en 10 («Ver 10 más»). 3. Lo que Claudio prepara no entra.
   4. «Por probar» nunca deja una probada ni una ya elegida. 5. El botón: Probar · Elegir · Ver. 6. La marca verde.
   7. Por proyecto: los grupos por su prueba más nueva. 8. Sin repetir un id que viene en la lista y en el archivo.
   node .github/novedades.js */
const N = require('../js/sa-novedades.js');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::Novedades: ' + m); fallo = 1; } };
const T0 = Date.UTC(2026, 11, 1);
const proys = ['Alma App', 'Hub', 'Docs'];
const L = Array.from({ length: 25 }, (_, i) => ({ id: 'pr:p' + i, proyecto_id: 'p' + i, titulo: 'Prueba ' + i,
  tipo: ['elegir', 'funciona', 'ver', 'app'][i % 4], estado: i % 3 === 0 ? 'probada' : 'por probar',
  ruta: { proyecto: proys[i % 3], subproyecto: 'Sub ' + (i % 3) }, ts: T0 + i * 3600e3, desde: i === 2 ? T0 + 100 * 3600e3 : 0 }));
L[4].estado = 'revisa'; L[4].eligio = 'B';
const archivo = [Object.assign({}, L[1]), { id: 'pv:x', titulo: 'Preparando', estado: 'preparando', ts: T0 + 999 * 3600e3 }];
const a = N.armar(L, archivo);
ok(a.portadas.length === 7 && a.portadas[0].id === 'pr:p2' && a.portadas[1].id === 'pr:p24', 'portadas = las 7 más nuevas por desde || ts');
ok(a.resto.length === 10 && a.quedan === 8, 'el resto de fábrica son 10 y quedan 8');
ok(N.armar(L, archivo, 20).resto.length === 18 && N.armar(L, archivo, 20).quedan === 0, '«Ver 10 más» suma de 10 en 10');
ok(![].concat(a.portadas, a.todo_resto).some(x => x.estado === 'preparando'), 'lo que Claudio todavía prepara no entra');
const f = N.filtrar(a.todo_resto, 'probar');
ok(f.length > 0 && f.every(x => x.estado !== 'probada' && !x.eligio), '«Por probar» esconde lo probado y lo elegido');
ok(N.filtrar(a.resto, 'todas').length === a.resto.length, '«Todas» deja todo');
ok(N.boton({ estado: 'probada', tipo: 'funciona' }) === 'Ver' && N.boton({ estado: 'por probar', tipo: 'funciona', proyecto_id: 'p1' }) === 'Probar'
  && N.boton({ estado: 'revisa', tipo: 'elegir' }) === 'Elegir' && N.boton({ estado: 'revisa', tipo: 'elegir', eligio: 'B' }) === 'Ver', 'el botón: Probar · Elegir · Ver');
ok(!N.porProbar({ estado: 'por probar', tipo: 'funciona' }) && N.porProbar({ estado: 'revisa', tipo: 'elegir' }), '«Por probar» es solo lo que espera a Juan: elegir o ver sin abrir (Decisión 075)');
ok(N.marca({ estado: 'probada' }) === 'Funcionó' && N.marca({ eligio: 'B' }) === 'Elegiste B' && N.marca({ eligio: 'nota' }) === 'Dejaste una nota'
  && N.marca({ estado: 'por probar' }) === '', 'la marca verde: Funcionó · Elegiste B');
const g = N.grupos(a.resto);
ok(g.length === 3 && g.every((x, i) => !i || g[i - 1].nueva >= x.nueva) && g.every(x => x.filas.every((y, j) => !j || N.fecha(x.filas[j - 1]) >= N.fecha(y))), 'por proyecto: grupos y filas por la más nueva');
ok(g.every(x => x.sub), 'el encabezado lleva el subproyecto cuando todas lo comparten');
const ids = [].concat(a.portadas, a.todo_resto).map(x => x.id);
ok(ids.length === new Set(ids).size && ids.length === 25, 'no repite un id que viene en la lista y en el archivo');
ok(N.numero({ ok: true, lista: L, archivo }) === L.filter(N.porProbar).length, 'el número de la fila cuenta lo que falta probar');
ok(N.cuando({ ts: Date.UTC(2026, 11, 18, 15) }, Date.UTC(2026, 11, 18, 18)) === 'hoy' && N.cuando({ ts: Date.UTC(2026, 11, 2, 15) }, Date.UTC(2026, 11, 18, 15)) === '2 dic', 'la fecha corta');
process.exit(fallo);
