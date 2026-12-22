"""Sculpture en champs de distance : des volumes fondus les uns dans les autres (comme de la pâte), peints et rattachés à des os.
Repère : x à droite, y en haut, z vers la caméra. Unité = 1 (un lapin assis fait ~2)."""
import numpy as np, json, base64
from skimage import measure
def lin(h):
    c=np.array([int(h[i:i+2],16)/255 for i in(1,3,5)]); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def rot(rx=0,ry=0,rz=0):
    rx,ry,rz=np.radians([rx,ry,rz]); c,s=np.cos,np.sin
    X=np.array([[1,0,0],[0,c(rx),-s(rx)],[0,s(rx),c(rx)]]); Y=np.array([[c(ry),0,s(ry)],[0,1,0],[-s(ry),0,c(ry)]]); Z=np.array([[c(rz),-s(rz),0],[s(rz),c(rz),0],[0,0,1]]); return Z@Y@X
def ell(p,r,R=None):
    p=np.array(p,float); r=np.array([r]*3 if np.isscalar(r) else r,float)
    def f(q):
        d=q-p
        if R is not None: d=d@R
        k0=np.linalg.norm(d/r,axis=-1); k1=np.linalg.norm(d/(r*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
    f.c=p; f.R=r.max(); return f
def cap(a,b,ra,rb=None):
    """Capsule conique (membre, doigt)."""
    a,b=np.array(a,float),np.array(b,float); rb=ra if rb is None else rb; ab=b-a; L=ab@ab
    def f(q):
        t=np.clip(((q-a)@ab)/L,0,1); return np.linalg.norm(q-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
    f.c=(a+b)/2; f.R=np.linalg.norm(ab)/2+max(ra,rb); return f
def chaine(P,r):
    """Tube souple le long de points, rayon variable."""
    P=np.array(P,float); C=[cap(P[i],P[i+1],r[i],r[i+1]) for i in range(len(P)-1)]
    def f(q): return np.min([c(q) for c in C],0)
    f.c=P.mean(0); f.R=np.linalg.norm(P-P.mean(0),axis=1).max()+max(r); return f
class Corps:
    def __init__(s): s.P=[]; s.os=[]; s.C=[]
    def o(s,nom,pos,parent=None): s.os.append((nom,list(map(float,pos)),parent)); return s
    def add(s,f,c,os,k=.12,op='u',peint=None,kc=.03,serie=None):
        """k : rayon de fusion ; op 'u' ajoute, 's' creuse, 'p' peint seulement (tache de couleur)."""
        s.P.append(dict(f=f,c=lin(c),os=os,k=k,op=op,kc=kc,serie=serie)); return s
    def champ(s,q):
        d=np.full(q.shape[:-1],9.)
        for p in s.P:
            if p['op']=='p': continue
            e=p['f'](q); k=p['k']
            if p['op']=='s': e=-e; h=np.clip(.5-.5*(d-e)/k,0,1); d=d*(1-h)+e*h+k*h*(1-h)
            else: h=np.clip(.5+.5*(d-e)/k,0,1); d=d*(1-h)+e*h-k*h*(1-h)
        return d
    def maille(s,pas=.035,grain=0.0,seed=1):
        lo=np.min([p['f'].c-p['f'].R for p in s.P],0)-.12; hi=np.max([p['f'].c+p['f'].R for p in s.P],0)+.12
        ax=[np.arange(l,h+pas,pas) for l,h in zip(lo,hi)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); D=np.concatenate([s.champ(G[i:i+8]) for i in range(0,len(ax[0]),8)])
        v,f,_,_=measure.marching_cubes(D,0,spacing=(pas,)*3); v=v+lo; f=f.copy()
        e=pas*.5; g=lambda v:np.stack([s.champ(v+np.eye(3)[i]*e)-s.champ(v-np.eye(3)[i]*e) for i in range(3)],-1)
        for _ in range(2): n=g(v); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; v=v-n*s.champ(v)[:,None]
        n=g(v); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
        ao=np.zeros(len(v)); w=0
        for i,h in enumerate((.06,.14,.28,.5)): ao+=np.clip((h-s.champ(v+n*h))/h,0,1)*.62**i; w+=.62**i
        ao=1-np.clip(ao/w*1.25,0,.85)
        # couleur : la forme la plus proche l'emporte, avec un bord fondu ; les taches se posent par-dessus
        E=np.stack([p['f'](v) for p in s.P if p['op']=='u'],-1); U=[p for p in s.P if p['op']=='u']; W=np.exp(-(E-E.min(1,keepdims=True))/.035); W/=W.sum(1,keepdims=True); C=W@np.array([p['c'] for p in U])
        for p in s.P:
            if p['op']=='p': t=np.clip(.5-p['f'](v)/p['kc']/2,0,1); t=(t*t*(3-2*t))[:,None]; C=C*(1-t)+p['c']*t
        noms=[o[0] for o in s.os]; S=np.zeros((len(v),len(noms))); H=np.exp(-(E-E.min(1,keepdims=True))/.10)
        for j,p in enumerate(U):
            if p['serie'] is None: S[:,noms.index(p['os'])]+=H[:,j]; continue
            # poids répartis le long d'une chaîne d'os : (origine, axe, [(os, distance)…])
            o,a,L=p['serie']; d=(v-np.array(o))@(np.array(a)/np.linalg.norm(a)); X=[x for _,x in L]
            for i,(n_,x) in enumerate(L): e=np.zeros(len(L)); e[i]=1; q=np.interp(d,X,e); S[:,noms.index(n_)]+=H[:,j]*q
        ix=np.argsort(-S,1)[:,:4]; w4=np.take_along_axis(S,ix,1); w4/=w4.sum(1,keepdims=True)
        return dict(v=v,f=f,n=n,c=np.clip(C,0,1),ao=ao,ix=ix,w=w4,noms=noms)
def bruit(v,f,s=0):
    """Bruit doux à trois composantes, pour les mèches."""
    r=np.random.default_rng(s); o=np.zeros_like(v)
    for k in range(3):
        for _ in range(5): d=r.normal(size=3); d/=np.linalg.norm(d); o[:,k]+=np.sin(v@d*f*r.uniform(.6,1.5)+r.uniform(0,6.28))
    return o/5**.5
def peigne(M,longueur,sens,meche=.35,f=7):
    """Longueur du poil et sens de coiffage, couchés sur la peau."""
    n=M['n']; d=sens+bruit(M['v'],f)*meche; d=d-n*(d*n).sum(1,keepdims=True); d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6); M['poil']=(longueur*(1+.16*bruit(M['v'],f*1.7,3)[:,0]),d); return M
def b64(a): return base64.b64encode(a.tobytes()).decode()
def ecrit(chemin,corps,M,extra=None):
    v=M['v']; lo,hi=v.min(0),v.max(0); q=np.round((v-lo)/(hi-lo)*65535).astype('<u2'); srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
    J=dict(os=corps.os,lo=lo.tolist(),hi=hi.tolist(),n=len(v),v=b64(q),f=b64(M['f'].astype('<u2' if len(v)<65536 else '<u4')),nm=b64(np.round(M['n']*127).astype('i1')),c=b64(np.round(srgb(M['c'])*255).astype('u1')),ao=b64(np.round(M['ao']*255).astype('u1')),ix=b64(M['ix'].astype('u1')),**({} if 'poil' not in M else dict(lp=b64(np.round(np.clip(M['poil'][0]/.2,0,1)*255).astype('u1')),cp=b64(np.round(M['poil'][1]*127).astype('i1')))),w=b64(np.round(M['w']*255).astype('u1')),**(extra or {}))
    json.dump(J,open(chemin,'w')); print(chemin,len(v),'sommets',len(M['f']),'triangles',len(json.dumps(J))//1024,'Ko')
