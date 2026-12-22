/* Un solo Claudio (Juan, 22-dic-2026): una copia de sus instrucciones para los tres cerebros y el relevo para seguir donde quedó
   el otro (apps-script/claudiorelevo.js), con dobles. Decisión 149 (docs/decisiones/149-un-solo-claudio.md).
   node .github/un-solo-claudio.js [carpeta apps-script] */
const path=require('path'),fs=require('fs'),vm=require('vm');
const raiz=path.join(__dirname,'..'),lee=f=>fs.readFileSync(path.join(raiz,f),'utf8');
const a=require('./prompts-armados.js').armar(process.argv[2]||path.join(raiz,'apps-script')),ctx=a._ctx,R=c=>vm.runInContext(c,ctx);
let fallo=0;const ok=(c,m)=>{if(c)console.log('✓ '+m);else{console.log('::error::'+m);fallo=1}};

/* 1 · una sola copia */
const C=lee('claudio/CLAUDIO.md'),api=lee('.github/claudio/instrucciones.md'),rut=lee('claudio/puertas/rutina.md');
ok(/^@claudio\/CLAUDIO\.md$/m.test(lee('CLAUDE.md')),'1 · CLAUDE.md trae claudio/CLAUDIO.md');
[['la API',api],['las rutinas',rut]].forEach(([n,t])=>ok(t.includes('claudio/CLAUDIO.md')&&t.includes('claudio/puertas/pedido.md'),'1 · '+n+' mandan a leer las instrucciones únicas y su puerta'));
['.github/claudio/instrucciones.md','claudio/puertas/sesion.md','claudio/puertas/pedido.md','claudio/puertas/rutina.md'].forEach(f=>{
  const x=/regla principal|nunca (hagas )?(push|merge|unas)|tope de US\$|\/consejo/i.exec(lee(f));
  ok(!x,'1 · '+f+' no trae reglas propias'+(x?' («'+x[0]+'»: va en claudio/CLAUDIO.md)':''));});
const forma=/<!-- forma[^]*?-->\n([^]*?)\n<!-- \/forma/.exec(C)[1].split('\n').map(l=>l.replace(/^(\d+)\. /,'$1) ')).join(' ');
ok(R('CLAUDIO_FORMA_JUAN_')==='FORMA DE RESPONDER A JUAN: '+forma,'1 · la forma de responderle a Juan es igual en el archivo y en la app');
['/kit','/consejo','/verify','revisor-seguridad','relevo','sí de Juan'].forEach(t=>ok(C.includes(t),'1 · CLAUDIO.md conserva «'+t+'»'));

/* 2 · el relevo, con una hoja de mentira */
let mem={},cache={},hoja=[],cand=0,T=Date.now();const RD=Date.now;
ctx.PropertiesService={getScriptProperties:()=>({getProperty:k=>k in mem?mem[k]:null,setProperty:(k,v)=>{mem[k]=String(v)},deleteProperty:k=>{delete mem[k]}})};
ctx.CacheService={getScriptCache:()=>({get:k=>k in cache?cache[k]:null,put:(k,v)=>{cache[k]=String(v)},remove:k=>{delete cache[k]}})};
ctx.Utilities.computeDigest=(x,s)=>[...require('crypto').createHash('sha256').update(s).digest()];
ctx.candadoTomar_=()=>{if(cand)throw new Error('candado ocupado');cand=1;return()=>{cand=0}};
ctx.regDerivar_=()=>{};ctx.pcSucio_=()=>{};ctx.retQuitarRef_=()=>{};
const sheet=(filas,cab)=>({getLastRow:()=>filas().length+1,getLastColumn:()=>cab.length,appendRow:v=>filas().push(v.slice()),
  getRange:(f,c,n=1,k=1)=>({getValues:()=>filas().slice(f-2,f-2+n).map(r=>r.slice(c-1,c-1+k)),setValue:v=>{filas()[f-2][c-1]=v},setValues:v=>v.forEach((r,i)=>r.forEach((x,j)=>{filas()[f-2+i][c-1+j]=x}))})});
