// Wearables de Alma (alma/wearables.html, Decisión 236 (docs/decisiones/236-wearables.md)).
// El estudio fotográfico: la Fury en 3D, el sol que se mueve, los acabados y la «exposición» que se acumula al quedarse quieta.
import * as T from 'three';
import {GLTFLoader} from './vendor/gafas/loaders/GLTFLoader.js';
import {DRACOLoader} from './vendor/gafas/loaders/DRACOLoader.js';

// El modelo es de Meta y se lee de su servidor, como en su tienda: aquí no se guarda copia (pesa 1,5 MB y no es nuestro).
const MODELO = 'https://static.xx.fbcdn.net/rsrc.php/yN/r/EMO7dYRBLZ0.glb', DRACO = new URL('./vendor/gafas/lector/', import.meta.url).href;

const RUIDO = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const C = c => new T.Color(c), paso = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mez = (a, b, t) => a + (b - a) * t;
const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export const TOMAS = 56;

// t: cuánto deja pasar la luz · d: a qué profundidad se tiñe · carey: manchas
const MONTURA = {
  negro: {c: '#060607', m: '#060607', carey: 0, t: 0, at: '#000000', d: 1},
  caoba: {c: '#260f09', m: '#6f431b', carey: 1, t: .10, at: '#7a3414', d: .0035},
  verde: {c: '#7f9a66', m: '#7f9a66', carey: 0, t: .86, at: '#4c6a35', d: .0042},
  arena: {c: '#b89a7e', m: '#b89a7e', carey: 0, t: .66, at: '#94704f', d: .0045}
};
/* La gafa se prepara a pedacitos, cada uno en su propia tarea, para que la página responda mientras tanto: de un tirón, en un aparato
   lento, copiar las piezas y compilar los materiales trababa la página unos 4 s y «Pruébatelas» no respondía (Hub #2532, después
   de #2331 y #2525, que arreglaron los cuadros que siguen). */
const respira = () => new Promise(q => setTimeout(q, 0));
const CUADRO = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}';

