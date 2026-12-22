// @ts-nocheck — portage fidèle des maquettes JS validées (art en chaînes SVG) ; l'API publique est typée dans scenes/index.ts.
// Outils communs des scènes de fête (2e tour) : minutage, objet universel (lettre(s) ou étoile),
// décors des quatre mondes. Portage fidèle des maquettes validées (mêmes tracés, mêmes keyframes).
const T = 4; // durée de la ligne de temps des keyframes (s) ; l'animation s'arrête à SETTLE, sur la pose finale.
const W = 412;
const H = 915;
const SETTLE = 3.0; // instant de la pose finale : l'animation joue une seule fois jusque-là puis y reste

const EASE = {
  io: 'ease-in-out',
  i: 'cubic-bezier(.5,0,.9,.6)',
  o: 'cubic-bezier(.2,.7,.4,1)',
  l: 'linear',
  back: 'cubic-bezier(.3,1.7,.5,1)',
  soft: 'cubic-bezier(.35,0,.25,1)',
  step: 'steps(1,end)',
};

const r2 = (n) => Math.round(n * 100) / 100;

// Une coordonnée peut dépendre de la taille réelle de l'objet : [b, k] = b + k·hw (x) ou b + k·hh (y).
// hw = demi-largeur de l'objet affiché, hh = sa hauteur ; posées en variables CSS (--hw, --hh) par la page.
const isPair = (v) => Array.isArray(v);
const pair = (v) => (isPair(v) ? v : [v, 0]);
const lin = (a, b, u) => {
  const A = pair(a);
  const B = pair(b);
  return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u];
};
const cssLen = (v, varName) => {
  const [b, k] = pair(v);
  if (!k) return `${r2(b)}px`;
  return `calc(${r2(b)}px + var(${varName}) * ${r2(k)}px)`;
};
// valeurs typiques (objet « M ») pour orienter les trajectoires
const HW0 = 68;
const HH0 = 110;
const num = (v, ref) => pair(v)[0] + pair(v)[1] * ref;

/**
 * Keyframes CSS à partir d'instants en secondes.
 * frames : [t, {x,y,r,s,sx,sy,k,o}, ease?] — les valeurs absentes reprennent la précédente.
 * ease s'applique au segment qui part de cet instant.
 */
function anim(cls, frames, { origin = '0 0' } = {}) {
  const hasO = frames.some((f) => f[1].o !== undefined);
  const hasT = frames.some((f) => Object.keys(f[1]).some((k) => k !== 'o'));
  let st = { x: 0, y: 0, r: 0, sx: 1, sy: 1, k: 0, o: 1 };
  const list = [...frames].sort((a, b) => a[0] - b[0]);
  if (list[0][0] > 0) list.unshift([0, {}, list[0][2]]);
  if (list[list.length - 1][0] < T) list.push([T, {}]);
  const out = [];
  for (const [t, p, e] of list) {
    st = { ...st, ...p };
    if (p.s !== undefined) {
      st.sx = p.s;
      st.sy = p.s;
    }
    const parts = [];
    if (hasT)
      parts.push(
        `transform:translate(${cssLen(st.x, '--hw')},${cssLen(st.y, '--hh')}) rotate(${r2(st.r)}deg)${st.k ? ` skewY(${r2(st.k)}deg)` : ''} scale(${r2(st.sx)},${r2(st.sy)})`,
      );
    if (hasO) parts.push(`opacity:${r2(st.o)}`);
    parts.push(`animation-timing-function:${EASE[e || 'io'] || e}`);
    out.push(`${r2((t / T) * 100)}%{${parts.join(';')}}`);
  }
  return `.${cls}{animation:${cls} ${T}s ${SETTLE / T} forwards;transform-origin:${origin};transform-box:view-box}\n@keyframes ${cls}{${out.join('')}}\n`;
}

