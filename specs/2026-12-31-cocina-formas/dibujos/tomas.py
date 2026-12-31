from piezas import *;import sys,os,time
def carne(l,cr=False,**k): return [en(torta,x,y,z,g=i*67,cruda=cr,sem=i+1,**k) for i,(x,y,z) in enumerate(l)]
R={}
R['sarten-0']=lambda:(M(sarten(),-40,-.62,.35),[0,-9,6.4],[.02,-.08,.12],24.5)
R['sarten-1']=lambda:(M(sarten(),-40,-.62,.35)+carne([(-1.05,.75,.09),(-.1,.1,.09)],r=.58,h=.24),[-.5,-6.2,5.2],[-.45,.25,.1],24)
R['sarten-2']=lambda:(M(sarten(),-40,-.62,.35),[2.4,-6,2.6],[.62,-.75,.4],20)
R['plancha-0']=lambda:(M(plancha(),-24),[0,-9,7.4],[0,0,.05],23.5)
R['plancha-1']=lambda:(M(plancha(),-24)+carne([(-.72,.28,.12),(.62,-.32,.12),(.35,.72,.12),(-.45,-.62,.12)],r=.52,h=.22),[0,-6.5,6],[0,0,.1],25)
R['plancha-2']=lambda:(M(plancha(),-24),[2.4,-5.2,2.4],[.75,-.45,.12],20)
R['sousvide-0']=lambda:(M(vara(),20),[0,-11,3.4],[0,0,1.55],19)
def agua(z=1.18,r=1.29):
    n=90;x=np.linspace(0,1,40);g=loft([(r*q,z) for q in x],n=n*2,cap=(False,False));V=g.V.copy();V[:,2]+=.018*ruido(V,5,3,2);return mesh(V,g.F,{'type':'thindielectric','int_ior':1.33})
def fondo(z): return loft([(0,z),(1.28,z)],n=80,cap=(False,False)).m(pr((168,176,172),.25,.6))
R['sousvide-1']=lambda:(M(olla(False),30)+M(vara(),25,-.55,.72,.12)+[agua(),fondo(.6)],[0,-8.5,6.4],[-.05,.05,1.35],25)
R['sousvide-2']=lambda:(M(vara(),20),[2,-6,4.6],[0,0,2.75],17)
R['freidora-0']=lambda:(M(freidora(),24),[0,-10.5,4.4],[0,-.15,1.22],17.5)
R['freidora-1']=lambda:(M(freidora(True),24)+[en(torta,*(np.array([x,y,.46])@rot('z',24).T),r=.42,h=.2,sem=i+2) for i,(x,y) in enumerate([(-.3,-1.65),(.34,-1.25)])],[-.9,-9.6,7.4],[.25,-.75,.95],21)
R['freidora-2']=lambda:(M(freidora(),24),[1.2,-6.5,3.4],[.4,-.9,1.75],20)
R['horno-0']=lambda:(M(horno(),20),[0,-11,4.2],[0,0,.9],20.5)
R['horno-1']=lambda:(M(horno(),12,.1,1.4)+M(bandeja(),12,-.1,-1.15,0,.8)+[en(torta,*(np.array([x,y,.26])@rot('z',12).T+[-.1,-1.15,0]),r=.42,h=.2,sem=i+2) for i,(x,y) in enumerate([(-.68,.3),(.2,.32),(-.28,-.36),(.68,-.34)])],[0,-11,6.4],[0,0,.55],22.5)
R['horno-2']=lambda:(M(horno(),20),[2.6,-6,2.8],[1.0,-.5,1.1],19)
R['olla-0']=lambda:(M(olla(),28),[0,-10,4.6],[0,0,.95],21)
R['olla-1']=lambda:(M(olla(False),28)+[agua(1.15),fondo(.5)],[0,-8,6.6],[0,0,.85],21.5)
R['olla-2']=lambda:(M(olla(),28),[2.6,-6,3.8],[.45,-.2,1.6],19)
R['bandeja-0']=lambda:(M(bandeja(),-24),[0,-9,7.6],[0,0,.05],20.5)
R['bandeja-1']=lambda:(M(bandeja(),-24)+carne([(-.75,.38,.31),(.12,.72,.31),(-.2,-.5,.31),(.72,-.18,.31)],r=.46,h=.22),[0,-6.6,6],[0,0,.1],25)
R['bandeja-2']=lambda:(M(bandeja(),-24),[2.2,-5,2.4],[.8,-.75,.2],19)
R['termometro-0']=lambda:(M(termo(),-38,-.72,.5,.09),[0,-7,7],[0,0,.05],17)
def tpuesto(): return M(tabla(),-14)+[en(torta,-.35,.1,.13,r=.72,h=.32,sem=3)]+[o.k(.92,.92,.92).r('z',180).r('y',-3).t(1.55,0,.3).r('z',-14).t(-.35,.1,0).m(b) for o,b in termo()]
R['termometro-1']=lambda:(tpuesto(),[0,-7.4,4.4],[.25,0,.2],25.5)
R['termometro-2']=lambda:(M(termo(),-38,-.72,.5,.09),[-.4,-4.2,3.6],[-.75,.5,.08],17)
R['espatula-0']=lambda:(M(espatula(),-48,-.05,.05),[0,-8,8],[0,0,.1],20.5)
def levanta():
    a=[o.r('y',8).r('z',-150).t(1.6,.95,.12) for o,b in espatula()];return M(sarten(),150,.0,.2)+[g.m(b) for g,(o,b) in zip(a,espatula())]+[en(torta,.3,.2,.2,r=.6,h=.24,sem=5),en(torta,-.75,.55,.09,r=.52,h=.22,sem=2)]
