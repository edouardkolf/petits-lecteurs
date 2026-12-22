import * as T from 'three'; import { plateau, lettre } from './moteur.js'; import POLICE from '../lettres.json'; import fond from '../foret.webp'; import devant from '../foret-devant.webp';
const c = document.createElement('canvas'); document.body.append(c); c.style.cssText = 'width:100vw;height:100vh'; const P = plateau(c, { fond, devant }); P.taille(innerWidth, innerHeight, 1);
['M', 'A', 'B', 'É', 'CH', 'OU', 'S', 'R', 'G', 'K', 'W', 'Q', 'N', 'star', 'E', 'J', 'X', 'I'].forEach((t, i) => { const L = lettre(t, POLICE); L.g.position.set(((i % 6) - 2.5) * 1.9, 3.6 - Math.floor(i / 6) * 1.75, 0); L.g.rotation.y = 0.25; P.S.add(L.g); });
P.C.position.set(0, 2.9, 13); P.C.lookAt(0, 2.6, 0); P.pret.then(() => { P.rendu(); document.title = 'pret'; });
