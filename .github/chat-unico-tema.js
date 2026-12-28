/* CADA RESPUESTA VA A LA TARJETA QUE SE TOCÓ (Decisión 230 (docs/decisiones/230-un-solo-chat.md)). Con las piezas reales
   (js/sa-chats.js y js/alma-chat-tema.js) y una página de mentira, sin navegador ni red:
   1. Abrir un tema no manda nada, y mientras no carga (o si falla) lo escrito se queda en el cuadro.
   2. Una tarjeta de antes ya no contesta nada; la de ahora lleva su propia huella.
   3. Si cambia lo que se decide, se dibuja todo de nuevo: la tarjeta y lo que la explica.
   node .github/chat-unico-tema.js [raíz] */
const fs=require('fs'),vm=require('vm'),W=require('path').join(process.argv[2]||require('path').join(__dirname,'..'),'js')+'/';
class N{constructor(t){this.tag=t;this.k=[];this.cls=new Set();this.dataset={};this.at={};this.hidden=false;this.oyen={};this.style={};this.value='';}
 set className(v){this.cls=new Set(String(v).split(/\s+/).filter(Boolean));}get className(){return[...this.cls].join(' ');}
 get classList(){const c=this.cls;return{add:x=>c.add(x),remove:x=>c.delete(x),contains:x=>c.has(x),toggle:(x,s)=>{s=s===undefined?!c.has(x):s;s?c.add(x):c.delete(x);}};}
 get parentNode(){return this.p||null;}appendChild(x){if(x.p)x.remove();x.p=this;this.k.push(x);return x;}insertBefore(x,y){x.p=this;const i=this.k.indexOf(y);this.k.splice(i<0?this.k.length:i,0,x);return x;}
 remove(){if(this.p){this.p.k=this.p.k.filter(z=>z!==this);this.p=null;}}replaceChild(n,o){const i=this.k.indexOf(o);n.p=this;o.p=null;this.k[i]=n;}
 set innerHTML(v){this.k.forEach(x=>x.p=null);this.k=[];this._t=v;}set textContent(v){this.k.forEach(x=>x.p=null);this.k=[];this._t=String(v);}get textContent(){return(this._t||'')+this.k.map(x=>x.textContent).join('');}
 setAttribute(a,v){this.at[a]=v;}getAttribute(a){return this.at[a];}removeAttribute(a){delete this.at[a];}addEventListener(t,f){(this.oyen[t]=this.oyen[t]||[]).push(f);}dispatchEvent(){}scrollIntoView(){}
 todos(){return this.k.reduce((l,x)=>l.concat(x,x.todos()),[]);}querySelectorAll(s){return this.todos().filter(x=>s[0]==='.'&&x.cls.has(s.slice(1)));}querySelector(s){if(s==='.san-msgs')return this.base;if(s.startsWith(':scope'))return null;return this.querySelectorAll(s)[0]||null;}closest(){return this;}}
