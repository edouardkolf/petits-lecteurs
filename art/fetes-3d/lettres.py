"""Contours maigres de Fredoka : le biseau de l'extrusion leur rend leur graisse, bien ronde."""
import json,os,re
os.chdir('/home/claude/da-pl')
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont,OverlapMode
from fontTools.pens.recordingPen import DecomposingRecordingPen
import pathops
F='node_modules/@fontsource-variable/fredoka/files/fredoka-latin%s-wght-normal.woff2'
P=[instantiateVariableFont(TTFont(F%x),{'wght':330}) for x in('','-ext')]
src=open('src/games/reading/curriculum.ts').read(); src=src[src.index('GRAPHEME_ROWS'):src.index('export const GRAPHEMES')]
ch=sorted({c for m in re.finditer(r"\[\s*'[^']*',\s*'([^']+)'",src) for c in m[1]}); O={}
for c in ch:
    f=next(f for f in P if ord(c) in f.getBestCmap()); k=1/f['head'].unitsPerEm; n=f.getBestCmap()[ord(c)]; gs=f.getGlyphSet(); p=pathops.Path(); gs[n].draw(p.getPen(glyphSet=gs)); p.simplify(fix_winding=True); L=[]
    for op,a in p.segments:
        r=lambda q:[round(q[0]*k,4),round(q[1]*k,4)]
        if op=='qCurveTo':
            a=list(a)
            for i in range(len(a)-1): e=a[-1] if i==len(a)-2 else ((a[i][0]+a[i+1][0])/2,(a[i][1]+a[i+1][1])/2); L.append(['Q',[r(a[i]),r(e)]])
        elif op=='closePath': L.append(['Z',[]])
        elif op!='endPath': L.append([{'moveTo':'M','lineTo':'L','curveTo':'C'}[op],[r(q) for q in a]])
    O[c]=dict(a=round(f['hmtx'][n][0]*k,4),d=L)
json.dump(O,open('/home/claude/f3d/lettres.json','w'),separators=(',',':'),ensure_ascii=False); print(len(O),O['M']['d'])
