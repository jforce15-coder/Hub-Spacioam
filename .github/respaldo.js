/* Respaldo diario de las Propiedades del script (apps-script/respaldo.js; Juan, 3-dic-2026), con dobles de Google: sin Drive
   ni propiedades reales. Revisa:
   1. el respaldo lleva las propiedades de trabajo (KINDLE_PANTALLAS…) y NUNCA una llave: ni por el nombre (…_KEY, …TOKEN,
      …SECRETO, …LLAVE, …_URL), ni las de Ajustes → Llaves, ni un valor con forma de llave (sk-ant-…, ghp_…);
   2. una vez al día, de las 3:00 de Valencia en adelante (antes no; dos veces el mismo día, no);
   3. guarda RSP_DIAS_ días: lo más viejo va a la papelera;
   4. respaldo_estado da fechas y tamaños, nunca un nombre ni un valor;
   5. respaldo_restaurar vuelve UNA propiedad a como estaba ese día, guarda antes el valor de ahora en «antes-…», y se
      niega con una llave, con una fecha sin respaldo o con una clave que ese día no existía;
   6. aprender lo llama y el robot tiene las tres acciones.
   node .github/respaldo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(f, 'utf8');

function caja(props, ahoraIso) {
  const mem = Object.assign({}, props), archivos = [];
  let ahora = Date.parse(ahoraIso), n = 0;
  const archivo = (nombre, datos, creado) => ({
    nombre, datos, creado, papelera: false,
    getName() { return this.nombre; }, getSize() { return this.datos.length; },
    getDateCreated() { return new Date(this.creado); }, setTrashed(v) { this.papelera = !!v; },
    getBlob() { const d = this.datos; return { getDataAsString: () => d }; }
  });
  const carpeta = {
    getId: () => 'carpeta1',
    getFiles() { const l = archivos.filter(a => !a.papelera); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; },
    createFile(nombre, datos) { const a = archivo(nombre, datos, ahora); archivos.push(a); n++; return a; }
  };
  /* La hora de Valencia: la caja usa UTC+1 (diciembre). */
  const valencia = d => new Date(d.getTime() + 3600000);
  const ctx = {
    console: { log() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp,
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora; } },
    LLAVES_PERMITIDAS_: [{ nombre: 'GIPHY_KEY' }, { nombre: 'WA_VERIFY_TOKEN' }, { nombre: 'KINDLE_EMAIL' }],
    Utilities: { formatDate(d, zona, f) {
      const v = valencia(d), iso = v.toISOString();
      if (f === 'H') return String(v.getUTCHours());
      if (f === 'yyyy-MM-dd') return iso.slice(0, 10);
      if (f === 'yyyy-MM-dd-HHmmss') return iso.slice(0, 10) + '-' + iso.slice(11, 19).replace(/:/g, '');
      throw new Error('formato ' + f);
    } },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); },
      getProperties: () => Object.assign({}, mem)
    }) },
    DriveApp: { getFolderById: id => { if (id !== 'carpeta1') throw new Error('no'); return carpeta; }, createFolder: () => carpeta }
  };
  vm.createContext(ctx);
  vm.runInContext(leer(path.join(DIR, 'respaldo.js')), ctx);
  ctx.mem = mem; ctx.archivos = archivos; ctx.vivos = () => archivos.filter(a => !a.papelera);
  ctx.mover = iso => { ahora = Date.parse(iso); };
  return ctx;
}

const BASE = {
  KINDLE_PANTALLAS: '[{"id":"p1","huella":"abc"}]', VOZ_TOLERANCIA_S: '12', WA_EQUIPO: '[]', CREADOR_TOPE_MES: '5', CREADOR_ENCENDIDO: 'si', CREADOR_GASTO: '{"usd":0}', CREADOR_EN_CURSO: '{}',
  ANTHROPIC_KEY: 'sk-ant-xxxxxxxxxxxxxxxxxxxxxxxx', GITHUB_TOKEN: 'ghp_' + 'a'.repeat(36), LOGIN_SECRETO: 's1',
  VIGIA_LLAVE: 'v', HUB_URL: 'https://script.google.com/x/exec', SPOTIFY_REFRESH: 'r', GIPHY_KEY: 'g', KINDLE_EMAIL: 'x@kindle.com',
  NOTA_SUELTA: 'pegué sk-ant-' + 'api03-' + 'z'.repeat(20) + ' aquí por error'   // armada en partes: el check de llaves no la confunde
};

