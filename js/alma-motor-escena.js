/* MOTOR PROPIO DE ALMA · la escena: junta el movimiento, la luz y el sonido. Un solo choque del núcleo, tres cosas a la vez: rebota,
   se enciende un momento y suena. Decisión 244 (docs/decisiones/244-motor-propio.md)
     var es = AlmaMotorEscena({ m, sonido, ritmo, calma, ojo, ciclo_s, alGolpe, chispas });   es.cuadro(dt, noche) en el bucle de la página.
   · m: el mundo de AlmaMotor. sonido: AlmaMotorSonido() (o nada). alGolpe(ev): quien más quiera reaccionar al mismo evento.
   · ritmo(): la velocidad del reloj de Alma (SANav.rocaRitmo().k): este archivo no tiene otro reloj. Sin él, 1.
   · calma(): «reducir movimiento», ahorro o Modo calma: todo queda en su lugar de una vez, sin caer, sin encenderse y sin sonar.
   · noche: 0 a 1, qué tan de noche está. Lo dice la fase de Alma (SAVidrio.fase); aquí no se mira la hora.
   · cuadro devuelve true si algo cambió; con false la página duerme su bucle. es.mira(punto) la hace voltear ahí un momento.
   · Nunca parpadea: una misma pieza no se vuelve a encender antes de ENTRE_LUCES (menos de 3 veces por segundo).
   · chispas: true para la cuarta reacción del mismo golpe: CHISPAS Y POLVO (apagadas de fábrica). Saltan del punto del choque solo si el golpe
     encendió su luz, y nunca dos veces antes de ENTRE_LUCES en toda la escena. Pocas y cortas (AlmaMotorEscena.CHISPAS); en calma no hay.
     es.chispas las lleva ({ p, e: edad, d: cuánto dura, t: 0 chispa · 1 polvo, r: tamaño }) para quien las dibuje. Sin golpes no cuestan nada.
     Decisión 253 (docs/decisiones/253-chispas-y-polvo.md) */
var AlmaMotorEscena=(o)=>{
const N=typeof AlmaMotor!=='undefined'?AlmaMotor:require('./alma-motor.js'),m=o.m,uno=()=>1,no=()=>false,ritmo=o.ritmo||uno,calma=o.calma||no,ciclo=o.ciclo_s||3.6;
const ENTRE_LUCES=.34,ASIENTA_S=12;let resto=0,reloj=0,real=0,mira=null,mirando=0,semilla=7,salto=-9;m.golpes=[];const chispas=[],azar=()=>(semilla=semilla*16807%0x7fffffff)/0x7fffffff;
const libre=e=>e.tipo==='pelota'&&!e.agarrada,quieta=e=>e.dormida||(e.flota&&(e.reposa||0)>.5);
/* La que flota no se duerme: está quieta si lleva medio segundo casi sin moverse (un instante en la punta del vaivén no cuenta). */
function avanza(){N.paso(m);for(const e of m.piezas)if(e.flota)e.reposa=!e.agarrada&&Math.hypot(...e.v)<.01?(e.reposa||0)+N.PASO:0}
function enciende(e,fuerza){if(!e||e.tipo!=='pelota'||real-(e.encendio??-9)<ENTRE_LUCES)return false;e.encendio=real;e.toca=Math.max(e.toca||0,Math.min(.75,fuerza*.13));return true}
/* Las chispas salen rasantes de donde se tocó, abriéndose a los lados sobre la pared o el piso (así no quedan detrás de la pieza), y apenas hacia afuera; el polvo se
   levanta despacio. */
function salta(ev){const C=AlmaMotorEscena.CHISPAS;if(ev.fuerza<C.fuerza||real-salto<ENTRE_LUCES)return;salto=real;
 const q=ev.quien,d=ev.donde,n0=q&&q.p?[q.p[0]-d[0],q.p[1]-d[1],q.p[2]-d[2]]:[0,1,0],l=Math.hypot(...n0)||1,n=n0.map(x=>x/l),u=Math.abs(n[1])<.9?[0,1,0]:[1,0,0],a=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]],la=Math.hypot(...a),t1=a.map(x=>x/la),t2=[n[1]*t1[2]-n[2]*t1[1],n[2]*t1[0]-n[0]*t1[2],n[0]*t1[1]-n[1]*t1[0]];
 const k=Math.min(1,ev.fuerza/C.fuerte),cu=Math.round(C.por_golpe[0]+(C.por_golpe[1]-C.por_golpe[0])*k);
 for(let i=0;i<cu+C.polvo&&chispas.length<C.tope;i++){const t=i<cu?0:1,g=azar()*6.2832,va=t?.15+.25*azar():(.15+.5*azar())*(1+k),vl=t?.2+.35*azar():(1+1.8*azar())*(1+k),D=t?C.dura_polvo:C.dura,cg=Math.cos(g)*vl,sg=Math.sin(g)*vl;
  chispas.push({p:[d[0]+n[0]*.02,d[1]+n[1]*.02,d[2]+n[2]*.02],v:[n[0]*va+t1[0]*cg+t2[0]*sg,n[1]*va+t1[1]*cg+t2[1]*sg,n[2]*va+t1[2]*cg+t2[2]*sg],e:0,d:D[0]+(D[1]-D[0])*azar(),t,r:t?.03+.025*azar():.012+.012*azar()})}}
