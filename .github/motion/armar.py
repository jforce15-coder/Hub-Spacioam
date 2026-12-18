"""Estudio de motion · armar. Decisión 119 (docs/decisiones/119-estudio-de-motion-hyperframes.md): del guion ya medido a la composición HyperFrames (index.html).

Es puro: recibe el guion validado, el tiempo de cada escena, las palabras con su tiempo y los archivos que ya están en
assets/, y escribe el HTML. No llama a la red ni al Hub. Lo usan hacer_video.py (el workflow «Hacer video») y la prueba
.github/motion.js (que lo corre con un guion de ejemplo y revisa el contrato de HyperFrames).

El estilo es el de Alma (ds/tokens/colors.css): alabastro, tinta, durazno solo como acento gráfico (nunca texto); Valky
para lo grande y Montserrat para lo demás; la roca oficial (docs/plantillas/roca-quieta-grande.svg), nunca dibujada a mano.
Todo lo que se ve depende solo del tiempo de la línea de tiempo (contrato de HyperFrames): nada de Date.now(), azar sin
semilla, temporizadores ni repeticiones infinitas.
"""
import html
import json

FORMATOS = {'9:16': (1080, 1920), '16:9': (1920, 1080), '1:1': (1080, 1080)}
ESTILOS = {
    'claro': {'fondo': '#FAFAFA', 'fondo2': '#F5F3F0', 'tinta': '#3E3F3F', 'suave': '#6F6867', 'acento': '#E9826A',
              'neon': '#F2755A', 'pildora': 'rgba(250,250,250,0.92)', 'sub': 'rgba(62,63,63,0.45)'},
    # noche: el negro mate del estilo clay (--mapa-base, ds/tokens/mapa.json) con la luz en tinta (--color-ink)
    'noche': {'fondo': '#2E2D2C', 'fondo2': '#3E3F3F', 'tinta': '#FAFAFA', 'suave': '#D8D4CE', 'acento': '#E9826A',
              'neon': '#F2755A', 'pildora': 'rgba(20,20,20,0.78)', 'sub': 'rgba(250,250,250,0.5)'},
}
TIPOS = ('titulo', 'arte', 'lista', 'roca', '3d', 'logo')
SALIDA = 0.35   # lo que dura la salida de cada escena (s)
ROCA_CAJA = 2.1   # roca.svg (hacer_video.py) va con viewBox -105..105: la piedra es 1/2,1 de la caja


def e(t):
    return html.escape(str(t or ''), quote=True)


def n(x):
    return float('%.3f' % float(x))


def palabras_span(texto, clase='p'):
    return ' '.join('<span class="%s"><span class="pi">%s</span></span>' % (clase, e(w)) for w in str(texto).split())


def caja(W, H, subtitulos):
    """Dónde va el contenido de cada escena (deja libre la banda de los subtítulos)."""
    if W < H:   # 9:16: los subtítulos terminan en y 1248 (672 px del borde, el mínimo de todas las zonas seguras)
        return {'top': 0.10, 'bottom': 0.40 if subtitulos else 0.12, 'lados': 0.09}
    if W == H:
        return {'top': 0.08, 'bottom': 0.26 if subtitulos else 0.10, 'lados': 0.08}
    return {'top': 0.10, 'bottom': 0.24 if subtitulos else 0.10, 'lados': 0.08}


