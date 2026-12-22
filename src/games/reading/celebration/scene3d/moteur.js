// Moteur des fêtes : décor de cinéma projeté, lumière, lettre en volume, confettis, caméra. Tout est fonction du temps.
import * as T from 'three';
import { pate, brillant, AMBIANCE } from './corps.js';
export const BASE = { pos: new T.Vector3(0, 2.7, 10.6), vise: new T.Vector3(0, 1.72, 0), fov: 42, aspect: 0.66 };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
/** Progression adoucie de t entre a et b. */
export const u = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const sortie = (t, a, b) => 1 - (1 - clamp((t - a) / (b - a))) ** 3;
export const entree = (t, a, b) => clamp((t - a) / (b - a)) ** 2;
/** Rebond amorti parti de t0 : vaut 0 avant, oscille puis s'éteint. */
export const ressort = (t, t0, f = 3.2, a = 5) => (t < t0 ? 0 : Math.exp(-(t - t0) * a) * Math.sin((t - t0) * f * 6.283));
/** Courbe par points [t, valeur], adoucie. */
export const cle = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i += 1) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (K[i][2] ?? u)(t, K[i - 1][0], K[i][0])); return K.at(-1)[1]; };
export const hasard = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function plateau(canvas, { fond, devant, ciel = ['#d9f2ff', '#7fae3e'], soleil = [-0.62, 0.92, 0.75], sol: solo = '#12300c', herbe = true, caustiques = false, lumiere = '#fff0d2', force = 2.7, contreJour = '#ffe2a6', ambiance = 0.62, pelage = [[0.50, 0.43, 0.30], [0.80, 0.80, 0.80], [1.10, 1.01, 0.92]] }) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  // 3D simulée par le processeur (certains navigateurs la proposent quand même) : bien trop lente, on refuse.
  const gl = R.getContext(); const puce = gl.getExtension('WEBGL_debug_renderer_info'); if (puce && /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(puce.UNMASKED_RENDERER_WEBGL)))) { R.dispose(); R.forceContextLoss(); throw new Error('fête : pas de 3D matérielle'); }
  R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.08; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  AMBIANCE.bas.value.setRGB(...pelage[0]); AMBIANCE.haut.value.setRGB(...pelage[1]); AMBIANCE.teinte.value.setRGB(...pelage[2]);
  const S = new T.Scene(); const C = new T.PerspectiveCamera(34, 0.45, 0.1, 80);
  const env = new T.Scene(); env.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.ShaderMaterial({ side: T.BackSide, uniforms: { h: { value: new T.Color(ciel[0]) }, b: { value: new T.Color(ciel[1]) }, s: { value: new T.Vector3(...soleil).normalize() } }, vertexShader: 'varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 h,b,s; varying vec3 p; void main(){ vec3 d=normalize(p); vec3 c=mix(mix(b,vec3(.62,.55,.40),.55)*.72,h*1.15,smoothstep(-.35,.35,d.y)); c+=vec3(4.2,3.4,2.2)*pow(max(dot(d,s),0.),18.); c+=vec3(1.3,1.1,.8)*pow(max(dot(d,normalize(vec3(.8,.5,-.6))),0.),10.); gl_FragColor=vec4(c,1.);}' })));
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(env, 0.02).texture; S.environmentIntensity = ambiance;
  const L = new T.DirectionalLight(lumiere, force); L.position.set(...soleil).multiplyScalar(8); L.castShadow = true; L.shadow.mapSize.set(1536, 1536); Object.assign(L.shadow.camera, { left: -3.2, right: 3.2, top: 5, bottom: -3.2, near: 0.5, far: 20 }); L.shadow.radius = 6; L.shadow.normalBias = 0.035; S.add(L);
  const contre = new T.DirectionalLight(contreJour, 2.0); contre.position.set(3.4, 4, -5); S.add(contre);
  const douce = new T.DirectionalLight('#ffe9dc', 0.45); douce.position.set(2.5, 1.5, 6); S.add(douce);
  // Décor : l'image rendue par la caméra de base est reprojetée sur le sol et sur un mur lointain ; la caméra peut donc bouger.
  const base = new T.PerspectiveCamera(BASE.fov, BASE.aspect, 0.1, 100); base.position.copy(BASE.pos); base.lookAt(BASE.vise); base.updateMatrixWorld(); base.updateProjectionMatrix();
  const VP = new T.Matrix4().multiplyMatrices(base.projectionMatrix, base.matrixWorldInverse);
  const tex = (src) => { const t = new T.TextureLoader().load(src); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const attente = []; const charge = (src) => new Promise((ok) => { const t = new T.TextureLoader().load(src, () => ok(t), undefined, () => ok(t)); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; attente.push(ok); return t; });
  const projete = (map, transparent = false) => new T.ShaderMaterial({ transparent, depthWrite: !transparent, uniforms: { map: { value: map }, VP: { value: VP } }, vertexShader: 'uniform mat4 VP; varying vec4 q; void main(){ vec4 w=modelMatrix*vec4(position,1.); q=VP*w; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'uniform sampler2D map; varying vec4 q; void main(){ vec2 v=q.xy/q.w*.5+.5; vec4 c=texture2D(map,v); gl_FragColor=c; \n#include <colorspace_fragment>\n }' });
  const temps = { value: 0 };
  const pret = Promise.all([charge(fond), charge(devant)]).then(([f, d]) => {
    const m = projete(f); let ms = m;
    // Sous l'eau : filets de lumière mouvants sur le sable.
    if (caustiques) { ms = projete(f); ms.uniforms.t = temps; ms.vertexShader = ms.vertexShader.replace('varying vec4 q;', 'varying vec4 q; varying vec3 o;').replace('q=VP*w;', 'q=VP*w; o=w.xyz;'); ms.fragmentShader = 'uniform sampler2D map; uniform float t; varying vec4 q; varying vec3 o; float ca(vec2 p,float t){ vec2 i=p; float c=1.; for(int n=0;n<4;n++){ float T=t*(1.-3.5/float(n+1)); i=p+vec2(cos(T-i.x)+sin(T+i.y),sin(T-i.y)+cos(T+i.x)); c+=1./length(vec2(p.x/(sin(i.x+T)/.006),p.y/(cos(i.y+T)/.006))); } c/=4.; c=1.17-pow(c,1.4); return pow(abs(c),8.); } void main(){ vec4 c=texture2D(map,q.xy/q.w*.5+.5); float k=ca(mod(o.xz*1.5,6.28318)-250.,t*.55+20.); c.rgb*=1.+min(k,1.4)*.55*smoothstep(-6.,-1.,o.z); gl_FragColor=c; \n#include <colorspace_fragment>\n }'; }
    const sol = new T.Mesh(new T.PlaneGeometry(40, 17), ms); sol.rotation.x = -Math.PI / 2; sol.position.z = 1.5; S.add(sol);
    const mur = new T.Mesh(new T.PlaneGeometry(60, 40), m); mur.position.set(0, 20 - 0.02, -7); S.add(mur);
    const av = new T.Mesh(new T.PlaneGeometry(20, 14), projete(d, true)); av.position.set(0, 2.4, 5.6); av.renderOrder = 5; av.material.depthTest = false; S.add(av);
    if (herbe) brins(f); return { sol, mur, av };
  });
  const ombre = new T.Mesh(new T.PlaneGeometry(14, 12), new T.ShadowMaterial({ color: solo, opacity: 0.5 })); ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.006; ombre.receiveShadow = true; ombre.renderOrder = 1; S.add(ombre);
  /** Brins d'herbe vivants devant les pieds : ils prennent la couleur du décor à leur base et s'écartent aux chocs. */
  const vent = { value: 0 }; const choc = { value: 0 };
  function brins(f, n = 1500) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -0.75, 0.5, 0, 0.75, 0.5, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4]);
    const a = new Float32Array(n * 4); const b = new Float32Array(n * 2); for (let i = 0; i < n; i += 1) { const z = -0.7 + hasard(i) * 2.6; a.set([(hasard(i + 9e3) - 0.5) * 4.2, z, 0.10 + hasard(i + 3e3) * 0.13, hasard(i + 5e3) * 6.283], i * 4); b.set([hasard(i + 7e3), hasard(i + 8e3)], i * 2); }
    g.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('b', new T.InstancedBufferAttribute(b, 2)); g.instanceCount = n;
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: f }, VP: { value: VP }, t: vent, k: choc }, vertexShader: 'attribute vec4 a; attribute vec2 b; uniform mat4 VP; uniform float t,k; varying vec4 q; varying float h; varying float v; void main(){ h=position.y; v=b.x; vec3 o=vec3(a.x,0.,a.y); q=VP*vec4(o,1.); float r=length(o.xz); vec2 dir=normalize(o.xz+1e-3); float p=(.25+.3*b.y)*a.z*h*h; vec3 w=o+vec3(cos(a.w)*position.x*.013+cos(a.w+1.6)*p, h*a.z, sin(a.w)*position.x*.013+sin(a.w+1.6)*p); w.x+=sin(t*1.6+o.x*2.+b.x*4.)*.018*h*h; w.xz+=dir*k*h*h*.16*smoothstep(2.4,.4,r); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: 'uniform sampler2D map; varying vec4 q; varying float h,v; void main(){ vec4 c=texture2D(map,q.xy/q.w*.5+.5); gl_FragColor=vec4(c.rgb*(.72+.75*h*(.6+.6*v)),1.); \n#include <colorspace_fragment>\n }' });
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; S.add(mesh);
  }
  // Tache d'ombre douce sous un objet
  const teinte = new T.Color(solo); const rgb = [teinte.r, teinte.g, teinte.b].map((v) => Math.round(255 * v ** 0.45 * 0.6)).join(','); const tache = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const d = x.createRadialGradient(64, 64, 4, 64, 64, 62); d.addColorStop(0, `rgba(${rgb},.98)`); d.addColorStop(0.5, `rgba(${rgb},.50)`); d.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = d; x.fillRect(0, 0, 128, 128); const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 2; S.add(m); return m; };
  const taille = (w, h, dpr) => { R.setPixelRatio(dpr); R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix(); };
  return { R, S, C, L, pret, tache, taille, vent, choc, temps, rendu: () => R.render(S, C), /** attend que la puce graphique ait vraiment fini l'image */ sync: () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)), fini: () => { S.traverse((o) => { o.geometry?.dispose(); }); R.dispose(); R.forceContextLoss(); } };
}

