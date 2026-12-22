// Banc d'essai d'une scène (voir sc.sh)
import POLICE from '../lettres.json'; import fond from '../MONDE.webp'; import devant from '../MONDE-devant.webp'; import { scene } from './scenes/SCENE.js'; import J from '../BETE.json';
const c = document.createElement('canvas'); document.body.append(c); c.style.cssText = 'width:100vw;height:100vh;display:block'; const s = scene(c, 'TEXTE', { J, POLICE, fond, devant }); s.taille(innerWidth, innerHeight, devicePixelRatio); s.pret.then(() => { window.aller = (t) => s.aller(t); s.aller(4); document.title = 'pret'; });
