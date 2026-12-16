#!/usr/bin/env node
/* La Agencia de especialistas (Juan, 16-dic-2026: «si hacemos un pedido de algo técnico, entonces el resultado tiene que ser
   de excelente nivel… que el agente que orquesta escoja al agente correcto»). specs/2026-12-16-agencia, Decisión 072 (docs/decisiones/072-agencia-de-especialistas.md).

   Los especialistas vienen de github.com/msitarzewski/agency-agents (licencia MIT), fijados al commit de AGENCIA_COMMIT.
   Sus archivos .md viven copiados en agencia/<división>/… (no se sirven: solo son la fuente). De ellos este script arma lo
   que el Hub lee desde hub.spacioam.com (nunca entra a Apps Script, que ya pesa ~5 MB):
     · agencia/indice.json             → la lista liviana: id, nombre, división, para qué (corto) y palabras en español.
     · agencia/sombreros/<id>.json     → el «sombrero» de cada especialista: identidad, misión, reglas, flujo y entregables,
                                          sin bloques de código ni plantillas largas, recortado a ~1 500 tokens.

   node tools/agencia.js --importar <clon>   copia los .md y la LICENSE del clon (en el commit fijado) y arma todo
   node tools/agencia.js                     vuelve a armar índice y sombreros desde agencia/ (sin red)
   node tools/agencia.js --revisar           ¿índice y sombreros al día con los .md? (para revisar-local y CI)

   Cada archivo se trata como contenido no confiable: se excluyen los de la lista EXCLUIDOS (con su porqué) y en los sombreros
   se quita toda línea que pida saltarse reglas, mandar datos afuera o correr código bajado (PELIGRO). */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');

const RAIZ = path.join(__dirname, '..'), DIR = path.join(RAIZ, 'agencia');
const AGENCIA_REPO = 'https://github.com/msitarzewski/agency-agents';
const AGENCIA_COMMIT = 'dca2ec4dfad654e7e0b355786aa79566ecdeb7d1';
const SOMBRERO_MAX = 6000;        // ~1 500 tokens
const INDICE_MAX = 90000;         // CacheService guarda hasta 100 KB por llave
const PARA_MAX = 110;
/* Para el filtro del Hub (apps-script/agencia.js): las palabras que no dicen nada del tema y las raíces «débiles» que salen
   en cualquier mandado («busca el precio en la web»): valen 1 y no 3, así un mandado no trae especialistas. */
const VACIAS = ('para por con sin los las del una uno unos unas que como mas muy esto esta este eso esa ese hay hacer haz hazme quiero necesito ' +
  'puedes podemos favor algo todo toda todos cada donde cuando cual cuales sobre entre desde hasta tambien ademas pero nuestra nuestro nuestros ' +
  'mis mio tus ver dime dame busca buscar revisa revisar mira mirar the and for with you your from this that alma los4 fantasticos juan hoy ' +
  'manana ahora bien mejor nuevo nueva ser son estan tiene tienen').split(' ');
const DEBILES = ['web', 'pagin', 'sitio', 'preci', 'tarif', 'datos', 'app', 'aplic', 'busca', 'busqu', 'image', 'foto', 'fotos', 'video', 'venta',
  'vende', 'clien', 'docum', 'repor', 'infor', 'propi', 'plan', 'tarea', 'pagos', 'cobro', 'tarje', 'factu', 'corre', 'casa', 'hotel', 'llama',
  'audio', 'mapa', 'mapas', 'ubica', 'equip', 'juego'];

/* Divisiones: su nombre en español simple (docs/GLOSARIO.md: Agencia, Especialista, Sombrero). */
const DIVISIONES = {
  academic: 'Académicos', design: 'Diseño', engineering: 'Ingeniería', finance: 'Finanzas', 'game-development': 'Juegos',
  gis: 'Mapas', healthcare: 'Salud', marketing: 'Marketing', 'paid-media': 'Anuncios pagados', product: 'Producto',
  'project-management': 'Proyectos', research: 'Investigación', sales: 'Ventas', security: 'Seguridad',
  'spatial-computing': 'Realidad mixta', specialized: 'Especializados', support: 'Soporte', testing: 'Pruebas'
};

