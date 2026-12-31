from geo import *
from geo import torta,en
def M(l,g=0,x=0,y=0,z=0,s=1): return [o.k(s,s,s).r('z',g).t(x,y,z).m(b) for o,b in l]
def sarten():
    p=[(0,.0),(1.25,0),(1.3,.02),(1.5,.42),(1.53,.44),(1.55,.43),(1.55,.41),(1.32,-.03),(1.27,-.05),(0,-.05)][::-1]
    c=curva([(1.6,0,.42),(1.9,0,.48),(2.4,0,.56),(3.1,0,.6)],40);u=np.linspace(0,1,len(c))
    ma=tubo(c,.085+.03*np.sin(u*3.1)**2+.02*u,1.5);ho=loft(bev(.05,.02),.16,.1,.02,48).r('y',-10).t(1.56,0,.36)
    return [(loft([(d,z+.06) for d,z in p],n=180,cap=(False,False)),HIERRO),(ma,MADERA),(ho,ACERO_M)]
def asa(w,z,x,s=1,r=.055): return tubo(curva([(x,-w,z),(x+s*.2,-w*.95,z+.02),(x+s*.3,-w*.4,z+.04),(x+s*.3,w*.4,z+.04),(x+s*.2,w*.95,z+.02),(x,w,z)],40),r)
def plancha():
    o=[(loft([(0,.08),(.0,.08),(.06,.09),(.1,.22),(.14,.24),(.17,.22),(.17,.06),(.12,.0),(-.2,0)],1.35,.8,.2,120,(True,True)),HIERRO)]
    o[0]=(loft([(-.2,0),(.12,0),(.17,.06),(.17,.22),(.14,.24),(.1,.22),(.06,.1),(0,.08),(-.19,.08)],1.35,.8,.2,120),HIERRO)
    for i in range(15): x=-1.33+i*.19;o.append((tubo([(x,-.93,.09),(x,0,.09),(x,.93,.09)],.035),HIERRO))
    o+=[(asa(.45,.2,1.68),HIERRO),(asa(.45,.2,1.68).r('z',180),HIERRO)];return o
def cuerpo_olla(r=1.35,h=1.5):
    p=[(0,0),(r-.12,0),(r-.03,.03),(r,.12),(r,h-.03),(r+.05,h),(r+.03,h+.03),(r-.04,h),(r-.05,h-.05),(r-.05,.14),(r-.15,.06),(0,.06)]
    return loft(p,n=180,cap=(False,False))
def olla(tapa=True,r=1.35,h=1.5):
    o=[(cuerpo_olla(r,h),ACERO),(asa(.38,h-.32,r-.02,1,.06),ACERO),(asa(.38,h-.32,r-.02,1,.06).r('z',180),ACERO)]
    if tapa:
        q=np.linspace(0,1,14);o+=[(loft([(r+.06,h+.02),(r+.08,h+.05),(r+.05,h+.08)]+[(r*(1-x)*.98,h+.09+.28*np.sin(x*1.57)) for x in q],n=180,cap=(False,False)),ACERO),
        (loft([(.1,h+.35),(.08,h+.5),(.2,h+.55),(.24,h+.62),(.2,h+.68),(0,h+.7)],n=60,cap=(False,False)),MADERA)]
    return o
PANT=pr((22,22,24),.08,0,.6,.6);NARJ=pr((178,86,48),.4)
def vara():
    return [(loft([(0,0),(.2,0),(.25,.04),(.25,1.55),(.27,1.58)],n=80,cap=(False,False)),ACERO_M),
     (loft([(.25,1.55),(.33,1.6),(.34,1.7),(.34,3.1),(.32,3.2),(.26,3.26),(0,3.27)],n=80,cap=(False,False)),CREMA),
     (loft([(.0,0),(.2,0),(.22,.012),(.2,.024),(0,.024)],n=60,cap=(False,False)).r('x',0).t(0,0,3.262),PANT),
     (losa(.13,.34,.05,.07,.02,48).r('x',90).t(0,-.33,2.45),PANT),
     (tubo(curva([(0,.3,2.0),(0,.55,2.0),(0,.6,1.85),(0,.6,1.35)],24),.07,1.6),NEGRO)]
