// Montagne · aigle. La lettre tombe à toute allure ; il pique, la saisit au ras de l'herbe, reprend de la hauteur et la présente entre ses serres.
import { fete } from '../fete.js'; import { u, ressort, cle, lerp, chemin } from '../moteur.js';
const TS = 1.30; const TC = 2.75; const K = 0.80;
export const scene = (c, x, a) => fete(c, x, a, { monde: 'montagne', iris: 'or', paupiere: '#ffffff', capture: TC, histoire(X) {
  const { A, Le } = X; const { os } = A; const H = Le.h; const YF = 0.30 + H; const vol = chemin([[0.35, 3.2, 5.6, -5.0], [0.85, 1.7, 3.9, -2.4], [TS, 0, H + 0.24, 0.1], [1.52, -0.45, H + 0.06, 0.35], [1.85, -0.80, 2.7, -0.4], [2.15, -0.6, 3.4, -1.6], [2.45, 0.35, 2.7, -0.8], [TC, 0.08, YF + 0.05, 0.2], [3.2, 0, YF, 0.3]]);
  const traj = (t) => { const p = vol(t); const f = u(t, 2.9, 3.4); return [p[0] + f * Math.sin((t - 2.9) * 1.9) * 0.09, p[1] + f * Math.sin((t - 2.9) * 3.8) * 0.06, p[2]]; };
  return (t) => {
    const [x, y, z] = traj(t); const p = traj(t - 0.03); const q = traj(t + 0.03); const vx = (q[0] - p[0]) / 0.06; const vy = (q[1] - p[1]) / 0.06; const d = X.danse(t, TC + 0.4); const pique = u(t, 0.5, 0.8) * (1 - u(t, 1.12, 1.30)); const plane = 1 - u(t, 2.4, TC);
    A.place(x, y - 0.06 * K, z, { k: K, e: ressort(t, TS, 3, 7) * 0.10, ry: Math.max(-0.8, Math.min(0.8, vx * 0.14)) * plane + d.tour * 0.6, rz: Math.max(-0.5, Math.min(0.5, -vx * 0.07)) * plane - d.r * 0.4, rx: pique * 0.75 + (1 - pique) * 0.10 * plane }); A.g.visible = t > 0.33; X.elan(traj, t);
    const fr = 9.5; const ph = t * fr + Math.sin(t * 2) * 0.4; const f = Math.sin(ph); const forceA = lerp(1, 0.75, u(t, 3, 3.4)); for (const [s, n] of [[-1, 'G'], [1, 'D']]) { const b1 = lerp(0.42 + f * 0.52 * forceA, 1.05, pique); const b2 = lerp(-0.10 + Math.sin(ph - 0.9) * 0.45 * forceA, 0.55, pique); os[`al1${n}`].rotation.set(0, s * pique * 0.9, s * b1); os[`al2${n}`].rotation.set(0, s * pique * 0.5, s * b2 + s * 0.18 * u(t, TC, 3.1)); os[`se${n}`].rotation.set(cle(t, [[0.9, 0.3], [1.2, -0.7], [TS, 0]]), 0, 0); }
    os.corps.rotation.x = Math.cos(ph) * 0.04; os.tete.rotation.set(cle(t, [[0.4, 0], [1.0, 0.25], [TS, 0.35], [1.6, 0]]) - pique * 0.3 + d.v(0.5) * 0.04, 0, d.v() * 0.09); os.queue.rotation.x = f * 0.15;
    if (t < TS) { X.lettre(0, lerp(7.6, 0.16, (t / TS) ** 1.6), 0.1, { rz: lerp(-0.6, 0.02, t / TS) + Math.sin(t * 9) * 0.05, e: 0.06 }); } else { const pend = ressort(t, TS, 1.0, 1.6) * 0.30 + ressort(t, TC, 1.3, 2.2) * 0.22 + Math.sin(t * 2.2) * 0.03; const lx = x + Math.sin(pend) * H * 0.9 * 0.6; X.lettre(lx, y - H * Math.cos(pend) - 0.02, z + 0.02, { rz: pend - d.r * 0.4, e: ressort(t, TS, 3, 6) * 0.10 }); }
    X.regard(t, { ry: pique * -0.10 + cle(t, [[TS, -0.12], [1.6, 0]]) * (t > TS ? 1 : 0), clin: [1.75], ferme: pique * 0.28, pup: 0.58 }); X.ombre(x, Math.max(0, y - H), z, 1.6, 1.0, 0.8);
    X.poufs[0].pose(t, TS, [0, 0.1], 1.0); X.poufs[1].pose(t, 99, [0, 0]); X.poufs[2].pose(t, 99, [0, 0]); X.fin(t, [0, 1.9, 0.3], [1.15, 1.1], [0, 3.2, 0.3]);
    X.camera(t, { chocs: [TS], z: [[0, 11.6], [1.2, 10.4], [2.2, 11.4], [3.6, 10.6]], y: [[0, 3.1], [1.3, 2.0], [2.2, 2.9], [3.6, 2.5]], vise: [[0, 3.0], [0.9, 2.4], [1.35, 1.6], [2.1, 2.5], [3.6, 1.92]] });
  };
} });
