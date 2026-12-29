/* Encargo por detrás desde la llamada (guardia 16-dic-2026, Hub #1526 parte 4): con la secretaria en segundo plano Alma dijo
   «ya lo tienes en tu WhatsApp» mientras el encargo seguía en curso, y «mándamelo por WhatsApp a mí» se quedó en «¿Lo envío?».
   1. El camino segundo_plano de voz.js marca la espera (vozSigueMarcar_, Decisión 054) y pasa la llamada a vozSecEncolar_.
   2. vozSecProcesar_ le pasa conv a spSalida_ (así el resultado entra a la llamada si sigue abierta).
   3. La respuesta de la herramienta prohíbe confirmar lo que Juan diga que ya llegó.
   4. vozSecParaMiWhatsApp_: «a mí por WhatsApp» sí; a otra persona, no. El WhatsApp sale al número de quien llamó.
   node .github/encargo-fondo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const voz = fs.readFileSync(path.join(DIR, 'voz.js'), 'utf8'), ficha = fs.readFileSync(path.join(DIR, 'vozficha.js'), 'utf8');

const sp = voz.match(/if \(!spE && !puedeCompl && String\(b\.modo \|\| ''\)\.toLowerCase\(\) === 'segundo_plano'\) \{([\s\S]*?)\n  \}/);
ok(sp && /vozSigueMarcar_\(b\.conv_id/.test(sp[1]), 'segundo_plano marca la espera con vozSigueMarcar_ (si no, la app no sabe que la llamada espera el encargo)');
ok(sp && /vozSecEncolar_\([^;]*b\.conv_id\)/.test(sp[1]), 'segundo_plano pasa b.conv_id a vozSecEncolar_ (el resultado entra a la llamada)');
ok(/vozSecEncolar_\([^;]*b\.conv_id\);\s*vozSigueMarcar_\(b\.conv_id/.test(ficha), 'la secretaria que falló y pasó a segundo plano (vozficha.js) también marca la espera y pasa la llamada');
ok(/function vozSecEncolar_\(tel, pedido, conf, envio, juan, conv\)/.test(voz) && /x\.conv = String\(conv\)/.test(voz), 'vozSecEncolar_ guarda la llamada en la cola');

const proc = (voz.match(/function vozSecProcesar_\(\) \{[\s\S]*?\n\}\n/) || [''])[0];
ok(/spSalida_\(adm, \{.*conv: conv \}\)/.test(proc), 'vozSecProcesar_ pasa conv a spSalida_');
ok(/waEnviar_\(grupo\[0\]\.tel,[^;]*conversa: true/.test(proc), '«a mí por WhatsApp» sale al número de quien llamó (grupo[0].tel), con conversa: true (Decisión 025)');
ok(/!r\.privado/.test(proc), 'lo privado no sale por WhatsApp');

const enc = (voz.match(/function vozSecEncolar_[\s\S]*?\n\}\n/) || [''])[0];
ok(/no lo confirmes/.test(enc), 'la respuesta en_proceso dice «no lo confirmes» aunque Juan diga que ya le llegó');

const blk = (voz.match(/var VOZ_SEC_WA_RX_[\s\S]*?\nfunction vozSecParaMiWhatsApp_[\s\S]*?\n\}\n/) || [''])[0];
const c = {}; vm.createContext(c);
try { vm.runInContext(blk, c); } catch (e) { ok(false, 'vozSecParaMiWhatsApp_ no corre: ' + e); }
if (typeof c.vozSecParaMiWhatsApp_ === 'function') {
  ['Mándamelo por WhatsApp a mí', 'por WhatsApp a mí', 'A mí por WhatsApp, el reporte', 'Pásame el reporte por wasap', 'envíamelo a mi WhatsApp', 'Envíame por WhatsApp el reporte de la semana']
    .forEach(t => ok(c.vozSecParaMiWhatsApp_(t), 'para mí por WhatsApp: «' + t + '»'));
  ['mándaselo por WhatsApp a Recepción', 'Manda el reporte por WhatsApp a Recepción Brunelo', 'revisa las reservas', 'mándamelo por correo', '']
    .forEach(t => ok(!c.vozSecParaMiWhatsApp_(t), 'no es para mí por WhatsApp: «' + t + '»'));
}
process.exit(fallo);
