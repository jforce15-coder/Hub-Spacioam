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
ctx.ssAlma_=()=>({getSheetByName:()=>({getLastRow:()=>2,getLastColumn:()=>99,getRange:()=>({getValues:()=>[fila]})})});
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
// Respaldo con tokens (Juan, 6-dic-2026, A)
R("claudioModoFijar_('hibrido')"); disp=[]; fired=[]; delete mem.CLAUDIO_RUTINA_ESPERA;
fila[0]='pc2000001';
R("paraClaudeDisparar_({id:'pc2000001',llave:'LL'},'sencillo')");
ok(fired.length===1 && JSON.parse(mem.CLAUDIO_RUTINA_ESPERA||'{}').pc2000001, 'respaldo: el pedido que sale a la rutina espera su «empecé»');
ok(R("claudioRutinaEmpece_({id:'pc2000001',llave:'MAL'})").error==='llave', 'respaldo: «empecé» con llave mala se niega');
R("claudioRutinaEmpece_({id:'pc2000001',llave:'LL'})"); ok(!mem.CLAUDIO_RUTINA_ESPERA, 'respaldo: con «empecé» ya no espera');
fila[0]='pc2000002'; R("paraClaudeDisparar_({id:'pc2000002',llave:'LL'},'sencillo')");
const e2=JSON.parse(mem.CLAUDIO_RUTINA_ESPERA); e2.pc2000002.t-=13*60000; mem.CLAUDIO_RUTINA_ESPERA=JSON.stringify(e2); disp=[];
R('claudioRespaldoRevisar_()');
const cp=JSON.parse(cache['claudioApi_pc2000002']);
ok(disp.length===1 && disp[0].client_payload.nivel==='sencillo' && cp.respaldo && !cp.modo, 'respaldo: sin señal en 12 min sale con tokens, completo y con el aviso');
ok(R('claudioPlanLleno_()') && !mem.CLAUDIO_RUTINA_ESPERA, 'respaldo: el plan queda lleno y ya no espera');
disp=[]; fired=[]; const r3=R("paraClaudeDisparar_({id:'pc2000003',llave:'LL'},'complejo')");
ok(disp.length===1 && fired.length===0 && /lleno/.test(r3.nota), 'respaldo: con el plan lleno va directo a tokens y lo dice');
delete mem.CLAUDIO_PLAN_LLENO_HASTA; disp=[]; fired=[];
ctx.uf_=()=>({getResponseCode:()=>429,getContentText:()=>'{"error":{"message":"usage limit reached"}}'});
const r4=R("paraClaudeDisparar_({id:'pc2000004',llave:'LL'},'complejo')");
ok(r4.ok && disp.length===1 && R('claudioPlanLleno_()'), 'respaldo: si la rutina dice 429 sale con tokens en el acto');
delete mem.CLAUDIO_PLAN_LLENO_HASTA; delete mem.CLAUDE_RUTINA_TOKEN; disp=[];
ok(R("paraClaudeDisparar_({id:'pc2000005',llave:'LL'},'complejo')").ok && disp.length===1, 'respaldo: sin llave de la rutina, sale con tokens');
// El plan y el tope llenos a la vez: espera, nunca «fallo» (22-dic-2026)
mem.CLAUDE_RUTINA_TOKEN='t'; delete mem.CLAUDIO_PLAN_LLENO_HASTA; delete mem.CLAUDIO_RUTINA_ESPERA;
ctx.uf_=(u,o)=>({getResponseCode:()=>200,getContentText:()=>'{"claude_code_session_url":"x"}'});
const resp=[],esp=[],avisos=[]; ctx.paraClaudeRespuesta_=b=>{resp.push(b);return{ok:true}}; ctx.paraClaudeAEspera_=i=>{esp.push(...i);return{ok:true,en_espera:i}}; ctx.claudioNivelAvisar_=(p,d)=>avisos.push(d.nivel);
const vence=id=>{const e=JSON.parse(mem.CLAUDIO_RUTINA_ESPERA);e[id].t-=13*60000;mem.CLAUDIO_RUTINA_ESPERA=JSON.stringify(e)};
R("paraClaudeDisparar_({id:'pc2000006',llave:'LL'},'complejo')"); vence('pc2000006');
avisos.length=0; ctx.claudioApiLibre_=()=>false; ctx.claudioApiDisparar_=()=>({ok:false,error:'se llenó el tope'}); R('claudioRespaldoRevisar_()');
ok(esp.join()==='pc2000006' && !resp.length && avisos.join()==='espera','los dos llenos: el pedido vuelve a la espera y avisa, no dice «No se pudo»');
delete mem.CLAUDIO_PLAN_LLENO_HASTA; ctx.claudioApiLibre_=()=>true;
R("paraClaudeDisparar_({id:'pc2000007',llave:'LL'},'complejo')"); vence('pc2000007'); ctx.claudioApiDisparar_=()=>({ok:false,error:'GitHub respondió 500'}); R('claudioRespaldoRevisar_()');
ok(!resp.length && esp.join()==='pc2000006,pc2000007','otro tropiezo al lanzar (GitHub 500): vuelve a la lista y sale solo, sin «No se pudo · dímelo otra vez» (#1968)');
// si ya respondió no se toca ni se dice «fallo»; con el candado ocupado (o sin caché) vuelve a la lista de espera
ctx.claudioApiLibre_=()=>false; ctx.claudioApiDisparar_=()=>({ok:false,error:'se llenó el tope'}); resp.length=0;
delete mem.CLAUDIO_PLAN_LLENO_HASTA; ctx.paraClaudeAEspera_=()=>({ok:true,en_espera:[],dejados:['pc2000008']});
R("paraClaudeDisparar_({id:'pc2000008',llave:'LL'},'complejo')"); vence('pc2000008'); R('claudioRespaldoRevisar_()');
ok(!resp.length && !JSON.parse(mem.CLAUDIO_RUTINA_ESPERA||'{}').pc2000008,'si ya respondió, no se pisa su respuesta');
mem.CLAUDIO_RUTINA_ESPERA=JSON.stringify({pc2000009:{t:Date.now()-13*60000,nivel:'complejo'}}); ctx.paraClaudeAEspera_=()=>({ok:false,en_espera:[]}); R('claudioRespaldoRevisar_()');
ok(!!JSON.parse(mem.CLAUDIO_RUTINA_ESPERA||'{}').pc2000009,'candado ocupado y sin caché: queda anotado para el próximo intento');
// la rutina responde 429 con el tope lleno: es espera, no gasta intentos
delete mem.CLAUDIO_PLAN_LLENO_HASTA; ctx.uf_=()=>({getResponseCode:()=>429,getContentText:()=>'{}'});
const l429=R("paraClaudeDisparar_({id:'pc2000010',llave:'LL'},'complejo')");
ok(!l429.ok && /^en espera:/.test(l429.error),'429 y tope lleno: en espera, sin gastar intentos');
mem.CLAUDIO_PLAN_LLENO_HASTA=String(Date.now()-1000); ok(R('claudioPlanEnDuda_()')===true,'el plan recién lleno queda en duda');
R("claudioRutinaViva_('pc2000009')"); ok(R('claudioPlanEnDuda_()')===false,'con una señal de la rutina, la duda se quita');
// El tope de Juan (22-dic-2026): lo que escribe en Ajustes gana sobre el del mes, y solo él lo cambia
delete mem.CLAUDIO_API_TOPE_JUAN; R("CLAUDIO_API_TOPE_MES_={'2099-01':150}; claudioApiMesHoy_=()=>'2099-01'");
ok(R('claudioApiTope_()')===150,'sin tope de Juan: el del mes');
ctx.paraClaudePrincipalSes_=s=>s&&s.principal; ctx.S1={principal:true}; ctx.S2={};
ok(R("claudioModoApi_(S2,{tope:400})").ok===false && !mem.CLAUDIO_API_TOPE_JUAN,'otra persona no cambia el tope');
const t4=R("claudioModoApi_(S1,{tope:'400'})"); ok(t4.ok && t4.tope===400 && t4.tope_de_juan && R('claudioApiTope_()')===400,'el tope de Juan gana sobre el del mes');
for(const x of ["''","0","-5","'1e9'","99999","12.5","null","[300]"]) ok(R("claudioModoApi_(S1,{tope:"+x+"})").ok===false && R('claudioApiTope_()')===400,'tope '+x+' se niega y queda el anterior');
process.exit(fallo);
