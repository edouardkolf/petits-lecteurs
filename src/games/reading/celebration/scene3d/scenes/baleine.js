// Mer · baleine. Elle arrive du fond, la lettre se pose sur son évent, elle gonfle les joues… et la soulève sur un jet de bulles.
import { fete } from '../fete.js'; import { u, ressort, cle, lerp, bulles, chemin } from '../moteur.js';
const TC = 2.85; const K = 0.84;
export const scene = (c, x, a) => fete(c, x, a, { monde: 'mer', iris: 'bleu', poussiere: '#f3dfae', capture: TC, histoire(X) {
  const { A, S } = X; const { os } = A; const jet = bulles(S, 90, { r: 0.075 }); const tr = bulles(S, 40, { r: 0.08 }); const Z = 0.30; const H = 0.50;
  const route = chemin([[0.2, -4.6, 2.6, -5.5], [0.7, -2.2, 2.2, -4.0], [1.2, 0.7, 1.3, -2.4], [1.6, 0.95, 0.5, -0.8], [2.0, 0.15, 0.20, Z], [2.25, 0, 0.18, Z], [2.6, 0, 0.10, Z], [TC, 0, 0.16, Z]]);
  const traj = (t) => { const p = route(t); const f = u(t, 2.0, 2.3); return [p[0], p[1] + f * Math.sin((t - 2) * 2.3) * 0.05, p[2]]; };
  return (t) => {
    const d = X.danse(t, TC + 0.3); const [x, y, z] = traj(t); const p = traj(t - 0.03); const q = traj(t + 0.03); const vit = 1 - u(t, 1.7, 2.1); const cap = Math.atan2(q[0] - p[0], q[2] - p[2] + 0.02); const gonfle = cle(t, [[2.38, 0], [2.74, 1], [TC, 0.1], [2.95, 0]]);
    A.place(x + d.x * 0.6, y, z, { e: ressort(t, 2.2, 2.6, 6) * -0.16 + gonfle * -0.06 + ressort(t, TC, 2.6, 5) * 0.16 + d.e, k: K * (1 + gonfle * 0.09), ry: cap * vit * 0.85 + d.tour * 0.7, rz: -0.12 * vit * Math.sin(cap) - d.r * 0.7, rx: -0.10 * gonfle });
    const bat = Math.sin(t * lerp(4.6, 9, vit)); os.q1.rotation.x = bat * 0.20; os.q2.rotation.x = Math.sin(t * lerp(4.6, 9, vit) - 0.9) * 0.40; for (const [s, n] of [[-1, 'G'], [1, 'D']]) os[`na${n}`].rotation.set(0, 0, s * (-0.35 + 0.28 * Math.sin(t * lerp(4.6, 8, vit) + (s > 0 ? 0 : 0.5)) + d.v(s) * 0.25 + gonfle * 0.4));
    const ev = A.point('corps', [0, 1.80, 0.05]); const [ex, ey, ez] = [ev.x, ev.y, ev.z]; const pose = 2.2;
    if (t < pose) { const yy = cle(t, [[0, 6.4], [0.8, 3.6, (v, m, n) => 1 - (1 - (v - m) / (n - m)) ** 2], [1.6, 2.65], [pose, 1.72]]); X.lettre(Math.sin(t * 2.4) * 0.28 * (1 - u(t, 1.6, pose)), yy, lerp(0, Z, u(t, 1.4, pose)), { rz: Math.sin(t * 2.4 + 0.8) * 0.18 * (1 - u(t, 1.6, pose)) }); }
    else { const mont = u(t, TC, TC + 0.28); const vole = H * mont * (1 + ressort(t, TC + 0.2, 1.6, 2.6) * 0.45 + Math.sin(t * 3.1) * 0.10 * u(t, TC + 0.5, TC + 1)); X.lettre(ex, ey - 0.03 + vole, ez, { rz: Math.sin(t * 2.6) * 0.09 * mont - d.r * 0.8 + ressort(t, pose, 2.4, 5) * 0.08, ry: Math.sin(t * 1.7) * 0.28 * u(t, TC + 0.4, TC + 1), e: ressort(t, pose, 3, 6) * -0.14 + ressort(t, TC, 3, 5) * 0.14 }); }
    jet.jet(t, TC - 0.02, () => [ex, ey - 0.06, ez], { h: H + 0.22, l: 0.07, ouvre: 0.42, v: 2.0 }); tr.pose(t, [0.3, 2.1], (s) => { const r = traj(s); return [r[0], r[1] + 0.8, r[2] - 0.6]; }, 0.25);
    X.regard(t, { ry: cle(t, [[1.95, 0], [2.1, 0.17], [2.4, 0.17], [2.5, 0]]) + u(t, TC, TC + 0.1) * (1 - u(t, TC + 0.4, TC + 0.6)) * 0.17, clin: [2.45], ferme: gonfle * 0.55, pup: 0.60, joie: t < TC + 0.75 ? 0 : undefined }); X.ombre(x, y + 0.1, z, 2.1, 1.5, 0.85 * u(t, 1.3, 1.9));
    X.poufs.forEach((k) => k.pose(t, 99, [0, 0])); X.fin(t, [0, 2.7, Z], [1.05, 0.9]); X.camera(t, { chocs: [], z: [[0, 11.2], [1.4, 10.8], [2.4, 9.9], [3.8, 10.2]], y: [[0, 2.7], [2.4, 2.1], [3.8, 2.4]], vise: [[0, 2.5], [1.2, 2.1], [2.4, 1.55], [3.8, 1.95]] });
  };
} });
