/* Lo privado (apps-script/privado.js; Juan, 2-dic-2026: «Esas conversaciones privadas de relaciones no deben compartirse
   con otros usuarios a menos que el usuario principal lo solicite»). Con dobles, sin Google, internet ni IA. Revisa:
   1. la regla (privadoDe_, pura): es privada la de una esfera personal (Relaciones, Finanzas, Health, Comunidad, Esencia),
      la de una persona con ficha «familia», la que el principal marcó privada y los correos; lo de Propósito no; la marca
      de un número vale para todas sus conversaciones; la última fila manda;
   2. la puerta (privadoPuedeVer_): el principal ve todo; otro administrador no ve nada privado, salvo lo que el principal
      le compartió (y solo a él); lo de Propósito, igual que antes;
   3. los avisos (privadoDestinos_, privadoWa_, privadoCorreo_): de una conversación privada solo al principal (y a los
      compartidos), nunca a «todos»; el WhatsApp solo a su número; el correo a su correo; lo de Propósito, igual;
   4. el alcance «huespedes» (Juan: el otro administrador solo puede ver conversaciones con huéspedes): ve una reserva, una
      consulta y un WhatsApp que entró como posible reserva; no ve equipo, proveedor, familia, coordinación interna, redes
      sin reserva, lo que no tiene fila ni los correos; no recibe sus push, WhatsApp ni escalamientos; el robot solo
      restringe y el principal siempre ve todo;
   5. el diseño: cada camino de PRIVADO_PUERTAS_ existe y llama a la puerta; el respaldo «reenviado a todos» del push no
      corre con lo privado; y cada aviso al equipo (pushA_, avisarAdmins_, escalar_, notificar_) lleva su conversación o
      dice «sin conv» en la misma línea. Si esto falla: pasa la conversación (de.conv, el 4.º argumento o { conv }) o, si
      de verdad no es de ninguna conversación, escribe «// sin conv: por qué» en la línea de la llamada.
   node .github/privado.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const ARCH = fs.readdirSync(DIR).filter(f => /\.js$/.test(f));
const TODO = {}; ARCH.forEach(f => { TODO[f] = leer(f); });
const PV = leer('privado.js');

/* ── 1 a 3 · con dobles ── */
const JUAN = { email: 'jefe@prueba', alternos: ['jefe2@prueba'], principal: true, tels: ['50255550100'] };
const ANA = { email: 'ana@prueba', principal: false, tels: ['50255550200'] }, BETO = { email: 'beto@prueba', principal: false, tels: ['50255550300'] };
const GABO = { email: 'gabo@prueba', principal: false, tels: ['50255551000'] };   // en las pruebas del alcance, con «huespedes»
function caja(o) {
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Object, String, Number, Math, Date, RegExp, Array,
    CFG: { WHATSAPP_JUAN: '' },
    fin8_: x => String(x || '').replace(/\D/g, '').slice(-8), normTel_: x => String(x || '').replace(/\D/g, ''),
    bandejaEsferaMapas_: () => ({ conv: o.conv || {}, pers: o.pers || {} }),
    contactosTodos_: () => o.contactos || [],
    personasMarcas_: () => o.marcas || {},
    adminsOp_: () => [JUAN, ANA, BETO, GABO],
    personasMarcar_: () => {},
    hubInbox_: () => o.inbox || [],
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'ADMIN_ALCANCE' ? JSON.stringify(o.alcance || {}) : null), setProperty: (k, v) => { if (k === 'ADMIN_ALCANCE') o.alcance = JSON.parse(v); } }) },
    CacheService: { getScriptCache: () => ({ remove() {} }) }
  };
  vm.createContext(ctx); vm.runInContext(PV, ctx); return ctx;
}
const c = caja({
  conv: { 'hm-reserva-movida': 'finanzas', 'hm-ideas': '' },
  pers: { '55550401': 'relaciones', '55550402': 'health' },
  contactos: [{ tel: '50255550500', tipo: 'familia' }, { tel: '50255550600', tipo: 'proveedor' }],
  marcas: {
    'wa:50255550700': { privado: { valor: '1', ts: 2 } },
    'wa:50255550800': { privado: { valor: '1', ts: 1 }, compartir: { valor: 'ana@prueba', ts: 3 } },
    'hm-quitada': { privado: { valor: '0', ts: 5 } },
    'wa:50255550500': { compartir: { valor: '', ts: 1 } }
  }
});
const M = c.privadoMapas_();
const es = (id, f) => c.privadoDe_(M, id, f);
ok(!es('hm-huesped').privado && !es('wa:50255550600').privado && !es('wa:50255559999').privado, 'lo de Propósito (huésped, proveedor, un número cualquiera) no es privado');
ok(es('wa:50255550401').privado && es('wa:50255550401').razon === 'esfera' && es('wa:50255550402').privado, 'lo personal (Relaciones, Health) es privado');
ok(es('hm-reserva-movida').privado, 'una conversación que Juan movió a una esfera personal (Finanzas) es privada');
ok(!es('hm-ideas').privado, 'un cajón sin esfera sigue en Propósito');
ok(es('wa:50255550500').privado && es('wa:50255550500').razon === 'familia', 'una persona con ficha «familia» es privada aunque su esfera sea Propósito');
ok(es('hm-x', { contacto_tipo: 'familia' }).privado, 'la ficha «familia» que trae la fila también cuenta');
ok(es('wa:50255550700').privado && es('wa:50255550700').razon === 'marca', 'la marca «privado» del principal la vuelve privada');
ok(es('ig:otra', { wa: '+502 5555 0700' }).privado, 'la marca de un número vale para su conversación por otra red');
ok(!es('hm-quitada').privado, 'quitar la marca (valor 0) la devuelve a como era');
ok(es('mail:alguien@x').privado && es('mail:alguien@x').razon === 'correo', 'los correos siguen siendo solo del principal');
ok(!es('op:ana@prueba').privado && !es('').privado, 'el chat de cada uno con Alma no pasa por aquí');