R['espatula-1']=lambda:(levanta(),[0,-7,6.2],[.2,.35,.2],25)
R['espatula-2']=lambda:(M(espatula(),-48,-.05,.05),[2.4,-4.6,2.8],[.95,-1.05,.05],18)
R['pinzas-0']=lambda:(M(pinzas(),-52),[0,-8,8],[0,0,.1],20)
R['pinzas-1']=lambda:(M(pinzas(),-52),[2.6,-4.6,2.8],[.95,-1.2,.1],19)
R['tazon-0']=lambda:(M(tazon(),0)+M(tazon(1.05,.85,CERAM2),0,0,0,.42),[0,-9,5],[0,0,.75],18.5)
def molida():
    q=np.linspace(0,1,60);g=loft([(.98*np.sin(x*1.5),.78+.36*np.cos(x*1.55)) for x in q],n=240,cap=(False,False));V=g.V.copy();n=ruido(V,5,2);f=ruido(V,17,8,4);V+=(n*.09+f*.07)[:,None]*np.array([.6,.6,1]);return mesh(V,g.F,VC(.42,.5,.25),True,mezcla((182,84,76),(214,146,134),.35+ruido(V,44,9,3)*1.1+f*.4))
R['tazon-1']=lambda:(M(tazon(),0)+[molida()],[0,-7,6],[0,0,.65],22)
R['tazon-2']=lambda:(M(tazon(),0)+M(tazon(1.05,.85,CERAM2),0,0,0,.42),[2,-5,3],[.35,-.3,1.1],19)
R['frascos-0']=lambda:([o.m(b) for x,y in((-.62,.35),(.55,.5),(.0,-.55)) for o,b in frasco(x,y)],[0,-9,4.6],[0,0,.5],16.5)
R['frascos-1']=lambda:([o.m(b) for x,y in((-.62,.35),(.55,.5),(.0,-.55)) for o,b in frasco(x,y)],[1.6,-5,2.6],[.05,-.4,.72],19)
R['bolsas-0']=lambda:([o.r('z',a).t(x,y).m(b) for i,(a,x,y) in enumerate([(-22,.15,.1),(-12,.05,.02),(-2,-.05,-.05)]) for o,b in bolsa(i,.06+.05*i)],[0,-7,9],[0,.05,.05],16.5)
def embolsada():
    L=M(tabla(),-8)
    o=[(g.r('z',-10).t(0,0,.2)).m(b) for g,b in bolsa(5,.0,.03)[:0]];t=[en(torta,.05,-.15,.15,cruda=True,r=.66,h=.24,sem=2)]
    n=70;x=np.linspace(-1,1,n);X,Y=np.meshgrid(x*.95,x*1.2);v=np.c_[X.ravel(),Y.ravel(),np.zeros(n*n)];d=np.hypot(v[:,0]-.02,v[:,1]+.15);v[:,2]=.16+.3/(1+np.exp((d-.82)*13))+.02*ruido(v,3,4,3);F=[]
    for i in range(n-1):
        j=np.arange(n-1)+i*n;F+=[np.c_[j,j+1,j+n+1],np.c_[j,j+n+1,j+n]]
    return L+t+[G(v,np.vstack(F)).r('z',-10).m({'type':'mask','opacity':.24,'b':pr((244,246,246),.1,0,.9,.9)}),tubo([(-.95,1.08,.21),(0,1.08,.21),(.95,1.08,.21)],.035,1.6,12).r('z',-10).m(NARJ)]