/** Bond en parabole (h au-dessus de la droite), échantillonné ; rot : orientation selon la tangente. */
function arc(t0, t1, p0, p1, h, { n = 10, rot = false, rotK = 1, rotOff = 0, extra = {}, hang = 0, ease = 'l' } = {}) {
  const fr = [];
  for (let i = 1; i <= n; i += 1) {
    const tau = i / n;
    const u = tau + (hang / (2 * Math.PI)) * Math.sin(2 * Math.PI * tau);
    const t = t0 + (t1 - t0) * tau;
    const x = lin(p0[0], p1[0], u);
    const yl = lin(p0[1], p1[1], u);
    const y = [yl[0] - 4 * h * u * (1 - u), yl[1]];
    const p = { x: x[1] ? x : x[0], y: y[1] ? y : y[0], ...extra };
    if (rot) {
      const dx = num(p1[0], HW0) - num(p0[0], HW0);
      const dy = num(p1[1], HH0) - num(p0[1], HH0) - 4 * h * (1 - 2 * u);
      p.r = ((Math.atan2(dy, dx) * 180) / Math.PI) * rotK + rotOff;
    }
    fr.push([t, p, ease]);
  }
  return fr;
}

/** Repère de départ d'un arc (même orientation que son premier échantillon). */
function arcStart(t0, p0, p1, h, { rot = false, rotK = 1, rotOff = 0, ease = 'l', extra = {} } = {}) {
  const p = { x: p0[0], y: p0[1], ...extra };
  if (rot) {
    const dx = num(p1[0], HW0) - num(p0[0], HW0);
    p.r = ((Math.atan2(num(p1[1], HH0) - num(p0[1], HH0) - 4 * h, dx) * 180) / Math.PI) * rotK + rotOff;
  }
  return [t0, p, ease];
}

/** Petit saut sur place / squash-stretch d'atterrissage, prêts à l'emploi. */
const land = (t, a = 0.13) => [
  [t - 0.04, { sx: 0.96, sy: 1.05 }, 'o'],
  [t + 0.03, { sx: 1 + a, sy: 1 - a }, 'o'],
  [t + 0.13, { sx: 0.97, sy: 1.03 }, 'io'],
  [t + 0.24, { sx: 1, sy: 1 }],
];

import { objSlot } from './object';

// ---------- Étincelle douce ----------
const SPARK = 'M 0 -9 Q 1 -1 9 0 Q 1 1 0 9 Q -1 1 -9 0 Q -1 -1 0 -9 Z';
function sparkle(cls, x, y, s = 1, fill = '#fff6c2') {
  return `<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}"><path d="${SPARK}" fill="${fill}"/></g></g>`;
}
/** Étincelle qui naît, tourne un peu et s'éteint entre t0 et t1. */
function sparkleAnim(cls, t0, t1) {
  const m = (t0 + t1) / 2;
  return anim(cls, [
    [0, { s: 0, r: 0 }],
    [t0, { s: 0, r: -20 }, 'o'],
    [m, { s: 1, r: 0 }, 'io'],
    [t1, { s: 0, r: 25 }],
  ]);
}

/** Petit nuage de poussière (trois boules) qui gonfle et s'efface ; posé en (x,y). */
function puff(cls, x, y, s = 1, fill = '#fbf1d3') {
  return [[-1, 0], [1, 1], [0, 2]]
    .map(
      ([d, i]) =>
        `<g transform="translate(${x + d * 34 * s} ${y - (i === 2 ? 4 : 8) * s}) scale(${s})"><g class="${cls}${i}"><circle r="12" fill="${fill}"/><circle cx="9" cy="4" r="8" fill="${fill}"/><circle cx="-9" cy="4" r="7" fill="${fill}"/></g></g>`,
    )
    .join('');
}
function puffAnim(cls, t0, dur = 0.5) {
  return [[-1, 0], [1, 1], [0, 2]]
    .map(([d, i]) =>
      anim(`${cls}${i}`, [
        [0, { s: 0.2, o: 0 }],
        [t0, { s: 0.2, o: 0, x: 0, y: 0 }, 'o'],
        [t0 + 0.05, { s: 0.6, o: 0.95 }, 'o'],
        [t0 + dur, { s: 1.3, o: 0, x: d * 22, y: -12 }],
      ]),
    )
    .join('');
}