def escena_html(i, es, t0, dur, W, H, assets):
    tipo = es['tipo']
    k = min(W, H) / 1080.0
    ide = 'e%d' % (i + 1)
    cuerpo = ''
    if tipo == 'titulo':
        cuerpo = ('<div class="cont centro"><h1 class="titulo" style="font-size:%dpx">%s</h1><div class="raya"></div>%s</div>'
                  % (round(132 * k), palabras_span(es.get('texto')),
                     '<p class="bajada" style="font-size:%dpx">%s</p>' % (round(40 * k), e(es['bajada'])) if es.get('bajada') else ''))
    elif tipo == 'arte':
        img = assets.get(i)
        fondo = ('<img class="arte-img" src="%s" alt="">' % e(img)) if img else '<div class="arte-vacio"></div>'
        cuerpo = ('<div class="arte">%s<div class="velo"></div></div><div class="cont arriba"><h2 class="titulo claro" style="font-size:%dpx">%s</h2></div>'
                  % (fondo, round(96 * k), palabras_span(es.get('texto'))))
    elif tipo == 'lista':
        items = ''.join('<li class="item" style="font-size:%dpx"><i class="punto"></i><span>%s</span></li>' % (round(46 * k), e(p))
                        for p in (es.get('puntos') or [])[:5])
        cuerpo = ('<div class="cont"><h2 class="titulo" style="font-size:%dpx">%s</h2><ul class="lista">%s</ul></div>'
                  % (round(84 * k), palabras_span(es.get('texto')), items))
    elif tipo == 'roca':
        lado = round(300 * k * ROCA_CAJA)   # la piedra mide 300 px (a 1080); la caja incluye su halo oficial
        cuerpo = ('<div class="cont centro"><img class="roca" src="assets/roca.svg" alt="Alma" style="width:%dpx;height:%dpx;margin:-%dpx 0">'
                  '<h2 class="titulo" style="font-size:%dpx">%s</h2></div>'
                  % (lado, lado, round(lado * 0.25), round(80 * k), palabras_span(es.get('texto'))))
    elif tipo == '3d':
        cuerpo = ('<canvas class="lienzo3d" id="c%s" width="%d" height="%d"></canvas><div class="cont abajo">'
                  '<h2 class="titulo" style="font-size:%dpx">%s</h2></div>' % (ide, W, H, round(84 * k), palabras_span(es.get('texto'))))
    elif tipo == 'logo':
        letras = ''.join('<span class="letra">%s</span>' % e(c) for c in 'SPACIO')
        cuerpo = ('<div class="cont centro"><img class="roca roca-cae" src="assets/roca.svg" alt="Alma" style="width:%dpx;height:%dpx;margin:-%dpx 0">'
                  '<svg class="chispa" viewBox="260 8 80 72" style="width:%dpx"><path d="M300 8 C 302 32, 308 40, 340 44 C 308 48, 302 56, 300 80 C 298 56, 292 48, 260 44 C 292 40, 298 32, 300 8 Z"/></svg>'
                  '<div class="marca" style="font-size:%dpx">%s</div>'
                  '<div class="am" style="font-size:%dpx"><span>A</span><i class="am-raya"></i><span>M</span></div>%s</div>'
                  % (round(200 * k * ROCA_CAJA), round(200 * k * ROCA_CAJA), round(200 * k * ROCA_CAJA * 0.3), round(60 * k), round(170 * k), letras, round(34 * k),
                     '<p class="bajada" style="font-size:%dpx">%s</p>' % (round(40 * k), e(es['texto'])) if es.get('texto') else ''))
    return ('<section id="%s" class="clip escena t-%s" data-start="%s" data-duration="%s" data-track-index="%d">%s</section>'
            % (ide, tipo, n(t0), n(dur), 1 + (i % 2), cuerpo))