R['bolsas-1']=lambda:(embolsada(),[0,-6,7],[0,.05,.1],23)
R['bolsas-2']=lambda:([o.r('z',a).t(x,y).m(b) for i,(a,x,y) in enumerate([(-22,.15,.1),(-12,.05,.02),(-2,-.05,-.05)]) for o,b in bolsa(i,.06+.05*i)],[1.4,-3,4.4],[.35,.95,.05],18)
R['papel-0']=lambda:(M(rollo(),18,-.25,.1),[0,-10.5,4.4],[.05,0,1.1],17)
def seca():
    n=80;x=np.linspace(-1,1,n);X,Y=np.meshgrid(x*1.25,x*1.25);v=np.c_[X.ravel(),Y.ravel(),np.zeros(n*n)];v[:,2]=.03+.012*np.sign(np.sin(v[:,0]*26)*np.sin(v[:,1]*26))+.03*ruido(v,1.6,2,2);F=[]
    for i in range(n-1):
        j=np.arange(n-1)+i*n;F+=[np.c_[j,j+1,j+n+1],np.c_[j,j+n+1,j+n]]
    return [G(v,np.vstack(F)).r('z',-18).m(pr((243,240,234),.85,0,.2)),en(torta,-.42,.1,.05,cruda=True,r=.55,h=.24,sem=1),en(torta,.55,-.25,.05,cruda=True,r=.55,h=.24,sem=6)]
R['papel-1']=lambda:(seca(),[0,-6,6.4],[0,-.05,.1],23)
R['papel-2']=lambda:(M(rollo(),18,-.25,.1),[1.4,-6,4.6],[-.05,0,1.95],17)
R['hornear-0']=lambda:(M(hornear(),-24),[0,-9,7],[0,.05,.12],20.5)
R['hornear-1']=lambda:(M(bandeja(False,True),-24)+carne([(-.75,.38,.06),(.12,.72,.06),(-.2,-.5,.06),(.72,-.18,.06)],cr=True,r=.46,h=.22),[0,-6.6,6],[0,0,.1],25)
R['hornear-2']=lambda:(M(hornear(),-24),[-2.4,-5,2.6],[-.85,.95,.3],18)
R['final-0']=lambda:(hamburguesa(),[0,-8,3.2],[0,0,.78],19.5)
R['tortas-0']=lambda:(M(tabla(),-14)+carne([(-.7,.3,.13),(.6,.38,.13),(-.0,-.62,.13)],cr=True,r=.55,h=.24),[0,-7,6.4],[0,0,.15],25)
if __name__=='__main__':
    spp=int(sys.argv[1]);w=int(sys.argv[2]);dest=sys.argv[3];os.makedirs(dest,exist_ok=True)
    for k in (sys.argv[4:] or R):
        f=dest+'/'+k+'.png'
        if os.path.exists(f) and len(sys.argv)<5: continue
        t=time.time()
        try:
            o,e,m,fo=R[k]();saca(escena(o,e,m,fov=fo,w=w,h=w*5//4,spp=spp),f);print(k,round(time.time()-t),flush=True)
        except Exception as x: print('MAL',k,repr(x)[:300],flush=True)
