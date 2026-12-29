/* MOTOR PROPIO DE ALMA · el núcleo: el mundo, la física y las órdenes (Juan, 29-dic-2026: «En el área de todo lo que es el app
   de Alma, vamos a usar nuestro motor propio»). Decisión 244 (docs/decisiones/244-motor-propio.md)
   · No dibuja nada y no depende de la página: se prueba solo (.github/alma-motor.js). Unidades: metros y segundos; Y es arriba.
   · Cada choque se anota UNA vez en m.golpes (si la página puso m.golpes = []): { quien, con_quien, fuerza, donde }. quien y
     con_quien son piezas (con_quien es null si chocó contra el cuarto), fuerza va en m/s y donde es el punto del choque. De ese
     único evento salen la luz y el sonido (js/alma-motor-escena.js), a la vez que el rebote.
   · Código propio, sin librerías; nadie trae aquí código de otro motor. */
var AlmaMotor=(()=>{
const PASO=1/120,LIMITE=12,RODAR=.55;
const COLOR={rojo:[.80,.09,.07],azul:[.06,.22,.62],verde:[.07,.40,.20],amarillo:[.95,.63,.05],naranja:[.93,.33,.05],morado:[.33,.13,.52],rosa:[.90,.36,.47],blanco:[.86,.85,.82],negro:[.035,.035,.04],gris:[.38,.38,.38],dorado:[.95,.66,.26],plateado:[.86,.87,.88],cafe:[.30,.15,.07],celeste:[.30,.62,.85]};
const METAL={dorado:.16,plateado:.08};
const suma=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],punto=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const entre=(x,a,b)=>Math.min(b,Math.max(a,x));

function mundo(){return{piezas:[],sig:1,g:9.81,hora:'dia',luz:1}}
/* t = medias medidas. En la pelota las tres son el radio. */
function crear(m,tipo,o={}){
  const t=o.t||(tipo==='pelota'?[.4,.4,.4]:tipo==='caja'?[.5,.5,.5]:[.4,.6,.4]);
  const e={id:m.sig++,tipo,t:[...t],p:o.p?[...o.p]:[0,t[1],0],color:o.color||'rojo',v:o.v?[...o.v]:[0,0,0],w:[0,0,0],q:[0,0,0,1],quieta:0,meta:null};
  m.piezas.push(e);return e}
const quitar=(m,e)=>{m.piezas=m.piezas.filter(x=>x!==e)};

/* Punto de la pieza fija más cercano al centro de la pelota: da la normal y cuánto se metió. */
function choqueFijo(c,r,f){
  const d=[c[0]-f.p[0],c[1]-f.p[1],c[2]-f.p[2]];
  if(f.tipo==='caja'){
    const k=d.map((x,i)=>entre(x,-f.t[i],f.t[i])),s=[d[0]-k[0],d[1]-k[1],d[2]-k[2]],l=Math.hypot(...s);
    if(l>r)return null;
    if(l>1e-7)return{n:s.map(x=>x/l),h:r-l};
    let i=0,mejor=1e9;for(let j=0;j<3;j++){const q=f.t[j]-Math.abs(d[j]);if(q<mejor){mejor=q;i=j}}
    const n=[0,0,0];n[i]=d[i]<0?-1:1;return{n,h:r+mejor}}
  const R=f.t[0],a=Math.hypot(d[0],d[2]),u=a>1e-7?[d[0]/a,d[2]/a]:[1,0],ka=Math.min(a,R),ky=entre(d[1],-f.t[1],f.t[1]),s=[u[0]*(a-ka),d[1]-ky,u[1]*(a-ka)],l=Math.hypot(...s);
  if(l>r)return null;
  if(l>1e-7)return{n:s.map(x=>x/l),h:r-l};
  const lado=R-a,tapa=f.t[1]-Math.abs(d[1]);
  return lado<tapa?{n:[u[0],0,u[1]],h:r+lado}:{n:[0,d[1]<0?-1:1,0],h:r+tapa}}

/* Un toque contra algo fijo: rebota y, por el roce, el deslizar se vuelve rodar (esfera maciza: 2/7). */
/* Cada golpe se anota una vez: de ahí salen el sonido, la luz y lo que haga falta, siempre a la vez que el movimiento.
   f: la pieza fija que tocó, o nada si fue el piso o una pared. */
let golpes=null;
function toca(e,n,h,dt,f=null){
  const r=e.t[0],p=e.p,v=e.v,w=e.w,[a,b,c]=n;p[0]+=a*h;p[1]+=b*h;p[2]+=c*h;
  const vn=v[0]*a+v[1]*b+v[2]*c;if(vn>0)return;if(golpes&&vn<-.45&&golpes.length<24)golpes.push({quien:e,con_quien:f,fuerza:-vn,donde:[p[0]-a*r,p[1]-b*r,p[2]-c*r]});
  const jn=-(1+(vn<-.6?.62:0))*vn;v[0]+=a*jn;v[1]+=b*jn;v[2]+=c*jn;
  const bx=-a*r,by=-b*r,bz=-c*r;let x=v[0]+w[1]*bz-w[2]*by,y=v[1]+w[2]*bx-w[0]*bz,z=v[2]+w[0]*by-w[1]*bx;
  const q=x*a+y*b+z*c;x-=q*a;y-=q*b;z-=q*c;const l=Math.sqrt(x*x+y*y+z*z);
  if(l>1e-6){const k=-Math.min(l*2/7,.7*jn+.02*dt)/l,g=2.5/(r*r);x*=k;y*=k;z*=k;v[0]+=x;v[1]+=y;v[2]+=z;w[0]+=(by*z-bz*y)*g;w[1]+=(bz*x-bx*z)*g;w[2]+=(bx*y-by*x)*g}
  const u=Math.exp(-RODAR*dt),o=(v[0]*a+v[1]*b+v[2]*c)*(1-u);v[0]=v[0]*u+a*o;v[1]=v[1]*u+b*o;v[2]=v[2]*u+c*o;w[0]*=u;w[1]*=u;w[2]*=u}
const PISO=[0,1,0],EJE=[[1,0,0],[0,1,0],[0,0,1],[-1,0,0],[0,-1,0],[0,0,-1]];
/* Casillas para saber qué pelotas están cerca, sin compararlas todas con todas. */
let tabla=new Int32Array(1024),sigue=new Int32Array(512),casX=new Int32Array(512),casY=new Int32Array(512),casZ=new Int32Array(512);
const VEC=[];for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)if(x>0||(x===0&&(y>0||(y===0&&z>0))))VEC.push([x,y,z]);
const llave=(x,y,z,k)=>(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))&k;
function choquePelotas(a,b){
  if(a.dormida&&b.dormida)return;const A=a.p,B=b.p,x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2],ra=a.t[0],rb=b.t[0],s=ra+rb,d2=x*x+y*y+z*z;if(d2>=s*s)return;
  let d=Math.sqrt(d2),i=0,j=1,k=0;if(d>1e-6){i=x/d;j=y/d;k=z/d}else d=0;
  const ma=ra*ra*ra,mb=rb*rb*rb,ka=mb/(ma+mb),kb=1-ka,h=(s-d)*.8,v=a.v,w=b.v;
  A[0]-=i*h*ka;A[1]-=j*h*ka;A[2]-=k*h*ka;B[0]+=i*h*kb;B[1]+=j*h*kb;B[2]+=k*h*kb;
  const vn=(w[0]-v[0])*i+(w[1]-v[1])*j+(w[2]-v[2])*k;
  if(vn<0){if(golpes&&vn<-.35&&golpes.length<24)golpes.push({quien:a,con_quien:b,fuerza:-vn,donde:[A[0]+i*ra,A[1]+j*ra,A[2]+k*ra]});const q=(1+(vn<-.6?.7:0))*vn;v[0]+=i*q*ka;v[1]+=j*q*ka;v[2]+=k*q*ka;w[0]-=i*q*kb;w[1]-=j*q*kb;w[2]-=k*q*kb;if(vn<-.05){a.dormida=b.dormida=false;a.quieta=b.quieta=0}}
  a.toco=b.toco=true}

