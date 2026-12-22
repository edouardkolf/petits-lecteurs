#!/bin/sh
# Refait les fêtes de fin de niveau en relief (≈ 10 min). Prérequis : pip install fonttools brotli opencv-python numpy pillow.
#   sh art/fetes/tout.sh <dépôt educative-app>
# Les décors (src/games/reading/celebration/relief/decor-*.webp) se rendent à part, dans educative-app : art/carte/fetes.py.
cd "$(dirname "$0")/../.."
T=$(mktemp -d)
python3 art/fetes/objets.py $T && node art/fetes/calques.mjs $T && python3 art/fetes/gonfle.py $T "$1/art/icones/gonfle.py" src/games/reading/celebration/relief
