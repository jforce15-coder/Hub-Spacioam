/* Cadena de respaldo de Claudio (Juan, 18-dic-2026; apps-script/claudiodonde.js), con dobles: una sola función decide el
   nivel (plan · api · github · espera), el tope lleno ya no deja un plan en «No se pudo», las reservas viejas se sueltan,
   el costo que llega tarde reemplaza al estimado, la cola de sesión pregunta a la misma función y el respaldo de GitHub
   existe y solo manda el id. Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md).
   node .github/claudio-respaldo.js [carpeta apps-script] */
const path=require('path'),fs=require('fs'),vm=require('vm');
const {armar}=require('./prompts-armados.js');
const dir=process.argv[2]||path.join(__dirname,'..','apps-script');
const a=armar(dir),ctx=a._ctx,R=c=>vm.runInContext(c,ctx);
let mem={},cache={},disp=[],fired=[],avisos=[];
ctx.PropertiesService={getScriptProperties:()=>({getProperty:k=>k in mem?mem[k]:null,setProperty:(k,v)=>{mem[k]=String(v)},deleteProperty:k=>{delete mem[k]}})};
ctx.CacheService={getScriptCache:()=>({get:k=>k in cache?cache[k]:null,put:(k,v)=>{cache[k]=String(v)},remove:k=>{delete cache[k]}})};
ctx.Utilities.computeDigest=(a,s)=>[...require('crypto').createHash('sha256').update(s).digest()];ctx.Utilities.formatDate=(d,z,f)=>new Date(d).toISOString().slice(0,f.length);ctx.candadoTomar_=()=>()=>{};
ctx.paraAlmaGh_=(m,r,b)=>{disp.push(b);return{code:204}};
ctx.uf_=(u,o)=>{fired.push(JSON.parse(JSON.parse(o.payload).text));return{getResponseCode:()=>200,getContentText:()=>'{"claude_code_session_url":"x"}'}};
ctx.agPrincipal_=()=>({email:'juan@x'});ctx.avisoPoner_=(adm,tipo,d)=>{avisos.push({tipo,d});return ''};
const huella=R("paraClaudeHuella_('LL')");
const fila=Array(19).fill('');fila[0]='pc1234567';fila[12]=huella;
ctx.ssAlma_=()=>({getSheetByName:()=>({getLastRow:()=>2,getRange:()=>({getValues:()=>[fila]})})});
let fallo=0;const ok=(c,m)=>{if(c)console.log('✓ '+m);else{console.log('::error::'+m);fallo=1}};
const D=s=>R('claudioDonde_('+JSON.stringify(s)+')');

/* 1 · la función única */
ok(D({modo:'hibrido',etapa:'pedido',apiLibre:true,rutinaLlave:true}).forma==='orquestar','1 · hibrido con todo libre: la rutina orquesta y la API ejecuta (el camino de siempre)');
let d=D({modo:'hibrido',etapa:'pedido',apiLibre:false,rutinaLlave:true});
ok(d.nivel==='plan'&&d.forma==='completo'&&d.cambio,'1 · tope de la API lleno: la rutina lo hace completo con el plan de Juan');
d=D({modo:'hibrido',etapa:'pedido',apiLibre:true,planLleno:true,rutinaLlave:true});
ok(d.nivel==='api'&&d.cambio,'1 · plan lleno: a la API (Decisión 011)');
d=D({modo:'hibrido',etapa:'pedido',apiLibre:false,planLleno:true,rutinaLlave:true});
ok(d.nivel==='espera'&&/plan/.test(d.por)&&/tope/.test(d.por),'1 · los dos llenos: en espera, y dice por qué');
ok(D({modo:'tokens',etapa:'pedido',apiLibre:false,rutinaLlave:true}).nivel==='plan','1 · tokens con el tope lleno: pasa al plan');
ok(D({modo:'claude_code',etapa:'pedido',apiLibre:false,rutinaLlave:true}).cambio===false,'1 · claude_code: la rutina, sin tocar la API');
ok(D({modo:'hibrido',etapa:'pedido',apiLibre:true,rutinaLlave:true,fueraDelToken:true}).forma==='completo','1 · app fuera del token: completo en la rutina (Decisión 011)');
ok(D({etapa:'ejecutar',apiLibre:false}).nivel==='plan'&&D({etapa:'ejecutar',apiLibre:true}).nivel==='api','1 · el plan armado: la API si hay tope; si no, la misma rutina');
ok(D({etapa:'trabado',apiLibre:true}).nivel==='github'&&D({etapa:'trabado',apiLibre:false}).nivel==='espera','1 · Google sin cupo: GitHub lo lanza (si hay tope); si no, espera');

