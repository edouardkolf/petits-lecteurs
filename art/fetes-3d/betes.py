"""Les onze autres animaux des fêtes. python3 betes.py [nom…] écrit <nom>.json (maillage, os, pelage, visage)."""
import sys
from sculpt import *
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
G=((-1,'G'),(1,'D'))
def oeil(b,x,y,z,r=.13,os='tete',tour=None,ry=.33,rx=-.06):
    """Creuse l'orbite, pose le cerne, et note l'œil pour la scène."""
    if tour: 
        for s in(-1,1): b.add(ell((s*(x+.005),y+.005,z),(r*1.42,r*1.56,r*1.5)),tour,os,op='p',kc=.07)
    for s in(-1,1): b.add(ell((s*x,y,z+r*.70),(r*.97,r*1.14,r*.76),rot(0,np.degrees(s*ry)*.6,0)),tour or '#f3d6b0',os,.05,'s')
    b.x.setdefault('yeux',[]).extend([[s*x,y,z,rx,s*ry,r,s,os] for s in(-1,1)])
def bouche(b,y,z,l=.075,h=.05,os='tete',dents=0,p=.10):
    b.add(ell((0,y,z+.02),(l,h,p)),'#7a2b2f',os,.02,'s').add(ell((0,y,z),(l*1.13,h*1.10,p)),'#8a3036',os,op='p',kc=.015); b.bou=(y,z,l,h)
def sourire(b,y,l,h,courbe=.35,os='tete',zmax=1.4,nx=22,ny=9):
    """Bouche en sourire ouvert, plaquée sur la peau : une grille de points projetés depuis l'avant."""
    U=np.linspace(-1,1,nx); V=np.linspace(0,1,ny); u,w=np.meshgrid(U,V,indexing='ij'); X=(u*l).ravel(); Y=(y+courbe*h*u*u-w*h*np.clip(1-np.abs(u)**2.2,0,1)**.75).ravel(); Z=np.linspace(zmax,-.2,161)
    D=b.champ(np.stack([np.repeat(X[:,None],161,1),np.repeat(Y[:,None],161,1),np.repeat(Z[None],len(X),0)],-1)); j=np.argmax(D<0,1); a=D[np.arange(len(X)),j-1]; c=D[np.arange(len(X)),j]; z=Z[j-1]+(Z[j]-Z[j-1])*a/(a-c)
    b.x['sourire']=dict(os=os,nx=nx,ny=ny,p=np.round(np.stack([X,Y,z+.006],1),4).ravel().tolist()); b.bou=(y-h*.35,float(z.max()),l*.92,h)
def corps_neuf(): b=Corps(); b.x={}; b.bou=None; return b
def assis(F,B,R,pattes=None,ventre=True,tour='#fbe6cc'):
    """Petit animal assis, bras tendus à l'horizontale pour le modelage (même gabarit que le lapin)."""
    b=corps_neuf(); P=pattes or B
    b.o('bas',(0,.42,0)).o('torse',(0,.62,0),'bas').o('tete',(0,1.22,.08),'torse')
    for s,n in G: b.o('br1'+n,(s*.27,.98,.07),'torse').o('br2'+n,(s*.51,.94,.12),'br1'+n).o('ja'+n,(s*.26,.36,.06),'bas').o('pi'+n,(s*.30,.12,.18),'ja'+n)
    b.add(ell((0,.52,-.02),(.46,.44,.42)),F,'bas',.1).add(ell((0,.84,.02),(.35,.36,.32)),F,'torse',.22)
    b.add(ell((0,1.44,.10),(.52,.45,.45)),F,'tete',.10)
    for s,n in G:
        b.add(ell((s*.24,1.32,.24),(.22,.19,.20)),F,'tete',.14).add(ell((s*.085,1.315,.475),(.125,.10,.105)),B,'tete',.05)
        br=(np.array([s*.24,.98,.06]),np.array([s*1.,-.10,.20]),[('torse',.0),('br1'+n,.10),('br1'+n,.24),('br2'+n,.36)])
        b.add(cap((s*.24,.98,.06),(s*.50,.94,.12),.135,.112),F,'br1'+n,.10,serie=br).add(cap((s*.50,.94,.12),(s*.72,.93,.17),.108,.112),F,'br2'+n,.04,serie=br).add(ell((s*.76,.93,.18),(.122,.112,.115)),P,'br2'+n,.05)
        b.add(ell((s*.30,.36,.04),(.25,.29,.33)),F,'ja'+n,.12).add(ell((s*.30,.105,.30),(.165,.105,.31),rot(0,s*12,0)),P,'pi'+n,.05)
        b.add(ell((s*.33,1.29,.44),(.085,.06,.08)),'#ff9c94','tete',op='p',kc=.10)
    b.add(ell((0,1.215,.44),(.085,.06,.08)),B,'tete',.05)
    oeil(b,.207,1.480,.468,.132,tour=tour); bouche(b,1.225,.53)
    if ventre: b.add(ell((0,.66,.36),(.25,.42,.20)),B,'torse',op='p',kc=.07)
    b.x.update(nez=[0,1.375,.600,.058,'#f0788a'],dents=[0,1.262,.575],haut=1.80,centre=.85); return b