def escena_js(i, es, t0, dur, W, H):
    s = '#e%d' % (i + 1)
    fin = n(t0 + dur - SALIDA)
    tipo = es['tipo']
    L = []
    if tipo in ('titulo', 'roca', 'lista', '3d', 'arte'):
        L.append('tl.fromTo("%s .p .pi",{yPercent:110},{yPercent:0,duration:0.7,ease:"expo.out",stagger:0.07},%s);' % (s, n(t0 + 0.15)))
    if tipo == 'titulo':
        L.append('tl.fromTo("%s .raya",{scaleX:0},{scaleX:1,duration:0.6,ease:"power3.inOut"},%s);' % (s, n(t0 + 0.5)))
        L.append('tl.fromTo("%s .bajada",{opacity:0,y:24},{opacity:1,y:0,duration:0.6,ease:"power3.out"},%s);' % (s, n(t0 + 0.8)))
    if tipo == 'arte':
        L.append('tl.fromTo("%s .arte",{scale:1.14},{scale:1,duration:%s,ease:"none"},%s);' % (s, n(dur), n(t0)))
        L.append('tl.fromTo("%s .arte",{opacity:0},{opacity:1,duration:0.5,ease:"power2.out"},%s);' % (s, n(t0)))
    if tipo == 'lista':
        m = max(1, len((es.get('puntos') or [])[:5]))
        paso = max(0.35, (dur - 1.4) / m)
        L.append('tl.fromTo("%s .item",{opacity:0,x:-40},{opacity:1,x:0,duration:0.55,ease:"back.out(1.6)",stagger:%s},%s);' % (s, n(paso), n(t0 + 0.7)))
        L.append('tl.fromTo("%s .punto",{scale:0},{scale:1,duration:0.45,ease:"elastic.out(1,0.5)",stagger:%s},%s);' % (s, n(paso), n(t0 + 0.75)))
    if tipo == 'roca':
        ciclos = max(0, int((dur - 0.8) / 1.6) - 1)
        L.append('tl.fromTo("%s .roca",{y:-60,opacity:0,scale:0.9},{y:0,opacity:1,scale:1,duration:0.8,ease:"back.out(1.4)"},%s);' % (s, n(t0)))
        L.append('tl.to("%s .roca",{y:-22,duration:0.8,ease:"sine.inOut",yoyo:true,repeat:%d},%s);' % (s, ciclos * 2 + 1, n(t0 + 0.8)))
    if tipo == 'logo':
        # Caída con peso (Physics and Motion): cae pesada, aplasta al tocar y se asienta con un rebote corto.
        L.append('tl.fromTo("%s .roca-cae",{y:-%d,opacity:1},{y:0,duration:0.55,ease:"power2.in"},%s);' % (s, round(H * 0.55), n(t0)))
        L.append('tl.to("%s .roca-cae",{scaleY:0.86,scaleX:1.1,duration:0.09,ease:"power1.out",transformOrigin:"50%% 100%%"},%s);' % (s, n(t0 + 0.55)))
        L.append('tl.to("%s .roca-cae",{scaleY:1,scaleX:1,duration:0.6,ease:"elastic.out(1,0.45)"},%s);' % (s, n(t0 + 0.64)))
        L.append('tl.fromTo("%s .chispa",{scale:0,rotate:-90},{scale:1,rotate:0,duration:0.7,ease:"back.out(2)"},%s);' % (s, n(t0 + 0.9)))
        L.append('tl.fromTo("%s .letra",{opacity:0,y:40,filter:"blur(8px)"},{opacity:1,y:0,filter:"blur(0px)",duration:0.6,ease:"power3.out",stagger:0.06},%s);' % (s, n(t0 + 1.0)))
        L.append('tl.fromTo("%s .am-raya",{scaleX:0},{scaleX:1,duration:0.6,ease:"power3.inOut"},%s);' % (s, n(t0 + 1.5)))
        L.append('tl.fromTo("%s .am span, %s .bajada",{opacity:0},{opacity:1,duration:0.5},%s);' % (s, s, n(t0 + 1.7)))
    # La salida: el contenido se va suave (la escena siguiente entra con su propio movimiento).
    if dur > 1.2:
        L.append('tl.to("%s .cont",{opacity:0,y:-20,duration:%s,ease:"power2.in"},%s);' % (s, SALIDA, fin))
    return '\n'.join(L)


def grupos_subtitulos(palabras, max_palabras=4, hueco=0.45):
    """Palabras → grupos de 1 a 4 (cortan en pausas y en puntuación). Una palabra por entrada; tiempo por posición."""
    grupos, g = [], []
    for k, w in enumerate(palabras):
        if g and (len(g) >= max_palabras or w['i'] - g[-1]['f'] > hueco):
            grupos.append(g)
            g = []
        g.append(w)
        if w['t'][-1:] in '.,;:!?…':
            grupos.append(g)
            g = []
    if g:
        grupos.append(g)
    return grupos