ok(c.privadoPuedeVer_(JUAN, 'wa:50255550500') && c.privadoPuedeVer_({ email: 'jefe2@prueba' }, 'wa:50255550401') && c.privadoPuedeVer_({ principal: true }, 'mail:x@y'), 'el principal (y su correo alterno) ve todo');
ok(!c.privadoPuedeVer_(ANA, 'wa:50255550500') && !c.privadoPuedeVer_(ANA, 'wa:50255550401') && !c.privadoPuedeVer_(ANA, 'wa:50255550700') && !c.privadoPuedeVer_(ANA, 'mail:x@y'), 'otro administrador no ve una conversación de familia, de Relaciones, marcada ni un correo');
ok(!c.privadoPuedeVer_(null, 'wa:50255550500') && !c.privadoPuedeVer_({}, 'wa:50255550500'), 'sin saber quién mira: no es el principal');
ok(c.privadoPuedeVer_(ANA, 'hm-huesped') && c.privadoPuedeVer_(BETO, 'wa:50255550600'), 'lo de Propósito lo ve el equipo, igual que antes');
ok(c.privadoPuedeVer_(ANA, 'wa:50255550800') && !c.privadoPuedeVer_(BETO, 'wa:50255550800'), 'lo que el principal compartió con alguien lo ve esa persona y nadie más');
const lista = c.privadoFiltrar_(ANA, [{ conv_id: 'hm-huesped' }, { conv_id: 'wa:50255550500' }, { conv_id: '' }], x => x.conv_id).map(x => x.conv_id);
ok(JSON.stringify(lista) === JSON.stringify(['hm-huesped', '']), 'una lista para otro administrador pierde lo privado y deja lo demás');

ok(JSON.stringify(c.privadoDestinos_('wa:50255550500', null)) === JSON.stringify(['jefe@prueba']), 'un aviso «a todos» de una conversación privada va solo al principal');
ok(JSON.stringify(c.privadoDestinos_('wa:50255550500', ['ana@prueba', 'jefe@prueba'])) === JSON.stringify(['jefe@prueba']), 'de la lista de turno se queda solo el principal');
ok(JSON.stringify(c.privadoDestinos_('wa:50255550500', ['ana@prueba'])) === '[]', 'si de turno está otro, a él no le llega nada');
ok(JSON.stringify(c.privadoDestinos_('wa:50255550800', null)) === JSON.stringify(['jefe@prueba', 'ana@prueba']), 'lo compartido le llega también a quien se compartió');
ok(c.privadoDestinos_('hm-huesped', null) === null && JSON.stringify(c.privadoDestinos_('hm-huesped', ['ana@prueba'])) === '["ana@prueba"]', 'lo de Propósito se avisa igual que antes');
ok(!c.privadoWa_('wa:50255550500', '+502 5555 0200') && c.privadoWa_('wa:50255550500', '+502 5555 0100') && c.privadoWa_('hm-huesped', '+502 5555 0200'), 'el WhatsApp de aviso de algo privado sale solo al número del principal');
ok(c.privadoCorreo_('wa:50255550500', 'alertas@prueba') === 'jefe@prueba' && c.privadoCorreo_('hm-huesped', 'alertas@prueba') === 'alertas@prueba', 'el correo de aviso de algo privado va al principal, no al buzón de alertas');
ok(c.hubApiPrivado_(ANA, { action: 'hilo', resId: 'wa:50255550500' }) && !c.hubApiPrivado_(JUAN, { action: 'hilo', resId: 'wa:50255550500' }) && !c.hubApiPrivado_(ANA, { action: 'hilo', resId: 'hm-huesped' }),
  'la puerta del Hub niega a otro administrador cualquier acción sobre una conversación privada');
