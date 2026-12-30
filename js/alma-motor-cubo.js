/* MOTOR PROPIO DE ALMA · el dibujante: el cuarto de yeso con su piso pulido, el gel (las barras y los botones del inicio en 3D) y Alma, de
   alabastro tallado. Todo sale de fórmulas, punto por punto de la pantalla, no de triángulos: por eso los bordes son exactos.
   Decisión 244 (docs/decisiones/244-motor-propio.md) y Decisión 242 (docs/decisiones/242-inicio-en-3d.md)
   · AlmaMotorCubo(canvas) → null sin WebGL 2 (la página deja el fondo de siempre). dibuja(v, esc): qué lleva v, en dibuja().
   · Aquí no hay ojos, letras ni logo: lo tallado llega en un lienzo (cara) que la página copia de la cara oficial de la roca. La hora del
     día tampoco se decide aquí: llega en v, de la fase de Alma (Decisión 035).
   · LA CADENA DE IMAGEN (dibuja(v, esc, o), con o.imagen mayor que 0; sin eso todo se dibuja como siempre): la luz de ambiente del cielo propio (con sus nubes),
     la plantilla de luz, la sombra de contacto, el aire, los reflejos del cuarto de verdad, el brillo de superficie real también en paredes y piso,
     la curva de tono de cine, el resplandor, el suavizado en el tiempo y el desenfoque por velocidad. Va por niveles (alto, medio, bajo); en calma,
     nada deja estela. Cada pieza está marcada con CINE.
     Decisión 252 (docs/decisiones/252-imagen-de-cine.md) */
