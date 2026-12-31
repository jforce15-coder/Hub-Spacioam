import sys; pass  # hace falta: pip install mitsuba numpy opencv-python; python3 tomas.py 130 600 salida
import numpy as np, mitsuba as mi
mi.set_variant('llvm_ad_rgb')
from mitsuba import ScalarTransform4f as T
_n=0
def mesh(V,F,bsdf,smooth=True,color=None):
    global _n;_n+=1
    V=np.asarray(V,np.float32);F=np.asarray(F,np.uint32)
    if smooth:
        fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
        for k in range(3): np.add.at(N,F[:,k],fn)
        N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
    ruta='/dev/shm/ck_%d.ply'%_n
    cols=[('x','<f4'),('y','<f4'),('z','<f4')]+([('nx','<f4'),('ny','<f4'),('nz','<f4')] if smooth else [])+([('r','<f4'),('g','<f4'),('b','<f4')] if color is not None else [])
    A=np.zeros(len(V),cols)
    for i,k in enumerate('xyz'):
        A[k]=V[:,i]
        if smooth:A['n'+k]=N[:,i]
    if color is not None:
        c=np.clip(color,0,255)/255.;c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
        for i,k in enumerate('rgb'):A[k]=c[:,i]
    B=np.zeros(len(F),[('n','u1'),('i','<u4',(3,))]);B['n']=3;B['i']=F
    with open(ruta,'wb') as f:
        f.write(('ply\nformat binary_little_endian 1.0\nelement vertex %d\n'%len(V)+''.join('property float %s\n'%c[0] for c in cols)+'element face %d\nproperty list uchar uint vertex_indices\nend_header\n'%len(F)).encode());f.write(A.tobytes());f.write(B.tobytes())
    m=mi.load_dict({'type':'ply','filename':ruta,'face_normals':not smooth,'b':bsdf});import os;os.remove(ruta);return m
def rot(ax,g):
    a=np.radians(g);c,s=np.cos(a),np.sin(a)
    return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
class G:
    """geometria: V,F ; z arriba"""
    def __init__(s,V,F): s.V=np.asarray(V,float);s.F=np.asarray(F,int)
    def r(s,ax,g): return G(s.V@rot(ax,g).T,s.F)
    def t(s,x=0,y=0,z=0): return G(s.V+[x,y,z],s.F)
    def k(s,x=1,y=1,z=1): return G(s.V*[x,y,z],s.F)
    def __add__(s,o): return G(np.vstack([s.V,o.V]),np.vstack([s.F,o.F+len(s.V)]))
    def m(s,b,smooth=True,color=None): return mesh(s.V,s.F,b,smooth,color)