/** Lettre (ou deux lettres, ou étoile) gonflée comme un jouet ; pied au repère (0,0), hauteur h, largeur bornée. */
export function lettre(texte, POLICE, { h = 1.45, lmax = 1.9 } = {}) {
  const formes = []; let x = 0;
  if (texte === 'star') { const s = new T.Shape(); const n = 5; const P = []; for (let i = 0; i < 10; i += 1) { const a = Math.PI / 2 + (i * Math.PI) / n; const r = i % 2 ? 0.30 : 0.52; P.push(new T.Vector2(Math.cos(a) * r + 0.5, Math.sin(a) * r + 0.44)); }
    for (let i = 0; i < 10; i += 1) { const p = P[i]; const q = P[(i + 1) % 10]; const o = P[(i + 9) % 10]; const k = i % 2 ? 0.12 : 0.34; const a = p.clone().lerp(o, k); const b = p.clone().lerp(q, k); if (i) s.lineTo(a.x, a.y); else s.moveTo(a.x, a.y); s.quadraticCurveTo(p.x, p.y, b.x, b.y); } s.closePath(); formes.push(s); x = 1; }
  else for (const c of texte) { const G = POLICE[c]; const p = new T.ShapePath(); for (const [o, a] of G.d) { const q = a.map(([X, Y]) => [X + x, Y]); if (o === 'M') p.moveTo(...q[0]); else if (o === 'L') p.lineTo(...q[0]); else if (o === 'Q') p.quadraticCurveTo(...q[0], ...q[1]); else if (o === 'C') p.bezierCurveTo(...q[0], ...q[1], ...q[2]); } formes.push(...p.toShapes(false)); x += G.a + 0.05; }
  const g = new T.ExtrudeGeometry(formes, { depth: 0.06, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.10, bevelSize: 0.062, bevelOffset: 0, bevelSegments: 10 });
  g.computeBoundingBox(); let bb = g.boundingBox; const k = Math.min(h / (bb.max.y - bb.min.y), lmax / (bb.max.x - bb.min.x)); g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); g.scale(k, k, k * 0.92);
  const etoile = texte === 'star'; const pp = g.attributes.position; const co = new Float32Array(pp.count * 3); const c1 = new T.Color(etoile ? '#ffa40a' : '#f2305a'); const c2 = new T.Color(etoile ? '#ffd83d' : '#ff7088'); const ct = new T.Color(); g.computeBoundingBox(); for (let i = 0; i < pp.count; i += 1) { ct.copy(c1).lerp(c2, clamp(pp.getY(i) / g.boundingBox.max.y)); ct.toArray(co, i * 3); } g.setAttribute('color', new T.BufferAttribute(co, 3)); const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.30, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new T.Color(etoile ? '#fff0a0' : '#ffc0c8'), emissive: etoile ? '#ff8a00' : '#b0002a', emissiveIntensity: 0.10 });
  const mesh = new T.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; g.computeBoundingBox(); bb = g.boundingBox; const groupe = new T.Group(); groupe.add(mesh); const sommet = (x0, d = 0.05) => { let y = 0; for (let i = 0; i < pp.count; i += 1) if (Math.abs(pp.getX(i) - x0) < d) y = Math.max(y, pp.getY(i)); return y || bb.max.y; }; return { g: groupe, mesh, /** hauteur du contour à l'abscisse x0 */ sommet, l: bb.max.x - bb.min.x, h: bb.max.y - bb.min.y, p: bb.max.z - bb.min.z };
}