class Poil:
    """Règle la longueur et le sens du pelage zone par zone."""
    def __init__(s,M,b,base): s.M=M; s.b=b; s.v=M['v']; s.W=np.zeros((len(s.v),len(M['noms']))); np.put_along_axis(s.W,M['ix'],M['w'],1); s.L=np.full(len(s.v),base); s.S=np.tile([0,-1.,.12],(len(s.v),1))
    def os(s,*k): return sum(s.W[:,s.M['noms'].index(x)] for x in k)
    def d(s,p): return np.linalg.norm(s.v-np.array(p),axis=1)
    def plus(s,p,r,h,mir=False): s.L+=h*st(r,.05,np.minimum(s.d(p),s.d((-p[0],)+tuple(p[1:]))) if mir else s.d(p)); return s
    def mult(s,w,k): s.L*=1-(1-k)*np.clip(w,0,1); return s
    def sens(s,w,q): w=np.clip(w,0,1)[:,None]; q=q/np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-6) if np.ndim(q)==2 else np.array(q,float); s.S=s.S*(1-w)+w*q; return s
    def visage(s,nez,yeux=True,clair='#fff0da',mus=(.40,.09,.26)):
        """Poil ras autour des yeux et du museau, peau nue dans la bouche."""
        if yeux:
            ye=np.min([s.d(e[:3]) for e in s.b.x['yeux']],0); r=s.b.x['yeux'][0][5]; s.L*=.36+.64*st(r*.87,r*2.05,ye)
        s.L*=mus[0]+(1-mus[0])*st(mus[1],mus[2],s.d(nez))
        if s.b.bou:
            y,z,l,h=s.b.bou; k=l/.075; bo=np.sqrt((s.v[:,0]/1.1)**2+(s.v[:,1]-y-.01)**2)/k; f=s.v[:,2]>z-.23; s.L*=np.where(f,st(.052,.085,bo),1); g=st(.062,.085,bo)*st(.26,.12,bo)*f; s.M['ao']=s.M['ao']*(1-g)+np.maximum(s.M['ao'],.93)*g; q=(g*st(.15,.09,bo))[:,None]; s.M['c']=s.M['c']*(1-q)+lin(clair)*q
        return s
    def fin(s,meche=.35,f=7): return peigne(s.M,s.L,s.S,meche,f)
def poils_assis(M,b,base=.092,queue=(),oreilles=(),lq=.055,lo=.6,clair='#fff0da',nu=()):
    p=Poil(M,b,base); v=p.v; p.plus((0,.98,.33),.34,.045).plus((.46,1.28,.12),.30,.035,True)
    if queue: p.L+=lq*p.os(*queue)
    if oreilles: p.mult(p.os(*oreilles),lo)
    pi=p.os('piG','piD'); p.mult(pi,.58); p.mult(st(.45,.72,np.abs(v[:,0]))*(v[:,1]<1.2)*(v[:,1]>.7)*(1-(p.os(*queue) if queue else 0)),.62)
    p.visage((0,1.36,.60),clair=clair); te=p.os('tete',*oreilles); p.sens(te,v-np.array([0,1.38,.62])); p.sens(p.os('br1G','br2G','br1D','br2D'),np.stack([np.sign(v[:,0]),-.45*np.ones(len(v)),np.zeros(len(v))],1)); p.sens(pi,(0,-.2,1.)); M['ao']=np.maximum(M['ao'],.74*pi); return p
