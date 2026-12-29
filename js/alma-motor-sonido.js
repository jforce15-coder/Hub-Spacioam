/* MOTOR PROPIO DE ALMA · el sonido de los golpes: no hay grabaciones, cada golpe se calcula. Piedra chica = agudo, grande = grave;
   más fuerte = más claro; suena del lado donde pasó. Todas las notas caen en una misma escala: muchos golpes juntos no desafinan.
   Decisión 244 (docs/decisiones/244-motor-propio.md), Decisión 242 (docs/decisiones/242-inicio-en-3d.md) y Decisión 158 (docs/decisiones/158-sonidos-de-alma.md)
   · Apagado de fábrica: solo suena si la página llama prender(true), y eso lo elige Juan en el inicio.
   · Nunca abre su propio audio ni decide cuándo se puede: le pide el audio a la puerta única, SANav.sonidoMotor() (js/sa-nav.js),
     en cada golpe. Si la puerta dice que no (llamada, Modo calma, página al fondo…), calla, también lo que venía sonando. */
var AlmaMotorSonido=(o={})=>{
const puerta=o.puerta||(()=>{const n=typeof self!=='undefined'&&self.SANav;return n&&n.sonidoMotor?n.sonidoMotor():null});
const ESC=[0,2,4,7,9],VOLUMEN=.8,ANCHO=12;let ac=null,sale=null,eco=null,ruido=null,ult=-1,suenan=0,prendido=false,abierto=false;
function arma(c){ac=c;abierto=false;suenan=0;ult=-1;const k=ac.createDynamicsCompressor();k.threshold.value=-16;sale=ac.createGain();sale.gain.value=0;k.connect(sale).connect(ac.destination);sale.entra=k;
 /* El cuarto: un eco corto y apagado. */
 const n=ac.sampleRate*.9|0,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){const t=i/n;y+=(Math.random()*2-1-y)*.35;d[i]=y*Math.pow(1-t,3.2)}}eco=ac.createConvolver();eco.buffer=b;const g=ac.createGain();g.gain.value=.55;eco.connect(g).connect(k);
 ruido=ac.createBuffer(1,ac.sampleRate*.03|0,ac.sampleRate);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}
/* Abrir o cerrar el paso, sin chasquido: al cerrar se apaga también la cola de lo que ya sonaba. */
function paso(si){if(!ac||si===abierto)return;abierto=si;const t=ac.currentTime,g=sale.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(si?VOLUMEN:0,t+(si?.004:.03))}
const tono=r=>{const n=Math.round((.42-r)/.32*14),k=Math.max(0,Math.min(14,n));return 196*Math.pow(2,(ESC[k%5]+12*Math.floor(k/5))/12)};
function nota(f,vol,pan,dura){const t=ac.currentTime,p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();if(p.pan)p.pan.value=Math.max(-.8,Math.min(.8,pan));p.connect(sale.entra);p.connect(eco);suenan++;
 /* Los modos de una piedra: una nota y dos más arriba que se apagan antes. */
 [[1,1,1],[2.76,.34,.45],[5.4,.13,.22]].forEach(([k,a,d],i)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*k;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*a,t+.002);g.gain.exponentialRampToValueAtTime(1e-4,t+dura*d);o.connect(g).connect(p);o.start(t);o.stop(t+dura*d+.02);o.onended=()=>{o.disconnect();g.disconnect();if(!i){suenan--;p.disconnect()}}});return p}
/* ev: el evento del núcleo. sala: el cuarto (para saber qué tan a un lado pasó). Devuelve si sonó. */
function golpe(ev,sala){if(!prendido)return false;const c=puerta();if(!c){paso(false);return false}if(c!==ac)arma(c);
 const t=ac.currentTime;if(suenan>14||(ult>=0&&t-ult<.012))return false;ult=t;paso(true);
 const otra=ev.con_quien&&ev.con_quien.tipo==='pelota'?ev.con_quien:null,f=Math.min(1,ev.fuerza/6),r=otra?Math.min(ev.quien.t[0],otra.t[0]):ev.quien.t[0],vol=.02+.20*f*f;
 const p=nota(tono(r)*(otra?1:.5),vol,ev.donde[0]/(sala?sala.max[0]:ANCHO)*.8,.16+.34*f+r*.5),s=ac.createBufferSource(),q=ac.createBiquadFilter(),v=ac.createGain();
 s.buffer=ruido;q.type='lowpass';q.frequency.value=700+4200*f;v.gain.value=vol*1.4;s.connect(q).connect(v).connect(p);s.onended=()=>{s.disconnect();q.disconnect();v.disconnect()};s.start();return true}
/* El gel, al tocarlo: un sonido corto y blando que baja (o sube) de tono; pieza más grande, más grave. Pasa por la misma puerta. */
function gel(r,fuerza,x,sube){if(!prendido)return false;const c=puerta();if(!c){paso(false);return false}if(c!==ac)arma(c);if(suenan>12)return false;paso(true);
 const t=ac.currentTime,f=Math.min(520,34/r),o=ac.createOscillator(),g=ac.createGain(),q=ac.createBiquadFilter(),p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();if(p.pan)p.pan.value=Math.max(-.7,Math.min(.7,x));
 o.type='sine';o.frequency.setValueAtTime(f*(sube?.75:1.5),t);o.frequency.exponentialRampToValueAtTime(f*(sube?1.7:.62),t+.10);q.type='lowpass';q.frequency.value=900;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16*fuerza,t+.008);g.gain.exponentialRampToValueAtTime(1e-4,t+.17);
 o.connect(q).connect(g).connect(p);p.connect(sale.entra);p.connect(eco);suenan++;o.onended=()=>{suenan--;o.disconnect();q.disconnect();g.disconnect();p.disconnect()};o.start(t);o.stop(t+.2);return true}
/* En cada cuadro: si la puerta se cerró mientras algo sonaba, se apaga ahí mismo. */
function cuadro(){if(abierto&&!puerta())paso(false)}
return{golpe,gel,cuadro,tono,prender(si){prendido=!!si;if(!prendido)paso(false);return prendido},get prendido(){return prendido}}};
if(typeof module!=='undefined')module.exports=AlmaMotorSonido;