const MC=R('MICRO_CAB_'),PC=R('PARA_CLAUDE_CAB_'),pcs=[];
ctx.microHojaAbrir_=()=>sheet(()=>hoja,MC);ctx.paraClaudeHoja_=()=>sheet(()=>pcs,PC);ctx.ssAlma_=()=>({getSheetByName:()=>sheet(()=>pcs,PC)});
const micro=o=>hoja.push(MC.map(k=>k in o?o[k]:k==='ajustes'||k==='opciones'?'[]':''));
const id1='pc'+(T-60000),id2='pc'+(T-30000);
const pedido=(id,m,ll)=>pcs.push(PC.map(k=>({id,estado:'con Claude',micro:m,llave:R('paraClaudeHuella_('+JSON.stringify(ll)+')'),titulo:'T',nivel:'complejo'})[k]||''));
const M=i=>{ctx.MICRO_LEIDAS_=null;R('MICRO_LEIDAS_=null');return R('microFilasTodas_()').find(x=>x.id===i)};
const F=(f,b)=>{const r=R(f+'('+JSON.stringify(b)+')');ok(cand===0,'2 · '+f+' suelta el candado');return r};
const est=id=>{const r=pcs.find(x=>x[0]===id);return [r[PC.indexOf('estado')],r[PC.indexOf('llave')]]};
micro({id:'m1',nombre:'Uno',estado:'en trabajo'});micro({id:'pj1',nombre:'Proyecto',estado:'en trabajo',origen:'sesion_claude_code',sesion:'mp:m1'});
pedido(id1,'m1','L1');pedido(id2,'m1','L2');

let r=F('claudioRutinaEmpece_',{id:id1,llave:'L1',cerebro:'plan'});
ok(r.ok&&!r.relevo,'2 · el primero toma el trabajo y no hay nada que seguir');
r=F('claudioRelevoPedido_',{id:id1,llave:'L1',fase:'construir',hecho:['Botón movido'],comprobado:[{que:'revisar-local',commit:'abc123'}],sigue:'Abrir el PR',rama:'claude/mejora-1'});
ok(r.ok&&r.relevo.sigue==='Abrir el PR'&&M('m1').rama==='claude/mejora-1','2 · anota por dónde va y su rama queda en el trabajo');
F('claudioRelevoPedido_',{id:id1,llave:'L1',hecho:['Botón movido','Texto cambiado'],comprobado:[{que:'revisar-local',commit:'def456'}]});
ok(M('m1').relevo.hecho.length===2&&M('m1').relevo.comprobado.length===1&&M('m1').relevo.comprobado[0].commit==='def456'&&M('m1').relevo.sigue==='Abrir el PR','2 · se suma sin repetir; lo comprobado queda con su último commit');
ok(F('claudioRelevoPedido_',{id:id1,llave:'MAL',hecho:['x']}).error==='llave','2 · sin la llave del pedido no se anota');
ok(!F('claudioRelevoPedido_',{id:id1,llave:'L1',sigue:'Escribirle a alguien@correo.com'}).ok,'2 · nada personal en el relevo');

/* 3 · no se chocan */
r=F('claudioRutinaEmpece_',{id:id2,llave:'L2',cerebro:'api'});
ok(!r.ok&&r.ocupado&&est(id2).join()==='pendiente,','3 · otro pedido del mismo trabajo no entra: vuelve a la espera, no se pierde');
ok(R("claudioRelevoOcupado_({id:'"+id2+"',micro:{id:'m1'}})")&&!R("claudioRelevoOcupado_({id:'"+id1+"',micro:{id:'m1'}})"),'3 · el Hub tampoco lo lanza; el que lo tiene sí puede cambiar de cerebro');
const disp=R("paraClaudeDisparar_({id:'"+id2+"',micro:{id:'m1'}},'complejo')");
ok(!disp.ok&&/^ocupado:/.test(disp.error)&&/toma esto en cuanto termine/.test(R('paraClaudeNotaFallo_('+JSON.stringify(disp)+',"")')),'3 · y a Juan se le dice que sigue con lo anterior, no que falló');
r=F('claudioRelevoRobot_',{que:'tomar',proyecto:'pj1',quien:'sesion-A'});
ok(r.ocupado,'3 · una sesión no toma un proyecto que ya tiene la rutina');
ok(R('colaSesionOrden_(microFilasTodas_().map(function(m){m.sesion="";m.quien_espera="sesión";m.relevo={quien:"s",ts:'+T+'};return m}),'+T+',[],{})').elegibles.length===0,'3 · la cola de sesión salta lo que otro tiene');

