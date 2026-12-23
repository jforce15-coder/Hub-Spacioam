/* ═══ UNIR CAMBIOS SIN ENTRAR A GITHUB ══════════════════════════════════════════════════════════════════════
   Juan decide; nadie más une. Única excepción (Juan, 12-nov-2026): la unión sola de escalar.js, el PR que hizo falta para
   entregarle un pedido suyo que Alma no podía cumplir, con sus revisiones en verde. Los cambios abiertos (PR) de todos sus repos aparecen en «Pendientes» de la app de Alma
   con un botón «Unir», y Alma los une cuando Juan se lo pide por cualquier canal (voz, WhatsApp, chat) con unir_cambio.
   Usa la llave de GitHub de Conexiones (GITHUB_PRS o GITHUB_TOKEN); para unir necesita permiso de escritura en
   Pull requests y Contents. Si los checks fallaron o hay un choque con main, no une: dice por qué. */
var UNIR_DUENO_ = 'jforce15-coder';
var UNIR_NOMBRES_ = { 'hub-spacioam': 'Hub', 'alma-app': 'App de Alma', 'hola-spacioam': 'Hola', 'epi-spacioam': 'Epi', 'grow-spacioam': 'Grow',
  'mi-spacioam': 'Mi', 'docs-spacioam': 'Docs', 'spacio-am': 'Spacio AM', 'the-gentle-stoic-parent': 'Gentle Stoic Parent' };

function unirGh_(metodo, ruta, cuerpo) {
  var p = PropertiesService.getScriptProperties(), tok = p.getProperty('GITHUB_PRS') || p.getProperty('GITHUB_TOKEN');
  if (!tok) return { codigo: 0, j: null };
  var o = { method: metodo, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } };
  if (cuerpo) { o.contentType = 'application/json'; o.payload = JSON.stringify(cuerpo); }
  try { var r = uf_('https://api.github.com' + ruta, o), t = r.getContentText(); return { codigo: r.getResponseCode(), j: t ? JSON.parse(t) : null }; }
  catch (e) { return { codigo: -1, j: null, error: String(e) }; }
}
function unirNombreRepo_(repo) { var n = String(repo).split('/')[1] || repo; return UNIR_NOMBRES_[n.toLowerCase()] || n; }

/* Los cambios abiertos, con su estado: listo (checks en verde), revisando, fallo o choque. Caché de CUPO_PRS_MIN (3 min;
   antes 45 s): Pendientes y Notificaciones la piden cada 60–90 s (cupo, 19-nov-2026). Unir, Alma y la guardia piden fresco. */
function prsCacheSeg_() { try { return Math.max(15, Math.round(cupoIntervalo_('CUPO_PRS_MIN') * 60)); } catch (e) { return 180; } }
function prsAbiertos_(fresco) {
  var c = CacheService.getScriptCache(); if (!fresco) { var h = c.get('prs_abiertos'); if (h) return JSON.parse(h); }
  var dueno = PropertiesService.getScriptProperties().getProperty('GITHUB_DUENO') || UNIR_DUENO_;
  /* Una sola llamada (GraphQL) con todo: estado, choque y revisiones de cada PR (cupo, 24-nov-2026; antes 1 + 3 por PR).
     Si GitHub no la acepta, se recuerda 6 h y se pide como antes. */
  var g = c.get('prs_gql_no') ? null : prsAbiertosGql_(dueno);
  if (g) { try { c.put('prs_abiertos', JSON.stringify(g), prsCacheSeg_()); } catch (e) {} return g; }
  if (g === false) { try { c.put('prs_gql_no', '1', 21600); } catch (e) {} }
  var s = unirGh_('get', '/search/issues?per_page=30&q=' + encodeURIComponent('is:pr is:open archived:false user:' + dueno));
  if (s.codigo !== 200 || !s.j) return null;
  var lista = (s.j.items || []).map(function (it) {
    var m = /repos\/([^\/]+\/[^\/]+)$/.exec(it.repository_url || ''), repo = m ? m[1] : '';
    var d = unirGh_('get', '/repos/' + repo + '/pulls/' + it.number).j || {};
    var ck = d.head && d.head.sha ? paraClaudeChecks_(repo, d.head.sha) : null;
    var estado = d.draft ? 'borrador' : d.mergeable === false ? 'choque' : ck && ck.fallas ? 'fallo' : ck && ck.corriendo ? 'revisando' : 'listo';
    return { repo: repo, app: unirNombreRepo_(repo), numero: it.number, titulo: it.title, url: it.html_url, estado: estado, fecha: it.created_at, checks: ck };
  });
  try { c.put('prs_abiertos', JSON.stringify(lista), prsCacheSeg_()); } catch (e) {}
  return lista;
}