# ───────────────────────── forêt
def ecureuil():
    F='#dd7a3c'; B='#fff0d8'; b=assis(F,B,'#f7a6ae',pattes='#c9632c')
    for s,n in G:
        b.o('or'+n,(s*.33,1.76,.02),'tete'); T=rot(0,s*-10,s*-16); a=T@np.array([0,1,0]); o=np.array([s*.33,1.76,.02])
        b.add(ell(o+a*.12,(.135,.24,.085),T),F,'or'+n,.07).add(cap(o+a*.28,o+a*.47,.055,.018),'#a8481d','or'+n,.05).add(ell(o+a*.13+np.array([0,0,.10]),(.07,.15,.06),T),'#f7b49a','or'+n,.06,'s').add(ell(o+a*.13+np.array([0,0,.08]),(.085,.17,.09),T),'#f7b49a','or'+n,op='p',kc=.03)
    Q=[(.10,.34,-.42),(.46,.40,-.62),(.72,.86,-.66),(.78,1.42,-.62),(.66,1.92,-.56),(.36,2.10,-.50)]; R=[.13,.24,.33,.36,.30,.13]
    b.o('q1',Q[0],'bas').o('q2',Q[1],'q1').o('q3',Q[2],'q2').o('q4',Q[3],'q3').o('q5',Q[4],'q4')
    for i in range(5): b.add(cap(Q[i],Q[i+1],R[i],R[i+1]),['#c9632c','#dd7a3c','#e88a48','#f09a55','#f8b878'][i],f'q{i+1}',.10)
    for x in(-.06,.0,.06): b.add(ell((x,1.86,.16),(.07,.10,.07)),F,'tete',.05)
    q=['q1','q2','q3','q4','q5']
    def poil(M):
        p=poils_assis(M,b,queue=q,oreilles=('orG','orD'),lq=.085,lo=.65); w=p.os(*q); C=np.array(Q); t=np.gradient(C,axis=0); j=np.argmin(np.linalg.norm(p.v[:,None]-C[None],axis=2),1); p.sens(w,t[j]*1.0+.55*(p.v-C[j])); p.sens(p.os('orG','orD'),(0,1.,0)); return p.fin()
    return b,.036,poil
def herisson():
    F='#8a6246'; B='#ffe6c4'; b=assis('#f0cfa2',B,'#f7a6ae',pattes='#e2b98a',tour='#fff0d8')
    b.add(ell((0,.60,-.16),(.50,.55,.40)),F,'bas',.06).add(ell((0,1.50,-.09),(.575,.505,.42)),F,'tete',.05)
    for s,n in G: b.add(ell((s*.47,1.62,.16),(.12,.13,.07),rot(0,s*30,0)),'#e8bd8c','tete',.04).add(ell((s*.475,1.62,.235),(.07,.08,.05)),'#f7b49a','tete',op='p',kc=.03)
    b.add(ell((0,1.36,.56),(.11,.085,.13)),B,'tete',.08); b.x['nez']=[0,1.405,.690,.075,'#3a2620']; b.x['dents']=None; b.P=[q for q in b.P if q['c'] is None or not (np.allclose(q['c'],lin('#7a2b2f')) or np.allclose(q['c'],lin('#8a3036')))]; sourire(b,1.262,.115,.085)
    # piquants : semés sur la capuche et le dos, posés par la scène
    r=np.random.default_rng(2); X=[]
    for (c,R,os,n) in(((0,1.50,-.09),(.575,.505,.42),'tete',420),((0,.60,-.16),(.50,.55,.40),'bas',240)):
        i=np.arange(n)+.5; ph=np.arccos(1-2*i/n); th=np.pi*(1+5**.5)*i; u=np.stack([np.sin(ph)*np.cos(th),np.cos(ph),np.sin(ph)*np.sin(th)],1); p=np.array(c)+u*np.array(R)
        k=(u[:,2]<.30)&((u[:,1]>-.55) if os=='tete' else (u[:,2]<-.12)&(u[:,1]>-.7)); 
        for q,d in zip(p[k],u[k]): d=d/np.array(R); d/=np.linalg.norm(d); d=d+np.array([0,.16 if os=='tete' else -.1,-.38]); d/=np.linalg.norm(d); X.append([*np.round(q,3).tolist(),*np.round(d,3).tolist(),os])
    b.x['piquants']=X
    def poil(M): p=poils_assis(M,b,base=.070); sb=st(.06,.02,np.linalg.norm(M['c']-lin(F),axis=1)); p.mult(sb,.25); return p.fin()
    return b,.036,poil