export async function crear(lienzo, alAvanzar) {
  const r = new T.WebGLRenderer({canvas: lienzo, antialias: false, powerPreference: 'high-performance'});
  r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .008, 6), uno = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), plano = new T.PlaneGeometry(2, 2);
  const MF = {type: T.HalfFloatType}, rtS = new T.WebGLRenderTarget(4, 4, {...MF, samples: 4}), rtA = new T.WebGLRenderTarget(4, 4, {...MF, depthBuffer: false}),
    rtB = new T.WebGLRenderTarget(256, 256, {...MF, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter});
  const pase = (frag, uniforms, mas = {}) => { const e = new T.Scene(), m = new T.Mesh(plano, new T.ShaderMaterial({vertexShader: CUADRO, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...mas})); m.frustumCulled = false; e.add(m); return e; };

  // Luces de estudio pintadas en una esfera: la caja del sol, un techo, dos tiras de contorno, el rebote del piso y la lámpara de la noche.
  const uE = {uSol: {value: new T.Vector3()}, uCs: {value: C('#fff')}, uDia: {value: 1}, uLam: {value: 0}, uTir: {value: .5}, uVivo: {value: 0}, uAire: {value: null}, uGan: {value: 1}, uDura: {value: .35}};
  const rtE = new T.WebGLRenderTarget(1536, 768, {...MF, depthBuffer: false}); rtE.texture.mapping = T.EquirectangularReflectionMapping;
  const eE = pase(`varying vec2 v;uniform vec3 uSol,uCs;uniform float uDia,uLam,uTir,uVivo,uGan,uDura;uniform sampler2D uAire;
   vec3 dir(float az,float el){return vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el));}
   float caja(vec3 d,vec3 c,vec2 t,float s){vec3 x=normalize(cross(vec3(0.,1.,.001),c)),y=cross(c,x);float z=dot(d,c);if(z<=.02)return 0.;vec2 p=abs(vec2(dot(d,x),dot(d,y))/z);vec2 q=smoothstep(t+s,t-s,p);return q.x*q.y;}
   void main(){float a=(v.x-.5)*6.2831853,e=(v.y-.5)*3.14159265;vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));
    if(uVivo>.5){vec2 q=vec2(.5-.5*sign(d.x)*mix(.42,1.,abs(d.x)),.5+.46*d.y);vec3 k0=min(texture2D(uAire,q).rgb*uGan,vec3(3.));k0=mix(vec3(dot(k0,vec3(.213,.715,.072))),k0,1.15);
     vec3 c=k0*mix(.20,.34,d.y*.5+.5);float z=dot(d,uSol);c+=uCs*caja(d,uSol,mix(vec2(.80,.62),vec2(.34,.40),uDura),mix(.30,.06,uDura))*mix(1.5,8.,uDura);
     c+=uCs*caja(d,dir(.30,1.30),vec2(.85,.36),.20)*1.5;c+=uCs*(.5+.5*k0)*caja(d,dir(1.65,.18),vec2(.16,.70),.10)*1.1;c+=uCs*(.5+.5*k0)*caja(d,dir(-1.85,.14),vec2(.12,.62),.10)*.9;
     c+=vec3(.92,.96,1.)*caja(d,dir(0.,-.02),vec2(.075,.15),.02)*.55;gl_FragColor=vec4(max(c,vec3(0.)),1.);return;}
    float up=d.y*.5+.5;vec3 c=mix(vec3(.10,.092,.082),vec3(.17,.20,.235),up)*mix(.10,1.,uDia);
    float z=dot(d,uSol);float k=caja(d,uSol,vec2(.52,.40),.07);c+=uCs*k*(5.+9.*smoothstep(.80,1.,z))*uDia;
    c+=vec3(1.,.97,.92)*caja(d,dir(.25,1.38),vec2(.95,.42),.16)*2.4*uDia;
    c+=vec3(.86,.94,1.)*caja(d,dir(1.75,.22),vec2(.13,.85),.05)*2.5*uTir*mix(.10,1.,uDia);
    c+=vec3(1.,.96,.9)*caja(d,dir(3.1,.42),vec2(1.0,.10),.05)*4.*uTir*mix(.16,1.,uDia);
    c+=vec3(1.)*caja(d,dir(-2.3,.15),vec2(.09,.7),.05)*2.6*uTir*mix(.12,1.,uDia);
    c+=vec3(1.,.95,.88)*caja(d,dir(.55,.12),vec2(.30,.55),.30)*.32*uDia;
    c+=vec3(1.,.93,.85)*smoothstep(-.25,-1.,d.y)*.34*mix(.12,1.,uDia);
    c+=vec3(1.,.56,.24)*caja(d,dir(-.62,.80),vec2(.34,.24),.10)*11.*uLam;
    c+=vec3(1.,.62,.32)*smoothstep(.2,1.,dot(d,dir(-.62,.80)))*.22*uLam;
    c+=vec3(.36,.52,.86)*caja(d,dir(1.55,.30),vec2(.26,.52),.03)*1.5*uLam;
    gl_FragColor=vec4(c,1.);}`, uE);
  const pm = new T.PMREMGenerator(r); let rtP = null; const rtV = new T.WebGLRenderTarget(512, 256, {...MF, depthBuffer: false}); rtV.texture.mapping = T.EquirectangularReflectionMapping; let mV = -1;

  const luz = new T.DirectionalLight('#fff', 2); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); luz.shadow.normalBias = .00035; luz.shadow.bias = -.0002; luz.shadow.radius = 2.5;
  Object.assign(luz.shadow.camera, {left: -.13, right: .13, top: .13, bottom: -.13, near: .2, far: 1.4}); esc.add(luz, luz.target);

  // Fondo continuo de estudio, con el charco de luz que deja el sol.
  const uF = {uH: {value: C('#000')}, uM: {value: C('#000')}, uL: {value: C('#000')}, uK: {value: C('#000')}, uC: {value: new T.Vector2(.5, .5)}, uA: {value: 1}, uFoto: {value: null}, uCara: {value: 0}, uEsc: {value: new T.Vector2(1, 1)}, uDes: {value: new T.Vector2(0, 0)}, uSale: {value: 0}};
  const fondo = new T.Mesh(plano, new T.ShaderMaterial({depthTest: false, depthWrite: false, toneMapped: false, uniforms: uF, vertexShader: CUADRO,
    fragmentShader: `varying vec2 v;uniform vec3 uH,uM,uL,uK;uniform vec2 uC,uEsc,uDes;uniform float uA,uCara,uSale;uniform sampler2D uFoto;
     vec3 li(vec3 t){return mix(t/12.92,pow((t+.055)/1.055,vec3(2.4)),step(.04045,t));}
     void main(){vec3 f=vec3(0.);if(uCara>.5){vec2 q=(v-.5)*uEsc+.5+uDes;vec3 t=li(texture2D(uFoto,q).rgb);if(uSale>0.){for(int i=0;i<24;i++){float k=float(i)+1.,a=k*2.39996;t+=li(texture2D(uFoto,q+vec2(cos(a),sin(a))*sqrt(k)*uSale*vec2(.0075,.0100)).rgb);}t/=25.;}
       t=min(t,vec3(.985));f=t/pow(1.-pow(t,vec3(2.6)),vec3(1./2.6));if(uSale<=0.){gl_FragColor=vec4(f,1.);return;}}
      float y=v.y;vec3 c=mix(uL,uM,smoothstep(.02,.55,y));c=mix(c,uH,smoothstep(.42,1.02,y));
      vec2 u=vec2(uCara>.5?1.-v.x:v.x,v.y),d=(u-uC)*vec2(uA,1.);c+=uK*exp(-dot(d,d)*5.);vec2 e=(u-vec2(.12,.30))*vec2(uA*.75,1.6);c+=uK*.55*exp(-dot(e,e)*3.);if(uCara>.5)c=mix(f,c,uSale);gl_FragColor=vec4(c,1.);}`}));
  fondo.frustumCulled = false; fondo.renderOrder = -10; esc.add(fondo);

  const g = new T.Group(), raiz = new T.Group(); raiz.add(g); esc.add(raiz);
  const uM = {uCor: {value: -9}, uQm: {value: 0}, uCa: {value: 0}, uMa: {value: C('#000')}};
  const conAO = (m, extra) => { m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uM);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float _ao;varying float vAo;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=_ao;vO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo;varying vec3 vO;uniform vec3 uMa;uniform float uCa,uCor,uQm;' + (extra ? RUIDO : ''))
      .replace('#include <aomap_fragment>', `float nv=saturate(dot(geometryNormal,geometryViewDir));float oc=saturate(pow(nv+vAo,exp2(-16.*material.roughness-1.))-1.+vAo);oc=mix(oc,1.,.12);
        reflectedLight.indirectDiffuse*=vAo;reflectedLight.indirectSpecular*=oc;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=oc;\n#endif`);
    if (extra) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `if(uCa>.5){vec3 q=vO*vec3(64.,88.,40.);float w=n3(q+n3(q*1.4+3.)*1.3)*.8+n3(q*2.3)*.2;w+=.10*smoothstep(.004,-.022,vO.y)-.07*smoothstep(.004,.018,vO.y);float m=smoothstep(.40,.80,w);diffuseColor.rgb=mix(diffuseColor.rgb,uMa,m*m*.9);}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor*=.80+.5*n3(vO*vec3(420.,300.,260.))*n3(vO*60.);');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() {\nif(uCor>-1.&&smoothstep(uCor,uCor+.014,vO.z)<fract(52.9829189*fract(dot(gl_FragCoord.xy+uQm*7.31,vec2(.06711056,.00583715))))*.98+.01)discard;');
  }; return m; };
  const marco = conAO(new T.MeshPhysicalMaterial({roughness: .14, clearcoat: 1, clearcoatRoughness: .035, ior: 1.49, thickness: .0035}), true);

  // El cristal: una capa que filtra lo que hay detrás y otra que solo refleja, con el tono frío del antirreflejo.
  const uL = {uT: {value: C('#b06822')}, uS: {value: 0}};
  const VL = 'varying float y;void main(){y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const filtro = new T.ShaderMaterial({transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, uniforms: uL, vertexShader: VL,
    fragmentShader: `varying float y;uniform vec3 uT;uniform float uS;void main(){float k=smoothstep(-.021,.018,y);float d=mix(mix(.03,.24,k),mix(.34,.95,k),uS);
      gl_FragColor=vec4(pow(uT,vec3(d))*mix(mix(.97,.90,k),mix(.78,.42,k),uS),1.);}`});
  const brillo = new T.MeshPhysicalMaterial({color: '#000', roughness: .015, ior: 1.6, specularColor: C('#cfe6df'), specularIntensity: .5, transparent: true, depthWrite: false, blending: T.AdditiveBlending});

  const met = (c, ro, me = 1) => conAO(new T.MeshStandardMaterial({color: c, roughness: ro, metalness: me}));
  const OT = {Metal_Titanium_Black: met('#2f2f31', .33), BlackMetal: met('#0e0e0f', .42), Gunmetal_Chrome: met('#8b8b8e', .28), LogoBlack: met('#6d6a66', .3), Button_blue: met('#1b1b1e', .4),
    CamGlass: conAO(new T.MeshPhysicalMaterial({color: '#030408', roughness: .02, clearcoat: 1, clearcoatRoughness: .01, iridescence: .7, iridescenceIOR: 1.8, iridescenceThicknessRange: [240, 240]}))};

  const gltf = await new Promise((ok, mal) => { const d = new DRACOLoader().setDecoderPath(DRACO), l = new GLTFLoader().setDRACOLoader(d); l.load(MODELO, x => { d.dispose(); ok(x); }, p => alAvanzar && alAvanzar(Math.min(1, p.loaded / (p.total || 1494000))), mal); });
  gltf.scene.updateMatrixWorld(true);
  const tmp0 = new T.Vector3(), paraSombra = [], solidos = [], cristales = [], dentro = [], piezas = []; gltf.scene.traverse(o => o.isMesh && piezas.push(o));
  for (const o of piezas) {
    await respira();
    const n = o.material.name, src = o.geometry, geo = new T.BufferGeometry(); if (n === 'Logo_Glass_Lenses_Grey') continue;
    for (const k of ['position', 'normal', 'uv', '_ao']) { const a = src.attributes[k]; if (!a) continue;
      const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); geo.setAttribute(k, new T.BufferAttribute(f, a.itemSize)); }
    if (o.isSkinnedMesh) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { o.applyBoneTransform(i, tmp0.fromBufferAttribute(p, i)); p.setXYZ(i, tmp0.x, tmp0.y, tmp0.z); } }
    if (!geo.attributes._ao) geo.setAttribute('_ao', new T.BufferAttribute(new Float32Array(src.attributes.position.count).fill(1), 1));
    geo.setIndex(src.index); geo.applyMatrix4(o.matrixWorld); geo.translate(0, 0, .058); geo.computeBoundingSphere();
    if (/Glass_Lenses/.test(n)) { const a = new T.Mesh(geo, filtro), b = new T.Mesh(geo, brillo); a.renderOrder = 5; b.renderOrder = 6; g.add(a, b); cristales.push(b); paraSombra.push([geo, 1]); continue; }
    if (n === 'FakeInternalLight') conAO(o.material);
    const es = n === 'Frame_Shiny_Black', m = new T.Mesh(geo, es ? marco : OT[n] || o.material); m.castShadow = es; m.receiveShadow = true; g.add(m); if (n === 'FakeInternalLight') dentro.push(m); else if (n !== 'TempleTrans') solidos.push(m); if (es) paraSombra.push([geo, 0]);
  }

  // Sombra en el piso: la del sol, teñida por el cristal, y la del ambiente, que recoge la gafa por debajo.
  const eSom = new T.Scene(), gSom = new T.Group(); eSom.background = C('#fff'); eSom.add(gSom);
  const neg = new T.MeshBasicMaterial({color: '#000', side: T.DoubleSide, toneMapped: false}); for (const [geo, l] of paraSombra) { const m = new T.Mesh(geo, l ? filtro : neg); m.renderOrder = l; gSom.add(m); }
  const ojo = () => { const c = new T.OrthographicCamera(-.125, .125, .125, -.125, .1, 2); return {c, m: new T.Matrix4(), rt: new T.WebGLRenderTarget(640, 640), de(d) { c.position.copy(d).multiplyScalar(.9); c.up.set(0, Math.abs(d.y) > .98 ? 0 : 1, Math.abs(d.y) > .98 ? 1 : 0); c.lookAt(0, 0, 0); c.updateMatrixWorld(); this.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); r.setRenderTarget(this.rt); r.clear(); r.render(eSom, c); }}; };
  const oSol = ojo(), oCie = ojo();
  const uP = {tS: {value: oSol.rt.texture}, tD: {value: oCie.rt.texture}, mS: {value: oSol.m}, mD: {value: oCie.m}, uK: {value: .7}, uV: {value: 1}, uQ: {value: 0}};
  const piso = new T.Mesh(new T.PlaneGeometry(4, 4), new T.ShaderMaterial({transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, uniforms: uP,
    vertexShader: 'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `varying vec3 p;uniform sampler2D tS,tD;uniform mat4 mS,mD;uniform float uK,uV,uQ;float r(vec2 q){return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));}
     vec3 lee(sampler2D t,mat4 m,float R,float a){vec2 u=(m*vec4(p,1.)).xy*.5+.5;vec3 s=vec3(0.);for(int i=0;i<18;i++){float f=sqrt((float(i)+.5)/18.),k=float(i)*2.39996+a;vec2 q=u+vec2(cos(k),sin(k))*f*R;s+=(q.x<.004||q.y<.004||q.x>.996||q.y>.996)?vec3(1.):texture2D(t,q).rgb;}return s/18.;}
     void main(){float a=r(gl_FragCoord.xy+uQ*7.31)*6.283;float l=smoothstep(0.,.16,length(p.xz-vec2(0.,.05)));vec3 s=lee(tS,mS,mix(mix(.012,.055,l),.006,step(.5,uQ)),a),d=lee(tD,mD,mix(.085,.012,step(.5,uQ)),a);
      gl_FragColor=vec4(mix(vec3(1.),mix(d,s,uK)*mix(1.,.5+.5*dot(d,vec3(.333)),uK),uV),1.);}`}));
  piso.rotation.x = -Math.PI / 2; piso.position.y = -.0262; piso.renderOrder = -5; esc.add(piso);

  // Sumar tomas y revelar: halo, curva de película, viñeta y grano.
  const uS = {t: {value: rtS.texture}, a: {value: 1}}, eS = pase('varying vec2 v;uniform sampler2D t;uniform float a;void main(){gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(24.)),a);}', uS, {transparent: true, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor});
  const uB = {t: {value: rtA.texture}, a: {value: 1}}, eB = pase('varying vec2 v;uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;gl_FragColor=vec4(c*smoothstep(.75,2.2,max(c.r,max(c.g,c.b))),1.);}', uB);
  // El Look Cine de Moments (alma-app: Alma/CineReglas.swift, los mismos números): lo azul a teal, luces tibias, negros un poco levantados y la piel casi sin tocar. Se adapta a la noche y a la luz de casa.
  const CINE = `uniform float uNoc,uCas,uTin;
   float su(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
   vec3 cine(vec3 c){float kt=uTin>0.?.32:.35;c=clamp(c*vec3(pow(2.,kt*uTin*.25),1.,pow(2.,-kt*uTin*.75)),0.,1.);float te=.62*(1.-.35*uNoc)*(1.-.3*uCas),ga=mix(1.12,1.,uNoc),ne=mix(.024,.014,uNoc),lu=.022*(1.-.6*uCas);
    float d=c.r-c.b,p=0.;if(c.r>=c.g&&c.g>=c.b&&d>.0001){float s=d/c.r,o=(c.g-c.b)/d*60.;p=su(4.,12.,o)*(1.-su(36.,48.,o))*su(.10,.20,s)*(1.-su(.62,.78,s))*su(.12,.25,dot(c,vec3(.2126,.7152,.0722)));}
    float f=max(0.,c.b-c.r);f/=1.+1.2*f;float e=max(0.,c.g-max(c.r,c.b));e/=1.+7.*e;vec3 q=vec3(c.r-min(te*f,.75*c.r)+.25*e,c.g-.35*e,c.b-.20*f-min(.80*e,.6*c.b));
    float y=clamp(dot(q,vec3(.2126,.7152,.0722)),0.,1.),s=(1.-y)*(1.-y)*.014,l=y*y*lu;q+=vec3(-s+.6*l,.25*s+.1*l,.75*s-l);return ne+(.985-ne)*pow(clamp(mix(q,c,p),0.,1.),vec3(ga));}`;
  const uR = {uNoc: {value: 0}, uCas: {value: 0}, uTin: {value: 0}, t: {value: rtA.texture}, b: {value: rtB.texture}, uA: {value: 1}, uSolP: {value: new T.Vector2(0, .7)}, uSolC: {value: C('#000')}, uCara: {value: 0}, uGr: {value: .008}, uQ: {value: 0}};
  const eR = pase(`varying vec2 v;uniform sampler2D t,b;uniform float uA,uCara,uGr,uQ;uniform vec2 uSolP;uniform vec3 uSolC;${CINE}
   float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   void main(){vec3 c=texture2D(t,v).rgb;c+=(textureLod(b,v,1.5).rgb*.10+textureLod(b,v,3.).rgb*.09+textureLod(b,v,4.6).rgb*vec3(.10,.075,.062))*(1.-uCara);
    vec2 d=(v-uSolP)*vec2(uA,1.);float q=dot(d,d);c+=(1.-uCara)*uSolC*(.30*exp(-q*60.)+.05*exp(-q*7.)+.035*exp(-abs(d.y)*70.)*exp(-abs(d.x)*3.));
    vec2 w=v-.5;c*=1.-.42*(1.-uCara)*smoothstep(.12,.62,dot(w,w)*1.25);
    c=c/pow(1.+pow(c,vec3(2.6)),vec3(1./2.6));c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
    c=clamp(c,0.,1.);c=cine(mix(c,c*c*(3.-2.*c),.32*(1.-uCara)));c+=(h(gl_FragCoord.xy+uQ)-.5)*mix(.022,uGr,uCara);gl_FragColor=vec4(c,1.);}`, uR);

  let an = 1, al = 1, hE = -1, hV = -1, kM = 'negro'; const sol = new T.Vector3(), tmp = new T.Vector3(), foco = new T.Vector3(), rayo = new T.Raycaster(), X = new T.Vector3(), Y = new T.Vector3();
  const FON = {dia: ['#4f6b81', '#6f8089', '#867d73'], oro: ['#38445a', '#6f6362', '#856a58'], noc: ['#0a1018', '#161c23', '#25221f']}, tri = (i, h) => { const a = C(FON.noc[i]), b = C(FON.oro[i]), c = C(FON.dia[i]); return h < .4 ? a.lerp(b, paso(.08, .4, h)) : b.lerp(c, paso(.4, .8, h)); };
  let kS = 1, kL = 0, el = 1, rad = .1;
  const ambiente = h => {
    kS = paso(.16, .38, h); kL = 1 - paso(.08, .24, h); el = mez(.20, 1.0, paso(.25, 1, h)); const esSol = kS > kL; rad = esSol ? mez(.075, .10, h) : .17;
    sol.set(-Math.sin(.98) * Math.cos(el), Math.sin(el), Math.cos(.98) * Math.cos(el)); uE.uSol.value.copy(sol); const cs = C('#ff9d5c').lerp(C('#fff1de'), paso(.28, .72, h)); uE.uCs.value.copy(cs); uE.uDia.value = kS; uE.uLam.value = kL;
    luz.color.copy(esSol ? cs : C('#ff9a52')); luz.intensity = esSol ? 3.2 * kS : 1.5 * kL; if (!esSol) sol.set(-.40, .72, .57).normalize();
    uF.uH.value.copy(tri(0, h)); uF.uM.value.copy(tri(1, h)); uF.uL.value.copy(tri(2, h)); uF.uK.value.copy(cs).multiplyScalar(.12 * kS).add(C('#ffab6e').multiplyScalar(.03 * kL)); uP.uK.value = Math.max(.72 * kS, .50 * kL);
    uR.uSolC.value.copy(cs).multiplyScalar(.75 * kS).add(C('#ffa860').multiplyScalar(.16 * kL));
    /* En un aparato lento (api.lento, lo marca js/wearables.js) el reflejo del cielo se rehace en pasos más grandes mientras el sol se
       mueve; al quedarse quieto se rehace exacto, como en uno rápido (Hub #2331). */
    if (Math.abs(h - hE) > (api.lento ? .1 : .015) || (h !== hE && h === hV)) { hE = h; r.setRenderTarget(rtE); r.render(eE, uno); rtP = pm.fromEquirectangular(rtE.texture, rtP); esc.environment = rtP.texture; }
    hV = h;
  };

  const api = {
    raiz, g, cam, esc, r, uF, uR, piso, luz, T, uL, lento: false,
    talla(w, h, dpr) { an = w; al = h; r.setPixelRatio(dpr); r.setSize(w, h, false); const W = Math.round(w * dpr), H = Math.round(h * dpr); rtS.setSize(W, H); rtA.setSize(W, H); cam.aspect = w / h; uF.uA.value = uR.uA.value = w / h; },
    montura(k) { kM = k; const m = MONTURA[k]; marco.color.set(m.c); uM.uMa.value.set(m.m); uM.uCa.value = m.carey; if ((marco.transmission > 0) !== (m.t > 0)) marco.needsUpdate = true; marco.transmission = m.t; marco.attenuationColor.set(m.at); marco.attenuationDistance = m.d; for (const x of dentro) x.visible = m.t > .5; OT.LogoBlack.color.set(k === 'negro' ? '#29292b' : k === 'caoba' ? '#d9c391' : '#c4bcae'); OT.BlackMetal.color.set(k === 'negro' ? '#0e0e0f' : k === 'caoba' ? '#e0cc9c' : '#d8d2c6'); },
    cristal(c) { uL.uT.value.set(c); },
    // v: giro, alto, dist, mira {x,y,z} en la gafa, h (0 noche, 1 mediodía), uv (cristal), x/y en pantalla, foco. n: número de toma; 0 empieza de nuevo.
    pinta(v, n) {
      ambiente(v.h); uR.uNoc.value = 1 - paso(.12, .30, v.h); uR.uCas.value = uR.uTin.value = 0; uL.uS.value = v.uv; g.rotation.y = gSom.rotation.y = v.giro; uR.uSolP.value.set(v.sx, v.sy); g.updateMatrixWorld();
      const j = n > 0, a1 = hal(n + 1, 2), a2 = hal(n + 1, 3), b1 = hal(n + 1, 5), b2 = hal(n + 1, 7);
      tmp.copy(sol); if (j) { X.set(0, 1, 0).cross(sol).normalize(); Y.crossVectors(sol, X); const R = rad * Math.sqrt(b1), f = b2 * 6.2832; tmp.addScaledVector(X, Math.cos(f) * R).addScaledVector(Y, Math.sin(f) * R).normalize(); }
      luz.position.copy(tmp).multiplyScalar(.8); luz.shadow.radius = j ? 1 : 3; oSol.de(tmp);
      if (j) { const z = Math.sqrt(1 - .92 * a1), q = Math.sqrt(1 - z * z), f = a2 * 6.2832; tmp.set(q * Math.cos(f), z, q * Math.sin(f)); } else tmp.set(0, 1, 0); oCie.de(tmp); uP.uQ.value = n;
      tmp.copy(v.mira).applyAxisAngle(Y.set(0, 1, 0), v.giro); const ca = Math.cos(v.alto), sa = Math.sin(v.alto);
      cam.fov = 24; cam.up.set(0, 1, 0); cam.position.set(tmp.x, tmp.y + sa * v.dist, tmp.z + ca * v.dist); cam.lookAt(tmp); uP.uV.value = paso(-.02, .07, cam.position.y + .0262);
      if (j) { cam.updateMatrixWorld(); foco.set(0, 0, -v.foco).applyMatrix4(cam.matrixWorld); const R = v.dist * .0052 * Math.sqrt(b2), f = b1 * 6.2832; X.setFromMatrixColumn(cam.matrixWorld, 0); Y.setFromMatrixColumn(cam.matrixWorld, 1); cam.position.addScaledVector(X, Math.cos(f) * R).addScaledVector(Y, Math.sin(f) * R); cam.lookAt(foco); }
      cam.setViewOffset(an, al, -v.x * an / 2 + (j ? a1 - .5 : 0), v.y * al / 2 + (j ? a2 - .5 : 0), an, al); cam.updateProjectionMatrix(); uF.uC.value.set(.5 + v.x / 2, .55 + v.y / 2);
      this.toma(n);
    },
    toma(n) {
      r.setRenderTarget(rtS); r.clear(); r.render(esc, cam); r.setRenderTarget(rtA); uS.a.value = 1 / (n + 1); r.render(eS, uno);
      if (n < 2 || n % 4 === 3) { r.setRenderTarget(rtB); r.render(eB, uno); } r.setRenderTarget(null); r.render(eR, uno);
    },
    // En la cara: la cámara es la de la foto y la gafa va con la postura de la cabeza.
    cara(si) { uE.uVivo.value = si ? 1 : 0; hE = -1; mV = -1; if (!si) { r.setRenderTarget(rtV); r.clear(); r.setRenderTarget(null); uE.uAire.value = null; } uF.uCara.value = uR.uCara.value = si ? 1 : 0; uF.uSale.value = 0; piso.visible = !si; uM.uCor.value = si ? -.030 : -9; raiz.matrixAutoUpdate = !si; if (!si) { raiz.position.set(0, 0, 0); raiz.quaternion.identity(); raiz.scale.setScalar(1); raiz.updateMatrix(); luz.target.position.set(0, 0, 0); esc.environmentIntensity = 1; luz.shadow.normalBias = .00035; } },
    pintaCara(v, n) {
      const j = n > 0, a1 = hal(n + 1, 2), a2 = hal(n + 1, 3), b1 = hal(n + 1, 5), b2 = hal(n + 1, 7); if (!j && mV !== v.medida) { mV = v.medida; uE.uSol.value.copy(v.sol); uE.uCs.value.copy(v.tinte); uE.uDura.value = v.dura; uE.uGan.value = Math.min(14, (v.cuarto || 4) * .5); uE.uAire.value = v.aire; r.setRenderTarget(rtV); r.render(eE, uno); rtP = pm.fromEquirectangular(rtV.texture, rtP); esc.environment = rtP.texture; } uL.uS.value = v.uv; uM.uQm.value = n; g.rotation.y = gSom.rotation.y = 0; raiz.matrix.copy(v.pose); raiz.matrixWorldNeedsUpdate = true; raiz.updateMatrixWorld(true);
      const tn = Math.max(-1, Math.min(1, Math.log2(Math.max(.05, v.tinte.b) / Math.max(.05, v.tinte.r)))) * .6; uR.uTin.value = tn; uR.uCas.value = Math.max(0, -tn); uR.uNoc.value = 1 - paso(.12, .30, v.luz * .45);
      esc.environmentIntensity = v.luz * .74; luz.intensity = mez(1.0, 2.6, v.dura) * v.luz; luz.color.copy(v.tinte); sol.copy(v.sol); if (sol.y < .34) { sol.y = .34; sol.normalize(); } uR.uGr.value = mez(.030, .006, Math.min(1, v.luz)); uR.uQ.value = (uR.uQ.value * 1.7 + 13.1) % 97; tmp.copy(sol); if (j) { X.set(0, 1, 0).cross(sol).normalize(); Y.crossVectors(sol, X); const R = .13 * Math.sqrt(b1), f = b2 * 6.2832; tmp.addScaledVector(X, Math.cos(f) * R).addScaledVector(Y, Math.sin(f) * R).normalize(); }
      foco.setFromMatrixPosition(raiz.matrixWorld); luz.target.position.copy(foco); luz.position.copy(foco).addScaledVector(tmp, .8); luz.shadow.radius = j ? 1 : 3; const inv = new T.Matrix4().extractRotation(raiz.matrixWorld).invert(); oSol.de(tmp.transformDirection(inv));
      if (j) { const z = Math.sqrt(1 - .8 * a1), q = Math.sqrt(1 - z * z), f = a2 * 6.2832; tmp.set(q * Math.cos(f), q * Math.sin(f) * .7 + .35, z).normalize(); } else tmp.set(0, .45, .9).normalize(); oCie.de(tmp); uP.uQ.value = n;
      cam.position.set(0, 0, 0); cam.quaternion.identity(); cam.fov = 63; cam.aspect = v.W / v.H; const e = v.e, W = v.W * e, H = v.H * e, x = v.cx * W - an / 2, y = v.cy * H - al / 2; cam.setViewOffset(W, H, x + (j ? a1 - .5 : 0), y + (j ? a2 - .5 : 0), an, al); cam.updateProjectionMatrix();
      uF.uEsc.value.set(an / W, al / H); uF.uDes.value.set(v.cx - .5, .5 - v.cy); this.toma(n); cam.aspect = an / al;
    }, sombras: {oSol, oCie}, VC: uM,
    // Punto de la gafa que hay bajo el dedo (x, y de -1 a 1), en sus propias coordenadas.
    golpe(x, y) { rayo.setFromCamera({x, y}, cam); const h = rayo.intersectObjects([...solidos, ...cristales], false)[0]; return h ? {p: g.worldToLocal(h.point.clone()), d: h.distance} : null; },
    proyecta(p, n) { const w = tmp.set(...p).applyMatrix4(g.matrixWorld), a = X.copy(cam.position).sub(w).normalize(), c = Y.set(...n).normalize().transformDirection(g.matrixWorld).dot(a), d = cam.position.distanceTo(w); w.project(cam); return {x: w.x, y: w.y, c, d}; },
    tapado(p) { const w = new T.Vector3(...p).applyMatrix4(g.matrixWorld), d = w.distanceTo(cam.position); rayo.set(cam.position, w.sub(cam.position).normalize()); const h = rayo.intersectObjects(solidos, false)[0]; return !!h && h.distance < d - .0035; }
  };
  // Calentar: cada material se compila y se estrena en su propia tarea, con el mismo destino, luces y reflejo que tendrá al pintar; así
  // el primer cuadro ya no compila nada. Si algo no coincide, se compila en el primer cuadro, como antes.
  const estrena = (e, c, rt, como = e) => { r.setRenderTarget(rt); for (const m of r.compile(e, c, como)) { const pr = r.properties.get(m).currentProgram; if (pr) pr.getUniforms(); } r.setRenderTarget(null); };
  ambiente(0); await respira(); oSol.de(sol); oCie.de(sol); await respira();
  const vistos = new Set();
  for (const o of [fondo, piso, ...g.children]) { if (vistos.has(o.material)) continue; vistos.add(o.material); const x = new T.Mesh(o.geometry, o.material); x.castShadow = o.castShadow; x.receiveShadow = o.receiveShadow; const e = new T.Scene(); e.add(x); estrena(e, cam, rtS, esc); await respira(); }
  estrena(eS, uno, rtA); estrena(eB, uno, rtB); await respira(); estrena(eR, uno, null); await respira();
  return api;
}
