sed "s/s.aller(4);/s.qualite(0); s.aller(4);/" src/banc.js > src/banc2.js
for d in 1 2; do DPR=$d node vue.mjs src/banc.js /tmp/a$d.png 412 860 1.75 7.2 | grep -v proxy;  DPR=$d node vue.mjs src/banc2.js /tmp/b$d.png 412 860 1.75 7.2| grep -v proxy; done; rm src/banc2.js
python3 -c "
from PIL import Image
s=Image.new('RGB',(2400,1500))
for i,n in enumerate(['a2-00','b2-00','a1-00','b1-00','a2-01','b2-01','a1-01','b1-01']): s.paste(Image.open(f'/tmp/{n}.png').convert('RGB').resize((824,1720),1).crop((112,720,712,1470) if i>3 else (212,500,812,1250)),(i%4*600,i//4*750))
s.save('/tmp/v.png')"
