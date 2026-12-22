"""Décors de cinéma des fêtes : rendus Cycles vus par la caméra de la scène temps réel (repère three.js : y en haut, z vers nous).
python3 decor.py <nom> [--devant] [--pct=50] [--spp=24]"""
import sys; sys.path.insert(0,'/home/claude/da/art/carte')
from kit import *; import kit; from objets_foret import *
opt=lambda k,d:next((type(d)(a.split('=')[1]) for a in sys.argv if a.startswith(f'--{k}=')),d); NOM=sys.argv[1]; DEV='--devant' in sys.argv
CAM=dict(pos=(0,2.7,10.6),vise=(0,1.72,0),fov=42,aspect=.66); SOL=np.array([-.62,.92,.52])   # soleil, vu de la scène
sc=reset(); r=np.random.default_rng(5); T3=lambda x,y,z:(x,-z,y)
def brume(m,c,d0,d1,fmax):
    nt=m.node_tree; out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'); src=out.inputs[0].links[0].from_socket; cd=nt.nodes.new('ShaderNodeCameraData'); mr=nt.nodes.new('ShaderNodeMapRange'); mr.interpolation_type='SMOOTHSTEP'; mr.inputs[1].default_value=d0; mr.inputs[2].default_value=d1; mr.inputs[4].default_value=fmax; e=nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*lin(c),1); mx=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(cd.outputs['View Distance'],mr.inputs[0]); nt.links.new(mr.outputs[0],mx.inputs[0]); nt.links.new(src,mx.inputs[1]); nt.links.new(e.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],out.inputs[0]); return m
def feuille(m):   # la lumière traverse les feuilles
    p=m.node_tree.nodes['Principled BSDF']; nt=m.node_tree; tr=nt.nodes.new('ShaderNodeBsdfTranslucent'); add=nt.nodes.new('ShaderNodeMixShader'); add.inputs[0].default_value=.38; c=p.inputs['Base Color'].links[0].from_socket; nt.links.new(c,tr.inputs[0]); out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'); nt.links.new(p.outputs[0],add.inputs[1]); nt.links.new(tr.outputs[0],add.inputs[2]); nt.links.new(add.outputs[0],out.inputs[0]); return m
def herbe(n,x,z,h,garde=None,pal=('#3f8f2c','#a9e055'),w=.022,plat=.45):
    X=r.uniform(*x,n);Z=r.uniform(*z,n); 
    if garde is not None: k=garde(X,Z); X,Z=X[k],Z[k]; n=len(X)
    H=r.uniform(*h,n)*(1+.35*np.sin(X*1.7+Z*2.3)); a=r.uniform(0,6.28,n); pl=r.uniform(.1,plat,n)*H; dx,dz=np.cos(a),np.sin(a); s=np.stack([-dz,dx],1)*w*r.uniform(.7,1.3,n)[:,None]
    P=[]; 
    for t,ww in((0,1.),(.5,.8),(1.,.0)): 
        cx=X+dx*pl*t*t; cz=Z+dz*pl*t*t; y=H*t-.02
        P+= [np.stack([cx-s[:,0]*ww,-(cz-s[:,1]*ww),y],1),np.stack([cx+s[:,0]*ww,-(cz+s[:,1]*ww),y],1)] if ww else [np.stack([cx,-cz,y],1)]
    V=np.stack(P,1).reshape(-1,3); i=np.arange(n)*5; k=(r.random(n)*.55+.25+.2*np.sin(X*.9+1)*np.cos(Z*.7))[:,None]; c=lin(pal[0])*(1-k)+lin(pal[1])*k; C=np.stack([c*.42,c*.42,c*.85,c*.85,np.clip(c*1.25,0,1)],1).reshape(-1,3); F=[q for j in i for q in((j,j+1,j+3,j+2),(j+2,j+3,j+4))]
    return B().add(V,F,C,np.repeat(np.tile(norm(np.array([-.1,-.35,1.]))[None],(n,1)),5,0))