ok(c.hubApiPrivado_(ANA, { action: 'bandeja', convs: ['hm-huesped', 'wa:50255550401'] }) && !c.hubApiPrivado_(ANA, { action: 'uso' }), 'también con varias conversaciones; lo que no nombra ninguna pasa');
ok(c.privadoMarcarApi_({ principal: false, nombre: 'Ana' }, { conv: 'wa:50255550600' }, 'privado').ok === false && c.privadoMarcarApi_({ principal: false }, { conv: 'wa:50255550600', con: 'ana@prueba' }, 'compartir').ok === false,
  'solo el principal marca privado o comparte');

/* Alma la clasifica como vida personal o familiar de Juan: queda privada sola, y antes de los avisos del turno. */
{ const marcadas = []; const c2 = caja({}); c2.personasMarcar_ = (convs, campo, valor) => marcadas.push([convs[0], campo, valor]);
  ok(c2.privadoMarcarAuto_('wa:50255550900', 'Alma: pareja') === true && JSON.stringify(marcadas[0]) === JSON.stringify(['wa:50255550900', 'privado', '1']), 'lo que Alma clasifica como personal o familiar queda marcado privado');
  ok(c2.privadoMarcarAuto_('op:ana@prueba', 'x') === false && marcadas.length === 1, 'el chat de alguien con Alma no se marca'); }