var AlmaMotorCubo=cv=>{
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'});if(!gl)return null;
const MAX=12;
/* LA CURVA DE TONO DE CINE, una sola para el cuarto, el gel y Alma: el mismo hombro de siempre (lo muy claro no se quema), más contraste, sombras apenas frías y
   luces apenas tibias, las esquinas un poco más oscuras y grano fino. sale(): directo a la pantalla, o sin revelar hacia la cadena de imagen. */
const CURVA=`float tr(){return fract(52.9829189*fract(dot(gl_FragCoord.xy+Ci.z,vec2(.06711056,.00583715))))-.5;}
vec3 cine(vec3 c){float k=Ci.x;vec2 q=gl_FragCoord.xy/R-.5;c*=(1.03+.12*k)*(1.-k*.22*smoothstep(.42,1.1,dot(q,q)*2.2));c=c/(1.+max(max(c.r,max(c.g,c.b))-.70,0.)*.66);c=pow(max(c,0.),vec3(1./2.2));
 c=mix(c,c*c*(3.-2.*c),.10+.16*k);float l=dot(c,vec3(.3,.59,.11));c+=k*.03*(l-.42)*vec3(1.,.2,-.9);return mix(vec3(l),c,1.+.08*k)+tr()*(1.+2.*k)/255.;}
vec3 sale(vec3 c){return Ci.y>.5?pow(max(c,0.)*.5,vec3(1./2.2))+tr()/255.:cine(c);}`;
/* V: tangente x, tangente y, tamaño de un punto. Al: Alma y su radio. Es: cuánto se estira. Lu: su luz de adentro. P y F: las piezas de gel. */
const COMUN=`#version 300 es
precision highp float;precision highp int;
uniform vec2 R;uniform vec4 V,Al,Lu;uniform vec3 ojo,S,L;uniform mat3 M;uniform vec3 G[5];uniform float dia,Es;uniform int n;uniform vec4 P[${MAX}],F[${MAX}];uniform sampler2D grano;out vec4 o;
vec3 li(vec3 c){return pow(c,vec3(2.2));}
vec3 cielo(float y){float t=clamp(y,0.,1.)*4.;int i=int(min(t,3.));return mix(G[i],G[i+1],t-float(i));}
#ifdef CINE
uniform vec4 Go;uniform vec3 Ci;uniform vec2 Ji,Nu;uniform sampler2D atras;/* Go: la plantilla (cuál, giro, fuerza, vaivén). Ci: cuánto cine (0 a 1), a dónde sale (0 pantalla · 1 cadena · 2 lo de atrás del gel), grano. Ji: el corrimiento del cuadro */
/* LA PLANTILLA DE LUZ: una figura delante del sol que deja su sombra con dibujo sobre todo. 0 ventana de cuadros · 1 persiana · 2 hojas. Borde suave siempre. */
float pla(vec3 p){if(Go.z<=0.)return 1.;vec3 tx=normalize(vec3(L.z,0.,-L.x)),ty=cross(L,tx);vec3 e0=p-vec3(0.,1.3,-S.z);vec2 u=vec2(dot(e0,tx),dot(e0,ty));float c=cos(Go.y),s=sin(Go.y),g=1.,b=.045;u=mat2(c,s,-s,c)*u;
 if(Go.x<.5){vec2 a=abs(u);g=smoothstep(0.,b,.70-a.x)*smoothstep(0.,b,.93-a.y)*smoothstep(.028,.028+b,abs(fract(u.x/.70+.5)-.5)*.70)*smoothstep(.028,.028+b,abs(fract((u.y+.93)/.62+.5)-.5)*.62);}
 else if(Go.x<1.5)g=smoothstep(.17,.33,abs(fract(u.y/.21)-.5));
 else for(int i=0;i<3;i++){float f=float(i),a=-.12-.44*f+.05*sin(Go.w+f*2.1),n=1.15-.14*f;vec2 q=u-vec2(-.98+.17*f,-.42+.50*f);q=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));float e=q.x/n,y=abs(q.y),w=.30*n*pow(max(sin(3.1416*clamp(e,0.,1.)),0.),.7),d0=.26*(1.-.75*y/max(w,1e-3));
  g*=1.-smoothstep(0.,.06,e)*smoothstep(1.,.94,e)*max(smoothstep(.03,.014,y),smoothstep(w,w-b,y)*smoothstep(d0+.08,d0,abs(fract((q.x-y*.6)*8./n)-.5)));}
 return mix(1.-Go.z,1.+.12*Go.z,g);}
/* LAS NUBES del cielo propio: suaves, hechas con una fórmula (ondas que se doblan unas a otras), sin dibujo de nadie. Nu: cuánta nube (de 0 a 1) y su deriva.
   u: por dónde se mira el cielo. Devuelve de 0 (cielo limpio) a 1 (nube). De ellas salen la sombra que pasa despacio sobre el sol y lo que Alma refleja del cielo. */
float nub(vec2 u){if(Nu.x<=0.)return 0.;u=u*1.3+vec2(Nu.y,Nu.y*.37);u+=.55*sin(u.yx*1.9+vec2(1.7,4.1));float m=.5+.25*sin(u.x)*sin(u.y)+.15*sin(u.x*2.3+1.3)*sin(u.y*2.1+.7)+.10*sin(u.x*4.7+2.1)*sin(u.y*4.3+4.2);return smoothstep(.78-Nu.x,1.22-Nu.x,m+.5*Nu.x);}
/* el brillo de una superficie real (GGX), el mismo de la piedra de Alma, para las paredes y el piso */
float ggx(vec3 n,vec3 v,vec3 l,float ru){float a2=ru*ru*ru*ru,dn=max(dot(n,l),0.),nm=max(dot(n,v),.05);vec3 h=normalize(l+v);float nh=max(dot(n,h),0.),q=nh*nh*(a2-1.)+1.;return dn*min(a2/(3.1416*q*q)*.5/mix(2.*max(dn,.02)*nm,max(dn,.02)+nm,ru*ru)*(.04+.96*pow(1.-max(dot(v,h),0.),5.)),2.2);}
#endif
float SG;/* las sombras: Alma y el gel. x = sol que llega, y = cielo que se ve, z = luz que da Alma */
vec3 almas(vec3 p,vec3 m,bool yo){float s=1.,a=1.,g=0.;SG=0.;if(!yo&&Al.w>0.){vec3 d=Al.xyz-p;float l2=dot(d,d),l=sqrt(l2),b=dot(d,L),r=Al.w*Es;if(b>0.){float w=.05+b*.15,e=length(d-L*b);s*=.18+.82*smoothstep(r-w,r+w*1.2,e);}float c=dot(m,d)/l,k=min(1.,r*r/l2);a*=1.-clamp(c*.75+.25,0.,1.)*k*.78;g+=Lu.x*max(c*.8+.2,0.)*k;
#ifdef CINE
  a*=1.-Ci.x*.5*exp(-max(l-r,0.)/(r*.2))*clamp(c,0.,1.);/* la sombra de contacto: se cierra donde casi se tocan */
#endif
 }
 for(int i=0;i<n;i++){float r=P[i].w;if(r<.004)continue;vec3 d=P[i].xyz-p;float b=dot(d,L);vec3 e=d-L*b;d.xy-=clamp(d.xy,-F[i].xy,F[i].xy);float l2=dot(d,d),se=length(vec3(max(abs(e.xy)-F[i].xy,0.),e.z));
  if(b>0.){float w=.02+b*.09,q=1.-smoothstep(r-w,r+w*1.25,se);s*=1.-.36*q;SG+=q*smoothstep(r*1.05,r*.35,se)*.30;}
  float c=dot(m,d)/sqrt(l2),k=min(1.,r*r/l2);a*=1.-clamp(c*.75+.25,0.,1.)*k*.30;
#ifdef CINE
  a*=1.-Ci.x*.42*exp(-max(sqrt(l2)-r,0.)/(r*.3))*clamp(c,0.,1.);
#endif
 }
#ifdef CINE
 s*=yo?mix(1.,pla(p),.6):pla(p);/* sobre Alma, más leve: su cara se sigue leyendo */
 s*=1.-.30*Ci.x*nub((p.xz+L.xz*(3.-p.y)/max(L.y,.25))*.9);/* la sombra de las nubes: suave y grande, pasa despacio */
#endif
 return vec3(s*(1.+SG),a,g);}
/* El grano de la piedra y del yeso: pendiente, vetas y poros, a tres caras y siempre con el detalle justo para la pantalla. */
vec4 gr(vec2 u,float l){return textureLod(grano,u,l);}
vec3 tri(vec3 p,vec3 m,float k,float px,out vec2 vp){vec3 w=pow(abs(m),vec3(6.));w/=w.x+w.y+w.z;float l=max(log2(px*k*1024.),0.);vec4 a=gr(p.yz*k,l),b=gr(p.zx*k+.37,l),c=gr(p.xy*k+.71,l);vp=a.zw*w.x+b.zw*w.y+c.zw*w.z;vec2 A=(a.xy-.5)*w.x,B=(b.xy-.5)*w.y,C=(c.xy-.5)*w.z;return vec3(B.y+C.x,A.x+C.y,A.y+B.x);}
float mundoY(vec3 p){return clamp((p.y-ojo.y)/((ojo.z-p.z)*V.y)*.5+.5,0.,1.);}
vec3 alb(vec2 vp){return mix(vec3(.775,.725,.665),vec3(.925,.905,.875),smoothstep(.28,.70,vp.x))*(1.-.10*vp.y);}
vec3 revela(vec3 c){c*=1.03;c=c/(1.+max(max(c.r,max(c.g,c.b))-.70,0.)*.66);c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.10);return c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}
#ifdef CINE
${CURVA}
#endif
`;
/* EL CUARTO va en tres pasos, para que sea nítido y casi no cueste: 1) FS, lo que no se mueve (paredes, piso, grano, la luz que llega a cada lugar): se
   dibuja con todos sus puntos y se GUARDA hasta que cambie la hora, el tamaño o la cámara; 2) FD, lo que Alma y el gel le hacen (sombras, luz de Alma,
   reflejos): es suave, va con pocos puntos en cada cuadro; 3) FC los junta. Antes se dibujaba todo entero en cada cuadro y, en cuanto el aparato no
   alcanzaba, había que bajar los puntos y se veía borroso. */
const CAJA=`vec3 lo,hi,p,m,pl,d;float t,me,rin;bool piso;vec3 t3;
void caja(vec2 uv){vec2 s=uv*2.-1.;d=normalize(M*vec3(s.x*V.x,s.y*V.y,-1.));lo=vec3(-S.x,0.,-S.z);hi=vec3(S.x,S.y,9.);t3=max((lo-ojo)/d,(hi-ojo)/d);t=min(t3.x,min(t3.y,t3.z));p=ojo+d*t;vec3 a=p-lo,b=hi-p;m=t==t3.x?vec3(-sign(d.x),0.,0.):t==t3.y?vec3(0.,-sign(d.y),0.):vec3(0.,0.,1.);pl=m;piso=t==t3.y&&d.y<0.;
 vec3 g=exp(-a/.10)-exp(-b/.10);m=normalize(mix(m,normalize(g+vec3(0.,0.,1e-4)),.7));vec3 e=min(a,b);float ma=max(e.x,max(e.y,e.z)),mi=min(e.x,min(e.y,e.z));me=e.x+e.y+e.z-ma-mi;rin=1.-.36*exp(-me*2.8)-.26*exp(-me*13.);}
vec4 graba(vec3 c,float a){return vec4(pow(max(c,0.),vec3(1./2.2))+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,a);}`;
const FS=COMUN.replace('out vec4 o;','layout(location=0) out vec4 o;layout(location=1) out vec4 o2;')+CAJA+`void main(){vec2 uv=gl_FragCoord.xy/R;caja(uv);
 vec2 pu=t==t3.x?p.yz:t==t3.y?p.zx:p.xy;float lw=log2(V.z*t*1024.);vec4 w1=gr(pu*.42,max(lw-1.25,0.)),w2=gr(pu*1.9+.37,max(lw+.93,0.));vec2 v1=w1.zw,v2=w2.zw,hu=(w1.xy-.5)*.55+(w2.xy-.5)*.30;vec3 h=t==t3.x?vec3(0.,hu):t==t3.y?vec3(hu.y,0.,hu.x):vec3(hu,0.);vec3 mm=normalize(m-h*(piso?.10:.24));
 vec3 c=li(cielo(1.-uv.y))*(1.+.13*(v1.x-.5)-.05*v2.y);float so=max(dot(mm,L),0.),fr=0.;
 vec3 am=c*vec3(.60+.12*mm.y)*mix(.92,1.,dia)*rin+c*exp(-me*42.)*.14,sol=c*mix(vec3(.62,.74,1.)*.62,vec3(1.,.92,.80)*.98,smoothstep(.1,.5,dia))*so*rin;
 if(piso){vec3 q=reflect(d,pl);fr=(.05+.60*pow(1.-max(dot(-d,pl),0.),4.))*(.9-.25*v2.y);
#ifndef CINE
  sol+=vec3(1.,.90,.74)*dia*pow(max(dot(q,L),0.),60.)*.30;
#endif
 }
#ifdef CINE
 {/* la luz de ambiente sale del cielo propio: de arriba el cielo alto, del lado del sol el horizonte, de abajo lo que rebota el piso */
  vec3 ar=li(cielo(.05)),ho=li(cielo(.62)),ab=li(cielo(.92))*(.6+.5*dia);ar=mix(ar,ho*1.2+.05*dia,Nu.x*.5);/* con nubes, el cielo alto se aclara hacia el color del horizonte */float la=(1.-abs(mm.y))*dot(mm,normalize(vec3(L.x,0.,L.z)+1e-4)),nv=max(dot(-d,pl),0.);vec3 ib=mix(ab,ar,smoothstep(-1.,1.,mm.y))+ho*(1.-abs(mm.y))*.45+ho*la*.4;
  am*=mix(vec3(1.),mix(vec3(1.),ib/max(dot(ib,vec3(.3333)),1e-3),.3)*(.92+.10*mm.y+.16*la),Ci.x*.8);
  /* paredes de yeso (ásperas) y piso pulido (su aspereza sale del grano), con el reflejo que le toca a cada ángulo */
  if(piso)fr=(.04+.96*pow(1.-nv,5.))*(.95-.3*v2.y);sol+=mix(vec3(.62,.74,1.)*.62,vec3(1.,.92,.80),smoothstep(.1,.5,dia))*ggx(piso?mm:m,-d,L,piso?.15+.22*v2.y:.78)*rin*.45*(.4+.6*Ci.x);
  /* el aire: lo lejano se va al color del horizonte */
  float ai=(1.-exp(-max(t-4.1,0.)*.6))*Ci.x*.34;am=mix(am,ho*(.26+.22*dia),ai);sol*=1.-ai*.4;}
#endif
 o=graba(am,fr);o2=graba(sol,rin);}`;
const FD=COMUN.replace('out vec4 o;','layout(location=0) out vec4 o;layout(location=1) out vec4 o2;')+CAJA+`void main(){vec2 uv=gl_FragCoord.xy/R;float ry=1.;
#ifdef CINE
 uv+=Ji/R;
#endif
 caja(uv);vec3 k=almas(p,m,false),re=vec3(0.);
 if(d.y<-.02){/* el piso pulido: refleja a Alma, al gel y al cuarto. Se calcula también detrás de las paredes: así el borde no sale con dientes */
  p=clamp(ojo-d*ojo.y/d.y,lo,hi);vec3 q=vec3(d.x,-d.y,d.z);vec3 w=(hi*step(0.,q)+lo*step(q,vec3(0.))-p)/q;float tw=min(w.x,min(w.y,w.z));re=li(cielo(1.-mundoY(p+q*tw)))*(.80+.12*dia);
#ifdef CINE
  {/* el piso refleja el cuarto de verdad (con su sol, sus sombras y su plantilla): lo ya dibujado, visto desde el punto reflejado; más lejos, más borroso */
   vec3 sc=(p+q*tw-ojo)*M;re=li(textureLod(atras,sc.xy/(-sc.z*V.xy)*.5+.5,1.+tw*1.2).rgb)*.94;}
#endif
  vec3 A=Al.xyz-p;float bb=dot(A,q),hh=length(A-q*bb),W=.03+bb*.09,ca=smoothstep(Al.w+W,Al.w-W,hh);if(bb>0.&&Al.w>0.){vec3 nn=normalize(p+q*(bb-sqrt(max(0.,Al.w*Al.w-hh*hh)))-Al.xyz);re=mix(re,vec3(.86,.83,.79)*(.30+.12*nn.y+.62*dia*smoothstep(-.35,1.,dot(nn,L)))+vec3(1.,.70,.42)*Lu.x*.5,ca);}
  for(int i=0;i<n;i++){vec3 D=P[i].xyz-p;float b2=dot(D,q);if(b2<0.)continue;vec3 E=D-q*b2;float s2=length(vec3(max(abs(E.xy)-F[i].xy,0.),E.z)),W2=.03+b2*.09;re+=.10*(.3+.7*dia)*smoothstep(P[i].w+W2,P[i].w-W2,s2);}}
 /* la luz de Alma en el aire, alrededor de ella */
 float ai=0.;if(Al.w>0.){vec3 A=Al.xyz-ojo;float h=length(A-d*dot(A,d));ai=Lu.x*exp(-max(0.,h-Al.w)/Al.w*2.2);}
#ifdef CINE
 /* los rayos en el aire: cuánta luz de la plantilla cruza la mirada antes de llegar a la pared */
 if(Lu.y>0.){ry=0.;for(int i=0;i<8;i++)ry+=pla(ojo+d*mix(2.4,t,(float(i)+.5)/8.));ry=clamp((ry/8.-1.+Go.z)/(Go.z*1.12),0.,1.);}
#endif
 o=graba(re,ry);o2=vec4(k.x/1.5,k.y,sqrt(clamp(k.z,0.,1.)),clamp(ai,0.,1.));}`;
const FC=`#version 300 es
precision highp float;precision highp int;
uniform vec2 R;uniform float dia;uniform sampler2D q0,q1,m0,m1;out vec4 o;
#ifdef CINE
uniform vec3 Ci;uniform float ra;
${CURVA}
#endif
vec3 li(vec3 c){return pow(c,vec3(2.2));}
void main(){vec2 uv=gl_FragCoord.xy/R;vec4 a=texture(q0,uv),b=texture(q1,uv),r=texture(m0,uv),k=texture(m1,uv);vec3 A=li(a.rgb),B=li(b.rgb);float z=k.z*k.z;
 vec3 c=(A+B*k.x*1.5)*k.y;c+=(A*1.25+.05*b.a)*vec3(1.,.66,.40)*z*mix(1.7,1.,smoothstep(.1,.5,dia));c=mix(c,li(r.rgb),a.a);c+=vec3(1.,.66,.42)*k.w*mix(.075,.0,smoothstep(.1,.5,dia));
#ifdef CINE
 c+=mix(vec3(.45,.56,.9)*.45,vec3(1.,.90,.72),smoothstep(.1,.5,dia))*(r.a-.5)*ra;if(Ci.y<1.5){o=vec4(sale(c),1.);return;}
#endif
 c*=1.03;c=c/(1.+max(max(c.r,max(c.g,c.b))-.70,0.)*.66);c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.10);o=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);}`;

/* ——— ALMA ——— La roca de siempre (js/sa-nav.js) manda: aquí solo se le da volumen. Llega su centro (B, en puntos), la matriz (I) que
   deshace su tamaño, giro y aplastado de ese cuadro, y sus ejes (Aq): la piedra queda debajo de su halo y su astro, punto por punto. */
const FA=COMUN+`uniform vec3 B,Te;uniform vec4 I;uniform mat3 Aq;uniform float alfa;uniform sampler2D cara;
/* Lo tallado: D es cuánto se hunde. El borde se redondea, la pared da sombra y el fondo recibe menos luz. */
float hun(vec2 u,float l){return textureLod(cara,u,l).a;}
vec3 roca(vec3 l,vec3 m,vec3 p,vec3 d,float px){float nv=max(dot(m,-d),0.);
 vec2 v1,v2,v3;vec3 h=tri(l,l,.17,px,v1)*.17+tri(l+3.1,l,.62,px,v2)*.12+tri(l+7.7,l,2.3,px,v3)*.10;float D=0.,sh=1.,ao=1.,tin=0.;vec3 Ll=L*Aq;
 if(l.z>.05){float es=50./88.;vec2 u=vec2(.5+l.x*es,.5-l.y*es);float pe=px*es*1024./max(l.z,.35),lv=max(log2(pe),0.),lb=max(lv,2.1),q=exp2(lb)/1024.*.75,w=smoothstep(.05,.3,l.z);
  /* se ve hundido: la mirada entra un poco antes de tocar el fondo */
  vec3 vl=d*Aq;float ho=.020;D=hun(u,lb);u+=vec2(vl.x,-vl.y)/max(-vl.z,.35)*ho*D*es;
  D=hun(u,lb);vec2 gD=vec2(hun(u+vec2(q,0.),lb)-hun(u-vec2(q,0.),lb),hun(u-vec2(0.,q),lb)-hun(u+vec2(0.,q),lb))/(2.*q)*es;h-=vec3(gD*ho*1.15,0.)*w;
  vec2 pa=vec2(Ll.x,-Ll.y)/max(Ll.z,.30)*ho*es*1.25;for(int i=1;i<=5;i++){float f=float(i)/5.;sh=min(sh,1.-clamp((D-hun(u+pa*f,lb*.8)-f*.62)*2.6,0.,1.));}
  float bl=hun(u,4.6);tin=hun(u,lv)*w;ao=1.-D*w*(.20+.34*(1.-bl));sh=mix(1.,mix(sh,.62+.38*sh,smoothstep(.10,.45,bl)),w);tin*=1.+.75*smoothstep(.10,.45,bl);}
 vec3 mm=normalize(m-Aq*h*.55);vec3 al=alb(vec2(v1.x*.62+v2.x*.38,v3.y));float ve=abs(v1.x*.7+v2.x*.3-.5);float v4=abs(v2.x*.6+v1.y*.1+v3.x*.1-.42);al=mix(al,al*vec3(.80,.70,.58),smoothstep(.05,.0,ve)*.42+smoothstep(.03,.0,v4)*.20);al*=1.-tin*.36;
 vec3 k=almas(p,m,true);k.x*=sh;k.y*=ao;float nl=dot(mm,L),dn=max(nl,0.);
 vec3 ar=li(cielo(.05)),ab=li(cielo(.86)),fo=li(cielo(.5));float cer=clamp(p.y/(Al.w*2.4),0.,1.);
 vec3 am=mix(ab*mix(.45,1.05,cer),mix(ar,fo,.35)+.11*dia,smoothstep(-.95,.95,mm.y))*mix(.75,1.,smoothstep(.1,.5,dia));vec3 sol=mix(vec3(.72,.82,1.)*.80,vec3(1.,.925,.80)*1.02,smoothstep(.1,.5,dia));
 /* el alabastro deja pasar luz: en la orilla de la sombra se pone tibio */
 float pas=smoothstep(-.38,.22,nl)*(1.-smoothstep(.0,.55,nl));vec3 x=al*(am*.66*k.y+sol*(dn*(.94+.06*nl))*k.x+sol*vec3(1.,.60,.38)*pas*.15*mix(.5,1.,k.x));
 /* brillo de piedra pulida, con las medidas de una superficie real (GGX) */
 float ru=clamp(.33+.26*v3.y-.14*(v2.x-.5),.20,.7),a2=ru*ru*ru*ru;vec3 hv=normalize(L-d);float nh=max(dot(mm,hv),0.),vh=max(dot(-d,hv),0.),nm=max(dot(mm,-d),.05),q=nh*nh*(a2-1.)+1.;float ds=a2/(3.1416*q*q),gg=.5/mix(2.*max(dn,.02)*nm,max(dn,.02)+nm,ru*ru),fr=.045+.955*pow(1.-vh,5.);x+=sol*dn*k.x*min(ds*gg*fr,2.2)*1.25;
 vec3 rf=reflect(d,mm);float fe=.045+(.75-.45*ru)*pow(1.-nm,5.);vec3 en=mix(ab,mix(fo,ar,smoothstep(.2,1.,rf.y)),smoothstep(-.35,.25,rf.y));float ven=smoothstep(.55,.80,dot(rf,normalize(L+vec3(.1,.5,.1))));
#ifdef CINE
 en=mix(en,fo*1.25+.06*dia,.6*Ci.x*smoothstep(0.,.3,rf.y)*nub(rf.xz/(max(rf.y,0.)+.3)*1.6));/* las nubes del cielo propio, en lo que Alma refleja */
#endif
x+=(en*1.05+sol*ven*.9)*fe*k.y;
 x+=al*vec3(1.,.66,.42)*k.z*.9;/* su brillo interno, el oficial: núcleo blanco cálido y tinte; la fuerza y el color los da rocaBrillo */
 x+=mix(Te*vec3(1.,.86,.68),vec3(1.,.80,.54),pow(nv,2.)*.6)*Lu.x*(.26+.66*pow(nv,1.4))*(.90+.20*smoothstep(.2,.8,v1.x))*(.34+.66*smoothstep(-.25,.85,nl))*(1.-.62*tin);return x;}
void main(){vec2 e=mat2(I.xy,I.zw)*(gl_FragCoord.xy-B.xy);float h=length(e),a=clamp((1.022-h)/max(fwidth(h),1e-4)+.5,0.,1.)*alfa;if(a<=0.){o=vec4(0.);return;}
 e*=min(1.,.9995/max(h,1e-4));vec3 l=vec3(e,sqrt(max(0.,1.-dot(e,e))));vec2 q=(gl_FragCoord.xy-B.xy)/B.z;vec3 m=M*normalize(vec3(l.xy*mat2(I.xy,I.zw)*B.z,l.z)),p=Al.xyz+M*vec3(q,l.z)*Al.w;
#ifdef CINE
 o=vec4(sale(roca(l,m,p,normalize(p-ojo),1./B.z)),1.)*a;
#else
 o=vec4(revela(roca(l,m,p,normalize(p-ojo),1./B.z)),1.)*a;
#endif
}`;
/* El grano se hornea una vez al abrir: ruido propio que se repite sin costura. xy = pendiente, z = nubes y vetas, w = poros. */
const FN=`#version 300 es
precision highp float;out vec4 o;
vec2 az(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453)*2.-1.;}
float ru(vec2 p,float k){p*=k;vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);float a=dot(az(mod(i,k)),f),b=dot(az(mod(i+vec2(1,0),k)),f-vec2(1,0)),c=dot(az(mod(i+vec2(0,1),k)),f-vec2(0,1)),d=dot(az(mod(i+1.,k)),f-1.);return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float po(vec2 p,float k){p*=k;vec2 i=floor(p),f=fract(p);float m=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),h=az(mod(i+g,k))*.5+.5;float r=.10+.30*fract(h.x*7.3+h.y*3.1);m=min(m,length(g+h-f)/r);}return smoothstep(1.,.25,m);}
float al(vec2 p){float h=0.,a=1.;for(float k=6.;k<800.;k*=2.){h+=ru(p,k)*a;a*=.60;}return h-.55*po(p,38.)*.35-.30*po(p+.13,90.)*.35;}
void main(){vec2 p=gl_FragCoord.xy/1024.;float e=1./1024.;vec2 g=vec2(al(p+vec2(e,0))-al(p-vec2(e,0)),al(p+vec2(0,e))-al(p-vec2(0,e)))/(2.*e);
 vec2 q=p+vec2(ru(p,4.),ru(p+.5,4.))*.10;float v=ru(q,3.)*.9+ru(q,7.)*.55+ru(q,15.)*.30+ru(q,31.)*.16;o=vec4(clamp(g*.016+.5,0.,1.),clamp(v*.62+.5,0.,1.),max(po(p,38.),po(p+.13,90.)*.7));}`;

/* ——— EL GEL ——— Vidrio líquido esmerilado y blando, como un juguete que se aprieta. Cada pieza es una almohadilla con los
   bordes redondos; el dedo la hunde (H), la estira como goma (J) y al soltarla tiembla (O, S). Lo de atrás se ve a través:
   doblado por la curva y borroso. Los íconos van adentro y se deforman con ella. */
const FG=`#version 300 es
precision highp float;precision highp int;
uniform vec2 R,Z,J,O;uniform vec4 V,A,B,H,T,I;uniform vec3 ojo,L,S,Se,An;uniform mat3 M;uniform float dia,luz,ti,fe;uniform sampler2D atras,hoja;out vec4 o;
#ifdef CINE
uniform vec3 Ci;
${CURVA}
#endif
/* A: centro y radio. B: medio largo, medio alto, aplastado, grosor del ícono. H: dedo x, y, alcance, cuánto hunde. Z: giro. Se: píldora x, medio ancho, fuerza. */
vec3 suelta(vec3 p){p/=S;float w=exp(-dot(p.xy-H.xy,p.xy-H.xy)/(H.z*H.z));p.xy-=J*w;p.y+=O.x*sin(p.x*5.5/A.w*.35+O.y)*(B.x>B.y?1.:.35);p.x+=O.x*sin(p.y*5.5/A.w*.35+O.y*1.1)*(B.y>B.x?1.:.35);return p;}
float forma(vec3 q){vec3 p=suelta(q);float w=exp(-dot(p.xy-H.xy,p.xy-H.xy)/(H.z*H.z*.55)),z=A.w*B.z;p.z+=H.w*w*smoothstep(-.6*z,.6*z,p.z);
 vec2 e=p.xy-clamp(p.xy,-B.xy,B.xy),se=B.x>=B.y?vec2(p.x-Se.x,p.y):vec2(p.y-Se.x,p.x);float b=Se.z*(1.-smoothstep(Se.y*.55,Se.y+A.w*.9,abs(se.x)));
 float f=B.z*(1.+.16*b);return(length(vec3(e,p.z/f))-A.w*(1.+.035*b))*min(f,1.)*min(S.x,min(S.y,S.z));}
vec3 lej(vec2 u,float l){vec3 c=vec3(0.);float e=exp2(l)*.62;for(int i=0;i<4;i++){vec2 g=vec2(i<2?1.:-1.,i==0||i==3?1.:-1.)*vec2(.42,.78);if((i&1)==1)g=g.yx;c+=textureLod(atras,u+g*e/R,max(l-fe,0.)).rgb;}return c/4.;}
void main(){vec2 uv=gl_FragCoord.xy/R,s=uv*2.-1.;vec3 d=normalize(M*vec3(s.x*V.x,s.y*V.y,-1.));mat3 G=mat3(vec3(cos(An.y),0.,-sin(An.y)),vec3(sin(An.x)*sin(An.y),cos(An.x),sin(An.x)*cos(An.y)),vec3(cos(An.x)*sin(An.y),-sin(An.x),cos(An.x)*cos(An.y)));
 vec3 a=(ojo-A.xyz)*G,b=d*G;float zz=A.w*B.z*1.9,t0=(a.z-zz)/-b.z,t=t0,fin=(a.z+zz)/-b.z,mi=1e9,tm=t;bool si=false;float px=V.z*t0;
 for(int i=0;i<30;i++){float k=forma(a+b*t);if(k<mi){mi=k;tm=t;}if(k<px*.18){si=true;break;}t+=k*.92;if(t>fin)break;}
 float al=si?1.:clamp(1.-mi/px,0.,1.);if(al<=0.){o=vec4(0.);return;}t=si?t:tm;vec3 p=a+b*t;vec2 e=vec2(1.,-1.)*A.w*.02;
 vec3 n=normalize(e.xyy*forma(p+e.xyy)+e.yyx*forma(p+e.yyx)+e.yxy*forma(p+e.yxy)+e.xxx*forma(p+e.xxx));float nv=clamp(dot(n,-b),0.,1.),bo=1.-nv;vec3 nw=G*n,l=L*G;
 /* lo de atrás, doblado hacia adentro en los bordes, y esmerilado */
 vec2 cu=n.xy*pow(bo,1.35)*A.w/(V.z*t)*1.25;float lv=log2(max(A.w/(V.z*t),2.))-1.75;
 vec3 r=pow(lej(uv-cu/R,lv),vec3(2.2));
 float gru=pow(nv,.8);vec3 le=mix(vec3(.50,.54,.66),vec3(.97,.97,.98),smoothstep(0.,.6,dia))*mix(.34,1.,smoothstep(0.,.5,dia));vec3 ma=T.rgb;
 vec3 x=r*mix(vec3(1.),ma,T.a*.85)*1.06;x=mix(x,le*ma*(.62+.30*n.y+.18*max(dot(n,l),0.)),mix(.30,.58,gru)*mix(.72,1.,smoothstep(0.,.5,dia))+T.a*.14);
 /* la luz entra por un lado y se junta en el otro, como en la gelatina */
 float pas=pow(clamp(dot(n.xy,-normalize(l.xy+1e-4))*bo*1.5,0.,1.),1.6);x+=mix(vec3(1.,.95,.88),ma,T.a)*pas*(.10+.62*dia);
 x+=mix(vec3(1.),ma,T.a*.8)*vec3(.92,.90,1.)*luz*(.07+.26*pow(nv,1.5));
 /* píldora: el gel se aclara donde estás */
 vec3 su=suelta(p);vec2 pi=B.x>=B.y?vec2(su.x-Se.x,su.y):vec2(su.y-Se.x,su.x);float dp=length(vec2(max(abs(pi.x)-Se.y,0.),pi.y))-A.w*.80;x+=Se.z*(.015+.195*smoothstep(0.,.6,dia))*smoothstep(A.w*.10,-A.w*.10,dp);
 /* mojado: ventana de luz arriba, punto del sol y borde claro */
 vec3 h=normalize(l-b);float an=max(dot(n,h),0.);float ven=smoothstep(.42,.62,n.y)*smoothstep(.93,.72,n.y)*smoothstep(.05,.35,n.z);
 x+=vec3(1.)*(ven*.20+pow(an,140.)*.9*(B.x+B.y>A.w?.45:1.)+pow(an,14.)*.09*smoothstep(0.,.5,dia))*(.46+.54*dia);x+=mix(le,vec3(1.),.4)*pow(bo,3.2)*.55;x*=1.-.20*smoothstep(.35,.0,nv)*smoothstep(.2,-.7,n.y);
 /* íconos adentro, a media profundidad */
 vec2 lc=p.xy-p.z*a.xy/a.z*.85;vec3 q=suelta(vec3(lc,p.z));vec2 u=q.xy/(B.xy+A.w)*.5+.5;u.y=1.-u.y;float m=texture(hoja,u).a*step(abs(u.x-.5),.5)*step(abs(u.y-.5),.5),mb=textureLod(hoja,u-vec2(-.0,.03)*A.w/(B.xy+A.w),2.).a;
 /* la tinta llega decidida (oscura o clara); alrededor del trazo el gel se aclara o se oscurece un poco, y se lee a toda hora */
 float cl=step(.5,I.w),ap=clamp((I.w-cl)*2.5,0.,1.);if(cl>.5)x*=mix(.72,.43,ap);
#ifdef CINE
 if(cl>.5){float yx=dot(x,vec3(.3,.59,.11));x*=min(1.,(.12+max(yx-.12,0.)*.25)/max(yx,1e-3));}/* con la cadena, lo de atrás del gel se ve más claro (el piso refleja el cuarto de verdad): con tinta clara, el gel no pasa de un techo suave, para que lo escrito se lea igual que siempre; donde ya era oscuro no cambia */
#endif
 float ha=clamp(mb*1.5+textureLod(hoja,u,3.6).a*1.2,0.,1.);x=cl>.5?mix(x,x*mix(.20,.12,ap),ha*mix(.86,.92,ap)):mix(x,min(x*mix(1.55,1.8,ap)+mix(.16,.36,ap),vec3(1.)),ha*mix(.85,.95,ap));x=mix(x,I.rgb,m*.96);
#ifdef CINE
 o=vec4(sale(x),1.)*al;
#else
 x=x/(1.+max(max(x.r,max(x.g,x.b))-.80,0.)*.55);x=pow(max(x,0.),vec3(1./2.2));o=vec4(x,1.)*al;
#endif
}`;
/* ——— LA CADENA DE IMAGEN ——— cuatro pasos, solo en los niveles medio y alto; el único con todos los puntos es el final. FL: lo más claro de la escena. FR: eso mismo,
   borroso y chico (el resplandor): así el final lo lee de un solo toque. FT: el suavizado en el tiempo de lo que se mueve (cada cuadro se dibuja corrido un poquito y se
   junta con los anteriores; lo viejo se recorta a lo que hay ahora, para no dejar estela). FP: el final: el desenfoque por velocidad de Alma (lo único que viaja), el
   resplandor y la curva de cine. EL RESPLANDOR NO TOCA EL GEL: ni sale de él ni cae sobre él (lo escrito se lee igual); el gel deja su marca en la cuarta
   cuenta de la escena (0 donde hay gel) y de ahí lo saben FL y FP. */
const FL=`#version 300 es
precision highp float;
uniform vec2 R;uniform float um;uniform sampler2D es;out vec4 o;
void main(){vec2 uv=gl_FragCoord.xy/R,e=.5/R;vec3 c=vec3(0.);for(int i=0;i<4;i++){vec4 t=texture(es,uv+e*vec2(i<2?1.:-1.,(i&1)==0?1.:-1.));c+=pow(t.rgb,vec3(2.2))*.5*t.a;}o=vec4(pow(c*smoothstep(um,um+.45,max(c.r,max(c.g,c.b)))*.5,vec3(1./2.2)),1.);}`;
const FT=`#version 300 es
precision highp float;
uniform vec2 R,Ji;uniform float pe;uniform sampler2D m0,m1,h0,h1;layout(location=0) out vec4 o;layout(location=1) out vec4 o2;
void main(){vec2 uv=gl_FragCoord.xy/R,u=uv-Ji/R;vec4 a=texture(m0,u),b=texture(m1,u),lo=a,hi=a,l2=b,h2=b;for(int i=0;i<4;i++){vec2 g=vec2(i<2?1.:-1.,(i&1)==0?1.:-1.)/R;vec4 x=texture(m0,u+g),y=texture(m1,u+g);lo=min(lo,x);hi=max(hi,x);l2=min(l2,y);h2=max(h2,y);}
 o=mix(clamp(texture(h0,uv),lo,hi),a,pe);o2=mix(clamp(texture(h1,uv),l2,h2),b,pe);}`;
const FR=`#version 300 es
precision highp float;
uniform vec2 R,Rb;uniform sampler2D bl;out vec4 o;
vec3 lej(vec2 u,float l){vec3 c=vec3(0.);float e=exp2(l)*.62;for(int i=0;i<4;i++){vec2 g=vec2(i<2?1.:-1.,i==0||i==3?1.:-1.)*vec2(.42,.78);if((i&1)==1)g=g.yx;c+=pow(textureLod(bl,u+g*e/Rb,l).rgb,vec3(2.2));}return c/4.;}
void main(){vec2 uv=gl_FragCoord.xy/R;o=vec4(pow((lej(uv,1.5)+lej(uv,3.5))*.5,vec3(1./2.2)),1.);}`;
const FP=`#version 300 es
precision highp float;
uniform vec2 R,Ve;uniform vec3 Ci,Mo;uniform float fb;uniform sampler2D es,rs;out vec4 o;
${CURVA}
vec3 de(vec3 c){return pow(c,vec3(2.2))*2.;}
void main(){vec2 uv=gl_FragCoord.xy/R,ve=Ve*smoothstep(Mo.z*1.08+length(Ve)*.5,Mo.z*.9,distance(gl_FragCoord.xy,Mo.xy));vec3 c;
 if(dot(ve,ve)>1.){c=vec3(0.);for(int i=0;i<7;i++)c+=de(texture(es,uv+ve*(float(i)/6.-.5)/R).rgb);c/=7.;}else c=de(texture(es,uv).rgb);
 o=vec4(cine(c+de(texture(rs,uv).rgb)*fb*texture(es,uv).a),1.);}`;
/* ——— LAS CHISPAS Y EL POLVO ——— (o.chispas; Decisión 253 (docs/decisiones/253-chispas-y-polvo.md)) un solo paso de puntos, solo cuando hay: cada una es un punto suave que
   suma su luz a la escena, detrás del gel y de Alma (nada los tapa). b: dónde (x, y), tamaño en puntos, y cuánta vida le queda (negativa si es polvo). */
const VX='#version 300 es\nlayout(location=1) in vec4 b;out float k,tp;void main(){gl_Position=vec4(b.xy,0.,1.);gl_PointSize=b.z;k=abs(b.w);tp=step(b.w,0.);}';
const FX=`#version 300 es
precision highp float;
uniform vec3 Ci,co,cp;in float k,tp;out vec4 o;
void main(){vec2 q=gl_PointCoord*2.-1.;float s=max(1.-dot(q,q),0.);s*=s;vec3 c=mix(co*(s*s*2.6+s*.5)*k,cp*s*.11*k*(2.-k),tp);o=vec4(pow(c*(Ci.y>.5?.5:1.),vec3(1./2.2)),0.);}`;
const VS='#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
function prog(fs,cine,vs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs||VS],[gl.FRAGMENT_SHADER,cine?fs.replace('300 es\n','300 es\n#define CINE\n'):fs]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k.replace('[0]','')]=gl.getUniformLocation(p,k)}return{p,u}}
const PN=prog(FN),PR=[],arma=c=>({PB:prog(FS,c),PD:prog(FD,c),PC:prog(FC,c),PG:prog(FG,c),PA:prog(FA,c),...(c?{PL:prog(FL),PR:prog(FR),PT:prog(FT),PP:prog(FP)}:0)});PR[0]=arma(0);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
/* Los lienzos de adentro. q0 y q1: lo guardado del cuarto (unidades 4 y 5). m0 y m1: lo que se mueve (6 y 7). ft: el cuarto ya junto, chico y con sus
   versiones borrosas, para verse a través del gel (1). */