/** Pluie de confettis de pâte : parties d'une gerbe à t0, elles tombent en tournoyant. Position = fonction de t. */
export function confettis(S, { n = 110, couleurs = ['#ff5d7a', '#ffc93c', '#5ec8ff', '#8ee06a', '#b98cff', '#ff9a4d'] } = {}) {
  const M = new T.InstancedMesh(new T.BoxGeometry(0.066, 0.092, 0.010, 1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.5, side: T.DoubleSide }), n); M.frustumCulled = false; M.castShadow = false;
  const c = new T.Color(); for (let i = 0; i < n; i += 1) M.setColorAt(i, c.set(couleurs[i % couleurs.length])); S.add(M); const o = new T.Object3D();
  // Instant où chaque confetti touche le sol : il s'y arrête net au lieu de glisser.
  const sol = []; const tombe = (y0, v, f) => { let lo = 0; let hi = 12; for (let j = 0; j < 32; j += 1) { const x = (lo + hi) / 2; const e = (1 - Math.exp(-f * x)) / f; if (y0 + v * e - (5.2 / f) * (x - e) > 0.03) lo = x; else hi = x; } return hi; };
  return { pose(t, t0, src = [0, 2.6, 0]) { const d = t - t0; M.visible = d > 0; if (d <= 0) return; for (let i = 0; i < n; i += 1) { const a = hasard(i) * 6.283; const v = 2.2 + hasard(i + 50) * 3.2; const vx = Math.cos(a) * v * 0.62; const vz = Math.sin(a) * v * 0.45 + 0.6; const vy = 3.2 + hasard(i + 99) * 4.2; const f = 1.9; const fin = (sol[i] ??= tombe(src[1], vy, f)); const k = Math.min(d, fin); const e = (1 - Math.exp(-f * k)) / f; const g = 5.2; const y = src[1] + vy * e - (g / f) * (k - e); const sw = Math.sin(k * (3 + hasard(i + 7) * 3) + i) * 0.16 * Math.min(1, k);
    o.position.set(src[0] + vx * e + sw, Math.max(0.03, y), src[2] + vz * e); const pose = d >= fin; const r = pose ? 0 : d; o.rotation.set(pose ? Math.PI / 2 : r * (4 + hasard(i) * 6) + i, pose ? 0 : r * 3 + i, pose ? i : r * 2); o.scale.setScalar((0.75 + hasard(i + 3) * 0.7) * Math.min(1, d * 7)); o.updateMatrix(); M.setMatrixAt(i, o.matrix); } M.instanceMatrix.needsUpdate = true; } };
}
/** Bouffée de poussière ronde au sol. */
export function bouffee(S, couleur = '#fffbea', n = 18) {
  const M = new T.InstancedMesh(new T.SphereGeometry(0.12, 14, 10), new T.MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: 0.45, roughness: 1, transparent: true, opacity: 0.9 }), n); M.frustumCulled = false; S.add(M); const o = new T.Object3D();
  return { pose(t, t0, [x, z], f = 1) { const d = (t - t0) / 0.6; M.visible = d > 0 && d < 1; if (!M.visible) return; const e = 1 - (1 - d) ** 3; for (let i = 0; i < n; i += 1) { const a = (i / n) * 6.283 + hasard(i) * 0.4; const r = (0.35 + (0.75 + 0.3 * hasard(i + 4)) * e) * f; o.position.set(x + Math.cos(a) * r, 0.06 + 0.22 * e * hasard(i + 8) * f, z + Math.sin(a) * r * 0.75); o.scale.setScalar((0.35 + 0.8 * Math.sin(Math.min(1, d * 1.15) * Math.PI) * (0.6 + 0.6 * hasard(i))) * f * (1 - d * 0.5)); o.updateMatrix(); M.setMatrixAt(i, o.matrix); } M.material.opacity = 0.8 * (1 - d) ** 0.9; M.instanceMatrix.needsUpdate = true; } };
}
/** Éclats lumineux qui naissent et s'éteignent. */
export function eclats(S, n = 14, couleur = '#fff6c8') {
  const s = new T.Shape(); for (let i = 0; i < 8; i += 1) { const a = (i * Math.PI) / 4; const r = i % 2 ? 0.16 : 1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(r, 0); }
  const M = new T.InstancedMesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color: couleur, toneMapped: false, transparent: true, depthWrite: false }), n); M.frustumCulled = false; M.renderOrder = 4; S.add(M); const o = new T.Object3D();
  return { pose(t, t0, centre, [rx, ry]) { M.visible = t > t0; for (let i = 0; i < n; i += 1) { const per = 1.5 + hasard(i) * 1.1; const d = ((t - t0 - hasard(i + 2) * 0.9) % per) / per; const k = Math.floor((t - t0) / per); const a = hasard(i * 7 + k) * 6.283; o.position.set(centre[0] + Math.cos(a) * rx * (0.75 + 0.4 * hasard(i + k)), centre[1] + Math.sin(a) * ry * (0.75 + 0.4 * hasard(i + 3 + k)), centre[2]); o.rotation.z = d; o.scale.setScalar(d > 0 && d < 0.6 ? Math.sin((d / 0.6) * Math.PI) * (0.07 + 0.08 * hasard(i + 1)) : 0); o.updateMatrix(); M.setMatrixAt(i, o.matrix); } M.instanceMatrix.needsUpdate = true; } };
}
export { T, pate, brillant };

