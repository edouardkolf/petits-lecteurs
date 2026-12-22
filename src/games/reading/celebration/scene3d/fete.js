// Socle commun des fêtes : plateau, lettre, animal, effets, caméra, regard. Chaque fête n'écrit que son histoire.
import { T, plateau, lettre, confettis, bouffee, eclats, u, ressort, cle, clamp, hasard } from './moteur.js';
import { acteur } from './acteur.js';
import { MONDES } from './mondes.js';
export function fete(canvas, texte, { J, POLICE, fond, devant }, { monde, iris, paupiere, poussiere, capture, histoire }) {
  const P = plateau(canvas, { fond, devant, ...MONDES[monde] }); const { S, C } = P; const Le = lettre(texte, POLICE); S.add(Le.g); const A = J ? acteur(S, J, { iris, paupiere }) : null;
  const ec = eclats(S); const conf = confettis(S); const poufs = [bouffee(S, poussiere), bouffee(S, poussiere), bouffee(S, poussiere)]; const tl = P.tache(); const ta = P.tache();
  const X = { T, P, S, C, Le, A, ec, conf, poufs, tl, ta,
    /** pied de la lettre en (x, y, z) */
    lettre(x, y, z, { rx = 0, ry = 0, rz = 0, e = 0, k = 1, pivot = 0 } = {}) { Le.g.rotation.set(rx, ry, rz); Le.g.position.set(x, y, z); if (pivot) { const c = new T.Vector3(0, Le.h * 0.5 * k, 0); Le.g.position.add(c.clone()).sub(c.applyEuler(Le.g.rotation)); } Le.g.scale.set((1 - e * 0.5) * k, (1 + e) * k, (1 - e * 0.5) * k); const h = clamp(1 - y / 2.4); tl.position.set(x, 0.012, z); tl.scale.set((Le.l + 0.55) * (1.25 - 0.25 * h) * k, 0.95 * (1.25 - 0.25 * h), 1); tl.material.opacity = 0.85 * h; },
    ombre(x, y, z, l = 1.7, p = 1.15, o = 0.95) { const h = clamp(1 - Math.max(0, y) / 2.2); ta.position.set(x, 0.013, z); ta.scale.set(l * (1.2 - 0.2 * h), p * (1.2 - 0.2 * h), 1); ta.material.opacity = o * h; },
    /** chute depuis le ciel et rebond : [y, rz, écrasement], posée à t = 0,55 puis 0,95 */
    chute(t) { if (t < 0.55) return [6.6 * (1 - clamp(t / 0.55) ** 2), -0.35 + (0.41 * t) / 0.55, 0.10]; if (t < 0.95) { const x = (t - 0.55) / 0.4; return [4 * 0.42 * x * (1 - x), 0.06 - 0.11 * x, ressort(t, 0.55, 2.6, 6) * -0.26]; } return [0, ressort(t, 0.95, 2.2, 5) * -0.07, ressort(t, 0.95, 3, 7) * -0.12]; },
    /** regard : clignements, éclats de joie après la capture */
    regard(t, { rx = 0, ry = 0, pup = 0.62, taille = 1, clin = [], ferme = 0, joie } = {}, acteurs = [A]) { let o = clin.reduce((m, c) => Math.min(m, Math.abs(t - c) < 0.07 ? Math.abs(t - c) / 0.07 : 1), 1); const fin = capture + 1.55; const g = t > fin ? (t - fin) % 3.4 : 0; if (t > fin && Math.abs(g - 0.9) < 0.07) o = Math.abs(g - 0.9) / 0.07; const j = joie ?? ((t > capture + 0.07 && t < fin) || (t > fin && g > 1.9) ? 1 : 0); const vie = t > fin ? (hasard(Math.floor(t * 1.6)) - 0.5) * 0.10 : 0; acteurs.forEach((a) => a.regard(Math.min(o, 1 - ferme), j, rx + vie, ry, pup, taille)); },
    elan(f, t, a = A) { if (!a?.poil) return; const d = 0.02; const p = f(t - d); const q = f(t + d); a.poil.elan.value.set(clamp((-(q[0] - p[0]) / (2 * d)) * 0.08, -0.35, 0.35) + Math.sin(t * 1.7) * 0.05, clamp((-(q[1] - p[1]) / (2 * d)) * 0.07, -0.4, 0.4), Math.sin(t * 1.3 + 1) * 0.04); },
    danse: (t, t0, d = 0.35) => { const f = u(t, t0, t0 + d); const ph = (t - t0) * 2 * Math.PI * 1.15; return { f, ph, x: f * Math.sin(ph / 2) * 0.13, y: f * Math.abs(Math.sin(ph / 2)) * 0.10, r: f * Math.sin(ph / 2) * 0.10, tour: f * Math.sin(ph / 4) * 0.16, e: f * -0.05 * (Math.cos(ph) * 0.5 + 0.5), v: (d2 = 0) => f * Math.sin(ph + d2) }; },
    fin(t, [x, y, z], [rx, ry] = [1.05, 1.0], src = [0, 2.9, z]) { conf.pose(t, capture + 0.03, src); ec.pose(t, capture + 0.03, [x, y, z + 0.4], [rx, ry]); },
    camera(t, { z = [[0, 11.4], [0.9, 10.4], [1.9, 10.2], [capture, 10.4], [capture + 0.85, 9.7]], y = [[0, 2.9], [1.5, 2.1], [capture + 0.85, 2.35]], vise = [[0, 1.9], [0.9, 1.5], [1.7, 1.6], [capture + 0.85, 1.78]], x = 0, chocs = [0.55] } = {}) { const tr = chocs.reduce((s, c) => s + ressort(t, c, 7, 9) * 0.05, 0); C.position.set(Math.sin(t * 0.45) * 0.28 + x, cle(t, y) + tr, cle(t, z)); C.lookAt(x, cle(t, vise) + tr * 0.6, 0); C.fov = C.aspect < 0.52 ? 34 : 33; C.updateProjectionMatrix(); P.vent.value = t; P.temps.value = t; P.choc.value = chocs.reduce((s, c) => s + Math.max(0, ressort(t, c, 1.2, 4)), 0); } };
  const joue = histoire(X);
  return { ...P, capture, qualite: (q) => { A?.poil?.qualite(q); X.qualite?.(q); }, aller(t) { joue(t); P.rendu(); } };
}