function paso(m,dt=PASO){
  const bolas=[],fijas=[];golpes=m.golpes||null;
  for(const e of m.piezas){
    if(e.tipo==='pelota'){if(!e.agarrada)bolas.push(e)}else{
      if(e.meta){let falta=0;for(let i=0;i<3;i++){const d=e.meta[i]-e.p[i];e.p[i]+=d*Math.min(1,dt*7);falta+=Math.abs(d)}if(falta<.002){e.p=[...e.meta];e.meta=null}}
      fijas.push(e)}}
  for(const e of bolas){
    if(e.dormida){if(Math.hypot(...e.v)<1e-6&&!fijas.some(f=>f.meta))continue;e.dormida=false;e.quieta=0}
    if(e.flota){const k=1-Math.min(1,3.4*dt);for(let i=0;i<3;i++)e.v[i]=e.v[i]*k+(e.flota[i]-e.p[i])*26*dt}else e.v[1]-=m.g*dt;
    e.p[0]+=e.v[0]*dt;e.p[1]+=e.v[1]*dt;e.p[2]+=e.v[2]*dt;e.toco=false;
    if(m.sala){const r=e.t[0],a=m.sala.min,b=m.sala.max;for(let i=0;i<3;i++){if(e.p[i]<a[i]+r){toca(e,EJE[i],a[i]+r-e.p[i],dt);if(i===1)e.toco=true}else if(e.p[i]>b[i]-r)toca(e,EJE[i+3],e.p[i]-b[i]+r,dt)}}
    else{
    if(e.p[1]<e.t[0]){toca(e,PISO,e.t[0]-e.p[1],dt);e.toco=true}
    for(const i of[0,2])if(Math.abs(e.p[i])>LIMITE-e.t[0]){const n=[0,0,0];n[i]=-Math.sign(e.p[i]);toca(e,n,Math.abs(e.p[i])-LIMITE+e.t[0],dt)}}
    for(const f of fijas){const c=choqueFijo(e.p,e.t[0],f);if(c){toca(e,c.n,c.h,dt,f);if(c.n[1]>.5)e.toco=true}}
  }
  const n=bolas.length;
  if(n>1){
    let R=.1;for(const e of bolas)if(e.t[0]>R)R=e.t[0];const L=1/(R*2.01);
    if(sigue.length<n){const k=n*2;sigue=new Int32Array(k);casX=new Int32Array(k);casY=new Int32Array(k);casZ=new Int32Array(k)}
    let T=1024;while(T<n*2)T*=2;if(tabla.length<T)tabla=new Int32Array(T);const K=tabla.length-1;tabla.fill(-1);
    for(let i=0;i<n;i++){const p=bolas[i].p,k=llave(casX[i]=Math.floor(p[0]*L),casY[i]=Math.floor(p[1]*L),casZ[i]=Math.floor(p[2]*L),K);sigue[i]=tabla[k];tabla[k]=i}
    for(let i=0;i<n;i++){const a=bolas[i],x=casX[i],y=casY[i],z=casZ[i];
      for(let j=sigue[i];j>=0;j=sigue[j])if(casX[j]===x&&casY[j]===y&&casZ[j]===z)choquePelotas(a,bolas[j]);
      for(let q=0;q<13;q++){const v=VEC[q],X=x+v[0],Y=y+v[1],Z=z+v[2];for(let j=tabla[llave(X,Y,Z,K)];j>=0;j=sigue[j])if(casX[j]===X&&casY[j]===Y&&casZ[j]===Z)choquePelotas(a,bolas[j])}}}
  for(const e of bolas){if(e.dormida)continue;
    const s=Math.hypot(...e.v);if(s>30)e.v=e.v.map(x=>x*30/s);
    girar(e,dt);
    if(e.toco&&s<.035&&m.g>0&&!e.flota){e.quieta+=dt;if(e.quieta>.5){e.dormida=true;e.v=[0,0,0];e.w=[0,0,0]}}else e.quieta=0}
}
function girar(e,dt){const q=e.q,x=q[0],y=q[1],z=q[2],w=q[3],a=e.w[0],b=e.w[1],c=e.w[2],h=dt/2,X=x+h*(a*w+b*z-c*y),Y=y+h*(b*w+c*x-a*z),Z=z+h*(c*w+a*y-b*x),W=w-h*(a*x+b*y+c*z),l=1/Math.sqrt(X*X+Y*Y+Z*Z+W*W);q[0]=X*l;q[1]=Y*l;q[2]=Z*l;q[3]=W*l}
/* Cuando va despacio, la pieza se endereza y voltea su frente (+Z) hacia un punto. */
function mirar(e,o,dt,fuerza=1){
  const s=Math.hypot(...e.v)+Math.hypot(...e.w)*e.t[0],k=Math.max(0,1-s/1.1);if(!k)return;
  const x=o[0]-e.p[0],y=o[1]-e.p[1],z=o[2]-e.p[2],g=Math.atan2(x,z)/2,a=-Math.atan2(y,Math.hypot(x,z))*.8/2,sg=Math.sin(g),cg=Math.cos(g),sa=Math.sin(a),ca=Math.cos(a),t=[cg*sa,sg*ca,-sg*sa,cg*ca],q=e.q;
  const d=q[0]*t[0]+q[1]*t[1]+q[2]*t[2]+q[3]*t[3],u=1-Math.exp(-dt*5*k*k*fuerza),h=d<0?-u:u;let l=0;for(let i=0;i<4;i++){q[i]+=t[i]*h-q[i]*u;l+=q[i]*q[i]}l=1/Math.sqrt(l);for(let i=0;i<4;i++)q[i]*=l;for(let i=0;i<3;i++)e.w[i]*=1-u*.7}