const lienzo=(u,w,h,l,rep,f)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,l,f||gl.RGBA8,w,h);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,l>1?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,rep],[gl.TEXTURE_WRAP_T,rep]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.activeTexture(gl.TEXTURE0);return t};
const marco=(...t)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);t.forEach((x,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,x,0));gl.drawBuffers(t.map((x,i)=>gl.COLOR_ATTACHMENT0+i));gl.bindFramebuffer(gl.FRAMEBUFFER,null);return f};
const nuevo=()=>({w:0,h:0,t:[],f:null}),Q=nuevo(),MV=nuevo(),AT=nuevo(),ES=nuevo(),BL=nuevo(),RS=nuevo(),HI=[nuevo(),nuevo()];/* ES: la escena sin revelar (12). BL: lo más claro (13). RS: el resplandor (14). HI: lo que se mueve, ya suavizado (8 a 11) */
function mide(o,w,h,us,l,rep,f){if(o.w===w&&o.h===h)return false;o.t.forEach(t=>gl.deleteTexture(t));if(o.f)gl.deleteFramebuffer(o.f);o.w=w;o.h=h;o.t=us.map(u=>lienzo(u,w,h,l?1+Math.floor(Math.log2(Math.max(w,h))):1,rep,f));o.f=marco(...o.t);return true}
/* La escena sin revelar guarda también lo que pasa de blanco, si el aparato deja dibujar en ese formato; si no, cabe en el de siempre (el resplandor sale igual, más corto). */
let ANCHO=0;const ancho=()=>{if(!ANCHO){ANCHO=gl.RGBA8;if(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')){const x=nuevo();mide(x,4,4,[12],0,gl.CLAMP_TO_EDGE,gl.RGBA16F);gl.bindFramebuffer(gl.FRAMEBUFFER,x.f);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE)ANCHO=gl.RGBA16F;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(x.f);gl.deleteTexture(x.t[0])}}return ANCHO};
const P=new Float32Array(MAX*4),F=P.slice();
const grano=gl.createTexture();{const f=gl.createFramebuffer(),x=gl.getExtension('EXT_texture_filter_anisotropic');gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,grano);gl.texStorage2D(gl.TEXTURE_2D,11,gl.RGBA8,1024,1024);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,grano,0);gl.viewport(0,0,1024,1024);gl.useProgram(PN.p);gl.drawArrays(gl.TRIANGLES,0,3);gl.generateMipmap(gl.TEXTURE_2D);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.activeTexture(gl.TEXTURE0)}
let lacara=null;const cara=c=>{gl.activeTexture(gl.TEXTURE3);lacara=lacara||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,lacara);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0)};
function hoja(c,vieja){const t=vieja||gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
/* La cámara mira de frente y se corre un poco con el dedo; el cubo se acomoda al ancho de la pantalla. */
const TY=.47,ZC=4.2,YC=1.03,FONDO=1.3;
const medida=()=>{const as=cv.clientWidth/Math.max(1,cv.clientHeight);return{as,x:Math.min(5,.775*(ZC+FONDO)*TY*as),y:2.86,z:FONDO}};
function camara(g,a){const cg=Math.cos(g),sg=Math.sin(g),ca=Math.cos(a),sa=Math.sin(a),ojo=[sg*ca*ZC,YC+sa*ZC,cg*ca*ZC];return{ojo,x:[cg,0,-sg],y:[-sg*sa,ca,-cg*sa],z:[sg*ca,sa,cg*ca]}}
/* Qué tinta lleva cada gel: oscura si lo de atrás y su color lo dejan claro; clara si no. Sale de la hora (no de lo que pase por detrás) y
   con holgura: no parpadea al cambiar. Mientras la luz va de una hora a otra hay un tramo donde ninguna de las dos gana sola: ahí el gel ayuda más
   alrededor del trazo (el cuarto número: 1 si la tinta es clara, más ese apoyo, de 0 a .4). e.tinta: { oscura, clara } si quiere las suyas; la misma en las dos, fija. */
const OSCURA=[.014,.011,.022],CLARA=[1.5,1.48,1.5],Y=c=>.2126*c[0]+.7152*c[1]+.0722*c[2],sua=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
function tinta(e,v,y){const t=Math.max(0,Math.min(3.999,y*4)),i=t|0,c=[0,1,2].map(k=>Math.pow(v.cielo[i*3+k]+(v.cielo[i*3+3+k]-v.cielo[i*3+k])*(t-i),2.2)),d=sua(0,.5,v.dia),color=e.tono,tono=1+(Y(color)-1)*color[3];
 const atras=Y(c)*(.4+.3*v.dia)*tono,gel=(.54+.43*sua(0,.6,v.dia))*(.34+.66*d)*Y(color)*.72,claro=atras+(gel-atras)*(.5*(.72+.28*d)+color[3]*.14);
 e.clara=claro<(e.clara?.166:.154);const ap=Math.max(e.clara?.4:0,.4*Math.max(0,1-Math.abs(claro-.16)/.11));const x=(e.tinta||{})[e.clara?'clara':'oscura']||(e.clara?CLARA:OSCURA);return[x[0],x[1],x[2],(x.length>3?x[3]:Y(x)>.3?1:0)+ap]}
/* v: { g, a (la cámara), L, cielo, dia, geles, alma }. Alma (o null): { x, y (su centro en la pantalla), D (cuánto ocupa), I (deshace su
   matriz), giro, r2 (su radio en la pantalla), p, r (su lugar y su radio en el cuarto), luz, tinte, alfa }.
   esc: puntos por punto de pantalla.
   o (la cadena de imagen; sin o, o con imagen 0, todo sale como siempre): { imagen (cuánto cine, de 0 a 1: AlmaMotorCubo.IMAGEN), nivel ('alto', 'medio' o
   'bajo': AlmaMotorCubo.nivel), calma (sin desenfoque, sin suavizado en el tiempo y con el grano quieto), plantilla ([cuál, giro, fuerza, vaivén]: AlmaMotorCubo.plantilla),
   nubes ([cuánta, deriva]: AlmaMotorCubo.nubes), chispas (las de la escena: es.chispas de AlmaMotorEscena; en calma no se dibujan) }. */
let clave='',his=0,ant=null,tibio=false,PX=null,puntos=null;const hechos={cuarto:0,cuadros:0,nivel:'hoy',chispas:0},CHISPAS=32,OBTURADOR=.5,ESTELA=22;/* cuánto del camino de un cuadro se desenfoca, y hasta cuántos puntos */
function dibuja(v,esc,o){const K=o&&o.imagen>0?Math.min(1,o.imagen):0,ci=K?1:0,nv=!ci?0:o.nivel==='bajo'?0:o.nivel==='medio'?1:2,vivo=nv>1&&!o.calma,{PB,PD,PC,PG,PA,PL,PR:PF,PT,PP}=PR[ci]||(PR[ci]=arma(ci));
 const cw=Math.max(1,cv.clientWidth),ch=Math.max(1,cv.clientHeight),w=Math.max(2,Math.round(cw*esc)),h=Math.max(2,Math.round(ch*esc)),A=v.alma&&v.alma.alfa>.003?v.alma:null,s=medida(),c=camara(v.g,v.a),MA=[...c.x,...c.y,...c.z],AL=A?[...A.p,A.r*A.alfa]:[0,0,0,0];
 const pt=ci&&o.plantilla||[0,0,0,0],go=[pt[0],pt[1],pt[2]*K,o&&o.calma?0:pt[3]],nb=ci&&o.nubes||[0,0],nu=[Math.max(0,Math.min(1,nb[0]||0)),o&&o.calma?0:nb[1]||0],rayos=nv>0&&go[2]>0?1:0,ji=vivo?[hechos.cuadros*.6180339%1-.5,hechos.cuadros*.7548777%1-.5]:[0,0],gz=ci&&!o.calma?hechos.cuadros%61*7.31:0,sa=nv>0?1:0;hechos.nivel=ci?AlmaMotorCubo.NIVELES[nv]:'hoy';
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}let n=0;for(const e of v.geles){if(n>=MAX)break;if(e.crece<.03)continue;P.set(e.p,n*4);P[n*4+3]=e.t[0]*e.crece;F[n*4]=e.ex*e.crece;F[n*4+1]=e.ey*e.crece;n++}
 const comun=(U,w,h,sale,g)=>{gl.uniform2f(U.R,w,h);gl.uniform4f(U.V,TY*s.as,TY,2*TY/h,0);gl.uniform3fv(U.ojo,c.ojo);gl.uniform3f(U.S,s.x,s.y,s.z);gl.uniform3fv(U.L,v.L);gl.uniformMatrix3fv(U.M,false,MA);gl.uniform3fv(U.G,v.cielo);gl.uniform1f(U.dia,v.dia);gl.uniform1i(U.n,n);gl.uniform4fv(U.P,P);gl.uniform4fv(U.F,F);gl.uniform4fv(U.Al,AL);gl.uniform1f(U.Es,1);gl.uniform4f(U.Lu,A?A.luz*A.alfa:0,rayos,0,0);gl.uniform1i(U.grano,2);
  if(ci){gl.uniform4fv(U.Go,go);gl.uniform3f(U.Ci,K,sale,g);gl.uniform2fv(U.Ji,ji);gl.uniform2fv(U.Nu,nu);gl.uniform1i(U.atras,1)}};
 gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);hechos.cuadros++;
 /* 1 · lo guardado: hasta 2 puntos por punto (y no más de 3 millones). Solo se vuelve a dibujar si cambió la hora, la luz, la cámara o el tamaño, y siempre entero: a medias se vería borroso al mover el aparato. */
 const fino=Math.min(Math.max(esc,1),2,Math.sqrt(3.2e6/(cw*ch))),qw=Math.max(2,Math.round(cw*fino)),qh=Math.max(2,Math.round(ch*fino)),nueva=mide(Q,qw,qh,[4,5],0,gl.CLAMP_TO_EDGE);
 const cl=[v.g,v.a].map(x=>Math.round(x*3e3)).concat([...v.L,v.dia].map(x=>Math.round(x*250)),Array.from(v.cielo,x=>Math.round(x*255)),K,Math.round(nu[0]*100)).join(),otra=nueva||cl!==clave;
 if(otra){clave=cl;hechos.cuarto++;gl.bindFramebuffer(gl.FRAMEBUFFER,Q.f);gl.viewport(0,0,qw,qh);gl.useProgram(PB.p);comun(PB.u,qw,qh,0,0);gl.drawArrays(gl.TRIANGLES,0,3)}
 /* 2 · lo que se mueve, con medio punto por punto. Con la cadena en alto y sin calma, cada cuadro va corrido un poquito y se junta con los anteriores (HI). */
 const mw=Math.max(2,Math.round(cw/2)),mh=Math.max(2,Math.round(ch/2)),fx=Math.max(2,Math.round(cw)),fy=Math.max(2,Math.round(ch)),u=PC.u;mide(MV,mw,mh,[6,7],0,gl.CLAMP_TO_EDGE);
 /* 3 · juntos: chico para verse a través del gel, y entero en la pantalla (o, con la cadena, en la escena sin revelar). Encima el gel, cada pieza solo donde cabe, y al final Alma: nada la tapa. */
 const primera=mide(AT,fx,fy,[1],1,gl.MIRRORED_REPEAT);let m0=6,m1=7;
 for(let i=ci&&primera?0:1;i<2;i++){/* la primera vez con la cadena va dos veces: el piso refleja lo ya dibujado, y todavía no hay nada */
  gl.bindFramebuffer(gl.FRAMEBUFFER,MV.f);gl.viewport(0,0,mw,mh);gl.useProgram(PD.p);comun(PD.u,mw,mh,0,vivo?gz:0);gl.drawArrays(gl.TRIANGLES,0,3);
  if(vivo){const q=[mide(HI[0],mw,mh,[8,9],0,gl.CLAMP_TO_EDGE),mide(HI[1],mw,mh,[10,11],0,gl.CLAMP_TO_EDGE)],t=PT.u;gl.useProgram(PT.p);gl.bindFramebuffer(gl.FRAMEBUFFER,HI[1-his].f);gl.uniform2f(t.R,mw,mh);gl.uniform2fv(t.Ji,ji);gl.uniform1f(t.pe,otra||q[0]||q[1]||!tibio?1:.22);gl.uniform1i(t.m0,6);gl.uniform1i(t.m1,7);gl.uniform1i(t.h0,8+2*his);gl.uniform1i(t.h1,9+2*his);gl.drawArrays(gl.TRIANGLES,0,3);his=1-his;m0=8+2*his;m1=9+2*his}
  gl.useProgram(PC.p);gl.uniform1i(u.q0,4);gl.uniform1i(u.q1,5);gl.uniform1i(u.m0,m0);gl.uniform1i(u.m1,m1);gl.uniform1f(u.dia,v.dia);gl.uniform1f(u.ra,rayos*go[2]*(.05+.13*K));gl.uniform3f(u.Ci,K,2,gz);
  gl.bindFramebuffer(gl.FRAMEBUFFER,AT.f);gl.viewport(0,0,fx,fy);gl.uniform2f(u.R,fx,fy);gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE1);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0)}
 tibio=vivo;if(sa)mide(ES,w,h,[12],0,gl.CLAMP_TO_EDGE,ancho());
 gl.bindFramebuffer(gl.FRAMEBUFFER,sa?ES.f:null);gl.viewport(0,0,w,h);gl.uniform2f(u.R,w,h);gl.uniform3f(u.Ci,K,sa,gz);gl.drawArrays(gl.TRIANGLES,0,3);
 const k=w/cv.clientWidth;hechos.chispas=0;if(ci&&!o.calma&&o.chispas&&o.chispas.length)chispea(v,o.chispas,k,w,h,K,sa);
 const caja=(x0,y0,x1,y1)=>{x0=Math.max(0,x0*k)|0;y0=Math.max(0,y0*k)|0;x1=Math.min(w,x1*k);y1=Math.min(h,y1*k);if(x1<=x0||y1<=y0)return false;gl.scissor(x0,Math.floor(h-y1),Math.ceil(x1-x0),Math.ceil(y1-y0));return true};
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.SCISSOR_TEST);
 if(sa)gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE_MINUS_SRC_ALPHA);/* con la cadena, el gel marca dónde está: ahí no va el resplandor */
 gl.useProgram(PG.p);const g=PG.u;gl.uniform1i(g.atras,1);gl.uniform1i(g.hoja,0);gl.uniform1f(g.fe,Math.log2(w/fx));gl.uniform2f(g.R,w,h);gl.uniform4f(g.V,TY*s.as,TY,2*TY/h,0);gl.uniform3fv(g.ojo,c.ojo);gl.uniformMatrix3fv(g.M,false,MA);gl.uniform3fv(g.L,v.L);gl.uniform1f(g.dia,v.dia);gl.uniform3f(g.Ci,K,sa,gz);
 for(const e of v.geles){const q=aPantalla(v,e.p),mg=e.px*.45+Math.abs(e.tira[0])+Math.abs(e.tira[1])+10;if(!e.hoja||e.crece<.03||!caja(q[0]-e.px-e.pex-mg,q[1]-e.px-e.pey-mg,q[0]+e.px+e.pex+mg,q[1]+e.px+e.pey+mg))continue;
  gl.bindTexture(gl.TEXTURE_2D,e.hoja);gl.uniform4f(g.A,...e.p,e.t[0]*e.crece);gl.uniform4f(g.B,e.ex*e.crece,e.ey*e.crece,e.f,0);gl.uniform4f(g.H,...e.dedo,e.alcance,e.hueco);gl.uniform2f(g.J,...e.goma);gl.uniform2f(g.O,...e.onda);gl.uniform3f(g.S,...e.S);gl.uniform3f(g.Se,...e.pildora);gl.uniform3f(g.An,...e.incl,0);gl.uniform4f(g.T,...e.tono);gl.uniform4f(g.I,...tinta(e,v,q[1]/cv.clientHeight));gl.uniform1f(g.luz,e.luz);gl.drawArrays(gl.TRIANGLES,0,3)}
 if(sa)gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 if(A&&lacara&&caja(A.x-A.D*.72,A.y-A.D*.72,A.x+A.D*.72,A.y+A.D*.72)){gl.useProgram(PA.p);const a=PA.u,i=A.I,q=Math.cos(A.giro),z=Math.sin(A.giro);comun(a,w,h,sa,gz);gl.uniform3f(a.B,A.x*k,h-A.y*k,A.r2*k);gl.uniform4f(a.I,i[0]/k,i[1]/k,i[2]/k,i[3]/k);gl.uniformMatrix3fv(a.Aq,false,[...c.x.map((x,j)=>x*q+c.y[j]*z),...c.y.map((y,j)=>y*q-c.x[j]*z),...c.z]);gl.uniform3fv(a.Te,A.tinte);gl.uniform1f(a.alfa,A.alfa);gl.uniform1i(a.cara,3);gl.drawArrays(gl.TRIANGLES,0,3)}
 gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);
 /* 4 · la cadena de imagen: lo más claro, chico y borroso (el resplandor), y el final en la pantalla. Alma solo se desenfoca si viaja, en alto y sin calma. */
 let ve=[0,0];if(A&&vivo&&ant){ve=[(A.x-ant[0])*k*OBTURADOR,(ant[1]-A.y)*k*OBTURADOR];const l=Math.hypot(ve[0],ve[1]),m=ESTELA*k;if(l>m)ve=[ve[0]*m/l,ve[1]*m/l]}ant=A?[A.x,A.y]:null;
 if(sa){mide(BL,fx,fy,[13],1,gl.CLAMP_TO_EDGE,ancho());gl.bindFramebuffer(gl.FRAMEBUFFER,BL.f);gl.viewport(0,0,fx,fy);gl.useProgram(PL.p);gl.uniform2f(PL.u.R,fx,fy);gl.uniform1f(PL.u.um,1.05-.2*K);gl.uniform1i(PL.u.es,12);gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE13);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
  mide(RS,mw,mh,[14],0,gl.CLAMP_TO_EDGE,ancho());gl.bindFramebuffer(gl.FRAMEBUFFER,RS.f);gl.viewport(0,0,mw,mh);gl.useProgram(PF.p);gl.uniform2f(PF.u.R,mw,mh);gl.uniform2f(PF.u.Rb,fx,fy);gl.uniform1i(PF.u.bl,13);gl.drawArrays(gl.TRIANGLES,0,3);
  const p=PP.u;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.useProgram(PP.p);gl.uniform2f(p.R,w,h);gl.uniform2fv(p.Ve,ve);gl.uniform3f(p.Ci,K,0,gz);gl.uniform3f(p.Mo,A?A.x*k:0,A?h-A.y*k:0,A?A.D*.5*k:0);gl.uniform1f(p.fb,.52*K);gl.uniform1i(p.es,12);gl.uniform1i(p.rs,14);gl.drawArrays(gl.TRIANGLES,0,3)}}
