/* Modo conversación y Modo instrucción (Juan, 5-dic-2026: «A veces el usuario no necesita una conversación, solo dar una
   instrucción… Alma ya no responde: escucha, transcribe y ejecuta… Tiene que ser silencio. Pero el sonido del inicio de la
   llamada de Alma tiene que seguir»). Sin red ni navegador. Revisa:
     1. UN SOLO LUGAR: el modo se guarda por usuario en el Hub (apps-script/vozmodo.js, propiedad VOZ_MODO) con sesión; lo de
        fábrica es conversación; vozModo y vozModoGuardar están en el enrutador; con dobles: guardar, leer y volver;
     2. SILENCIO: «calle» con instruccion no pide audio a ElevenLabs (sale antes de calleAudio_ y de la voz híbrida) y marca
        la respuesta (instruccion: true); con dobles: no se llama calleAudio_;
     3. LA ROCA: js/sa-nav.js tiene SANav.modoVoz y SANav.rocaInstruccion, el micrófono y el cuadrado van en la misma piedra
        (LOGO, sin otra roca) y los TRES caminos a la voz (almaOpen, almaMini, escActivar) preguntan primero almaInstruccion();
     4. LA PÁGINA: alma/inicio.html tiene el ajuste en Voz y modos, lo lee y lo guarda en el Hub, se lo pasa a la roca y a la
        app (puente «modoVoz»), la app pinta la roca (AlmaCalle.evento → e.instr) y en el navegador suena el inicio de Alma,
        se mueve con la voz por SANav.vozFuera y al terminar suena el fin (nada de voz de Alma);
     5. EL GLOSARIO tiene «Modo instrucción» y «Modo conversación».
   node .github/modo-instruccion.js apps-script */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), DIR = path.join(RAIZ, process.argv[2] || 'apps-script');
let fallo = 0; const ok = (c, m, hacer) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + (hacer ? ' → ' + hacer : '')); fallo = 1; } };
const leer = f => fs.readFileSync(f, 'utf8');
const VM_ = leer(path.join(DIR, 'vozmodo.js')), COD = leer(path.join(DIR, 'Código.js')), CALLE = leer(path.join(DIR, 'calle.js'));
const NAV = leer(path.join(RAIZ, 'js', 'sa-nav.js')), INI = leer(path.join(RAIZ, 'alma', 'inicio.html')), GLO = leer(path.join(RAIZ, 'docs', 'GLOSARIO.md'));
const cuerpo = (t, nombre) => { const i = t.indexOf('function ' + nombre + '('); if (i < 0) return ''; let n = 0, j = t.indexOf('{', i); for (let k = j; k < t.length; k++) { if (t[k] === '{') n++; else if (t[k] === '}' && --n === 0) return t.slice(i, k + 1); } return ''; };

/* 1 · Un solo lugar */
ok(/case 'vozModo': return json_\(vozModoApi_\(ses\)\)/.test(COD) && /case 'vozModoGuardar': return json_\(vozModoGuardarApi_\(ses, body\)\)/.test(COD), '1 · vozModo y vozModoGuardar están en el enrutador (con la sesión)');
const props = {}, sb = {
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  candadoTomar_: () => () => {}, notifQuien_: ses => (ses && ses.email ? String(ses.email).toLowerCase() : ''), console
};
vm.createContext(sb); vm.runInContext(VM_, sb);
const juan = { email: 'Prueba@Ejemplo.com' };
ok(sb.vozModoApi_(juan).modo === 'conversacion', '1 · de fábrica: conversación');
ok(!sb.vozModoApi_(null).ok && !sb.vozModoGuardarApi_(null, { modo: 'instruccion' }).ok, '1 · sin sesión no se lee ni se guarda');
ok(sb.vozModoGuardarApi_(juan, { modo: 'Instrucción' }).modo === 'instruccion' && sb.vozModoApi_({ email: 'prueba@ejemplo.com' }).modo === 'instruccion', '1 · se guarda por usuario (correo sin mayúsculas, «Instrucción» con acento vale)');
ok(sb.vozModoApi_({ email: 'otra@ejemplo.com' }).modo === 'conversacion', '1 · el de otro usuario no cambia');
ok(sb.vozModoGuardarApi_(juan, { modo: 'cualquier cosa' }).modo === 'conversacion' && !JSON.parse(props.VOZ_MODO)['prueba@ejemplo.com'], '1 · algo raro vuelve a conversación y borra la fila');

