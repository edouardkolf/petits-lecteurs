# sc.sh <scene> <monde> <bete> <texte> <sortie> t1 t2 … : planche d'une scène
n=$1; m=$2; b=$3; x=$4; o=$5; shift 5; sed "s/SCENE/$n/; s/BETE/$b/; s/MONDE/$m/g; s/TEXTE/$x/" src/bancs.js > src/_$n.js; bash photos.sh src/_$n.js $o "$@"; rm src/_$n.js