/* 1. Qué entra y qué no */
{
  const c = caja(BASE, '2026-12-03T03:30:00Z');
  const r = c.rspHacer_();
  const d = JSON.parse(c.vivos()[0].datos).propiedades;
  ok(r.ok && d.KINDLE_PANTALLAS === BASE.KINDLE_PANTALLAS && d.VOZ_TOLERANCIA_S === '12' && 'WA_EQUIPO' in d, '1. el respaldo lleva las propiedades de trabajo');
  const fuera = ['ANTHROPIC_KEY', 'GITHUB_TOKEN', 'LOGIN_SECRETO', 'VIGIA_LLAVE', 'HUB_URL', 'SPOTIFY_REFRESH', 'GIPHY_KEY', 'KINDLE_EMAIL', 'NOTA_SUELTA'];
  ok(fuera.every(k => !(k in d)), '1. ninguna llave: ni por el nombre, ni las de Ajustes → Llaves, ni un valor con forma de llave');
  ok(!/sk-ant-|ghp_/.test(c.vivos()[0].datos), '1. el archivo no tiene ningún texto con forma de llave');
  ok(r.omitidas === fuera.length && c.vivos()[0].nombre === 'propiedades-2026-12-03.json', '1. cuenta las que quedaron fuera; el archivo lleva la fecha de Valencia');
}

/* 2. Una vez al día, desde las 3:00 de Valencia */
{
  const c = caja(BASE, '2026-12-03T01:30:00Z');   // 2:30 en Valencia
  c.rspSiToca_();
  ok(c.archivos.length === 0, '2. a las 2:30 de Valencia todavía no');
  c.mover('2026-12-03T02:10:00Z'); c.rspSiToca_();   // 3:10
  ok(c.vivos().length === 1 && c.mem.RESPALDO_DIA === '2026-12-03', '2. a las 3:10 sí, y anota el día');
  c.mover('2026-12-03T09:00:00Z'); c.rspSiToca_();
  ok(c.archivos.length === 1, '2. el mismo día no lo repite');
  c.mover('2026-12-04T02:30:00Z'); c.rspSiToca_();
  ok(c.vivos().length === 2, '2. al día siguiente, otro');
}

/* 3. Guarda 30 días */
{
  const c = caja(BASE, '2026-11-01T04:00:00Z');
  for (let i = 0; i < 40; i++) { c.mover(new Date(Date.parse('2026-11-01T04:00:00Z') + i * 86400000).toISOString()); c.rspSiToca_(); }
  const v = c.vivos().map(a => a.nombre).sort();
  ok(v.length <= 31 && v.length >= 30, '3. quedan unos 30 días (' + v.length + ')');
  ok(v[0] >= 'propiedades-2026-11-10' && v[v.length - 1] === 'propiedades-2026-12-10.json', '3. lo más viejo fue a la papelera; lo nuevo se queda');
}

/* 4. respaldo_estado: fechas y tamaños, nada más */
{
  const c = caja(BASE, '2026-12-03T04:00:00Z');
  ok(c.rspEstado_().respaldos.length === 0, '4. sin carpeta: lista vacía, sin crear nada');
  c.rspHacer_();
  const e = c.rspEstado_(), t = JSON.stringify(e);
  ok(e.ok && e.respaldos.length === 1 && e.respaldos[0].fecha === '2026-12-03', '4. da la fecha de cada respaldo');
  ok(!/KINDLE_PANTALLAS|huella|WA_EQUIPO/.test(t), '4. nunca un nombre ni un valor');
}