/* Las chispas y el polvo: la primera vez arma su programa y su lista de puntos; sin chispas no se llega aquí (no cuesta nada). Suman luz (no tapan) y no tocan la
   cuarta cuenta de la escena. Después se dibujan el gel y Alma, encima. */
function chispea(v,ch,k,w,h,K,sa){
 if(!PX){PX=prog(FX,0,VX);puntos={v:gl.createVertexArray(),b:gl.createBuffer(),d:new Float32Array(CHISPAS*4),tope:(gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)||[1,64])[1]};gl.bindVertexArray(puntos.v);gl.bindBuffer(gl.ARRAY_BUFFER,puntos.b);gl.bufferData(gl.ARRAY_BUFFER,puntos.d,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,0,0);gl.bindVertexArray(null)}
 const W=cv.clientWidth,H=cv.clientHeight,d=puntos.d;let n=0;for(const c of ch){if(n>=CHISPAS)break;const s=aPantalla(v,c.p),vida=1-c.e/c.d;if(!(s[2]>.2)||!(vida>0))continue;d[n*4]=s[0]/W*2-1;d[n*4+1]=1-s[1]/H*2;d[n*4+2]=Math.min(puntos.tope,Math.max(2,2*c.r/porPunto(s[2])*k));d[n*4+3]=c.t?-vida:vida;n++}
 if(!n)return;const i=9,sol=sua(.1,.5,v.dia),g=x=>Math.pow(v.cielo[i+x],2.2)*(.25+.75*v.dia);
 gl.useProgram(PX.p);gl.uniform3f(PX.u.Ci,K,sa,0);gl.uniform3f(PX.u.co,2.4,1.5+.35*sol,.62+.5*sol);gl.uniform3f(PX.u.cp,g(0),g(1),g(2));
 gl.bindVertexArray(puntos.v);gl.bindBuffer(gl.ARRAY_BUFFER,puntos.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,d,0,n*4);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);gl.drawArrays(gl.POINTS,0,n);gl.disable(gl.BLEND);gl.bindVertexArray(null);hechos.chispas=n}
