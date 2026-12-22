"""Gonfle les morceaux préparés par calques.mjs et écrit les scènes en relief. Étape 2 sur 2, voir tout.sh.
python3 art/fetes/gonfle.py <dossier de travail> <gonfle.py d'educative-app> <dossier de sortie>"""
import importlib.util,json,os,re,sys,glob
import numpy as np
from PIL import Image
from multiprocessing import Pool
W,G,OUT=sys.argv[1:4]
sp=importlib.util.spec_from_file_location('g',G); g=importlib.util.module_from_spec(sp); sp.loader.exec_module(g)
D=json.load(open(f'{W}/scenes.json')); os.makedirs(OUT,exist_ok=True)
def un(a):
    """Image recadrée au plus juste ; rend sa place dans le carré d'origine (0 à 1)."""
    id,px=a; L=g.lit(f'{W}/calques/{id}.json')
    if not L: return id,None
    im=g.gonfle(L,rayon=min(46,max(16,46*120/max(px,60)))); t=int(np.clip(px*2.1,40,512)); q=g.reduit(im,t); ys,xs=np.where(q[...,3]>6)
    if not len(xs): return id,None
    x0,x1,y0,y1=max(xs.min()-1,0),min(xs.max()+2,t),max(ys.min()-1,0),min(ys.max()+2,t); Image.fromarray(q[y0:y1,x0:x1]).save(f'{OUT}/{id}.webp',quality=82,method=6); return id,(x0/t,y0/t,(x1-x0)/t,(y1-y0)/t)
if __name__=='__main__':
    for f in glob.glob(f'{OUT}/*.webp'):
        if not os.path.basename(f).startswith('decor'): os.remove(f)
    with Pool(2) as p: B=dict(p.map(un,D['sizes'].items(),chunksize=2))
    r=lambda v:('%.2f'%v).rstrip('0').rstrip('.')
    def im(m):
        b=B[m[1]]; x,y,s=map(float,m[2].split())
        return '' if b is None else f'<image href="{{{m[1]}}}" x="{r(x+b[0]*s)}" y="{r(y+b[1]*s)}" width="{r(b[2]*s)}" height="{r(b[3]*s)}"/>'
    for n,s in D['scenes'].items(): open(f'{OUT}/{n}.svg.txt','w').write(re.sub(r'<image data-id="(\w+)" data-box="([^"]+)"/>',im,s))
    O=json.load(open(f'{W}/objets.json')); J={}
    for k,o in O.items():
        b=B[f'objet-{k}']; x,y,s=o['box']; J[k]=[round(v/100,4) for v in(x+b[0]*s-o['ox'],y+b[1]*s,b[2]*s,b[3]*s)]
    json.dump(J,open(f'{OUT}/objets.json','w'),ensure_ascii=False,indent=0)
    print(len(B),'morceaux,',sum(os.path.getsize(f) for f in glob.glob(f'{OUT}/*'))//1024,'Ko')