# ───────────────────────── mer
def dauphin():
    F='#3fa6e6'; B='#f4fbff'; b=corps_neuf(); b.o('corps',(0,1.05,0)).o('tete',(0,1.45,.02),'corps').o('q1',(0,.66,-.03),'corps').o('q2',(0,.30,.0),'q1')
    b.add(ell((0,1.05,0),(.46,.56,.42)),F,'corps',.1).add(ell((0,1.52,.05),(.47,.44,.44)),F,'tete',.20).add(cap((0,.70,-.03),(0,.34,-.02),.34,.17),F,'q1',.16).add(cap((0,.34,-.02),(0,.12,.06),.165,.09),F,'q2',.10)
    for s,n in G:
        b.o('na'+n,(s*.38,1.10,.10),'corps'); T=rot(0,s*-18,s*-38); b.add(ell((s*.60,.96,.14),(.36,.13,.055),T),'#3696d8','na'+n,.08)
        b.add(ell((s*.24,.075,.10),(.30,.055,.15),rot(0,s*-22,s*8)),'#3696d8','q2',.07)
        b.add(ell((s*.30,1.36,.40),(.08,.055,.08)),'#ff9fb0','tete',op='p',kc=.10)
    b.add(ell((0,1.12,-.50),(.055,.26,.20),rot(-28,0,0)),'#3696d8','corps',.10)
    b.add(ell((0,1.40,.52),(.185,.105,.24)),F,'tete',.10).add(ell((0,1.335,.50),(.165,.075,.215)),B,'tete',.05)
    b.add(ell((0,1.02,.42),(.30,.62,.30)),B,'corps',op='p',kc=.05).add(ell((0,1.28,.55),(.36,.115,.40)),B,'tete',op='p',kc=.03)
    oeil(b,.260,1.565,.385,.125,tour='#8fd0f5',ry=.50); sourire(b,1.372,.135,.075); b.x.update(haut=1.96,centre=1.0,peau='#7fc6f0'); return b,.036,None
def crabe():
    F='#ff6a3d'; D='#e84a2a'; B='#ffe2b8'; b=corps_neuf(); b.o('corps',(0,.72,0))
    b.add(ell((0,.74,0),(.70,.44,.48)),F,'corps',.1).add(ell((0,.60,.10),(.56,.30,.42)),F,'corps',.12)
    for x,z,r in((-.30,.12,.07),(.32,.10,.08),(0,-.02,.09),(-.12,.24,.05),(.14,.25,.045)): b.add(ell((x,1.10,z),(r,.06,r)),'#ff9a5f','corps',op='p',kc=.02)
    b.add(ell((0,.44,.36),(.42,.22,.26)),B,'corps',op='p',kc=.05)
    for s,n in G:
        b.o('oe'+n,(s*.24,1.08,.16),'corps'); b.add(cap((s*.24,1.05,.16),(s*.27,1.36,.18),.075,.085),F,'oe'+n,.06).add(ell((s*.275,1.47,.18),(.160,.175,.135)),F,'oe'+n,.05)
        b.o('br1'+n,(s*.58,.78,.16),'corps').o('br2'+n,(s*.90,.92,.24),'br1'+n).o('pc'+n,(s*1.08,1.16,.28),'br2'+n)
        b.add(cap((s*.56,.76,.16),(s*.90,.92,.24),.105,.115),D,'br1'+n,.08).add(ell((s*1.02,1.12,.26),(.235,.245,.165),rot(0,0,s*-20)),F,'br2'+n,.06)
        b.add(cap((s*1.13,1.26,.27),(s*1.03,1.56,.29),.115,.035),F,'br2'+n,.05)
        b.add(cap((s*.90,1.24,.28),(s*.89,1.50,.30),.085,.030),D,'pc'+n,.02)
        b.add(ell((s*.34,.70,.44),(.09,.06,.08)),'#ffb0a0','corps',op='p',kc=.09)
        for i,(x,z) in enumerate(((.62,.14),(.64,-.08),(.58,-.28))):
            b.o(f'pa{i}{n}',(s*(x-.06),.52,z),'corps'); b.add(cap((s*(x-.06),.54,z),(s*(x+.24),.42,z+.02),.075,.065),D,f'pa{i}{n}',.05).add(cap((s*(x+.24),.42,z+.02),(s*(x+.36),.05,z+.05),.062,.028),D,f'pa{i}{n}',.03)
    b.x['yeux']=[[s*.275,1.485,.215,-.02,s*.16,.135,s,'oe'+n] for s,n in G]
    for s,n in G: b.add(ell((s*.275,1.485,.300),(.128,.150,.09)),'#ffc9a0','oe'+n,.03,'s')
    sourire(b,.745,.170,.125,os='corps'); b.x.update(haut=1.62,centre=.7,peau=F); return b,.036,None
