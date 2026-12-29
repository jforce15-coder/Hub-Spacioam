/* EL INICIO EN 3D (Motor 3D de Alma; Juan eligió en Pruebas «Tu Alma en 3D», 28-dic-2026: abanico A · Del pulgar).
   Decisión 242 (docs/decisiones/242-inicio-en-3d.md)
   · Tu inicio de siempre, ahora en 3D de verdad: el cuarto, Alma, los botones y las barras son objetos que flotan, con luz y
     sombra. Los botones de hablar van en abanico donde llega el pulgar, y la llamada es la más grande.
   · Se prende en Ajustes › Tú › «Inicio en 3D» (apagado de fábrica; se guarda en este aparato). Apagado, no se baja nada:
     las mallas (js/alma-inicio3d-mundo.js, ~800 KB) llegan solo al prenderlo.
   · Es una capa encima del inicio de siempre y cada botón hace lo mismo que su botón de siempre (no copia ningún camino):
     Llamar y Alma → SANav.alma · Escribir → SANav.expandida.escribir · En silencio → SANav.silencio · Conferencia → #b-conf ·
     Centro de mando → #tb-b-pend · Tablero → #tb-b-tablero · Archivos, Notas y Ajustes → #b-arch, #b-notas, #b-ajustes ·
     las apps del menú → sus botones de #tb-apps. Al tocar uno, la capa se aparta y vuelve sola cuando todo se cerró.
   · La luz sigue la hora de Alma (SAVidrio.fase, js/sa-nav.js, la única que la decide): amanecer, día, atardecer y noche.
   · Un solo bucle de animación, que se duerme con la pantalla oculta, con la capa apartada y, en ahorro o con «reducir
     movimiento», en cuanto todo quedó quieto. Si el aparato va lento, baja la resolución sola. Sin WebGL 2, en Kindle o con
     ?vidrio=basico queda el inicio de siempre. */
