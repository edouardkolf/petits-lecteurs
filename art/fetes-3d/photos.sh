# photos.sh <src> <sortie> t1 t2 …
src=$1; out=$2; shift 2; rm -f /tmp/s-*.png; node vue.mjs $src /tmp/s.png 412 860 "$@" 2>&1 | grep -v "proxy\|accounts\|^If\|^Allowed\|^Use"; python3 - "$out" <<'P'
from PIL import Image
import glob,sys
f=sorted(glob.glob('/tmp/s-*.png')); n=min(8,len(f)); k=-(-len(f)//n); s=Image.new('RGB',(n*300,k*630))
for i,x in enumerate(f): s.paste(Image.open(x).convert('RGB').resize((297,620)),((i%n)*300,i//n*630))
s.save(sys.argv[1])
P