/** Yeux qui se ferment en arcs heureux à t (classe -eyes / -happy). */
const happyCss = (p, t) =>
  anim(`${p}-eyes`, [[0, { o: 1 }], [t, { o: 1 }, 'step'], [t + 0.02, { o: 0 }]]) +
  anim(`${p}-happy`, [[0, { o: 0 }], [t, { o: 0 }, 'step'], [t + 0.02, { o: 1 }]]);

/** Clignement (échelle verticale) autour de (ox, oy). */
const blinkCss = (cls, t, origin) =>
  anim(cls, [[0, { sy: 1 }], [t, { sy: 1 }], [t + 0.05, { sy: 0.1 }], [t + 0.1, { sy: 1 }]], { origin });

// ---------- Écureuil (repère : entre les pieds, ~115 de haut avant mise à l'échelle) ----------
const SQ = {
  fur: '#e27d3a',
  furDark: '#c9652b',
  furLight: '#f39d5b',
  cream: '#fde7c9',
  ink: '#3d2c1e',
  nose: '#5d3a1a',
  ear: '#f7ad8e',
};

/** Queue en panache : deux arcs de Bézier (de la croupe vers le haut, puis la pointe recourbée vers l'extérieur, loin de la
 *  tête), largeur qui enfle au milieu, touffes sur le bord extérieur. Repère : la base de la queue. */
const SQ_TAIL = (() => {
  const segs = [
    [[0, 0], [30, 2], [42, -38], [30, -70]],
    [[30, -70], [22, -92], [34, -108], [48, -100]],
  ];
  const at = (seg, t) => {
    const u = 1 - t;
    return [0, 1].map((k) => u * u * u * seg[0][k] + 3 * u * u * t * seg[1][k] + 3 * u * t * t * seg[2][k] + t * t * t * seg[3][k]);
  };
  const pts = [];
  const n = 30;
  segs.forEach((seg, j) => {
    for (let i = j ? 1 : 0; i <= n; i += 1) pts.push(at(seg, i / n));
  });
  const N = pts.length - 1;
  const out = [];
  const inn = [];
  const mid = [];
  pts.forEach((p, i) => {
    const q = pts[Math.min(N, i + 1)];
    const r = pts[Math.max(0, i - 1)];
    const l = Math.hypot(q[0] - r[0], q[1] - r[1]);
    const nx = -(q[1] - r[1]) / l; // normale côté extérieur (dos de la queue)
    const ny = (q[0] - r[0]) / l;
    const u = i / N;
    const w = 8 + 14 * Math.sin(Math.PI * Math.min(1, u * 1.2)) + (u > 0.8 ? 5 * (u - 0.8) / 0.2 : 0);
    const tuft = i > 5 && i < N - 3 ? 5.5 * Math.abs(Math.sin((Math.PI * i) / 6)) : 0;
    out.push([p[0] + nx * (w + tuft), p[1] + ny * (w + tuft)]);
    inn.push([p[0] - nx * w * 0.9, p[1] - ny * w * 0.9]);
    mid.push([p[0] - nx * w * 0.2, p[1] - ny * w * 0.2]);
  });
  const P = (a) => a.map(([x, y]) => `${r2(x)} ${r2(y)}`);
  // contour lissé : courbes quadratiques passant par les milieux
  const smooth = (a) => {
    let d = `M ${r2(a[0][0])} ${r2(a[0][1])}`;
    for (let i = 1; i < a.length - 1; i += 1) d += ` Q ${r2(a[i][0])} ${r2(a[i][1])} ${r2((a[i][0] + a[i + 1][0]) / 2)} ${r2((a[i][1] + a[i + 1][1]) / 2)}`;
    return `${d} L ${r2(a[a.length - 1][0])} ${r2(a[a.length - 1][1])}`;
  };
  const tip = pts[N];
  const body = `${smooth(out)} Q ${r2(tip[0] + 10)} ${r2(tip[1] + 6)} ${r2(inn[N][0])} ${r2(inn[N][1])} ${smooth(inn.slice().reverse()).replace(/^M/, 'L')} Z`;
  const stripe = smooth(mid.slice(3, N - 4));
  return { body, stripe, P };
})();

