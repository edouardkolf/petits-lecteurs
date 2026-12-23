"""Le grand jardin (src/screens/garden) : la vue des quatre jardins, un bac de terre de 26 trous par monde, l'étiquette des fleurs.
Se fabrique avec le générateur du jardin d'educative-app (art/carte : mêmes matières, même lumière) :
  python3 art/jardin/parcelles.py <educative-app> <foret|mer|montagne|nuages|vue|etiquette> --sortie=/tmp/parcelles [--pct=50 --spp=12]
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
from betes import crab, fox, hedgehog, marmot, rabbit, snowman, turtle, unicorn
from objets_jardin import arrosoir

FH = 900 if NOM == 'vue' else 860              # hauteur de l'image (largeur : 412)
X0, X1, Y0, Y1 = 36, 376, 176, 812            # le bac
RANG, COLS, PAS_Y, BAS_Y = 7, 4, 90, 782      # 7 rangs de 4, le premier en bas ; le dernier n'a que 2 trous, au milieu
TROUS = [(X0 + (X1 - X0) * ((k % COLS) + .5 + (1 if k >= 24 else 0)) / COLS, BAS_Y - PAS_Y * (k // COLS)) for k in range(26)]

ouvre(dict(foret=0, mer=1, montagne=2, nuages=3, etiquette=0, vue=0)[NOM])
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
BACS = [(X0, X1, Y0, Y1)]
hors = lambda x, y, m=0: all(x < a - m or x > b + m or y < c - m or y > d + m for a, b, c, d in BACS)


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


def bac(cadre, cadre2, terre=('#6f4529', '#a8764a'), boite=(X0, X1, Y0, Y1), trous=TROUS, pas=PAS_Y, e=1.):
    """Bac de terre : `boite` en pixels, `pas` entre deux rangs, `e` = échelle des buttes et du cadre."""
    x0, x1, y0, y1 = boite; a, c = w(x0, y0), w(x1, y1); Q, G = grille(x0, x1, y0 - 4, y1 + 4, 3 if e > .8 else 2)
    sil = .10 + .035 * e * np.cos((Q[:, 1] - trous[0][1]) / pas * 2 * math.pi) + .02 * e * nz(Q, .05 / e, 5, 3)
    nappe(Q, G, sil, lin(terre[0])[None] * (1 + .45 / e * (sil - .10)[:, None] * 9 * e + .16 * nz(Q, .08 / e, 6, 3)[:, None]), M.GR, 'terre')
    b = B(); [b.ball(w(x, y + 2, .12), (.36 * e, .30 * e, .09 * e), terre[1], 4, bump=.10, seed=k) for k, (x, y) in enumerate(trous)]; put(b.mesh('buttes', M.GR))
    b = B(); m = np.random.default_rng(3)
    [b.ball(w(m.uniform(x0 + 6, x1 - 6), m.uniform(y0 + 4, y1 - 4), .11), m.uniform(.025, .065) * (.5 + .5 * e), ['#6b4328', '#a06c42', '#8a5834'][k % 3], 2) for k in range(int(420 * (x1 - x0) * (y1 - y0) / 216000) + 40)]; put(b.mesh('mottes', M.GR))
    b = B(); lx, ly = c[0] - a[0], a[1] - c[1]; q = .5 + .5 * e; g = .13 * q
    for y in (a[1] + g, c[1] - g): b.box(((a[0] + c[0]) / 2, y, .12 * q), (lx + .54 * q, .22 * q, .38 * q), cadre, r=.07 * q, jit=.12)
    for x in (a[0] - g, c[0] + g): b.box((x, (a[1] + c[1]) / 2, .12 * q), (.22 * q, ly + .3 * q, .38 * q), cadre2, r=.07 * q, jit=.12)
    for x in (a[0] - g, c[0] + g):
        for y in (a[1] + g, c[1] - g): b.box((x, y, .17 * q), (.34 * q, .34 * q, .56 * q), cadre, r=.09 * q); b.ball((x, y, .47 * q), .12 * q, cadre2, 4)
    put(b.mesh('cadre', M.MAT))


P, F = grille(-40, W + 40, -20, FH + 60)
fl = lambda *cs: [flower(c, petals=5 + k % 2).mesh('f', M.MAT) for k, c in enumerate(cs)]
if NOM == 'vue':
    # Un seul paysage : le chemin monte de la forêt (en bas) aux nuages et longe chaque jardin.
    L, HB = 244, 84
    COIN = [(24, 730), (144, 547), (24, 364), (144, 181)]                 # forêt, mer, montagne, nuages (voir view.ts)
    BACS = [(x, x + L, y, y + HB) for x, y in COIN]
    trous = lambda x, y: [(x + L * ((k % 9) + .5 + (.5 if k >= 18 else 0)) / 9, y + HB - 14 - 25 * (k // 9)) for k in range(26)]
    K = np.array([(206, 960), (214, 900), (262, 856), (328, 806), (340, 735), (290, 690), (190, 664), (100, 636), (72, 580), (92, 522), (180, 492), (290, 462), (340, 410), (330, 345), (260, 312), (160, 296), (88, 262), (76, 214)], float)
    Q_ = np.r_[[2 * K[0] - K[1]], K, [2 * K[-1] - K[-2]]]; o = []
    for i in range(1, len(Q_) - 2):
        t = np.linspace(0, 1, 40, endpoint=False)[:, None]; a, b_, c, d = Q_[i - 1:i + 3]
        o.append(.5 * (2 * b_ + (c - a) * t + (2 * a - 5 * b_ + 4 * c - d) * t ** 2 + (3 * b_ - a - 3 * c + d) * t ** 3))
    M.S = np.concatenate(o)
    X, Yv = P[:, 0], P[:, 1] + 11 * nz(P, .013, 4, 3) + 7 * np.sin(P[:, 0] / 47)
    fo, sa, ne = (smooth(a - 12, a + 12, Yv)[:, None] for a in (668, 486, 300))
    vert = rampe(np.clip((P[:, 1] - 650) / 250, 0, 1), [(0, '#9fd960'), (1, '#86c94c')]) * (1 + .13 * nz(P, .012, 8, 3))[:, None]
    sable = lin('#f8e2ae')[None] * (1 + .07 * nz(P, .05, 5, 3))[:, None]; neige = lin('#d3dfee')[None] * (1 + .07 * nz(P, .03, 8, 3))[:, None]
    ciel_ = rampe(np.clip(P[:, 1] / 300, 0, 1), [(0, '#7f8fe8'), (.4, '#a9b2f4'), (.8, '#e6bfe6'), (1, '#f7c9d9')])
    # la mer : une anse à droite, au-dessus du bac
    dm = np.hypot((X - 420) / 150, (P[:, 1] - 520) / 46) - 1 + .10 * nz(P, .03, 7, 2); me = 1 - smooth(-.06, .02, dm); ec = np.exp(-((dm + .05) / .05) ** 2)[:, None]
    eau = rampe(np.clip(-dm, 0, 1), [(0, '#8fe0e8'), (.4, '#4cc3e6'), (1, '#36aee0')]); sable = (sable * (1 - me[:, None]) + eau * me[:, None]) * (1 - ec) + ec * lin('#ffffff')
    sol = lambda: (((ciel_ * (1 - ne) + neige * ne) * (1 - sa) + sable * sa) * (1 - fo) + vert * fo)
    nappe(P, F, .02 * nz(P, .02, 3), sol(), M.GR, 'sol')
    surbac = lambda P: np.array([not hors(x, y, 8) for x, y in P])
    herbe(5200, 672, FH + 30, lambda P: ~surbac(P) & (P[:, 1] > 684), lambda P: np.tile(lin('#8ccb50'), (len(P), 1)), lambda P: np.zeros(len(P)))
    ruban(lambda P: .02 * nz(np.atleast_2d(P), .02, 3), M.PA, '#f7e6bd', '#cfa564', garde=lambda P: P[:, 1] < 2000, larg=14, ep=.06)
    bordures([rock(k, False, t).mesh('p', M.MAT) for k, t in ((21, '#cfc6b4'), (22, '#bdb6a8'), (23, '#e6ddc6'))], lambda P: .02 * nz(np.atleast_2d(P), .02, 3), lambda P: P[:, 1] > 300, dens=.35)
    for (x, y), c1, c2 in zip(COIN, ('#c58a50', '#f3f6fa', '#b5523f', '#ff9ec2'), ('#b97b45', '#4aa6de', '#8f4030', '#ffd36a')): bac(c1, c2, boite=(x, x + L, y, y + HB), trous=trous(x, y), pas=25, e=.42)
    pris.extend([(x, y, 15) for x, y in M.S[::12]])
    # forêt
    for k, s, x, y, e in (('oak', 1, 26, 700, 1.0), ('pink', 5, 74, 694, .92), ('lime', 8, 396, 716, 1.05), ('pink', 6, 402, 812, 1.0), ('oak', 1, 392, 890, 1.0), ('lime', 8, 8, 898, .95)): met(tree(k, s).mesh('a', M.LEAF), x, y, e, x, place=24)
    met(fox(), 124, 716, 1.05, .15, flip=True, place=22); met(rabbit(), 176, 718, 1.0, -.2, place=18); met(hedgehog(), 330, 872, 1.15, -.3, place=24)
    # mer
    met(OM.palm(1), 22, 560, 1.0, .3, place=20); met(OM.boat(), 352, 516, .78, .1, place=44); met(crab(), 222, 533, 1.05, .1, place=26); met(OM.sandcastle(), 374, 664, .85, 0, place=24); met(OM.starfish(), 270, 529, .9, .3, place=12)
    seme([OM.shell().mesh('s', M.MAT), OM.starfish('#ff9fb4').mesh('s', M.MAT)], 12, 8, .6, .85, lambda x, y: 510 < y < 655 and x < 250)
    # montagne
    met(OT.plankhouse(snow=True), 116, 345, .80, 0, place=42); met(snowman(), 194, 350, .85, -.2, place=22); met(marmot(), 384, 446, 1.0, .1, place=20)
    for k, x, y, e in ((5, 20, 350, .9), (6, 50, 334, .75), (5, 392, 360, 1.0), (6, 372, 334, .8), (6, 396, 408, .8), (5, 14, 494, .72), (6, 296, 372, .8)): met(pine(k, True).mesh('p', M.LEAF), x, y, e, x, place=16)
    seme([rock(k, False, '#c9d3e2').mesh('r', M.MAT) for k in (1, 2)], 6, 30, .12, .2, lambda x, y: 318 < y < 478)
    # nuages
    N = [OC.cloud(k, 9, '#ffffff', '#d5dcf2').mesh('n', M.GR) for k in range(5)]
    for x in np.arange(134, 412, 36): put(N[r.integers(5)], w(x, 289 + r.normal() * 2, -.30), .62 + .12 * r.random()); put(N[r.integers(5)], w(x + 10, 178 + r.normal() * 3, -.25), .66 + .15 * r.random())
    for x, y, e in ((124, 226, .5), (404, 222, .62), (24, 286, .7), (12, 250, .6), (22, 208, .7), (56, 186, .8), (100, 180, .72), (128, 186, .6), (40, 160, .5), (76, 212, .85), (98, 216, .6), (54, 220, .65), (150, 112, .5), (300, 96, .55)): put(N[r.integers(5)], w(x, y, -.2), e)

    def ciel(f, x, y, s, tilt=0, incl=1.):
        for k, q in enumerate(f if isinstance(f, tuple) else (f,)): face(q.mesh('o', M.MAT if k == 0 else M.GLOW), x, y, s, tilt, 0, 0, False, incl)
    ciel(OC.moon(), 226, 96, .6, .15); ciel(OC.balloon(passager=OC.rabbit), 366, 128, .62, .05, .55); [ciel(OC.star(), x, y, .2, a) for x, y, a in ((112, 66, .3), (176, 60, .8), (292, 58, .1), (320, 140, .5), (90, 120, .9), (180, 148, .2), (396, 60, .4), (262, 146, .7))]
    met(unicorn(), 226, 174, 1.0, -.1, .3)
elif NOM == 'foret':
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
