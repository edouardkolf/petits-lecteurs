# gros.sh <src> t1 t2 : gros plans pleine définition du visage
DPR=3 node vue.mjs $1 /tmp/g.png 412 860 $2 $3 2>&1 | grep -v "proxy\|accounts\|^If\|^Allowed\|^Use\|ReadPixels"