function dedo(v,x,y){const c=camara(v.g,v.a),b=cv.getBoundingClientRect(),s=medida(),a=((x-b.left)/b.width*2-1)*TY*s.as,k=(1-(y-b.top)/b.height*2)*TY,d=[0,1,2].map(i=>c.x[i]*a+c.y[i]*k-c.z[i]),l=Math.hypot(...d);return{o:c.ojo,d:d.map(q=>q/l)}}
/* De un punto de la pantalla a un lugar del cuarto a cierta distancia del ojo, y al revés. */
const enPantalla=(v,x,y,l)=>{const c=camara(v.g,v.a),W=cv.clientWidth,H=cv.clientHeight,a=(x/W*2-1)*TY*W/H*l,b=(1-y/H*2)*TY*l;return[0,1,2].map(i=>c.ojo[i]+c.x[i]*a+c.y[i]*b-c.z[i]*l)};
const aPantalla=(v,p)=>{const c=camara(v.g,v.a),W=cv.clientWidth,H=cv.clientHeight,d=p.map((q,i)=>q-c.ojo[i]),s=k=>k[0]*d[0]+k[1]*d[1]+k[2]*d[2],l=-s(c.z);return[(s(c.x)/l/TY/(W/H)+1)*W/2,(1-s(c.y)/l/TY)*H/2,l]};
const porPunto=l=>2*TY*l/cv.clientHeight;
return{gl,hechos,dibuja,cara,dedo,medida,camara,hoja,enPantalla,aPantalla,porPunto,MAX,YC,ZC}};
/* ——— LAS REGLAS DE LA CADENA DE IMAGEN ——— sin lienzo, para que se prueben solas (.github/alma-motor.js).
   IMAGEN: cuánto cine. Lo elige Juan mirando; mientras, el inicio sigue en «hoy». */