var PRS_GQL_ = 'query($q: String!) { search(query: $q, type: ISSUE, first: 30) { nodes { ... on PullRequest { number title url createdAt isDraft mergeable ' +
  'repository { nameWithOwner } commits(last: 1) { nodes { commit { oid statusCheckRollup { contexts(first: 100) { nodes { __typename ' +
  '... on CheckRun { status conclusion } ... on StatusContext { state } } } } } } } } } } }';
/* Lo mismo que el camino de antes ({ repo, app, numero, titulo, url, estado, fecha, checks }), en una llamada. false si
   GitHub no acepta la consulta (la llave no deja, la consulta cambió): se deja de intentar 6 h. null si fue la red. */
function prsAbiertosGql_(dueno) {
  var r = unirGh_('post', '/graphql', { query: PRS_GQL_, variables: { q: 'is:pr is:open archived:false user:' + dueno } });
  if (r.codigo === 0) return null;   // sin llave: el camino de antes dice lo mismo
  var nodos = r.codigo === 200 && r.j && r.j.data && r.j.data.search && r.j.data.search.nodes;
  if (!nodos || (r.j.errors && r.j.errors.length)) return r.codigo === -1 || r.codigo >= 500 ? null : false;
  return nodos.filter(function (n) { return n && n.number; }).map(function (n) {
    var cm = (((n.commits || {}).nodes || [])[0] || {}).commit || {}, roll = cm.statusCheckRollup, ck = null;
    if (roll || cm.oid) {
      ck = { total: 0, ok: 0, corriendo: 0, fallas: 0 };
      (((roll || {}).contexts || {}).nodes || []).forEach(function (x) {
        ck.total++;
        if (x.__typename === 'CheckRun') {
          if (x.status !== 'COMPLETED') ck.corriendo++;
          else if (/^(SUCCESS|SKIPPED|NEUTRAL)$/.test(x.conclusion)) ck.ok++;
          else if (x.conclusion === 'ACTION_REQUIRED') ck.corriendo++;
          else ck.fallas++;
        } else { if (/^(PENDING|EXPECTED)$/.test(x.state)) ck.corriendo++; else if (x.state === 'SUCCESS') ck.ok++; else ck.fallas++; }
      });
    }
    var repo = (n.repository || {}).nameWithOwner || '';
    var estado = n.isDraft ? 'borrador' : n.mergeable === 'CONFLICTING' ? 'choque' : ck && ck.fallas ? 'fallo' : ck && ck.corriendo ? 'revisando' : 'listo';
    return { repo: repo, app: unirNombreRepo_(repo), numero: n.number, titulo: n.title, url: n.url, estado: estado, fecha: n.createdAt, checks: ck };
  });
}

