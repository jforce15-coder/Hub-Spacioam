/* MOTOR PROPIO DE ALMA · la escena: junta el movimiento, la luz y el sonido. Un solo choque del núcleo, tres cosas a la vez: rebota,
   se enciende un momento y suena. Decisión 244 (docs/decisiones/244-motor-propio.md)
     var es = AlmaMotorEscena({ m, sonido, ritmo, calma, ojo, ciclo_s, alGolpe });   es.cuadro(dt, noche) en el bucle de la página.
   · m: el mundo de AlmaMotor. sonido: AlmaMotorSonido() (o nada). alGolpe(ev): quien más quiera reaccionar al mismo evento.
   · ritmo(): la velocidad del reloj de Alma (SANav.rocaRitmo().k): este archivo no tiene otro reloj. Sin él, 1.
   · calma(): «reducir movimiento», ahorro o Modo calma: todo queda en su lugar de una vez, sin caer, sin encenderse y sin sonar.
   · noche: 0 a 1, qué tan de noche está. Lo dice la fase de Alma (SAVidrio.fase); aquí no se mira la hora.
   · cuadro devuelve true si algo cambió; con false la página duerme su bucle. es.mira(punto) la hace voltear ahí un momento.
   · Nunca parpadea: una misma pieza no se vuelve a encender antes de ENTRE_LUCES (menos de 3 veces por segundo). */
var AlmaMotorEscena=(o)=>{
const N=typeof AlmaMotor!=='undefined'?AlmaMotor:require('./alma-motor.js'),m=o.m,uno=()=>1,no=()=>false,ritmo=o.ritmo||uno,calma=o.calma||no,ciclo=o.ciclo_s||3.6;
const ENTRE_LUCES=.34,ASIENTA_S=12;let resto=0,reloj=0,real=0,mira=null,mirando=0;m.golpes=[];
const libre=e=>e.tipo==='pelota'&&!e.agarrada,quieta=e=>e.dormida||(e.flota&&(e.reposa||0)>.5);
/* La que flota no se duerme: está quieta si lleva medio segundo casi sin moverse (un instante en la punta del vaivén no cuenta). */
function avanza(){N.paso(m);for(const e of m.piezas)if(e.flota)e.reposa=!e.agarrada&&Math.hypot(...e.v)<.01?(e.reposa||0)+N.PASO:0}
function enciende(e,fuerza){if(!e||e.tipo!=='pelota'||real-(e.encendio??-9)<ENTRE_LUCES)return;e.encendio=real;e.toca=Math.max(e.toca||0,Math.min(.75,fuerza*.13))}
function reparte(ev){enciende(ev.quien,ev.fuerza);enciende(ev.con_quien,ev.fuerza);if(o.sonido)o.sonido.golpe(ev,m.sala);if(o.alGolpe)o.alGolpe(ev)}
/* En calma no se ve caer nada: la física corre de una vez hasta que todo descansa, y los golpes de ese rato no cuentan. */
function asienta(){
 for(let i=0;i<ASIENTA_S/N.PASO&&m.piezas.some(e=>libre(e)&&!quieta(e));i++)avanza();for(const e of m.piezas)if(libre(e)){e.v=[0,0,0];e.w=[0,0,0];if(e.flota)e.reposa=1;else e.dormida=true}m.golpes.length=0;resto=0}
function cuadro(dtReal,noche=0){
 const qu=!!calma();real+=dtReal;const dt=Math.min(.05,dtReal)*(qu?1:ritmo());reloj+=dt;let cambia=false;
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
return{cuadro,mira(p){mira=[...p];mirando=1},m}};
if(typeof module!=='undefined')module.exports=AlmaMotorEscena;