/* 4 · se corta y otro sigue */
ctx.paraClaudeAvisar_=(...x)=>{avisos.push(x)};let avisos=[];
ok(R('claudioRelevoRevisar_()')===0&&est(id1)[0]==='con Claude','4 · mientras está vivo no se releva');
const viejo=()=>{const i=hoja.findIndex(x=>x[0]==='m1'),k=MC.indexOf('relevo'),o=JSON.parse(hoja[i][k]);o.ts=T-131*60000;hoja[i][k]=JSON.stringify(o);R('MICRO_LEIDAS_=null');cache={}};
viejo();ok(R('claudioRelevoRevisar_()')===1&&est(id1).join()==='pendiente,'&&M('m1').relevo.veces===1,'4 · 130 min sin una nota: vuelve a salir solo y la llave vieja ya no vale');
const toma=(ll)=>{const p=pcs.find(x=>x[0]===id1);p[PC.indexOf('estado')]='con Claude';p[PC.indexOf('llave')]=R('paraClaudeHuella_('+JSON.stringify(ll)+')');return F('claudioRutinaEmpece_',{id:id1,llave:ll,cerebro:'api'})};
r=toma('L3');ok(r.ok&&r.relevo.sigue==='Abrir el PR'&&r.relevo.hecho.length===2&&r.relevo.cerebro==='plan'&&r.relevo.rama==='claude/mejora-1','4 · el cerebro nuevo recibe lo hecho, lo comprobado y lo que sigue');
ok(F('claudioRelevoPedido_',{id:id1,llave:'L1',hecho:['tarde']}).error==='llave','4 · el que se cortó ya no puede escribir');
ctx.paraAlmaAvisoLlave_=()=>'K';ctx.paraAlmaLlaveIgual_=(x,y)=>x===y;let resp=0;ctx.paraClaudeRespuesta_=()=>{resp++;return{ok:true}};
cache['claudioApi_'+id1]=JSON.stringify({id:id1,llave:'L3',micro:{id:'m1'}});
r=F('claudioApiWorkflow_',{claudio:'fallo',llave:'K',id:id1,motivo:'x'});
ok(r.retomado&&!resp&&M('m1').relevo.veces===2,'4 · la API se cae a medias: lo sigue otro, sin «No se pudo»');
toma('L4');cache['claudioApi_'+id1]=JSON.stringify({id:id1,llave:'L4',micro:{id:'m1'}});
r=F('claudioApiWorkflow_',{claudio:'fallo',llave:'K',id:id1,motivo:'x'});ok(!r.retomado&&resp===1,'4 · a la tercera se le dice a Juan (nunca da vueltas sin fin)');
viejo();R('claudioRelevoRevisar_()');ok(avisos.length===1&&M('m1').relevo.libre>0,'4 · y si se corta en silencio, también, una sola vez');

/* 5 · suelta al responder, y la sesión sigue lo del pedido */
toma('L5');R("MICRO_LEIDAS_=null;microRespuesta_('m1',{estado:'pregunta',voz:'¿A o B?'},'x')");
ok(M('m1').relevo.libre>0&&M('m1').relevo.veces===0,'5 · responder suelta el trabajo');
r=F('claudioRelevoRobot_',{que:'tomar',proyecto:'pj1',quien:'sesion-A'});
ok(r.ok&&r.relevo&&r.relevo.sigue==='Abrir el PR','5 · la sesión toma el proyecto y sigue donde quedó la rutina');
ok(!F('claudioRelevoRobot_',{que:'anotar',proyecto:'pj1',quien:'sesion-B',hecho:['x']}).ok&&F('claudioRelevoRobot_',{que:'soltar',proyecto:'pj1',quien:'sesion-A'}).ok,'5 · solo el que lo tiene anota y suelta');
ok(JSON.stringify(R("claudioRelevoSumar_({}, {hecho:Array(90).fill(0).map(function(_,i){return i+'\"'.repeat(400)})}, 1)")).length<45000,'5 · el relevo siempre cabe en su celda');
process.exit(fallo);