/* Cuál une: el enlace, «repo#123», el número, palabras del título o «todos» (los que están listos). */
function prsElegir_(cual, lista) {
  var q = String(cual || '').trim(), m;
  if (!q) return [];
  /* «Todos» son los listos, menos el que en su título pide unirse aparte («unir solo con Juan presente»): el 16-nov una nota
     de voz sobre un huésped unió uno de esos (unirorden.js). Ese se une nombrándolo. */
  if (/^tod[oa]s?$/i.test(q)) return lista.filter(function (x) { return x.estado === 'listo' && !unirAparte_(x.titulo); });
  if ((m = /github\.com\/([^\/]+\/[^\/]+)\/pull\/(\d+)/.exec(q))) return lista.filter(function (x) { return x.repo.toLowerCase() === m[1].toLowerCase() && x.numero === +m[2]; });
  if ((m = /^([\w.-]+)\s*#\s*(\d+)$/.exec(q))) return lista.filter(function (x) { return (x.repo.split('/')[1].toLowerCase() === m[1].toLowerCase() || x.app.toLowerCase() === m[1].toLowerCase()) && x.numero === +m[2]; });
  if ((m = /^#?\s*(\d+)$/.exec(q))) return lista.filter(function (x) { return x.numero === +m[1]; });
  var pal = q.toLowerCase().split(/\s+/).filter(function (w) { return w.length > 2; });
  return lista.filter(function (x) { var t = (x.titulo + ' ' + x.app).toLowerCase(); return pal.length && pal.every(function (w) { return t.indexOf(w) >= 0; }); });
}

function prUnirUno_(pr) {
  if (pr.estado === 'fallo') return { ok: false, pr: pr.app + ' #' + pr.numero, error: 'Sus revisiones fallaron; Claudio lo arregla primero.' };
  if (pr.estado === 'choque') return { ok: false, pr: pr.app + ' #' + pr.numero, error: 'Choca con lo último de main; Claudio tiene que ponerlo al día.' };
  if (pr.estado === 'borrador') return { ok: false, pr: pr.app + ' #' + pr.numero, error: 'Todavía es un borrador.' };
  var r = unirGh_('put', '/repos/' + pr.repo + '/pulls/' + pr.numero + '/merge', { merge_method: 'merge' });
  if (r.codigo === 200) return { ok: true, pr: pr.app + ' #' + pr.numero, titulo: pr.titulo, url: pr.url };
  var por = r.codigo === 403 || r.codigo === 404 ? 'La llave de GitHub no tiene permiso para unir: en Conexiones, pon una con «Read and write» en Pull requests y Contents.'
    : r.codigo === 405 ? 'GitHub no lo deja unir todavía (revisiones pendientes o bloqueo).' : r.codigo === 409 ? 'Choca con lo último de main.' : 'GitHub respondió ' + r.codigo + '.';
  return { ok: false, pr: pr.app + ' #' + pr.numero, error: por };
}

/* ═══ EL VERIFICADOR NO LO TOCA EL QUE SE VERIFICA (Juan, 7-dic-2026) ═══════════════════════════════════════════════════
   Del video de los 1 000 agentes: una revisión en verde solo vale si el agente no la pudo editar; si no, reescribe la prueba
   hasta que pase y el código sigue roto. Cuando Alma une SOLA (escalar.js: el pedido de Juan que necesitó un cambio;
   gasto.js: el equipo de ahorro), un PR que borra, mueve o cambia líneas de una revisión (.github/ o Pruebas/ de la app),
   o le agrega algo que la apaga, espera el «une» de Juan. Agregar pruebas nuevas (archivos o líneas nuevas) sí se une solo.
   El «une» de Juan (unirCambio_ desde el chat, la voz, la app o Modo Creator) no pasa por aquí.
   Decisión 014 (docs/decisiones/014-verificador-intocable.md) */
var UNIR_REVISION_RE_ = /^(\.github\/|Pruebas\/)/;
var UNIR_APAGA_RE_ = /continue-on-error|\|\|\s*true\b|^\s*if:\s*(false|\$\{\{\s*false)|\bexit\s+0\b|process\.exit\(\s*0?\s*\)|\bfallo\s*=\s*0\b/;
/* Sin red: archivos = la lista de GitHub (/pulls/N/files). Devuelve '' o el motivo, en simple. */
function unirPruebasTocadas_(archivos) {
  var motivo = '';
  (archivos || []).some(function (a) {
    var f = String(a.filename || ''), antes = String(a.previous_filename || ''), nombre = f.split('/').pop();
    if (!UNIR_REVISION_RE_.test(f) && !UNIR_REVISION_RE_.test(antes)) return false;
    if (a.status === 'added') return false;   // una prueba nueva no debilita las que ya estaban
    if (a.status === 'removed') motivo = 'borra la revisión ' + nombre;
    else if (a.status === 'renamed' || antes) motivo = 'mueve la revisión ' + nombre;
    else if (Number(a.deletions) > 0) motivo = 'cambia líneas de la revisión ' + nombre;
    else if (!a.patch) motivo = 'no pude ver qué le cambia a la revisión ' + nombre;
    else if (String(a.patch).split('\n').some(function (l) { return /^\+(?!\+\+)/.test(l) && UNIR_APAGA_RE_.test(l.slice(1)); })) motivo = 'agrega algo que apaga la revisión ' + nombre;
    return !!motivo;
  });
  return motivo;
}
/* Con red: '' si Alma lo puede unir sola; si no, el motivo. repo = «dueño/repo». */
function unirTocaPruebas_(repo, num) {
  var f = unirGh_('get', '/repos/' + repo + '/pulls/' + num + '/files?per_page=100').j;
  if (!Array.isArray(f)) return 'no pude leer sus archivos';
  if (f.length >= 100) return 'tiene demasiados archivos para revisarlo sola';
  return unirPruebasTocadas_(f);
}

/* Para Alma (unir_cambio) y para el botón de la app. Sin «cual»: devuelve la lista para que Alma pregunte. */
function unirCambio_(cual) {
  var freno = cual && typeof envioGuardadoFrena_ === 'function' ? envioGuardadoFrena_() : '';   // Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md)
  if (freno) return { ok: false, unidos: [], error: 'No uní nada: ' + freno + '.' };
  var lista = prsAbiertos_(true);
  if (!lista) return { ok: false, error: 'No tengo la llave de GitHub o GitHub no respondió. Se pone en hub.spacioam.com/alma/conexiones.html.' };
  var resumen = lista.map(function (x) { return { cual: x.app + ' #' + x.numero, titulo: x.titulo, estado: x.estado }; });
  if (!lista.length) return { ok: true, unidos: [], abiertos: [], nota: 'No hay cambios pendientes de unir.' };
  if (!cual) return { ok: true, unidos: [], abiertos: resumen, nota: 'Dile a Juan cuáles hay (en simple) y pregúntale cuál une, o si une todos los listos.' };
  var elegidos = prsElegir_(cual, lista);
  if (!elegidos.length && /^tod[oa]s?$/i.test(String(cual).trim())) return { ok: false, error: 'Ninguno está listo para unir todavía' + (lista.some(function (x) { return x.estado === 'listo' && unirAparte_(x.titulo); }) ? ' (hay uno que pide unirse aparte: se une diciendo su número)' : '') + '.', abiertos: resumen };
  if (!elegidos.length) return { ok: false, error: 'No encontré ese cambio entre los abiertos.', abiertos: resumen };
  if (elegidos.length > 1 && !/^tod[oa]s?$/i.test(String(cual).trim())) return { ok: false, error: 'Hay varios que coinciden; pregúntale cuál.', abiertos: elegidos.map(function (x) { return { cual: x.app + ' #' + x.numero, titulo: x.titulo, estado: x.estado }; }) };
  var res = elegidos.map(prUnirUno_);
  try { CacheService.getScriptCache().removeAll(['prs_abiertos'].concat(res.map(function (x) { var m = /github\.com\/([^\/]+)\/([^\/]+)\/pull\/(\d+)/.exec(x.url || ''); return m ? 'prinf_' + m[1] + '_' + m[2] + '_' + m[3] : ''; }).filter(Boolean))); } catch (e) {}   // lo unido se ve al instante
  /* Su microproyecto queda «unido» (#374): la tarjeta de Pendientes sigue la publicación y se cierra sola. */
  res.forEach(function (x) { if (x.ok && x.url) { try { microUnido_(x.url); } catch (e) { console.error('microUnido_: ' + e); } } });
  try { pcSucio_(true); } catch (e) {}   // Pendientes y Notificaciones lo ven unido al instante (pendcache.js)
  return { ok: res.some(function (x) { return x.ok; }), unidos: res.filter(function (x) { return x.ok; }), no_unidos: res.filter(function (x) { return !x.ok; }),
    nota: 'Al unirse se publica solo; los bots de prueba lo revisan después.' };
}
function unirPrSes_(ses, ref) {
  if (!paraClaudePrincipalSes_(ses)) return { ok: false, error: 'Solo el administrador principal une cambios.' };
  return unirCambio_(ref);
}