def grand_chene():
    b=B(); br='#8a5b36'
    b.tube([(0,0,-.2),(0,0,.25),(.05,0,.9),(-.05,0,1.7),(.0,0,2.6),(.1,0,3.6)],[1.02,.72,.56,.52,.50,.42],br,40,ridge=.07)
    for a in np.arange(7)/7*6.28+.3: b.tube([(math.cos(a)*.35,math.sin(a)*.35,.55),(math.cos(a)*.75,math.sin(a)*.75,.18),(math.cos(a)*1.25,math.sin(a)*1.25,-.03)],[.26,.2,.07],br,14,ridge=.05)
    for q in([(0,0,2.5),(-.8,-.2,3.3),(-1.5,-.3,3.9)],[(0,0,2.7),(.9,-.2,3.4),(1.6,-.2,4.1)],[(0,0,2.3),(.55,-.5,2.75),(1.05,-.8,3.0)]): b.tube(q,[.34,.22,.12],br,16,ridge=.05)
    # creux bordé d'un bourrelet
    c=np.array([.02,-.56,1.55]); b.ball(c+np.array([0,.0,0]),(.29,.09,.36),'#24120a',4); a=np.linspace(0,2*np.pi,33); b.tube([c+np.array([math.cos(t)*.30,-.03+.02*math.sin(3*t),math.sin(t)*.37]) for t in a],.075,'#a77245',12,cap=False,ridge=.05)
    f=B(); bl=[((x,y,z),q) for x,y,z,q in((0,0,5.0,1.5),(-1.6,-.2,4.6,1.1),(1.3,-.1,4.8,1.0),(-.8,-.8,4.1,.85),(.9,-.8,4.15,.85),(-2.4,.2,5.1,1.0),(.2,.4,6.0,1.3),(-1.2,.3,5.9,1.1),(1.4,.3,6.0,1.1))]; f.leafy(bl,.15,'#2f7d2c','#9bdc4c',1.5,hi='#d6f584'); return b,f