const COD0 = TODO['Código.js'];
ok(/"personal": true o false/.test(COD0) && /personal: actor !== 'juan' && \(r\.personal === true/.test(COD0), 'el router de WhatsApp pregunta si es vida personal o familiar de Juan');
ok(COD0.indexOf('privadoMarcarAuto_(ctx.resId') > 0 && COD0.indexOf('privadoMarcarAuto_(ctx.resId') < COD0.indexOf("if (rt.urgencia === 'urgente') { try { escalar_("), 'la marca queda antes del escalamiento de ese mismo turno');
ok(/case 'privado_ver'/.test(COD0) && /case 'privado_marcar'/.test(COD0), 'los robots privado_ver y privado_marcar existen');

/* ── 4 · el alcance «huespedes» ── */
{ const UUID = '0a1b2c3d-1111-2222-3333-444455556666';
  const o = { contactos: [{ tel: '50255550500', tipo: 'familia' }, { tel: '50255550600', tipo: 'proveedor' }], alcance: { 'gabo@prueba': 'huespedes' },
    inbox: [{ conv_id: 'wa:50255552000', tipo: 'reserva', wa: '50255552000' }, { conv_id: 'wa:50255552100', tipo: 'interno', wa: '50255552100' },
      { conv_id: 'wa:50255550600', tipo: 'reserva', wa: '50255550600' }, { conv_id: 'ig:777', tipo: 'redes' }, { conv_id: 'ig:778', tipo: 'redes', codigo: 'HMX1' },
      { conv_id: 'wa:50255550500', tipo: 'reserva' }, { conv_id: 'wa:50255550200', tipo: 'reserva' }] };
  const g = caja(o), G = { email: 'gabo@prueba' };
  ok(g.privadoQuien_(G).alcance === 'huespedes' && g.privadoQuien_({ tel: '+502 5555 1000' }).email === 'gabo@prueba' && g.privadoQuien_(JUAN).alcance === 'todo', 'el alcance sale de ADMIN_ALCANCE (por correo o por su teléfono); el principal siempre «todo»');
  ok(g.privadoPuedeVer_(G, UUID) && g.privadoPuedeVer_(G, 'inq:' + UUID) && g.privadoPuedeVer_(G, 'wa:50255552000') && g.privadoPuedeVer_(G, 'ig:778'), 'alcance «huespedes»: ve una reserva, una consulta, un WhatsApp de posible reserva y una red ligada a una reserva');
  ok(!g.privadoPuedeVer_(G, 'wa:50255552100') && !g.privadoPuedeVer_(G, 'wa:50255550600') && !g.privadoPuedeVer_(G, 'wa:50255550500') && !g.privadoPuedeVer_(G, 'wa:50255550200'), 'alcance «huespedes»: no ve coordinación interna, un proveedor, la familia ni el número de un administrador');
  ok(!g.privadoPuedeVer_(G, 'wa:50255559998') && !g.privadoPuedeVer_(G, 'ig:777') && !g.privadoPuedeVer_(G, 'mail:a@b') && !g.privadoPuedeVer_(G, 'otra-cosa') && !g.privadoPuedeVer_(G, ''), 'alcance «huespedes»: lo dudoso, sin fila, redes sin reserva, correos o sin conversación: no');
  ok(g.privadoPuedeVer_(ANA, 'wa:50255552100') && g.privadoPuedeVer_(ANA, 'wa:50255550600') && !g.privadoPuedeVer_(ANA, 'wa:50255550500'), 'alcance «todo» sigue igual que antes: todo menos lo privado');
  ok(g.privadoPuedeVer_(JUAN, 'wa:50255550500') && g.privadoPuedeVer_(JUAN, 'wa:50255552100'), 'el principal ve todo');
  ok(g.privadoDestinos_(UUID, null) === null, 'un aviso de una reserva sale a todos como siempre (todos la pueden ver)');
  ok(JSON.stringify(g.privadoDestinos_('wa:50255550600', null)) === JSON.stringify(['jefe@prueba', 'ana@prueba', 'beto@prueba']), 'un aviso de un proveedor «a todos» ya no le llega a quien tiene alcance «huespedes»');
  ok(JSON.stringify(g.privadoDestinos_('wa:50255550600', ['gabo@prueba'])) === '[]' && JSON.stringify(g.privadoDestinos_(UUID, ['gabo@prueba'])) === '["gabo@prueba"]', 'de turno: el escalamiento de algo que no es de huésped no le llega; el de una reserva, sí');
  ok(JSON.stringify(g.privadoDestinos_('', null)) === JSON.stringify(['jefe@prueba', 'ana@prueba', 'beto@prueba']) && JSON.stringify(g.privadoDestinos_('', ['gabo@prueba'])) === '["gabo@prueba"]', 'un aviso «a todos» sin conversación no le llega; uno suyo (su cupo, su pedido) sí');
  ok(!g.privadoWa_('wa:50255550600', '+502 5555 1000') && g.privadoWa_(UUID, '+502 5555 1000') && !g.privadoWa_('', '+502 5555 1000') && g.privadoWa_('wa:50255550600', '+502 5555 0200'), 'el WhatsApp de aviso: a su número solo lo de huéspedes');
  ok(g.privadoAbierto_(UUID) && !g.privadoAbierto_('wa:50255552100') && !g.privadoAbierto_(''), 'privadoAbierto_: solo lo que todos pueden ver sale «a todos» (y el push sin el respaldo «reenviado a todos»)');
  ok(g.hubApiPrivado_(G, { action: 'hilo', resId: 'wa:50255552100' }) && !g.hubApiPrivado_(G, { action: 'hilo', resId: UUID }) && !g.hubApiPrivado_(G, { action: 'vozTarjeta', conv_id: 'conv_01abc' }), 'la puerta del Hub le niega lo que no es de huésped y no toca los ids de las llamadas');
  ok(g.privadoAlcanceRobot_({ email: 'ana@prueba', alcance: 'todo' }, true).ok === false && g.privadoAlcanceRobot_({ email: 'jefe@prueba', alcance: 'huespedes' }, true).ok === false && g.privadoAlcanceRobot_({ email: 'nadie@prueba', alcance: 'huespedes' }, true).ok === false, 'el robot solo restringe, y solo a un administrador que no es el principal');
  ok(g.privadoAlcanceRobot_({ email: 'ana@prueba', alcance: 'huespedes' }, true).ok === true && o.alcance['ana@prueba'] === 'huespedes' && !g.privadoPuedeVer_(ANA, 'wa:50255552100'), 'el robot le pone «huespedes» y desde ya no ve lo demás');
  ok(g.privadoAlcanceApi_({ principal: false }, { email: 'ana@prueba', alcance: 'todo' }).ok === false && g.privadoAlcanceApi_({ principal: true }, { email: 'ana@prueba', alcance: 'todo' }).ok === true && !o.alcance['ana@prueba'], 'volver a «todo» solo lo hace el principal');
  const sinAl = caja({ contactos: [] });
  ok(sinAl.privadoDestinos_('', null) === null && sinAl.privadoAbierto_('wa:50255552100'), 'sin nadie con alcance «huespedes», todo sale como antes'); }

/* ── 5 · el diseño: todos los caminos pasan por la puerta ── */
const sacar = (nombre) => { for (const f of ARCH) { const m = new RegExp('\\nfunction ' + nombre.replace(/\$/g, '\\$') + '\\(([^)]*)\\) \\{[\\s\\S]*?\\n\\}').exec('\n' + TODO[f]); if (m) return { f, src: m[0] }; } return null; };
const puertas = (/var PRIVADO_PUERTAS_ = \[([\s\S]*?)\];/.exec(PV) || [])[1] || '';
const nombres = (puertas.match(/'[\w$]+'/g) || []).map(x => x.slice(1, -1));
ok(nombres.length >= 15, 'PRIVADO_PUERTAS_ lista los caminos (' + nombres.length + ')');
nombres.forEach(n => {
  const d = sacar(n);
  ok(d && /privado(PuedeVer|Destinos|Wa|Correo|Es|De|Filtrar|Quien|Abierto)_\(|privadoConvsDe_\(/.test(d.src), n + ' existe y pasa por la puerta de lo privado' + (d ? ' (' + d.f + ')' : ''));
});
ok(/hubApiPrivado_\(ses, body\)/.test(TODO['Código.js']) && TODO['Código.js'].indexOf('hubApiPrivado_(ses, body)') < TODO['Código.js'].indexOf("case 'cola':"), 'hubApi_ pasa por la puerta antes de cualquier acción');
ok(/case 'cola': return json_\(hubCola_\(body\.horas, body\.hash, ses\)\)/.test(TODO['Código.js']), 'el «Ver todo» del Hub sabe quién mira');
ok(/if \(sinNadie && privadoP\)/.test(TODO['Código.js']), 'un push privado nunca cae en «reenviado a todos»');

/* Cada aviso al equipo lleva su conversación: el argumento que la lleva o «sin conv» en la línea. */
function llamadas(src, fn) {
  const out = [], re = new RegExp('(^|[^\\w.$])' + fn.replace(/\$/g, '\\$') + '\\(', 'g'); let m;
  while ((m = re.exec(src))) {
    const ini = m.index + m[1].length; if (/function\s+$/.test(src.slice(Math.max(0, ini - 12), ini))) continue;
    let i = ini + fn.length, d = 0, args = [''], q = null;
    for (; i < src.length; i++) {
      const ch = src[i];
      if (q) { if (ch === '\\') { args[args.length - 1] += ch + src[++i]; continue; } if (ch === q) q = null; args[args.length - 1] += ch; continue; }
      if (ch === "'" || ch === '"' || ch === '`') { q = ch; args[args.length - 1] += ch; continue; }
      if ('([{'.includes(ch)) { d++; if (d === 1) continue; }
      if (')]}'.includes(ch)) { d--; if (d === 0) break; }
      if (ch === ',' && d === 1) { args.push(''); continue; }
      args[args.length - 1] += ch;
    }
    const linea = src.slice(src.lastIndexOf('\n', ini) + 1, src.indexOf('\n', i) < 0 ? src.length : src.indexOf('\n', i));
    out.push({ args, linea, n: src.slice(0, ini).split('\n').length });
  }
  return out;
}
const REGLA = { pushA_: a => /\bconv\b/.test(a[4] || ''), avisarAdmins_: a => a.length >= 4, notificar_: a => a.length >= 4, escalar_: a => /\bconv\b/.test(a[2] || '') };
const malos = [];
ARCH.forEach(f => Object.keys(REGLA).forEach(fn => llamadas(TODO[f], fn).forEach(x => {
  if (!REGLA[fn](x.args) && !/sin conv/.test(x.linea)) malos.push(f + ':' + x.n + ' ' + fn);
})));
ok(!malos.length, 'cada aviso al equipo lleva su conversación o dice «sin conv»' + (malos.length ? ': ' + malos.join(', ') : ''));

/* Los envíos directos a OneSignal solo viven en pushA_ y pushNuevo_ (Código.js) y en el push de los avisos de la app
   (pushapp.js), que sale solo de vozAvisoPoner_, ya con la puerta. */
const os = ARCH.filter(f => /api\.onesignal\.com\/notifications/.test(TODO[f]));
const fueraOS = os.filter(f => f !== 'Código.js' && f !== 'pushapp.js');
{ const v = (sacar('vozAvisoPoner_') || { src: '' }).src; ok(v.indexOf('privadoPuedeVer_(adm, o.conv)') > 0 && v.indexOf('privadoPuedeVer_(adm, o.conv)') < v.indexOf('pushAppToca_('), 'el push de un aviso de la app sale después de la puerta (vozAvisoPoner_)'); }
ok(!fueraOS.length, 'nadie más manda pushes directos a OneSignal' + (fueraOS.length ? ': ' + fueraOS.join(', ') : ''));

process.exit(fallo);
