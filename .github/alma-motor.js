/* EL MOTOR PROPIO DE ALMA (Decisión 244 (docs/decisiones/244-motor-propio.md)): corre los archivos de verdad, sin navegador ni red.
   1. La física (js/alma-motor.js): cae, rebota, rueda sin patinar, no atraviesa, descansa; las órdenes; guardar y abrir.
   2. El evento de un choque { quien, con_quien, fuerza, donde }: uno por golpe, con su fuerza y su punto; quieta no avisa.
   3. La escena (js/alma-motor-escena.js): del mismo evento salen la luz, el sonido y, si se piden, las chispas y el polvo; nunca parpadea más de 3 veces por segundo;
      en calma nada cae ni se enciende ni suena, y todo queda en su lugar; quieta de día, deja dormir el bucle; va con el ritmo de Alma.
   4. El sonido (js/alma-motor-sonido.js): apagado de fábrica, solo con el audio que presta la puerta única (SANav.sonidoMotor; sus
      reglas las corre .github/sonidos-alma.js) y calla en cuanto ella se cierra. Ningún archivo del motor abre su propio audio.
   5. El dibujante no dibuja ojos ni letras: la cara llega tallada, copiada trazo por trazo de la de siempre (copia, en js/alma-inicio3d.js),
      con los trazos oficiales de ds/tokens/roca.json tal cual.
   6. La cadena de imagen (js/alma-motor-cubo.js): sin pedirla, el dibujante hace exactamente los pasos de siempre; la plantilla de luz y las nubes salen de la
      fase de Alma y no de un reloj; el nivel baja solo cuando el cuadro tarda y con ahorro; en bajo no cuesta ni un paso más; en calma no hay
      desenfoque, ni suavizado en el tiempo, ni grano que se mueva, ni hojas que se mezan. Decisión 252 (docs/decisiones/252-imagen-de-cine.md)
   node .github/alma-motor.js */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
const N=require('../js/alma-motor.js'),Escena=require('../js/alma-motor-escena.js'),Sonido=require('../js/alma-motor-sonido.js'),A=require('assert');
let n=0,mal=0;const vale=(c,t)=>{n++;if(!c){console.log('::error::Motor propio: '+t+' Decisión 244.');mal=1}};