(function (w, d) {
  "use strict";
  if (w.AlmaInicio3D) return;
  var LLAVE = "alma_inicio3d", h = d.documentElement;
  var apagable = function () { return /Kindle|Silk\/|KFAPWI|KFTRWI|KFSUWI/.test(w.navigator.userAgent || "") || /[?&]vidrio=basico/.test(w.location.search || ""); };
  var ahorra = function () { return h.getAttribute("data-ahorro") === "1" || h.getAttribute("data-vidrio") === "basico"; };
  var guardado = function () { try { return w.localStorage.getItem(LLAVE) === "1"; } catch (e) { return false; } };
  var guarda = function (on) { try { if (on) w.localStorage.setItem(LLAVE, "1"); else w.localStorage.removeItem(LLAVE); } catch (e) {} };
  var lim = function (a, b, x) { return Math.min(b, Math.max(a, x)); }, G = Math.PI / 180;

  /* ——— El motor: piezas por racimos de triángulos, cada una con el detalle justo para lo que el ojo distingue ——— */
  async function motor(cv, roca) {
    var M = w.AlmaInicio3DMundo, D = M && M.datos, gl = cv.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
    if (!gl || !D) return null;
    var im = new Image(); im.src = D.img; await im.decode();
    var lc = Object.assign(d.createElement("canvas"), { width: im.width, height: im.height }), x2 = lc.getContext("2d", { willReadFrequently: true });
    x2.drawImage(im, 0, 0); var px = x2.getImageData(0, 0, im.width, im.height).data, by = new Uint8Array(im.width * im.height * 3);
    for (var i = 0, j = 0; i < px.length; i += 4) { by[j++] = px[i]; by[j++] = px[i + 1]; by[j++] = px[i + 2]; } lc.width = lc.height = 1;
    var k1 = D.k[0], k2 = D.k[1], k3 = D.k[2], ver = new Uint8Array(D.nv * 8), ind = new Uint8Array(D.ni * 4);
    M.decoder.decodeVertexBuffer(ver, D.nv, 8, by.slice(0, k1)); M.decoder.decodeIndexBuffer(ind, D.ni, 4, by.slice(k1, k1 + k2));
    var T = new Float32Array(by.slice(k1 + k2, k1 + k2 + k3).buffer), C = D.cab;
    var sh = function (t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    var prog = function (v, f) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); var u = {}; for (var i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { var a = gl.getActiveUniform(p, i); u[a.name.replace("[0]", "")] = gl.getUniformLocation(p, a.name); } return { p: p, u: u }; };
    var tex = function (u, fi, f, dat, comp) { var tw = 1024, th = Math.ceil(dat.length / comp / tw), q = new Uint16Array(tw * th * comp); q.set(dat); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2); gl.texImage2D(gl.TEXTURE_2D, 0, fi, tw, th, 0, f, gl.UNSIGNED_SHORT, q); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); }); };
    tex(0, gl.RGBA16UI, gl.RGBA_INTEGER, new Uint16Array(ver.buffer), 4); tex(1, gl.R16UI, gl.RED_INTEGER, Uint16Array.from(new Uint32Array(ind.buffer)), 1); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    ver = ind = by = null;
    var pinturas = {}, sube = function (n, u, c) { gl.activeTexture(gl.TEXTURE0 + u); var t = pinturas[n] || (pinturas[n] = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
    { var ri = new Image(); ri.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(roca.replace("<svg ", '<svg width="640" height="640" ')); await ri.decode(); var rc = Object.assign(d.createElement("canvas"), { width: 640, height: 640 }); rc.getContext("2d").drawImage(ri, 0, 0, 640, 640); sube("alma", 2, rc); rc.width = rc.height = 1; }
    var N = 16;
    var VS = "#version 300 es\nprecision highp float;precision highp int;precision highp usampler2D;\n" +
      "layout(location=0) in vec4 a;uniform usampler2D pt,ix;uniform vec4 cab[2],Pa[" + N + "],Pb[" + N + "],Pc[" + N + "];uniform vec3 E;uniform vec2 R;uniform float F;\n" +
      "flat out ivec2 id;out vec3 X,Nn,O;out vec2 Q;\n" +
      "void main(){int o=int(a.x),st=int(a.y),n=int(a.z),mk=int(a.w);if(gl_VertexID/3>=n){gl_Position=vec4(2.,2.,2.,1.);id=ivec2(0);X=Nn=O=vec3(0.);Q=vec2(0.);return;}\n" +
      "int k=st*3+gl_VertexID;uint v=texelFetch(ix,ivec2(k&1023,k>>10),0).r;uvec4 q=texelFetch(pt,ivec2(int(v&1023u),int(v>>10)),0);\n" +
      "vec3 p=vec3(q.xyz)*cab[mk].w+cab[mk].xyz;vec2 e=vec2(float(q.w>>8),float(q.w&255u))/255.*2.-1.;vec3 h=vec3(e,1.-abs(e.x)-abs(e.y));if(h.z<0.)h.xy=(1.-abs(h.yx))*vec2(h.x<0.?-1.:1.,h.y<0.?-1.:1.);h=normalize(h);O=p;\n" +
      "vec4 A=Pa[o],B=Pb[o],G=Pc[o];vec2 es=vec2(abs(p.x)<2e-3?0.:sign(p.x),abs(p.y)<2e-3?0.:sign(p.y));\n" +
      "p=vec3(p.xy*A.w+es*B.xy,p.z*A.w*B.z);Q=p.xy;h=normalize(vec3(h.xy,h.z/B.z));\n" +
      "float c=cos(G.x),s=sin(G.x);p=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);h=vec3(c*h.x+s*h.z,h.y,c*h.z-s*h.x);c=cos(G.y);s=sin(G.y);p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);h=vec3(h.x,c*h.y-s*h.z,s*h.y+c*h.z);\n" +
      "X=p+A.xyz;Nn=h;id=ivec2(o,st+gl_VertexID/3);float w=F-X.z;vec2 z=E.xy*w+(X.xy-E.xy)*F;float ne=F*.4,fa=F*2.4;gl_Position=vec4(z.x*2./R.x-w,w-z.y*2./R.y,w*(fa+ne)/(fa-ne)-2.*fa*ne/(fa-ne),w);}";
    var COMUN = "\nuniform vec2 R;uniform vec3 E,P[5],L,Cs;uniform float F,Fd,S,Nn0,U,K,ar;uniform vec4 Pa[" + N + "],Pb[" + N + "],Al;uniform int nP;out vec4 o;\n" +
      "float su(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}\n" +
      "float az(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n" +
      "vec3 cielo(float y){y=clamp(y,0.,1.)*4.;vec3 c=mix(P[4],P[3],su(0.,1.,y));c=mix(c,P[2],su(1.,2.,y));c=mix(c,P[1],su(2.,3.,y));return mix(c,P[0],su(3.,4.,y));}\n" +
      "vec3 cine(vec3 c){c=clamp(c,0.,1.);float y=dot(c,vec3(.2126,.7152,.0722)),s=(1.-y)*(1.-y)*.014,l=y*y*.022;c+=vec3(-s+.6*l,.25*s+.1*l,.75*s-l);return .02+.965*clamp(c,0.,1.);}\n" +
      /* la sombra de cada pieza sobre lo que tiene detrás: más suave cuanto más lejos */
      "float sombra(vec3 p,vec3 l,float lejos,int yo){float s=1.;for(int i=0;i<nP;i++){if(i==yo)continue;vec4 a=Pa[i],b=Pb[i];float t=(a.z-p.z)/l.z;if(t<=a.w*.12||t>lejos)continue;vec2 q=p.xy+l.xy*t-a.xy;float d=length(max(abs(q)-b.xy,0.))-a.w,w=U*.010+t*.085;s*=mix(1.,smoothstep(-w,w*1.2,d),b.w);}return s;}\n" +
      "vec3 luzAlma(vec3 p,vec3 n,int yo){vec3 d=Al.xyz-p;float l=length(d);d/=l;float r=l/(2.*Al.w),s=mix(1.,d.z>.01?sombra(p,d,l*.96,yo):1.,su(.03,.22,d.z));return vec3(1.,.70,.46)*(.10+.95*max(dot(n,d),0.)*s)*.86/(1.15+r*r);}\n" +
      "vec3 sala(vec3 e,vec3 d,float vy,bool som){vec3 lo=vec3(0.,0.,-Fd),hi=vec3(R,1e5);vec3 t3=max((lo-e)/d,(hi-e)/d);float t=min(t3.x,min(t3.y,t3.z));vec3 p=e+d*t,a=(p-lo)/U,b=(hi-p)/U,g=exp(-a/ar)-exp(-b/ar),n=normalize(g+vec3(0.,0.,1e-4));\n" +
      "vec3 m=min(a,b);float ma=max(m.x,max(m.y,m.z)),mi=min(m.x,min(m.y,m.z)),me=m.x+m.y+m.z-ma-mi,rin=1.-(.40*exp(-me*3.4)+.26*exp(-me*18.));\n" +
      "float s=som&&S>.01?sombra(p,L,1e5,-1):1.,di=max(dot(n,L),0.);vec3 c=cielo(1.-vy),l=vec3(mix(.86,.60,S))+Cs*di*s*.92*S;l*=mix(1.,mix(.70,1.,s),S);\n" +
      "c*=max(l,vec3(.05))*rin;if(Nn0>.01){vec3 q=som?luzAlma(p,n,-1):vec3(1.,.70,.46)*.12;c+=q*Nn0*rin*.50;}\n" +
      "c+=vec3(1.,.95,.9)*exp(-me*85.)*mix(.012,.05,S);return c;}\n" +
      "void fin(vec3 c,vec2 s){vec2 q=s/R-.5;c*=1.-.24*smoothstep(.14,.62,dot(q,q)*1.25);c=c/pow(1.+pow(c,vec3(3.2)),vec3(1./3.2));c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));o=vec4(cine(c)+(az(gl_FragCoord.xy)-.5)*.012,1.);}";
    var fondo = prog("#version 300 es\nvoid main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(q,1.,1.);}",
      "#version 300 es\nprecision highp float;precision highp int;" + COMUN + "\n" +
      "void main(){vec2 s=vec2(gl_FragCoord.x,K-gl_FragCoord.y)*R.y/K;vec3 c=sala(E,normalize(vec3(s-E.xy,-F)),s.y/R.y,true);vec2 a=E.xy+(Al.xy-E.xy)*F/(F-Al.z),d=(s-a)/Al.w;float rr=length(d);\n" +
      "c+=mix(P[1]+P[0]*.6,vec3(1.,.42,.22),su(-.7,.8,d.y))*(.16+.12*S)*exp(-max(rr-1.,0.)*7.);c+=vec3(1.,.86,.70)*(.02*S+.075*Nn0)*exp(-max(rr-1.,0.)*2.4);fin(c,s);}");
    var pieza = prog(VS, "#version 300 es\nprecision highp float;precision highp int;flat in ivec2 id;in vec3 X,Nn,O;in vec2 Q;uniform vec4 Pc[" + N + "],Pd[" + N + "];uniform sampler2D tA,tI;" + COMUN + "\n" +
      "float no(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+vec2(1,1)),f.x),f.y);}\n" +
      "void main(){vec3 n=normalize(Nn),v=normalize(E-X);int i=id.x,k=int(Pc[i].z);vec2 s=vec2(gl_FragCoord.x,K-gl_FragCoord.y)*R.y/K;float vy=s.y/R.y;\n" +
      "vec4 u=Pd[i];vec2 h=Pb[i].xy+Pa[i].w;vec4 im=vec4(0.);if(u.z>0.){vec2 q=(Pc[i].w<.01?Q/h:Q/(Pa[i].w*Pc[i].w))*.5+.5;if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.))))im=texture(tI,u.xy+u.zw*q);im*=smoothstep(.1,.5,n.z);}\n" +
      "float som=S>.01?sombra(X+n,L,1e5,i):1.,wr=max(0.,(dot(n,L)+.35)/1.35),fr=pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n),hz=normalize(L+v);float br=pow(max(dot(n,hz),0.),60.)*som*S;\n" +
      "vec3 amb=mix(cielo(.12)*.9+.10,cielo(.8)*.75+.22,.5-.5*n.y),al=luzAlma(X,n,i);vec3 c;\n" +
      "if(k==0){vec4 z=texture(tA,O.xy*.5*.995+.5);z.rgb/=max(z.a,.001);vec3 zl=pow(z.rgb,vec3(2.2));vec3 q=mix(vec3(.5),amb,.45)+Cs*pow(wr,1.3)*.86*S;q=mix(q,vec3(1.02,.92,.84)*(.52+.46*n.z),Nn0);q+=mix(vec3(1.,.42,.2),P[1]*1.6+.1,su(-.6,.6,-n.y))*fr*.55;c=zl*q+br*.05;}\n" +
      "else if(k==1||k==3){vec3 b=k==3?vec3(.92,.235,.135):vec3(.90,.865,.815)*(.95+.07*no(Q*.09+float(i)*7.)+.03*no(Q*.4));vec3 q=amb*mix(.62,.55,S)+Cs*pow(wr,1.2)*.86*S*mix(.4,1.,som);q=mix(q,vec3(.60,.56,.55)*(.42+.58*n.z)*mix(1.,.72,su(-.6,.9,n.y))+al*.62,Nn0);\n" +
      "q*=mix(.72,1.,su(-.1,.55,n.z));c=b*q+br*.16+fr*.10*amb;c=mix(c,pow(im.rgb/max(im.a,.001),vec3(2.2))*(k==3?1.:.75+.25*dot(q,vec3(.33))),im.a);}\n" +
      "else{vec3 d=refract(-v,n,.80);vec3 t=sala(X,d.z<-.05?d:vec3(d.xy,-.05),vy,false);float bo=1.-su(.25,.95,n.z);c=t*mix(1.02,.94,Nn0)+(cielo(.8)*.22+.10)*mix(.55,.20,Nn0)*(k==4?1.9:1.);c+=vec3(1.)*(bo*(.10+.30*max(-n.y*.8-n.x*.3,0.)))*mix(1.,.42,Nn0)+br*.55+fr*.25*mix(1.,.4,Nn0);c+=al*Nn0*.10;c*=mix(1.,mix(.86,1.,som),S);c=mix(c,pow(im.rgb/max(im.a,.001),vec3(2.2)),im.a);}\n" +
      "fin(c,s);}");
    var TOPE = 2600, datos = new Float32Array(TOPE * 4), buf = gl.createBuffer(), vao = gl.createVertexArray(), nada = gl.createVertexArray();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, datos.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(0, 1);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.depthFunc(gl.LEQUAL);
    var lin = function (hx) { return [1, 3, 5].map(function (i) { var v = parseInt(hx.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); };
    var dir = function (az, el) { return [-Math.sin(az) * Math.cos(el), -Math.sin(el), Math.cos(az) * Math.cos(el)]; };
    /* La luz del cuarto por fase del día (Juan eligió A · Amanecer como luz del mundo, 28-dic-2026: la mañana es cálida). */
    var LUZ = {
      amanecer: { P: ["#8FA3C8", "#B2AEC6", "#E2B6A6", "#F1C29C", "#E6A585"], L: dir(.24, .17), Cs: [1.2, .84, .62], S: .9, N: 0 },
      dia: { P: ["#819ABE", "#96A7C2", "#B8B5B9", "#C5A391", "#968382"], L: dir(.30, .40), Cs: [1.12, .98, .80], S: 1, N: 0 },
      tarde: { P: ["#2C3D9E", "#5659B5", "#AE7EBD", "#EC9CB0", "#F8AD89"], L: dir(.52, .20), Cs: [1.15, .62, .30], S: .85, N: 0 },
      noche: { P: ["#1D2342", "#252B49", "#303450", "#3D3B4F", "#4B444E"], L: dir(.3, .4), Cs: [.5, .6, .9], S: 0, N: 1 }
    };
    Object.keys(LUZ).forEach(function (k) { LUZ[k].P = [].concat.apply([], LUZ[k].P.map(lin)); });
    var y = { P: LUZ.dia.P.slice(), L: LUZ.dia.L.slice(), Cs: LUZ.dia.Cs.slice(), S: 1, N: 0 }, S = { luz: "dia", esc: 1, ex: 0, ey: 0, W: 0, H: 0, piezas: [], calma: false };
    var W = 0, H = 0, Fo = function () { return Math.max(S.W, S.H) * 1.25; };
    var mide = function () { var k = Math.min(w.devicePixelRatio || 1, 2) * S.esc; S.W = cv.clientWidth; S.H = cv.clientHeight; var cw = Math.max(2, Math.round(S.W * k)), ch = Math.max(2, Math.round(S.H * k)); if (cw !== W || ch !== H) { cv.width = W = cw; cv.height = H = ch; } };
    var mete = function (q, o, m, Kk, um, dd) { var c = C[m], cor = um / Kk, e = Math.max(.3, dd / o.r), n = q; for (var i = c.de * 12, f = i + c.n * 12; i < f; i += 12) { if (T[i + 11] <= cor * e || T[i + 6] > cor * e || n >= TOPE) continue; var jj = n++ * 4; datos[jj] = o.i; datos[jj + 1] = T[i]; datos[jj + 2] = T[i + 1]; datos[jj + 3] = m; } return n; };
    /* devuelve cuánto le falta a la luz para llegar (0 = ya llegó) */
    var pinta = function (dt) {
      mide(); var l = LUZ[S.luz] || LUZ.dia, f = S.calma ? 1 : 1 - Math.exp(-dt * 4), falta = 0;
      var va = function (k, v) { if (Array.isArray(y[k])) y[k] = y[k].map(function (x, i) { falta += Math.abs(v[i] - x); return x + (v[i] - x) * f; }); else { falta += Math.abs(v - y[k]); y[k] += (v - y[k]) * f; } };
      ["P", "L", "Cs", "S", "N"].forEach(function (k) { va(k, l[k]); });
      var F = Fo(), cx = S.W / 2, cy = S.H * .46, E = [cx + S.ex * F, cy + S.ey * F, F], Pa = new Float32Array(N * 4), Pb = Pa.slice(), Pc = Pa.slice(), Pd = Pa.slice(), n = 0;
      S.piezas.slice(0, N).forEach(function (o, i) { o.i = i; var k = (F - o.z) / F, r = o.r * k; Pa.set([cx + (o.x - cx) * k, cy + (o.y - cy) * k, o.z, r], i * 4); Pb.set([o.ex * k, o.ey * k, o.gr || 1, o.som == null ? .8 : o.som], i * 4); Pc.set([o.gx || 0, o.gy || 0, o.clase, o.ic || 0], i * 4); if (o.foto) Pd.set(o.foto, i * 4); n = mete(n, { i: i, r: r }, o.clase ? 1 : 0, F * H / S.H, .55, F - o.z); });
      var com = function (u) { gl.uniform2fv(u.R, [S.W, S.H]); gl.uniform3fv(u.E, E); gl.uniform1f(u.F, F); gl.uniform1f(u.Fd, F * .46); gl.uniform1f(u.U, Math.min(S.W, S.H * .7)); gl.uniform1f(u.K, H); gl.uniform1f(u.ar, .045); gl.uniform3fv(u.P, y.P); var ll = Math.hypot(y.L[0], y.L[1], y.L[2]); gl.uniform3fv(u.L, y.L.map(function (v) { return v / ll; })); gl.uniform3fv(u.Cs, y.Cs); gl.uniform1f(u.S, y.S); gl.uniform1f(u.Nn0, y.N); gl.uniform4fv(u.Pa, Pa); gl.uniform4fv(u.Pb, Pb); gl.uniform1i(u.nP, Math.min(N, S.piezas.length)); gl.uniform4f(u.Al, Pa[0], Pa[1], Pa[2], Pa[3]); };
      gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(pieza.p); com(pieza.u); gl.uniform1i(pieza.u.pt, 0); gl.uniform1i(pieza.u.ix, 1); gl.uniform1i(pieza.u.tA, 2); gl.uniform1i(pieza.u.tI, 3);
      gl.uniform4fv(pieza.u.cab, new Float32Array([].concat.apply([], C.map(function (c) { return c.mi.concat([c.es]); })))); gl.uniform4fv(pieza.u.Pc, Pc); gl.uniform4fv(pieza.u.Pd, Pd);
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, datos, 0, n * 4); gl.drawArraysInstanced(gl.TRIANGLES, 0, 384, n);
      gl.disable(gl.CULL_FACE); gl.useProgram(fondo.p); com(fondo.u); gl.bindVertexArray(nada); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.CULL_FACE);
      return falta;
    };
    return { S: S, pinta: pinta, sube: function (c) { sube("iconos", 3, c); }, mide: mide, gl: gl };
  }

  /* ——— Los botones de siempre: cada pieza 3D toca el suyo ——— */
  var $ = function (i) { return d.getElementById(i); };
  var toca = function (id) { var b = $(id); if (b) { b.click(); return true; } return false; };
  var SN = function () { return w.SANav || {}; };
  var HACE = {
    alma: function () { return SN().alma && SN().alma(); },
    llamar: function () { return SN().alma && SN().alma(); },
    chat: function () { var x = SN().expandida; if (x && x.escribir) { x.escribir(); return true; } return SN().chat && SN().chat({}); },
    silencio: function () { return SN().silencio && SN().silencio(); },
    conf: function () { return toca("b-conf"); },
    mando: function () { return toca("tb-b-pend"); },
    pildora: function () { return toca("tb-b-tablero"); },
    carpeta: function () { return toca("b-arch"); },
    notas: function () { return toca("b-notas"); },
    ajustes: function () { return toca("b-ajustes"); }
  };
  /* lo que no abre nada encima: la capa se queda */
  var QUEDA = { silencio: 1 };
  /* el inicio está en reposo: nada abierto encima (paneles, velos, la llamada o el chat de Alma, Tus áreas) */
  function reposo() {
    if (d.querySelector(".velo.on, .panel.on, .areas[aria-hidden='false'], #sa-nav-root .san-ov.on:not(.quieta)")) return false;
    var e = SN().chatEstado && SN().chatEstado(); return !(e && e.llamada);
  }
  /* las apps del menú de siempre (#tb-apps), sin el Tablero ni el Centro de mando, hasta 4 */
  function appsDelMenu() {
    var r = []; d.querySelectorAll("#tb-apps > button").forEach(function (b) { if (r.length < 4 && !/^tb-b-(tablero|pend)$/.test(b.id) && !b.hidden && b.querySelector("svg")) r.push(b); }); return r;
  }

  var IC = {
    llamar: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>', chat: '<path d="M20 12a8 8 0 0 1-11.7 7.1L4 20l1-4A8 8 0 1 1 20 12z"/>', silencio: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    conf: '<circle cx="12" cy="7" r="2.5"/><path d="M8 14.5a4 4 0 0 1 8 0"/><circle cx="5" cy="9.5" r="1.9"/><path d="M2 15.5a3 3 0 0 1 4.8-2.4"/><circle cx="19" cy="9.5" r="1.9"/><path d="M22 15.5a3 3 0 0 0-4.8-2.4"/><path d="M4 19h16"/>', mando: '<path d="M9 7h10M9 12h10M9 17h10M5 7h.01M5 12h.01M5 17h.01"/>', carpeta: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.6l2 2.2h7.4A2.5 2.5 0 0 1 21 9.7v7.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><path d="M3 10.5h18"/>',
    notas: '<path d="M13.5 4H7.5A2.5 2.5 0 0 0 5 6.5v11A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5V12"/><path d="M19.8 4.2a1.7 1.7 0 0 0-2.4 0L11 10.6V13h2.4l6.4-6.4a1.7 1.7 0 0 0 0-2.4z"/>', ajustes: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h7M15 17h5"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="13" cy="17" r="2"/>', tablero: '<rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.8"/>'
  };
  var dibujo = function (svg) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = "data:image/svg+xml," + encodeURIComponent(svg); }); };
  var cache = {}, icono = function (n, c) { var k = n + c; return cache[k] || (cache[k] = dibujo('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + IC[n] + "</svg>")); };
  /* el ícono de un botón de verdad del menú, en el color de la luz */
  var iconoDe = function (b, c) { var s = b.querySelector("svg"), v = s.getAttribute("viewBox") || "0 0 24 24"; return dibujo('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="' + v + '" fill="none" stroke="' + c + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" color="' + c + '">' + s.innerHTML + "</svg>"); };

  var TAM = { llamar: 40, chat: 31, silencio: 26, conf: 22 }, NOM = { llamar: "Llamar", chat: "Escribir", silencio: "En silencio", conf: "Conferencia" };
  var DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"], MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var faseLuz = function () { var f = w.SAVidrio && w.SAVidrio.fase ? (w.SAVidrio.fase().fase || "") : ""; if (!f) { var hh = new Date().getHours(); f = hh < 6 || hh >= 20 ? "noche" : hh < 8 ? "amanecer" : hh < 17 ? "dia" : "atardecer"; } return f === "anochecer" || f === "atardecer" ? "tarde" : f === "amanecer" ? "amanecer" : f === "noche" ? "noche" : "dia"; };

  var V = { capa: null, cv: null, K: null, P: [], bots: {}, raf: 0, vivo: false, aparte: false, reloj: 0, cargando: null, ag: null, ox: 0, oy: 0, tx: 0, ty: 0, tt: 0, an: 0, ms: 16, n: 0, quieto: false, hoja: null, turno: 0, dia: "" };

  function estilo() {
    if ($("i3d-css")) return; var s = d.createElement("style"); s.id = "i3d-css";
    s.textContent = ".i3d{position:fixed;inset:0;z-index:2147483000;background:#8A7F7C;opacity:1;transition:opacity .28s ease;user-select:none;-webkit-user-select:none;contain:strict}" +
      ".i3d.fuera{opacity:0;pointer-events:none}.i3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}" +
      ".i3d-b{position:absolute;left:0;top:0;border:0;padding:0;background:none;border-radius:999px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;color:#fff}" +
      ".i3d-b span{position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:5px;font:600 12px/1.2 Montserrat,-apple-system,system-ui,sans-serif;white-space:nowrap;text-shadow:0 1px 7px rgba(20,16,30,.62);pointer-events:none}" +
      ".i3d-b:focus-visible{outline:2px solid #FFB58F;outline-offset:3px}@media (prefers-reduced-motion:reduce){.i3d{transition:none}}";
    d.head.appendChild(s);
  }

  /* las fotos de los íconos y los textos, todas en una sola imagen */
  async function pinturas() {
    var K = V.K, P = V.P; if (!K) return; var yo = ++V.turno, noche = K.S.luz === "noche", ti = noche ? "#F1F2FA" : "#2A2652", im = {};
    for (var i = 0; i < P.length; i++) { var p = P[i]; if (p.icono) im[p.id] = await icono(p.icono, p.clase === 3 ? "#FFFFFF" : p.icono === "llamar" ? "#1F8A58" : p.clase === 1 ? "#5E5651" : ti); }
    var menu = P.find(function (q) { return q.id === "menu"; }), fi = menu ? await Promise.all(menu.apps.map(function (b) { return iconoDe(b, ti); })) : [], tb = await icono("tablero", noche ? "#F6B49C" : "#C75B41");
    if (yo !== V.turno) return;
    var hoja = V.hoja || (V.hoja = Object.assign(d.createElement("canvas"), { width: 2048, height: 1024 })), c2 = hoja.getContext("2d"); c2.clearRect(0, 0, 2048, 1024);
    var x = 4, yy = 4, al = 0, lugar = function (lw, lh) { if (x + lw > 2044) { x = 4; yy += al + 8; al = 0; } var r = [x, yy]; x += lw + 8; al = Math.max(al, lh); return r; };
    var hoy = new Date(); V.dia = hoy.toDateString();
    P.forEach(function (p) {
      var pw = 2 * (p.ex + p.r), ph = 2 * (p.ey + p.r), k = p.icono && !p.texto ? 0 : Math.min(2.4, 1900 / pw, 560 / ph), lw = k ? pw * k : 150, lh = k ? ph * k : 150;
      if (!p.icono && p.id !== "arriba" && p.id !== "menu") { p.foto = null; return; }
      var ab = lugar(lw, lh); c2.save(); c2.translate(ab[0], ab[1]);
      if (k) { c2.scale(k, k); c2.fillStyle = ti; c2.textBaseline = "middle";
        if (p.id === "arriba") { var u = p.r / 26, q = 2 * p.r + 10 * u; c2.font = "500 " + 12 * u + "px Montserrat,system-ui,sans-serif"; c2.globalAlpha = .84; c2.fillText(DIAS[hoy.getDay()], q, p.r - 9 * u); c2.globalAlpha = 1; c2.font = "700 " + 15 * u + "px Montserrat,system-ui,sans-serif"; c2.fillText(hoy.getDate() + " " + MESES[hoy.getMonth()], q, p.r + 9 * u); }
        else if (p.id === "menu") { var um = 24 * p.k; fi.forEach(function (f, i) { if (!f) return; var dd = p.pasos[i]; if (p.ey > p.ex) c2.drawImage(f, p.r - um / 2, dd - um / 2, um, um); else c2.drawImage(f, dd - um / 2, p.r - um / 2, um, um); }); }
        else { var ut = 23 * p.k; if (p.ex > 1) { c2.drawImage(tb, p.r * .62, p.r - ut / 2, ut, ut); c2.fillStyle = noche ? "#fff" : "#A9472F"; c2.font = "700 " + 14 * p.k + "px Montserrat,system-ui,sans-serif"; c2.fillText("Tablero", p.r * .62 + ut + 8 * p.k, p.r + 1); } else c2.drawImage(tb, p.r - ut / 2, p.r - ut / 2, ut, ut); }
      } else if (im[p.id]) c2.drawImage(im[p.id], 0, 0, 150, 150);
      c2.restore(); p.foto = [ab[0] / 2048, ab[1] / 1024, lw / 2048, lh / 1024];
    });
    K.sube(hoja); pide();
  }

  /* Dónde va cada pieza: la zona del pulgar manda (abanico A · Del pulgar, mano derecha). */
  function caja() {
    var cv = V.cv, Wd = cv.clientWidth, Ht = cv.clientHeight; if (!Wd || !Ht) return;
    var acostado = Wd > Ht, k = Math.min(Wd, Ht) > 600 ? 1.25 : 1, sa = parseFloat(getComputedStyle(V.capa).paddingTop) || 0, ts = Math.max(10, sa), m = 14, r0 = 26 * k, r1 = 28 * k, L = [], F = Math.max(Wd, Ht) * 1.25;
    var mete = function (id, x, yy, r, o) { var p = Object.assign({ id: id, x: x, y: yy, r: r, ex: 0, ey: 0, clase: 1, k: k, z: F * .05, fase: 0 }, o); L.push(p); return p; };
    var piso = ts + 2 * r0, yT = ts + r0, apps = appsDelMenu();
    var pon = function (cx, cy, R, l) { l.forEach(function (x) { var id = x[0], g = x[1], rr = R[id === "conf" ? 1 : 0]; mete(id, cx + rr * Math.sin(g * G), cy - rr * Math.cos(g * G), TAM[id] * k, { icono: id, ic: id === "llamar" ? .5 : .47, clase: id === "conf" ? 2 : 1, boton: NOM[id], nombre: id !== "conf" }); }); };
    var alma = mete("alma", Wd / 2, Ht / 2, 100, { clase: 0, z: 0, boton: "Alma" }), R, pv;
    mete("arriba", Wd / 2, yT, r0, { ex: Wd / 2 - m - r0, clase: 2, z: F * .055, som: .26, gr: .55 });
    [["carpeta", m + r0, "Archivos"], ["ajustes", Wd - m - r0, "Ajustes"], ["notas", Wd - m - r0 - 48 * k, "Notas"]].forEach(function (x) { mete(x[0], x[1], yT, 20 * k, { icono: x[0], ic: .52, clase: 4, z: F * .072, som: .25, gr: .7, boton: x[2] }); });
    var menuApps = function (n) { return apps.slice(0, Math.max(0, n)); };
    if (!acostado) {
      var yB = Ht - m - r1 - Math.max(0, (parseFloat(getComputedStyle(V.capa).paddingBottom) || 0) - 6), xm = Wd - m - r1, bw = Wd - 2 * m - 2 * r1 - 10, x0 = m, pr = 23 * k, pe = 38 * k;
      mete("mando", xm, yB, r1, { icono: "mando", ic: .46, clase: 3, z: F * .06, boton: "Centro de mando" });
      var n = Math.min(apps.length, Math.floor((bw - 2 * (pr + pe) - 20 * k) / (46 * k))), lista = menuApps(n);
      mete("menu", x0 + bw / 2, yB, r1, { ex: bw / 2 - r1, clase: 2, z: F * .055, som: .26, gr: .55, apps: lista, pasos: lista.map(function (_, i) { return 2 * (pr + pe) + 5 * k + (bw - 2 * (pr + pe) - 12 * k) * (i + .5) / lista.length; }) });
      mete("pildora", x0 + 5 * k + pr + pe, yB, pr, { ex: pe, icono: "tablero", texto: 1, ic: 0, clase: 4, z: F * .072, som: .2, gr: .6, boton: "Tablero" });
      var arr = piso + 14; R = Math.min(250 * k, Ht * .4, Wd * .66); pv = [xm, yB];
      pon(pv[0], pv[1], [R, R * .52], [["llamar", -40], ["chat", -67], ["silencio", -13], ["conf", -40]]);
      var dd = Math.min(Wd * .66, 340 * k), fin = pv[1] - R * .766 - 54 * k, mu = L.find(function (p) { return p.id === "silencio"; }); dd = Math.min(dd, fin - arr - 6); var cy = (arr + fin) / 2;
      while (dd > 90 && Math.hypot(mu.x - Wd / 2, mu.y - cy) < dd / 2 + mu.r + 12) { dd -= 4; cy = Math.max(arr + dd / 2 + 4, cy - 2); }
      alma.r = dd / 2; alma.y = cy;
    } else {
      var X0 = m + r1, y0 = piso + 12 + r1, finH = Ht - 12, y1 = y0 + r1 + 10, hh = finH - y1;
      mete("mando", X0, y0, r1, { icono: "mando", ic: .46, clase: 3, z: F * .06, boton: "Centro de mando" });
      var nn = Math.max(0, Math.min(4, apps.length, Math.floor((hh - 56 * k) / (46 * k)))), lis = menuApps(nn);
      mete("menu", X0, y1 + hh / 2, r1, { ey: hh / 2 - r1, clase: 2, z: F * .055, som: .26, gr: .55, apps: lis, pasos: lis.map(function (_, i) { return 54 * k + (hh - 62 * k) * (i + .5) / lis.length; }) });
      mete("pildora", X0, y1 + 28 * k, 23 * k, { icono: "tablero", texto: 1, ic: 0, clase: 4, z: F * .072, som: .2, gr: .6, boton: "Tablero" });
      var xi = m + 2 * r1 + 22, ar2 = piso + 12; R = Math.min(230 * k, (Ht - piso - 34) * .84); pv = [Wd - 26, Ht - 34 * k];
      pon(pv[0], pv[1], [R, R * .5], [["llamar", -43], ["chat", -75], ["silencio", -12], ["conf", -43]]);
      var a = xi, b = Wd - 26 - R - 50 * k, d2 = Math.min(b - a, Ht - ar2 - 24, 340 * k); alma.r = d2 / 2; alma.x = (a + b) / 2; alma.y = ar2 + (Ht - ar2) / 2;
    }
    L.forEach(function (p) { p.fase = Math.hypot(p.x - alma.x, p.y - alma.y) / Math.max(Wd, Ht); var v = V.P.find(function (q) { return q.id === p.id; }); if (v && v.ax == null) v = null; p.px = v ? v.ax : p.x; p.py = v ? v.ay : p.y; p.pr = v ? v.ar : p.r; p.va = v ? 0 : 1; p.hu = 0; });
    V.P = L; botones(); pinturas();
  }

  function boton(id, etq, hace) {
    var b = V.bots[id]; if (!b) { b = V.bots[id] = d.createElement("button"); b.type = "button"; b.className = "i3d-b"; V.capa.appendChild(b);
      b.onpointerdown = function () { var q = V.P.find(function (z) { return z.id === (b.dataset.pieza || id); }); if (q && !b.dataset.app) q.hunde = 1; pide(); };
      b.onpointerup = b.onpointerleave = b.onpointercancel = function () { var q = V.P.find(function (z) { return z.id === (b.dataset.pieza || id); }); if (q) q.hunde = 0; pide(); }; }
    b.setAttribute("aria-label", etq); b.onclick = function () { if (!b._hace) return; if (QUEDA[id]) { b._hace(); return; } V.gracia = Date.now() + 1200; aparta(); setTimeout(function () { if (!b._hace()) { V.gracia = 0; vuelve(); } }, 140); }; b._hace = hace; b.hidden = false; return b;
  }
  function botones() {
    var vivos = {};
    V.P.forEach(function (p) {
      if (p.id === "menu") { (p.apps || []).forEach(function (real, i) { var id = "app" + i, b = boton(id, real.getAttribute("aria-label") || "App", function () { real.click(); return true; }); b.dataset.app = "1"; b.dataset.pieza = "menu"; b.innerHTML = ""; b.style.width = b.style.height = Math.max(44, 46 * p.k) + "px"; b._sitio = p.ey > p.ex ? [0, p.pasos[i] - p.r - p.ey] : [p.pasos[i] - p.r - p.ex, 0]; vivos[id] = 1; }); return; }
      if (!p.boton) return; var b = boton(p.id, p.boton, HACE[p.id]); b.innerHTML = p.nombre && NOM[p.id] ? "<span>" + NOM[p.id] + "</span>" : ""; b.style.width = 2 * Math.max(22, p.ex + p.r) + "px"; b.style.height = 2 * Math.max(22, p.ey + p.r) + "px"; b._sitio = null; vivos[p.id] = 1;
    });
    Object.keys(V.bots).forEach(function (k) { if (!vivos[k]) V.bots[k].hidden = true; });
  }

  /* un paso del mundo: el ojo, la flotación y lo hundido; devuelve si todo está quieto */
  function paso(dt) {
    var S = V.K.S; V.tt += dt; var f = 1 - Math.exp(-dt * (V.ag ? 14 : 3.2)), g = V.quieto ? 1 : 1 - Math.exp(-dt * 7), vai = V.quieto ? 0 : 1, quieto = true;
    V.ox += (V.tx - V.ox) * f; V.oy += (V.ty - V.oy) * f; if (Math.abs(V.tx - V.ox) + Math.abs(V.ty - V.oy) > 1e-4) quieto = false;
    S.ex = V.ox + vai * Math.sin(V.tt * .42) * .022; S.ey = V.oy + vai * Math.sin(V.tt * .31) * .012;
    var F = Math.max(S.W, S.H) * 1.25, cx = S.W / 2, cy = S.H * .46, ex = cx + S.ex * F, ey = cy + S.ey * F;
    var proy = function (x, yy, z) { var kz = (F - z) / F, X = cx + (x - cx) * kz, Y = cy + (yy - cy) * kz; return [ex + (X - ex) / kz, ey + (Y - ey) / kz]; };
    S.piezas = V.P.map(function (p) {
      p.va += (1 - p.va) * g; var u = p.va; if (1 - u > 1e-3) quieto = false; p.ax = p.px + (p.x - p.px) * u; p.ay = p.py + (p.y - p.py) * u; p.ar = p.pr + (p.r - p.pr) * u;
      var hz = (p.hunde || 0) - p.hu; if (Math.abs(hz) > 1e-3) quieto = false; p.hu += hz * (1 - Math.exp(-dt * 16));
      var on = V.tt / 3.6 * 6.2832 - p.fase * 5.2, am = vai * (p.clase === 0 ? 5 : p.clase === 2 && p.id !== "conf" ? 2.2 : 3.6) * p.k, dy = am * Math.sin(on);
      var q = { id: p.id, x: p.ax, y: p.ay + dy, z: p.z * (1 - p.hu * .85) + am * 1.6 * Math.cos(on), r: p.ar * (1 - p.hu * .05), ex: p.ex, ey: p.ey, gr: p.gr, som: p.som, clase: p.clase, ic: p.ic, foto: p.foto,
        gx: S.ex * (p.ex ? .1 : 1.1) + vai * (p.ex ? 0 : .035 * Math.sin(on * .5 + p.fase * 9)), gy: -S.ey * (p.ey ? .1 : 1.1) + vai * (p.ex + p.ey ? .012 : .03) * Math.cos(on * .5) };
      var b = V.bots[p.id], xy = proy(q.x, q.y, q.z); if (b && !b.hidden) b.style.transform = "translate(" + xy[0].toFixed(1) + "px," + xy[1].toFixed(1) + "px) translate(-50%,-50%)";
      if (p.id === "menu") (p.apps || []).forEach(function (_, i) { var ba = V.bots["app" + i]; if (ba && ba._sitio) { var c = proy(q.x + ba._sitio[0], q.y + ba._sitio[1], q.z); ba.style.transform = "translate(" + c[0].toFixed(1) + "px," + c[1].toFixed(1) + "px) translate(-50%,-50%)"; } });
      return q;
    });
    return quieto && !V.ag;
  }
  /* el único bucle: se duerme con la capa apartada, la pantalla oculta o (quieto) cuando todo llegó */
  function ciclo(hms) {
    V.raf = 0; if (!V.vivo || V.aparte || d.hidden || !V.K) return;
    var S = V.K.S, dt = lim(.001, .05, (hms - (V.an || hms - 16)) / 1000);
    if (V.an) { V.ms += (Math.min(100, hms - V.an) - V.ms) * .06; if (++V.n > 50 && V.ms > 24 && S.esc > .55) { S.esc = Math.max(.55, S.esc * .88); V.n = 0; } }
    V.an = hms; var q = paso(dt), falta = V.K.pinta(dt);
    if (V.quieto && q && falta < 1e-3) { V.an = 0; return; }
    V.raf = w.requestAnimationFrame(ciclo);
  }
  function pide() { if (!V.raf && V.vivo && !V.aparte && !d.hidden && V.K) { V.an = 0; V.raf = w.requestAnimationFrame(ciclo); } }

  function aparta() { if (!V.capa) return; V.aparte = true; V.capa.classList.add("fuera"); V.capa.setAttribute("aria-hidden", "true"); }
  function vuelve() { if (!V.capa || !V.vivo) return; V.aparte = false; V.capa.classList.remove("fuera"); V.capa.removeAttribute("aria-hidden"); luz(); if (V.dia !== new Date().toDateString()) pinturas(); pide(); }
  function luz() { if (!V.K) return; var l = faseLuz(); if (l !== V.K.S.luz) { V.K.S.luz = l; pinturas(); } }
  /* cada 0,7 s: si algo se abrió encima, la capa se aparta; si todo se cerró, vuelve */
  function vigila() { if (!V.vivo || Date.now() < (V.gracia || 0)) return; var r = reposo(); if (r && V.aparte) vuelve(); else if (!r && !V.aparte) aparta(); }

  var carga = function (src) { return new Promise(function (ok, mal) { var s = d.createElement("script"); s.src = src; s.onload = ok; s.onerror = mal; d.head.appendChild(s); }); };
  var base = function () { var s = d.querySelector('script[src*="alma-inicio3d.js"]'); return s ? s.src.replace(/alma-inicio3d\.js.*$/, "") : "../js/"; };

  async function prende() {
    if (V.vivo) return true; if (apagable()) return false;
    V.vivo = true;
    try {
      if (!V.K) {
        if (!V.cargando) V.cargando = (async function () {
          if (!w.AlmaInicio3DMundo) await carga(base() + "alma-inicio3d-mundo.js?v=2026-12-29-motor3d");
          var r = await fetch(base().replace(/js\/$/, "") + "assets/alma/guia/roca.svg", { cache: "force-cache" }), roca = (await r.text()).trim();   // la roca oficial (tools/roca-generar.js)
          estilo(); var c = V.capa = d.createElement("div"); c.className = "i3d fuera"; c.id = "i3d"; c.setAttribute("aria-label", "Tu inicio en 3D");
          c.style.paddingTop = "env(safe-area-inset-top)"; c.style.paddingBottom = "env(safe-area-inset-bottom)";
          var cv = V.cv = d.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); c.appendChild(cv); d.body.appendChild(c);
          var K = await motor(cv, roca); if (!K) { c.remove(); V.capa = null; return null; }
          V.K = K; V.quieto = ahorra() || w.matchMedia("(prefers-reduced-motion:reduce)").matches; K.S.calma = V.quieto; if (ahorra()) K.S.esc = .7;
          cv.onpointerdown = function (e) { V.ag = [e.clientX, e.clientY, V.ox, V.oy]; try { cv.setPointerCapture(e.pointerId); } catch (x) {} pide(); };
          cv.onpointermove = function (e) { if (!V.ag) return; V.tx = lim(-.24, .24, V.ag[2] - (e.clientX - V.ag[0]) / K.S.W * .55); V.ty = lim(-.15, .15, V.ag[3] - (e.clientY - V.ag[1]) / K.S.H * .4); pide(); };
          cv.onpointerup = cv.onpointercancel = function () { V.ag = null; V.tx = V.ty = 0; pide(); };
          w.addEventListener("deviceorientation", function (e) { if (!V.vivo || V.ag || V.quieto || e.gamma == null) return; V.tx = lim(-.14, .14, e.gamma / 160); });
          new ResizeObserver(function () { if (V.vivo) { K.mide(); caja(); pide(); } }).observe(cv);
          d.addEventListener("visibilitychange", function () { if (!d.hidden) { luz(); pide(); } });
          K.S.luz = faseLuz(); K.mide(); caja(); return K;
        })();
        var K = await V.cargando; V.cargando = null; if (!K) { V.vivo = false; return false; }
      }
      if (!V.vivo) return false;
      clearInterval(V.reloj); V.reloj = setInterval(function () { vigila(); if (V.K && !V.aparte) luz(); }, 700);
      V.capa.hidden = false; caja(); if (reposo()) vuelve(); else aparta(); return true;
    } catch (e) { V.vivo = false; V.cargando = null; if (V.capa) V.capa.hidden = true; return false; }
  }
  function apaga() { V.vivo = false; clearInterval(V.reloj); V.reloj = 0; if (V.raf) w.cancelAnimationFrame(V.raf); V.raf = 0; if (V.capa) { V.capa.classList.add("fuera"); V.capa.hidden = true; } }

  /* Ajustes › Tú › «Inicio en 3D» (#i-3d en alma/inicio.html) */
  function engancha() {
    var i = $("i-3d"); if (!i) return; var fila = i.closest(".fila");
    if (apagable() || !w.WebGL2RenderingContext) { if (fila) fila.hidden = true; return; }
    i.checked = guardado();
    i.onchange = function () { var on = i.checked; guarda(on); if (on) { prende().then(function (ok) { if (!ok) { i.checked = false; guarda(false); } }); } else apaga(); };
  }
  function arranca() { engancha(); if (guardado()) prende(); }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", arranca); else arranca();

  w.AlmaInicio3D = { prende: prende, apaga: apaga, activo: function () { return V.vivo; }, reposo: reposo, hace: HACE, _V: V };
})(window, document);
