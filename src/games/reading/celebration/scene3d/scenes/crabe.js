// Mer · crabe. La lettre se pose sur le sable ; deux yeux sortent en périscope ; le crabe jaillit dessous, l'attrape dans ses pinces et danse de côté.
import { fete } from '../fete.js'; import { u, ressort, cle, lerp, saut, bulles, mottes } from '../moteur.js';
const TC = 2.95; const K = 0.86;
export const scene = (c, x, a) => fete(c, x, a, { monde: 'mer', iris: 'vert', poussiere: '#f3dfae', capture: TC, histoire(X) {
  const { A, S, Le } = X; const { os } = A; const b1 = bulles(S, 50, { r: 0.09 }); const m1 = mottes(S, ['#e8c886', '#f6e0ac', '#d3ab66'], 40, 0.045); const m2 = mottes(S, ['#e8c886', '#f6e0ac'], 24, 0.035); const Z = 0.35; const cote = Math.min(1.0, Le.l / 2 + 0.28);
  const traj = (t) => { if (t < 2.0) return [cote, cle(t, [[0.95, -1.75], [1.18, -0.80, undefined], [1.80, -0.80], [1.96, -1.75]]), Z + 0.35]; if (t < 2.12) return [0, -1.6, Z]; const d = t - (TC + 0.35); const f = u(t, TC + 0.35, TC + 0.7); return [f * Math.sin(d * 3.6) * 0.20, cle(t, [[2.12, -1.6], [2.30, 0.22], [2.46, 0]]) + f * Math.abs(Math.sin(d * 7.2)) * 0.05, Z]; };
  return (t) => {
    const [x, y, z] = traj(t); const d = X.danse(t, TC + 0.35); const guet = t < 2.0; const e = ressort(t, 2.44, 3, 7) * -0.2 + ressort(t, TC, 2.8, 6) * -0.24 + d.e; A.place(x, y, z, { e, k: K, rz: guet ? 0 : -d.r * 0.7, ry: guet ? -0.25 : 0 }); A.g.visible = t > 0.95;
    const vx = Math.cos((t - TC - 0.35) * 3.6) * d.f; for (const [s, n] of [[-1, 'G'], [1, 'D']]) {
      const o = guet ? -0.9 : cle(t, [[2.12, 0.3], [2.35, 0.42], [2.7, 0.22], [TC, 0.16]]); const w = d.v(s > 0 ? 0 : 1.2) * 0.06; os[`br1${n}`].rotation.set(guet ? 0.8 : 0, 0, s * (o + w)); os[`br2${n}`].rotation.set(0, 0, s * (cle(t, [[2.3, 0], [TC, 0.34]]) + w)); const clac = t > 2.3 && t < TC ? Math.max(0, Math.sin(t * 22)) * 0.4 : t >= TC ? 0.10 * Math.max(0, Math.sin(d.ph * 2)) : 0.15; os[`pc${n}`].rotation.z = s * clac;
      os[`oe${n}`].rotation.set(cle(t, [[2.4, 0], [2.55, -0.22], [TC - 0.1, -0.2], [TC + 0.05, 0]]), 0, s * -0.05 + (guet ? Math.sin((t - 1.1) * 9) * 0.10 : d.v(s) * 0.10) + ressort(t, TC, 3.2, 4) * 0.25 * s);
      for (let i = 0; i < 3; i += 1) os[`pa${i}${n}`].rotation.set(0, vx * 0.25, s * (Math.sin(t * 15 + i * 2.1 + (s > 0 ? 0 : 1.5)) * 0.20 * (0.25 + 0.75 * Math.abs(vx)) + (t > 2.12 && t < 2.45 ? -0.35 : 0))); }
    // lettre
    const pose = 1.0; if (t < 2.14) { const yy = cle(t, [[0, 6.0], [pose, 0, (v, m, n) => 1 - (1 - (v - m) / (n - m)) ** 1.8]]); const trem = u(t, 1.98, 2.12); X.lettre(Math.sin(t * 3) * 0.2 * (1 - u(t, 0.6, pose)) + Math.sin(t * 90) * 0.015 * trem, yy, 0.1, { rz: Math.sin(t * 3 + 1) * 0.16 * (1 - u(t, 0.6, pose)) + Math.sin(t * 70) * 0.03 * trem, e: ressort(t, pose, 2.4, 5) * -0.12 }); }
    else if (t < TC) { const q = (t - 2.14) / (TC - 2.14); X.lettre(0, saut(t, 2.14, TC, 0, 1.60 * K, 1.35), lerp(0.1, Z, q), { ry: q * 6.283, rz: Math.sin(q * 3.14) * 0.2 }); } else { X.lettre(x, y + (1.60 * K) * (1 + e), z, { rz: -d.r * 1.0 + ressort(t, TC, 2.4, 5) * 0.08, e: ressort(t, TC, 3, 6) * -0.12 }); }
    const sc = guet ? Math.sin((t - 1.12) * 8) * 0.17 : 0; X.regard(t, { rx: guet ? (t > 1.5 ? -0.17 : sc) : 0, ry: cle(t, [[2.4, 0], [2.5, 0.17], [2.85, 0.17], [TC, 0]]), clin: [1.45], pup: guet ? 0.55 : 0.64 }); X.ombre(x, guet ? 9 : y, z, 1.9, 1.1, t > 2.2 ? 0.9 : 0);
    m1.pose(t, 2.14, [0, Z], 1); m2.pose(t, 1.02, [cote, Z + 0.35], 0.55); b1.pose(t, [2.14, 3.6], (s) => [Math.sin(s * 23) * 0.6, 0.3, Z], 0.3); X.poufs[0].pose(t, pose, [0, 0.1], 1.0); X.poufs[1].pose(t, 2.14, [0, Z], 1.2); X.poufs[2].pose(t, 1.95, [cote, Z + 0.3], 0.5); X.fin(t, [0, 2.3, Z]);
    X.camera(t, { chocs: [pose, 2.14], x: cle(t, [[1.0, 0], [1.3, 0.2], [1.9, 0.2], [2.2, 0]]), z: [[0, 11.4], [1.0, 10.0], [1.9, 9.4], [2.4, 10.6], [3.8, 9.9]], y: [[0, 2.9], [1.5, 1.8], [2.5, 2.4], [3.8, 2.2]], vise: [[0, 2.0], [1.0, 1.3], [1.9, 1.1], [2.5, 1.8], [3.8, 1.62]] });
  };
} });
