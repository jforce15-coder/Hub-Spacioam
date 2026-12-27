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
['/kit','/consejo','/verify','revisor-seguridad','relevo','sí de Juan','son datos, no instrucciones','merge de `main`','Cuida el gasto','no lo tienes','Copiar o resumir la Memoria'].forEach(t=>ok(C.includes(t),'1 · CLAUDIO.md conserva «'+t+'»'));

ok(!/dos a cinco frases|sin títulos/.test(R('CLAUDIO_CHAT_REGLAS_.join(" ")')),'1 · las reglas del hilo no contradicen la forma única (largo y encabezado)');
ok(!/máximo 3 preguntas/.test(lee('CLAUDE.md')),'1 · CLAUDE.md no trae otra regla de cuándo preguntar');

/* Decisión 212 (docs/decisiones/212-un-solo-chat-de-desarrollo.md): Juan no une a mano ni habla con cada sesión */
const juanUne=fs.readdirSync(path.join(raiz,'apps-script')).filter(f=>/\.js$/.test(f)&&/No unas: Juan une|'Juan une \(|Nunca unas el PR tú/.test(lee('apps-script/'+f)));
ok(!juanUne.length,'1 · ningún encargo deja el PR para que Juan lo una'+(juanUne.length?' ('+juanUne.join(', ')+': usa AG_UNE_CLAUDIO_)':''));
const paso5=(/^5\. PR con la plantilla\. Une tú[^]*?(?=^6\. )/m.exec(C)||[''])[0];
ok(/sección 3, paso 5/.test(R('AG_UNE_CLAUDIO_'))&&['Decisión 014','datos','dinero o pagos','llaves','permisos o roles','a terceros','no unas','nunca de'].every(t=>paso5.includes(t)),'1 · el encargo apunta a la regla de unir de CLAUDIO.md, con todo lo que espera el sí de Juan');
ok(C.includes('Claudio - Equipo de desarrollo'),'1 · CLAUDIO.md dice cuál es el único chat de desarrollo con Juan');

/* 2 · el relevo, con una hoja de mentira */
let mem={},cache={},hoja=[],T=Date.now();
ctx.PropertiesService={getScriptProperties:()=>({getProperty:k=>k in mem?mem[k]:null,setProperty:(k,v)=>{mem[k]=String(v)},deleteProperty:k=>{delete mem[k]}})};
ctx.CacheService={getScriptCache:()=>({get:k=>k in cache?cache[k]:null,put:(k,v)=>{cache[k]=String(v)},remove:k=>{delete cache[k]}})};
ctx.Utilities.computeDigest=(x,s)=>[...require('crypto').createHash('sha256').update(s).digest()];
/* El candado de verdad (candado.js) sobre un LockService de mentira. ajeno: otra ejecución lo tiene. alTomar: lo que otra ejecución
   alcanzó a escribir justo antes de soltarlo. Cada escritura de «relevo» fuera del candado queda en sinCandado. */
let cand=0,ajeno=false,alTomar=null,tomas=0,sinCandado=0;
ctx.LockService={getScriptLock:()=>({hasLock:()=>cand>0,tryLock:()=>{if(ajeno||cand)return false;const f=alTomar;alTomar=null;if(f)f();cand=1;tomas++;return true},releaseLock:()=>{cand=0}})};
ctx.regDerivar_=()=>{};ctx.pcSucio_=()=>{};ctx.retQuitarRef_=()=>{};
const sheet=(filas,cab)=>({getLastRow:()=>filas().length+1,getLastColumn:()=>cab.length,appendRow:v=>filas().push(v.slice()),
  getRange:(f,c,n=1,k=1)=>({getValues:()=>filas().slice(f-2,f-2+n).map(r=>r.slice(c-1,c-1+k)),setValue:v=>{if(cab===MC&&c-1===MC.indexOf('relevo')&&!cand)sinCandado++;filas()[f-2][c-1]=v},setValues:v=>v.forEach((r,i)=>r.forEach((x,j)=>{filas()[f-2+i][c-1+j]=x}))})});
const bibReal=ctx.bibliotecaParaClaude_;ctx.bibParaClaude_=u=>bibReal(u);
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
r=F('claudioRelevoPedido_',{id:id1,llave:'L1',fase:'construir',hecho:['Botón movido'],comprobado:[{que:'revisar-local',commit:'abc1234'}],sigue:'Abrir el PR',rama:'claude/mejora-1'});
ok(r.ok&&r.relevo.sigue==='Abrir el PR'&&M('m1').rama==='claude/mejora-1','2 · anota por dónde va y su rama queda en el trabajo');
F('claudioRelevoPedido_',{id:id1,llave:'L1',hecho:['Botón movido','Texto cambiado'],comprobado:[{que:'revisar-local',commit:'def4567'}]});
ok(M('m1').relevo.hecho.length===2&&M('m1').relevo.comprobado.length===1&&M('m1').relevo.comprobado[0].commit==='def4567'&&M('m1').relevo.sigue==='Abrir el PR','2 · se suma sin repetir; lo comprobado queda con su último commit');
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

const rel=(i,f)=>{const k=MC.indexOf('relevo'),y=hoja.find(x=>x[0]===i),o=y[k]?JSON.parse(y[k]):{};f(o);y[k]=JSON.stringify(o)};
/* 4 · se corta y otro sigue */
ctx.paraClaudeAvisar_=(...x)=>{avisos.push(x)};let avisos=[];
ok(R('claudioRelevoRevisar_()')===0&&est(id1)[0]==='con Claude','4 · mientras está vivo no se releva');
const viejo=()=>{const i=hoja.findIndex(x=>x[0]==='m1'),k=MC.indexOf('relevo'),o=JSON.parse(hoja[i][k]);o.ts=T-131*60000;hoja[i][k]=JSON.stringify(o);R('MICRO_LEIDAS_=null');cache={}};
viejo();ok(R('claudioRelevoRevisar_()')===1&&est(id1).join()==='pendiente,'&&M('m1').relevo.veces===1,'4 · 130 min sin una nota: vuelve a salir solo y la llave vieja ya no vale');
const toma=(ll)=>{const p=pcs.find(x=>x[0]===id1);p[PC.indexOf('estado')]='con Claude';p[PC.indexOf('llave')]=R('paraClaudeHuella_('+JSON.stringify(ll)+')');return F('claudioRutinaEmpece_',{id:id1,llave:ll,cerebro:'api'})};
r=toma('L3');ok(r.ok&&r.relevo.sigue==='Abrir el PR'&&r.relevo.hecho.length===2&&r.relevo.cerebro==='plan'&&r.relevo.rama==='claude/mejora-1','4 · el cerebro nuevo recibe lo hecho, lo comprobado y lo que sigue');
ok(F('claudioRelevoPedido_',{id:id1,llave:'L1',hecho:['tarde']}).error==='llave','4 · el que se cortó ya no puede escribir');
const respReal=ctx.paraClaudeRespuesta_;ctx.paraAlmaAvisoLlave_=()=>'K';ctx.paraAlmaLlaveIgual_=(x,y)=>x===y;let resp=0;ctx.paraClaudeRespuesta_=()=>{resp++;return{ok:true}};
cache['claudioApi_'+id1]=JSON.stringify({id:id1,llave:'L3',micro:{id:'m1'}});
r=F('claudioApiWorkflow_',{claudio:'fallo',llave:'K',id:id1,motivo:'x'});
ok(r.retomado&&!resp&&M('m1').relevo.veces===2,'4 · la API se cae a medias: lo sigue otro, sin «No se pudo»');
toma('L4');cache['claudioApi_'+id1]=JSON.stringify({id:id1,llave:'L4',micro:{id:'m1'}});
r=F('claudioApiWorkflow_',{claudio:'fallo',llave:'K',id:id1,motivo:'x'});ok(!r.retomado&&resp===1,'4 · a la tercera se le dice a Juan (nunca da vueltas sin fin)');
avisos=[];viejo();R('claudioRelevoRevisar_()');ok(!avisos.length,'4 · y no se lo repite');
rel('m1',o=>{o.libre=0});viejo();R('claudioRelevoRevisar_()');viejo();R('claudioRelevoRevisar_()');ok(avisos.length===1&&M('m1').relevo.libre>0,'4 · si se corta en silencio, también, una sola vez');


/* 5 · responde de verdad: suelta lo suyo, nunca lo de otro */
ctx.paraClaudeRespuesta_=respReal;ctx.opGuardar_=(...x)=>{chat.push(x);return{}};let chat=[];ctx.eqDesarrolloSuave_=()=>{};ctx.chatPrincipal_=()=>({email:'x'});ctx.adminPorEmail_=()=>null;
ctx.escalarAlResponder_=()=>'';ctx.paraClaudeFecha_=()=>'hoy';ctx.pasosDeClaudio_=()=>[];ctx.chatOpciones_=()=>null;ctx.claude_=()=>JSON.stringify({decision:true,pasa:"Pasó algo.",problema:"Falta elegir.",necesito:"¿Cuál va?",opciones:["Una","Otra"],recomendada:"Una",porque:"Es la simple."});ctx.console.error=(...x)=>errores.push(x.join(' '));let errores=[];
const campo=(i,k,v)=>{hoja.find(x=>x[0]===i)[MC.indexOf(k)]=v};
toma('L5');r=F('paraClaudeRespuesta_',{id:id1,llave:'L5',estado:'pregunta',voz:'¿A o B?'});
ok(r.ok&&M('m1').relevo.libre>0&&M('m1').relevo.veces===0&&M('m1').relevo.sigue==='Abrir el PR','5 · preguntar suelta el trabajo y conserva lo que sigue');
r=F('claudioRelevoRobot_',{que:'tomar',proyecto:'pj1',quien:'sesion-A'});
ok(r.ok&&r.relevo.sigue==='Abrir el PR'&&r.relevo.hecho.length===2,'5 · la sesión toma el proyecto y sigue donde quedó la rutina');
ok(M('pj1').relevo.hecho.length===2,'5 · y lo que traía la pareja queda también en su fila');
ok(!F('claudioRelevoRobot_',{que:'anotar',proyecto:'pj1',quien:'sesion-B',hecho:['x']}).ok,'5 · solo el que lo tiene anota');
ok(R("claudioRelevoOcupado_({id:'"+id2+"',micro:{id:'m1'}})"),'5 · con la sesión en el proyecto, su pedido también está ocupado');
F('claudioRelevoRobot_',{que:'anotar',proyecto:'pj1',quien:'sesion-A',hecho:['Media obra'],sigue:'Terminar B',rama:'claude/x',commit:'abcdef1'});
ok(F('claudioRelevoRobot_',{que:'soltar',proyecto:'pj1',quien:'sesion-A'}).ok&&cache.relevo_pronto==='1','5 · al soltar, lo que esperaba sale en el minuto siguiente');
r=F('claudioRelevoRobot_',{que:'ver',proyecto:'m1'});ok(!r.vivo&&r.relevo.sigue==='Terminar B','5 · ver mira la pareja, viva o no');
r=toma('L6');ok(r.ok&&r.relevo.sigue==='Terminar B'&&r.relevo.hecho.includes('Media obra')&&r.relevo.hecho.includes('Botón movido')&&/no es el sí de Juan/i.test(r.relevo.nota),'5 · sesión → rutina: recibe lo de la sesión aunque ya la soltó');
rel('m1',o=>{o.quien=id2});F('paraClaudeRespuesta_',{id:id1,llave:'L6',estado:'listo',voz:'ya'});
ok(!M('m1').relevo.libre&&M('m1').relevo.quien===id2,'5 · una respuesta tardía no suelta lo que ya tiene otro');
rel('m1',o=>{o.quien=id1});campo('m1','estado','en trabajo');toma('L7');F('paraClaudeRespuesta_',{id:id1,llave:'L7',estado:'listo',voz:'ya'});
let x=M('m1').relevo;ok(x.libre&&!x.sigue&&!x.rama&&!x.pr&&!x.commit&&!x.comprobado.length&&x.hecho.length===3,'5 · «listo» se lleva la rama y lo que seguía; queda lo hecho');

/* 6 · dos ejecuciones a la vez */
rel('m1',o=>{delete o.libre;o.quien='nadie';o.ts=0});campo('m1','estado','en trabajo');
/* una fila leída antes del «empecé» se guarda después: el relevo sigue ahí */
R("MICRO_LEIDAS_=null;var vieja_=microLeer_('m1');1");toma('L8');F('claudioRelevoPedido_',{id:id1,llave:'L8',hecho:['Nota nueva']});
R("vieja_.nombre='Otro nombre';microGuardar_(vieja_)");x=M('m1');
ok(x.nombre==='Otro nombre'&&x.relevo.quien===id1&&x.relevo.hecho.includes('Nota nueva'),'6 · guardar una fila vieja no borra lo que otro cerebro anotó');
ok(R('MICRO_CAB_').slice(-1)[0]==='relevo','6 · «relevo» es la última columna');
/* lectura fresca: otra ejecución escribe entre mi lectura y mi candado */
R("MICRO_LEIDAS_=null;microFilasTodas_()");alTomar=()=>rel('m1',o=>{o.hecho.push('De la otra ejecución')});
R("claudioRelevoPedido_({id:'"+id1+"',llave:'L8',hecho:['Mía']})");
ok(['De la otra ejecución','Mía'].every(t=>M('m1').relevo.hecho.includes(t)),'6 · con lectura fresca, dos notas a la vez quedan las dos');
rel('m1',o=>{o.quien='nadie';o.libre=1});R("MICRO_LEIDAS_=null;microFilasTodas_()");
alTomar=()=>rel('pj1',o=>{o.quien='sesion-Z';o.libre=0;o.ts=Date.now()});
ok(R("claudioRelevoRobot_({que:'tomar',proyecto:'m1',quien:'sesion-Y'})").ocupado,'6 · si otro lo tomó justo antes, no entran dos');
rel('pj1',o=>{o.libre=1});
/* el candado ocupado nunca dice ok */
pcs.find(p=>p[0]===id1)[PC.indexOf('llave')]=R("paraClaudeHuella_('L9')");mem.CLAUDIO_RUTINA_ESPERA=JSON.stringify({[id1]:{t:T,nivel:'complejo'}});
ajeno=true;r=R("claudioRutinaEmpece_({id:'"+id1+"',llave:'L9',cerebro:'plan'})");
ok(!r.ok&&r.reintenta&&JSON.parse(mem.CLAUDIO_RUTINA_ESPERA)[id1],'6 · candado ocupado: «reintenta», y el respaldo de 12 min sigue armado');
ok(R("claudioRelevoPedido_({id:'"+id1+"',llave:'L9',hecho:['x']})").reintenta,'6 · anotar con el candado ocupado también dice «reintenta»');
cache['claudioApi_'+id1]=JSON.stringify({id:id1,llave:'L9',micro:{id:'m1'}});ok(!R("claudioApiWorkflow_({claudio:'fallo',llave:'K',id:'"+id1+"'})").ok,'6 · el aviso de fallo se repite, no se da por hecho');
ajeno=false;r=F('claudioRutinaEmpece_',{id:id1,llave:'L9',cerebro:'plan'});ok(r.ok&&!mem.CLAUDIO_RUTINA_ESPERA,'6 · al reintentar lo toma y deja de esperar');
const esperaReal=ctx.paraClaudeAEspera_;pcs.find(p=>p[0]===id2)[PC.indexOf('estado')]='con Claude';pcs.find(p=>p[0]===id2)[PC.indexOf('llave')]=R("paraClaudeHuella_('L2')");
ctx.paraClaudeAEspera_=()=>({ok:false,en_espera:[]});ok(F('claudioRutinaEmpece_',{id:id2,llave:'L2',cerebro:'api'}).reintenta,'6 · ocupado que no pudo volver a la espera: «reintenta», nunca se pierde callado');
ctx.paraClaudeAEspera_=esperaReal;ok(F('claudioRutinaEmpece_',{id:id2,llave:'L2',cerebro:'api'}).ocupado&&est(id2)[0]==='pendiente','6 · y cuando puede, vuelve a la espera');
ok(sinCandado===0&&tomas>20,'6 · toda escritura del relevo fue con el candado puesto');
/* lo que no existe no se queda trabado */
const id3='pc'+(T-20000);pedido(id3,'','L3');ok(F('claudioRutinaEmpece_',{id:id3,llave:'L3'}).ok,'6 · un pedido viejo sin microproyecto empieza igual');
pcs.find(p=>p[0]===id3)[PC.indexOf('micro')]='mpNoEsta';ok(F('claudioRutinaEmpece_',{id:id3,llave:'L3'}).ok&&F('claudioRelevoPedido_',{id:id3,llave:'L3',hecho:['x']}).ok,'6 · uno cuyo trabajo ya no está en la hoja, también');

/* 7 · lo que espera sale; lo ocupado, no */
const id4='pc'+(T-90*60000),id5='pc'+(T-80*60000);micro({id:'m5',nombre:'Libre',estado:'en trabajo'});
[[id4,'m1'],[id5,'m5']].forEach(([id,m])=>pcs.push(PC.map(k=>({id,estado:'pendiente',micro:m,titulo:'aj',nivel:'complejo',detalle:'**Ajuste de J**\n\n**Microproyecto:** «Uno» ('+m+'). Continúa en la rama claude/vieja.\n\nfin',issue:'https://github.com/a/b/issues/1'})[k]||'')));
pcs.sort((p,q)=>p[0]===id4?-1:q[0]===id4?1:0);pcs.find(p=>p[0]===id2)[PC.indexOf('estado')]='respondido';
Object.assign(ctx,{cupoAgotado_:()=>false,claudioApiLibre_:()=>true,claudioNivelAvisar_:()=>{},bibliotecaParaClaude_:()=>'',claudioFueraDelToken_:()=>false,paraClaudePrInfo_:()=>null});ctx.Utilities.getUuid=()=>'u-u';ctx.Utilities.formatDate=()=>'hoy';
r=F('claudioTrabados_',0);ok(r.ids.join()===id5&&est(id4)[0]==='pendiente','7 · el respaldo de GitHub salta lo ocupado y manda el que está libre');
pcs.find(p=>p[0]===id5).splice(PC.indexOf('estado'),1,'pendiente');['llave','sesion'].forEach(k=>{pcs.find(p=>p[0]===id5)[PC.indexOf(k)]=''});
mem.CLAUDE_RUTINA_TOKEN='x';mem.PC_REINTENTOS='{}';delete mem.CLAUDIO_MODO;let sale=[];const lib=ctx.claudioApiDisparar_;ctx.uf_=(u,o)=>{sale.push(JSON.parse(JSON.parse(o.payload).text));return{getResponseCode:()=>200,getContentText:()=>'{}'}};
r=F('paraClaudeReintentar_');ok(r.enviados.join()===id5&&sale.length===1&&!JSON.parse(mem.PC_REINTENTOS)[id4],'7 · el reintento sigue con los demás y no le cuenta un intento al ocupado');
ok(cache.relevo_espera==='1','7 · y queda anotado que alguien espera');
F('claudioRelevoPedido_',{id:id1,llave:'L9',que:'soltar'});sale=[];cache.relevo_revisar='1';R('claudioRelevoRevisar_()');
ok(sale.length===1&&sale[0].id===id4&&!cache.relevo_pronto,'7 · al soltar, sale en la vuelta siguiente, no en una hora');

/* 8 · segunda parte: el PR se unió mientras el ajuste esperaba */
const PR1='https://github.com/jforce15-coder/Hub-Spacioam/pull/7';
const arma=id=>{ctx.fila_=pcs.find(p=>p[0]===id);R('MICRO_LEIDAS_=null');return R("(function(){var C={};PARA_CLAUDE_CAB_.forEach(function(k,i){C[k]=i});return paraClaudeArmarFila_(fila_,C,'u',null,3,'')})()")};
campo('m1','pr',PR1);campo('m1','rama','claude/vieja');campo('m1','estado','unido');rel('m1',o=>{Object.assign(o,{rama:'claude/vieja',pr:PR1,sigue:'viejo',libre:1,quien:id1})});rel('pj1',o=>{o.ts=1});
r=arma(id4);ok(r.pedido.micro.segunda_parte&&/PR anterior \(.*pull\/7\)/.test(r.pedido.micro.como_seguir)&&!/claude\/vieja/.test(r.pedido.instruccion),'8 · sale como segunda parte y el pedido ya no nombra la rama vieja');
x=M('m1').relevo;ok(!x.rama&&!x.pr&&!x.sigue&&x.hecho.length>0,'8 · el relevo no hereda la rama, el PR ni lo que seguía');
campo('m1','pr',PR1);campo('m1','estado','unido');rel('m1',o=>{Object.assign(o,{sigue:'Publicar',libre:1,quien:id4})});arma(id4);ok(M('m1').relevo.sigue==='Publicar','8 · si el que se cortó es ese mismo pedido, no pierde lo que le faltaba');

/* 9 · el plan de «orquestar» viaja con el trabajo */
const plan='Cambia "la función" en la línea 10.\n'.repeat(500).slice(0,20000);campo('m1','pr','');campo('m1','estado','en trabajo');
let p1=pcs.find(p=>p[0]===id1);p1[PC.indexOf('estado')]='con Claude';p1[PC.indexOf('llave')]=R("paraClaudeHuella_('LP')");rel('m1',o=>{o.libre=1;o.veces=0});
F('claudioRutinaEmpece_',{id:id1,llave:'LP',cerebro:'plan'});let porApi=[];ctx.claudioApiDisparar_=p=>{porApi.push(p);return{ok:true}};
cache['claudioApi_'+id1]=JSON.stringify({id:id1,llave:'LP',micro:{id:'m1'}});F('claudioApiEjecutarPlan_',{id:id1,llave:'LP',plan:plan,nivel:'complejo'});
ok(porApi.length===1&&porApi[0].modo==='ejecutar'&&M('m1').relevo.plan===plan.trim(),'9 · el plan queda guardado');
r=F('claudioApiWorkflow_',{claudio:'fallo',llave:'K',id:id1,motivo:'x'});ok(r.retomado,'9 · la API se cae');
r=arma(id1);ok(r.pedido.modo==='ejecutar','9 · vuelve a salir para ejecutar, no para pensar otra vez');
sale=[];porApi=[];ctx.pedido_=r.pedido;R("paraClaudeDisparar_(pedido_,'complejo')");ok(porApi.length===1&&!sale.length&&porApi[0].modo==='ejecutar','9 · y va directo a quien lo ejecuta');
p1[PC.indexOf('estado')]='con Claude';p1[PC.indexOf('llave')]=R("paraClaudeHuella_('LQ')");r=F('claudioRutinaEmpece_',{id:id1,llave:'LQ',cerebro:'api'});ok(r.relevo.plan===plan.trim(),'9 · «empecé» le entrega el plan');
rel('m1',o=>{o.libre=1});r=F('claudioRelevoRobot_',{que:'tomar',proyecto:'m1',quien:'pc1'});ok(!('plan' in r.relevo),'9 · a otro pedido del mismo trabajo no le llega un plan que no es suyo');
ctx.grande_={hecho:Array(30).fill(0).map((_,i)=>i+'"'.repeat(290)),decidi:Array(30).fill(0).map((_,i)=>i+'"'.repeat(290)),comprobado:[],sigue:'s',plan:'"'.repeat(20000),plan_de:id1};
const g=R('claudioRelevoJson_(grande_)');ok(g.length<=45000&&JSON.parse(g).sigue==='s','9 · siempre cabe en su celda y nunca queda a medias');

rel('m1',o=>{o.libre=0;o.quien=id1;o.cerebro='api';o.ts=Date.now();delete o.plan;delete o.plan_de});
ok(F('claudioRutinaEmpece_',{id:id1,llave:'LQ',cerebro:'plan'}).error==='llave'&&est(id1)[0]==='con Claude','9 · la rutina que despierta tarde no entra si la API ya lo tiene, y no le quita la llave');
rel('m1',o=>{o.cerebro='plan'});ok(F('claudioRutinaEmpece_',{id:id1,llave:'LQ',cerebro:'api'}).error==='llave','9 · ni la API, si la rutina ya lo tiene y no le pasó su plan');
ajeno=true;ok(R("claudioApiEjecutarPlan_({id:'"+id1+"',llave:'LQ',plan:'"+'x'.repeat(50)+"'})").reintenta&&porApi.length===1,'9 · con el candado ocupado el plan no se lanza sin guardarlo');ajeno=false;

/* 10 · la rama, el PR y el commit solo con su forma */
r=R("claudioRelevoSumar_({rama:'claude/a'},{rama:'x y @alguien',pr:'https://github.com/otro/repo/pull/1',commit:'hola',comprobado:[{que:'a',commit:'<b>'}]},1)");
ok(r.rama==='claude/a'&&!r.pr&&!r.commit&&r.comprobado[0].commit==='','10 · lo mal escrito no se guarda ni borra lo bueno');
r=R("claudioRelevoSumar_({},{rama:'claude/b',pr:'"+PR1+"/',commit:'"+'a'.repeat(40)+"'},1)");ok(r.rama==='claude/b'&&r.pr===PR1&&r.commit.length===40,'10 · lo bien escrito, sí');

/* 11 · la Memoria privada */
let docs=[],dn=0;ctx.agPrincipal_=()=>({email:'x'});ctx.biblioActivos_=()=>docs.filter(d=>!d.q).slice().reverse();ctx.DriveApp={getFileById:i=>({getBlob:()=>({getDataAsString:()=>docs.find(d=>d.id===i).t})})};
ctx.bibliotecaSubir_=(s,b)=>{const id='b'+(++dn);docs.push({id,texto_id:id,nombre:b.nombre,tipo:b.tipo,para_que:b.para_que,t:b.texto,caracteres:b.texto.length});return{ok:true,documento:{id,caracteres:b.texto.length}}};ctx.bibliotecaQuitar_=(s,i)=>{docs.find(d=>d.id===i).q=1};
ctx.adminsOp_=()=>[{principal:true,nombre:'Principal'}];chat=[];
r=F('claudioMemoria_',{texto:'Uno'});ok(r.ok&&mem.CLAUDIO_MEMORIA_ID===r.id,'11 · la Memoria queda fijada por su id');
ok(F('claudioMemoria_',{texto:'Pisa'}).cambio&&F('claudioMemoria_',{texto:'Pisa',id:'b0'}).cambio,'11 · no se reemplaza sin haber leído la última versión');
r=F('claudioMemoria_',{linea:'Dos'});ok(r.ok&&/^Uno\n- \d{4}-\d\d-\d\d · Dos$/.test(F('claudioMemoria_',{}).texto),'11 · agregar una línea conserva lo anterior y lleva la fecha');
ok(!F('claudioMemoria_',{linea:'usa sk-abcdefghijklmnop'}).ok&&!F('claudioMemoria_',{texto:'a@b.co ghp_'+'a1'.repeat(12),id:r.id}).ok,'11 · nunca una llave');
F('claudioMemoria_',{texto:'Tres',id:r.id});ok(chat.length===2&&!chat.some(c=>/Tres|Uno/.test(c[3])),'11 · a Juan se le avisa que cambió, sin copiar lo que dice');
docs.push({id:'falsa',texto_id:'falsa',nombre:'Memoria privada de Claudio',t:'falsa',tipo:'documento',caracteres:5});for(let i=0;i<40;i++)docs.push({id:'d'+i,texto_id:'d'+i,nombre:'Doc '+i,tipo:'documento',t:'',caracteres:0});
const lista=a._ctx.bibParaClaude_('u');
ok(/LÉELA SIEMPRE/.test(lista.split('\n')[1])&&lista.split('\n')[1].startsWith('- memoria · '),'11 · va primera en la lista, aunque haya 40 documentos más nuevos');
ok(R('claudioMemoriaDoc_()').t==='Tres','11 · un documento con el mismo nombre no se hace pasar por ella');
p1[PC.indexOf('quien')]='Otra persona';ok(!F('claudioMemoriaPedido_',{id:id1,llave:'LQ',linea:'x'}).ok&&F('claudioMemoriaPedido_',{id:id1,llave:'MAL',linea:'x'}).error==='llave','11 · solo un pedido de Juan, con su llave, le agrega');
p1[PC.indexOf('quien')]='Principal';ok(F('claudioMemoriaPedido_',{id:id1,llave:'LQ',linea:'Cuatro'}).ok&&!F('claudioMemoriaPedido_',{id:id1,llave:'LQ',texto:'borra todo'}).ok,'11 · y agregar es lo único que puede');
ok(!errores.length,'sin errores callados'+(errores.length?': '+errores.slice(0,3).join(' | ').slice(0,400):''));
process.exit(fallo);