const despierta=e=>{e.dormida=false;e.quieta=0};
/* Al mover, estirar o borrar algo fijo, lo que descansaba encima tiene que volver a caer. */
const despiertaTodo=m=>m.piezas.forEach(e=>{if(e.tipo==='pelota')despierta(e),e.v[1]-=1e-4});

/* Rayo desde el dedo: qué pieza toca, dónde y en qué cara. */
function rayo(m,o,d){
  let mejor=null;const pon=(k,e,n)=>{if(k>1e-4&&(!mejor||k<mejor.k))mejor={k,e,n,p:suma(o,d,k)}};
  for(const e of m.piezas){const q=[o[0]-e.p[0],o[1]-e.p[1],o[2]-e.p[2]];
    if(e.tipo==='pelota'){const b=punto(q,d),c=punto(q,q)-e.t[0]**2,D=b*b-c;if(D>0){const k=-b-Math.sqrt(D);pon(k,e,suma(q,d,k).map(x=>x/e.t[0]))}}
    else if(e.tipo==='caja'){let a=-1e9,z=1e9,n=null;for(let i=0;i<3;i++){const inv=1/(d[i]||1e-12);let u=(-e.t[i]-q[i])*inv,v=(e.t[i]-q[i])*inv,s=-1;if(u>v){[u,v]=[v,u];s=1}if(u>a){a=u;n=[0,0,0];n[i]=s}z=Math.min(z,v)}if(a<z)pon(a,e,n)}
    else{const A=d[0]**2+d[2]**2,B=q[0]*d[0]+q[2]*d[2],C=q[0]**2+q[2]**2-e.t[0]**2,D=B*B-A*C;
      if(A>1e-9&&D>0){const k=(-B-Math.sqrt(D))/A,y=q[1]+d[1]*k;if(Math.abs(y)<=e.t[1])pon(k,e,[(q[0]+d[0]*k)/e.t[0],0,(q[2]+d[2]*k)/e.t[0]])}
      if(Math.abs(d[1])>1e-9){const s=d[1]<0?1:-1,k=(s*e.t[1]-q[1])/d[1];if((q[0]+d[0]*k)**2+(q[2]+d[2]*k)**2<=e.t[0]**2)pon(k,e,[0,s,0])}}}
  return mejor}

