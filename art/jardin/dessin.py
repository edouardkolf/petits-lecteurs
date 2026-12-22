"""L'objet « dessin libre » du jardin : une feuille pendue à un fil, et un pot de gros crayons.
Se fabrique avec le générateur du jardin d'educative-app (art/carte/jardin.py, mêmes matières, même lumière) :
  python3 art/jardin/dessin.py <educative-app> [--spp=24]   → src/screens/hub/jardin/drawing.webp et jardin.json"""
import json, os, shutil, sys
ICI = os.path.dirname(os.path.abspath(__file__))
CIBLE = os.path.join(ICI, '..', '..', 'src', 'screens', 'hub', 'jardin')
TMP = '/tmp/jardin-dessin'
os.makedirs(TMP, exist_ok=True)
shutil.copy(f'{CIBLE}/jardin.json', TMP)
carte = os.path.join(os.path.abspath(sys.argv.pop(1)), 'art', 'carte')
sys.argv += [f'--sortie={TMP}', '--seul=drawing']  # aucun objet de Petits Malins ne porte ce nom : seule la scène se prépare
os.chdir(carte)
sys.path.insert(0, carte)
from jardin import *
from objets_jardin import *

LIEU, TAILLE = (314, 542), .98   # juste devant le robot : l'ombre du robot passe derrière la feuille
L, H, Z = 1.14, 1.10, .80         # la feuille : largeur, hauteur, hauteur du centre


def crayon(b, p, d, c, l=.50, r=.062):
    p, d = np.array(p, float), norm(np.array(d, float))
    b.tube([p, p + d * l], [r, r], c, 18)
    b.tube([p + d * l, p + d * (l + .10)], [r, r * .42], '#f3d3a2', 18)
    b.tube([p + d * (l + .10), p + d * (l + .15)], [r * .42, .004], c, 14)


def dessin():
    b = B()
    R = rotm(-.34, 0, 0)
    q = lambda x, y, z: R @ np.array([x, y, z])
    haut = Z + H / 2 + .07
    for s in (-1, 1):
        jonc(b, [q(s * .80, .04, -.05), q(s * .80, .04, haut + .12)], .062, BOIS2)
        b.ball(q(s * .80, .04, haut + .15), .088, '#ee453d' if s < 0 else '#ffc928', 4)
        touffe(b, s * .80, -.10, 1.0)
        touffe(b, s * .70, -.04, .7)
    b.tube([q(x, .0, haut - .035 * (1 - (x / .80) ** 2)) for x in np.linspace(-.80, .80, 24)], .016, '#f4ead2', 10)
    b.box(q(0, .0, Z), (L, .035, H), '#fffdf6', R, r=.016)
    for x, c in ((-.40, '#3f8fe0'), (.40, '#46b35a')):   # pinces à linge
        for k in (-1, 1):
            b.box(q(x + k * .028, -.045, haut - .045), (.05, .075, .20), c, R @ rotm(0, k * .10, 0), r=.018)
    # pot de crayons, au pied du poteau de droite
    x, y = .62, -.22
    b.tube([(x, y, -.02), (x, y, .27)], [.165, .195], '#8a6be0', 32, False)
    anneau(b, (x, y, .27), .193, .024, '#a48bf0')
    b.tube([(x, y, .20), (x, y, .21)], [.17, .17], '#4a3590', 28)
    for dx, dy, c in ((-.075, .02, '#ee453d'), (.0, .06, '#ffc928'), (.085, .01, '#3f8fe0'), (.01, -.06, '#46b35a')):
        crayon(b, (x + dx * .6, y + dy * .6, .10), (dx * 1.5, dy * .8, .5), c, .34)
    crayon(b, (-.66, -.30, .06), (1, .22, .0), '#ff7eb6', .40)
    touffe(b, .84, -.24, .7)
    # la place du vrai dessin : la feuille, sous les pinces
    b.toile = [q(sx * (L / 2 - .05), -.02, z) for sx, z in ((-1, Z + H / 2 - .13), (1, Z + H / 2 - .13), (1, Z - H / 2 + .05), (-1, Z - H / 2 + .05))]
    return b,


p = dessin()
detache('drawing', p, 140, 500, TAILLE, (139, 260, 265, 95))
px = [(c[0] * TAILLE * U, -(c[1] * SE + c[2] * CE) * TAILLE * U) for c in p[0].toile]
info['objets']['drawing']['toile'] = [round(v, 1) for v in (px[0][0], px[0][1], px[1][0] - px[0][0], px[3][1] - px[0][1])]
info['lieux']['est2'] = list(LIEU)
json.dump(info, open(f'{TMP}/jardin.json', 'w'), indent=1, default=float)
from PIL import Image
Image.open(f'{TMP}/drawing.png').convert('RGBA').save(f'{CIBLE}/drawing.webp', quality=82, method=6, alpha_quality=85)
shutil.copy(f'{TMP}/jardin.json', CIBLE)
print(info['objets']['drawing'])
