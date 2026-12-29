/* El muro de alma/guia.html (Decisión 239 (docs/decisiones/239-paginas-que-te-guian.md)): la camara vuela por dentro de un tambor de pantallas y frena en la que pediste.
   Un solo dibujo por cuadro; el barrido es real (varias muestras del mismo cuadro a lo largo del movimiento). */
const Muro = (() => {
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 R;uniform float S,V,Z,X,VX,F,C,N,T;uniform sampler2D A;
const float W=.40,H=.78;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec4 capa(vec3 o,vec3 d,float r,float s,float cerca){
  float a=dot(d.yz,d.yz),b=dot(o.yz,d.yz),c=dot(o.yz,o.yz)-r*r,q=b*b-a*c;
  if(q<0.)return vec4(0.);
  float t=(-b+sqrt(q))/a;vec3 k=o+d*t;
  float an=atan(k.y,-k.z);
  vec2 g=vec2(k.x/(W*r)+.5,-an/H+.5);
  float col=floor(g.x);
  g.y+=s+(col==0.&&cerca<.5?0.:h(vec2(col,7.))*.9);
  vec2 id=floor(g),u=fract(g);
  float n=floor(h(id+cerca*31.)*16.);
  if(cerca<.5){if(id==vec2(0.,T))n=C;}
  else if(h(id+91.)>.2)return vec4(0.);
  vec2 e=(u-.5)*vec2(W,H),m=vec2(W,H)*.5-vec2(.022);
  vec2 w=abs(e)-m+.03;float sd=length(max(w,0.))+min(max(w.x,w.y),0.)-.03;
  float al=smoothstep(.004,-.004,sd);
  vec2 z=clamp((e/m)*.5+.5,.004,.996);
  vec2 uv=(vec2(mod(n,4.),floor(n/4.))+z)/4.;
  vec3 rgb=texture2D(A,uv).rgb;
  float luz=exp(-abs(an)*1.05)*mix(1.,.8,cerca);
  if(cerca<.5&&id!=vec2(0.,T))luz*=N;
  return vec4(rgb*luz,al*mix(1.,.9*F,cerca));
}
void main(){
  vec2 q=(gl_FragCoord.xy*2.-R)/R.y;
  float az=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  vec3 s=vec3(0.);
  for(int i=0;i<12;i++){
    float k=(float(i)+az)/12.-.5;
    vec3 o=vec3(X+VX*k,0.,Z);
    vec3 d=vec3(q*.92,-1.);
    vec3 c=mix(vec3(.030,.024,.022),vec3(.16,.07,.05),exp(-3.*length(q-vec2(0.,-.9))));
    vec4 a=capa(o,d,1.,S+V*k,0.);c=mix(c,a.rgb,a.a);
    if(F>.01){vec4 b=capa(o,d,.52,S*1.9+V*1.9*k,1.);c=mix(c,b.rgb,b.a);}
    s+=c;
  }
  gl_FragColor=vec4(s/12.,1.);
}`;
  let gl, U, lista = null, cv;
  const im = src => new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = src; });

  const prepara = lienzo => lista = lista || (async () => {
    cv = lienzo;
    gl = cv.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return false;
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(x)); return false; }
      gl.attachShader(pr, x);
    }
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries([...'RSVZXFCNT', 'VX'].map(n => [n, gl.getUniformLocation(pr, n)]));
    const foto = await im('../assets/alma/guia/atlas.jpg');
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, foto);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return true;
  })().catch(() => false);

  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  /* Donde esta la camara en cada momento, de 0 a 1 */
  const META = 23, cam = (k, fin) => ({
    s: META * (k < .16 ? 9.556 * k * k : 1 - Math.pow(1 - (k - .16) / .84, 3.4) * (1 - 9.556 * .0256)),
    z: .12 + .34 * ss(0, .3, k) - .1 * ss(.35, .62, k) + (fin - .36) * ss(.68, 1, k),
    x: Math.sin(k * 5.2) * .34 * (1 - ss(.5, .82, k)),
  });
  /* alto = que parte del alto de la ventana ocupa la pantalla al final */
  function vuela(celda, alto, seg = 3) {
    const e = Math.min(devicePixelRatio || 1, 1.5);
    cv.width = innerWidth * e; cv.height = innerHeight * e; gl.viewport(0, 0, cv.width, cv.height);
    return new Promise(ya => {
      let t0 = 0;
      const p = t => { t0 = t0 || t; const k = Math.min(1, (t - t0) / (seg * 1000)); cuadro(celda, alto, k, seg); k < 1 ? requestAnimationFrame(p) : ya(); };
      requestAnimationFrame(p);
    });
  }
  function cuadro(celda, alto, k, seg = 3) {
        const fin = (.78 - .044) / (2 * .92 * alto) - 1, d = .5 / 60 / seg, a = cam(k, fin), b = cam(Math.max(0, k - d), fin), c = cam(Math.min(1, k + d), fin);
        gl.uniform2f(U.R, cv.width, cv.height);
        gl.uniform1f(U.S, a.s); gl.uniform1f(U.V, (c.s - b.s) * 1.15); gl.uniform1f(U.Z, a.z);
        gl.uniform1f(U.X, a.x); gl.uniform1f(U.VX, (c.x - b.x) * 1.5);
        gl.uniform1f(U.F, 1 - ss(.45, .7, k)); gl.uniform1f(U.N, 1 - .75 * ss(.72, .95, k));
        gl.uniform1f(U.C, celda); gl.uniform1f(U.T, META);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { prepara, vuela, cuadro };
})();