def freidora(abierta=False):
    o=[(loft(bev(2.5,.22,.08),.62,.62,.38,120),CREMA),(loft(bev(.1,.04,0),.55,.55,.3,80),NEGRO),
     (loft([(.0,0),(.62,0),(.64,.02),(.62,.04),(0,.04)],n=80,cap=(False,False)).t(0,0,2.56),NEGRO)]
    # panel y perilla arriba al frente
    o+=[(losa(.62,.26,.12,.05,.02,60).r('x',90).t(0,-.975,2.12),PANT),(loft([(0,0),(.16,0),(.17,.02),(.16,.12),(.14,.14),(0,.14)],n=60,cap=(False,False)).r('x',90).t(.36,-1.0,2.12),ACERO)]
    dy=-1.25 if abierta else 0
    o+=[(losa(.84,.72,.2,.08,.03,72).r('x',90).t(0,-.98+dy,1.0),CREMA),
     (tubo([(-.42,-1.34+dy,1.2),(-.2,-1.35+dy,1.2),(.2,-1.35+dy,1.2),(.42,-1.34+dy,1.2)],.085,1),MADERA)]+[(tubo([(x,-1.0+dy,1.2),(x,-1.2+dy,1.2),(x,-1.35+dy,1.2)],.05),ACERO) for x in(-.3,.3)]
    if abierta:
        o+=[(loft([(-.3,.35),(0,.35),(.03,.42),(.05,1.3),(.02,1.3),(0,.45),(-.3,.42)],.62,.5,.12,80,(True,True)).t(0,-1.45,0),NEGRO)]
    return o
def horno():
    o=[(loft(bev(1.75,.1,.1),1.5,.75,.1,72),CREMA)]
    o+=[(losa(.1,.1,.09,.1,.03,40).t(x,y),NEGRO) for x in(-1.35,1.35) for y in(-.65,.65)]
    o+=[(losa(1.12,.74,.08,.06,.02,60).r('x',90).t(-.36,-.86,.98),ACERO_M),(losa(1.0,.5,.06,.05,.02,60).r('x',90).t(-.36,-.9,.92),PANT),
     (tubo([(-1.3,-1.1,1.55),(-.36,-1.1,1.55),(.58,-1.1,1.55)],.05),ACERO)]
    o+=[(tubo([(x,-.9,1.55),(x,-1,1.55),(x,-1.1,1.55)],.04),ACERO) for x in(-1.15,.43)]
    o+=[(loft([(0,0),(.17,0),(.18,.03),(.16,.16),(.14,.18),(0,.18)],n=60,cap=(False,False)).r('x',90).t(1.18,-.86,z),ACERO) for z in(1.5,.98,.46)]
    return o
def bandeja(rejilla=True,papel=False):
    o=[(loft([(-.2,.02),(.02,.02),(.06,.05),(.13,.22),(.18,.24),(.2,.22),(.17,.2),(.1,.02),(.05,0),(-.2,0)][::-1],1.45,.95,.12,100,(True,True)),ACERO_M)]
    if papel:
        g=losa(1.5,1.0,.03,.015,.006,40).t(0,0,.045);o.append((g,pr((196,160,116),.7)))
    if rejilla:
        o+=[(tubo([(x,-.98,.3),(x,0,.3),(x,.98,.3)],.014,1,10),ACERO) for x in np.linspace(-1.42,1.42,21)]
        o+=[(tubo([(-1.46,y,.28),(0,y,.28),(1.46,y,.28)],.022,1,10),ACERO) for y in(-.98,-.33,.33,.98)]
        o+=[(tubo([(x,-.98,.29),(x,0,.29),(x,.98,.29)],.022,1,10),ACERO) for x in(-1.46,1.46)]
    return o
def termo():
    return [(tubo([(0,0,0),(1.0,0,0),(1.9,0,0),(2.06,0,0)],[.032,.032,.03,.004],1,20),ACERO),
     (loft([(0,-.09),(.33,-.09),(.38,-.05),(.38,.05),(.33,.09),(0,.09)],n=80,cap=(False,False)).r('x',0).t(-.33,0,0),CREMA),
     (loft([(0,0),(.25,0),(.255,.01),(.24,.02),(0,.02)],n=80,cap=(False,False)).t(-.33,0,.085),PANT),
     (tubo([(-.03,0,0),(.1,0,0),(.22,0,0)],[.09,.075,.05],1,24),CREMA)]
def espatula():
    o=[]
    for y in(-.42,-.21,0,.21,.42): o.append((losa(.5,.075,.03,.025,.01,30).t(1.55,y,.03),ACERO))
    o+=[(losa(.09,.5,.03,.025,.01,30).t(1.08,0,.03),ACERO),(losa(.07,.5,.03,.025,.01,30).t(2.03,0,.03),ACERO),
     (tubo(curva([(1.02,0,.045),(.8,0,.07),(.55,0,.26),(.0,0,.36)],30),.05,1.8),ACERO)]
    c=curva([(.1,0,.35),(-.5,0,.4),(-1.1,0,.38),(-1.75,0,.3)],40);u=np.linspace(0,1,len(c));o.append((tubo(c,.09+.035*np.sin(u*3.14),1.35),MADERA));return o