// 1 · la física
const corre=(m,s)=>{for(let i=0;i<s*120;i++)N.paso(m)};const ctx=()=>({elegida:null,derecha:[1,0],frente:[0,-1],camara(){},modo(){},nueva(){},deshacer:()=>false});
let m=N.mundo(),p=N.crear(m,'pelota',{p:[0,3,0]});corre(m,10);vale(Math.abs(p.p[1]-.4)<.003&&p.dormida,'cae y se queda en el piso '+p.p[1]);
m=N.mundo();p=N.crear(m,'pelota',{p:[0,2.4,0]});let alto=0,cayo=0;for(let i=0;i<200;i++){N.paso(m);if(p.v[1]>0){cayo=1;alto=Math.max(alto,p.p[1])}}vale(alto-.4>.6&&alto-.4<.9,'rebota a ~0.38 de la altura: '+(alto-.4));
m=N.mundo();p=N.crear(m,'pelota');let c=ctx(),r=N.ordenar(m,'Empuja la pelota a la derecha 3 metros',c);corre(m,12);vale(r.ok&&Math.abs(p.p[0]-3)<.2,'rueda 3 m: '+p.p[0]);
m=N.mundo();p=N.crear(m,'pelota');p.v=[4,0,0];corre(m,1.2);vale(Math.abs(p.v[0]+p.w[2]*.4)<.02,'rueda sin patinar');vale(p.v[0]>0&&p.v[0]<4*5/7+.01,'pierde lo justo al empezar a rodar');
m=N.mundo();const k=N.crear(m,'caja',{t:[.5,.5,.5],p:[2,.5,0]});p=N.crear(m,'pelota');p.v=[5,0,0];let max=0;for(let i=0;i<600;i++){N.paso(m);max=Math.max(max,p.p[0])}vale(max<1.13,'no atraviesa la caja '+max);
p=N.crear(m,'pelota',{t:[.2,.2,.2],p:[2,3,0]});corre(m,8);vale(Math.abs(p.p[1]-1.2)<.01,'descansa sobre la caja '+p.p[1]);N.quitar(m,k);N.despiertaTodo(m);corre(m,6);vale(Math.abs(p.p[1]-.2)<.01,'cae al quitar la caja '+p.p[1]);
m=N.mundo();N.crear(m,'cilindro',{t:[.5,1,.5],p:[0,1,0]});p=N.crear(m,'pelota',{p:[-3,.4,0]});p.v=[6,0,0];max=-9;for(let i=0;i<500;i++){N.paso(m);max=Math.max(max,p.p[0])}vale(max<-.87,'no atraviesa el cilindro '+max);
m=N.mundo();c=ctx();vale(N.ordenar(m,'¡Que lluevan 200 pelotas!',c).ok&&m.piezas.length===200,'200 pelotas: '+m.piezas.length);corre(m,12);vale(m.piezas.every(e=>e.p.every(Number.isFinite)&&e.p[1]>e.t[0]-.03&&Math.abs(e.p[0])<=12),'ninguna se hunde ni se sale');let enc=0;for(const a of m.piezas)for(const b of m.piezas)if(a.id<b.id&&Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1],a.p[2]-b.p[2])<(a.t[0]+b.t[0])*.9)enc++;vale(enc===0,'encimadas: '+enc);
// estirar
m=N.mundo();let b=N.crear(m,'caja'),ini={t:[...b.t],p:[...b.p]};N.estirar(b,ini,[0,1,0],1);vale(b.t[1]===1&&b.p[1]-b.t[1]===0,'arriba crece y la base no se mueve');ini={t:[...b.t],p:[...b.p]};N.estirar(b,ini,[1,0,0],1);vale(b.p[0]-b.t[0]===-.5&&b.p[0]+b.t[0]===1.5,'el lado contrario queda fijo');N.estirar(b,ini,[1,0,0],-99);vale(b.t[0]>0,'nunca queda al revés');
// rayo
m=N.mundo();b=N.crear(m,'caja');r=N.rayo(m,[0,5,0],[0,-1,0]);vale(r.e===b&&r.n[1]===1&&Math.abs(r.p[1]-1)<1e-9,'rayo desde arriba');r=N.rayo(m,[5,.5,0],[-1,0,0]);vale(r&&r.n[0]===1,'rayo de lado');vale(!N.rayo(m,[0,5,0],[0,1,0]),'hacia el cielo no toca');b=N.crear(m,'cilindro',{p:[3,.6,0]});vale(N.rayo(m,[3,5,0],[0,-1,0]).n[1]===1&&Math.abs(N.rayo(m,[3,.6,5],[0,0,-1]).n[2]-1)<1e-9,'cilindro: tapa y lado');
// órdenes
const o=(t,f,pre)=>{const m=N.mundo(),c=ctx();const p=N.crear(m,'pelota');if(pre)pre(m,c);const r=N.ordenar(m,t,c);vale(r.ok&&f(m,c,p),t+' → '+r.dice+' '+JSON.stringify(m.piezas.map(e=>[e.tipo,e.color,e.t])))};
o('Pon una caja azul',(m)=>m.piezas[1].tipo==='caja'&&m.piezas[1].color==='azul');
o('haz un cubo de 2 metros',(m)=>m.piezas[1].t[0]===1);
o('Haz la pelota dorada.',(m,c,p)=>p.color==='dorado'&&m.piezas.length===1);
o('que salte',(m,c,p)=>p.v[1]>4);o('Haz saltar la pelota',(m,c,p)=>p.v[1]>4&&m.piezas.length===1);
o('más grande',(m,c,p)=>p.t[0]>.5&&Math.abs(p.p[1]-p.t[1])<1e-9);o('hazla el doble de grande',(m,c,p)=>p.t[0]===.8);
o('píntala de verde y haz que salte',(m,c,p)=>p.color==='verde'&&p.v[1]>4);
o('pon tres cajas rojas',(m)=>m.piezas.length===4&&m.piezas.slice(1).every(e=>e.color==='rojo'));
o('pon una columna amarilla de tres metros',(m)=>m.piezas[1].tipo==='cilindro'&&m.piezas[1].t[1]===1.5);
o('mueve la caja a la izquierda un metro',(m)=>Math.abs(m.piezas[1].meta[0]+1)<1e-9,m=>N.crear(m,'caja'));
o('haz la caja más alta',(m)=>m.piezas[1].t[1]>.5,m=>N.crear(m,'caja'));
o('caja de 3 metros de alto',(m)=>Math.abs(m.piezas[1].t[1]-1.5)<1e-9,m=>N.crear(m,'caja'));
o('borra la caja',(m)=>m.piezas.length===1,m=>N.crear(m,'caja'));o('borra todo',(m)=>m.piezas.length===0);
o('gravedad de la luna',m=>m.g===1.62);o('ponlo de noche',m=>m.hora==='noche');o('tira 30 pelotas',m=>m.piezas.length===31);
o('Pon una pelota azul, luego empújala a la derecha',(m)=>m.piezas.length===2&&m.piezas[1].v[0]>0);
{const m=N.mundo();vale(!N.ordenar(m,'canta una canción',ctx()).ok&&!m.piezas.length,'lo que no entiende no cambia nada');vale(!N.ordenar(m,'',ctx()).ok,'vacío')}
// guardar y cargar
m=N.mundo();N.crear(m,'caja',{color:'verde'});const g=N.guardar(m),m2=N.mundo();N.cargar(m2,g);vale(N.guardar(m2)===g,'guarda y abre igual');A.throws(()=>N.cargar(N.mundo(),'{"x":1}'));N.cargar(m2,{piezas:[{tipo:'caja',t:[1,NaN,1],p:[0,0,0]},{tipo:'otro'}]});vale(m2.piezas.length===0,'rechaza piezas dañadas');
{const m=N.mundo();m.sala={min:[-1,0,-1],max:[1,2.8,.5]};const g=N.crear(m,'pelota',{t:[.4,.4,.4],p:[0,1,0]});g.flota=[0,1.03,0];for(let i=0;i<20;i++)N.crear(m,'pelota',{t:[.13,.13,.13],p:[(i%5)*.3-.6,1.8+Math.floor(i/5)*.25,-.3]}).v=[3,2,4];corre(m,10);
{const x=N.mundo();x.golpes=[];const p=N.crear(x,'pelota',{p:[0,2,0]});corre(x,.62);vale(x.golpes.length===1&&x.golpes[0].quien===p&&Math.abs(x.golpes[0].fuerza-Math.sqrt(2*9.81*1.6))<.1,'un golpe, con su fuerza: '+x.golpes.length);corre(x,9);const n=x.golpes.length;corre(x,3);vale(x.golpes.length===n,'quieta no suena')}
vale(m.piezas.every(e=>[0,1,2].every(i=>e.p[i]>=m.sala.min[i]+e.t[0]-.02&&e.p[i]<=m.sala.max[i]-e.t[0]+.02)),'nadie se sale del cubo');vale(Math.hypot(g.p[0],g.p[1]-1.03,g.p[2])<.03,'Alma grande vuelve a su lugar '+g.p);
const c=m.piezas[3];c.q=[.7,.1,.7,.1];const l=Math.hypot(...c.q);c.q=c.q.map(x=>x/l);c.v=[0,0,0];c.w=[0,0,0];for(let i=0;i<240;i++)N.mirar(c,[0,1,4],1/60);const[x,y,z,w]=c.q,f=[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)],d=[-c.p[0],1-c.p[1],4-c.p[2]],h=Math.hypot(...d);vale(N.punto(f,d.map(v=>v/h))>.99,'voltea a verte '+f)}