def baleine():
    F='#4a83d8'; B='#eef6ff'; b=corps_neuf(); b.o('corps',(0,.95,0)).o('q1',(0,1.0,-.75),'corps').o('q2',(0,1.45,-1.10),'q1')
    b.add(ell((0,.98,.02),(.92,.80,.90)),F,'corps',.1).add(ell((0,.78,.12),(.86,.64,.84)),F,'corps',.15)
    b.add(chaine([(0,.95,-.70),(0,1.12,-1.02),(0,1.50,-1.20)],[.42,.26,.15]),F,'q1',.25).add(ell((0,1.60,-1.18),(.14,.13,.10)),F,'q2',.08)
    for s,n in G:
        b.add(ell((s*.30,1.76,-1.16),(.34,.13,.075),rot(0,s*-12,s*26)),'#3f74c6','q2',.08)
        b.o('na'+n,(s*.80,.72,.20),'corps'); b.add(ell((s*1.00,.60,.24),(.32,.15,.085),rot(0,s*-15,s*-34)),'#3f74c6','na'+n,.10)
        b.add(ell((s*.55,.92,.72),(.11,.08,.10)),'#ff9fb0','corps',op='p',kc=.10)
    b.add(ell((0,.32,.42),(.80,.44,.80)),B,'corps',op='p',kc=.035)
    for x in(-.44,-.27,-.09,.09,.27,.44): b.add(chaine([(x*.55,.10,.55),(x*.9,.30,.88),(x,.52,1.0)],[.018,.018,.012]),'#bcd3ee','corps',.035,'s')
    b.add(ell((0,1.80,.05),(.12,.05,.12)),'#2f5ca8','corps',.05,'s').add(ell((0,1.80,.05),(.13,.07,.13)),'#2f5ca8','corps',op='p',kc=.03)
    oeil(b,.40,1.16,.735,.165,os='corps',tour='#86b2ee',ry=.42); sourire(b,.93,.27,.16,os='corps',nx=30); b.x.update(haut=1.80,centre=.95,peau='#6f9fe2'); return b,.036,None
# ───────────────────────── montagne
def marmotte():
    F='#c08d5a'; B='#ffeccd'; b=assis(F,B,'#f7a6ae',pattes='#7d5638')
    b.add(ell((0,.56,.02),(.54,.50,.48)),F,'bas',.12).add(ell((0,.66,.42),(.30,.44,.20)),B,'torse',op='p',kc=.07)
    b.add(ell((0,1.78,.02),(.34,.20,.34)),'#8f6440','tete',op='p',kc=.12).add(ell((0,1.60,.52),(.075,.20,.12)),'#e2bd8d','tete',op='p',kc=.06)
    for s,n in G: b.o('or'+n,(s*.40,1.76,.02),'tete'); b.add(ell((s*.42,1.80,.02),(.125,.13,.07),rot(0,s*18,0)),'#8f6440','or'+n,.05).add(ell((s*.42,1.80,.085),(.07,.075,.05)),'#f0b59a','or'+n,op='p',kc=.03)
    for s in(-1,1): b.add(ell((s*.30,1.30,.28),(.20,.17,.20)),B,'tete',.12)
    b.o('queue',(0,.36,-.42),'bas').add(chaine([(0,.36,-.40),(.16,.34,-.68),(.36,.46,-.84)],[.13,.15,.11]),'#7d5638','queue',.08); b.x['nez']=[0,1.385,.600,.066,'#4a2f28']; b.x['dents']=[0,1.258,.580,1.5]
    def poil(M): p=poils_assis(M,b,queue=('queue',),oreilles=('orG','orD'),base=.10); return p.fin()
    return b,.036,poil
def quadrupede(F,B,P,museau,tour,long=.0):
    b=corps_neuf(); b.o('corps',(0,.88,-.30)).o('cou',(0,1.10,.02),'corps').o('tete',(0,1.42,.14),'cou')
    b.add(ell((0,.90,-.34),(.40,.38,.58)),F,'corps',.1).add(ell((0,.92,.02),(.36,.38,.32)),F,'corps',.18).add(cap((0,1.04,.02),(0,1.36,.12),.27,.27),F,'cou',.16)
    b.add(ell((0,1.55,.16),(.46,.42,.42)),F,'tete',.12).add(ell((0,1.36,.46),(.235,.185,.235)),museau,'tete',.12)
    for s,n in G:
        for k,z in(('a',.10),('r',-.66)):
            b.o('j'+k+n,(s*.21,.72,z),'corps').o('g'+k+n,(s*.21,.36,z),'j'+k+n); b.add(cap((s*.21,.74,z),(s*.215,.40,z),.165,.125),F,'j'+k+n,.12).add(cap((s*.215,.40,z),(s*.215,.17,z+.01),.120,.120),F,'g'+k+n,.05).add(cap((s*.215,.105,z+.02),(s*.215,.07,z+.03),.130,.140),P,'g'+k+n,.03)
        b.add(ell((s*.30,1.36,.42),(.08,.055,.08)),'#ff9fa8','tete',op='p',kc=.10)
    b.add(ell((0,.78,.28),(.22,.30,.16)),B,'corps',op='p',kc=.08)
    oeil(b,.240,1.575,.455,.130,tour=tour,ry=.42); sourire(b,1.300,.110,.075); b.x.update(haut=1.96,centre=.9); return b
