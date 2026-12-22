// Forêt · lapin. La lettre tombe du ciel et rebondit ; deux oreilles pointent derrière ; le lapin bondit par-dessus en salto,
// la lettre s'envole, il la rattrape sur sa tête, la cale entre ses oreilles et danse.
import { T, hasard, plateau, lettre, confettis, bouffee, eclats, brillant, u, sortie, entree, ressort, cle, lerp, clamp } from './moteur.js';
import { corps, oeil } from './corps.js';
import J from '../lapin.json'; import POLICE from '../lettres.json'; import fond from '../foret.webp'; import devant from '../foret-devant.webp';
export const DUREE = 4.4;
const PAUSE = 0.62; const temps = (t) => (t < 1.5 ? t : t < 1.5 + PAUSE ? 1.5 : t - PAUSE);
export function scene(canvas, texte = 'M') {
  const P = plateau(canvas, { fond, devant }); const { S, C } = P;
  const Le = lettre(texte, POLICE); S.add(Le.g); const B = corps(J); const { os, monde } = B; const lapin = new T.Group(); const pivot = new T.Group(); lapin.add(pivot); B.mesh.position.y = -0.85; pivot.add(B.mesh); S.add(lapin);
  const yt = monde.tete; const Y = [];
  for (const s of [-1, 1]) { const o = oeil(0.132, { cote: s, peau: '#e9c79c' }); o.g.position.set(s * 0.207 - yt[0], 1.480 - yt[1], 0.468 - yt[2]); o.g.rotation.set(-0.06, s * 0.33, 0); os.tete.add(o.g); Y.push(o); }
  const nez = new T.Mesh(new T.SphereGeometry(0.058, 24, 16), brillant('#f0788a', { roughness: 0.3 })); nez.scale.set(1.2, 0.8, 0.8); nez.position.set(0, 1.375 - yt[1], 0.600 - yt[2]); nez.castShadow = true; os.tete.add(nez);
  const dent = new T.Mesh(new T.CapsuleGeometry(0.018, 0.02, 4, 10), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 })); for (const s of [-1, 1]) { const d = dent.clone(); d.position.set(s * 0.019, 1.262 - yt[1], 0.575 - yt[2]); os.tete.add(d); }
  const t1 = P.tache(); const t2 = P.tache(); const conf = confettis(S); const b1 = bouffee(S); const b2 = bouffee(S); const b3 = bouffee(S); const ec = eclats(S);
  const ZL = 0.8; const HT = 1.80; // dessus de la tête
  // Oreilles : pendules à ressort, entraînés par le mouvement de la tête (simulés à pas fixe pour rester reproductibles).
  let sim = { t: -1 / 60, y: 0, vy: 0, a: 0, va: 0, b: 0, vb: 0, py: 0, pvy: 0 };
  const saut = (t, a, b, y0, y1, h) => { const x = clamp((t - a) / (b - a)); return lerp(y0, y1, x) + 4 * h * x * (1 - x); };
  /** Trajectoire du corps : [x, y, z, salto] */
  const corpsA = (t) => {
    if (t < 1.75) { const lever = cle(t, [[0.95, -2.4], [1.12, -1.32, sortie], [1.28, -1.32], [1.44, 0, sortie], [1.62, 0], [1.75, -0.18]]); return [0, lever, -0.75, 0]; }
    if (t < 2.45) { const x = clamp((t - 1.75) / 0.7); return [0, saut(t, 1.75, 2.45, -0.18, 0, 2.0), lerp(-0.75, ZL, x), x]; }
    const d = t - 3.35; const danse = u(t, 3.35, 3.7); const ph = d * 2 * Math.PI * 1.15; return [danse * Math.sin(ph / 2) * 0.13, danse * Math.abs(Math.sin(ph / 2)) * 0.10, ZL, 1];
  };
  /** Lettre : [x, y, z, rotX, rotY, rotZ, écrasement] */
  const lettreA = (t, tete) => {
    if (t < 0.55) return [0, lerp(6.6, 0, entree(t, 0, 0.55)), 0.1, 0, 0, lerp(-0.35, 0.06, t / 0.55), 0.10];
    if (t < 0.95) { const y = saut(t, 0.55, 0.95, 0, 0, 0.42); return [0, y, 0.1, 0, 0, lerp(0.06, -0.05, (t - 0.55) / 0.4), ressort(t, 0.55, 2.6, 6) * -0.26]; }
    if (t < 2.30) return [0, 0, lerp(0.1, -0.05, u(t, 1.6, 2.2)), 0, 0, ressort(t, 0.95, 2.2, 5) * -0.07 + ressort(t, 1.5, 3, 6) * 0.05, ressort(t, 0.95, 3, 7) * -0.12];
    if (t < 3.05) { const x = clamp((t - 2.30) / 0.75); return [0, saut(t, 2.30, 3.05, 0, HT - 0.12, 1.55), lerp(-0.05, ZL + 0.1, u(x, 0.45, 0.95)), 0, x * 6.283, Math.sin(x * 3.14) * 0.25, 0.05]; }
    return [tete[0], tete[1], tete[2], 0, 0, tete[3], ressort(t, 3.05, 3, 6) * -0.16];
  };
  const v = new T.Vector3(); const q = new T.Quaternion();
  function pose(T0) {
    // Pause de jeu : à 1,5 s il se penche sur le côté pour nous regarder, puis l'action reprend.
    const t = temps(T0); const pench = u(T0, 1.42, 1.62) * (1 - u(T0, 2.06, 2.2)); const cote = clamp(Le.l / 2 + 0.05, 0.45, 0.95);
    let [x, y, z, sa] = corpsA(t); x += pench * cote; const enAir = t > 1.75 && t < 2.45; const d = t - 3.35; const danse = u(t, 3.35, 3.7); const ph = d * 2 * Math.PI * 1.15;
    // écrasement / étirement
    let e = 0; e += cle(t, [[1.5, 0], [1.72, -0.26], [1.82, 0.20, sortie], [2.1, 0.02], [2.4, 0.12], [2.45, 0.12]]) * (t < 2.45 ? 1 : 0); e += ressort(t, 2.45, 2.6, 6.5) * -0.34; e += ressort(t, 3.05, 2.8, 6) * -0.22; e += danse * -0.05 * (Math.cos(ph) * 0.5 + 0.5);
    lapin.position.set(x, y + 0.85 * (1 + e), z); lapin.scale.set(1 / Math.sqrt(1 + e), 1 + e, 1 / Math.sqrt(1 + e)); pivot.rotation.x = enAir ? sortie(sa, 0.02, 1.0) * 0 + u(sa, 0.1, 0.92) * Math.PI * 2 : 0;
    const roule = danse * Math.sin(ph / 2) * 0.10; lapin.rotation.z = -roule - pench * 0.22; lapin.rotation.y = danse * Math.sin(ph / 4) * 0.16;
    // tête : curieuse derrière la lettre, puis lève les yeux vers elle, puis se balance
    const regard = pench * -0.18; const leve = cle(t, [[2.5, 0], [2.68, -0.42], [3.0, -0.38], [3.1, 0]]);
    os.tete.rotation.set(leve + ressort(t, 3.05, 2.8, 6) * 0.22 + (enAir ? 0.35 * Math.sin(sa * 3.14) : 0), regard, pench * -0.20 + danse * Math.sin(ph / 2 + 0.5) * 0.07); os.torse.rotation.x = enAir ? 0.55 * Math.sin(sa * Math.PI) : 0; os.torse.rotation.z = danse * Math.sin(ph / 2) * 0.05;
    // bras : tendus au saut, ouverts pour rattraper, levés en victoire
    const ouvre = cle(t, [[2.45, 0], [2.7, 0.75], [3.05, 0.8], [3.2, 1]]); 
    for (const [s, n] of [[-1, 'G'], [1, 'D']]) { const w = danse * Math.sin(ph + (s > 0 ? 0 : 1.2)) * 0.20; const tuck = enAir ? Math.sin(sa * Math.PI) : 0; const repos = -1.02 + tuck * 0.5 + 0.04 * Math.sin(t * 2.2); os['br1' + n].rotation.set(0, s * (-0.35 * (1 - ouvre) - 0.5 * tuck), s * (lerp(repos, 0.72, ouvre) + w)); os['br2' + n].rotation.set(0, s * (-0.55 * (1 - ouvre) - 0.8 * tuck), s * (0.55 * ouvre + w * 0.8 + 0.15 * (1 - ouvre)));
      os['ja' + n].rotation.x = -0.9 * tuck; os['pi' + n].rotation.x = 0.7 * tuck + danse * Math.max(0, Math.sin(ph / 2) * s) * -0.25; }
    os.queue.rotation.set(0, Math.sin(t * 22) * 0.25 * danse, 0);
    // yeux : clignements, surprise, joie
    const cl = [1.84, 2.02].reduce((m, c) => Math.min(m, Math.abs(T0 - c) < 0.07 ? Math.abs(T0 - c) / 0.07 : 1), 1); const joie = (t > 3.12 && t < 4.6) || (t > 4.6 && ((t - 4.6) % 3.4) > 1.9) ? 1 : 0; const sac = Math.floor(T0 * 1.6); const vie = t > 4.6 ? (hasard(sac) - 0.5) * 0.10 : 0; const rx = cle(T0, [[1.15, 0.0], [1.30, 0.16], [1.42, -0.16], [1.60, -0.18], [1.74, -0.18], [1.80, 0.0]]) + vie; const ry = cle(t, [[1.4, 0], [2.46, 0], [2.6, 0.17], [3.02, 0.17], [3.1, 0.02]]) + cle(T0, [[1.5, 0], [1.6, -0.06], [1.74, -0.06], [1.8, 0.02]]); const pup = 0.62 + 0.10 * u(T0, 1.74, 1.9) * (1 - u(T0, 2.3, 2.6)) + 0.08 * u(t, 3.0, 3.1);
    Y.forEach((o) => { o.pose(cl, joie, rx, ry, pup); const g = 1 + 0.10 * u(t, 1.1, 1.2) * (1 - u(t, 1.6, 1.8)); o.g.scale.setScalar(g); });
    // oreilles
    const serre = u(t, 3.08, 3.22); const evase = cle(t, [[2.5, 0], [2.75, 0.62], [3.05, 0.62], [3.2, 0]]); const large = Le.l * 0.5;
    for (const [s, n] of [[-1, 'G'], [1, 'D']]) { const k = sim.a; const lat = lerp(0, clamp((large - 0.10) * 1.15, 0.1, 1.0), serre); os['or1' + n].rotation.set(k * 0.5 - 0.26 * serre, 0, -s * (evase * 0.7 + lat * 0.62) + sim.b * 0.35); os['or2' + n].rotation.set(k * 0.6, 0, -s * (evase * 0.3 - lat * 0.25) + sim.b * 0.4); os['or3' + n].rotation.set(k * 0.7, 0, s * lat * 0.45 + sim.b * 0.5 + (n === 'D' && t < 1.5 ? 0.5 * u(t, 1.14, 1.2) * (1 - u(t, 1.34, 1.42)) : 0)); }
    const dt = 0.02; const c0 = corpsA(t - dt); const c1 = corpsA(t + dt); B.poil?.elan.value.set(clamp(-(c1[0] - c0[0]) / (2 * dt) * 0.08, -0.35, 0.35) + Math.sin(T0 * 1.7) * 0.05, clamp(-(c1[1] - c0[1]) / (2 * dt) * 0.07, -0.4, 0.4) * Math.cos(pivot.rotation.x), Math.sin(T0 * 1.3 + 1) * 0.04);
    lapin.visible = t > 0.95; lapin.updateMatrixWorld(true);
    os.tete.getWorldPosition(v); v.set(0, HT - yt[1] - 0.02, 0.10).applyMatrix4(os.tete.matrixWorld); const l = lettreA(t, [v.x, v.y - 0.02, v.z, -roule * 1.2 + os.tete.rotation.z]);
    Le.g.position.set(l[0], l[1], l[2]); Le.g.rotation.set(l[3], l[4] + 0, l[5]); Le.g.scale.set(1 - l[6] * 0.5, 1 + l[6], 1 - l[6] * 0.5);
    // ombres de contact
    const oy = clamp(1 - l[1] / 2.2); t1.position.set(l[0], 0.012, l[2]); t1.scale.set((Le.l + 0.55) * (1.25 - 0.25 * oy), 0.95 * (1.25 - 0.25 * oy), 1); t1.material.opacity = 0.9 * oy; const oz = clamp(1 - Math.max(0, y) / 2) * (t > 1.4 ? 1 : 0); t2.position.set(x, 0.013, z + 0.1); t2.scale.set(1.7, 1.15, 1); t2.material.opacity = 0.95 * oz;
    b1.pose(t, 0.55, [0, 0.1], 1.15); b2.pose(t, 2.45, [0, ZL], 1.1); b3.pose(t, 1.75, [0, -0.6], 0.8); conf.pose(t, 3.08, [0, 2.9, ZL]); ec.pose(t, 3.08, [0, 2.55, ZL + 0.4], [1.05, 1.0]);
    P.vent.value = T0; P.choc.value = Math.max(0, ressort(t, 0.55, 1.2, 4)) + Math.max(0, ressort(t, 2.45, 1.2, 4));
    // caméra : part un peu haut et loin, suit le bond, finit serrée sur la victoire
    const tr = ressort(t, 0.55, 7, 9) * 0.05 + ressort(t, 2.45, 7, 9) * 0.05; const z1 = cle(t, [[0, 11.4], [0.9, 10.4], [1.7, 9.6], [2.3, 10.6], [3.05, 10.4], [3.9, 9.7]]); const cy = cle(t, [[0, 2.9], [1.7, 1.9], [2.2, 2.6], [3.9, 2.35]]); const vy = cle(t, [[0, 1.9], [0.9, 1.45], [1.7, 1.35], [2.15, 2.15], [2.7, 1.95], [3.9, 1.78]]);
    const px = pench * 0.38; C.position.set(Math.sin(T0 * 0.45) * 0.28 + px, cy + tr, z1); C.lookAt(px, vy + tr * 0.6, 0); C.fov = C.aspect < 0.52 ? 34 : 33; C.updateProjectionMatrix();
  }
  function avance(T0) { const t = temps(T0); // simulation des oreilles jusqu'à t
    if (t < sim.t) sim = { t: -1 / 60, a: 0, va: 0, b: 0, vb: 0 };
    while (sim.t + 1 / 120 <= t) { const h = 1 / 120; sim.t += h; const f = (s) => { const [x, y] = corpsA(s); return [x, y]; }; const p0 = f(sim.t - 0.016); const p1 = f(sim.t); const p2 = f(sim.t + 0.016); const ay = clamp((p2[1] - 2 * p1[1] + p0[1]) / 0.000256, -60, 60); const vy = (p2[1] - p0[1]) / 0.032; const vx = (p2[0] - p0[0]) / 0.032; const but = clamp(-vy * 0.11, -0.75, 0.75); sim.va += ((but - sim.a) * 190 - sim.va * 13 - ay * 0.10) * h; sim.a = clamp(sim.a + sim.va * h, -1.1, 1.1); sim.vb += ((clamp(vx * 0.5, -0.5, 0.5) - sim.b) * 150 - sim.vb * 9) * h; sim.b += sim.vb * h; }
  }
  return { ...P, qualite: (q) => B.poil?.qualite(q), aller(t) { avance(t); pose(t); P.rendu(); }, DUREE };
}