function squirrelArm(p, side) {
  return `<g transform="translate(${side === 'L' ? -15 : 15} -50)"><g class="${p}-arm${side}">
      <path d="M 0 0 L 0 39" stroke="${SQ.furDark}" stroke-width="11.5" stroke-linecap="round"/>
      <circle cx="0" cy="40" r="6.4" fill="${SQ.furDark}"/>
    </g></g>`;
}

/** Écureuil de face. parts : 'back' (queue, pieds, corps), 'head', 'arms', ou tout. */
function squirrel(p, { parts = 'all' } = {}) {
  const back = `<g transform="translate(13 -20)"><g class="${p}-tail">
      <path d="${SQ_TAIL.body}" fill="${SQ.fur}" stroke="${SQ.fur}" stroke-width="2" stroke-linejoin="round"/>
      <path d="${SQ_TAIL.stripe}" stroke="${SQ.furLight}" stroke-width="7" stroke-linecap="round" fill="none" opacity=".85"/>
    </g></g>
    <ellipse cx="-11" cy="-3.5" rx="10.5" ry="5.5" fill="${SQ.furDark}"/>
    <ellipse cx="11" cy="-3.5" rx="10.5" ry="5.5" fill="${SQ.furDark}"/>
    <ellipse cx="0" cy="-31" rx="23" ry="27" fill="${SQ.fur}"/>
    <ellipse cx="0" cy="-27" rx="14" ry="18" fill="${SQ.cream}"/>`;
  const head = `<g class="${p}-head">
      <path d="M -24 -86 Q -27 -108 -18 -116 Q -10 -106 -6 -96 Z" fill="${SQ.fur}"/>
      <path d="M 24 -86 Q 27 -108 18 -116 Q 10 -106 6 -96 Z" fill="${SQ.fur}"/>
      <path d="M -20 -92 Q -22 -105 -17.5 -109 Q -13 -102 -11 -96 Z" fill="${SQ.ear}"/>
      <path d="M 20 -92 Q 22 -105 17.5 -109 Q 13 -102 11 -96 Z" fill="${SQ.ear}"/>
      <path d="M -21 -111 Q -24 -122 -18 -128 Q -18 -121 -13 -113 Q -16 -110 -21 -111 Z M 21 -111 Q 24 -122 18 -128 Q 18 -121 13 -113 Q 16 -110 21 -111 Z" fill="${SQ.furDark}"/>
      <circle cx="0" cy="-77" r="25" fill="${SQ.fur}"/>
      <ellipse cx="0" cy="-66" rx="15" ry="11" fill="${SQ.cream}"/>
      <circle cx="-17" cy="-68" r="4.6" fill="#ff8f7a" opacity=".5"/>
      <circle cx="17" cy="-68" r="4.6" fill="#ff8f7a" opacity=".5"/>
      <g class="${p}-eyes">
        <circle cx="-9" cy="-79" r="4.9" fill="${SQ.ink}"/><circle cx="9" cy="-79" r="4.9" fill="${SQ.ink}"/>
        <circle cx="-7.4" cy="-80.8" r="1.8" fill="#fff"/><circle cx="10.6" cy="-80.8" r="1.8" fill="#fff"/>
      </g>
      <g class="${p}-happy" opacity="0">
        <path d="M -13 -78 Q -9 -84 -5 -78 M 5 -78 Q 9 -84 13 -78" stroke="${SQ.ink}" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      </g>
      <ellipse cx="0" cy="-71" rx="3.8" ry="2.7" fill="${SQ.nose}"/>
      <path d="M -5 -65.5 Q -2.5 -62.5 0 -65.5 Q 2.5 -62.5 5 -65.5" stroke="${SQ.nose}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    </g>`;
  const arms = `${squirrelArm(p, 'L')}${squirrelArm(p, 'R')}`;
  if (parts === 'back') return back;
  if (parts === 'head') return head;
  if (parts === 'arms') return arms;
  return `${back}${arms}${head}`;
}

/** Décor rendu en 3D (educative-app, art/carte/fetes.py), posé tel quel : `data-vif` dit à art/fetes de ne pas le gonfler. */
const decor = (nom) => `<image data-vif="" href="{decor-${nom}}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`;

