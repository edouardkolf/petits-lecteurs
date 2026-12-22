"""Contours des objets de la fête (lettres de Fredoka 650, étoile), pour calques.mjs. Unités : 100 = 1 em (lettres) ou le rayon (étoile).
python3 art/fetes/objets.py <dossier de travail>"""
import json,math,re,sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
F='node_modules/@fontsource-variable/fredoka/files/fredoka-latin%s-wght-normal.woff2'
P=[instantiateVariableFont(TTFont(F%x),{'wght':650}) for x in('','-ext')]
src=open('src/games/reading/curriculum.ts').read(); src=src[src.index('GRAPHEME_ROWS'):src.index('export const GRAPHEMES')]
O={}
def pose(id,d,haut,bas,bord,ep,w):
    """Un socle foncé décalé vers le bas donne l'épaisseur ; le dessus est plein, un peu dodu."""
    f=f'<path d="{d}" fill="%s" stroke="%s" stroke-width="{ep}" stroke-linejoin="round"%s/>'
    svg=f%(bord,bord,f' transform="translate(0 {w})"')+f%(f'url(#{id}g)',f'url(#{id}g)','')
    return f'<defs><linearGradient id="{id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{haut}"/><stop offset="1" stop-color="{bas}"/></linearGradient></defs>{svg}'
for up in dict.fromkeys(m[1] for m in re.finditer(r"\[\s*'[^']*',\s*'([^']+)'",src)):
    x=0; g=[]
    for ch in up:
        f=next((f for f in P if ord(ch) in f.getBestCmap()),None)
        if f is None: g=None; break
        k=100/f['head'].unitsPerEm; n=f.getBestCmap()[ord(ch)]; pen=SVGPathPen(f.getGlyphSet()); f.getGlyphSet()[n].draw(TransformPen(pen,(k,0,0,-k,x,0))); g.append(pen.getCommands()); x+=f['hmtx'][n][0]*k
    if not g: print('sans glyphe :',up); continue
    side=max(x+24,128); O[up]=dict(box=[x/2-side/2,-42-side/2+4,side],ox=x/2,svg=pose('l',' '.join(g),'#ff93a4','#f4586f','#b52f4a',5.4,6))
pts=[]
for i in range(10): a=math.radians(-90+36*i); r=100*(.53 if i%2 else 1); pts.append(f'{math.cos(a)*r:.1f} {math.sin(a)*r:.1f}')
O['STAR']=dict(box=[-130,-128,260],ox=0,svg=pose('s','M '+' L '.join(pts)+' Z','#ffe06a','#f9ac14','#b9740c',30,10))
json.dump(O,open(f'{sys.argv[1]}/objets.json','w'),ensure_ascii=False); print(len(O),'objets :',' '.join(O))
