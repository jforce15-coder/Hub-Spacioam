/* Modos de Claudio (Juan, 6-dic-2026; apps-script/claudioapi.js), con dobles: el de fábrica, hibrido (la rutina solo piensa y
   la API ejecuta el plan con la llave del pedido sin gastarla), tokens, claude_code y la elección en Ajustes.
   node .github/claudio-modos.js [carpeta apps-script] */
const path=require('path'),vm=require('vm');
const {armar}=require('./prompts-armados.js');
const a=armar(process.argv[2]||path.join(__dirname,'..','apps-script')),ctx=a._ctx,R=c=>vm.runInContext(c,ctx);
let mem={},cache={},disp=[],fired=[];
ctx.PropertiesService={getScriptProperties:()=>({getProperty:k=>k in mem?mem[k]:null,setProperty:(k,v)=>{mem[k]=String(v)},deleteProperty:k=>{delete mem[k]}})};
ctx.CacheService={getScriptCache:()=>({get:k=>k in cache?cache[k]:null,put:(k,v)=>{cache[k]=String(v)},remove:k=>{delete cache[k]}})};
ctx.Utilities.computeDigest=(a,s)=>[...require('crypto').createHash('sha256').update(s).digest()];ctx.Utilities.formatDate=(d,z,f)=>new Date(d).toISOString().slice(0,f.length);ctx.candadoTomar_=()=>()=>{};
ctx.paraAlmaGh_=(m,r,b)=>{disp.push(b);return{code:204}};
ctx.uf_=(u,o)=>{fired.push(JSON.parse(JSON.parse(o.payload).text));return{getResponseCode:()=>200,getContentText:()=>'{"claude_code_session_url":"x"}'}};
const huella=R("paraClaudeHuella_('LL')");
const fila=Array(19).fill('');fila[0]='pc1234567';fila[12]=huella;
ctx.ssAlma_=()=>({getSheetByName:()=>({getLastRow:()=>2,getRange:()=>({getValues:()=>[fila]})})});
let fallo=0;const ok=(c,m)=>{if(c)console.log('✓ '+m);else{console.log('::error::'+m);fallo=1}};
const fab=R('claudioModoFabrica_()');ok(['claude_code','hibrido'].includes(fab),'de fábrica: '+fab);
mem.CLAUDE_RUTINA_TOKEN='t';
R("claudioModoFijar_('hibrido')");ok(R('claudioModo_()')==='hibrido','elegido hibrido');
const r1=R("paraClaudeDisparar_({id:'pc1234567',llave:'LL',instruccion:'x'},'complejo')");
ok(r1.ok&&fired[0].modo==='orquestar'&&disp.length===0,'hibrido: la rutina recibe modo orquestar, nada a la API');
ok(!!cache['claudioApi_pc1234567'],'hibrido: pedido guardado');
ok(R("claudioApiEjecutarPlan_({id:'pc1234567',llave:'MAL',plan:'x'.repeat(50)})").error==='llave','ejecutar: llave mala se niega');
const r2=R("claudioApiEjecutarPlan_({id:'pc1234567',llave:'LL',plan:'Paso 1: cambia el botón en alma/inicio.html línea 1577.'})");
ok(r2.ok&&disp.length===1&&disp[0].client_payload.nivel==='sencillo','ejecutar: lanza la API con Sonnet');
ok(JSON.parse(cache['claudioApi_pc1234567']).plan.startsWith('Paso 1')&&fila[12]===huella,'el plan queda en el pedido y la llave no se gasta');
R("claudioModoFijar_('tokens')");disp=[];fired=[];
R("paraClaudeDisparar_({id:'pc1234568',llave:'LL'},'sencillo')");ok(disp.length===1&&fired.length===0,'tokens: todo a la API');
R("claudioModoFijar_('claude_code')");disp=[];fired=[];
R("paraClaudeDisparar_({id:'pc1234569',llave:'LL'},'complejo')");ok(disp.length===0&&fired.length===1&&!fired[0].modo,'claude_code: todo a la rutina');
ok(R("claudioModoFijar_('otro')").ok===false,'modo desconocido se niega');
R("claudioModoFijar_('fabrica')");ok(R('claudioModoElegido_()')==='','fabrica borra la elección');
process.exit(fallo);