/** Élément rendu en 3D (fetes.py --devant), centré en (x, y), de largeur w ; hauteur selon SPRITES. */
const SPRITES = { houppier: 0.8, buisson: 0.8, nuage: 0.5 };
const sprite = (nom, x, y, w) => `<image data-vif="" href="{decor-${nom}}" x="${r2(x - w / 2)}" y="${r2(y - (w * SPRITES[nom]) / 2)}" width="${r2(w)}" height="${r2(w * SPRITES[nom])}"/>`;

// ---------- Forêt ----------
function pine(x, y, s, shade = 0) {
  const c = shade ? ['#2f7d4f', '#378a57', '#43995f'] : ['#256b45', '#2f7d4f', '#3a8c5a'];
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="0" rx="16" ry="5" fill="#1c3414" opacity=".2"/>
    <rect x="-3" y="-10" width="6" height="10" rx="2" fill="#6b4422"/>
    <path d="M -18 -8 L 0 -34 L 18 -8 Z" fill="${c[0]}"/>
    <path d="M -15 -22 L 0 -46 L 15 -22 Z" fill="${c[1]}"/>
    <path d="M -11 -36 L 0 -58 L 11 -36 Z" fill="${c[2]}"/>
    <path d="M 0 -34 L 18 -8 L 0 -8 Z M 0 -46 L 15 -22 L 0 -22 Z M 0 -58 L 11 -36 L 0 -36 Z" fill="#0d3320" opacity=".14"/>
  </g>`;
}
function roundTree(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="0" rx="22" ry="6" fill="#28401a" opacity=".18"/>
    <rect x="-4" y="-22" width="8" height="22" rx="3" fill="#8b5a2b"/>
    <circle cx="-12" cy="-30" r="14" fill="#4f9d44"/><circle cx="12" cy="-30" r="14" fill="#468f3c"/>
    <circle cx="0" cy="-42" r="17" fill="#5fb14f"/><circle cx="-5" cy="-47" r="6" fill="#86cc6a"/>
  </g>`;
}
function flower(x, y, fill, s = 1.4) {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}">
    <path d="M 0 0 L 0 -10" stroke="#4f9d44" stroke-width="2" stroke-linecap="round"/>
    <circle cx="3.5" cy="-12" r="2.6"/><circle cx="1.1" cy="-8.7" r="2.6"/><circle cx="-2.8" cy="-9.9" r="2.6"/>
    <circle cx="-2.8" cy="-14.1" r="2.6"/><circle cx="1.1" cy="-15.3" r="2.6"/><circle cx="0" cy="-12" r="2" fill="#f4a300"/>
  </g>`;
}
function grass(x, y, s = 1.4, c = '#6aa84f') {
  return `<path transform="translate(${x} ${y}) scale(${s})" d="M -6 0 Q -6 -6 -9 -10 M 0 0 Q 0 -8 1 -13 M 6 0 Q 6 -6 9 -9" stroke="${c}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
}
function bush(x, y, s = 1.4) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="0" rx="18" ry="4" fill="#28401a" opacity=".16"/>
    <circle cx="-9" cy="-8" r="9" fill="#58a646"/><circle cx="9" cy="-8" r="9" fill="#4f9a3f"/>
    <circle cx="0" cy="-14" r="11" fill="#67b853"/><circle cx="4" cy="-12" r="2" fill="#e63946"/><circle cx="-6" cy="-7" r="2" fill="#e63946"/>
  </g>`;
}

/** Le grand chêne au creux (tronc centré en x = 84, pied à y = 560 + dy) ; le feuillage frémit. */
function hollowTree(dy = 0) {
  return `<g transform="translate(0 ${dy})">
    <ellipse cx="84" cy="562" rx="74" ry="13" fill="#1c3414" opacity=".22"/>
    <path d="M 26 562 Q 46 554 50 538 L 118 538 Q 122 554 142 562 Z" fill="#7a4e26"/>
    <path d="M 50 556 C 56 500 54 420 44 330 L 124 330 C 114 420 112 500 118 556 Z" fill="#8b5a2b"/>
    <path d="M 62 552 C 66 500 65 430 58 336 L 74 336 C 78 430 78 500 76 552 Z" fill="#a06a36"/>
    <path d="M 104 552 C 102 500 102 430 108 336 L 122 336 C 114 430 112 500 116 552 Z" fill="#6f4520" opacity=".55"/>
    <ellipse cx="84" cy="426" rx="30" ry="35" fill="#6b4422"/>
    <ellipse cx="84" cy="428" rx="23" ry="28" fill="#3e2410"/>
    <path d="M 64 446 Q 84 458 104 446" stroke="#a06a36" stroke-width="5" stroke-linecap="round" fill="none"/>
    <g class="tree-crown">