/** Bulles : la bulle i naît à son heure à l'endroit src(heure), puis monte en se balançant. gerbe = [début, fin, nombre par seconde]. */
export function bulles(S, n = 60, { r = 0.07, vite = 1.25, haut = 4.5 } = {}) {
  const m = new T.MeshPhysicalMaterial({ color: '#e9fbff', roughness: 0.05, transparent: true, opacity: 0.42, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.4, depthWrite: false });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float bo = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.2); diffuseColor.a = 0.10 + 0.80 * bo + min(1.0, dot(reflectedLight.directSpecular, vec3(0.6))); outgoingLight = mix(outgoingLight, vec3(0.92, 1.0, 1.05), 0.45 * bo);\n#include <opaque_fragment>'); };
  const M = new T.InstancedMesh(new T.SphereGeometry(1, 16, 12), m, n); M.frustumCulled = false; M.renderOrder = 4; S.add(M); const o = new T.Object3D();
  return { pose(t, [a, b], src, large = 0.12) { M.visible = t > a; for (let i = 0; i < n; i += 1) { const pas = (b - a) / n; const nais = a + i * pas; const cycle = b === Infinity ? 0 : 0; const d = t - nais - cycle; const vie = 1.6 + hasard(i + 40) * 1.6; let k = 0; if (d > 0 && d < vie) { const p = src(nais); const x = d / vie; k = r * (0.35 + 1.1 * hasard(i) ** 2) * Math.min(1, d * 9) * (x > 0.94 ? (1 - x) / 0.06 : 1); const y = p[1] + d * vite * (0.7 + 0.6 * hasard(i + 9)); o.position.set(p[0] + (hasard(i + 3) - 0.5) * 2 * large + Math.sin(d * 4 + i) * 0.06 * Math.min(1, d * 2), Math.min(y, haut + 3), p[2] + (hasard(i + 6) - 0.5) * 2 * large); } o.scale.setScalar(k); o.updateMatrix(); M.setMatrixAt(i, o.matrix); } M.instanceMatrix.needsUpdate = true; },
    /** Jet continu : n bulles recyclées. */
    jet(t, t0, src, { h = 0.6, l = 0.10, ouvre = 0.30, v = 2.2, k = 1 } = {}) { M.visible = t > t0; const p = src(t); const vie = h / v + 0.12; for (let i = 0; i < n; i += 1) { const d0 = t - t0 - (i / n) * vie; const d = d0 < 0 ? -1 : d0 % vie; const x = d / vie; const a = hasard(i + Math.floor(Math.max(0, d0) / vie) * 31) * 6.283; const q = hasard(i + 70) * (l + (ouvre - l) * x * x); if (d < 0) o.scale.setScalar(0); else { o.position.set(p[0] + Math.cos(a) * q, p[1] + h * (1 - (1 - x) ** 1.5), p[2] + Math.sin(a) * q); o.scale.setScalar(r * k * (0.5 + 0.8 * hasard(i)) * Math.min(1, x * 8) * Math.min(1, (1 - x) * 5)); } o.updateMatrix(); M.setMatrixAt(i, o.matrix); } M.instanceMatrix.needsUpdate = true; } };
}
/** Mottes de terre (ou grains de sable) projetées depuis un trou. */
export function mottes(S, couleurs = ['#6b4428', '#8a5a36', '#54351f'], n = 34, r = 0.06) {
  const M = new T.InstancedMesh(new T.IcosahedronGeometry(r, 1), new T.MeshStandardMaterial({ roughness: 0.95 }), n); const c = new T.Color(); for (let i = 0; i < n; i += 1) M.setColorAt(i, c.set(couleurs[i % couleurs.length])); M.frustumCulled = false; M.castShadow = true; S.add(M); const o = new T.Object3D();
  return { pose(t, t0, [x, z], f = 1) { const d = t - t0; M.visible = d > 0 && d < 3; if (!M.visible) return; for (let i = 0; i < n; i += 1) { const a = hasard(i) * 6.283; const v = (0.5 + hasard(i + 20) * 1.1) * f; const vy = (2.2 + hasard(i + 40) * 2.6) * f; const fin = (vy + Math.sqrt(vy * vy + 0.4)) / 11; const k = Math.min(d, fin); o.position.set(x + Math.cos(a) * (0.12 + v * k), 0.02 + vy * k - 5.5 * k * k, z + Math.sin(a) * (0.12 + v * k) * 0.8); o.rotation.set(k * 9 + i, k * 7, i); o.scale.setScalar((0.5 + 0.9 * hasard(i + 60)) * (1 - u(d, 2, 3))); o.updateMatrix(); M.setMatrixAt(i, o.matrix); } M.instanceMatrix.needsUpdate = true; } };
}
/** Courbe lisse passant par des points [t, x, y, z…] (Catmull-Rom en temps). */
export function chemin(K) {
  return (t) => { const n = K.length; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1); let i = 0; while (t > K[i + 1][0]) i += 1; const p0 = K[Math.max(0, i - 1)]; const p1 = K[i]; const p2 = K[i + 1]; const p3 = K[Math.min(n - 1, i + 2)]; const h = p2[0] - p1[0]; const x = (t - p1[0]) / h; const x2 = x * x; const x3 = x2 * x; return p1.slice(1).map((_, j) => { const k = j + 1; const m1 = i === 0 ? 0 : ((p2[k] - p0[k]) / (p2[0] - p0[0])) * h; const m2 = i + 2 > n - 1 ? 0 : ((p3[k] - p1[k]) / (p3[0] - p1[0])) * h; return (2 * x3 - 3 * x2 + 1) * p1[k] + (x3 - 2 * x2 + x) * m1 + (-2 * x3 + 3 * x2) * p2[k] + (x3 - x2) * m2; }); };
}
export const saut = (t, a, b, y0, y1, h) => { const x = clamp((t - a) / (b - a)); return lerp(y0, y1, x) + 4 * h * x * (1 - x); };
