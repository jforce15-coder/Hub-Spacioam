/* MOTOR PROPIO DE ALMA · el dibujante del cubo: todo sale de fórmulas (esferas y paredes exactas), no de triángulos. Por eso los
   bordes, las sombras y las luces salen suaves y sin grano. Decisión 244 (docs/decisiones/244-motor-propio.md)
   · AlmaMotorCubo(canvas) → null sin WebGL 2 (la página deja el fondo de siempre). dibuja(m, v, esc): v = { g, a, L, sol, cielo, dia }.
   · Los ojos y el logo son los trazos oficiales de ds/tokens/roca.json (logo.monograma y logo.completo): no se retocan aquí; los
     compara .github/alma-motor.js. La hora del día no se decide aquí: llega en v, de la fase de Alma (Decisión 035). */
var AlmaMotorCubo=cv=>{
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'});if(!gl)return null;
const MAX=24,FS=`#version 300 es
precision highp float;precision highp int;
uniform vec2 R;uniform vec4 V;uniform vec3 ojo,S,L,solP;uniform mat3 M;uniform vec3 G[5];uniform float dia,X;uniform int n;uniform vec4 P[${MAX}],Q[${MAX}],E[${MAX}];out vec4 o;
/* V: tangente x, tangente y, tamaño de un punto. S: tamaño del cubo. L: hacia el sol. E: luz de adentro, con logo, -, - */
vec3 cielo(float y){float t=clamp(y,0.,1.)*4.;int i=int(min(t,3.));return mix(G[i],G[i+1],t-float(i));}
float az(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruido(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(az(i),az(i+vec3(1,0,0)),f.x),mix(az(i+vec3(0,1,0)),az(i+vec3(1,1,0)),f.x),f.y),mix(mix(az(i+vec3(0,0,1)),az(i+vec3(1,0,1)),f.x),mix(az(i+vec3(0,1,1)),az(i+vec3(1,1,1)),f.x),f.y),f.z);}
float seg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
/* Los ojos Λ Λ y el logo ΛLMΛ oficiales (radio de la roca = 50). */
float ojos(vec2 p){p.x=abs(p.x);return min(seg(p,vec2(5.5,-11.),vec2(13.5,-20.)),seg(p,vec2(13.5,-20.),vec2(21.5,-11.)))-1.6;}
float logo(vec2 p){p=p/.1107+vec2(271.,50.);float d=min(seg(p,vec2(-1.98,115.),vec2(51.,.5)),seg(p,vec2(51.,.5),vec2(103.98,115.)));
 d=min(d,min(seg(p,vec2(156.5,-5.),vec2(156.5,95.5)),seg(p,vec2(156.5,95.5),vec2(223.,95.5))));
 d=min(d,min(min(seg(p,vec2(283.5,115.),vec2(283.5,0.)),seg(p,vec2(283.5,0.),vec2(333.5,45.05))),min(seg(p,vec2(333.5,45.05),vec2(383.5,0.)),seg(p,vec2(383.5,0.),vec2(383.5,115.)))));
 d=min(d,min(seg(p,vec2(438.02,115.),vec2(491.,.5)),seg(p,vec2(491.,.5),vec2(543.98,115.))));return max(d-4.5,max(-p.y,p.y-100.))*.1107;}
/* Lo que las Almas le hacen a un punto: x = sol que le llega, y = cielo que ve, z = luz que le dan. */
vec3 almas(vec3 p,vec3 m,int yo){float s=1.,a=1.,g=0.;for(int i=0;i<n;i++){if(i==yo)continue;vec3 d=P[i].xyz-p;float r=P[i].w,l2=dot(d,d),l=sqrt(l2),b=dot(d,L);
  if(b>0.&&dia>.02){float w=.025+b*.10;s*=smoothstep(r-w,r+w*1.25,sqrt(max(0.,l2-b*b)));}
  float c=dot(m,d)/l,k=min(1.,r*r/l2);a*=1.-clamp(c*.75+.25,0.,1.)*k*.72;g+=E[i].x*max(c*.8+.2,0.)*k;}return vec3(s,a,g);}
vec3 pared(vec3 d,vec2 uv){vec3 lo=vec3(-S.x,0.,-S.z),hi=vec3(S.x,S.y,9.),t3=max((lo-ojo)/d,(hi-ojo)/d);float t=min(t3.x,min(t3.y,t3.z));vec3 p=ojo+d*t,a=p-lo,b=hi-p,m=t==t3.x?vec3(-sign(d.x),0.,0.):t==t3.y?vec3(0.,-sign(d.y),0.):vec3(0.,0.,1.);
 vec3 g=exp(-a/.10)-exp(-b/.10);m=normalize(mix(m,normalize(g+vec3(0.,0.,1e-4)),.7));
 vec3 e=min(a,b);float ma=max(e.x,max(e.y,e.z)),mi=min(e.x,min(e.y,e.z)),me=e.x+e.y+e.z-ma-mi;float rin=1.-.40*exp(-me*2.8)-.24*exp(-me*13.);
 vec3 c=pow(cielo(1.-uv.y),vec3(2.2)),k=almas(p,m,-1);float so=max(dot(m,L),0.);
 vec3 l=vec3(.60+.12*m.y)*mix(.80,1.,dia)+vec3(1.,.93,.82)*dia*.95*so*k.x;
 vec3 r=c*l*rin*k.y+(c*.65+.05)*vec3(1.,.66,.40)*k.z*rin*1.15;return r+c*exp(-me*42.)*.16;}
vec3 roca(int i,vec3 d,float t,vec2 uv){vec3 p=ojo+d*t,c=P[i].xyz,m=normalize(p-c);vec4 q=vec4(-Q[i].xyz,Q[i].w);vec3 l=m+2.*cross(q.xyz,cross(q.xyz,m)+q.w*m);float r=P[i].w,nv=max(dot(m,-d),0.);
 /* el alabastro: vetas suaves y un relieve apenas visible */
 vec3 u=l*2.3+float(i)*7.;float ve=ruido(u)*.6+ruido(u*2.1)*.28+ruido(u*4.7)*.12,gr=ruido(l*60./max(r*2.5,.4));
 vec3 h=vec3(ruido(u*1.7+vec3(.12,0,0))-ruido(u*1.7),ruido(u*1.7+vec3(0,.12,0))-ruido(u*1.7),ruido(u*1.7+vec3(0,0,.12))-ruido(u*1.7));vec4 z=Q[i];h=h+2.*cross(z.xyz,cross(z.xyz,h)+z.w*h);vec3 mm=normalize(m-h*.42);
 vec3 al=mix(vec3(.80,.765,.72),vec3(.93,.915,.885),smoothstep(.25,.75,ve))*(.975+.05*gr);
 vec3 k=almas(p,mm,i);float nl=dot(mm,L),w=smoothstep(-.42,1.,nl);w*=w*.35+.65;
 vec3 ar=pow(cielo(.05),vec3(2.2)),ab=pow(cielo(.86),vec3(2.2)),fo=pow(cielo(.5),vec3(2.2));float piso=clamp((p.y)/(r*2.4),0.,1.);
 vec3 am=mix(ab*mix(.45,1.,piso),mix(ar,fo,.35)+.10*dia,smoothstep(-.9,.9,mm.y));
 vec3 x=al*(am*.62*k.y+vec3(1.,.93,.82)*dia*w*mix(.35,1.,k.x)*.80);
 float f=pow(1.-nv,4.);x+=mix(ab,fo,mm.y*.5+.5)*f*.30*k.y;vec3 hh=normalize(L-d);x+=vec3(1.,.95,.86)*dia*k.x*(pow(max(dot(mm,hh),0.),46.)*.16+pow(max(dot(mm,hh),0.),9.)*.05);
 x+=al*vec3(1.,.66,.42)*k.z*.9;
 float gl=E[i].x;x+=vec3(1.,.70,.42)*gl*(.30+.62*pow(nv,1.4))*(.82+.36*ve);
 if(l.z>0.){vec2 e=vec2(l.x,-l.y)*50.;float px=max(V.z*t/r*50./max(l.z,.3),.25),d1=E[i].y>.5?logo(e):ojos(e);float g=E[i].y>.5?logo(e-vec2(.0,.9)):ojos(e-vec2(0.,1.1));
  x+=.16*(dia*.7+.3)*al*clamp(.5-g/px,0.,1.)*smoothstep(0.,.25,l.z);x=mix(x,x*vec3(.40,.375,.35),clamp(.5-d1/px,0.,1.)*smoothstep(0.,.25,l.z)*.92);}
 return x;}
void main(){vec2 uv=gl_FragCoord.xy/R,s=uv*2.-1.;vec3 d=normalize(M*vec3(s.x*V.x,s.y*V.y,-1.));
 float t1=1e9,t2=1e9,a1=0.,a2=0.;int i1=-1,i2=-1;
 for(int i=0;i<n;i++){vec3 q=P[i].xyz-ojo;float b=dot(q,d),h=sqrt(max(0.,dot(q,q)-b*b)),r=P[i].w,px=V.z*b,a=clamp((r-h)/px+.5,0.,1.);if(a<=0.)continue;float t=b-sqrt(max(0.,r*r-h*h));if(t<t1){t2=t1;a2=a1;i2=i1;t1=t;a1=a;i1=i;}else if(t<t2){t2=t;a2=a;i2=i;}}
 vec3 c=vec3(0.);if(a1<1.){if(a2<1.)c=pared(d,uv);if(i2>=0)c=mix(c,roca(i2,d,t2,uv),a2);}if(i1>=0)c=mix(c,roca(i1,d,t1,uv),a1);
 /* el sol (o la luna) y el resplandor de cada Alma encendida */
 vec2 as=vec2(R.x/R.y,1.);float ds=length((uv-solP.xy)*as);c+=mix(vec3(.55,.66,.95),vec3(1.,.90,.72),smoothstep(.1,.45,dia))*(exp(-ds*ds*1700.)*1.1+exp(-ds*17.)*.30)*solP.z;
 for(int i=0;i<n;i++)if(E[i].x>.02){vec3 q=P[i].xyz-ojo;float b=dot(q,d),h=sqrt(max(0.,dot(q,q)-b*b));c+=vec3(1.,.62,.36)*E[i].x*.16*exp(-max(0.,h-P[i].w)/P[i].w*2.6)*(1.-a1*.6);}
 c=c/(1.+max(max(c.r,max(c.g,c.b))-.72,0.)*.62);c=pow(max(c,0.),vec3(1./2.2));
 o=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.,1.);}`;
const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,'#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,FS]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const l=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
const u=k=>gl.getUniformLocation(p,k),U={};for(const k of['R','V','ojo','S','L','solP','M','G','dia','n','P','Q','E'])U[k]=u(k);
const P=new Float32Array(MAX*4),Q=P.slice(),E=P.slice();
/* La cámara mira de frente y se corre un poco con el dedo; el cubo se acomoda al ancho de la pantalla. */
const TY=.47,ZC=4.2,YC=1.03,FONDO=1.3;
const medida=()=>{const as=cv.clientWidth/Math.max(1,cv.clientHeight);return{as,x:Math.min(5,.775*(ZC+FONDO)*TY*as),y:2.86,z:FONDO}};
function camara(g,a){const cg=Math.cos(g),sg=Math.sin(g),ca=Math.cos(a),sa=Math.sin(a),ojo=[sg*ca*ZC,YC+sa*ZC,cg*ca*ZC];return{ojo,x:[cg,0,-sg],y:[-sg*sa,ca,-cg*sa],z:[sg*ca,sa,cg*ca]}}
function dibuja(m,v,esc){const w=Math.max(2,Math.round(cv.clientWidth*esc)),h=Math.max(2,Math.round(cv.clientHeight*esc));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);const c=camara(v.g,v.a),s=medida();
 let n=0;for(const e of m.piezas){if(n>=MAX)break;P.set(e.p,n*4);P[n*4+3]=e.t[0]*(e.crece??1);Q.set(e.q,n*4);E[n*4]=e.luz||0;E[n*4+1]=e.logo?1:0;n++}
 gl.uniform2f(U.R,w,h);gl.uniform4f(U.V,TY*s.as,TY,2*TY/h,0);gl.uniform3fv(U.ojo,c.ojo);gl.uniform3f(U.S,s.x,s.y,s.z);gl.uniform3fv(U.L,v.L);gl.uniform3fv(U.solP,v.sol);gl.uniformMatrix3fv(U.M,false,[...c.x,...c.y,...c.z]);gl.uniform3fv(U.G,v.cielo);gl.uniform1f(U.dia,v.dia);gl.uniform1i(U.n,n);gl.uniform4fv(U.P,P);gl.uniform4fv(U.Q,Q);gl.uniform4fv(U.E,E);gl.drawArrays(gl.TRIANGLES,0,3)}
function dedo(v,x,y){const c=camara(v.g,v.a),b=cv.getBoundingClientRect(),s=medida(),a=((x-b.left)/b.width*2-1)*TY*s.as,k=(1-(y-b.top)/b.height*2)*TY,d=[0,1,2].map(i=>c.x[i]*a+c.y[i]*k-c.z[i]),l=Math.hypot(...d);return{o:c.ojo,d:d.map(q=>q/l)}}
return{gl,dibuja,dedo,medida,camara,MAX,YC}};
if(typeof module!=='undefined')module.exports=AlmaMotorCubo;