AlmaMotorCubo.IMAGEN={hoy:0,suave:.5,intenso:1};
/* LA PLANTILLA DE LUZ sale de la fase de Alma (lo que devuelve SAVidrio.fase(): { fase, de, a, k }), nunca de un reloj de aquí: [cuál (0 ventana de cuadros · 1 persiana ·
   2 hojas), giro, fuerza]. Entre dos fases, la que se va se apaga y la que llega se enciende (sin salto). t: el tiempo de la página, que mece las hojas; quieto, no se mecen. */
AlmaMotorCubo.PLANTILLAS={amanecer:[1,.10,.75],dia:[2,0,.70],atardecer:[0,-.22,.60],anochecer:[1,.32,.55],noche:[0,.14,.40]};
AlmaMotorCubo.plantilla=(F,t,quieto)=>{F=F||{};const P=AlmaMotorCubo.PLANTILLAS,a=P[F.de]||P[F.fase]||P.dia,b=P[F.a]||a,k=Math.max(0,Math.min(1,F.k||0)),x=k<.5?a:b;
 return a[0]===b[0]?[a[0],a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k,quieto?0:t||0]:[x[0],x[1],x[2]*Math.abs(2*k-1),quieto?0:t||0]};
/* LAS NUBES del cielo propio salen también de la fase de Alma: cuánta nube lleva el cielo de cada fase (de 0 a 1). Entre dos fases pasa de una a otra sin salto.
   t: el tiempo de la página, que las hace pasar despacio (DERIVA por segundo); quieto, no se mueven. Devuelve [cuánta, deriva]. */