def outline(a,b,c,n):
    q=max(4,n//4);P=[]
    for i,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        t=np.linspace(i*np.pi/2,(i+1)*np.pi/2,q)
        P.append(np.c_[sx*a+c*np.cos(t),sy*b+c*np.sin(t)])
    return np.vstack(P)
def loft(prof,a=0,b=0,c=0,n=128,cap=(True,True)):
    """perfil [(d,z)] alrededor de un rectangulo redondeado de medias a,b y radio c+d"""
    R=[np.c_[outline(a,b,max(c+d,1e-4),n),np.full(4*max(4,n//4),z)] for d,z in prof]
    m=len(R[0]);V=np.vstack(R);F=[]
    for i in range(len(R)-1):
        j=np.arange(m);k=(j+1)%m;p,q=i*m,(i+1)*m
        F+=[np.c_[p+j,p+k,q+k],np.c_[p+j,q+k,q+j]]
    for w,on in ((0,cap[0]),(len(R)-1,cap[1])):
        if on:
            ce=len(V);V=np.vstack([V,R[w].mean(0)]);j=np.arange(m);k=(j+1)%m;p=w*m
            F.append(np.c_[p+k,p+j,np.full(m,ce)] if w==0 else np.c_[p+j,p+k,np.full(m,ce)])
    return G(V,np.vstack(F))
def bev(h,r,z0=0,k=6,d=0,plana=True):
    """perfil de losa con canto redondo r y alto h"""
    t=np.linspace(0,np.pi/2,k);P=[(d-r+r*np.sin(x),z0+r-r*np.cos(x)) for x in t]+[(d-r+r*np.cos(x),z0+h-r+r*np.sin(x)) for x in t]
    if plana: P=[(d-r-.001,z0)]+P+[(d-r-.001,z0+h)]
    return P
def losa(a,b,c,h,r=.04,n=96): return loft(bev(h,r),a-c,b-c,c,n)
def tubo(path,rad,asp=1,n=24,up=(0,0,1)):
    P=np.asarray(path,float);m=len(P);rad=np.broadcast_to(np.asarray(rad,float),(m,));t=np.gradient(P,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)
    u=np.cross(t,up);u/=np.maximum(np.linalg.norm(u,axis=1,keepdims=True),1e-9);v=np.cross(u,t);an=np.linspace(0,2*np.pi,n,endpoint=False)
    V=np.vstack([P[i]+rad[i]*(np.cos(an)[:,None]*u[i]*asp+np.sin(an)[:,None]*v[i]) for i in range(m)]);F=[]
    for i in range(m-1):
        j=np.arange(n);k=(j+1)%n;p,q=i*n,(i+1)*n;F+=[np.c_[p+j,p+k,q+k],np.c_[p+j,q+k,q+j]]
    for w in(0,m-1):
        c=len(V);V=np.vstack([V,P[w]]);j=np.arange(n);k=(j+1)%n;F.append(np.c_[w*n+j,w*n+k,np.full(n,c)])
    return G(V,np.vstack(F))
def curva(P,n=40):
    from numpy import interp
    P=np.asarray(P,float);m=len(P);out=[];E=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]])
    for i in range(m-1):
        p0,p1,p2,p3=E[i:i+4]
        for t in np.linspace(0,1,max(2,n//(m-1)),endpoint=i==m-2): out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    return np.array(out)
def ruido(V,esc,sem=0,oct=4):
    rng=np.random.default_rng(sem);o=np.zeros(len(V));a=1
    for k in range(oct):
        for _ in range(7):
            d=rng.normal(size=3);d/=np.linalg.norm(d);o+=a*np.sin(V@d*esc*2**k+rng.uniform(0,6.28))
        a*=.55
    return o/9
def col(*c): return {'type':'rgb','value':[((x/255)/12.92 if x/255<=.04045 else ((x/255+.055)/1.055)**2.4) for x in c]}
def pr(c,rough=.5,metal=0,spec=.5,coat=0): return {'type':'twosided','b':{'type':'principled','base_color':col(*c),'roughness':rough,'metallic':metal,'specular':spec,'clearcoat':coat,'clearcoat_gloss':.8}}
ACERO=pr((205,203,199),.26,1);ACERO_M=pr((190,187,182),.42,1);HIERRO=pr((38,36,35),.46,.25,.6);NEGRO=pr((34,32,31),.42,0,.5);CREMA=pr((232,224,209),.38,0,.5);MADERA=pr((158,106,64),.5,0,.4);MADERA2=pr((188,140,94),.55,0,.35)
VIDRIO={'type':'thindielectric','int_ior':1.5}
def escena(objs,ojo,mira,fov=26,w=480,h=600,spp=256,piso=(212,202,188),luz=1,env=.42):
    d={'type':'scene','integrator':{'type':'path','max_depth':9},
     'sensor':{'type':'perspective','fov':fov,'fov_axis':'x','to_world':T().look_at(origin=ojo,target=mira,up=[0,0,1]),'film':{'type':'hdrfilm','width':w,'height':h,'rfilter':{'type':'gaussian'}},'sampler':{'type':'independent','sample_count':spp}},
     'env':{'type':'constant','radiance':{'type':'rgb','value':[env,env*.965,env*.91]}},
     'key':{'type':'rectangle','to_world':T().look_at(origin=[-6,-3.5,8],target=[0,0,0],up=[0,0,1]).scale([2.6,2.6,1]),'e':{'type':'area','radiance':{'type':'rgb','value':[11*luz,10.5*luz,9.7*luz]}}},
     'rim':{'type':'rectangle','to_world':T().look_at(origin=[7,2,5],target=[0,0,.5],up=[0,0,1]).scale([1.2,3,1]),'e':{'type':'area','radiance':{'type':'rgb','value':[2.6*luz,2.5*luz,2.35*luz]}}}}
    # ciclorama
    yy=np.r_[np.linspace(-30,5,3),5+6*np.sin(np.linspace(0,np.pi/2,20)),11];zz=np.r_[[0]*3,6-6*np.cos(np.linspace(0,np.pi/2,20)),40];xs=np.linspace(-40,40,2)
    V=[(x,y,z) for y,z in zip(yy,zz) for x in xs];F=[]
    for i in range(len(yy)-1): F+=[(2*i,2*i+1,2*i+3),(2*i,2*i+3,2*i+2)]
    d['piso']=mesh(V,F,{'type':'twosided','b':{'type':'diffuse','reflectance':col(*piso)}})
    for i,o in enumerate(objs): d['o%d'%i]=o
    return mi.load_dict(d)
def saca(sc,ruta,exp=1.0,q=80):
    import cv2
    im=np.array(mi.render(sc,seed=1))[:,:,:3]*exp
    im=np.nan_to_num(im);im=np.minimum(im,6)
    im=im*(1+im/16)/(1+im*.28)*1.2
    s=np.where(im<=.0031308,im*12.92,1.055*np.power(np.clip(im,1e-6,1),1/2.4)-.055);s=(np.clip(s,0,1)*255).astype(np.uint8)
    s=cv2.fastNlMeansDenoisingColored(s,None,2.2,2.2,5,13)
    cv2.imwrite(ruta,cv2.cvtColor(s,cv2.COLOR_RGB2BGR))

VC=lambda rough,spec=.5,coat=0:{'type':'twosided','b':{'type':'principled','base_color':{'type':'mesh_attribute','name':'vertex_color'},'roughness':rough,'specular':spec,'clearcoat':coat,'clearcoat_gloss':.7}}
def mezcla(a,b,t): t=np.clip(t,0,1)[:,None];return np.array(a)*(1-t)+np.array(b)*t
def torta(cruda=False,r=.62,h=.25,sem=1):
    q=np.linspace(0,1,34);P=[(r*.93*x,0) for x in q[::3]]+[(r*(.93+.07*np.sin(t))+.02,h/2-h/2*np.cos(t)) for t in np.linspace(.3,np.pi-.3,16)]+[(r*.93*x,h-.05*(1-x*x)) for x in q[::-1]]
    g=loft(P,n=150,cap=(False,False));V=g.V.copy();n=ruido(V,9,sem);f=ruido(V,26,sem+5,3);al=(V[:,2]>.01)
    ang=np.arctan2(V[:,1],V[:,0]);rr=np.hypot(V[:,0],V[:,1])
    k=1+.035*np.sin(3*ang+sem)*rr/r+.02*np.sin(7*ang+sem*2)*rr/r;V[:,0]*=k;V[:,1]*=k
    V[:,2]+=al*(n*.03+f*.03+ruido(V,50,sem+7,2)*.02);V[:,:2]*=(1+(f*.02))[:,None]
    w=ruido(V,44,sem+9,3);w2=ruido(V,15,sem+3,3);c=mezcla((182,84,76),(214,146,134),.35+w*1.1+w2*.35) if cruda else mezcla((50,29,20),(122,72,42),.4+w*.75+w2*.5)
    return mesh(V,g.F,VC(.42 if cruda else .4,.5,.25 if cruda else .5),True,c)
def en(m_fn,x,y,z,g=0,**k):
    """torta puesta en un lugar"""
    global mesh;o=mesh
    def mm(V,F,b,sm=True,c=None): return o(np.asarray(V)@rot('z',g).T+[x,y,z],F,b,sm,c)
    mesh=mm
    try: return m_fn(**k)
    finally: mesh=o
