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
l=bpy.data.lights.new('s','SUN'); l.energy=6.2; l.angle=math.radians(4); l.color=(1,.90,.70); o=bpy.data.objects.new('s',l); sc.collection.objects.link(o); o.rotation_euler=Vector(T3(*SOL)).to_track_quat('Z','Y').to_euler()
W_=bpy.data.worlds.new('w'); sc.world=W_; W_.use_nodes=True; bg=W_.node_tree.nodes['Background']; bg.inputs[0].default_value=(.78,.92,.98,1); bg.inputs[1].default_value=1.05
c=bpy.data.cameras.new('c'); c.sensor_fit='VERTICAL'; c.angle=math.radians(CAM['fov']); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); p=Vector(T3(*CAM['pos'])); v=Vector(T3(*CAM['vise'])); o.location=p; o.rotation_euler=(v-p).to_track_quat('-Z','Y').to_euler(); c.dof.use_dof=True; c.dof.focus_distance=(v-p).length; c.dof.aperture_fstop=c.lens/1000/.24; sc.camera=o
sc.cycles.samples=opt('spp',24); sc.render.resolution_y=1500; sc.render.resolution_x=int(1500*CAM['aspect']); sc.render.resolution_percentage=opt('pct',100); sc.cycles.max_bounces=4; sc.render.filepath=f"/tmp/fetes/{NOM}{'-devant' if DEV else ''}.png"; bpy.ops.render.render(write_still=True)