def poils_quad(M,b,base,extra=(),clair='#fff0da'):
    p=Poil(M,b,base); v=p.v; p.sens(np.ones(len(v)),(0,-.75,-.75)); lg=p.os('jaG','jrG','jaD','jrD','gaG','grG','gaD','grD'); p.sens(lg,(0,-1.,0)); p.mult(lg*(v[:,1]<.55),.6); sab=(v[:,1]<.19); p.L=np.where(sab,0,p.L); p.visage((0,1.36,.68),clair=clair,mus=(.32,.18,.38)); p.M['ao']=np.maximum(p.M['ao'],.9*st(.30,.15,p.d((0,1.30,.62)))); p.sens(p.os('tete'),v-np.array([0,1.42,.62])); return p
def bouquetin():
    F='#b58358'; B='#fbe3c2'; b=quadrupede(F,B,'#4a342a','#f3d9b6','#f3d9b6')
    for s,n in G:
        b.o('or'+n,(s*.40,1.62,.04),'tete'); b.add(ell((s*.58,1.60,.04),(.22,.085,.055),rot(0,s*-20,s*-14)),F,'or'+n,.06).add(ell((s*.60,1.60,.09),(.15,.05,.05),rot(0,s*-20,s*-14)),'#f0b59a','or'+n,op='p',kc=.03)
        # grandes cornes annelées
        t=np.linspace(0,1,15); a=t*2.25; C=np.stack([s*(.15+.40*np.sin(a*.62)),1.90+.62*np.sin(a),.12-.62*(1-np.cos(a))],1); rr=.125*(1-t*.72)*(1+.16*np.sin(t*15*np.pi*.9)); b.add(chaine(C,rr),'#7b6150','tete',.02)
    b.add(chaine([(0,1.17,.52),(0,1.02,.50),(0,.90,.46)],[.085,.07,.02]),'#7d5a3e','tete',.04).add(ell((0,1.93,.16),(.10,.09,.10)),'#8a6243','tete',.05)
    b.o('queue',(0,1.05,-.86),'corps').add(cap((0,1.05,-.86),(0,1.18,-.98),.075,.05),'#6b4a36','queue',.05); b.x['nez']=[0,1.400,.690,.055,'#5a3a34']
    def poil(M): 
        p=poils_quad(M,b,.080); co=st(.075,.03,np.linalg.norm(M['c']-lin('#7b6150'),axis=1))*(p.v[:,1]>1.85); p.L*=1-co; p.plus((0,.98,.28),.30,.05); p.L=np.where((p.v[:,1]<1.14)&(p.v[:,2]>.40)&(np.abs(p.v[:,0])<.1),.11,p.L); return p.fin()
    return b,.038,poil
def licorne():
    F='#fff4f8'; b=quadrupede(F,'#ffffff','#ffc93c','#ffdfe8','#ffe3ec'); CR=['#ff8fc0','#ffb37a','#ffe07a','#9fe3a0','#86d2ff','#b9a0ff']
    for s,n in G: b.o('or'+n,(s*.27,1.90,.08),'tete'); T=rot(0,s*-8,s*-16); b.add(ell((s*.30,2.00,.08),(.095,.19,.065),T),F,'or'+n,.05).add(ell((s*.30,2.00,.14),(.05,.12,.05),T),'#ffb3cd','or'+n,op='p',kc=.03)
    b.o('cr1',(.10,1.96,-.02),'tete').o('cr2',(.44,1.60,-.12),'tete').o('cr3',(.50,1.20,-.14),'cr2')
    # crinière : grosses mèches de couleur, sur le côté et en toupet
    for i,c in enumerate(CR):
        a=i/5; x0=.02+.09*i; b.add(chaine([(x0,1.98-.02*i,-.02-.03*i),(.36+.05*np.sin(i*2),1.84-.10*i*.6,-.02-.04*i),(.50+.05*np.cos(i*2.1),1.52-.09*i,-.03-.03*i),(.46+.09*np.sin(i*1.7),1.20-.05*i,.02-.05*i)],[.10,.115,.105,.045]),c,'cr2' if i>1 else 'cr1',.025)
    b.add(chaine([(.0,2.0,.10),(-.14,1.93,.40),(-.26,1.80,.50)],[.095,.10,.035]),CR[0],'cr1',.03).add(chaine([(.02,2.0,.12),(.12,1.94,.42),(.20,1.83,.52)],[.085,.085,.03]),CR[5],'cr1',.03)
    b.o('q1',(0,1.02,-.86),'corps').o('q2',(.18,.92,-1.15),'q1')
    for i,c in enumerate(CR): b.add(chaine([(0,1.05,-.84),(.10+.03*i,1.10-.05*i,-1.08),(.26+.04*i,.86-.05*i,-1.22),(.34+.05*i,.55-.04*i,-1.16)],[.075,.105,.10,.03]),c,'q1' if i<3 else 'q2',.025)
    b.x['nez']=None; b.x['corne']=[0,2.02,.20]
    def poil(M):
        p=poils_quad(M,b,.062,clair='#ffeef3'); h=p.os('cr1','cr2','cr3','q1','q2'); C=np.max([st(.10,.03,np.linalg.norm(M['c']-lin(c),axis=1)) for c in CR],0); h=np.maximum(h*(C>.2),C*(p.v[:,1]>.2)); p.L=np.where(h>.4,.075,p.L); p.sens(h,(.25,-1.,.05)); return p.fin(.55,9)
    return b,.038,poil