/* Estirar una cara: la contraria se queda donde estaba, como en SketchUp. d = metros que se jaló hacia afuera. */
function estirar(e,ini,n,d){
  if(e.tipo==='pelota'){const r=entre(ini.t[0]+d,.08,3);e.t=[r,r,r];e.p[1]=Math.max(e.p[1],r);return}
  if(e.tipo==='cilindro'&&Math.abs(n[1])<.5){const r=entre(ini.t[0]+d,.05,5);e.t[0]=e.t[2]=r;return}
  const i=n.findIndex(x=>Math.abs(x)>.5),s=Math.sign(n[i]);let mitad=entre(ini.t[i]+d/2,.025,6);
  if(i===1&&s<0)mitad=Math.min(mitad,(ini.p[1]+ini.t[1])/2);
  e.t[i]=mitad;e.p[i]=ini.p[i]+s*(mitad-ini.t[i])}

const guardar=m=>JSON.stringify({sig:m.sig,g:m.g,hora:m.hora,luz:m.luz,piezas:m.piezas.map(e=>({id:e.id,tipo:e.tipo,t:e.t,p:e.meta||e.p,color:e.color,q:e.q}))});
function cargar(m,s){const d=typeof s==='string'?JSON.parse(s):s;if(!d||!Array.isArray(d.piezas))throw Error('escena dañada');
  const num=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
  const p=d.piezas.filter(e=>['pelota','caja','cilindro'].includes(e.tipo)&&num(e.t,3)&&num(e.p,3)&&e.t.every(x=>x>0));
  m.piezas=p.map((e,i)=>({id:Number.isInteger(e.id)?e.id:1e6+i,tipo:e.tipo,t:[...e.t],p:[...e.p],color:COLOR[e.color]?e.color:'rojo',q:num(e.q,4)?[...e.q]:[0,0,0,1],v:[0,0,0],w:[0,0,0],quieta:0,meta:null}));
  m.sig=Math.max(0,...m.piezas.map(e=>e.id))+1;m.g=Number.isFinite(d.g)?d.g:9.81;m.hora=['dia','tarde','noche'].includes(d.hora)?d.hora:'dia';m.luz=entre(+d.luz||1,.3,2.5)}

