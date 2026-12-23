"""L'arche fleurie du hub, au bout du chemin : l'entrée du grand jardin.
Se fabrique avec le générateur du jardin d'educative-app (mêmes matières, même lumière), comme dessin.py :
  python3 art/jardin/arche.py <educative-app> [--spp=24]   → src/screens/hub/jardin/arche.webp et jardin.json"""
import json, os, shutil, sys
ICI = os.path.dirname(os.path.abspath(__file__))
CIBLE = os.path.join(ICI, '..', '..', 'src', 'screens', 'hub', 'jardin')
TMP = '/tmp/jardin-arche'
os.makedirs(TMP, exist_ok=True)
shutil.copy(f'{CIBLE}/jardin.json', TMP)
carte = os.path.join(os.path.abspath(sys.argv.pop(1)), 'art', 'carte')
sys.argv += [f'--sortie={TMP}', '--seul=arche']  # aucun objet de Petits Malins ne porte ce nom : seule la scène se prépare
os.chdir(carte)
sys.path.insert(0, carte)
from jardin import *
from objets_jardin import *

LIEU, TAILLE = (207, 688), 1.22   # au bout du chemin, juste devant le potager


def arche():
    b, f = B(), B()
    R, H = .62, .92               # demi-largeur, hauteur des poteaux
    pts = [(-R, 0, z) for z in np.linspace(-.05, H, 6)] + [(-R * math.cos(t), 0, H + R * .92 * math.sin(t)) for t in np.linspace(.15, math.pi - .15, 22)] + [(R, 0, z) for z in np.linspace(H, -.05, 6)]
    for y in (-.13, .13):
        jonc(b, [(x, y, z) for x, _, z in pts], .045, '#ffffff')
    for x, _, z in pts[1:-1:2]:   # barreaux entre les deux arcs
        jonc(b, [(x, -.13, z), (x, .13, z)], .024, '#f1ece2', 10)
    A = np.array(pts)[1:-1]
    f.leafy([((x * 1.02, -.02, z), .13 + .035 * math.sin(i * 2.1)) for i, (x, _, z) in enumerate(A)], .075, '#2f8a3c', '#9be05c', 1.5)
    cols = ['#ff78ab', '#ffffff', '#ffd23a', '#ff5a5f', '#a87bf0']
    for i, (x, _, z) in enumerate(A):
        for k in range(2):
            a = rng.uniform(-.6, .6)
            bouton_fleur(b, (x * 1.02 + rng.normal() * .05, -.16 - .02 * k, z + rng.normal() * .06), rotm(1.0, 0, a), rng.uniform(.075, .105), cols[(i * 2 + k * 3) % 5], 5 + i % 2)
    for s in (-1, 1):
        touffe(b, s * R, -.16, 1.0); touffe(b, s * (R + .12), -.05, .8)
    return b, ('LEAF', f)


detache('arche', arche(), 140, 500, TAILLE, (139, 260, 265, 95))
info['lieux']['arche'] = list(LIEU)
json.dump(info, open(f'{TMP}/jardin.json', 'w'), indent=1, default=float)
from PIL import Image
Image.open(f'{TMP}/arche.png').convert('RGBA').save(f'{CIBLE}/arche.webp', quality=82, method=6, alpha_quality=85)
shutil.copy(f'{TMP}/jardin.json', CIBLE)
print(info['objets']['arche'])