def aigle():
    F='#8a5a36'; b=corps_neuf(); b.o('corps',(0,.80,0)).o('tete',(0,1.32,.06),'corps').o('queue',(0,.42,-.30),'corps')
    b.add(ell((0,.80,-.02),(.44,.50,.40)),F,'corps',.1).add(ell((0,1.50,.08),(.46,.42,.42)),'#ffffff','tete',.16).add(ell((0,1.20,.08),(.36,.22,.34)),'#ffffff','tete',.08).add(ell((0,.72,.30),(.30,.36,.18)),'#c08d5c','corps',op='p',kc=.08)
    for s,n in G:
        b.o('al1'+n,(s*.34,1.02,-.06),'corps').o('al2'+n,(s*.82,1.06,-.10),'al1'+n); al=(np.array([s*.30,1.02,-.06]),np.array([s*1.,.0,0]),[('corps',0),('al1'+n,.12),('al1'+n,.40),('al2'+n,.62)])
        b.add(ell((s*.60,.98,-.08),(.36,.19,.085)),F,'al1'+n,.10,serie=al)
        for i in range(5): x=.52+.22*i; b.add(ell((s*(x+.04),.84-.02*i+.03*i,-.10),(.115,.33-.02*i,.050),rot(0,0,s*(6+15*i))),['#7a4d2c','#6b4226'][i%2],'al1'+n if i<2 else 'al2'+n,.035,serie=al)
        b.add(ell((s*1.10,1.06,-.09),(.36,.13,.07),rot(0,0,s*8)),F,'al2'+n,.07,serie=al)
        b.o('se'+n,(s*.19,.38,.06),'corps'); b.add(cap((s*.19,.46,.05),(s*.19,.22,.08),.135,.085),F,'se'+n,.08)
        for d in(-.075,0,.075): b.add(cap((s*.19+d*.6,.17,.10),(s*.19+d*1.3,.07,.25),.052,.038),'#ffc02e','se'+n,.03)
        b.add(ell((s*.24,1.72,.36),(.17,.050,.09),rot(0,s*20,s*14)),'#ffffff','tete',.04)
        b.add(ell((s*.31,1.38,.38),(.08,.055,.08)),'#ffb3ac','tete',op='p',kc=.10)
    for i in range(3): b.add(ell(((i-1)*.15,.26,-.44),(.11,.27,.045),rot(38,0,(i-1)*-16)),'#ffffff','queue',.04)
    for x,y,z in((0,1.92,.02),(-.09,1.88,-.02),(.09,1.88,-.02)): b.add(ell((x,y,z),(.05,.12,.05),rot(-25,0,-x*200)),'#ffffff','tete',.04)
    b.add(chaine([(0,1.44,.46),(0,1.43,.62),(0,1.36,.72),(0,1.25,.735)],[.125,.105,.070,.018]),'#ffb520','tete',.025).add(ell((0,1.315,.55),(.075,.035,.10)),'#f09a10','tete',.02)
    oeil(b,.215,1.555,.420,.125,tour='#ffffff',ry=.36); b.x.update(haut=1.92,centre=.95,peau='#f2ece4')
    def poil(M):
        p=Poil(M,b,.060); v=p.v; p.visage((0,1.36,.66),mus=(.5,.10,.3)); jaune=(M['c'][:,0]>.7)&(M['c'][:,2]<.12); p.L=np.where(jaune,0,p.L); al=p.os('al1G','al2G','al1D','al2D'); p.mult(al,.55); p.sens(al,np.stack([np.sign(v[:,0])*.5,-1*np.ones(len(v)),np.zeros(len(v))],1)); p.sens(p.os('tete'),v-np.array([0,1.52,.60])); return p.fin(.22,8)
    return b,.038,poil
