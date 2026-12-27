/* Arma voz-chico/hub_copia.js: la COPIA EXACTA de las reglas puras del Hub que usa el Hub chico de la voz (voz-chico/,
   Juan eligió «Hub voz A», 24-nov-2026). Copia, tal cual y en este orden, cada declaración de arriba (una función o un
   var) que empieza con el nombre de la lista; nada más. Así el chico decide igual que la respuesta rápida del Hub (charla
   sin IA, hacer / completo / instantánea, el puente, limpiar lo que dice el modelo) sin cargar los 4 MB del Hub.
     node tools/voz-chico-copiar.js            reescribe voz-chico/hub_copia.js
     node tools/voz-chico-copiar.js --revisar  sale con 1 si está desfasada (lo usa el check .github/voz-chico.js)
   Si cambias una de estas reglas en apps-script/, corre este script y sube hub_copia.js en el mismo PR. */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');

/* [archivo de apps-script, nombres]: cada nombre es el PRIMERO que declara su línea (function X / var X). */
const LISTA = [
  ['calle.js', ['CALLE_CLAUDIO_RE_', 'CALLE_CLAUDIO_NO_RE_', 'calleNorm_', 'calleClaudio_', 'CALLE_CHARLA_', 'calleCharla_', 'calleLimpiar_', 'calleCorto_', 'CALLE_CONFIRMA_RE_', 'calleUnaVez_']],
  ['voz.js', ['VOZ_HERRAMIENTA_RX_', 'VOZ_HERRAMIENTA_HABLADA_RX_', 'vozSinNotas_']],
  ['rapido.js', ['VOZ_RAPIDO_HACER_', 'VOZ_RAPIDO_HACER_RE_', 'VOZ_RAPIDO_HACER_EXTRA_RE_', 'VOZ_RAPIDO_COMPLETO_RE_', 'RAPIDO_VER_RE_', 'RAPIDO_PASADO_RE_', 'rapidoSinPasado_', 'RAPIDO_AVISA_HECHO_RE_', 'rapidoAvisaHecho_', 'VOZ_RAPIDO_LEER_RE_', 'VOZ_RAPIDO_HECHO_RE_', 'VOZ_RAPIDO_NO_SABE_RE_', 'RAPIDO_PASAR_', 'rapidoPideHacer_', 'rapidoNorm_']],
  ['solicitudtipo.js', ['SOLICITUD_UBICAR_RE_', 'solicitudTipoReglas_']],   // las reglas de respaldo del tipo de solicitud (fluidaDecide_ sin Jev)
  ['guia.js', ['GUIA_PIDE_RX_', 'guiaPideCamino_']],
  ['escalar.js', ['ESCALAR_A_', 'ESCALAR_VERBO_', 'ESCALAR_PROMESA_RE_', 'ESCALAR_PREGUNTA_RE_', 'ESCALAR_CAPACIDAD_RE_', 'escalarNorm_', 'escalarNoPudo_']],
  ['maricarmen.js', ['maricarmenAlter_']],
  ['puertaadmin.js', ['hubRolAdmin_', 'hubRolSes_', 'hubFichasDe_']],   // de quién es la sesión (chicoAdm_)
  ['instantaneas.js', ['INST_VOZ_MAX_', 'INST_NO_NOMBRE_', 'INST_V_', 'INST_DIA_', 'instNorm_', 'instRe_', 'INST_REGLAS_', 'instReglas_', 'instReconocer_']],
  ['vozfluida.js', ['FLUIDA_PALABRAS_', 'FLUIDA_HISTORIA_', 'FLUIDA_SISTEMA_', 'FLUIDA_PASAR_', 'FLUIDA_DESPEDIDAS_', 'FLUIDA_DESP_PALABRAS_RE_', 'FLUIDA_DESP_CIERRE_RE_', 'fluidaDespedida_',
    'FLUIDA_DIAS_N_', 'fluidaDias_', 'FLUIDA_NUM_', 'FLUIDA_FECHA_RE_', 'FLUIDA_FECHA_ANTES_RE_', 'FLUIDA_MES_RE_', 'fluidaMesIdx_', 'fluidaFechaPartes_', 'fluidaMesUnico_', 'fluidaFecha_',
    'FLUIDA_ACLARA_RE_', 'FLUIDA_AYUDA_RE_', 'FLUIDA_SOLO_CONTESTA_', 'fluidaSoloContesta_', 'fluidaPorPasar_',
    'FLUIDA_PUENTES_', 'fluidaPedido_', 'fluidaDecide_', 'fluidaPuente_', 'FLUIDA_A_MEDIAS_RE_', 'FLUIDA_PREG_RESPUESTA_RE_', 'FLUIDA_DICE_RESPUESTA_RE_', 'fluidaRespuesta_']]
];

/* Una declaración de arriba: desde su línea hasta antes de la siguiente cosa que empieza en la columna 0 (otra función,
   otro var, un comentario) que no sea su cierre («}», «];», «};»). */
const INICIO_RE = /^(?:function\s|var\s|let\s|const\s|\/\*|\/\/|[A-Za-z_$][\w$]*\s*[(=.])/;
function declaracion(texto, nombre, archivo) {
  const ls = texto.split('\n');
  const re = new RegExp('^(?:function\\s+' + nombre.replace(/\$/g, '\\$') + '\\s*\\(|var\\s+' + nombre.replace(/\$/g, '\\$') + '\\s*=)');
  const i = ls.findIndex(l => re.test(l));
  if (i < 0) throw new Error('No encontré ' + nombre + ' en apps-script/' + archivo);
  let j = i + 1;
  while (j < ls.length && !INICIO_RE.test(ls[j])) j++;
  while (j > i + 1 && !ls[j - 1].trim()) j--;
  return ls.slice(i, j).join('\n');
}

function armar(raiz) {
  const partes = ['/* GENERADO por tools/voz-chico-copiar.js: copia EXACTA de reglas puras del Hub (apps-script/). No lo edites aquí:',
    '   cambia el original en apps-script/ y corre «node tools/voz-chico-copiar.js». El check .github/voz-chico.js falla si se desfasa. */', ''];
  for (const [archivo, nombres] of LISTA) {
    const texto = fs.readFileSync(path.join(raiz, 'apps-script', archivo), 'utf8');
    partes.push('/* ── de apps-script/' + archivo + ' ── */');
    for (const n of nombres) partes.push(declaracion(texto, n, archivo));
    partes.push('');
  }
  return partes.join('\n');
}

if (require.main === module) {
  const destino = path.join(RAIZ, 'voz-chico', 'hub_copia.js'), nuevo = armar(RAIZ);
  if (process.argv.includes('--revisar')) {
    const ya = fs.existsSync(destino) ? fs.readFileSync(destino, 'utf8') : '';
    if (ya !== nuevo) { console.log('::error::voz-chico/hub_copia.js está desfasada del Hub: corre «node tools/voz-chico-copiar.js» y súbela.'); process.exit(1); }
    console.log('✓ voz-chico/hub_copia.js es la copia exacta del Hub');
  } else { fs.writeFileSync(destino, nuevo); console.log('Escrita voz-chico/hub_copia.js (' + nuevo.length + ' caracteres)'); }
}
module.exports = { armar, LISTA };