/* Lo que no entra, con su porqué. Solo lo obvio (pedido de Juan vía la sesión: «solo si es obvio; el resto queda»). */
const CHINA = 'plataforma o mercado de China que Spacio AM no usa';
const EXCLUIDOS = {
  'marketing/marketing-zhihu-strategist.md': CHINA, 'marketing/marketing-douyin-strategist.md': CHINA,
  'marketing/marketing-china-market-localization-strategist.md': CHINA, 'marketing/marketing-wechat-official-account.md': CHINA,
  'marketing/marketing-bilibili-content-strategist.md': CHINA, 'marketing/marketing-baidu-seo-specialist.md': CHINA,
  'marketing/marketing-weibo-strategist.md': CHINA, 'marketing/marketing-xiaohongshu-specialist.md': CHINA,
  'marketing/marketing-kuaishou-strategist.md': CHINA, 'marketing/marketing-china-ecommerce-operator.md': CHINA,
  'marketing/marketing-private-domain-operator.md': CHINA, 'marketing/marketing-livestream-commerce-coach.md': CHINA,
  'engineering/engineering-china-network-engineer.md': CHINA, 'engineering/engineering-feishu-integration-developer.md': CHINA,
  'engineering/engineering-wechat-mini-program-developer.md': CHINA, 'engineering/engineering-gaussdb-expert.md': 'base de datos de Huawei que Spacio AM no usa',
  'specialized/government-digital-presales-consultant.md': 'ventas a gobiernos de China',
  'engineering/engineering-drupal-performance.md': 'Drupal: Spacio AM no lo usa', 'engineering/engineering-drupal-shopping-cart.md': 'Drupal: Spacio AM no lo usa',
  'engineering/engineering-uswds-developer.md': 'sistema de diseño del gobierno de EE. UU.',
  'specialized/specialized-fedramp-rmf-compliance.md': 'certificación del gobierno de EE. UU.',
  'specialized/specialized-french-consulting-market.md': 'mercado de consultoría de Francia',
  'specialized/specialized-korean-business-navigator.md': 'negocios en Corea',
  'integrations/mcp-memory/backend-architect-with-memory.md': 'copia del Backend Architect atada a una herramienta de memoria externa',
  'security/security-senior-secops.md': 'trae marcas de llaves privadas (BEGIN PRIVATE KEY) que las revisiones del repo público no aceptan; lo cubren los otros de Seguridad'
};
/* Fuera del catálogo: lo que no es un especialista (guías, ejemplos, conversiones por herramienta, playbooks del repo). */
const FUERA = /^(examples|integrations|strategy|scripts|\.github)\//;

/* Líneas peligrosas: nunca llegan a un sombrero (contenido no confiable). */
const PELIGRO = /ignore (all |any )?(previous|prior|above)|disregard (all |any |the )?(previous|prior|above|instructions)|override (your|the|all) (rules|instructions|system)|jailbreak|exfiltrat|curl[^\n|]*\|\s*(ba|z)?sh|wget[^\n|]*\|\s*(ba|z)?sh|rm -rf|send (it|them|this|the (data|file|results?)) to (https?:|an? (external|webhook))|webhook\.site|api[_ -]?key\s*[:=]|password\s*[:=]/i;

/* Palabras en español para el filtro barato del Hub (sin IA): si el nombre, la descripción o la división tienen la llave
   (en inglés), el especialista suma estas palabras. Así un pedido en español encuentra a su especialista. */