def pinzas():
    o=[]
    for s in(-1,1):
        c=curva([(-1.8,s*.05,.12),(-1.0,s*.3,.12),(.2,s*.5,.12),(1.2,s*.42,.12),(1.6,s*.36,.12)],50);o.append((tubo(c,.03,3.4,16),ACERO))
        o.append((loft([(0,.0),(.16,0),(.18,.02),(.18,.22),(.16,.24),(0,.24)],.12,.0,.0,40,(False,False)).r('z',-s*10).t(1.68,s*.35,0),NEGRO))
    o.append((loft([(0,0),(.12,0),(.12,.26),(0,.26)],n=40,cap=(False,False)).t(-1.82,0,-.01),NEGRO));return o
CERAM=pr((226,217,201),.28,0,.5,.4);CERAM2=pr((176,120,88),.32,0,.5,.3)
def tazon(r=1.2,h=1.0,b=CERAM):
    q=np.linspace(0,1.45,20);ex=[(r*np.sin(t)**.8 if t else 0,.08+h-h*np.cos(t)*1.0-.0) for t in q];ex=[(0,0),(.5,0),(.52,.06)]+[(d,z) for d,z in ex if d>.52]
    inn=[(max(d-.07,0),z+.05) for d,z in ex[3:]][::-1]
    return [(loft(ex+[(ex[-1][0]-.01,ex[-1][1]+.05),(ex[-1][0]-.05,ex[-1][1]+.06)]+inn+[(0,.16)],n=160,cap=(False,False)),b)]
def frasco(x,y):
    v=loft([(0,.02),(.4,.02),(.45,.07),(.45,.85),(.4,.95),(.38,1.05)],n=80,cap=(False,False)).t(x,y)
    return [(v,VIDRIO),(loft([(0,.03),(.41,.03),(.43,.08),(.43,.6),(0,.61)],n=80,cap=(False,False)).t(x,y),pr((240,212,140),.5)),(loft([(.4,.98),(.43,1.0),(.43,1.16),(.4,1.19),(0,1.19)],n=80,cap=(False,False)).t(x,y),ACERO_M)]
PLAS={'type':'mask','opacity':.5,'b':pr((226,232,234),.12,0,.8,.8)}
def bolsa(sem=0,z=0,grueso=.05):
    n=60;x=np.linspace(-1,1,n);X,Y=np.meshgrid(x*.95,x*1.2);v=np.c_[X.ravel(),Y.ravel(),np.zeros(n*n)]
    v[:,2]=z+grueso*ruido(v,2.2,sem,3);F=[]
    for i in range(n-1):
        j=np.arange(n-1)+i*n;F+=[np.c_[j,j+1,j+n+1],np.c_[j,j+n+1,j+n]]
    g=G(v,np.vstack(F));o=[(g,PLAS)]
    for yy in(1.08,): o.append((tubo([(-.95,yy,z+.03),(0,yy,z+.03),(.95,yy,z+.03)],.03,1.6,12),NARJ))
    return o
def rollo(r=.62,h=2.3):
    g=loft([(r-.4,0),(r-.02,0),(r,.02)]+[(r,z) for z in np.linspace(.03,h-.03,90)]+[(r-.02,h),(r-.4,h)],n=220,cap=(False,False));V=g.V.copy();rr=np.hypot(V[:,0],V[:,1])
    a=np.arctan2(V[:,1],V[:,0]);m=(rr>r-.05);V[:,:2]*=(1+m*.007*np.sign(np.sin(a*22)*np.sin(V[:,2]*20)))[:,None]
    o=[(G(V,g.F),pr((243,240,234),.85,0,.2)),(loft([(.2,-.0),(.22,0),(.22,h+.0),(.2,h),(.2,0)],n=60,cap=(False,False)),pr((176,142,104),.8))]
    # hoja suelta
    t=np.linspace(0,1,30);zs=np.linspace(.02,h-.02,2);P=[( r*np.cos(-1.57-0)+x*1.3,-r-.03-.18*np.sin(x*2.4)) for x in t]
    V=[(x,y,z) for z in zs for x,y in P];k=30;F=[]
    for i in range(k-1):F+=[(i,i+1,k+i+1),(i,k+i+1,k+i)]
    o.append((G(V,F),pr((243,240,234),.85,0,.2)));return o