${sprite('houppier', 84, 262, 232)}
    </g>
  </g>`;
}

function forestBackground(dy = 30) {
  return `${decor('foret')}${hollowTree(dy)}`;
}
const treeCrownCss = (dy = 30) =>
  anim('tree-crown', [[0, { r: 0 }], [0.06, { r: -1.4 }], [0.16, { r: 1.4 }], [0.26, { r: -0.9 }], [0.36, { r: 0.4 }], [0.46, { r: 0 }]], { origin: `84px ${330 + dy}px` });

// ---------- Mer ----------
function wave(x, y, s, o = 0.75) {
  return `<path transform="translate(${x} ${y}) scale(${s})" d="M -15 0 Q -7.5 -6 0 0 Q 7.5 -6 15 0" stroke="#ffffff" stroke-opacity="${o}" stroke-width="2.8" stroke-linecap="round" fill="none"/>`;
}
function cloud(x, y, s, shade = '#c2dbf2') {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M -40 0 Q -44 -16 -28 -18 Q -24 -36 -4 -32 Q 8 -46 24 -32 Q 42 -32 40 -14 Q 52 -10 46 0 Z" fill="#ffffff"/>
    <path d="M -40 0 Q 0 6 46 0 Q 30 -4 0 -4 Q -28 -4 -40 0 Z" fill="${shade}"/>
  </g>`;
}
const SEA_TOP = 330;
function seaBackground(_opts = {}) {
  return decor('mer');
}
/** La plage du bas fait partie du décor. */
function seaBeach() {
  return '';
}