/* ---------- Órdenes habladas o escritas ---------- */
const NUM={un:1,una:1,uno:1,otro:1,otra:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,quince:15,veinte:20,treinta:30,cincuenta:50,cien:100};
const llano=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[«»"¿?¡!.;:]+(?=\s|$)|[«»"¿¡]/g,' ').replace(/\s+/g,' ').trim();
const NOMBRE=[['pelota',/\b(pelotas?|bolas?|balon(es)?|esferas?)\b/],['caja',/\b(cajas?|cubos?|bloques?|pared(es)?|mesas?)\b/],['cilindro',/\b(cilindros?|columnas?|tubos?|postes?)\b/]];
const TONO=Object.keys(COLOR).map(c=>[c,new RegExp('\\b'+({rojo:'roj[oa]s?',negro:'negr[oa]s?',blanco:'blanc[oa]s?',amarillo:'amarill[oa]s?',morado:'morad[oa]s?|violetas?',dorado:'dorad[oa]s?|(de )?oro',plateado:'platead[oa]s?|(de )?plata|cromo|cromad[oa]s?',azul:'azul(es)?',verde:'verdes?',rosa:'rosad[oa]s?|rosas?',gris:'gris(es)?',cafe:'cafes?|marron(es)?',naranja:'naranjas?|anaranjad[oa]s?',celeste:'celestes?'}[c])+'\\b')]);
const ES={pelota:'la pelota',caja:'la caja',cilindro:'el cilindro'};
function cuanto(s,defecto){const m=s.match(/(\d+(?:[.,]\d+)?|\b(?:medio|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\b)\s*(metros?|mts?|m|centimetros?|cms?)\b(\s+y medio)?/);if(!m)return defecto;let n=m[1]==='medio'?.5:NUM[m[1]]??parseFloat(m[1].replace(',','.'));if(m[3])n+=.5;return/^c/.test(m[2])?n/100:n}
function cantidad(s){const m=s.match(/\b(\d+)\b(?!\s*(?:m|mts?|metros?|cms?|centimetros?)\b)(?![.,]\d)/);if(m)return+m[1];for(const w of s.split(' '))if(NUM[w]>1&&!new RegExp('\\b'+w+' (metros?|centimetros?)').test(s))return NUM[w];return 1}

/* ctx: {elegida, derecha:[x,z], frente:[x,z], camara(accion), modo(m), deshacer()}. Devuelve {ok, dice}. */
function ordenar(m,texto,ctx){
  const partes=llano(texto).split(/\s*(?:,| y luego | luego | despues | y despues | y (?=(?:pon|haz|mueve|muev|empuj|borr|quit|pint|que |sub|baj|salt|tir|lanz|agreg|crea|dibuj|cambi|estir|acerc|alej)))\s*/).filter(Boolean),r=[];let ok=true;
  if(!partes.length)return{ok:false,dice:'Dime qué hago.'};
  for(const s of partes){const x=una(m,s,ctx);r.push(x.dice);if(!x.ok){ok=false;break}}
  return{ok,dice:r.join(' ')}}
function una(m,s,ctx){
  const si=dice=>({ok:true,dice}),no=dice=>({ok:false,dice}),nom=NOMBRE.find(([,r])=>r.test(s))?.[0],col=TONO.find(([,r])=>r.test(s))?.[0];
  if(/\b(deshaz|deshacer|regresa eso|quita eso ultimo)\b/.test(s))return ctx.deshacer()?si('Deshecho.'):no('No hay nada que deshacer.');
  if(/\b(empieza de nuevo|empezar de nuevo|reinicia|escena nueva)\b/.test(s)){ctx.nueva();return si('Escena nueva.')}
  if(/\b(foto|realista)\b/.test(s)){ctx.modo('foto');return si('Haciendo la foto. Se va limpiando sola.')}
  if(/\bnoche\b/.test(s)){m.hora='noche';return si('De noche.')}
  if(/\b(atardecer|tarde)\b/.test(s)){m.hora='tarde';return si('Atardecer.')}
  if(/\bde dia\b|\bmediodia\b/.test(s)){m.hora='dia';return si('De día.')}
  if(/\bluz\b/.test(s)){const k=/\bmenos\b|\bbaja/.test(s)?.75:1.33;m.luz=entre(m.luz*k,.3,2.5);return si(k<1?'Menos luz.':'Más luz.')}
  if(/\bgravedad\b|\bluna\b/.test(s)){m.g=/\bsin\b/.test(s)?0:/\bluna\b/.test(s)?1.62:/\bmarte\b/.test(s)?3.71:9.81;despiertaTodo(m);return si(m.g===0?'Sin gravedad.':m.g===1.62?'Gravedad de la Luna.':m.g===3.71?'Gravedad de Marte.':'Gravedad normal.')}
  if(/\b(acercate|acerca|mas cerca)\b/.test(s)){ctx.camara('cerca');return si('Más cerca.')}
  if(/\b(alejate|aleja|mas lejos)\b/.test(s)){ctx.camara('lejos');return si('Más lejos.')}
  if(/\b(desde arriba|vista de arriba)\b/.test(s)){ctx.camara('arriba');return si('Vista desde arriba.')}
  if(/\bde frente\b/.test(s)){ctx.camara('frente');return si('De frente.')}
  if(/\b(gira|rodea|da la vuelta|dale la vuelta)\b/.test(s)&&!nom){ctx.camara('gira');return si('Girando alrededor.')}
  if(/\b(borra|borrar|quita|elimina|limpia)\b.*\b(todo|todas|todos)\b/.test(s)){m.piezas=[];return si('Todo borrado. Puedes decir «deshaz».')}

  if(/\b(lluev|lluvia)/.test(s)||(/\b(tira|lanza|suelta|avienta)\b/.test(s)&&cantidad(s)>1)){
    const n=Math.min(200,cantidad(s)>1?cantidad(s):20),cs=['rojo','azul','amarillo','blanco','verde','naranja'];
    for(let i=0;i<n;i++){const a=i*2.4,r=.35*Math.sqrt(i),t=.16+.12*((i*37%10)/10);crear(m,'pelota',{t:[t,t,t],p:[Math.cos(a)*r,3+i*.12,Math.sin(a)*r],color:col||cs[i%cs.length]})}
    return si(n+' pelotas cayendo.')}

  const nueva=/\b(un|una|unos|unas|otro|otra|otros|otras)\b/.test(s)||(cantidad(s)>1&&nom);
  if(nom&&nueva&&!/\b(salt|rebot|muev|empuj|borr|quit|pint)/.test(s)){
    const n=Math.min(50,cantidad(s)),med=cuanto(s,null),alto=/\bde alt[oa]\b|\baltura\b/.test(s),chico=/\b(chic[oa]s?|pequen[oa]s?|chiquit[oa]s?)\b/.test(s),gran=/\b(grandes?|gigantes?|enormes?)\b/.test(s);let e;
    for(let i=0;i<n;i++){let t;const k=chico?.5:gran?2:1;
      if(nom==='pelota'){const r=entre(med?med/2:.4*k,.05,3);t=[r,r,r]}
      else if(/\bpared/.test(s))t=[1.5*k,med?med/2:1*k,.08];
      else if(nom==='caja'){const h=entre(med?med/2:.5*k,.03,6);t=alto?[.5,h,.5]:[h,h,h]}
      else{const h=entre(med?med/2:.6*k,.03,6);t=[.35*k,h,.35*k]}
      const p=libre(m,t,ctx);if(nom==='pelota')p[1]=t[1]+1.2;e=crear(m,nom,{t,p,color:col||(nom==='pelota'?'rojo':nom==='caja'?'azul':'amarillo')})}
    ctx.elegida=e;return si(n>1?`Puse ${n}.`:`Puse ${nom==='pelota'?'una pelota':nom==='caja'?'una caja':'un cilindro'}.`)}

  let e=null;
  if(nom){const l=m.piezas.filter(x=>x.tipo===nom);e=(col&&l.filter(x=>x.color===col).pop())||(l.includes(ctx.elegida)?ctx.elegida:l[l.length-1]);if(!e)return no(`No veo ${ES[nom]}. Di «pon ${nom==='cilindro'?'un cilindro':'una '+nom}».`)}
  else e=m.piezas.includes(ctx.elegida)?ctx.elegida:m.piezas[m.piezas.length-1];
  if(!e)return no('No hay piezas todavía. Di «pon una pelota».');
  ctx.elegida=e;const Q=ES[e.tipo];
  if(/\b(borra|borrala|borralo|quita|quitala|quitalo|elimina|eliminala|eliminalo)\b/.test(s)){quitar(m,e);ctx.elegida=null;despiertaTodo(m);return si(`Quité ${Q}.`)}
  if(/\b(para|parala|deten|detenla|frena|quiet[oa])\b/.test(s)){e.v=[0,0,0];e.w=[0,0,0];e.meta=null;return si('Quieta.')}
  if(/\b(salt|rebot|brinc)/.test(s)){if(e.tipo!=='pelota')return no('Solo salta la pelota.');const h=cuanto(s,/\b(alto|mucho|fuerte)\b/.test(s)?3:1.4);despierta(e);e.v[1]=Math.sqrt(2*Math.max(m.g,.5)*entre(h,.1,8));return si('¡Arriba!')}
  if(/\b(el doble)\b/.test(s)||/\bmas (grande|gord[oa]|ampli[oa])\b|\bagranda|\bcrec/.test(s)){escala(e,/doble/.test(s)?2:1.35);despiertaTodo(m);return si('Más grande.')}
  if(/\bla mitad\b/.test(s)||/\bmas (chic[oa]|pequen[oa])\b|\bachic|\bencog/.test(s)){escala(e,/mitad/.test(s)?.5:.74);despiertaTodo(m);return si('Más chica.')}
  if(/\bmas (alt[oa]|baj[oa])\b|\bestira|\bde alt[oa]\b|\baltura\b/.test(s)&&e.tipo!=='pelota'){const med=cuanto(s,null),ini={t:[...e.t],p:[...e.p]},d=med==null?(/\bbaj[oa]\b/.test(s)?-e.t[1]*.6:e.t[1]*.8):/\bmas\b/.test(s)?(/\bbaj[oa]\b/.test(s)?-med:med):med-e.t[1]*2;estirar(e,ini,[0,1,0],d);despiertaTodo(m);return si(`Ahora mide ${(e.t[1]*2).toFixed(2).replace('.',',')} m de alto.`)}
  const dir=/\bderecha\b/.test(s)?[1,0]:/\bizquierda\b/.test(s)?[-1,0]:/\b(adelante|fondo|lejos)\b/.test(s)?[0,1]:/\b(atras|aca|hacia mi)\b/.test(s)?[0,-1]:null;
  if(dir){const d=cuanto(s,/\b(fuerte|rapido|mucho)\b/.test(s)?5:2),x=ctx.derecha[0]*dir[0]+ctx.frente[0]*dir[1],z=ctx.derecha[1]*dir[0]+ctx.frente[1]*dir[1],l=Math.hypot(x,z)||1;
    if(e.tipo==='pelota'){despierta(e);const v=d*RODAR,r=e.t[0];e.v=[x/l*v,e.v[1],z/l*v];e.w=[z/l*v/r,0,-x/l*v/r];return si('Rodando.')}
    e.meta=[entre(e.p[0]+x/l*d,-LIMITE,LIMITE),e.p[1],entre(e.p[2]+z/l*d,-LIMITE,LIMITE)];despiertaTodo(m);return si(`Moví ${Q}.`)}
  if(/\bcentro\b/.test(s)){if(e.tipo==='pelota'){e.p=[0,e.t[0],0];e.v=[0,0,0];e.w=[0,0,0]}else e.meta=[0,e.p[1],0];return si('Al centro.')}
  if(/\b(sub|arriba|levanta)/.test(s)){const d=cuanto(s,2);if(e.tipo==='pelota'){e.p[1]+=d;e.v=[0,0,0];despierta(e);return si('La solté desde arriba.')}e.meta=[e.p[0],e.p[1]+d,e.p[2]];return si(`Subí ${Q}.`)}
  if(/\b(baja|bajala|bajalo|al piso|abajo)\b/.test(s)){e.meta=e.tipo==='pelota'?null:[e.p[0],e.t[1],e.p[2]];despiertaTodo(m);return si('Al piso.')}
  if(/\b(rueda|ruede|empuj|muev|mueva)/.test(s)&&e.tipo==='pelota'){const v=3*RODAR*1.4,r=e.t[0],[x,z]=ctx.derecha;despierta(e);e.v=[x*v,e.v[1],z*v];e.w=[z*v/r,0,-x*v/r];return si('Rodando.')}
  if(col){e.color=col;return si(`Listo, ${/a$/.test(Q)?({rojo:'roja',negro:'negra',blanco:'blanca',amarillo:'amarilla',morado:'morada',dorado:'dorada',plateado:'plateada'}[col]||col):col}.`)}
  return no('No te entendí. Prueba «haz saltar la pelota» o «pon una caja azul».')}
function escala(e,k){k=entre(k,.05/Math.min(...e.t),4/Math.max(...e.t));const base=e.p[1]-e.t[1];e.t=e.t.map(x=>x*k);e.p[1]=base+e.t[1]}
/* Un lugar libre cerca de donde mira la cámara. */
function libre(m,t,ctx){const c=ctx.centro||[0,0];for(let i=0;i<220;i++){const a=i*2.4,r=.42*Math.sqrt(i),x=entre(c[0]+Math.cos(a)*r,-10,10),z=entre(c[1]+Math.sin(a)*r,-10,10);if(!m.piezas.some(e=>Math.abs(e.p[0]-x)<e.t[0]+t[0]+.12&&Math.abs(e.p[2]-z)<e.t[2]+t[2]+.12))return[x,t[1],z]}return[c[0],t[1]+4,c[1]]}
return{mirar,PASO,LIMITE,COLOR,METAL,mundo,crear,quitar,paso,rayo,estirar,escala,guardar,cargar,ordenar,libre,despierta,despiertaTodo,suma,punto,cruz,entre}
})();
if(typeof module!=='undefined')module.exports=AlmaMotor;
