/* LA HABITACIÓN DE ALMA (Juan, 28-dic-2026: «Alma está en un cubo… se miran las líneas a los lados… siempre con el mismo fondo
   y la misma tonalidad» · «como que Alma esté ahí flotando y se vea la sombra… podría ser una mezcla de ambos» · «que el
   usuario pudiera bajar el sol, hacer un zoom, los colores del fondo»). Decisión 238 (docs/decisiones/238-habitacion.md)
   · Es SOLO luz y sombra: un lienzo transparente encima del cielo (js/alma-fondo.js) y detrás de Alma. No pinta otro cielo, no
     toca la roca ni su halo. Cada punto dice cuánto oscurece (alfa) y cuánta luz suma: cielo · (1 − alfa) + luz.
   · La fase y la hora salen de SAVidrio (js/sa-nav.js, la única que las decide); el lugar de Alma, de SANav.casaRoca y SANav.piedra.
   · No hay bucle encendido: dibuja mientras algo cambia y se para. Sin WebGL, en ahorro o en Kindle, queda el fondo de siempre.
   · Editar: dejar el dedo quieto en el fondo (o Ajustes › Tú › Fondo). Un dedo mueve la habitación, dos acercan, el sol se baja
     a la izquierda y los colores salen en abanico. La versión, el color y el tamaño se guardan en este aparato; el sol vuelve a
     la hora de verdad al abrir Alma otra vez. */