def subtitulos(palabras, total, tinta):
    hs, js = [], []
    gs = grupos_subtitulos(palabras)
    for j, g in enumerate(gs):
        ini = max(0.1, g[0]['i'] - 0.05)
        fin = (gs[j + 1][0]['i'] - 0.07) if j + 1 < len(gs) else g[-1]['f'] + 0.5
        fin = min(total, max(fin, g[-1]['f'], ini + 0.15))
        spans = ' '.join('<span class="w" id="w%d_%d">%s</span>' % (j, x, e(w['t'])) for x, w in enumerate(g))
        hs.append('<div id="g%d" class="clip grupo" data-start="%s" data-duration="%s" data-track-index="3"><div class="pildora">%s</div></div>'
                  % (j, n(ini), n(fin - ini), spans))
        js.append('tl.fromTo("#g%d .pildora",{opacity:0,y:16},{opacity:1,y:0,duration:0.18,ease:"power2.out"},%s);' % (j, n(ini)))
        for x, w in enumerate(g):
            # La palabra que suena se enciende (tinta) y crece un poco; el durazno no carga texto (ds/tokens/colors.css).
            js.append('tl.to("#w%d_%d",{color:"%s",scale:1.06,duration:0.08},%s);' % (j, x, tinta, n(w['i'])))
            js.append('tl.to("#w%d_%d",{scale:1,duration:0.12},%s);' % (j, x, n(max(w['i'] + 0.09, w['f']))))
    return '\n'.join(hs), '\n'.join(js)


TRES_D = r"""
<script src="assets/three.min.js"></script>
<script>
(function(){
  /* La escena 3D (Three.js): la piedra de Alma, alabastro, flotando con piedritas alrededor. Se dibuja solo desde el
     tiempo que manda HyperFrames (hf-seek): sin bucle de cuadros ni reloj propio. */
  var escenas = __ESCENAS3D__;
  var hechos = escenas.map(function(sc){
    var c = document.getElementById(sc.canvas);
    var r = new THREE.WebGLRenderer({canvas:c, antialias:true, alpha:true, preserveDrawingBuffer:true});
    r.setPixelRatio(1); r.setSize(c.width, c.height, false);
    var esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, c.width/c.height, 0.1, 100);
    cam.position.set(0, 0.3, 9.5);
    esc.add(new THREE.HemisphereLight(0xffffff, 0x938b8a, 0.55));
    var luz = new THREE.DirectionalLight(0xffffff, 0.75); luz.position.set(3, 4, 5); esc.add(luz);
    var borde = new THREE.PointLight(0xe9826a, 1.4, 20); borde.position.set(-3, -1, 2); esc.add(borde);
    var mat = new THREE.MeshStandardMaterial({color:0xe9e5df, roughness:0.42, metalness:0.05});
    var g = new THREE.SphereGeometry(1.25, 96, 64), p = g.attributes.position, v = new THREE.Vector3();
    for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); var s = 1 + 0.06*Math.sin(v.x*3.1)*Math.cos(v.y*2.3) - 0.12*Math.max(0, -v.y); p.setXYZ(i, v.x*s, v.y*s*0.92, v.z*s); }
    g.computeVertexNormals();
    var piedra = new THREE.Mesh(g, mat); esc.add(piedra);
    var aro = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.012, 8, 160), new THREE.MeshBasicMaterial({color:0xe9826a, transparent:true, opacity:0.55}));
    aro.rotation.x = Math.PI/2.4; esc.add(aro);
    var chicas = [], semilla = 7;
    function azar(){ semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; }
    for (var k = 0; k < 9; k++) {
      var m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08 + azar()*0.1, 2), new THREE.MeshStandardMaterial({color: k % 3 ? 0xd8d4ce : 0xe9826a, roughness:0.5}));
      m.userData = {r: 2.1 + azar()*0.9, f: azar()*6.28, v: 0.25 + azar()*0.35, y: (azar()-0.5)*1.6}; chicas.push(m); esc.add(m);
    }
    return {sc:sc, r:r, esc:esc, cam:cam, piedra:piedra, aro:aro, chicas:chicas};
  });
  function dibujar(t){
    hechos.forEach(function(h){
      var lt = Math.max(0, Math.min(h.sc.dur, t - h.sc.t0)), ent = Math.min(1, lt/1.1), ee = 1 - Math.pow(1 - ent, 3);
      h.piedra.position.y = Math.sin(lt*1.6)*0.12 + (1-ee)*-1.6;
      h.piedra.rotation.y = lt*0.45; h.piedra.rotation.x = Math.sin(lt*0.7)*0.15;
      h.piedra.scale.setScalar(0.7 + 0.3*ee);
      h.aro.rotation.z = lt*0.3; h.aro.material.opacity = 0.55*ee;
      h.chicas.forEach(function(m){ var a = m.userData.f + lt*m.userData.v; m.position.set(Math.cos(a)*m.userData.r, m.userData.y + Math.sin(lt+m.userData.f)*0.1, Math.sin(a)*m.userData.r*0.6); m.visible = ee > 0.2; });
      h.r.render(h.esc, h.cam);
    });
  }
  window.addEventListener("hf-seek", function(ev){ dibujar(ev.detail.time); });
  dibujar(0);
})();
</script>
"""