/* 2 · Silencio */
const ca = cuerpo(CALLE, 'calle_'), iI = ca.indexOf('if (b.instruccion)'), iA = ca.indexOf('calleAudio_('), iS = ca.indexOf('if (b.sin_audio)');
ok(iI > 0 && iI < iA && iI < iS && /if \(b\.instruccion\) \{ out\.instruccion = true; out\.ms = calleMs_\(t0, tA, ms, 0\); return out; \}/.test(ca), '2 · «calle» con instruccion sale antes de pedir la voz (ni ElevenLabs ni voz híbrida) y marca instruccion', 'en calle_, antes de if (b.sin_audio): if (b.instruccion) { out.instruccion = true; … return out; }');
ok(!/VOZ_MODO|vozModo/.test(leer(path.join(DIR, 'voz.js'))) && !/end_call|guardrails/.test(VM_), '2 · el ajuste no toca la llamada de ElevenLabs (voz.js) ni su configuración');

/* 3 · La roca */
ok(/modoVoz: function \(m\) \{/.test(NAV) && /rocaInstruccion: function \(estado\) \{/.test(NAV), '3 · SANav.modoVoz y SANav.rocaInstruccion existen');
ok(/var LOGO = [^\n]*\+ MICROFONO;/.test(NAV) && /class="san-mi"/.test(NAV) && /san-mi-m/.test(NAV) && /san-mi-p/.test(NAV), '3 · el micrófono y el cuadrado van en la misma piedra (LOGO de piedraHTML), sin otra roca', 'agrégalos a LOGO, no dibujes otra roca');
ok(/html\.san-instr \.san-scope \.san-st-spark>\.san-lg\{opacity:0/.test(NAV) && /html\.san-instr-para \.san-scope \.san-mi-p\{opacity:1/.test(NAV), '3 · en Modo instrucción se van la cara y el logo y aparece el micrófono; luego el cuadrado');
const caminos = ['almaOpen', 'almaMini', 'escActivar'].filter(f => !/almaInstruccion\(\)\) return;/.test(cuerpo(NAV, f)));
ok(!caminos.length, '3 · los tres caminos a la voz preguntan primero almaInstruccion() (' + (caminos.join(', ') || 'todos') + ')', 'agrega if (almaInstruccion()) return; al principio');
ok(/VM\.modo !== "instruccion" \|\| !cfg \|\| typeof cfg\.instruccion !== "function"/.test(cuerpo(NAV, 'almaInstruccion')), '3 · en Conversación (o sin cfg.instruccion) todo sigue como hoy');

/* 4 · La página */
ok(/<select id="s-modo-voz"[^>]*><option value="conversacion">Conversación<\/option><option value="instruccion">Instrucción<\/option><\/select>/.test(INI), '4 · Ajustes › Voz y modos tiene «Cómo trabaja Alma»: Conversación o Instrucción');
ok(/hub\("vozModo"\)/.test(INI) && /hub\("vozModoGuardar", \{ modo: I\.modo \}\)/.test(INI) && /SANav\.modoVoz\(I\.modo\)/.test(INI) && /nativa\(\{ accion: "modoVoz", que: "poner", modo: I\.modo \}\)/.test(INI), '4 · lo lee y lo guarda en el Hub y se lo pasa a la roca y a la app');
ok(/instruccion: function \(\) \{ if \(window\.AlmaInstruccion\) AlmaInstruccion\.escuchar\(\); \}/.test(INI) && /SANav\.rocaInstruccion\(e\.instr \|\| ""\)/.test(INI), '4 · la roca llama a AlmaInstruccion y la app la pinta (e.instr)');
const esc = cuerpo(INI, 'instrEscuchar'), ter = cuerpo(INI, 'instrTerminar'), man = cuerpo(INI, 'instrMandar');
ok(/nativa\(\{ accion: "calle", que: "ahora" \}\)/.test(esc) && /sonido\("alma-inicio"\)/.test(esc) && /SANav\.vozFuera\(nivel\)/.test(esc) && /rocaInstruccion\("cuadrado"\)/.test(esc), '4 · al despertarla suena el inicio de Alma, la roca se mueve con tu voz y pasa al cuadrado (en la app, la escucha el Modo calle)');
ok(/sonido\("alma-fin"\)/.test(ter) && /hub\("calle", \{ texto: texto, instruccion: true, sin_audio: true \}\)/.test(man) && !/speechSynthesis|AlmaVoz|SAAlmaVoz/.test(esc + ter + man), '4 · al terminar suena el fin, va al Hub como instrucción y Alma no habla');

/* 5 · Glosario */
ok(/\| \*\*Modo instrucción\*\* \|/.test(GLO) && /\| \*\*Modo conversación\*\* \|/.test(GLO), '5 · el glosario tiene Modo instrucción y Modo conversación', 'agrégalos a docs/GLOSARIO.md');

if (fallo) process.exit(1);
console.log('Modo instrucción: OK.');