/* 5. Restaurar una propiedad */
{
  const c = caja(BASE, '2026-12-02T04:00:00Z');
  c.rspHacer_();
  c.mover('2026-12-03T10:00:00Z');
  c.mem.KINDLE_PANTALLAS = '[]';   // un error la vació
  ['CREADOR_TOPE_MES', 'CREADOR_ENCENDIDO', 'CREADOR_GASTO', 'CREADOR_EN_CURSO'].forEach(k => { c.mem[k] = ''; ok(/los pone Juan/.test(c.rspRestaurar_({ fecha: '2026-12-02', clave: k }).error) && c.mem[k] === '', '5. ' + k + ' no se restaura: es de Juan'); });
  const r = c.rspRestaurar_({ fecha: '2026-12-02', clave: 'KINDLE_PANTALLAS' });
  ok(r.ok && r.cambio && c.mem.KINDLE_PANTALLAS === BASE.KINDLE_PANTALLAS, '5. vuelve la propiedad a como estaba ese día');
  const antes = c.vivos().find(a => /^antes-2026-12-03-\d{6}-KINDLE_PANTALLAS\.json$/.test(a.nombre));
  ok(antes && JSON.parse(antes.datos).valor === '[]', '5. guarda antes el valor de ahora en «antes-…»');
  ok(c.vivos().some(a => a.nombre === 'propiedades-2026-12-02.json'), '5. no toca el respaldo de ese día');
  ok(!JSON.stringify(r).includes('huella'), '5. no devuelve el valor');
  const igual = c.rspRestaurar_({ fecha: '2026-12-02', clave: 'KINDLE_PANTALLAS' });
  ok(igual.ok && igual.cambio === false, '5. si ya está igual, no cambia nada');
  ok(/Ajustes/.test(c.rspRestaurar_({ fecha: '2026-12-02', clave: 'CLAUDIO_API_TOPE_JUAN' }).error), '5. el tope de gasto de Claudio no se restaura: es de Juan');
  ok(!c.rspRestaurar_({ fecha: '2026-12-02', clave: 'ANTHROPIC_KEY' }).ok, '5. una llave no se restaura');
  ok(!c.rspRestaurar_({ fecha: '2026-12-02', clave: 'GIPHY_KEY' }).ok, '5. una llave de Ajustes tampoco');
  ok(!c.rspRestaurar_({ fecha: '2026-11-01', clave: 'KINDLE_PANTALLAS' }).ok, '5. sin respaldo de esa fecha: no');
  ok(!c.rspRestaurar_({ fecha: '2026-12-02', clave: 'NO_EXISTIA' }).ok, '5. una clave que ese día no existía: no');
  ok(!c.rspRestaurar_({ fecha: '2-12', clave: 'X' }).ok && !c.rspRestaurar_({ fecha: '2026-12-02', clave: 'a b' }).ok, '5. fecha o clave mal escritas: no');
}

/* 6. Conectado: aprender y el robot */
{
  const cod = leer(path.join(DIR, 'Código.js'));
  const apr = (cod.match(/function aprender\(\) \{[\s\S]*?if \(!cupoPermite_\('fondo'\)\)/) || [''])[0];
  ok(caja({}, '2026-12-03T03:30:00Z').rspEsSecreta_('PEDIDOS_HECHOS_abc', '[]') === true, '6. los pedidos hechos (30 días) no van al respaldo');
  ok(/rspSiToca_\(\)/.test(apr), '6. aprender llama a rspSiToca_ antes de la pausa por cupo');
  ok(['respaldo_estado', 'respaldo_hacer', 'respaldo_restaurar'].every(a => cod.includes("case '" + a + "'")), '6. el robot tiene respaldo_estado, respaldo_hacer y respaldo_restaurar');
}

if (fallo) { console.log('::error::respaldo: hay fallos'); process.exit(1); }
console.log('respaldo: todo bien');