// 2 · el evento
{const m=N.mundo();m.golpes=[];const a=N.crear(m,'pelota',{p:[-1,.4,0],v:[4,0,0]}),b=N.crear(m,'pelota',{p:[0,.4,0]});corre(m,.3);const g=m.golpes.find(x=>x.con_quien);
vale(g&&g.quien!==g.con_quien&&[a,b].includes(g.quien)&&[a,b].includes(g.con_quien)&&g.fuerza>2&&g.fuerza<4,'un choque entre dos dice quién, con quién y qué tan fuerte');
vale(g&&Math.abs(Math.hypot(g.donde[0]-g.quien.p[0],g.donde[1]-g.quien.p[1],g.donde[2]-g.quien.p[2])-.4)<.25&&Math.abs(g.donde[1]-.4)<.02,'y dónde: '+(g&&g.donde));
vale(g&&Object.keys(g).sort().join()==='con_quien,donde,fuerza,quien','el evento lleva solo quien, con_quien, fuerza y donde')}
{const m=N.mundo();m.golpes=[];const k=N.crear(m,'caja',{p:[0,.5,0]}),p=N.crear(m,'pelota',{t:[.2,.2,.2],p:[0,3,0]});corre(m,1);const g=m.golpes[0];vale(g.quien===p&&g.con_quien===k&&Math.abs(g.donde[1]-1)<.01,'contra una pieza fija, con_quien es esa pieza')}
{const m=N.mundo();m.golpes=[];N.crear(m,'pelota',{p:[0,2,0]});corre(m,.7);vale(m.golpes[0].con_quien===null&&Math.abs(m.golpes[0].donde[1])<.01,'contra el piso, con_quien es null y el punto está en el piso')}

// 3 · la escena
const cuarto=(cuantas=8)=>{const m=N.mundo();m.sala={min:[-.8,0,-1.3],max:[.8,2.86,.28]};const g=N.crear(m,'pelota',{t:[.4,.4,.4],p:[0,1.03,0]});g.flota=[0,1.03,0];for(let i=0;i<cuantas;i++){const r=.115+(i%5)*.017;N.crear(m,'pelota',{t:[r,r,r],p:[(i%4)*.38-.57,1.8+(i%3)*.3,-.8+(i%2)*.6],v:[(i%3-1)*2,0,(i%2-.5)*2]})}return m};
const doble=()=>{const s={golpes:[],cuadros:0,golpe:e=>s.golpes.push(e),cuadro:()=>s.cuadros++};return s};
{const m=cuarto(),s=doble(),oidos=[],es=Escena({m,sonido:s,alGolpe:e=>oidos.push(e)});let luz=0;for(let i=0;i<120;i++){es.cuadro(1/60,0);luz=Math.max(luz,...m.piezas.map(e=>e.luz))}
vale(s.golpes.length>5&&oidos.length===s.golpes.length&&oidos.every((e,i)=>e===s.golpes[i]),'el mismo evento llega al sonido y a quien escuche: '+s.golpes.length);vale(luz>.1&&luz<=.42,'un golpe enciende la pieza un momento: '+luz);
let i=0;while(es.cuadro(1/60,0)&&i<60*40)i++;vale(i<60*40,'de día, cuando todo descansa, deja dormir el bucle');vale(m.piezas.every(e=>e.luz<.01),'y las luces ya se apagaron');vale(es.cuadro(1/60,1)===true,'de noche respira: sigue dibujando')}
/* Destellos: subidas de más de 0,04 de luz por pieza en cualquier segundo, con la escena sacudida sin parar y al ritmo más rápido. */
for(const noche of[0,1]){const m=cuarto(16),es=Escena({m,ritmo:()=>1.25}),h=m.piezas.map(()=>({v:0,sube:false,t:[]}));let peor=0,sem=7;const az=()=>(sem=sem*16807%2147483647)/2147483647;
for(let c=0;c<60*20;c++){if(c%20===0)for(const e of m.piezas)if(!e.flota){N.despierta(e);e.v=[(az()*2-1)*6,(az()*2-1)*6,(az()*2-1)*4]}es.cuadro(1/60,noche);
m.piezas.forEach((e,i)=>{const x=h[i],t=c/60;if(x.sube){if(e.luz>x.v)x.v=e.luz;else if(e.luz<x.v-.04){x.sube=false;x.v=e.luz}}else{if(e.luz<x.v)x.v=e.luz;else if(e.luz>x.v+.04){x.sube=true;x.v=e.luz;x.t.push(t);x.t=x.t.filter(y=>t-y<1);peor=Math.max(peor,x.t.length)}}})}
vale(peor>0&&peor<=3,'nunca más de 3 destellos por segundo en una pieza: '+peor)}
{const m=cuarto(),s=doble(),es=Escena({m,sonido:s,calma:()=>true});const cambio=es.cuadro(1/60,1),antes=JSON.stringify(m.piezas.map(e=>e.p));vale(cambio===true,'en calma el primer cuadro acomoda todo');let vivos=0;for(let i=0;i<120;i++)if(es.cuadro(1/60,1))vivos++;
vale(!s.golpes.length&&vivos<=1&&JSON.stringify(m.piezas.map(e=>e.p))===antes,'en calma nada cae a la vista, nada suena y el bucle duerme: '+vivos);vale(m.piezas.every(e=>e.p.every((x,i)=>x>=m.sala.min[i]+e.t[0]-.03&&x<=m.sala.max[i]-e.t[0]+.03)),'en calma todos quedan dentro del cuarto');
vale(m.piezas.every(e=>Math.abs(e.luz-(e.flota?.62:.42))<1e-9),'en calma la luz de noche queda fija');const e=m.piezas[3];e.p=[0,2.4,.1];N.despierta(e);es.cuadro(1/60,1);vale(e.dormida&&e.v.every(x=>x===0)&&e.p[1]<2.3,'en calma, lo que sueltas queda en su lugar de una vez')}
{const cae=k=>{const m=N.mundo(),p=N.crear(m,'pelota',{p:[0,3,0]}),es=Escena({m,ritmo:()=>k});for(let i=0;i<30;i++)es.cuadro(1/60,0);return 3-p.p[1]};const r=cae(.5)/cae(1);vale(r>.2&&r<.3,'va con el ritmo de Alma: a la mitad de velocidad cae un cuarto: '+r)}