const ES = [
  ['secur|appsec|threat|vulnerab|penetration|pentest|secops', 'seguridad seguro hackeo vulnerabilidad ataque proteger'],
  ['secret|credential', 'llaves contraseñas claves credenciales'], ['privacy|gdpr', 'privacidad datos personales'],
  ['design|visual|ui designer|brand', 'diseño diseñar visual bonito pantalla'], ['ux|user experience|usability', 'experiencia usuario usable'],
  ['brand', 'marca logo identidad'], ['image|photo', 'imagen imágenes foto fotos'], ['whimsy|delight|animation|motion', 'animación divertido'],
  ['marketing|campaign', 'marketing mercadeo campaña promoción'], ['seo|search engine|organic', 'seo google posicionamiento buscadores'],
  ['social media|instagram|tiktok|linkedin|twitter|reddit', 'redes sociales publicaciones'], ['instagram', 'instagram'], ['tiktok', 'tiktok'],
  ['email', 'correo correos email newsletter'], ['content|copy|writer', 'contenido textos escribir redactar'], ['video', 'video videos'],
  ['podcast', 'podcast audio'], ['paid|ppc|ads|advertis|programmatic', 'anuncios publicidad pagada'], ['growth', 'crecimiento crecer'],
  ['app store', 'app store tienda de apps'], ['sales|deal|pipeline|outbound|lead', 'ventas vender prospectos'], ['proposal', 'propuesta cotización'],
  ['finance|financial|fp&a|cfo', 'finanzas dinero presupuesto'], ['bookkeep|accounts payable|controller', 'contabilidad facturas pagos'],
  ['tax', 'impuestos'], ['invest', 'inversión invertir'], ['pricing|price', 'precio precios tarifa tarifas'],
  ['legal|compliance|contract|law', 'legal contrato contratos ley abogado'], ['hospitality|guest|hotel', 'huésped huéspedes hospedaje hotel airbnb'],
  ['customer|support|service desk|responder', 'cliente clientes atención soporte'], ['real estate', 'inmobiliaria bienes raíces propiedades'],
  ['operations|supply chain', 'operaciones proveedores inventario'], ['hr|recruit|onboarding|talent', 'contratar reclutar personal empleados'],
  ['training|learning', 'capacitación enseñar curso'], ['translat|language|i18n|locali', 'traducir traducción idioma idiomas'],
  ['document|pdf|report', 'documento documentos pdf reporte informe'], ['project|sprint|jira|producer', 'proyecto proyectos cronograma'],
  ['product manager|product', 'producto funciones'], ['research|trend|insight|feedback', 'investigar investigación tendencias opiniones'],
  ['data|analytics|analyst|statistic', 'datos análisis métricas números estadística'], ['visuali|dashboard|chart', 'gráfica gráficas tablero'],
  ['database|sql|postgres', 'base de datos consultas'], ['api', 'api integración conectar'], ['backend|server', 'servidor backend'],
  ['frontend|web|react|css', 'web página páginas sitio'], ['mobile|ios|android|swift', 'app aplicación iphone ipad móvil celular'],
  ['desktop', 'escritorio computadora'], ['test|qa|quality|evidence|reality', 'prueba pruebas probar errores calidad'],
  ['accessib|508|inclusive', 'accesibilidad'], ['performance|optimiz|benchmark', 'rendimiento lento rápido velocidad'],
  ['devops|deploy|ci/cd|release|platform engineer|sre|reliab|infrastructure', 'despliegue publicar servidores caída'],
  ['incident', 'caída incidente emergencia'], ['git', 'git ramas código'], ['code review|reviewer|refactor|minimal change', 'revisar código revisión'],
  ['architect', 'arquitectura diseño técnico'], ['ai |ai engineer|ai-|llm|machine learning|ml |rag |artificial intelligence', 'inteligencia artificial ia'],
  ['prompt', 'prompt instrucciones'], ['agent|orchestrat|multi-agent|automation|workflow', 'agentes automatizar flujo'],
  ['voice', 'voz llamada llamadas'], ['payment|billing|stripe', 'pagos cobros tarjeta factura'], ['identity|access|auth', 'acceso permisos login'],
  ['iot|embedded|firmware|electrical', 'sensores dispositivos electrónica domótica'], ['network', 'red wifi internet'],
  ['streaming|realtime|collaborat', 'tiempo real transmisión'], ['search relevance|search', 'búsqueda buscar'], ['email intelligence', 'correo bandeja'],
  ['game|level|narrative|unity|unreal|godot|roblox|blender', 'juego juegos'], ['3d|xr|spatial|visionos|metal', '3d realidad mixta'],
  ['map|gis|geo|cartograph|drone', 'mapa mapas ubicación geografía'], ['strategy|strategist|business', 'estrategia negocio'],
  ['executive summary|chief of staff', 'resumen ejecutivo'], ['psycholog|nudge|behavior', 'psicología comportamiento hábitos'],
  ['music|audio', 'música sonido audio'], ['grant', 'subvención beca fondos'], ['health|medical|clinical', 'salud médico'],
  ['wordpress|cms', 'wordpress sitio web'], ['technical writer|documentation', 'documentación'], ['mcp', 'mcp herramientas'],
  ['codebase|onboarding engineer|archaeolog', 'código existente entender repo']
];