if NOM=='foret':
    H='#dff3b4'; MAT=brume(material('m',.7,.25),H,13,38,.72); LEAF=brume(feuille(material('l',.6,.2,rand=.10)),H,13,38,.72); GR=brume(material('g',.95,.05),H,13,38,.6)
    if not DEV:
        N=90; gx,gz=np.meshgrid(np.linspace(-14,14,N),np.linspace(-30,9,N),indexing='ij'); P=np.stack([gx.ravel(),-gz.ravel(),np.zeros(N*N)],1); P[:,2]=.35*np.clip((-gz.ravel()-7)/10,0,1)**2*4+.05*fbm(P,.5,3)*np.clip((np.abs(gx.ravel())+np.maximum(-gz.ravel()-3,0)-1.5)/3,0,1); t=.5+.5*fbm(P,.35,3,4); c=lin('#4f9a34')*(1-t[:,None])+lin('#86c94a')*t[:,None]
        put(B().add(P,[(i*N+j,(i+1)*N+j,(i+1)*N+j+1,i*N+j+1) for i in range(N-1) for j in range(N-1)],c).mesh('sol',GR))
        put(herbe(120000,(-5,5),(-7,8.6),(.09,.24)).mesh('h',LEAF)); put(herbe(60000,(-11,11),(-18,-6),(.16,.36),w=.04).mesh('h2',LEAF))
        a,f=grand_chene(); put(a.mesh('tronc',brume(material('ec',.9,.1,bump=14),H,13,38,.72)),T3(-2.55,0,-3.6),1.0,.15); put(f.mesh('feu',LEAF),T3(-2.55,0,-3.6))
        L=[tree(k,s).mesh('t',LEAF) for k,s in(('oak',1),('lime',8),('pink',5),('deep',10),('lime',12))]; Pn=[pine(k,tone=t).mesh('p',LEAF) for k,t in((1,0),(2,1),(3,2))]
        for x,z,s,m in((3.9,-6.5,2.9,L[2]),(5.6,-9,3.4,L[1]),(-5.8,-9,3.4,L[1]),(1.2,-14,3.2,L[0]),(-1.4,-15,3.0,L[4]),(3.6,-13,3.4,L[3]),(-4.2,-13,3.3,L[2]),(7.5,-12,3.8,L[0]),(-8,-12,3.6,L[3])): put(m,T3(x,.35*np.clip((-z-7)/10,0,1)**2*4,z),s,r.uniform(0,6))
        for i in range(34): x=-15+i*.9+r.normal()*.2; z=-20-r.random()*7; put(Pn[i%3],T3(x,.35*np.clip((-z-7)/10,0,1)**2*4-.1,z),r.uniform(2.6,3.9),r.uniform(0,6))
        Bu=[bush(1).mesh('b',LEAF),bush(3,'#e8303a').mesh('b',LEAF),bush(5,None,('#3f8f2c','#b9e860')).mesh('b',LEAF)]
        for x,z,s,k in((2.5,-3.4,1.9,1),(3.5,-2.6,1.6,0),(-3.6,-1.9,1.7,2),(-1.35,-3.3,1.3,0),(4.4,-5,2.2,2),(1.9,-7.5,1.9,0),(-.3,-8.5,1.8,2)): put(Bu[k],T3(x,0,z),s,r.uniform(-.5,.5))
        Fl=[flower(c,petals=p).mesh('f',MAT) for c,p in(('#ffffff',7),('#ff78ab',5),('#a87bf0',5),('#5fa8ff',5),('#ffffff',7))]+[tulip('#ffc629').mesh('f',MAT)]; Mu=[mushroom(1).mesh('m',MAT),mushroom(2).mesh('m',MAT)]; Fo=[fern(k).mesh('fo',LEAF) for k in(1,2)]
        n=0
        while n<150:
            x,z=r.uniform(-4.5,4.5),r.uniform(-6,6.5)
            if abs(x)<1.55+.1*max(0,-z) and z>-4: continue
            put(Fl[r.integers(6)],T3(x,.02,z),r.uniform(.8,1.25),r.uniform(-.6,.6)); n+=1
        for x,z,s in((-1.55,-2.35,1.5),(-1.95,-2.0,1.05),(-1.25,-2.0,.8),(2.05,-1.6,1.15),(2.4,-1.9,.8)): put(Mu[r.integers(2)],T3(x,.02,z),s)
        for x,z,s in((-3.3,-2.9,1.9),(3.1,-4.2,2.0),(-2.2,-1.0,1.2),(2.9,-.6,1.3)): put(Fo[r.integers(2)],T3(x,0,z),s,r.uniform(0,6))
        for x,z,s in((2.75,-2.5,.42),(-2.9,.2,.3)): put(rock(3).mesh('r',GR),T3(x,.05,z),s)
    else:   # premier plan flou : feuillages et fleurs au bord du cadre
        sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'; Fo=[fern(k).mesh('fo',LEAF) for k in(1,2)]; Fl=[flower(c,petals=p).mesh('f',MAT) for c,p in(('#ffffff',7),('#ff78ab',5),('#a87bf0',5))]
        for x,y,z,s in((-1.75,.20,5.6,1.5),(1.8,.15,5.7,1.6)): put(Fo[r.integers(2)],T3(x,y,z),s,r.uniform(0,6))
        for x,y,z,s,k in((-1.55,.42,5.9,1.3,1),(-1.85,.55,5.8,1.3,0),(1.6,.42,5.9,1.3,2),(1.9,.6,5.7,1.3,1)): put(Fl[k],T3(x,y,z),s,r.uniform(-.4,.4))
        br=B(); br.leafy([((-1.9,-5.8,4.55),.55),((-1.3,-5.9,4.9),.5),((2.0,-5.8,4.7),.55),((1.45,-5.9,5.05),.45),((-2.2,-5.6,4.0),.35)],.13,'#2f7d2c','#9bdc4c',1.3,core=True); put(br.mesh('br',LEAF))

LUM=dict(e=6.2,c=(1,.90,.70),bg=(.78,.92,.98,1),bf=1.05,sol=SOL)
un=lambda q:q[0] if isinstance(q,tuple) else q
def lueur(b,nom='ciel'):
    m=bpy.data.materials.new(nom); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); at=nt.nodes.new('ShaderNodeVertexColor'); at.layer_name='Col'; e=nt.nodes.new('ShaderNodeEmission'); o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(at.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],o.inputs[0]); return b.mesh(nom,m)