{const c=JSON.parse(fs.readFileSync(path.join(R,'ds/tokens/roca.json'),'utf8')).pulso.ciclo_s,mide=o=>{const m=N.mundo();N.crear(m,'pelota');const es=Escena({m,...o});return Array.from({length:300},()=>(es.cuadro(1/60,1),m.piezas[0].luz)).join()};vale(mide({})===mide({ciclo_s:c}),'la respiración de fábrica dura lo del token pulso.ciclo_s de roca.json')}

// las chispas y el polvo: la cuarta reacción del mismo golpe. Decisión 253 (docs/decisiones/253-chispas-y-polvo.md)
{const C=Escena.CHISPAS,una=o=>{const m=N.mundo();m.sala={min:[-2,0,-2],max:[2,3,2]};const p=N.crear(m,'pelota',{t:[.5,.5,.5],p:[0,1.5,0],v:[1.2,0,0]});return{m,p,es:Escena({m,...o})}};
 {const{m,es}=una({chispas:true}),luces=[];let antes=0,rafagas=[],max=0,largas=0,bajo=0,t=0,despierto=0,ultimo=0;const oye=m.golpes;
  for(let i=0;i<600;i++){const g=oye.length,c=es.cuadro(1/60,0);t+=1/60;if(es.chispas.length>antes)rafagas.push(t);antes=es.chispas.length;max=Math.max(max,antes);for(const c of es.chispas){if(c.d>=1)largas++;if(c.p[1]<-1e-9)bajo++}if(c)despierto=i;if(antes)ultimo=i}
  vale(rafagas.length>=1&&rafagas.length<=4&&max>=C.por_golpe[0]+C.polvo&&max<=C.tope,'del golpe saltan chispas y polvo, pocas: '+rafagas.length+' veces, hasta '+max+' a la vez');
  vale(!largas&&!bajo&&es.chispas.length===0&&ultimo<300,'son cortas (menos de un segundo), no atraviesan el piso y se van solas');
  vale(rafagas.every((x,i)=>!i||x-rafagas[i-1]>=.34-1e-9),'nunca saltan dos veces antes de ENTRE_LUCES (menos de 3 destellos por segundo)');
  vale(despierto<599,'sin golpes y sin chispas la escena deja dormir el bucle: no cuestan nada (último cuadro despierto: '+despierto+')')}
 {const{es}=una({});let hubo=0;for(let i=0;i<300;i++){es.cuadro(1/60,0);hubo+=es.chispas.length}vale(hubo===0,'apagadas de fábrica: sin pedirlas no hay chispas')}
 {let quieto=false;const{es}=una({chispas:true,calma:()=>quieto});let antes=0;for(let i=0;i<300&&!es.chispas.length;i++)es.cuadro(1/60,0);antes=es.chispas.length;quieto=true;es.cuadro(1/60,0);const tras=es.chispas.length;let hubo=0;for(let i=0;i<120;i++){es.cuadro(1/60,0);hubo+=es.chispas.length}
  vale(antes>0&&tras===0&&hubo===0,'en calma («reducir movimiento», ahorro o Modo calma) no hay chispas, y las que había se van de una vez')}
 {const m=N.mundo();m.sala={min:[-9,0,-9],max:[9,9,9]};for(let i=0;i<700;i++)N.crear(m,'pelota',{t:[.12,.12,.12],p:[(i%26)*.6-7.5,.5+((i/26)|0)*.3,(i%7)*.5-1.5],v:[(i%3-1)*3,-2,(i%5-2)]});const es=Escena({m,chispas:true});let max=0,golpes=0;const saltos=[];
  for(let i=0;i<180;i++){golpes+=m.golpes.length;es.cuadro(1/60,0);if(es.chispas.some(c=>c.e===0))saltos.push(i/60);max=Math.max(max,es.chispas.length)}
  vale(max>0&&max<=C.tope&&saltos.length>=3&&saltos.every((x,i)=>!i||x-saltos[i-1]>=.34-1e-9),'con 700 piezas chocando a la vez siguen siendo pocas: hasta '+max+' (tope '+C.tope+'), y saltan '+saltos.length+' veces en 3 s, nunca dos antes de ENTRE_LUCES')}
 {const{m,p,es}=una({chispas:true}),guarda=C.por_golpe;C.por_golpe=[40,40];m.golpes.push({quien:p,con_quien:null,fuerza:9,donde:[0,1,0]});es.cuadro(1e-6,0);C.por_golpe=guarda;vale(es.chispas.length===C.tope,'por fuerte que sea el golpe, nunca hay más del tope a la vez: '+es.chispas.length)}
 {const{m,p,es}=una({chispas:true});p.p=[-.5,.03,0];p.dormida=true;m.golpes.push({quien:p,con_quien:null,fuerza:5,donde:[0,.03,0]});let bajo=0,toca=0;for(let i=0;i<40;i++){es.cuadro(1/60,0);for(const c of es.chispas){if(c.p[1]<-1e-9)bajo++;if(c.p[1]===0)toca++}}vale(!bajo&&toca>0,'las chispas que llegan al piso rebotan apenas; ninguna lo atraviesa')}
 {const{m,p,es}=una({chispas:true});p.encendio=0;let hubo=0;const quieta=es.cuadro(0,0);es.m.golpes.push({quien:p,con_quien:null,fuerza:4,donde:[0,0,0]});p.dormida=true;es.cuadro(1e-6,0);hubo=es.chispas.length;vale(hubo===0,'si la luz del golpe se calló (la pieza se encendió hace menos de ENTRE_LUCES), las chispas también: '+hubo)}}
