// Mer · dauphin. La lettre coule doucement ; il tourne autour en laissant un ruban de bulles, passe dessous et la fait tourner sur son nez.
import { fete } from '../fete.js'; import { u, ressort, cle, lerp, bulles, chemin } from '../moteur.js';
const TC = 2.85;
export const scene = (c, x, a) => fete(c, x, a, { monde: 'mer', iris: 'bleu', poussiere: '#f3dfae', capture: TC, histoire(X) {
  const { A, S } = X; const { os } = A; const b1 = bulles(S, 70, { r: 0.075 }); const b2 = bulles(S, 60, { r: 0.10 }); const Z = 0.45;
  const nage = chemin([[0.35, 3.6, 2.6, -2.4], [0.75, 1.5, 2.2, -2.0], [1.10, -1.1, 1.5, -1.1], [1.45, -1.05, 0.45, 0.6], [1.80, 0.35, 0.25, 1.1], [2.10, 1.05, 1.0, 0.7], [2.35, 0.55, 0.25, 0.5], [2.60, 0, -0.02, Z], [TC, 0, 0.10, Z], [3.3, 0, 0.30, Z], [3.7, 0, 0.24, Z]]);
  const traj = (t) => { const p = nage(t); const f = u(t, 3.3, 3.8); return [p[0] + f * Math.sin((t - 3.3) * 1.9) * 0.10, p[1] + f * Math.sin((t - 3.3) * 2.6) * 0.09, p[2]]; };
  return (t) => {
    const d = X.danse(t, TC + 0.4); const [x, y, z] = traj(t); const q = traj(t + 0.03); const p = traj(t - 0.03); const vx = q[0] - p[0]; const vy = q[1] - p[1]; const cap = 1 - u(t, 2.25, 2.6); const ang = Math.atan2(-vx, Math.max(vy, -0.6 * Math.abs(vx)) + 0.001);
    const bat = Math.sin(t * lerp(5.5, 15, cap)); A.place(x, y, z, { e: ressort(t, TC, 2.4, 5) * -0.16 + 0.05 * cap, k: 0.94, rz: ang * cap * 0.92 - d.r * 0.8, ry: cap * -0.55 * Math.sign(vx || 1) + d.tour, rx: bat * 0.07 * cap });
    os.q1.rotation.x = bat * (0.18 + 0.30 * cap); os.q2.rotation.x = Math.sin(t * lerp(5.5, 15, cap) - 1.0) * (0.28 + 0.40 * cap); os.tete.rotation.set(cle(t, [[2.4, 0], [2.6, -0.22], [TC, -0.10], [3.3, -0.04]]), 0, d.v(0.5) * 0.06);
    for (const [s, n] of [[-1, 'G'], [1, 'D']]) os[`na${n}`].rotation.set(0, s * 0.5 * cap, s * (cap * -0.45 + (1 - cap) * (0.35 + 0.35 * Math.sin(t * 6 + (s > 0 ? 0 : 0.8)))));
    // la lettre descend en feuille morte, puis est cueillie
    if (t < TC) { const f = u(t, 0, 1.0); const yy = cle(t, [[0, 6.2], [0.9, 3.35, (v, m, n) => 1 - (1 - (v - m) / (n - m)) ** 2], [2.5, 2.25], [TC, 2.02]]); const tire = u(t, 1.2, 1.6) * (1 - u(t, 1.9, 2.5)); X.lettre(Math.sin(t * 2.4) * 0.26 * (1 - u(t, 2.2, TC)), yy, lerp(0, Z, u(t, 1.8, 2.6)), { rz: Math.sin(t * 2.4 + 0.8) * 0.18 * (1 - u(t, 2.2, TC)), ry: tire * Math.sin((t - 1.2) * 5) * 0.55 * f }); } else { const h = A.point('tete', [0, A.haut - (X.Le.l > 0.9 ? 0.15 : 0.04), 0.08]); const tour = u(t, TC, TC + 1.15); X.lettre(h.x, h.y, h.z, { ry: tour * 6.283 * 2, rz: -d.r * 1.3 + ressort(t, TC, 2, 4) * 0.10, e: ressort(t, TC, 3, 6) * -0.14 }); }
    X.regard(t, { ry: cle(t, [[2.4, 0], [2.6, 0.17], [2.9, 0.17], [3.1, 0]]), clin: [2.3], pup: 0.62, joie: t < TC + 1.0 ? 0 : undefined }); A.g.visible = t > 0.3; X.ombre(x, y + 0.5, z, 1.3, 0.9, 0.6);
    b1.pose(t, [0.4, 2.7], (s) => { const r = traj(s); return [r[0], r[1] + 0.5, r[2] - 0.1]; }, 0.16); b2.pose(t, [TC, TC + 1.1], (s) => [Math.sin(s * 20) * 0.7, 1.0 + Math.sin(s * 13) * 0.6, Z], 0.45);
    X.poufs.forEach((k) => k.pose(t, 99, [0, 0])); X.fin(t, [0, 2.6, Z]); X.camera(t, { chocs: [], z: [[0, 11.2], [1.4, 10.8], [2.85, 10.4], [3.8, 10.0]], y: [[0, 2.7], [1.6, 2.3], [3.8, 2.4]], vise: [[0, 2.5], [1.4, 2.0], [3.8, 1.95]] });
  };
} });