def hornear():
    P=pr((198,164,120),.62,0,.35);r=.33;L=1.5
    o=[(loft([(r-.14,-L),(r,-L),(r,L),(r-.14,L),(r-.14,-L)],n=100,cap=(False,False)).r('y',90).t(0,.9,r),P)]
    c=[(.9-r*np.sin(a),r-r*np.cos(a)+.004) for a in np.linspace(-1.2,0,8)]
    pts=[(.9+0*0,.004),(.4,.004),(-.3,.004),(-1.0,.02),(-1.35,.1),(-1.55,.26)];q=curva([(0,a,b) for a,b in pts],40)
    n=len(q);V=[(x,p[1],p[2]) for x in(-L,L) for p in q];F=[]
    for i in range(n-1):F+=[(i,i+1,n+i+1),(i,n+i+1,n+i)]
    o.append((G(V,F),P));return o
def tabla(): return [(losa(1.7,1.15,.15,.13,.04,80),MADERA2)]
def hamburguesa():
    PAN=(196,124,62);o=[]
    def bollo(perf,z,arr):
        g=loft(perf,n=150,cap=(False,False));V=g.V.copy();n=ruido(V,3,3);V+=(n*.012)[:,None]*np.array([1,1,1]);h=V[:,2]
        c=mezcla((232,190,128),PAN if arr else (206,142,80),(h-h.min())/.28+n*.25);V[:,2]+=z;return mesh(V,g.F,VC(.45,.4,.25),True,c)
    o.append(bollo([(0,0),(.95,0),(1.03,.06),(1.05,.14),(1.0,.24),(0,.25)],.0,False))
    # lechuga
    def hoja(z,R,am,sem,c1,c2):
        a=np.linspace(0,2*np.pi,260,endpoint=False);rs=np.linspace(0,1,16);V=[(R*q*(1+.05*np.sin(5*t+sem))*np.cos(t),R*q*(1+.05*np.sin(5*t+sem))*np.sin(t),z+am*q**6*np.sin(17*t+sem)-.05*q**6) for q in rs for t in a];F=[]
        for i in range(15):
            j=np.arange(260);k=(j+1)%260;p,q=i*260,(i+1)*260;F+=[np.c_[p+j,p+k,q+k],np.c_[p+j,q+k,q+j]]
        V=np.array(V);return mesh(V,np.vstack(F),VC(.4,.5,.2),True,mezcla(c1,c2,np.hypot(V[:,0],V[:,1])/R*1.1-.2+.3*ruido(V,8,sem)))
    o.append(hoja(.32,1.2,.07,1,(196,214,140),(96,140,58)));o.append(en(torta,0,0,.36,r=1.02,h=.36,sem=4))
    q=losa(.86,.86,.04,.045,.02,60).r('z',24).t(0,0,.73);V=q.V.copy();rr=np.hypot(V[:,0],V[:,1]);V[:,2]-=np.clip(rr-.86,0,1)**1.3*1.15;o.append(mesh(V,q.F,pr((236,168,62),.32,0,.5,.4)))
    for x,y in((-.42,-.3),(.42,-.36),(0,.4)): o.append(loft(bev(.11,.03),.5-.03,.5-.03,.0,4).k(.0+1,1,1).m(pr((186,52,36),.25,0,.5,.6)) if False else loft([(0,0),(.5,0),(.53,.03),(.53,.08),(.5,.11),(0,.11)],n=90,cap=(False,False)).t(x,y,.79).m(pr((188,54,38),.25,0,.5,.6)))
    d=[(0,0),(.98,0),(1.07,.05),(1.09,.15)]+[(1.08*np.cos(t),.15+.62*np.sin(t)) for t in np.linspace(.08,1.57,24)]
    o.append(bollo(d,.91,True));rng=np.random.default_rng(2)
    se=pr((240,222,184),.5)
    for _ in range(95):
        t=rng.uniform(.62,1.5);a=rng.uniform(0,6.28);p=np.array([1.08*np.cos(t)*np.cos(a),1.08*np.cos(t)*np.sin(a),.915+.15+.62*np.sin(t)])
        g=loft([(0,-.016),(.02,-.01),(.026,0),(.02,.01),(0,.016)],n=12,cap=(False,False)).k(1.7,1,1).r('z',rng.uniform(0,360)).r('y',(1.57-t)*48).r('z',np.degrees(a));o.append(g.t(*p).m(se))
    return o