def toile(K,z=-42,w=60,y0=-14,y1=44,halo=None,n=70):
    """Fond peint : dégradé vertical K=[(hauteur, couleur)…] et halo de lumière (x, y, rayon, couleur, force)."""
    X,Y=np.meshgrid(np.linspace(-w,w,n),np.linspace(y0,y1,n),indexing='ij'); h=np.array([k[0] for k in K]); c=np.array([lin(k[1]) for k in K]); C=np.stack([np.interp(Y.ravel(),h,c[:,i]) for i in range(3)],1)
    for hx,hy,R,col,f in halo or []: t=(np.exp(-((X.ravel()-hx)**2+(Y.ravel()-hy)**2)/R**2)*f)[:,None]; C=C*(1-t)+lin(col)*t
    P=np.stack([X.ravel(),np.full(n*n,-z),Y.ravel()],1); put(lueur(B().add(P,[(i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1) for i in range(n-1) for j in range(n-1)],C)))
def nappe(f,mat,x=14,z=(-30,9),nx=160,nz=240,nom='sol'):
    gx,gz=np.meshgrid(np.linspace(-x,x,nx),np.linspace(*z,nz),indexing='ij'); y,c=f(gx.ravel(),gz.ravel()); P=np.stack([gx.ravel(),-gz.ravel(),y],1); put(B().add(P,[(i*nz+j,(i+1)*nz+j,(i+1)*nz+j+1,i*nz+j+1) for i in range(nx-1) for j in range(nz-1)],c).mesh(nom,mat))