/* 2 · el pedido con el tope lleno ya no se pierde */
mem.CLAUDE_RUTINA_TOKEN='t';R("claudioModoFijar_('hibrido')");
const mes=R('claudioApiMesHoy_()');
mem.CLAUDIO_API_TOPE_JUAN='150';   // el tope de la prueba es fijo: el de verdad lo cambia Juan en Ajustes
mem.CLAUDIO_API_MES=JSON.stringify({mes,usd:149,corriendo:{}});
let r=R("paraClaudeDisparar_({id:'pc1234567',llave:'LL',instruccion:'x',titulo:'Arreglo'},'complejo')");
ok(r.ok&&fired.length===1&&!fired[0].modo&&fired[0].respaldo&&disp.length===0,'2 · tope lleno: el pedido va completo a la rutina (no «orquestar», nada a la API)');
ok(avisos.some(x=>x.tipo==='claudio_nivel'),'2 · la isla ve el cambio de camino como avance (claudio_nivel)');
claudioApiGuardar();function claudioApiGuardar(){cache['claudioApi_pc1234567']=JSON.stringify({id:'pc1234567',llave:'LL',nivel:'complejo'});}
r=R("claudioApiEjecutarPlan_({id:'pc1234567',llave:'LL',plan:'Paso 1: cambia el botón en alma/inicio.html línea 1577.'})");
ok(!r.ok&&r.ejecutalo_tu&&/Ejecuta tú/.test(r.instruccion)&&disp.length===0,'2 · plan listo con el tope lleno: se le dice a la rutina que lo ejecute ella (antes: «No se pudo»)');
mem.CLAUDIO_PLAN_LLENO_HASTA=String(Date.now()+3600000);fired=[];avisos=[];
r=R("paraClaudeDisparar_({id:'pc1234568',llave:'LL'},'complejo')");
ok(!r.ok&&R('claudioEnEspera_('+JSON.stringify(r.error)+')')&&fired.length===0&&disp.length===0,'2 · plan y tope llenos: en espera, sin lanzar nada');
ok(avisos.some(x=>x.tipo==='claudio_espera'),'2 · y a Juan le llega un aviso que pide algo (claudio_espera)');
delete mem.CLAUDIO_PLAN_LLENO_HASTA;

/* 3 · reservas que ya no corren y costos que llegan tarde */
const viejo='pc'+(Date.now()-50*3600000);
mem.CLAUDIO_API_MES=JSON.stringify({mes,usd:139.8,corriendo:{[viejo]:3,pc9:{usd:3,t:Date.now()-4*3600000},pc8:{usd:3,t:Date.now()-600000}}});
let m=R('claudioApiMes_()');
ok(!m.corriendo[viejo]&&!m.corriendo.pc9&&m.corriendo.pc8&&m.estimados[viejo]===3&&Math.abs(m.usd-145.8)<1e-6,'3 · reservas viejas: se cobran como estimado (lo más que pudo costar) y dejan de correr; la de hace 10 min sigue');
mem.PARA_ALMA_AVISO_KEY='K';ctx.paraAlmaAvisoLlave_=()=>'K';ctx.paraAlmaLlaveIgual_=(x,y)=>x===y;
R("claudioApiMesGuardar_(claudioApiMes_())");
r=R("claudioApiWorkflow_({claudio:'costo',llave:'K',id:'"+viejo+"',usd:0.93})");
m=JSON.parse(mem.CLAUDIO_API_MES);
ok(r.ok&&!m.estimados[viejo]&&Math.abs(m.usd-143.73)<1e-6,'3 · el costo real que llega tarde reemplaza al estimado');
ok(R("claudioApiWorkflow_({claudio:'trabados',llave:'MAL'})").error==='llave incorrecta','3 · trabados: sin la llave compartida se niega');

