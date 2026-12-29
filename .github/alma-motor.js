/* EL MOTOR PROPIO DE ALMA (Decisión 244 (docs/decisiones/244-motor-propio.md)): corre los archivos de verdad, sin navegador ni red.
   1. La física (js/alma-motor.js): cae, rebota, rueda sin patinar, no atraviesa, descansa; las órdenes; guardar y abrir.
   2. El evento de un choque { quien, con_quien, fuerza, donde }: uno por golpe, con su fuerza y su punto; quieta no avisa.
   3. La escena (js/alma-motor-escena.js): del mismo evento salen la luz y el sonido; nunca parpadea más de 3 veces por segundo;
      en calma nada cae ni se enciende ni suena, y todo queda en su lugar; quieta de día, deja dormir el bucle; va con el ritmo de Alma.
   4. El sonido (js/alma-motor-sonido.js): apagado de fábrica, solo con el audio que presta la puerta única (SANav.sonidoMotor; sus
      reglas las corre .github/sonidos-alma.js) y calla en cuanto ella se cierra. Ningún archivo del motor abre su propio audio.
   5. El dibujante no dibuja ojos ni letras: la cara llega tallada, copiada trazo por trazo de la de siempre (copia, en js/alma-inicio3d.js),
      con los trazos oficiales de ds/tokens/roca.json tal cual.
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
if(!mal)console.log(`✓ Motor propio: ${n} comprobaciones (física, evento, luz, sonido y la cara oficial)`);process.exitCode=mal;