(function (w, d) {
  "use strict";
  if (w.AlmaHabitacion) return;
  var LLAVE = "alma_habitacion", Z = 5, QUIETO_MS = 520, h = d.documentElement;
  var lim = function (a, b, x) { return Math.min(b, Math.max(a, x)); };
  var paso = function (a, b, x) { x = lim(0, 1, (x - a) / (b - a)); return x * x * (3 - 2 * x); };
  var calma = w.matchMedia ? w.matchMedia("(prefers-reduced-motion:reduce)") : { matches: false };
  /* ar: qué tan redonda es cada arista · ao: qué tan marcados los rincones · fondo: a qué distancia queda la pared de atrás ·
     lado y piso: dónde cae en la pantalla su orilla (fracción de media pantalla a lo ancho; fracción del alto) ·
     techo: lo mismo arriba, y nunca por debajo de Alma */
  var MODOS = [
    { id: "flotando", nombre: "Flotando", ar: 2.6, ao: 0, fondo: 2.6, lado: 1.7, piso: .72, techo: -.5, linea: 0 },
    { id: "cubo", nombre: "Cubo", ar: .03, ao: 1, fondo: 1.5, lado: .765, piso: .70, techo: .15, linea: 1 },
    { id: "mezcla", nombre: "Mezcla", ar: .13, ao: .95, fondo: 1.6, lado: .775, piso: .70, techo: .145, linea: .6 }
  ];
  var COLORES = [
    { nombre: "El cielo de la hora", ve: "linear-gradient(#819ABE,#B8B5B9 50%,#C5A391)", c: null },
    { nombre: "Alabastro", ve: "#BDB4AA", c: [189, 180, 170] }, { nombre: "Arena", ve: "#B8977A", c: [184, 151, 122] },
    { nombre: "Terracota", ve: "#A9583F", c: [169, 88, 63] }, { nombre: "Salvia", ve: "#7F8D74", c: [127, 141, 116] },
    { nombre: "Medianoche", ve: "#34466E", c: [52, 70, 110] }
  ];
  var G = { modo: 2, color: 0, zoom: 1 };
  function lee() { try { var x = JSON.parse(w.localStorage.getItem(LLAVE) || "{}"); if (MODOS[x.modo]) G.modo = x.modo; if (COLORES[x.color]) G.color = x.color; if (x.zoom > .7 && x.zoom < 1.2) G.zoom = +x.zoom; } catch (e) {} }
  function guarda() { try { w.localStorage.setItem(LLAVE, JSON.stringify(G)); } catch (e) {} }

  /* La altura del sol (0 noche … 1 alto) y la hora son lo mismo: estos nudos, en minutos desde la puesta (tarde) o antes de la
     salida (mañana), con los bordes de las fases estirados para que el cielo pase despacio bajo el dedo. */
  var TARDE = [[1, -300], [.56, -26], [.47, -14], [.37, -6], [.29, 6], [.18, 39], [.10, 51], [0, 180]];
  var MANANA = [[1, 300], [.52, 36], [.40, 24], [.26, 6], [.14, -6], [0, -120]];
  function entre(N, x, de, a) { for (var i = 1; i < N.length; i++) { var p = N[i - 1], q = N[i]; if ((x - p[de]) * (x - q[de]) <= 0) return p[a] + (q[a] - p[a]) * (x - p[de]) / ((q[de] - p[de]) || 1); } return (x - N[0][de]) * (N[0][de] - N[1][de]) > 0 ? N[0][a] : N[N.length - 1][a]; }
  function solHoy(t) { var F = w.SAVidrio && w.SAVidrio.fase ? w.SAVidrio.fase(t) : {}, o = new Date(t); o.setHours(0, 0, 0, 0); return { sale: F.sale === F.sale && F.sale ? F.sale : +o + 6 * 36e5, pone: F.pone === F.pone && F.pone ? F.pone : +o + 18.5 * 36e5 }; }
  function esManana(t) { var s = solHoy(t); return t < (s.sale + s.pone) / 2; }
  function altura(t) { var s = solHoy(t), m = esManana(t); return entre(m ? MANANA : TARDE, (t - (m ? s.sale : s.pone)) / 6e4, 1, 0); }
  function horaDe(k) { var t = Date.now(), s = solHoy(t), m = esManana(t); return (m ? s.sale : s.pone) + entre(m ? MANANA : TARDE, k, 0, 1) * 6e4; }
  function ahora() {   // la altura que toca: la del dedo, la de ?vidrio=<fase> (las pruebas) o la de la hora
    if (sol != null) return sol;
    var m = /[?&]vidrio=(amanecer|dia|atardecer|anochecer|noche)/.exec(w.location.search || "");
    return m ? { amanecer: .4, dia: .86, atardecer: .43, anochecer: .24, noche: .04 }[m[1]] : altura(Date.now());
  }

  var FS = "precision highp float;uniform vec2 R,C;uniform vec4 L;uniform vec3 S,T;uniform vec2 M;uniform float D,E,A,O,N,I,K,F,H;" +
    "float r1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}" +
    "void main(){vec2 px=gl_FragCoord.xy;float y=px.y/R.y;" +
    "float cy=cos(M.x),sy=sin(M.x),cp=cos(M.y),sp=sin(M.y);mat3 Q=mat3(cy,0.,-sy,sy*sp,cp,cy*sp,sy*cp,-sp,cy*cp);" +
    "vec3 o=Q*vec3(0.,0.,5.),d=normalize(Q*vec3((px-C)/(D*5.),-1.));" +
    "vec3 lo=vec3(-S.x,-S.y,-S.z),hi=vec3(S.x,L.w,9.);vec3 t3=max((lo-o)/d,(hi-o)/d);float t=min(t3.x,min(t3.y,t3.z));vec3 p=o+d*t;" +
    "vec3 a=p-lo,b=hi-p,g=exp(-a/A)-exp(-b/A),n=normalize(g+vec3(0.,0.,1e-4));" +
    "vec3 e=min(a,b);float ma=max(e.x,max(e.y,e.z)),mi=min(e.x,min(e.y,e.z)),me=e.x+e.y+e.z-ma-mi;" +
    "float rin=1.-O*(.44*exp(-me*2.6)+.30*exp(-me*14.));" +
    /* el sol, la sombra de Alma (más suave cuanto más lejos) y lo que ella tapa */
    "float bb=-dot(p,L.xyz),dd=length(p+L.xyz*bb),pw=.07+max(bb,0.)*.17;float som=bb>0.?smoothstep(.5-pw,.5+pw*1.2,dd):1.;som=mix(1.,som,H);" +
    "float di=max(dot(n,L.xyz),0.),q=length(p),oc=1.-.55*H*max(dot(n,-p/q),0.)*.42/(q*q);" +
    "float luz=mix(1.,(.50+1.0*di*mix(.02,1.,som))/.92,E*.82);luz*=mix(mix(.80,1.,E),1.,.35)*rin*oc;" +
    "float m=pow(clamp(luz,.02,1.),.4545);vec3 su=vec3(1.,.90,.76)*max(luz-1.,0.)*.34;" +
    /* de noche la luz sale de Alma; la línea de cada arista */
    "su+=vec3(1.,.78,.62)*N*H*(.05+max(dot(n,-p/q),0.))*.44/(1.+.5*q*q)*rin*mix(.45,1.,smoothstep(.04,.36,y));" +
    "su+=vec3(1.,.97,.93)*I*exp(-me*46.)*mix(.13,.26,E);" +
    "vec3 ti=T*mix(1.08,.80,y)*mix(.30,1.,E);vec3 c=clamp(su+ti*K*m,0.,1.);float al=clamp(max(1.-m*(1.-K)+(r1(px)-.5)*.006,max(c.r,max(c.g,c.b))),0.,1.);gl_FragColor=vec4(c*F,al*F);}";   // la luz nunca pasa de su alfa: así suma igual en todo navegador

  var cv = null, gl = null, U = {}, sol = null, vivo = false, raf = 0, antes = 0, mal = false;
  var y = { x: 0, y: 0, s: 1, m: null, k: 0, t: [189, 180, 170], z: 1, h: 0, f: 0 }, a = { x: 0, y: 0 };   // y: lo que se ve; a: a dónde va el dedo
  /* Solo se apaga donde no se puede ver bien (el Kindle, o ?vidrio=basico para probarlo). En bajo consumo o con poca batería se queda:
     va quieta, de un solo cuadro y con menos puntos (Juan, 28-dic-2026: tenía 13 % y no la veía). */
  function apagada() { return /Kindle|Silk\/|KFAPWI|KFTRWI|KFSUWI/.test((w.navigator && w.navigator.userAgent) || "") || /[?&]vidrio=basico/.test((w.location && w.location.search) || ""); }
  function ahorra() { return h.getAttribute("data-ahorro") === "1" || h.getAttribute("data-vidrio") === "basico"; }
  function crea() {
    if (cv || mal || !d.body) return !!gl;
    cv = d.createElement("canvas"); cv.id = "alma-habitacion"; cv.className = "alma-fondo-luz"; cv.setAttribute("aria-hidden", "true"); cv.setAttribute("data-sa-luz", "no");
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none";
    try { gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "low-power" }); } catch (e) { gl = null; }
    if (!gl || !programa()) { mal = true; gl = null; cv = null; return false; }
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); vivo = false; });
    cv.addEventListener("webglcontextrestored", function () { if (programa()) { vivo = true; pide(); } });
    d.body.appendChild(cv); vivo = true; return true;
  }
  function programa() {
    var pr = gl.createProgram(), bien = true;
    [[gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, FS]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { bien = false; try { console.warn("habitación:", gl.getShaderInfoLog(s)); } catch (e) {} } gl.attachShader(pr, s); });
    if (!bien) return false;
    gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    "R C L S T M D E A O N I K F H".split(" ").forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    return true;
  }
  function casa() { var c = w.SANav && w.SANav.casaRoca && w.SANav.casaRoca(); return c && c.s > 40 ? c : null; }
  function tope() { return .16; }   // cuánto gira: nunca se ve por fuera de la pared

  /* Un cuadro: acerca lo que se ve a lo que toca. Devuelve true si ya llegó (y entonces nada más se dibuja). */
  function cuadro(ms) {
    var dt = lim(.001, .05, (ms - antes) / 1000), c = casa(), W = w.innerWidth, H = w.innerHeight, falta = 0; antes = ms;
    if (!c) return true;
    var ya = calma.matches || (ahorra() && !dedos.size), va = function (k, meta, v) { var q = meta - y[k]; if (Math.abs(q) < 5e-4) { y[k] = meta; return; } y[k] = ya ? meta : y[k] + q * (1 - Math.exp(-dt * v)); falta++; };
    var mo = MODOS[G.modo], q = w.SANav.piedra && w.SANav.piedra(), cerca = q && Math.hypot(q.x - c.x, q.y - c.y) < c.s * .3 && q.s > c.s * .6;
    va("x", a.x, dedos.size ? 16 : 4); va("y", a.y, dedos.size ? 16 : 4); va("s", ahora(), 9); va("z", G.zoom, 10); va("h", cerca ? 1 : 0, 6); va("f", apagada() ? 0 : 1, 2.2);
    va("k", COLORES[G.color].c ? .74 : 0, 5);
    if (!y.m) y.m = { ar: mo.ar, ao: mo.ao, fondo: mo.fondo, lado: mo.lado, piso: mo.piso, techo: mo.techo, linea: mo.linea };
    Object.keys(y.m).forEach(function (k) { var e = mo[k] - y.m[k]; if (Math.abs(e) < 1e-3) y.m[k] = mo[k]; else { y.m[k] = ya ? mo[k] : y.m[k] + e * (1 - Math.exp(-dt * 6)); falta++; } });
    if (COLORES[G.color].c) y.t = y.t.map(function (v, i) { var e = COLORES[G.color].c[i] - v; if (Math.abs(e) < .4) return COLORES[G.color].c[i]; falta++; return v + e * (1 - Math.exp(-dt * 7)); });
    var e = Math.min(w.devicePixelRatio || 1, ahorra() || W * H > 7e5 ? 1 : 1.5), an = Math.round(W * e), al = Math.round(H * e);
    if (cv.width !== an || cv.height !== al) { cv.width = an; cv.height = al; gl.viewport(0, 0, an, al); }
    /* la habitación se arma con Alma en su lugar del inicio, y su orilla cae siempre en el mismo sitio de la pantalla */
    var s = c.s, per = (Z + y.m.fondo) / Z * (.62 + .38 * y.z), el = .30 + .72 * paso(.12, 1, y.s), az = .62 * lim(.62, 1.25, W / H + .2), dia = paso(.10, .36, y.s);
    gl.uniform2f(U.R, an, al); gl.uniform2f(U.C, c.x * e, al - c.y * e); gl.uniform1f(U.D, s * e);
    gl.uniform4f(U.L, -Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el), (c.y - Math.min(H * y.m.techo, c.y - s * .62)) / s * per);
    gl.uniform3f(U.S, W / 2 * y.m.lado / s * per, (H * y.m.piso - c.y) / s * per, y.m.fondo);
    gl.uniform2f(U.M, lim(-tope(), tope(), y.x), y.y); gl.uniform1f(U.E, dia); gl.uniform1f(U.N, 1 - paso(.06, .30, y.s));
    gl.uniform1f(U.A, y.m.ar); gl.uniform1f(U.O, y.m.ao); gl.uniform1f(U.I, y.m.linea); gl.uniform1f(U.K, y.k); gl.uniform1f(U.F, y.f); gl.uniform1f(U.H, y.h);
    gl.uniform3f(U.T, y.t[0] / 255, y.t[1] / 255, y.t[2] / 255);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return !falta;
  }
  var huella = "";
  function pide() { if (!raf && vivo && !d.hidden) { antes = w.performance.now(); raf = w.requestAnimationFrame(sigue); } }
  function sigue(ms) { raf = 0; if (!vivo || d.hidden) return; if (!cuadro(ms)) raf = w.requestAnimationFrame(sigue); }
  function mira() {   // lo que puede cambiar solo: el tamaño, el lugar de Alma, la hora, el ahorro
    if (!vivo || d.hidden || raf) return;
    var c = casa(), q = w.SANav && w.SANav.piedra && w.SANav.piedra();
    var x = [w.innerWidth, w.innerHeight, c && [c.x | 0, c.y | 0, c.s | 0], q && [q.x / 4 | 0, q.y / 4 | 0, q.s / 4 | 0], Math.round(ahora() * 250), apagada(), ahorra()].join();
    if (x !== huella) { huella = x; pide(); }
  }

  /* ── El sol del dedo: mueve la hora de Alma entera (cielo, vidrio y brillo), nunca solo el fondo ── */
  function solPon(k) {
    sol = k == null ? null : lim(0, 1, k);
    if (w.SAVidrio && w.SAVidrio.hora) w.SAVidrio.hora(sol == null ? null : horaDe(sol));
    if (w.AlmaFondo && w.AlmaFondo.yaMismo) w.AlmaFondo.yaMismo();
    pinta(); pide();
  }

  /* ── Editar ── */
  var CSS = "html.hab-on body>*:not(.alma-fondo):not(#alma-habitacion):not(#hab):not(#sa-nav-root),html.hab-on #sa-nav-root>*:not(.san-ov):not(.san-rock),html.hab-on .san-ov>*:not(.san-rock):not(:has(.san-rock)){opacity:0!important;pointer-events:none!important;transition:opacity .28s}" +
    "#hab{position:fixed;inset:0;z-index:2147482600;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:Montserrat,system-ui,sans-serif;opacity:0;transition:opacity .32s}#hab.va{opacity:1}#hab[hidden]{display:none}#hab:focus{outline:none}" +
    "#hab button{font:600 14px/1 Montserrat,system-ui,sans-serif;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent}#hab button:focus-visible,#hab .hab-sol:focus-visible{outline:2px solid #FFFDFB;outline-offset:3px}" +
    "#hab .hab-v{background:var(--vid-barra);-webkit-backdrop-filter:var(--vid-filtro);backdrop-filter:var(--vid-filtro);box-shadow:inset 0 1px 0 var(--vid-luz),var(--vid-sombra);color:var(--vid-tx)}" +
    "#hab .hab-listo{position:absolute;right:max(16px,env(safe-area-inset-right));top:max(14px,calc(env(safe-area-inset-top) + 6px));height:46px;padding:0 22px;border-radius:23px;background:var(--vid-pil)}" +
    "#hab .hab-modo{position:absolute;left:max(16px,env(safe-area-inset-left));right:calc(max(16px,env(safe-area-inset-right)) + 66px);max-width:380px;margin:0 auto;bottom:max(18px,calc(env(safe-area-inset-bottom) + 8px));height:54px;border-radius:27px;padding:5px;box-sizing:border-box;display:grid;grid-template-columns:repeat(3,1fr)}" +
    "#hab .hab-modo i{position:absolute;left:5px;top:5px;bottom:5px;width:calc((100% - 10px)/3);border-radius:22px;background:var(--vid-pil);transition:transform .42s var(--vid-salida)}#hab .hab-modo button{position:relative;background:none;color:inherit;border-radius:22px}#hab .hab-modo button[aria-checked=true]{color:var(--vid-nom-on)}" +
    "#hab .hab-color,#hab .hab-ab button{position:absolute;width:54px;height:54px;border-radius:50%;right:max(16px,env(safe-area-inset-right));bottom:max(18px,calc(env(safe-area-inset-bottom) + 8px));padding:0;display:grid;place-items:center}" +
    "#hab .hab-color i,#hab .hab-ab i{width:36px;height:36px;border-radius:50%;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.75)}" +
    "#hab .hab-ab button{background:none;opacity:0;visibility:hidden;transition:transform .4s var(--vid-salida),opacity .2s,visibility 0s .3s}#hab .hab-ab i{width:44px;height:44px;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.7),0 8px 18px -8px rgba(20,14,40,.6)}#hab .hab-ab button[aria-pressed=true] i{box-shadow:0 0 0 3px #FFFDFB,0 8px 18px -8px rgba(20,14,40,.6)}" +
    "#hab.abre .hab-ab button{opacity:1;visibility:visible;transform:translate(var(--x),var(--y));transition:transform .46s var(--vid-salida) calc(var(--i)*22ms),opacity .2s calc(var(--i)*22ms)}" +
    "#hab .hab-sol{position:absolute;left:max(8px,env(safe-area-inset-left));top:0;width:56px;height:56px;margin-top:-28px;border-radius:50%;display:grid;place-items:center;cursor:grab}" +
    "#hab .hab-sol i{width:18px;height:18px;border-radius:50%;background:#FFF8EA;box-shadow:0 0 14px 5px rgba(255,226,170,.95),0 0 52px 24px rgba(255,190,120,.5);transition:box-shadow .3s,background .3s}#hab .hab-sol.luna i{background:#E8ECFA;box-shadow:0 0 12px 3px rgba(206,216,245,.8),0 0 40px 14px rgba(160,176,225,.35)}" +
    "#hab .hab-pista{position:absolute;left:max(18px,env(safe-area-inset-left));top:max(24px,calc(env(safe-area-inset-top) + 16px));max-width:min(calc(100vw - 150px),360px);text-align:left;font:500 13px/1.4 Montserrat,system-ui,sans-serif;color:#FFFDFB;text-shadow:0 1px 10px rgba(20,14,40,.75);transition:opacity .4s}#hab.toco .hab-pista{opacity:0}" +
    "#hab .hab-hora{position:absolute;left:max(16px,env(safe-area-inset-left));top:max(14px,calc(env(safe-area-inset-top) + 6px));height:46px;padding:0 16px;border-radius:23px;background:var(--vid-pil)}#hab .hab-hora[hidden]{display:none}" +
    "@media (max-height:500px){#hab .hab-modo{left:auto;width:320px}}@media (prefers-reduced-motion:reduce){#hab,#hab *{transition:none!important}}";
  var ui = null, dedos = new Map(), lejos = 0, conSol = false, volvio = null;
  function alturaPx(k) { return (.80 - .52 * k) * w.innerHeight; }
  function hace(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x) e.textContent = x; if (t === "button") e.type = "button"; return e; }
  function arma() {
    var st = hace("style"); st.id = "hab-css"; st.textContent = CSS; d.head.appendChild(st);
    ui = hace("div"); ui.id = "hab"; ui.hidden = true; ui.setAttribute("role", "group"); ui.setAttribute("data-sa-de-alma", "");   // no es una hoja encima de Alma (role=dialog la guardaría en su esquina): es Alma en su lugar
     ui.setAttribute("aria-label", "Fondo de Alma");
    var P = {}; P.pista = hace("p", "hab-pista", "Baja el sol, mueve la habitación o acércala"); P.pista.style.margin = 0;
    P.hora = hace("button", "hab-hora hab-v", "La hora real"); P.listo = hace("button", "hab-listo hab-v", "Listo");
    P.sol = hace("div", "hab-sol"); P.sol.appendChild(hace("i")); P.sol.tabIndex = 0;
    [["role", "slider"], ["aria-label", "Altura del sol"], ["aria-orientation", "vertical"], ["aria-valuemin", "0"], ["aria-valuemax", "100"]].forEach(function (q) { P.sol.setAttribute(q[0], q[1]); });
    P.modo = hace("div", "hab-modo hab-v"); P.modo.setAttribute("role", "radiogroup"); P.modo.setAttribute("aria-label", "Cómo se ve la habitación"); P.pil = P.modo.appendChild(hace("i"));
    P.modos = MODOS.map(function (m, i) { var b = P.modo.appendChild(hace("button", "", m.nombre)); b.setAttribute("role", "radio"); b.onclick = function () { G.modo = i; guarda(); ui.classList.add("toco"); abanico(false); pinta(); pide(); }; return b; });
    P.color = hace("button", "hab-color hab-v"); P.colorI = P.color.appendChild(hace("i")); P.color.setAttribute("aria-label", "Color del fondo");
    P.ab = hace("div", "hab-ab"); P.cols = COLORES.map(function (c, i) {
      var b = P.ab.appendChild(hace("button")), g = (200 + i * 70 / (COLORES.length - 1)) * Math.PI / 180; b.appendChild(hace("i")).style.background = c.ve; b.setAttribute("aria-label", c.nombre);
      b.style.cssText = "--i:" + i + ";--x:" + Math.round(Math.cos(g) * 214) + "px;--y:" + Math.round(Math.sin(g) * 214) + "px"; b.onclick = function () { G.color = i; guarda(); pinta(); pide(); }; return b;
    });
    [P.pista, P.hora, P.listo, P.sol, P.ab, P.modo, P.color].forEach(function (e) { ui.appendChild(e); }); ui.P = P;
    P.listo.onclick = cerrar; P.hora.onclick = function () { solPon(null); }; P.color.onclick = function () { abanico(!ui.classList.contains("abre")); };
    P.sol.addEventListener("keydown", function (e) { var q = { ArrowUp: .04, ArrowRight: .04, ArrowDown: -.04, ArrowLeft: -.04 }[e.key]; if (q) { e.preventDefault(); solPon(ahora() + q); } });
    ui.addEventListener("pointerdown", baja); ui.addEventListener("pointermove", mueve); ["pointerup", "pointercancel"].forEach(function (t) { ui.addEventListener(t, sube); });
    ui.addEventListener("wheel", function (e) { e.preventDefault(); zoom(G.zoom * Math.exp(-e.deltaY * .0012)); guarda(); }, { passive: false });
    ui.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    d.body.appendChild(ui);
  }
  function abanico(si) { ui.classList.toggle("abre", si); ui.P.color.setAttribute("aria-expanded", si ? "true" : "false"); }
  function pinta() {
    if (!ui || ui.hidden) return; var P = ui.P, k = ahora();
    P.pil.style.transform = "translateX(" + G.modo * 100 + "%)"; P.modos.forEach(function (b, i) { b.setAttribute("aria-checked", i === G.modo ? "true" : "false"); });
    P.cols.forEach(function (b, i) { b.setAttribute("aria-pressed", i === G.color ? "true" : "false"); }); P.colorI.style.background = COLORES[G.color].ve;
    P.sol.style.top = alturaPx(k) + "px"; P.sol.classList.toggle("luna", k < .16); P.sol.setAttribute("aria-valuenow", Math.round(k * 100)); P.sol.setAttribute("aria-valuetext", k < .16 ? "Noche" : k < .33 ? "Anochecer" : k < .5 ? "Sol bajo" : "Sol alto");
    P.hora.hidden = sol == null; if (sol != null) ui.classList.add("toco");
  }
  function zoom(k) { G.zoom = lim(.78, 1.12, k); if (w.SANav && w.SANav.casaZoom) w.SANav.casaZoom(G.zoom); pide(); }
  function dist() { var v = Array.from(dedos.values()); return Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) || 1; }
  function baja(e) {
    if (e.target.closest("button")) return; abanico(false); try { ui.setPointerCapture(e.pointerId); } catch (x) {}
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); ui.classList.add("toco");
    if (dedos.size === 1) { conSol = !!e.target.closest(".hab-sol"); } else if (dedos.size === 2) { conSol = false; lejos = G.zoom / dist(); }
  }
  function mueve(e) {
    var p = dedos.get(e.pointerId); if (!p) return; var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (dedos.size === 2) zoom(lejos * dist()); else if (conSol) solPon((.80 - e.clientY / w.innerHeight) / .52);
    else { a.x = lim(-tope(), tope(), a.x - dx * .0016); a.y = lim(-.07, .12, a.y + dy * .0012); pide(); }
  }
  function sube(e) { if (!dedos.delete(e.pointerId)) return; if (!dedos.size) { a.x = a.y = 0; conSol = false; guarda(); pide(); } }
  function tecla(e) { if (e.key === "Escape") { e.stopPropagation(); cerrar(); } }
  function abrir() {
    if (!crea() || apagada()) return false; if (!ui) arma(); if (!ui.hidden) return true;
    volvio = d.activeElement; ui.hidden = false; ui.classList.remove("toco"); h.classList.add("hab-on"); pinta(); void ui.offsetWidth; ui.classList.add("va"); ui.tabIndex = -1; ui.focus({ preventScroll: true });
    d.addEventListener("keydown", tecla, true); return true;
  }
  function cerrar() {
    if (!ui || ui.hidden) return; dedos.clear(); a.x = a.y = 0; abanico(false); guarda(); ui.classList.remove("va"); h.classList.remove("hab-on"); d.removeEventListener("keydown", tecla, true); pide();
    setTimeout(function () { ui.hidden = true; }, calma.matches ? 0 : 320); try { if (volvio && volvio.focus) volvio.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ── Dejar el dedo quieto en el fondo: solo sobre lo vacío del inicio y con Alma quieta en su lugar ── */
  function esFondo(e) { return e && (e === d.body || e === h || (e.classList && (e.classList.contains("san-ov-bg") || e.classList.contains("san-ov-ui")))); }
  function enInicio() { var c = casa(), q = w.SANav && w.SANav.piedra && w.SANav.piedra(); return !!(c && q && Math.abs(q.y - c.y) < 12 && Math.abs(q.x - c.x) < 12 && d.querySelector("#sa-nav-root .san-ov.quieta")); }
  var espera = 0, p0 = null;
  function suelta() { clearTimeout(espera); espera = 0; p0 = null; }
  d.addEventListener("pointerdown", function (e) {
    suelta(); if (!e.isPrimary || e.button || !vivo || !esFondo(e.target) || !enInicio()) return;
    p0 = { x: e.clientX, y: e.clientY }; espera = setTimeout(function () { suelta(); if (enInicio()) abrir(); }, QUIETO_MS);
  }, { passive: true });
  d.addEventListener("pointermove", function (e) { if (p0 && Math.hypot(e.clientX - p0.x, e.clientY - p0.y) > 9) suelta(); }, { passive: true });
  ["pointerup", "pointercancel"].forEach(function (t) { d.addEventListener(t, suelta, { passive: true }); });

  function empieza() {
    lee(); if (!w.SANav || !w.SANav.casaRoca) return; if (G.zoom !== 1 && w.SANav.casaZoom) w.SANav.casaZoom(G.zoom);
    if (apagada() || !crea()) return; y.s = ahora(); y.z = G.zoom; pide();
  }
  function arranca() { setTimeout(function () { empieza(); setInterval(function () { if (!cv && !mal && !apagada()) empieza(); mira(); }, 400); }, 1400); }
  if (d.readyState === "complete") arranca(); else w.addEventListener("load", arranca);
  w.addEventListener("resize", pide); d.addEventListener("visibilitychange", function () { huella = ""; mira(); });
  w.AlmaHabitacion = { abrir: abrir, cerrar: cerrar, MODOS: MODOS, COLORES: COLORES, altura: altura, horaDe: horaDe,
    /* la puerta del solecito del Inicio en 3D (js/alma-inicio3d.js): sol(k) pone la luz, sol(null) vuelve a la de la hora; cuánto dura la guarda él.
       Decisión 246 (docs/decisiones/246-solecito.md) */
    sol: solPon,
    estado: function () { return { modo: MODOS[G.modo].id, color: G.color, zoom: G.zoom, sol: ahora(), elegido: sol, dibuja: !!raf, viva: vivo }; },
    probar: function (o) { if (o.modo != null) G.modo = o.modo; if (o.color != null) G.color = o.color; if (o.zoom) zoom(o.zoom); if ("sol" in o) solPon(o.sol); if (o.x != null) a.x = o.x; pinta(); pide(); } };
})(window, document);
