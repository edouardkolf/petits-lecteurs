"""Les parcelles du grand jardin (src/screens/garden) : un bac de terre de 26 trous par monde, et l'étiquette de bois des fleurs.
Se fabrique avec le générateur du jardin d'educative-app (art/carte : mêmes matières, même lumière) :
  python3 art/jardin/parcelles.py <educative-app> <foret|mer|montagne|nuages|etiquette> --sortie=/tmp/parcelles [--pct=50 --spp=12]
  python3 art/jardin/parcelles.py <educative-app> images --sortie=/tmp/parcelles     → src/screens/garden/images/*.webp
La place des trous est calculée dans src/screens/garden/parcels.ts : garder les deux d'accord (constantes ci-dessous)."""
import os, sys
ICI = os.path.dirname(os.path.abspath(__file__))
CIBLE = os.path.join(ICI, '..', '..', 'src', 'screens', 'garden', 'images')
carte = os.path.join(os.path.abspath(sys.argv.pop(1)), 'art', 'carte')
NOM = sys.argv[1]
sys.argv[1] = 'petits-malins'
SORTIE = next((a.split('=')[1] for a in sys.argv if a.startswith('--sortie=')), '/tmp/parcelles')
os.makedirs(SORTIE, exist_ok=True)
if NOM == 'images':
    import glob
    from PIL import Image
    os.makedirs(CIBLE, exist_ok=True)
    for f in glob.glob(f'{SORTIE}/*.png'):
        n = os.path.basename(f)[:-4]
        i = Image.open(f).convert('RGBA' if n == 'etiquette' else 'RGB')
        i.save(f'{CIBLE}/{n}.webp', quality=84, method=6)
        print(n, i.size, os.path.getsize(f'{CIBLE}/{n}.webp') // 1024, 'Ko')
    sys.exit()
os.chdir(carte)
sys.path.insert(0, carte)
import formes, monde
from monde import *
import objets_mer as OM, objets_montagne as OT, objets_ciel as OC
from betes import crab, fox, marmot, rabbit, snowman, turtle, unicorn
from objets_jardin import arrosoir

FH = 860                                      # hauteur d'une parcelle (largeur : 412)
X0, X1, Y0, Y1 = 36, 376, 176, 812            # le bac
RANG, COLS, PAS_Y, BAS_Y = 7, 4, 90, 782      # 7 rangs de 4, le premier en bas ; le dernier n'a que 2 trous, au milieu
TROUS = [(X0 + (X1 - X0) * ((k % COLS) + .5 + (1 if k >= 24 else 0)) / COLS, BAS_Y - PAS_Y * (k // COLS)) for k in range(26)]

ouvre(dict(foret=0, mer=1, montagne=2, nuages=3, etiquette=0)[NOM])
M.TOP, M.BOT, M.HPX, M.YR = 0, FH, FH, FH / 2
M.S = M.ND = np.array([[-999., -999.]])
pris.clear()


def camera(z=2):
    light(M.sc, 3.1, .74)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.sensor_fit = 'VERTICAL'; c.ortho_scale = FH / U; c.clip_end = 900
    o = bpy.data.objects.new('c', c); M.sc.collection.objects.link(o); o.rotation_euler = (math.pi / 2 - E, 0, 0)
    o.location = w(W / 2, M.YR) + 150 * np.array([0, -CE, SE]); M.sc.camera = o; R = M.sc.render
    R.resolution_x, R.resolution_y, R.resolution_percentage = W * z, FH * z, int(opt('pct', 100))
    M.sc.cycles.samples = int(opt('spp', 24)); R.filepath = f'{SORTIE}/{NOM}.png'; return R


if NOM == 'etiquette':
    b = B(); R0 = rotm(-.42, 0, 0); q = lambda x, y, z: R0 @ np.array([x, y, z])
    b.box(q(0, .03, .14), (.11, .07, .42), '#a86f3b', R0, r=.02)
    formes.prisme(b, formes.rect(.92, .66, .13), q(0, .0, .56), R0 @ rotm(math.pi / 2, 0, 0), .075, '#c98f52', .02)
    formes.prisme(b, formes.rect(.78, .53, .09), q(0, -.072, .56), R0 @ rotm(math.pi / 2, 0, 0), .014, '#fff6e0', .006)
    put(b.mesh('e', M.MAT), w(206, 450), 1.0)
    att = B().add([(-9, -14, 0), (9, -14, 0), (9, 14, 0), (-9, 14, 0)], [(0, 1, 2, 3)], lin('#8a6a4a')); att = put(att.mesh('ombre', M.GR)); att.is_shadow_catcher = True
    R = camera(8); R.film_transparent = True; R.image_settings.color_mode = 'RGBA'; R.use_border = R.use_crop_to_border = True
    R.border_min_x, R.border_max_x = (206 - 34) / W, (206 + 52) / W; R.border_min_y, R.border_max_y = 1 - (450 + 8) / FH, 1 - (450 - 46) / FH
    bpy.ops.render.render(write_still=True); sys.exit()

bord = lambda x: min(x, W - x)
hors = lambda x, y, m=0: x < X0 - m or x > X1 + m or y < Y0 - m or y > Y1 + m


def met(f, x, y, s=1., rz=0., z=0., flip=False, place=0):
    for k, q in enumerate(f if isinstance(f, tuple) else (f,)):
        put(q if not isinstance(q, B) else q.mesh('o', M.MAT if k == 0 else M.GLOW), w(x, y, z), s, rz, flip=flip)
    if place: pris.append((x, y - 10, place))


def seme(L, n, rad, s0, s1, cond=lambda x, y: True, rz=6.28, z=0.):
    c = 0
    for _ in range(n * 90):
        if c >= n: break
        x, y, s = r.uniform(-12, W + 12), r.uniform(-6, FH + 24), r.uniform(s0, s1)
        if not hors(x, y, 4 + rad * s * .5) or not cond(x, y) or any((x - a) ** 2 + (y - b) ** 2 < (q + rad * s) ** 2 for a, b, q in pris): continue
        pris.append((x, y, rad * s)); put(L[r.integers(len(L))], w(x, y, z), s, r.random() * rz); c += 1


def bac(cadre, cadre2, terre=('#6f4529', '#a8764a')):
    a, c = w(X0, Y0), w(X1, Y1); Q, G = grille(X0, X1, Y0 - 4, Y1 + 4, 3)
    sil = .10 + .035 * np.cos((Q[:, 1] - BAS_Y) / PAS_Y * 2 * math.pi) + .02 * nz(Q, .05, 5, 3)
    nappe(Q, G, sil, lin(terre[0])[None] * (1 + .45 * (sil - .10)[:, None] * 9 + .16 * nz(Q, .08, 6, 3)[:, None]), M.GR, 'terre')
    b = B(); [b.ball(w(x, y + 2, .12), (.36, .30, .09), terre[1], 4, bump=.10, seed=k) for k, (x, y) in enumerate(TROUS)]; put(b.mesh('buttes', M.GR))
    b = B(); m = np.random.default_rng(3)
    [b.ball(w(m.uniform(X0 + 6, X1 - 6), m.uniform(Y0 + 4, Y1 - 4), .11), m.uniform(.025, .065), ['#6b4328', '#a06c42', '#8a5834'][k % 3], 2) for k in range(420)]; put(b.mesh('mottes', M.GR))
    b = B(); lx, ly = c[0] - a[0], a[1] - c[1]
    for y in (a[1] + .13, c[1] - .13): b.box(((a[0] + c[0]) / 2, y, .12), (lx + .54, .22, .38), cadre, r=.07, jit=.12)
    for x in (a[0] - .13, c[0] + .13): b.box((x, (a[1] + c[1]) / 2, .12), (.22, ly + .3, .38), cadre2, r=.07, jit=.12)
    for x in (a[0] - .13, c[0] + .13):
        for y in (a[1] + .13, c[1] - .13): b.box((x, y, .17), (.34, .34, .56), cadre, r=.09); b.ball((x, y, .47), .12, cadre2, 4)
    put(b.mesh('cadre', M.MAT))


P, F = grille(-40, W + 40, -20, FH + 60)
fl = lambda *cs: [flower(c, petals=5 + k % 2).mesh('f', M.MAT) for k, c in enumerate(cs)]
if NOM == 'foret':
    gc = lambda P: rampe(np.clip(np.atleast_2d(P)[:, 1] / FH, 0, 1), [(0, '#9fd960'), (1, '#86c94c')]) * (1 + .14 * nz(P, .011, 8, 3) + .06 * nz(P, .05, 21, 2))[:, None]
    zf = lambda P: .02 * nz(np.atleast_2d(P), .02, 3)
    nappe(P, F, zf(P), gc(P), M.GR, 'sol'); herbe(8000, 0, FH + 30, lambda P: (P[:, 0] < X0 - 10) | (P[:, 0] > X1 + 10) | (P[:, 1] < Y0 - 10) | (P[:, 1] > Y1 + 10), gc, zf)
    bac('#c58a50', '#b97b45')
    for k, s, x, y, e in (('oak', 1, 28, 92, 1.5), ('pink', 5, 102, 66, 1.45), ('lime', 8, 316, 62, 1.45), ('pink', 6, 392, 100, 1.5)): met(tree(k, s).mesh('a', M.LEAF), x, y, e, x, place=34)
    met(fox(), 150, 143, 1.6, .15, flip=True, place=34); met(rabbit(), 262, 143, 1.55, -.2, place=32); met(arrosoir(), 206, 128, 1.15, .2, place=30)
    seme([bush(1).mesh('b', M.LEAF), bush(3, '#e8303a').mesh('b', M.LEAF)], 9, 16, .8, 1.15); seme([mushroom(1).mesh('m', M.MAT)], 5, 9, 1.1, 1.4)
    seme(fl('#ffffff', '#ff78ab', '#fff1a8', '#a87bf0'), 46, 7, 1.0, 1.4)
elif NOM == 'mer':
    bordm = lambda P: 70 + 14 * np.sin(P[:, 0] / 52) + 8 * np.sin(P[:, 0] / 23 + 1); d = P[:, 1] - bordm(P)
    sable = rampe(np.clip(d / 60, 0, 1), [(0, '#e6c78e'), (.4, '#f4dca4'), (1, '#fbeab9')]) * (1 + .07 * nz(P, .05, 5, 3))[:, None]
    eau = rampe(np.clip(-d / 80, 0, 1), [(0, '#9fe6ea'), (.3, '#58cbe6'), (1, '#36aee0')]); ec = np.exp(-((d + 5 + 3 * nz(P, .06, 9)) / 3.2) ** 2)[:, None]
    k = smooth(-3, 3, d)[:, None]; nappe(P, F, .03 * nz(P, .03, 4) * k[:, 0] - .06 * (1 - k[:, 0]), (eau * (1 - k) + sable * k) * (1 - ec) + ec * lin('#ffffff'), M.GR, 'plage')
    bac('#f3f6fa', '#4aa6de')
    met(OM.palm(1), 24, 158, 1.45, .2, place=30); met(OM.palm(2), 392, 156, 1.4, -.4, place=30); met(OM.boat(), 206, 62, 1.1, .1, place=50); met(crab(), 132, 150, 1.6, .1, place=36); met(OM.sandcastle(), 290, 148, 1.2, 0, place=40)
    met(OM.starfish(), 206, 140, 1.4, .3, place=22); met(turtle(), 60, 846, 1.3, .3, place=36)
    seme([OM.fish(a, b).mesh('f', M.MAT) for a, b in (('#ff8a1f', '#ffffff'), ('#ffd23a', '#46b3ff'))], 5, 16, 1., 1.3, lambda x, y: 16 < y < 50, .4)
    seme([OM.shell().mesh('s', M.MAT), OM.shell('#ffffff').mesh('s', M.MAT), OM.starfish('#ff9fb4').mesh('s', M.MAT)], 24, 9, .9, 1.3, lambda x, y: y > 110)
elif NOM == 'montagne':
    nappe(P, F, .05 * nz(P, .02, 3), lin('#d3dfee')[None] * (1 + .07 * nz(P, .03, 8, 3))[:, None], M.GR, 'neige')
    bac('#b5523f', '#8f4030')
    met(OT.plankhouse(snow=True), 206, 128, 1.2, 0, place=58); met(snowman(), 312, 154, 1.25, -.2, place=36); met(marmot(), 112, 156, 1.45, .1, place=28)
    for k, x, y, e in ((5, 26, 124, 1.45), (6, 74, 76, 1.35), (5, 352, 82, 1.35), (6, 396, 132, 1.5)): met(pine(k, True).mesh('p', M.LEAF), x, y, e, x, place=24)
    seme([pine(k, True).mesh('p', M.LEAF) for k in (5, 6)], 9, 15, .55, .75, lambda x, y: y < 150 or y > 836); seme([rock(k, False, '#c9d3e2').mesh('r', M.MAT) for k in (1, 2)], 9, 30, .18, .32)
    seme(fl('#5f7dff', '#ffffff', '#ff9cc4'), 18, 7, .9, 1.2)
else:
    nappe(P, F, np.zeros(len(P)), rampe(np.clip(P[:, 1] / FH, 0, 1), [(0, '#8f9bec'), (.3, '#b4b8f6'), (.65, '#f3c3e0'), (1, '#ffd3c4')]), mat_ciel(), 'ciel', loin=80)
    bac('#ff9ec2', '#ffd36a')
    N = [OC.cloud(k, 9, '#ffffff', '#d5dcf2').mesh('n', M.GR) for k in range(5)]
    for x in np.arange(-4, W + 30, 46): put(N[r.integers(5)], w(x, Y1 + 34 + r.normal() * 5, -.25), 1.15 + .2 * r.random()); put(N[r.integers(5)], w(x + 20, Y0 - 4 + r.normal() * 4, -.35), 1.0 + .2 * r.random())
    for y in np.arange(Y0 + 20, Y1 + 10, 44):
        for x in (8, W - 8): put(N[r.integers(5)], w(x + r.normal() * 3, y + r.normal() * 5, -.35), .72 + .2 * r.random())

    def ciel(f, x, y, s, tilt=0, incl=1.):
        for k, q in enumerate(f if isinstance(f, tuple) else (f,)): face(q.mesh('o', M.MAT if k == 0 else M.GLOW), x, y, s, tilt, 0, 0, False, incl)
    ciel(OC.moon(), 62, 66, .8, .15); ciel(OC.balloon(passager=OC.rabbit), 346, 126, .82, .05, .55); ciel(OC.star(face=True), 206, 54, .62, .1)
    [ciel(OC.star(), x, y, .24, a) for x, y, a in ((130, 40, .3), (270, 46, .8), (110, 106, .1), (300, 24, .5), (20, 120, .9), (254, 104, .2), (396, 40, .4))]
    met(unicorn(), 170, 160, 1.45, -.1, .35)
camera(); bpy.ops.render.render(write_still=True)