# ───────────────────────── nuages
def oiseau(dos='#ffcf3a',ventre='#fff3cf',aile='#ffb21e',bec='#ff7a2e',gorge=None,hiro=False):
    b=corps_neuf(); b.o('corps',(0,.60,0)).o('tete',(0,.98,.04),'corps').o('queue',(0,.45,-.32),'corps')
    b.add(ell((0,.60,0),(.40,.42,.38)),dos,'corps',.1).add(ell((0,1.04,.06),(.41,.38,.38)),dos,'tete',.16).add(ell((0,.55,.26),(.30,.34,.22)),ventre,'corps',op='p',kc=.06)
    if gorge: b.add(ell((0,.90,.40),(.29,.17,.20)),gorge,'tete',op='p',kc=.04)
    for s,n in G:
        b.o('al1'+n,(s*.32,.74,-.02),'corps').o('al2'+n,(s*.72,.80,-.04),'al1'+n); L=1.0 if hiro else .62; al=(np.array([s*.28,.74,-.02]),np.array([s*1.,0,0]),[('corps',0),('al1'+n,.10),('al1'+n,.28*L/.62*.8),('al2'+n,.75*L)])
        if hiro: b.add(chaine([(s*.30,.74,-.02),(s*.62,.86,-.04),(s*.98,.80,-.05),(s*1.36,.60,-.06)],[.13,.115,.075,.015]),aile,'al1'+n,.08,serie=al).add(ell((s*.62,.70,-.04),(.32,.17,.045),rot(0,0,s*-6)),aile,'al1'+n,.06,serie=al).add(ell((s*.95,.68,-.05),(.30,.10,.035),rot(0,0,s*-22)),aile,'al2'+n,.05,serie=al)
        else: b.add(ell((s*.56,.72,-.02),(.32,.18,.065),rot(0,0,s*-8)),aile,'al1'+n,.08,serie=al).add(ell((s*.62,.62,-.02),(.24,.11,.05),rot(0,0,s*-22)),aile,'al1'+n,.05,serie=al)
        b.add(ell((s*.27,.93,.36),(.075,.05,.07)),'#ff9c94','tete',op='p',kc=.09)
        if hiro: b.add(chaine([(s*.06,.42,-.30),(s*.16,.22,-.52),(s*.30,.0,-.66)],[.085,.06,.012]),aile,'queue',.05)
    if not hiro:
        for i in(-1,0,1): b.add(ell((i*.09,.40,-.42),(.08,.19,.04),rot(50,0,-i*18)),aile,'queue',.04)
        for x in(-.06,0,.06): b.add(ell((x,1.44,.04),(.04,.11,.04),rot(-15,0,-x*260)),aile,'tete',.03)
    b.add(ell((0,.985,.47),(.085,.055,.13)),bec,'tete',.02).add(ell((0,.945,.45),(.06,.035,.09)),'#e2601c','tete',.015)
    oeil(b,.190,1.085,.360,.112,tour='#ffffff' if hiro else '#fff0c0',ry=.40); b.x.update(haut=1.42,centre=.75,peau=dos)
    def poil(M):
        p=Poil(M,b,.050); v=p.v; p.visage((0,.97,.55),mus=(.5,.08,.22)); be=np.maximum(st(.08,.03,np.linalg.norm(M['c']-lin(bec),axis=1)),st(.08,.03,np.linalg.norm(M['c']-lin('#e2601c'),axis=1))); p.L*=1-be; al=p.os('al1G','al2G','al1D','al2D'); p.mult(al,.5); p.sens(al,np.stack([np.sign(v[:,0]),-.6*np.ones(len(v)),np.zeros(len(v))],1)); p.sens(p.os('tete'),v-np.array([0,1.02,.5])); return p.fin(.22,9)
    return b,.032,poil
hirondelle=lambda:oiseau('#2f4fa8','#fff6e8','#263f8c','#3a3340','#f0683c',True)
TOUS=dict(ecureuil=ecureuil,herisson=herisson,dauphin=dauphin,crabe=crabe,baleine=baleine,marmotte=marmotte,bouquetin=bouquetin,aigle=aigle,oiseau=oiseau,licorne=licorne,hirondelle=hirondelle)
if __name__=='__main__':
    for n in sys.argv[1:] or TOUS:
        b,pas,poil=TOUS[n](); M=b.maille(pas); M=poil(M) if poil else M; ecrit(n+'.json',b,M,dict(x=b.x))