const cu=new N('textarea'),form=new N('form');form.base=new N('div');form.appendChild(form.base);
const doc={createElement:t=>new N(t),createElementNS:(a,t)=>new N(t),createTextNode:t=>{const n=new N('#');n._t=t;return n;},getElementById:()=>new N('x'),head:new N('h'),body:new N('b'),addEventListener(){},querySelector:()=>cu,hidden:false};
const reloj=[];const w={document:doc,console,Promise,Intl,Date,Object,Event:class{},requestAnimationFrame:f=>f(),setTimeout:(f,m)=>{reloj.push(f);return reloj.length;},clearTimeout(){},matchMedia:()=>({matches:true}),navigator:{}};w.window=w;vm.createContext(w);
w.AlmaChatVoz={activo:()=>true,hilo:()=>form,cabeza(){},bajar(){}};w.AlmaPiensa={piel:{}};
w.SAChat={pintor:()=>({yo(){},alma(t){pintado.push(t)},nota(t){notas.push(t)},pensando(){},vaciar(){}})};const notas=[],pintado=[];
vm.runInContext(fs.readFileSync(W+'sa-chats.js','utf8'),w);vm.runInContext(fs.readFileSync(W+'alma-chat-tema.js','utf8'),w);
const espera=async()=>{for(let i=0;i<30;i++)await null;};let sale=[],hub;
const item=(q,h)=>({id:'mp:mp1',quien:'claudio',frase:q,pide:{necesito:q,texto:'',huella:h,opciones:[{texto:'Sí',rec:true},{texto:'No'}]}});
const conecta=(llama)=>w.SAChats.conectar({llama,responder:(x,t)=>{sale.push('TARJETA «'+x.pide.necesito+'» huella '+x.pide.huella+' ← '+t);return Promise.resolve({ok:true,respuesta:'Va'});},escribir:(t,x)=>{sale.push('LIBRE tema='+JSON.stringify(t)+' ← '+x);return Promise.resolve({ok:true,respuesta:'ok',sigue:true});}});
const escribe=async t=>{cu.value=t;form.oyen.submit[0]({target:form,preventDefault(){},stopImmediatePropagation(){}});await espera();};
const pide=()=>form.k.find(x=>x.cls.has('cv-hilo-tema'));let fallo=0;const ok=(c,m)=>{if(c)console.log('✓ '+m);else{console.log('::error file=js/alma-chat-tema.js::'+m);fallo=1;}};
const abre=async()=>{w.AlmaChatTema.abrir({tema:{id:'mp:mp1',quien:'claudio'},desde:'aviso',previo:'¿Le mando esto?'});await espera();};
const corre=async()=>{const n=reloj.length;for(let i=0;i<n;i++)reloj[i]();await espera();};
(async()=>{
  conecta(()=>new Promise(()=>{}));await abre();await escribe('Sí');ok(!sale.length&&cu.value==='Sí','1 · sin cargar no sale nada y lo escrito se queda');
  conecta(()=>Promise.resolve({ok:false,error:'x'}));await abre();await escribe('Sí');ok(!sale.length&&cu.value==='Sí','1 · si la carga falla, tampoco');
  let ms=[];hub=item('¿Cambio el color?','h1');conecta(()=>Promise.resolve({ok:true,mensajes:ms.slice(),item:hub,tema:{id:'mp:mp1',quien:'claudio',escribir:'claudio'}}));
  await abre();ok(!sale.length,'1 · abrir desde un aviso no contesta nada');const vieja=pide().querySelectorAll('.ch-tar')[0];await escribe('Déjalo así');ok(/huella h1 ← Déjalo así/.test(sale[0]||''),'2 · lo escrito contesta la tarjeta que se ve');
  hub=null;await escribe('Y revisa lo demás');hub=item('¿Otra cosa?','h2');ms=[{id:'z',de:'claudio',texto:'Otra',ts:1}];await corre();
  sale=[];vieja.querySelectorAll('.ch-op')[0].onclick();await espera();ok(!sale.length,'2 · la tarjeta de antes ya no contesta nada');
  const vivas=pide().querySelectorAll('.ch-tar').filter(t=>!t.cls.has('ya'));ok(vivas.length===1,'2 · solo una tarjeta queda viva');vivas[0].querySelectorAll('.ch-op')[0].onclick();await espera();ok(sale.length===1&&/huella h2/.test(sale[0]),'2 · la de ahora lleva su huella');
  hub=item('¿Lo mando?','h5');ms=[{id:'pasa',de:'claudio',texto:'Antes',ts:1,suelto:1}];await abre();pintado.length=0;
  hub=item('¿Lo mando?','h6');ms=[{id:'pasa',de:'claudio',texto:'Ahora',ts:1,suelto:1}];w.SAChats.conectar({responder:()=>Promise.resolve({ok:false,cambio:1,error:'Cambió.'})});
  pide().querySelectorAll('.ch-tar')[0].querySelectorAll('.ch-op')[0].onclick();await espera();await espera();ok(pintado.includes('Ahora')&&notas.includes('Cambió.')&&pide().querySelectorAll('.ch-tar').filter(t=>!t.cls.has('ya')).length===1,'3 · si cambia lo que la explica, se dibuja de nuevo antes de decidir');
  process.exit(fallo);
})();