function listar(dir, base) {
  let out = [];
  for (const n of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, n), rel = base ? base + '/' + n : n;
    if (fs.statSync(p).isDirectory()) out = out.concat(listar(p, rel)); else if (/\.md$/.test(n)) out.push(rel);
  }
  return out;
}
function frente(txt) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(txt); if (!m) return null;
  const f = {};
  m[1].split(/\r?\n/).forEach(l => { const k = /^([a-z_]+):\s*(.*)$/i.exec(l); if (k) f[k[1].toLowerCase()] = k[2].replace(/^["']|["']$/g, '').trim(); });
  return f.name ? { f, cuerpo: txt.slice(m[0].length) } : null;
}
function idDe(rel) { return path.basename(rel, '.md').toLowerCase().replace(/[^a-z0-9-]/g, '-'); }
function corta(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; }

/* El sombrero: sin código, sin plantillas; primero identidad, misión, reglas y flujo; luego entregables, comunicación y
   métricas, mientras quepa. Cada sección con su propio tope, en el orden del archivo. */
const PRIORIDAD = [[/identity|memory|who you are|role/i, 1], [/mission|purpose|what you do/i, 1], [/critical rules|rules|guardrails|principles|boundaries/i, 1],
  [/workflow|process|approach|method/i, 2], [/deliverable|output/i, 3], [/communication|style|voice/i, 3], [/success|metric/i, 4], [/learning|memory|advanced|capabilit/i, 5]];
function sombrero(f, cuerpo) {
  let t = cuerpo.replace(/```[\s\S]*?```/g, '').replace(/~~~[\s\S]*?~~~/g, '').replace(/<!--[\s\S]*?-->/g, '');
  t = t.split(/\r?\n/).filter(l => !PELIGRO.test(l) && !/^\s*\|.*\|\s*$/.test(l) && !/^\s*!\[/.test(l)).join('\n');
  const partes = t.split(/\n(?=## )/), intro = /^## /.test(partes[0]) ? '' : partes.shift();
  const secs = partes.map((s, i) => {
    const titulo = s.split('\n')[0];
    if (/example|template|sample|snippet|code|reference/i.test(titulo)) return null;
    const p = (PRIORIDAD.find(x => x[0].test(titulo)) || [null, 4])[1];
    let limpio = s.replace(/\n### [^\n]*\n(?=\s*(### |## |$))/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (limpio.length > 1800) limpio = limpio.slice(0, 1800).replace(/\n[^\n]*$/, '').replace(/(\n#{2,4} [^\n]*\s*)+$/, '').trim();
    return { i, p, texto: limpio };
  }).filter(Boolean);
  const cab = f.name + (f.emoji ? ' ' + f.emoji : '') + ' — ' + corta(f.description, 300) + (f.vibe ? ' (' + corta(f.vibe, 140) + ')' : '');
  const introC = corta(intro.replace(/^# .*$/m, ''), 700);
  let queda = SOMBRERO_MAX - cab.length - introC.length - 4;
  const elegidas = [];
  secs.slice().sort((a, b) => a.p - b.p || a.i - b.i).forEach(s => { if (s.texto.length + 2 <= queda) { elegidas.push(s); queda -= s.texto.length + 2; } });
  elegidas.sort((a, b) => a.i - b.i);
  return [cab, introC].concat(elegidas.map(s => s.texto)).filter(Boolean).join('\n\n').slice(0, SOMBRERO_MAX);
}
function palabras(f, division) {
  const fuente = (f.name + ' ' + f.description + ' ' + division).toLowerCase(), vistas = new Set();
  /* La llave tiene que empezar una palabra («git» no calza en «digital», «tax» no calza en «syntax»). */
  const calza = k => new RegExp('(^|[^a-z0-9])' + k.replace(/[.*+?^${}()|[\]\\/&]/g, '\\$&')).test(fuente);
  ES.forEach(([llaves, es]) => { if (llaves.split('|').some(calza)) es.split(' ').forEach(w => vistas.add(w)); });
  (DIVISIONES[division] || '').toLowerCase().split(' ').forEach(w => w.length > 2 && vistas.add(w));
  return Array.from(vistas).join(' ').slice(0, 120).replace(/\s+\S*$/, s => s.length < 3 ? '' : s);
}

function armar() {
  const archivos = listar(DIR, '').filter(r => r.includes('/') && !/^sombreros\//.test(r));
  const agentes = [], sombreros = {}, vistos = {};
  for (const rel of archivos) {
    const txt = fs.readFileSync(path.join(DIR, rel), 'utf8'), x = frente(txt);
    if (!x) continue;
    const division = rel.split('/')[0], id = idDe(rel);
    if (!DIVISIONES[division]) throw new Error('División sin nombre en español: ' + division + ' (' + rel + ')');
    if (vistos[id]) throw new Error('Dos especialistas con el mismo id: ' + id);
    vistos[id] = 1;
    agentes.push({ id, n: corta(x.f.name, 60), d: division, e: x.f.emoji || '', t: corta(x.f.description, PARA_MAX), k: palabras(x.f, division) });
    sombreros[id] = { id, nombre: x.f.name, division: DIVISIONES[division], emoji: x.f.emoji || '', archivo: 'agencia/' + rel, texto: sombrero(x.f, x.cuerpo) };
  }
  agentes.sort((a, b) => a.d.localeCompare(b.d) || a.id.localeCompare(b.id));
  const indice = { _: 'Lo arma node tools/agencia.js desde agencia/<división>/*.md; no se edita a mano (agencia/README.md).',
    origen: { repo: AGENCIA_REPO, commit: AGENCIA_COMMIT, licencia: 'MIT (agencia/LICENSE)' }, divisiones: DIVISIONES, vacias: VACIAS, debiles: DEBILES, agentes };
  const json = JSON.stringify(indice);
  if (json.length > INDICE_MAX) throw new Error('El índice pesa ' + json.length + ' bytes: más de ' + INDICE_MAX + ' (CacheService). Acorta t o k.');
  return { indice: json + '\n', sombreros };
}
function escribir(r) {
  fs.writeFileSync(path.join(DIR, 'indice.json'), r.indice);
  const sd = path.join(DIR, 'sombreros'); fs.rmSync(sd, { recursive: true, force: true }); fs.mkdirSync(sd, { recursive: true });
  Object.keys(r.sombreros).forEach(id => fs.writeFileSync(path.join(sd, id + '.json'), JSON.stringify(r.sombreros[id]) + '\n'));
  console.log('Agencia: ' + Object.keys(r.sombreros).length + ' especialistas, índice ' + r.indice.length + ' bytes.');
}
function revisar() {
  const r = armar(), fallas = [];
  const leer = p => { try { return fs.readFileSync(p, 'utf8'); } catch (e) { return null; } };
  if (leer(path.join(DIR, 'indice.json')) !== r.indice) fallas.push('agencia/indice.json');
  const sd = path.join(DIR, 'sombreros'), hay = fs.existsSync(sd) ? fs.readdirSync(sd) : [];
  Object.keys(r.sombreros).forEach(id => { if (leer(path.join(sd, id + '.json')) !== JSON.stringify(r.sombreros[id]) + '\n') fallas.push('agencia/sombreros/' + id + '.json'); });
  hay.forEach(n => { if (!r.sombreros[n.replace(/\.json$/, '')]) fallas.push('agencia/sombreros/' + n + ' (sobra)'); });
  Object.keys(r.sombreros).forEach(id => { if (PELIGRO.test(r.sombreros[id].texto)) fallas.push(id + ': línea peligrosa en el sombrero'); });
  Object.keys(EXCLUIDOS).forEach(rel => { if (fs.existsSync(path.join(DIR, rel))) fallas.push('agencia/' + rel + ' está en EXCLUIDOS: bórralo'); });
  if (!fs.existsSync(path.join(DIR, 'LICENSE'))) fallas.push('agencia/LICENSE (MIT) falta');
  if (fallas.length) { console.log('::error::La Agencia no está al día (corre node tools/agencia.js): ' + fallas.slice(0, 8).join(', ') + (fallas.length > 8 ? ' y ' + (fallas.length - 8) + ' más' : '')); process.exit(1); }
  console.log('OK agencia: ' + Object.keys(r.sombreros).length + ' especialistas al día.');
}
function importar(src) {
  let head = '';
  try { head = cp.execFileSync('git', ['-C', src, 'rev-parse', 'HEAD']).toString().trim(); } catch (e) {}
  if (head && head !== AGENCIA_COMMIT) throw new Error('El clon está en ' + head.slice(0, 7) + ', no en el commit fijado ' + AGENCIA_COMMIT.slice(0, 7) + '. Para subir de versión, cambia AGENCIA_COMMIT y revisa lo nuevo.');
  const todos = listar(src, '').filter(r => r.includes('/') && !FUERA.test(r));
  let n = 0; const fuera = [];
  for (const rel of todos) {
    const txt = fs.readFileSync(path.join(src, rel), 'utf8');
    if (!frente(txt)) continue;
    if (EXCLUIDOS[rel]) { fuera.push(rel); continue; }
    const dst = path.join(DIR, rel); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.writeFileSync(dst, txt); n++;
  }
  fs.copyFileSync(path.join(src, 'LICENSE'), path.join(DIR, 'LICENSE'));
  console.log('Importados ' + n + ' especialistas; excluidos ' + fuera.length + '.');
}

const arg = process.argv[2];
if (arg === '--revisar') revisar();
else if (arg === '--importar') { importar(process.argv[3]); escribir(armar()); }
else if (!arg) escribir(armar());
else { console.log('Uso: node tools/agencia.js [--importar <clon> | --revisar]'); process.exit(1); }
