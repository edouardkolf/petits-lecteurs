// Lit un corps sculpté (sculpt.py) : maillage à os, matière de pâte veloutée.
import * as T from 'three';
const bin = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
/** Pâte veloutée : ombres propres douces, lisière claire, un peu de lumière qui traverse la matière. */
export function pate(opt = {}) {
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.58, metalness: 0, sheen: 0.55, sheenRoughness: 0.45, sheenColor: new T.Color('#ffe9d2'), clearcoat: 0.12, clearcoatRoughness: 0.55, ...opt });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float occ; varying float vOcc; varying vec3 vRepos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOcc = occ; vRepos = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vOcc; varying vec3 vRepos;
float hh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float nn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float duvet(vec3 p){ return nn(p*vec3(38.,20.,38.))*.6+nn(p*vec3(85.,46.,85.))*.4; }`)
      .replace('#include <normal_fragment_maps>', `
        float d0 = duvet(vRepos); vec3 gx = dFdx(-vViewPosition), gy = dFdy(-vViewPosition); vec3 r1 = cross(gy, normal), r2 = cross(normal, gx); float dt = dot(gx, r1);
        vec3 gr = sign(dt) * (dFdx(d0) * r1 + dFdy(d0) * r2); normal = normalize(abs(dt) * normal - 0.0055 * smoothstep(0.15, 0.6, dot(normal, normalize(vViewPosition))) * gr); diffuseColor.rgb *= 0.93 + 0.14 * d0;`)
      .replace('#include <aomap_fragment>', `
        vec3 creux = mix(pow(diffuseColor.rgb, vec3(1.35)) * vec3(0.62,0.42,0.40), vec3(1.0), 0.0);
        reflectedLight.indirectDiffuse *= mix(vec3(0.34,0.24,0.24), vec3(1.0), vOcc);
        reflectedLight.directDiffuse *= mix(vec3(0.62,0.48,0.46), vec3(1.0), vOcc);
        reflectedLight.indirectSpecular *= vOcc; reflectedLight.directSpecular *= vOcc;`);
  };
  m.customProgramCacheKey = () => 'pate';
  return m;
}
export function corps(J, matiere = pate()) {
  const g = new T.BufferGeometry(); const q = new Uint16Array(bin(J.v)); const p = new Float32Array(q.length);
  for (let i = 0; i < q.length; i += 1) p[i] = J.lo[i % 3] + (q[i] / 65535) * (J.hi[i % 3] - J.lo[i % 3]);
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin(J.nm)), 3, true));
  const c8 = new Uint8Array(bin(J.c)); const c = new Float32Array(c8.length); for (let i = 0; i < c.length; i += 1) c[i] = (c8[i] / 255) ** 2.2;
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('occ', new T.BufferAttribute(new Uint8Array(bin(J.ao)), 1, true));
  g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(bin(J.ix)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(bin(J.w)), 4, true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(bin(J.f)), 1));
  const os = {}; const liste = []; const monde = {};
  for (const [nom, pos, parent] of J.os) { const b = new T.Bone(); b.name = nom; monde[nom] = pos; const o = parent ? monde[parent] : [0, 0, 0]; b.position.set(pos[0] - o[0], pos[1] - o[1], pos[2] - o[2]); b.userData.repos = b.position.clone(); (parent ? os[parent] : null)?.add(b); os[nom] = b; liste.push(b); }
  const mesh = new T.SkinnedMesh(g, matiere); liste.filter((b) => !b.parent).forEach((b) => mesh.add(b)); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(liste)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { mesh, os, monde };
}
const brillant = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, ...o });
/** Œil vivant : globe sombre brillant, iris, reflets posés, paupière qui se ferme, arc du sourire. */
export function oeil(r, { iris = '#5a3418', peau = '#d9a878' } = {}) {
  const g = new T.Group(); const globe = new T.Group(); g.add(globe);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#170d09'; x.fillRect(0, 0, 256, 256);
  const d = x.createRadialGradient(128, 150, 20, 128, 138, 96); d.addColorStop(0, '#c98a4a'); d.addColorStop(0.45, iris); d.addColorStop(0.92, '#2a150b'); d.addColorStop(1, '#170d09'); x.fillStyle = d; x.beginPath(); x.arc(128, 138, 96, 0, 7); x.fill(); x.fillStyle = '#0a0504'; x.beginPath(); x.arc(128, 126, 56, 0, 7); x.fill();
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const geo = new T.SphereGeometry(r, 36, 28); const po = geo.attributes.position; const uv = geo.attributes.uv; for (let k = 0; k < po.count; k += 1) uv.setXY(k, 0.5 + po.getX(k) / (2.1 * r), 0.5 + po.getY(k) / (2.1 * r));
  const e = new T.Mesh(geo, brillant('#ffffff', { map: tx })); e.scale.set(1, 1.18, 0.6); globe.add(e);
  const blanc = new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const h1 = new T.Mesh(new T.SphereGeometry(r * 0.27, 16, 12), blanc); h1.position.set(-r * 0.34, r * 0.46, r * 0.55); h1.scale.z = 0.4; globe.add(h1);
  const h2 = new T.Mesh(new T.SphereGeometry(r * 0.12, 12, 10), blanc); h2.position.set(r * 0.36, -r * 0.4, r * 0.58); h2.scale.z = 0.4; globe.add(h2);
  const arc = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([-1, -0.55, 0, 0.55, 1].map((x) => new T.Vector3(x * r * 0.95, r * (0.42 - 0.75 * x * x), r * (0.42 - 0.18 * x * x)))), 24, r * 0.14, 10), new T.MeshStandardMaterial({ color: '#2a1710', roughness: 0.5 })); arc.visible = false; g.add(arc);
  return { g, globe, /** o : 1 ouvert, 0 fermé ; joie : yeux en arc */ pose(o, joie = 0) { arc.visible = joie > 0.5; globe.visible = !arc.visible; globe.scale.set(1 + (1 - o) * 0.08, Math.max(0.08, o), 1); } };
}
export { brillant };