if DEV and NOM!='foret': sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'
if NOM=='mer':
    from objets_mer import coral,starfish,shell,chest,fish
    H='#35b4dc'; LUM.update(e=3.3,c=(1,.95,.82),bg=(.22,.62,.90,1),bf=.80,sol=np.array([-.30,1.,.42])); hz=lambda m,f=.88:brume(m,H,10.5,30,f)
    SA=hz(material('sable',.95,.05)); CO=hz(material('corail',.55,.35)); AL=hz(feuille(material('algue',.5,.3,rand=.12)))
    def algue(seed,h=3.,c=('#1f7a4d','#8fe06a')):
        q=np.random.default_rng(seed); b=B()
        for k in range(5):
            x,y=q.normal(size=2)*.22; H_=h*q.uniform(.6,1.1); t=np.linspace(0,1,16); ph=q.uniform(0,6); X=x+.20*H_*.25*np.sin(t*5+ph)*t; Y=y+.12*np.cos(t*4+ph)*t; w=.12*np.sin(np.pi*np.clip(t*.93+.05,0,1))**.6; a=q.uniform(0,3)
            V=np.concatenate([np.stack([X+s_*w*np.cos(a),Y+s_*w*np.sin(a)+.02*np.abs(s_),t*H_],1) for s_ in(-1,0,1)]); C=np.tile(lin(c[0])*(1-t[:,None])+lin(c[1])*t[:,None],(3,1))*np.repeat([1.,.8,1.],16)[:,None]; b.add(V,[(j*16+i,j*16+i+1,(j+1)*16+i+1,(j+1)*16+i) for j in(0,1) for i in range(15)],C)
        return b
    if not DEV:
        toile([(-14,'#1c86b8'),(4,'#2aa9d8'),(14,'#6fd8f0'),(26,'#d4f8ff')],halo=[(-7,24,15,'#ffffff',.85)])
        def f(x,z): P=np.stack([x,z,x*0],1); d=.028*np.sin(z*7+1.6*np.sin(x*1.3)+3*fbm(P,.5,2)); n=fbm(P,.35,3,4); y=d+.10*n*np.clip((np.abs(x)-1.2)/2,0,1)+.9*np.clip((-z-6)/14,0,1)**1.5+.35*np.clip((np.abs(x)-2.4)/4,0,1); t=np.clip(.5+.5*n+d*6,0,1)[:,None]; return y,lin('#cfa566')*(1-t)+lin('#f3dca4')*t
        nappe(f,SA,nx=240,nz=700)
        for x,z,s,k in((-2.6,-1.8,2.5,1),(-3.3,-3.6,3.4,4),(2.75,-2.2,2.4,2),(3.7,-4.6,3.4,5),(-1.6,-6.8,2.7,7),(1.7,-8.2,3.0,8),(-4.6,-8,4.2,3),(4.9,-10,4.4,6),(0.1,-12.5,3.4,9),(-2.4,.9,1.1,10),(2.55,.6,1.2,11)): put(coral(k).mesh('co',CO),T3(x,.05,z),s,r.uniform(0,6))
        for x,z,s,k in((-2.35,-2.9,1.5,1),(2.2,-3.3,1.25,2),(-3.0,-1.0,.9,3),(3.4,-1.3,1.0,4),(-3.6,-7,2.8,5),(3.4,-8,2.6,6)): put(rock(k,moss=False,tone='#8d86a8').mesh('r',CO),T3(x,-.02,z),s,r.uniform(0,6))
        for x,z,h,k in((-2.85,-3.2,5.2,1),(-3.4,-2.2,4.4,2),(-2.1,-4.6,3.6,3),(3.1,-3.6,4.2,4),(3.8,-3.0,5.4,5),(2.3,-6.0,3.0,6),(-4.4,-5.5,6,7),(5,-7,6,8),(-.9,-9.5,2.6,9)): put(algue(k,h).mesh('al',AL),T3(x,0,z),1.,r.uniform(0,6))
        put(un(chest()).mesh('cf',CO),T3(1.72,.0,-3.6),1.5,-.45)
        for i in range(26):
            x,z=r.uniform(-3.4,3.4),r.uniform(-4,5.5)
            if abs(x)<1.45: continue
            put((starfish(['#ff8a3d','#ff5f7a','#ffc53a'][i%3]) if i%2 else shell(['#ffc2d4','#ffd9a8'][i//2%2])).mesh('e',CO),T3(x,.05,z),r.uniform(.8,1.3),r.uniform(0,6))
        for i in range(120):
            x,z=r.uniform(-4,4),r.uniform(-5,6.5); k=B(); k.ball((0,0,0),(1,.8,.55),['#fff6e0','#c9b8d8','#e7a98c','#a9c7cf'][i%4],2,bump=.2); put(k.mesh('g',CO),T3(x,.02,z),r.uniform(.018,.05),r.uniform(0,6))
        for x,y,z,s,c1,c2 in((-1.9,3.5,-5,1.5,'#ff8a1f','#ffffff'),(-1.45,3.25,-5.4,1.2,'#ff8a1f','#ffffff'),(1.6,4.2,-7,1.6,'#ffd23a','#5a6cff'),(2.2,3.9,-6.6,1.3,'#ffd23a','#5a6cff'),(1.1,2.9,-9,1.4,'#ff6fa5','#fff0a8'),(-.7,4.9,-11,1.6,'#8fe3ff','#ffffff'),(.0,4.6,-11.5,1.6,'#8fe3ff','#ffffff'),(-1.3,4.5,-11.8,1.5,'#8fe3ff','#ffffff')): put(fish(c1,c2).mesh('p',CO),T3(x,y,z),s,r.uniform(-.4,.4),flip=x<0)
    else:
        for x,y,z,s,k in((-1.75,.1,5.6,1.25,2),(1.85,.05,5.7,1.3,5)): put(coral(k).mesh('co',CO),T3(x,y,z),s,r.uniform(0,6))
        for x,z,h,k in((-2.05,5.5,5.,1),(2.15,5.5,4.4,4)): put(algue(k,h).mesh('al',AL),T3(x,0,z),1.,1)
if NOM=='montagne':
    from objets_montagne import plankhouse,cairn
    H='#bfe2f7'; LUM.update(e=6.8,c=(1,.92,.76),bg=(.66,.84,1.,1),bf=1.15); hz=lambda m,f=.55:brume(m,H,13,60,f); MAT=hz(material('m',.7,.25)); LEAF=hz(feuille(material('l',.6,.2,rand=.10))); GR=hz(material('g',.95,.05)); RO=hz(material('ro',.92,.08),.72)
    def pic(cx,cz,h,l,seed,n=230):
        """Pic découpé : crêtes ridées, neige sur les pentes douces et les hauteurs."""
        gx,gz=np.meshgrid(np.linspace(-1.5,1.5,n),np.linspace(-1.1,1.1,n),indexing='ij'); x,z=gx.ravel(),gz.ravel(); P=np.stack([x,z,x*0],1); w=fbm(P,1.6,4,seed)*.20; rd=np.hypot(x+w,z*1.25+w); cr=1-np.abs(fbm(P,2.6,5,seed+7)); y=np.clip(1-rd,0,1)**1.12*(.70+.46*cr)+.05*fbm(P,9,4,seed+3)*np.clip(1-rd,0,1); Y=y.reshape(n,n); gy,gzz=np.gradient(Y*h/l); st=np.hypot(gy,gzz).ravel()*n/3
        t=np.clip((y-.30-.10*fbm(P,5,3,seed+1)-.10*np.clip(st-1.25,0,2))/.05,0,1)[:,None]; k=np.clip(.5+.9*fbm(P,7,4,seed+5),0,1)[:,None]; roc=lin('#6f7fa0')*(1-k)+lin('#b6bed0')*k; pr=np.clip((.20-y)/.08,0,1)[:,None]; roc=roc*(1-pr)+lin('#6fa85a')*pr; C=roc*(1-t)+lin('#dbe6f6')*t; C=C*.80
        put(B().add(np.stack([x*l+cx,-(z*l+cz),y*h-.4],1),[(i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1) for i in range(n-1) for j in range(n-1)],C).mesh('pic',RO))
    rel=lambda x,z:.30*np.clip((-z-5)/10,0,1)**1.6*6+.35*np.clip((np.abs(x)-2.6)/5,0,1)*np.clip((3-z)/6,0,1)
    if not DEV:
        toile([(-14,'#eaf7ff'),(6,'#d6effc'),(20,'#8fcdf5'),(40,'#5fb0ee')],halo=[(-14,28,13,'#fff6dc',.8)])
        def f(x,z): P=np.stack([x,z,x*0],1); t=np.clip(.5+.6*fbm(P,.35,3,4),0,1)[:,None]; return rel(x,z)+.05*fbm(P,.6,3)*np.clip((np.abs(x)-1.4)/2,0,1),lin('#5fa53a')*(1-t)+lin('#a3d653')*t
        nappe(f,GR)
        def hb(n,x,z,h,**k):
            b=herbe(n,x,z,h,**k); V=b.v[0]; V[:,2]+=rel(V[:,0],-V[:,1]); return b
        put(hb(120000,(-5,5),(-7,8.6),(.07,.18),pal=('#4c9a30','#c0e35e')).mesh('h',LEAF)); put(hb(70000,(-12,12),(-20,-6),(.14,.30),pal=('#4c9a30','#c0e35e'),w=.04).mesh('h2',LEAF))
        for a in((-6.0,-30,11.5,10.5,3),(6.2,-33,14.5,12,11),(.2,-39,9.5,9,21),(15,-29,9,9,31),(-17,-31,10,9,41)): pic(*a)
        Pn=[pine(k,tone=t).mesh('p',LEAF) for k,t in((1,0),(2,1),(3,2),(4,0))]
        for i in range(60): x=-14+i*.48+r.normal()*.3; z=-17.5-r.random()*4; put(Pn[i%4],T3(x,rel(np.array([x]),np.array([z]))[0]-.1,z),r.uniform(1.3,2.1),r.uniform(0,6))
        for x,z,s in((-3.5,-6.2,2.5),(-4.7,-8,3.0),(-2.7,-10.5,2.0),(4.9,-8.4,2.7),(3.9,-12.5,2.1),(6.2,-10,3.0)): put(Pn[r.integers(4)],T3(x,rel(np.array([x]),np.array([z]))[0]-.05,z),s,r.uniform(0,6))
        m=un(plankhouse()).mesh('ch',MAT)
        if m: put(m,T3(1.45,rel(np.array([1.45]),np.array([-9.0]))[0]-.05,-9.0),1.15,-.35)
        for x,z,s,k in((-2.45,-2.7,1.25,1),(-1.85,-2.1,.6,2),(2.45,-2.7,1.2,3),(2.95,-1.9,.75,4),(2.0,-1.75,.6,5),(-3.1,.2,.7,6),(-3.7,-3.8,1.7,7)): put(rock(k,moss=False,tone='#8f96a6').mesh('r',GR),T3(x,-.04,z),s,r.uniform(0,6))
        Fl=[flower(c,mid=m_,petals=p).mesh('f',MAT) for c,m_,p in(('#ffffff','#ffd23a',8),('#3f6bff','#ffffff',5),('#ff78ab','#ffd23a',5),('#ffd52e','#ff9a1f',6),('#a87bf0','#ffe27a',5),('#ffffff','#f0e49a',9))]; n=0
        while n<190:
            x,z=r.uniform(-4.6,4.6),r.uniform(-7,6.5)
            if abs(x)<1.5+.1*max(0,-z) and z>-4: continue
            put(Fl[r.integers(6)],T3(x,.0+rel(np.array([x]),np.array([z]))[0],z),r.uniform(.65,1.1),r.uniform(-.6,.6)); n+=1
    else:
        Fl=[flower(c,mid=m_,petals=p).mesh('f',MAT) for c,m_,p in(('#ffffff','#ffd23a',8),('#3f6bff','#ffffff',5),('#ff78ab','#ffd23a',5),('#ffd52e','#ff9a1f',6))]
        for x,y,z,s,k in((-1.5,.35,5.9,1.4,1),(-1.85,.52,5.8,1.5,0),(-1.2,.18,6.1,1.2,3),(1.55,.40,5.9,1.4,2),(1.9,.58,5.7,1.5,0),(1.2,.2,6.1,1.2,1)): put(Fl[k],T3(x,y,z),s,r.uniform(-.4,.4))
        put(herbe(5000,(-2.6,2.6),(5.6,6.3),(.18,.42)).mesh('h',LEAF),T3(0,-.05,0))
if NOM=='nuages':
    from objets_ciel import cloud,rainbow,castle
    H='#cfe4fb'; LUM.update(e=2.0,c=(1,.83,.70),bg=(.50,.66,1.,1),bf=.50); hz=lambda m,f=.62:brume(m,H,13,46,f); NU=material('nu',1.,.0,sss=.0); NU.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=.55; NU.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value=(.35,.28,.30); NU=hz(NU); MAT=hz(material('m',.6,.2)); AR=hz(material('ar',.6,.1),.35)
    def bosse(q,R,seed,aplat=.8):
        b=B(); g=np.random.default_rng(seed); b.ball(q,(R,R,R*aplat),'#ffffff',4,bump=.05,bf=2.2,seed=seed)
        for i in range(16): d=g.normal(size=3); d[2]=abs(d[2])*.8; d/=np.linalg.norm(d); k=R*g.uniform(.26,.46); b.ball(np.array(q)+d*np.array([R,R,R*aplat])*.86,k,'#ffffff',3,bump=.06,bf=2.5,seed=seed+i)
        return b
    if not DEV:
        toile([(-14,'#ffe3d6'),(4,'#ffe9dc'),(11,'#d3e8fb'),(22,'#8ec8f8'),(40,'#5aa7ef')],halo=[(-13,17,12,'#fff3cf',.9)])
        # sol : dessus de nuage, dômes serrés, plus plat sur la scène
        g=np.random.default_rng(4); Q=[]
        for i in range(620): z=g.uniform(-26,9); w=3.6+.55*max(0,5-z); Q.append((g.uniform(-w,w),z,g.uniform(.45,1.15)*(1+.05*max(0,-z))))
        Q=np.array(Q)
        def f(x,z):
            y=np.full(len(x),-.6)
            for qx,qz,R in Q: d2=(x-qx)**2+(z-qz)**2; y=np.maximum(y,-.62*R+np.sqrt(np.clip(R*R-d2,0,None))*1.0)
            P=np.stack([x,z,x*0],1); pl=np.clip((np.maximum(np.abs(x)/1.7,np.abs(z-.6)/2.2)-.75)/.6,0,1); pl=pl*pl*(3-2*pl); y=np.minimum(y,.9)*(.30+.70*pl)-.09*(1-pl)+.03*fbm(P,2.4,3)+.012*fbm(P,7,2); return y,np.repeat(lin('#ffffff')[None],len(x),0)
        nappe(f,NU,x=16,nx=420,nz=520)
        for i,(x,y,z,R) in enumerate(((-3.1,.1,-3.2,1.25),(-4.3,.6,-4.6,1.8),(3.2,.1,-3.6,1.3),(4.5,.7,-5.4,2.),(-2.4,-.1,-1.6,.62),(2.6,-.1,-1.5,.66),(-5.6,1.,-9,2.8),(6.4,1.,-11,3.1),(-1.6,.2,-11,1.6),(2.0,.3,-13,2.0),(-7,1.5,-16,3.6),(8,1.6,-18,4.),(0,.5,-20,3.0),(-4,.6,-21,3.2),(4.4,.8,-22,3.2))): put(bosse((0,0,0),R,i+1).mesh('bo',NU),T3(x,y,z))
        for i,(x,y,z,s) in enumerate(((-2.2,5.0,-9,1.7),(2.5,6.1,-12,2.2),(-4.6,7.6,-17,3.2),(4.9,3.9,-15,2.2),(.9,9.4,-22,3.0))): c=cloud(i+2,11); b=B(); b.v=c.v;b.f=c.f;b.n=c.n;b.k=c.k;b.c=[np.ones_like(q) for q in c.c]; put(b.mesh('cl',NU),T3(x,y,z),s,r.uniform(-.3,.3))
        put(rainbow(3.1).mesh('arc',AR),T3(1.2,-1.6,-17.5),2.9)
    else:
        for i,(x,y,z,R) in enumerate(((-1.95,.18,5.5,.62),(-1.35,-.08,5.9,.42),(2.0,.2,5.5,.66),(1.4,-.05,5.9,.44),(-2.0,4.75,5.6,.5),(2.1,4.9,5.6,.5))): put(bosse((0,0,0),R,i+3).mesh('bo',NU),T3(x,y,z))
l=bpy.data.lights.new('s','SUN'); l.energy=LUM['e']; l.angle=math.radians(4); l.color=LUM['c']; o=bpy.data.objects.new('s',l); sc.collection.objects.link(o); o.rotation_euler=Vector(T3(*LUM['sol'])).to_track_quat('Z','Y').to_euler()
W_=bpy.data.worlds.new('w'); sc.world=W_; W_.use_nodes=True; bg=W_.node_tree.nodes['Background']; bg.inputs[0].default_value=LUM['bg']; bg.inputs[1].default_value=LUM['bf']
c=bpy.data.cameras.new('c'); c.sensor_fit='VERTICAL'; c.angle=math.radians(CAM['fov']); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); p=Vector(T3(*CAM['pos'])); v=Vector(T3(*CAM['vise'])); o.location=p; o.rotation_euler=(v-p).to_track_quat('-Z','Y').to_euler(); c.dof.use_dof=True; c.dof.focus_distance=(v-p).length; c.dof.aperture_fstop=c.lens/1000/.24; sc.camera=o
sc.cycles.samples=opt('spp',24); sc.render.resolution_y=1500; sc.render.resolution_x=int(1500*CAM['aspect']); sc.render.resolution_percentage=opt('pct',100); sc.cycles.max_bounces=4; sc.render.filepath=f"/tmp/fetes/{NOM}{'-devant' if DEV else ''}.png"; bpy.ops.render.render(write_still=True)