/* Vuelan con el mismo reloj de todo (dt ya viene con el ritmo de Alma): la chispa cae con su peso y rebota apenas en el piso; el polvo se frena y sube un poco. */
function vuelan(dt){let j=0;const piso=m.sala?m.sala.min[1]:-1e9;for(const c of chispas){c.e+=dt;if(c.e>=c.d)continue;const f=c.t?Math.exp(-dt*2.4):Math.exp(-dt*.8);c.v[0]*=f;c.v[2]*=f;c.v[1]=c.t?c.v[1]*f+.12*dt:c.v[1]*f-m.g*.5*dt;
  for(let i=0;i<3;i++)c.p[i]+=c.v[i]*dt;if(c.p[1]<piso){c.p[1]=piso;c.v[1]*=-.35}chispas[j++]=c}chispas.length=j}
function reparte(ev){const a=enciende(ev.quien,ev.fuerza),b=enciende(ev.con_quien,ev.fuerza);if(o.chispas&&(a||b))salta(ev);if(o.sonido)o.sonido.golpe(ev,m.sala);if(o.alGolpe)o.alGolpe(ev)}
/* En calma no se ve caer nada: la física corre de una vez hasta que todo descansa, y los golpes de ese rato no cuentan. */
function asienta(){
 for(let i=0;i<ASIENTA_S/N.PASO&&m.piezas.some(e=>libre(e)&&!quieta(e));i++)avanza();for(const e of m.piezas)if(libre(e)){e.v=[0,0,0];e.w=[0,0,0];if(e.flota)e.reposa=1;else e.dormida=true}m.golpes.length=0;resto=0}
function cuadro(dtReal,noche=0){
 const qu=!!calma();real+=dtReal;const dt=Math.min(.05,dtReal)*(qu?1:ritmo());reloj+=dt;let cambia=false;
 if(chispas.length){if(qu)chispas.length=0;else vuelan(dt);cambia=true}
 if(qu){if(m.piezas.some(e=>libre(e)&&!quieta(e))){asienta();cambia=true}}
 else{resto=Math.min(resto+dt,.05);while(resto>=N.PASO){avanza();resto-=N.PASO}for(const ev of m.golpes)reparte(ev);m.golpes.length=0}
 if(o.sonido)o.sonido.cuadro();
 mirando=Math.max(0,mirando-dt/2.2);const ojo=o.ojo?o.ojo():null;
 m.piezas.forEach((e,i)=>{if(e.tipo!=='pelota')return;const a=mirando>0&&mira&&!e.agarrada?mira:ojo;
  if(a){const q=[...e.q];N.mirar(e,a,qu?9:dt,e.flota?.8:1);if(Math.hypot(q[0]-e.q[0],q[1]-e.q[1],q[2]-e.q[2],q[3]-e.q[3])>1e-4)cambia=true}
  const c=qu?1:Math.min(1,(e.crece??1)+dt*3.2);if(c!==(e.crece??1))cambia=true;e.crece=c;
  e.toca=qu?0:Math.max(0,(e.toca||0)-dt*1.1);const l=noche*(e.flota?.62:.42)*(qu?1:.92+.08*Math.sin(reloj*2*Math.PI/ciclo+i*1.9))+e.toca*.55,antes=e.luz||0;
  e.luz=qu?l:antes+(l-antes)*(1-Math.exp(-dt*7));if(Math.abs(e.luz-antes)>2e-4||e.agarrada||!quieta(e)&&!qu)cambia=true});
 return cambia}
return{cuadro,mira(p){mira=[...p];mirando=1},m,chispas}};
/* Cuántas y cuánto duran: de por_golpe[0] a por_golpe[1] chispas según la fuerza (fuerza: la mínima, en m/s; fuerte: desde ahí, todas), más polvo; nunca más de
   tope a la vez en toda la escena, y todas se van en menos de un segundo. */
AlmaMotorEscena.CHISPAS={por_golpe:[3,8],polvo:3,tope:32,fuerza:.8,fuerte:5,dura:[.22,.5],dura_polvo:[.5,.9]};
if(typeof module!=='undefined')module.exports=AlmaMotorEscena;