/** Gerbe d'eau : collerette d'écume, gouttes en arc, onde. */
function splash(p, x, y, s = 1) {
  const drops = [-34, -18, -4, 12, 28].map(
    (dx, i) => `<g class="${p}-d${i}"><ellipse rx="${i % 2 ? 4.5 : 6}" ry="${i % 2 ? 6 : 7.5}" fill="#ffffff"/></g>`,
  );
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <g class="${p}-ring"><ellipse rx="40" ry="9" fill="none" stroke="#ffffff" stroke-width="4" opacity=".9"/></g>
    <g class="${p}-foam"><path d="M -38 2 Q -40 -18 -26 -10 Q -26 -34 -12 -18 Q -6 -44 4 -20 Q 14 -38 18 -14 Q 32 -28 30 -8 Q 44 -14 40 2 Q 0 12 -38 2 Z" fill="#ffffff"/>
      <path d="M -24 0 Q -20 -8 -12 -4 Q -6 -14 2 -6 Q 10 -12 14 -4 Q 22 -8 26 0 Z" fill="#cfeefa"/></g>
    ${drops.join('')}
  </g>`;
}
function splashCss(p, t0) {
  let c = '';
  c += anim(`${p}-ring`, [[0, { s: 0.2, o: 0 }], [t0, { s: 0.2, o: 0 }, 'o'], [t0 + 0.05, { s: 0.4, o: 1 }, 'o'], [t0 + 0.8, { s: 1.6, o: 0 }]]);
  c += anim(`${p}-foam`, [[0, { sx: 0.2, sy: 0, o: 0 }], [t0, { sx: 0.2, sy: 0, o: 0 }, 'o'], [t0 + 0.14, { sx: 1.05, sy: 1.2, o: 1 }, 'io'], [t0 + 0.32, { sx: 1.12, sy: 0.9, o: 1 }, 'i'], [t0 + 0.6, { sx: 1.25, sy: 0.1, o: 0 }]]);
  [-34, -18, -4, 12, 28].forEach((dx, i) => {
    const h = 40 + ((i * 7) % 3) * 18;
    const end = [dx * 2.2, 2 + ((i * 5) % 3) * 8];
    c += anim(`${p}-d${i}`, [
      [0, { x: 0, y: 0, o: 0, s: 0.6 }],
      [t0, { x: dx * 0.2, y: -4, o: 0, s: 0.6 }, 'l'],
      [t0 + 0.02, { o: 1, s: 1 }, 'l'],
      ...arc(t0 + 0.02, t0 + 0.5, [dx * 0.2, -4], end, h, { n: 8 }),
      [t0 + 0.56, { o: 0, s: 0.4 }],
    ]);
  });
  return c;
}

// ---------- Montagne ----------
function rock(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="2" cy="0" rx="20" ry="5" fill="rgba(40,50,60,.2)"/>
    <path d="M -18 0 Q -20 -14 -8 -20 Q 6 -26 16 -14 Q 22 -6 18 0 Z" fill="#a3afba"/>
    <path d="M -12 -14 Q -2 -24 12 -16 Q 2 -14 -12 -14 Z" fill="#c3ccd4"/>
    <path d="M 8 -16 Q 22 -6 18 0 L 6 0 Q 12 -8 8 -16 Z" fill="#7d8a96" opacity=".6"/>
  </g>`;
}
/** Gros rocher arrondi à sommet presque plat (pour s'y poser) : sommet en (x, y), largeur w, hauteur h. */
function bigRock(x, y, w, h, { flip = false } = {}) {
  const a = w / 2;
  const f = flip ? -1 : 1;
  const R = (n) => r2(n);
  return `<g transform="translate(${x} ${y}) scale(${f} 1)">
    <ellipse cx="${R(a * 0.08)}" cy="${R(h)}" rx="${R(a * 1.12)}" ry="${R(Math.max(7, h * 0.12))}" fill="rgba(40,50,60,.2)"/>
    <path d="M ${R(-a)} ${R(h)} C ${R(-a * 1.1)} ${R(h * 0.55)} ${R(-a * 0.92)} ${R(h * 0.12)} ${R(-a * 0.62)} ${R(h * 0.02)} C ${R(-a * 0.3)} ${R(-h * 0.05)} ${R(a * 0.3)} ${R(-h * 0.05)} ${R(a * 0.62)} ${R(h * 0.02)} C ${R(a * 0.94)} ${R(h * 0.12)} ${R(a * 1.12)} ${R(h * 0.55)} ${R(a)} ${R(h)} Z" fill="#a3afba"/>
    <path d="M ${R(-a * 0.62)} ${R(h * 0.02)} C ${R(-a * 0.3)} ${R(-h * 0.05)} ${R(a * 0.3)} ${R(-h * 0.05)} ${R(a * 0.62)} ${R(h * 0.02)} C ${R(a * 0.7)} ${R(h * 0.06)} ${R(a * 0.76)} ${R(h * 0.12)} ${R(a * 0.8)} ${R(h * 0.2)} C ${R(a * 0.3)} ${R(h * 0.12)} ${R(-a * 0.3)} ${R(h * 0.12)} ${R(-a * 0.84)} ${R(h * 0.22)} C ${R(-a * 0.8)} ${R(h * 0.12)} ${R(-a * 0.72)} ${R(h * 0.06)} ${R(-a * 0.62)} ${R(h * 0.02)} Z" fill="#c6ced6"/>
    <path d="M ${R(a * 0.62)} ${R(h * 0.02)} C ${R(a * 0.94)} ${R(h * 0.12)} ${R(a * 1.12)} ${R(h * 0.55)} ${R(a)} ${R(h)} L ${R(a * 0.5)} ${R(h)} C ${R(a * 0.74)} ${R(h * 0.6)} ${R(a * 0.74)} ${R(h * 0.3)} ${R(a * 0.62)} ${R(h * 0.02)} Z" fill="#7d8a96" opacity=".5"/>
    <path d="M ${R(-a * 0.5)} ${R(h * 0.5)} Q ${R(-a * 0.3)} ${R(h * 0.42)} ${R(-a * 0.1)} ${R(h * 0.52)} M ${R(a * 0.12)} ${R(h * 0.7)} Q ${R(a * 0.26)} ${R(h * 0.64)} ${R(a * 0.36)} ${R(h * 0.74)}" stroke="#8d99a5" stroke-width="3" stroke-linecap="round" fill="none"/>
    ${grass(-a * 0.96, h + 2, 1.2, '#7fae5c')}${grass(a * 0.9, h + 2, 1.1, '#7fae5c')}
  </g>`;
}
function edelweiss(x, y, s = 1.6) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M 0 0 L 0 -6" stroke="#7d9a6a" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M 0 -8 L -6 -11 L -1.5 -9.5 L -4 -14.5 L 0 -10.5 L 4 -14.5 L 1.5 -9.5 L 6 -11 L 1.5 -7.5 L 3.5 -3 L 0 -6.5 L -3.5 -3 L -1.5 -7.5 Z" fill="#ffffff" stroke="#c9d3c4" stroke-width=".8" stroke-linejoin="round"/>
    <circle cx="0" cy="-8.6" r="1.5" fill="#e8d36a"/>
  </g>`;
}
function mpine(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="2" cy="0" rx="17" ry="5" fill="rgba(28,52,20,.2)"/>
    <rect x="-3" y="-10" width="6" height="10" rx="2" fill="#6b4422"/>
    <path d="M -18 -8 L 0 -34 L 18 -8 Z" fill="#256b45"/><path d="M -15 -22 L 0 -46 L 15 -22 Z" fill="#2f7d4f"/><path d="M -11 -36 L 0 -58 L 11 -36 Z" fill="#3a8c5a"/>
    <path d="M 0 -34 L 18 -8 L 0 -8 Z M 0 -46 L 15 -22 L 0 -22 Z M 0 -58 L 11 -36 L 0 -36 Z" fill="#0d3320" opacity=".18"/>
  </g>`;
}
/** Décor de la montagne (ciel, sommets enneigés, alpage, sapins) ; rocks: false pour retirer les petits rochers. */
function mountainBackground(_opts = {}) {
  return decor('montagne');
}