// 4 · el sonido
const audio=()=>{const T={arranca:0,rampas:[],c:null};const par=()=>({value:0,setValueAtTime(){},cancelScheduledValues(){},linearRampToValueAtTime(v,t){this.value=v;T.rampas.push(v)},exponentialRampToValueAtTime(){}});
const nodo=()=>({connect(x){return x},disconnect(){},gain:par(),frequency:par(),threshold:par(),pan:par(),start(){T.arranca++},stop(){}});
T.c={currentTime:1,sampleRate:8000,state:'running',destination:{},createBuffer:(c,l)=>({getChannelData:()=>new Float32Array(l)})};for(const k of['Gain','DynamicsCompressor','Convolver','Oscillator','BufferSource','BiquadFilter','StereoPanner'])T.c['create'+k]=nodo;return T};
{const T=audio();let abierta=true,pedidos=0;const s=Sonido({puerta:()=>{pedidos++;return abierta?T.c:null}}),m=cuarto(1),ev={quien:m.piezas[1],con_quien:null,fuerza:4,donde:[.5,0,0]};
vale(s.prendido===false&&s.golpe(ev,m.sala)===false&&T.arranca===0&&pedidos===0,'apagado de fábrica: no suena ni pide audio');
s.prender(true);vale(s.golpe(ev,m.sala)===true&&T.arranca===4,'prendido y con la puerta abierta, suena');T.c.currentTime+=1;
abierta=false;const antes=T.arranca;s.cuadro();vale(T.rampas[T.rampas.length-1]===0,'si la puerta se cierra, se apaga lo que venía sonando');vale(s.golpe(ev,m.sala)===false&&T.arranca===antes,'con la puerta cerrada no suena');
abierta=true;T.c.currentTime+=1;vale(s.golpe(ev,m.sala)===true,'y vuelve cuando la puerta abre');s.prender(false);vale(s.golpe(ev,m.sala)===false,'apagarlo lo calla');
vale(Sonido().golpe(ev,m.sala)===false&&(()=>{const x=Sonido();x.prender(true);return x.golpe(ev,m.sala)===false})(),'sin la puerta (SANav), calla');
vale(s.tono(.115)>s.tono(.2)&&s.tono(.2)>s.tono(.4),'la piedra chica suena más aguda que la grande')}
const MOTOR=fs.readdirSync(path.join(R,'js')).filter(f=>/^alma-motor.*\.js$/.test(f)),codigo=f=>fs.readFileSync(path.join(R,'js',f),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
for(const f of MOTOR){const s=codigo(f);vale(!/AudioContext|new Audio\b|audioSession/.test(s),`js/${f} abre su propio audio: pídeselo a SANav.sonidoMotor() (js/sa-nav.js), la única puerta (Decisión 158).`);vale(!/\bimport\b|https?:|importScripts|fetch\(/.test(s),`js/${f} trae algo de fuera: el motor propio no lleva librerías.`)}

// 5 · la cara: el dibujante no lleva ninguna; la página copia la oficial sin tocarla
{const L=JSON.parse(fs.readFileSync(path.join(R,'ds/tokens/roca.json'),'utf8')).logo,dibujante=codigo('alma-motor-cubo.js'),pagina=fs.readFileSync(path.join(R,'js/alma-inicio3d.js'),'utf8'),junto=s=>s.replace(/\s+/g,'');
vale(!/vec2\(-?[\d.]+,-?[\d.]+\),vec2\(-?[\d.]+,-?[\d.]+\)\)/.test(dibujante)&&!/\b(ojos|logo|letra)\w*\(/.test(dibujante)&&!/Path2D|getContext\('2d'\)|<svg/.test(dibujante),'el dibujante trae trazos de una cara: la cara llega en un lienzo (cara), copiada de la oficial');
for(const k of['completo','monograma'])vale(!junto(pagina).includes(junto(L[k].d)),`js/alma-inicio3d.js copió el dibujo ${k} de roca.json: se lee de la roca (.san-st-spark), no se escribe otra vez`);
vale(/querySelector\("\.san-st-spark"\)/.test(pagina),'la cara tallada sale de la cara de la roca (.san-st-spark)');
const hechos=[],lienzo=()=>{const p=[],x={lineWidth:0,globalAlpha:1,m:[1,0,0,1,0,0],save(){p.push([x.m,x.globalAlpha,x.lineWidth])},restore(){[x.m,x.globalAlpha,x.lineWidth]=p.pop()},transform(...m){x.m=m},beginPath(){},rect(){},clip(){},setLineDash(){},fill(q){hechos.push(['fill',q.d,x.globalAlpha,x.m])},stroke(q){hechos.push(['stroke',q.d,x.globalAlpha,x.m,x.lineWidth])}};return x};
const nodo=(t,a={},h=[],m)=>({nodeType:1,tagName:t,childNodes:h,style:{getPropertyValue:()=>''},getAttribute:k=>k in a?String(a[k]):null,hasAttribute:k=>k in a,getTotalLength:()=>100,transform:m&&{baseVal:{numberOfItems:1,consolidate:()=>({matrix:{a:m[0],b:m[1],c:m[2],d:m[3],e:m[4],f:m[5]}})}}}),nada=()=>{};
const w={document:{readyState:'loading',addEventListener:nada,getElementById:()=>null,querySelector:()=>null,documentElement:{classList:{contains:()=>false},getAttribute:()=>null}},navigator:{userAgent:''},location:{search:''},localStorage:{getItem:()=>null},addEventListener:nada,matchMedia:()=>({matches:false}),setTimeout:nada,setInterval:nada,Path2D:function(d){this.d=d}};w.window=w;
require('vm').runInNewContext(pagina,w);const copia=w.AlmaInicio3D.copia;
for(const k of['completo','monograma']){hechos.length=0;const bien=copia(lienzo(),nodo('g',{opacity:.5},[nodo('path',{d:L[k].d,fill:'none',stroke:'currentColor','stroke-width':L[k].trazo})],[1,2,3,4,5,6]),1);vale(bien&&JSON.stringify(hechos)===JSON.stringify([['stroke',L[k].d,.5,[1,2,3,4,5,6],L[k].trazo]]),`la copia cambia el dibujo ${k}: ${JSON.stringify(hechos)}`)}
hechos.length=0;vale(copia(lienzo(),nodo('g',{},[nodo('path',{d:'M0 0',fill:'currentColor'}),nodo('path',{d:'M1 1',fill:'currentColor',opacity:0})]),1)&&hechos.length===1&&hechos[0][0]==='fill','los ojos van rellenos y lo apagado no se talla');
vale(copia(lienzo(),nodo('g',{},[nodo('image')]),1)===false,'lo que no se sabe copiar se avisa: la cara de siempre queda a la vista')}

// 6 · la cadena de imagen. El dibujante corre de verdad sobre un lienzo de mentira que anota qué programa dibuja y con qué números.
{const Cubo=require('../js/alma-motor-cubo.js'),FASES=['amanecer','dia','atardecer','anochecer','noche'],P=Cubo.PLANTILLAS,fijo=f=>({fase:f,de:f,a:f,k:0});
vale(Cubo.IMAGEN.hoy===0&&Cubo.IMAGEN.suave>0&&Cubo.IMAGEN.intenso<=1&&Cubo.IMAGEN.suave<Cubo.IMAGEN.intenso,'la imagen de siempre es 0 y las de cine van de 0 a 1');
vale(FASES.every(f=>P[f]&&JSON.stringify(Cubo.plantilla(fijo(f),7,false))===JSON.stringify([...P[f],7])),'cada fase de Alma tiene su plantilla de luz, y sale tal cual de la fase');
vale([0,1,2].every(t=>FASES.some(f=>P[f][0]===t))&&FASES.every(f=>P[f][2]>0&&P[f][2]<=1),'hay ventana de cuadros, persiana y hojas, con una fuerza de 0 a 1');
vale(JSON.stringify(Cubo.plantilla(fijo('dia'),7,false))===JSON.stringify(Cubo.plantilla(fijo('dia'),7,false))&&Cubo.plantilla(fijo('dia'),7,true)[3]===0&&Cubo.plantilla(fijo('dia'),99,true)[3]===0,'la misma fase da siempre la misma plantilla, y quieta no se mece');
{const paso=k=>Cubo.plantilla({fase:'dia',de:'dia',a:'atardecer',k},0,false);vale(paso(0)[0]===P.dia[0]&&paso(1)[0]===P.atardecer[0]&&paso(.5)[2]===0&&paso(.25)[2]<P.dia[2]&&paso(.25)[2]>0,'entre dos fases la plantilla que se va se apaga antes de que entre la otra: sin salto')}
vale(JSON.stringify(Cubo.plantilla(null,0,false))===JSON.stringify([...P.dia,0])&&JSON.stringify(Cubo.plantilla({fase:'otra'},0,false))===JSON.stringify([...P.dia,0]),'sin fase (o con una que no conoce) va la del día');
{const N=Cubo.NUBES,nu=(F,t,q)=>Cubo.nubes(F,t,q);
 vale(FASES.every(f=>N[f]>0&&N[f]<1&&nu(fijo(f),0,false)[0]===N[f])&&N.noche<N.dia&&N.dia<N.atardecer,'cada fase de Alma tiene sus nubes (pocas de noche, más al atardecer), y salen tal cual de la fase');
 const paso=k=>nu({fase:'dia',de:'dia',a:'atardecer',k},0,false)[0];vale(paso(0)===N.dia&&paso(1)===N.atardecer&&paso(.5)>N.dia&&paso(.5)<N.atardecer,'entre dos fases las nubes pasan de una a otra sin salto');
 vale(nu(fijo('dia'),100,false)[1]===100*Cubo.DERIVA&&Cubo.DERIVA<=.1&&nu(fijo('dia'),100,true)[1]===0&&nu(null,0,false)[0]===N.dia,'las nubes pasan despacio con el tiempo de la página, quietas no se mueven, y sin fase van las del día')}
vale(!/Date\.now|new Date|performance\.now|getHours|setInterval|requestAnimationFrame/.test(codigo('alma-motor-cubo.js')),'el dibujante lleva un reloj propio: la hora, la plantilla y el vaivén le llegan de la página (SAVidrio.fase y su tiempo)');
// el nivel
{const T=Cubo.RITMO;let e={},t=0;const va=(ms,seg,ah)=>{let r;for(let i=0;i<seg*4;i++){t+=250;r=Cubo.nivel(e,ms,t,ah)}return r};
vale(Cubo.nivel(e,10,0)==='alto','empieza en alto');vale(va(T.lento+9,.5)==='alto','medio segundo lento todavía no lo baja');vale(va(T.lento+9,T.espera/1000)==='medio'&&va(T.lento+9,T.espera/1000)==='bajo'&&va(99,9)==='bajo','si el cuadro tarda, baja de a un nivel y nunca de bajo');
vale(va(T.sobrado-3,T.calma/1000-1)==='bajo'&&va(T.sobrado-3,2)==='medio','si va sobrado un buen rato, prueba a subir uno');vale(va(T.lento+9,T.espera/1000+.5)==='bajo'&&va(T.sobrado-3,T.calma/250)==='bajo','y si al subir volvió a ir lento, ya no lo intenta');
e={};t=0;vale(Cubo.nivel(e,5,0,true)==='bajo'&&va(5,60,true)==='bajo','con ahorro de batería, siempre bajo');vale(va((T.lento+T.sobrado)/2,120)==='bajo','entre lento y sobrado se queda donde está')}
// los pasos
const fuentes=new Map,hecho=[];let prog=null,marco=null,nid=0,mezcla='';const U=new Map,gl=new Proxy({},{get:(o,k)=>{if(typeof k!=='string')return undefined;if(/^[A-Z][A-Z_0-9]*$/.test(k))return k;return(...a)=>{
 if(k==='createShader'||k==='createProgram'||k==='createTexture'||k==='createFramebuffer')return{id:++nid,sh:[]};if(k==='shaderSource'){a[0].src=a[1];return}if(k==='attachShader'){a[0].sh.push(a[1]);return}
 if(k==='getShaderParameter')return true;if(k==='getProgramParameter'){if(a[1]==='ACTIVE_UNIFORMS'){const fs=a[0].sh[1].src,cine=/#define CINE/.test(fs),src=fs.replace(/#ifdef CINE\n([\s\S]*?)#endif/g,(m,x)=>cine?x.split('#else')[0]:(x.split('#else')[1]||'')),ns=[];src.replace(/uniform \w+ ([^;]+);/g,(m,l)=>l.split(',').forEach(x=>ns.push(x.replace(/\[.*/,''))));a[0].ns=ns;a[0].cine=cine;return ns.length}return true}
 if(k==='getActiveUniform')return{name:a[0].ns[a[1]]};if(k==='getUniformLocation')return{p:a[0],n:a[1]};if(k==='useProgram'){prog=a[0];return}if(k==='blendFunc'||k==='blendFuncSeparate'){mezcla=a.join();return}if(k==='bindFramebuffer'){marco=a[1];return}
 if(/^uniform/.test(k)){if(a[0])U.set(a[0].p.id+'|'+a[0].n,Array.from(a.length>2&&!ArrayBuffer.isView(a[a.length-1])&&!Array.isArray(a[a.length-1])?a.slice(1):[].concat(Array.isArray(a[a.length-1])||ArrayBuffer.isView(a[a.length-1])?Array.from(a[a.length-1]):a[1])));return}
 if(k==='drawArrays'){const q=prog,foto=new Map(U);hecho.push({p:q,pantalla:!marco,mezcla,modo:a[0],cuantos:a[2],u:n=>foto.get(q.id+'|'+n)});return}if(k==='checkFramebufferStatus')return'FRAMEBUFFER_COMPLETE';if(k==='getExtension')return null;return undefined}}});
const cv={getContext:()=>gl,clientWidth:390,clientHeight:844,width:0,height:0},D=Cubo(cv),gel={p:[0,.4,.5],t:[.1,.1,.1],crece:1,ex:.3,ey:0,f:.6,px:20,pex:60,pey:0,tira:[0,0],hoja:{},dedo:[0,0],alcance:.1,hueco:0,goma:[0,0],onda:[0,0],S:[1,1,1],pildora:[0,0,0],incl:[0,0],tono:[1,1,1,0],luz:0};
const escena=x=>({g:0,a:0,L:[-.6,.6,.5],cielo:new Float32Array(15).fill(.6),dia:1,geles:[gel],alma:{x,y:400,D:200,I:[.01,0,0,.01],giro:0,r2:100,p:[0,1,0],r:.4,luz:.2,tinte:[1,1,1],alfa:1}});
const corre=(o,x)=>{hecho.length=0;D.dibuja(escena(x==null?195:x),2,o);return hecho.slice()},cine=h=>h.filter(d=>d.p.cine).length,de=(h,n)=>h.filter(d=>d.p.ns.includes(n));D.cara({});
corre();const hoy=corre();vale(hoy.length===5&&!cine(hoy)&&hoy.filter(d=>d.pantalla).length===3&&D.hechos.nivel==='hoy','sin pedir la cadena, los pasos de siempre (lo que se mueve, lo de atrás del gel, el cuarto, el gel y Alma) y ningún programa de cine: '+hoy.length);
vale(JSON.stringify(corre({imagen:0,nivel:'alto'}).map(d=>d.p.id))===JSON.stringify(hoy.map(d=>d.p.id)),'con imagen 0 dibuja lo mismo que sin pedirla');
const pl=[2,0,.7,5];corre({imagen:1,nivel:'bajo',plantilla:pl});const bajo=corre({imagen:1,nivel:'bajo',plantilla:pl});vale(bajo.length===hoy.length&&cine(bajo)===bajo.length&&D.hechos.nivel==='bajo','en bajo, los mismos pasos que hoy (ni uno más), todos con la curva de cine: '+bajo.length);
corre({imagen:1,nivel:'medio',plantilla:pl});const medio=corre({imagen:1,nivel:'medio',plantilla:pl});vale(medio.length===hoy.length+3&&!de(medio,'h0').length&&de(medio,'Ve').length===1&&medio.filter(d=>d.pantalla).length===1,'en medio, tres pasos más (lo más claro, el resplandor y el final; solo el final con todos los puntos) y nada en el tiempo: '+medio.length);
vale(de(medio,'Ve')[0].u('Ve').every(x=>x===0),'en medio no hay desenfoque por velocidad');
vale(de(medio,'Se').length===1&&de(medio,'Se')[0].mezcla==='ONE,ONE_MINUS_SRC_ALPHA,ZERO,ONE_MINUS_SRC_ALPHA'&&de(medio,'Aq')[0].mezcla==='ONE,ONE_MINUS_SRC_ALPHA'&&de(bajo,'Se')[0].mezcla==='ONE,ONE_MINUS_SRC_ALPHA'&&de(hoy,'Se')[0].mezcla==='ONE,ONE_MINUS_SRC_ALPHA','con resplandor, el gel marca dónde está (ahí el resplandor ni sale ni cae: lo escrito se lee igual) y Alma no; sin resplandor, el gel se mezcla como siempre');
corre({imagen:1,nivel:'alto',plantilla:pl},195);const alto=corre({imagen:1,nivel:'alto',plantilla:pl},215),ve=de(alto,'Ve')[0].u('Ve');vale(alto.length===hoy.length+4&&de(alto,'h0').length===1,'en alto, además, el suavizado en el tiempo: '+alto.length);
vale(ve[0]>0&&ve[1]===0&&Math.hypot(...ve)<=22*2+1e-6,'Alma viajó 20 puntos a la derecha: se desenfoca hacia allá, con tope: '+ve);vale(de(alto,'Ji').some(d=>d.u('Ji').some(x=>x!==0)),'en alto cada cuadro va corrido un poquito');
corre({imagen:1,nivel:'alto',plantilla:pl},195);const lejos=de(corre({imagen:1,nivel:'alto',plantilla:pl},900),'Ve')[0].u('Ve');vale(Math.abs(Math.hypot(...lejos)-22*2)<1e-6,'un salto grande no deja una estela larga: '+lejos);
corre({imagen:1,nivel:'alto',calma:true,plantilla:pl},195);const calma=corre({imagen:1,nivel:'alto',calma:true,plantilla:pl},215);
vale(!de(calma,'h0').length&&de(calma,'Ve')[0].u('Ve').every(x=>x===0)&&de(calma,'Ji').every(d=>d.u('Ji').every(x=>x===0)),'en calma no hay suavizado en el tiempo ni desenfoque, aunque Alma viaje');
vale(de(calma,'Ci').every(d=>d.u('Ci')[2]===0)&&de(calma,'Go').every(d=>d.u('Go')[3]===0)&&de(calma,'Go').some(d=>d.u('Go')[2]>0),'en calma el grano queda quieto y las hojas no se mecen, pero la plantilla sigue');
{const con=de(corre({imagen:1,nivel:'alto',plantilla:pl,nubes:[.4,3]}),'Nu'),quietas=de(corre({imagen:1,nivel:'alto',calma:true,plantilla:pl,nubes:[.4,3]}),'Nu'),sin=de(corre({imagen:1,nivel:'alto',plantilla:pl}),'Nu');
 vale(con.length>0&&con.every(d=>d.u('Nu')[0]===.4&&d.u('Nu')[1]===3)&&quietas.every(d=>d.u('Nu')[0]===.4&&d.u('Nu')[1]===0)&&sin.every(d=>d.u('Nu')[0]===0),'las nubes llegan al dibujante, en calma no se mueven, y sin pedirlas no hay')}
{const ch=[{p:[0,.5,0],e:.1,d:.4,t:0,r:.02},{p:[.2,.3,0],e:.2,d:.8,t:1,r:.08},{p:[0,.5,0],e:.5,d:.4,t:0,r:.02},{p:[0,1,9],e:0,d:.4,t:0,r:.02}],pinta=o=>corre(o).filter(d=>d.modo==='POINTS');
 for(const nv of['bajo','medio','alto']){const todo=corre({imagen:1,nivel:nv,plantilla:pl,chispas:ch}),x=todo.filter(d=>d.modo==='POINTS'),i=todo.indexOf(x[0]);
  vale(x.length===1&&x[0].cuantos===2&&D.hechos.chispas===2&&x[0].mezcla==='ONE,ONE,ZERO,ONE'&&todo.slice(i+1).some(d=>d.p.ns.includes('Se'))&&todo.slice(i+1).some(d=>d.p.ns.includes('Aq'))&&x[0].pantalla===(nv==='bajo'),'en '+nv+', las chispas van en un solo paso de puntos que suma luz, antes del gel y de Alma (nada los tapa); las gastadas y las de atrás del ojo no se dibujan')}
 vale(!pinta({imagen:1,nivel:'alto',plantilla:pl,chispas:[]}).length&&!pinta({imagen:1,nivel:'alto',plantilla:pl}).length&&!pinta({imagen:1,nivel:'alto',calma:true,plantilla:pl,chispas:ch}).length&&D.hechos.chispas===0,'sin chispas no hay paso (no cuesta nada), y en calma tampoco aunque lleguen');
 corre();const sin=corre();vale(sin.length===hoy.length&&!sin.some(d=>d.modo==='POINTS'),'sin la cadena, el dibujante sigue con los pasos de siempre')}
vale(de(corre({imagen:.5,nivel:'alto',plantilla:pl}),'Go').every(d=>Math.abs(d.u('Go')[2]-.35)<1e-6)&&de(corre({imagen:1,nivel:'alto'}),'Go').every(d=>d.u('Go')[2]===0),'la plantilla pesa según cuánto cine, y sin plantilla no hay ninguna')}
if(!mal)console.log(`✓ Motor propio: ${n} comprobaciones (física, evento, luz, sonido, chispas, la cara oficial y la cadena de imagen)`);process.exitCode=mal;