/* 4 · cola de sesión, reintento y workflow */
const src=f=>fs.readFileSync(path.join(dir,f),'utf8');
ok(/claudioDonde_\(claudioDondeEstado_\('pedido'/.test(src('colasesion.js'))&&!/CLAUDIO_API_RESERVA_ > tope/.test(src('colasesion.js')),'4 · la cola de sesión pregunta a claudioDonde_ (el tope lleno ya no la para si el plan está libre)');
ok(/claudioEnEspera_\(d\.error\)/.test(src('paraclaude.js')),'4 · esperar no gasta intentos del reintento de cada hora');
const otros=fs.readdirSync(dir).filter(f=>f.endsWith('.js')&&f!=='claudiodonde.js').filter(f=>/function claudioDonde_|nivel:\s*'espera'/.test(src(f)));
ok(!otros.length,'4 · nadie más elige el nivel'+(otros.length?': '+otros.join(', '):''));
const wf=fs.readFileSync(path.join(__dirname,'workflows','claudio-respaldo.yml'),'utf8');
ok(/schedule:/.test(wf)&&/'trabados'/.test(wf)&&/gh workflow run claudio\.yml/.test(wf)&&/actions: write/.test(wf),'4 · workflow «Respaldo de Claudio»: pregunta al Hub por los trabados y lanza a Claudio');
ok(!/pedido\b.*print|instruccion/.test(wf),'4 · el workflow solo maneja ids (el repo es público)');
const py=fs.readFileSync(path.join(__dirname,'claudio','claudio.py'),'utf8');
ok(/def hub_seguro/.test(py)&&/hub_seguro\(\{'claudio': 'costo'/.test(py)&&/hub_seguro\(\{'claudio': 'fallo'/.test(py),'4 · el costo y el fallo se reintentan (del 10 al 13-dic se perdieron 5 costos con el candado ocupado)');
/* 5 · el respaldo de GitHub toma una sola vez lo trabado (dobles de la hoja) */
{
  const CAB=R('PARA_CLAUDE_CAB_'),col=k=>CAB.indexOf(k);
  const fil=(id,estado,app)=>{const f=Array(CAB.length).fill('');f[col('id')]=id;f[col('estado')]=estado;f[col('titulo')]='T '+id;f[col('detalle')]='Haz algo';f[col('app')]=app||'Hub';f[col('nivel')]='sencillo';return f;};
  const hace=h=>'pc'+(Date.now()-h*3600000);
  const filas=[fil(hace(2),'con Claude'),fil(hace(3),'pendiente','Mi'),fil(hace(2),'pendiente'),fil(hace(0.2),'pendiente')];
  const sh={getLastRow:()=>filas.length+1,getRange:(r,c,n,k)=>(n&&k)?{getValues:()=>filas.slice(r-2,r-2+n).map(x=>x.slice())}:{setValue:v=>{filas[r-2][c-1]=v}}};
  ctx.paraClaudeHoja_=()=>sh;ctx.cupoAgotado_=()=>false;ctx.bibliotecaParaClaude_=()=>'';ctx.paraClaudeIssue_=()=>'';ctx.microLeer_=()=>null;
  mem.CLAUDIO_API_MES=JSON.stringify({mes,usd:10,corriendo:{}});
  let t=R('claudioTrabados_()');
  ok(t.ok&&t.ids.length===1&&t.ids[0]===filas[2][0]&&filas[2][col('estado')]==='con Claude'&&filas[2][col('llave')],'5 · toma solo el pendiente de más de 1 h de una app que la API puede tocar, y lo marca «con Claude» con su llave');
  ok(filas[1][col('estado')]==='pendiente'&&filas[3][col('estado')]==='pendiente','5 · no toma Mi (fuera del token) ni el de hace 12 min (el reintento de cada hora va primero)');
  ok(cache['claudioApi_'+filas[2][0]]&&JSON.parse(mem.CLAUDIO_API_MES).corriendo[filas[2][0]].usd===3,'5 · deja el pedido listo para «Claudio» y aparta su reserva');
  t=R('claudioTrabados_()');
  ok(t.ids.length===0,'5 · la segunda pregunta no vuelve a tomarlo (nunca dos veces)');
  ctx.cupoAgotado_=()=>true;mem.CLAUDIO_API_MES=JSON.stringify({mes,usd:160,corriendo:{}});
  t=R('claudioTrabados_()');
  ok(t.ids.length===0&&/tope/.test(t.motivo)&&filas[3][col('estado')]==='pendiente','5 · Google sin cupo y el tope lleno: espera, no toma nada');
}
/* 6 · el límite de uso de la cuenta de Claude (22-dic-2026): la API no cuenta como libre mientras dure */
{
  ctx.cupoAgotado_=()=>false;mem.CLAUDIO_API_MES=JSON.stringify({mes,usd:10,corriendo:{}});delete mem.IA_LIMITE;delete mem.CLAUDIO_ESPERA_AVISO;disp=[];
  ok(R('claudioApiLibre_()'),'6 · sin límite, con cupo en el tope: la API está libre');
  const aEspera=ctx.paraClaudeAEspera_,ids=[];ctx.paraClaudeAEspera_=l=>{ids.push(...l);return{ok:true,en_espera:l}};
  const vuelve=new Date(Date.now()+5*864e5).toISOString();cache.claudioApi_pc1234567=JSON.stringify({id:'pc1234567',llave:'LL'});
  let f=R("claudioApiWorkflow_({claudio:'fallo',llave:'K',id:'pc1234567',motivo:'x',limite:'"+vuelve+"'})");
  ok(f.ok&&f.retomado&&ids[0]==='pc1234567'&&!R('claudioApiLibre_()'),'6 · Claudio encontró el límite: el pedido vuelve a la espera y la API deja de estar libre');
  ctx.paraClaudeAEspera_=aEspera;
  let q=D(R("claudioDondeEstado_('pedido',null)"));
  ok(q.nivel==='plan'&&q.forma==='completo'&&/límite de uso/.test(q.por),'6 · con el plan libre, va al plan y dice por qué');
  q=D({modo:'hibrido',etapa:'pedido',apiLibre:false,apiLimite:true,planLleno:true,rutinaLlave:true});
  ok(q.nivel==='espera'&&/límite de uso/.test(q.por)&&!/tope/.test(q.por),'6 · con el plan lleno, espera; no manda a Juan a subir el tope');
  ok(!R("claudioApiDisparar_({id:'pc1234567'},'complejo')").ok&&!disp.length&&R('claudioApiEstado_()').tope_lleno===false,'6 · nada se lanza a la API y el tope no sale como lleno');
  R("claudioApiWorkflow_({claudio:'fallo',llave:'K',id:'pc1234567',motivo:'x',limite:'2199-01-01T00:00:00Z'})");
  ok(JSON.parse(mem.CLAUDIO_LIMITE).vuelve<=Date.now()+40*864e5,'6 · una fecha disparatada del workflow se acota a 40 días');
  R("claudioApiWorkflow_({claudio:'fallo',llave:'K',id:'pc1234567',motivo:'x',limite:'2020-01-01T00:00:00Z'})");
  ok(JSON.parse(mem.CLAUDIO_LIMITE).vuelve===0&&!R('claudioApiLibre_()'),'6 · una fecha pasada cuenta como sin fecha (6 h)');
  R("claudioApiWorkflow_({claudio:'fallo',llave:'K',id:'pc1234567',motivo:'x',limite:'"+vuelve+"'})");
  /* cada llave con su marca, y uno de prueba cada 3 h */
  R('iaLimiteFin_(Date.now())');
  ok(!R('claudioApiLibre_()'),'6 · que el Hub conteste no borra el límite que vio Claudio');
  mem.CLAUDIO_PLAN_LLENO_HASTA=String(Date.now()+36e5);
  ok(!R('claudioApiLibre_()'),'6 · con el plan lleno, recién visto el límite: todavía no toca probar');
  mem.CLAUDIO_LIMITE_PRUEBA=String(Date.now()-3.1*36e5);
  const m1=JSON.parse(mem.CLAUDIO_LIMITE);m1.visto-=4*36e5;mem.CLAUDIO_LIMITE=JSON.stringify(m1);
  ok(R('claudioApiLibre_()')&&R("claudioApiDisparar_({id:'pc1234567'},'complejo')").ok&&!R('claudioApiLibre_()')&&!R("claudioApiDisparar_({id:'pc1234568'},'complejo')").ok&&disp.length===1,'6 · a las 3 h sale UN pedido de prueba y el siguiente espera');
  delete mem.CLAUDIO_PLAN_LLENO_HASTA;mem.CLAUDIO_LIMITE_PRUEBA='0';
  ok(!R('claudioApiLibre_()'),'6 · con el plan libre no hace falta probar');
  R("claudioApiWorkflow_({claudio:'costo',llave:'K',id:'pc1234567',usd:0})");
  ok(!!R('claudioLimite_()'),'6 · una prueba que no gastó nada no borra el límite');
  const m2=JSON.parse(mem.CLAUDIO_API_MES);m2.corriendo.pc1234567={usd:3,t:Date.now()-5*36e5};mem.CLAUDIO_API_MES=JSON.stringify(m2);
  R("claudioApiWorkflow_({claudio:'costo',llave:'K',id:'pc1234567',usd:1})");
  ok(!!R('claudioLimite_()'),'6 · ni un pedido que salió antes de ver el límite');
  m2.corriendo.pc1234567={usd:3,t:Date.now()-36e5};mem.CLAUDIO_API_MES=JSON.stringify(m2);
  R("claudioApiWorkflow_({claudio:'costo',llave:'K',id:'pc1234567',usd:1})");
  mem.IA_LIMITE=JSON.stringify({desde:1,visto:Date.now()-2*36e5,vuelve:Date.now()+864e5});
  ok(!R('claudioLimite_()')&&R('claudioApiLibre_()'),'6 · la prueba salió bien: la API de Claudio volvió, aunque el Hub siga en su límite');
  delete mem.CLAUDIO_LIMITE;ok(!R('claudioApiLibre_()'),'6 · sin noticias de Claudio, el límite del Hub cuenta para él');
  mem.IA_LIMITE=JSON.stringify({desde:1,visto:1,vuelve:Date.now()-1000});
  ok(R('claudioApiLibre_()'),'6 · pasada la fecha, la API vuelve a contar');
  const out=require('child_process').execFileSync('python3',['-I','-c','import importlib.util as u,json,sys;s=u.spec_from_file_location("c",sys.argv[1]);m=u.module_from_spec(s);s.loader.exec_module(m);print(json.dumps([m.limite_de("API Error: 400 You have reached your specified API usage limits. You will regain access on 2027-01-01 at 00:00 UTC."),m.limite_de("You have reached your specified API usage limits."),m.limite_de("Overloaded")]))',path.join(__dirname,'claudio','claudio.py')],{encoding:'utf8',env:Object.assign({},process.env,{PYTHONDONTWRITEBYTECODE:'1'})});
  const L=JSON.parse(out);
  ok(/límite de uso; vuelve sola el 2027-01-01 a las 00:00 UTC/.test(L[0][0])&&L[0][1]==='2027-01-01T00:00:00Z'&&L[1][1]==='sin fecha'&&L[2]===null,'6 · claudio.py dice el límite y cuándo vuelve');
}
process.exit(fallo);