// ---------- Nuages ----------
function skyCloud(x, y, s, shade = '#c2dbf2') {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M -40 0 Q -44 -16 -28 -18 Q -24 -36 -4 -32 Q 8 -46 24 -32 Q 42 -32 40 -14 Q 52 -10 46 0 Z" fill="#ffffff"/>
    <path d="M -40 0 Q 0 7 46 0 Q 30 -5 0 -5 Q -28 -5 -40 0 Z" fill="${shade}"/>
    <path d="M -20 -26 Q -12 -32 -4 -30" stroke="#ffffff" stroke-width="3" stroke-linecap="round" fill="none"/>
  </g>`;
}
function cloudsBackground(_opts = {}) {
  return decor('nuages');
}
/** Mer de nuages pleine du bas (devant les acteurs). */
function seaOfClouds() {
  return decor('nuages-devant');
}
/** Nuage-plateforme bien dodu (dessus plat-ish en y = 0, centré en x), largeur w. */
function platformCloud(w, _opts = {}) {
  return sprite('nuage', 0, w * 0.06, w * 1.08);
}

/** Le bouton « continuer » est un vrai bouton Preact (ReadingEnd), posé sur la scène : rien à dessiner ici. */
const checkButton = () => '';
const checkButtonCss = () => '';

/** Plus de fondu de fin : la scène reste sur sa pose finale. */
const actorsCss = () => '';

export {
  sprite,  T, W, H, SETTLE, anim, arc, arcStart, land, lin, sparkle, sparkleAnim, SPARK, puff, puffAnim, happyCss, blinkCss,
  objSlot, squirrel, SQ, pine, roundTree, flower, grass, bush, hollowTree, forestBackground, treeCrownCss,
  wave, cloud, seaBackground, seaBeach, splash, splashCss, SEA_TOP, rock, bigRock, edelweiss, mpine, mountainBackground,
  skyCloud, cloudsBackground, seaOfClouds, platformCloud, checkButton, checkButtonCss, actorsCss, r2, HW0, HH0,
};