def armar(guion, tiempos, palabras, assets, voz=None):
    """guion validado · tiempos [(inicio, duración)] por escena · palabras [{t, i, f}] en tiempo del video ·
    assets {índice de escena: 'assets/arte-1.jpg'} · voz 'assets/voz.mp3' o None. Devuelve el HTML."""
    W, H = FORMATOS[guion.get('formato') or '9:16']
    C = ESTILOS.get(guion.get('estilo') or 'claro', ESTILOS['claro'])
    total = n(tiempos[-1][0] + tiempos[-1][1])
    subs = bool(guion.get('subtitulos', True)) and bool(palabras)
    cj = caja(W, H, subs)
    k = min(W, H) / 1080.0
    escenas = guion['escenas']
    sh = '\n'.join(escena_html(i, es, t0, d, W, H, assets) for i, (es, (t0, d)) in enumerate(zip(escenas, tiempos)))
    sj = '\n'.join(escena_js(i, es, t0, d, W, H) for i, (es, (t0, d)) in enumerate(zip(escenas, tiempos)))
    gh, gj = subtitulos(palabras, total, C['tinta']) if subs else ('', '')
    tres = [{'canvas': 'ce%d' % (i + 1), 't0': t0, 'dur': d} for i, (es, (t0, d)) in enumerate(zip(escenas, tiempos)) if es['tipo'] == '3d']
    sub_y = (1920 - 1248) if W < H else round(110 * k)
    css = """
@font-face{font-family:"Valky";src:url("assets/fonts/Valky-Regular.otf") format("opentype");font-weight:400}
@font-face{font-family:"Valky";src:url("assets/fonts/Valky-Semibold.otf") format("opentype");font-weight:600}
:root{--fondo:%(fondo)s;--fondo2:%(fondo2)s;--tinta:%(tinta)s;--suave:%(suave)s;--acento:%(acento)s;--neon:%(neon)s;--pildora:%(pildora)s;--sub:%(sub)s}
*{margin:0;padding:0;box-sizing:border-box}
html,body{margin:0;width:%(W)dpx;height:%(H)dpx;overflow:hidden;background:var(--fondo)}
#root{position:relative;width:100%%;height:100%%;font-family:"Montserrat",sans-serif;color:var(--tinta)}
#fondo{position:absolute;inset:0}
.fondo-in{position:absolute;inset:0;background:radial-gradient(120%% 80%% at 50%% 0%%,var(--fondo2) 0%%,var(--fondo) 60%%)}
.fondo-luz{position:absolute;width:%(luz)dpx;height:%(luz)dpx;border-radius:50%%;left:50%%;top:38%%;margin:-%(luzm)dpx 0 0 -%(luzm)dpx;background:radial-gradient(circle,rgba(233,130,106,0.16) 0%%,rgba(233,130,106,0) 65%%)}
.escena{position:absolute;inset:0;overflow:hidden}
.cont{position:absolute;left:%(lados).1f%%;right:%(lados).1f%%;top:%(top).1f%%;bottom:%(bottom).1f%%;display:flex;flex-direction:column;justify-content:center}
.cont.centro{align-items:center;text-align:center}
.cont.arriba{justify-content:flex-start}
.cont.abajo{justify-content:flex-end;text-align:center;align-items:center}
.titulo{font-family:"Valky",serif;font-weight:400;line-height:1.04;letter-spacing:-0.01em;color:var(--tinta)}
.titulo.claro{color:#FAFAFA;text-shadow:0 2px 24px rgba(0,0,0,0.25)}
.p{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:0.08em}
.pi{display:inline-block}
.raya{width:%(raya)dpx;height:%(grosor)dpx;background:var(--acento);margin-top:%(m1)dpx;transform-origin:0 50%%;border-radius:4px}
.bajada{font-weight:500;color:var(--suave);margin-top:%(m1)dpx;max-width:85%%;line-height:1.35}
.lista{list-style:none;margin-top:%(m2)dpx;display:flex;flex-direction:column;gap:%(m1)dpx}
.item{display:flex;align-items:center;gap:%(m1)dpx;font-weight:500;color:var(--tinta);line-height:1.25}
.punto{flex:none;width:%(punto)dpx;height:%(punto)dpx;border-radius:50%%;background:var(--acento);display:inline-block}
.arte{position:absolute;inset:0}
.arte-img{width:100%%;height:100%%;object-fit:cover;display:block}
.arte-vacio{position:absolute;inset:0;background:linear-gradient(160deg,#D8D4CE,#938B8A)}
.velo{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,20,20,0.45) 0%%,rgba(20,20,20,0) 38%%,rgba(20,20,20,0) 62%%,rgba(20,20,20,0.35) 100%%)}
.roca{display:block;position:relative}
.lienzo3d{position:absolute;inset:0;width:100%%;height:100%%}
.chispa{fill:var(--tinta);display:block;margin-top:%(m1)dpx}
.marca{font-family:"Valky",serif;letter-spacing:0.06em;line-height:1;margin-top:%(m1)dpx}
.letra{display:inline-block}
.am{display:flex;align-items:center;gap:%(m1)dpx;font-family:"Valky",serif;letter-spacing:0.2em;margin-top:%(m1)dpx}
.am-raya{display:inline-block;width:%(raya)dpx;height:2px;background:var(--tinta);transform-origin:50%% 50%%}
.grupo{position:absolute;left:0;right:0;bottom:%(suby)dpx;display:flex;justify-content:center;pointer-events:none}
.pildora{background:var(--pildora);border-radius:999px;padding:%(pv)dpx %(ph)dpx;font-weight:600;font-size:%(subf)dpx;line-height:1.2;max-width:86%%;text-align:center;box-shadow:0 6px 30px rgba(0,0,0,0.08)}
.w{display:inline-block;color:var(--sub)}
""" % dict(C, W=W, H=H, lados=cj['lados'] * 100, top=cj['top'] * 100, bottom=cj['bottom'] * 100,
           raya=round(160 * k), grosor=max(4, round(8 * k)), m1=round(26 * k), m2=round(48 * k), punto=round(22 * k),
           suby=sub_y, pv=round(16 * k), ph=round(30 * k), subf=round(50 * k), luz=round(1100 * k), luzm=round(550 * k))
    audio = ('<audio id="voz" src="%s" data-start="0" data-track-index="4"></audio>' % e(voz)) if voz else ''
    return """<!doctype html>
<html lang="es" data-resolution="%(res)s">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=%(W)d, height=%(H)d">
<title>%(titulo)s</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>%(css)s</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="%(total)s" data-width="%(W)d" data-height="%(H)d">
<div id="fondo" class="clip" data-start="0" data-duration="%(total)s" data-track-index="0"><div class="fondo-in"></div><div class="fondo-luz"></div></div>
%(escenas)s
%(subs)s
%(audio)s
</div>
%(tres)s
<script>
const tl = gsap.timeline({ paused: true });
tl.fromTo(".fondo-luz",{scale:0.9,opacity:0.6},{scale:1.15,opacity:1,duration:%(total)s,ease:"sine.inOut"},0);
%(sj)s
%(gj)s
window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body>
</html>
""" % dict(res='portrait' if W < H else ('square' if W == H else 'landscape'), W=W, H=H, titulo=e(guion.get('titulo')), css=css,
           total=total, escenas=sh, subs=gh, audio=audio, tres=TRES_D.replace('__ESCENAS3D__', json.dumps(tres)) if tres else '',
           sj=sj, gj=gj)