AlmaMotorCubo.NUBES={amanecer:.45,dia:.30,atardecer:.55,anochecer:.40,noche:.18};AlmaMotorCubo.DERIVA=.05;
AlmaMotorCubo.nubes=(F,t,quieto)=>{F=F||{};const N=AlmaMotorCubo.NUBES,a=N[F.de]!=null?N[F.de]:N[F.fase]!=null?N[F.fase]:N.dia,b=N[F.a]!=null?N[F.a]:a,k=Math.max(0,Math.min(1,F.k||0));return[a+(b-a)*k,quieto?0:(t||0)*AlmaMotorCubo.DERIVA]};
/* EL NIVEL lo elige el motor solo, con lo que tarda el cuadro (ms: la mediana de los últimos; hms: la hora del cuadro): si pasa de LENTO baja un nivel y espera; si va
   sobrado un buen rato, prueba a subir uno, y si al subir vuelve a ir lento, ya no lo intenta. Con ahorro de batería, siempre bajo. e: su memoria ({} al empezar). */
AlmaMotorCubo.NIVELES=['bajo','medio','alto'];AlmaMotorCubo.RITMO={lento:21,sobrado:13,espera:1500,calma:3e4,recaida:1e4};
AlmaMotorCubo.nivel=(e,ms,hms,ahorro)=>{const T=AlmaMotorCubo.RITMO,NIVELES=AlmaMotorCubo.NIVELES;if(e.n==null){e.n=e.tope=2;e.t=hms}if(ahorro){e.n=0;e.t=hms;e.bien=null;return NIVELES[0]}
 if(ms<T.sobrado){if(e.bien==null)e.bien=hms}else e.bien=null;
 if(hms-e.t>=T.espera){if(ms>T.lento&&e.n>0){if(e.subio!=null&&hms-e.subio<T.recaida)e.tope=e.n-1;e.n--;e.t=hms}else if(e.bien!=null&&e.n<e.tope&&hms-e.bien>=T.calma){e.n++;e.t=e.subio=hms;e.bien=null}}return NIVELES[e.n]};
if(typeof module!=='undefined')module.exports=AlmaMotorCubo;
