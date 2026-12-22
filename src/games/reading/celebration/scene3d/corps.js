// Lit un corps sculpté (sculpt.py) : maillage à os, matière de pâte veloutée.
import * as T from 'three';
const bin = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
/** Pâte veloutée : ombres propres douces, lisière claire, un peu de lumière qui traverse la matière. */
export function pate({ lisse = false, ...opt } = {}) {
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.58, metalness: 0, sheen: 0.55, sheenRoughness: 0.45, sheenColor: new T.Color('#ffe9d2'), clearcoat: 0.12, clearcoatRoughness: 0.55, ...(lisse ? { roughness: 0.42, sheen: 0.25, clearcoat: 0.75, clearcoatRoughness: 0.22 } : {}), ...opt });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float occ; varying float vOcc; varying vec3 vRepos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOcc = occ; vRepos = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vOcc; varying vec3 vRepos;
float hh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float nn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float duvet(vec3 p){ return nn(p*vec3(38.,20.,38.))*.6+nn(p*vec3(85.,46.,85.))*.4; }`)
      .replace('#include <normal_fragment_maps>', lisse ? '' : `
        float d0 = duvet(vRepos); vec3 gx = dFdx(-vViewPosition), gy = dFdy(-vViewPosition); vec3 r1 = cross(gy, normal), r2 = cross(normal, gx); float dt = dot(gx, r1);
        vec3 gr = sign(dt) * (dFdx(d0) * r1 + dFdy(d0) * r2); normal = normalize(abs(dt) * normal - 0.0055 * smoothstep(0.15, 0.6, dot(normal, normalize(vViewPosition))) * gr); diffuseColor.rgb *= 0.93 + 0.14 * d0;`)
      .replace('#include <aomap_fragment>', `
        vec3 creux = mix(pow(diffuseColor.rgb, vec3(1.35)) * vec3(0.62,0.42,0.40), vec3(1.0), 0.0);
        reflectedLight.indirectDiffuse *= mix(vec3(0.34,0.24,0.24), vec3(1.0), vOcc);
        reflectedLight.directDiffuse *= mix(vec3(0.62,0.48,0.46), vec3(1.0), vOcc);
        reflectedLight.indirectSpecular *= vOcc; reflectedLight.directSpecular *= vOcc;`);
  };
  m.customProgramCacheKey = () => (lisse ? 'lisse' : 'pate');
  return m;
}
export function corps(J, matiere = pate({ lisse: !J.lp })) {
  const g = new T.BufferGeometry(); const q = new Uint16Array(bin(J.v)); const p = new Float32Array(q.length);
  for (let i = 0; i < q.length; i += 1) p[i] = J.lo[i % 3] + (q[i] / 65535) * (J.hi[i % 3] - J.lo[i % 3]);
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin(J.nm)), 3, true));
  const c8 = new Uint8Array(bin(J.c)); const c = new Float32Array(c8.length); for (let i = 0; i < c.length; i += 1) c[i] = (c8[i] / 255) ** 2.2;
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('occ', new T.BufferAttribute(new Uint8Array(bin(J.ao)), 1, true));
  g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(bin(J.ix)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(bin(J.w)), 4, true));
  if (J.lp) { g.setAttribute('lp', new T.BufferAttribute(new Uint8Array(bin(J.lp)), 1, true)); g.setAttribute('cp', new T.BufferAttribute(new Int8Array(bin(J.cp)), 3, true)); }
  g.setIndex(new T.BufferAttribute(new Uint16Array(bin(J.f)), 1));
  const os = {}; const liste = []; const monde = {};
  for (const [nom, pos, parent] of J.os) { const b = new T.Bone(); b.name = nom; monde[nom] = pos; const o = parent ? monde[parent] : [0, 0, 0]; b.position.set(pos[0] - o[0], pos[1] - o[1], pos[2] - o[2]); b.userData.repos = b.position.clone(); (parent ? os[parent] : null)?.add(b); os[nom] = b; liste.push(b); }
  const mesh = new T.SkinnedMesh(g, matiere); liste.filter((b) => !b.parent).forEach((b) => mesh.add(b)); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(liste)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const poil = J.lp ? pelage(mesh) : null; return { mesh, os, monde, poil };
}
/** Texture 3D qui se répète : distance au poil le plus proche, et un tirage au sort propre à chaque poil. */
function brins(C = 8, N = 64) {
  const P = []; let g = 7; const h = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }; for (let i = 0; i < C * C * C; i += 1) P.push([h(), h(), h(), h()]);
  const D = new Uint8Array(N * N * N * 2); const k = C / N; const m = (a) => ((a % C) + C) % C; let o = 0;
  for (let z = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const px = (x + 0.5) * k; const py = (y + 0.5) * k; const pz = (z + 0.5) * k; const cx = Math.floor(px); const cy = Math.floor(py); const cz = Math.floor(pz); let b = 9; let id = 0;
    for (let i = -1; i < 2; i += 1) for (let j = -1; j < 2; j += 1) for (let l = -1; l < 2; l += 1) { const q = P[m(cx + i) + C * (m(cy + j) + C * m(cz + l))]; const dx = cx + i + q[0] - px; const dy = cy + j + q[1] - py; const dz = cz + l + q[2] - pz; const d = dx * dx + dy * dy + dz * dz; if (d < b) { b = d; id = q[3]; } }
    D[o] = Math.min(255, Math.sqrt(b) * 255); D[o + 1] = id * 255; o += 2; }
  const t = new T.Data3DTexture(D, N, N, N); t.format = T.RGFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return { t, C };
}
let BR = null;
/** Lumière renvoyée par le décor dans le pelage : couleur du sol, du ciel, et teinte générale. */
export const AMBIANCE = { bas: { value: new T.Color(0.50, 0.43, 0.30) }, haut: { value: new T.Color(0.80, 0.80, 0.80) }, teinte: { value: new T.Color(1.10, 1.01, 0.92) } };
/** Pelage : des coques fines empilées sur la peau ; chaque poil s'affine vers la pointe et se couche dans le sens du peigne. */
export function pelage(mesh, { coques = 16, densite = 70 } = {}) {
  BR ??= brins(); const elan = { value: new T.Vector3() }; const L = [];
  for (let i = 1; i <= coques; i += 1) {
    const h = { value: i / coques }; const m = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { h, elan, br: { value: BR.t }, aBas: AMBIANCE.bas, aHaut: AMBIANCE.haut, aTeinte: AMBIANCE.teinte });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float occ, lp; attribute vec3 cp; uniform float h; uniform vec3 elan; varying float vOcc, vL; varying vec3 vRepos, vFil;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vOcc = occ; vRepos = position; vL = lp; float lg = lp * 0.2; vec3 pe = normalize(cp + 1e-4); vec3 no = normal; vec3 e = elan - no * dot(elan, no);
          transformed += no * lg * (h * (1.0 - 0.30 * h)) + (pe * 0.78 + e) * lg * h * h; vFil = normalize(normalMatrix * (objectNormal * (1.0 - 0.6 * h) + (pe * 1.5 + e) * h));`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler3D; uniform sampler3D br; uniform float h; uniform vec3 aBas, aHaut, aTeinte; varying float vOcc, vL; varying vec3 vRepos, vFil;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 b = texture(br, vRepos * ${(densite / BR.C).toFixed(3)}).rg; float loin = length(fwidth(vRepos)) * ${densite.toFixed(1)}; float flou = smoothstep(0.25, 1.0, loin);
          float haut = mix(0.55 + 0.45 * b.g, 0.80, flou); float ep = 0.74 * (1.0 - pow(min(h / haut, 1.0), 1.7)) * smoothstep(0.04, 0.17, vL) + 0.45 * (1.0 - smoothstep(0.05, 0.32, h)); float w = 0.13 + 0.16 * flou;
          float a = smoothstep(-w, w, ep - b.r) * (1.0 - smoothstep(0.90, 1.02, h / haut)) * 0.92; a *= smoothstep(0.03, 0.09, vL); if (a < 0.012) discard; diffuseColor.a = a;
          diffuseColor.rgb = pow(diffuseColor.rgb, vec3(0.80, 0.82, 0.86)); float ton = mix(0.74, 1.10, smoothstep(0.0, 0.85, h)); diffuseColor.rgb *= ton * mix(0.95 + 0.10 * b.g, 1.0, flou); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.08, 1.03, 0.95) + 0.015, h * h);`)
        .replace('#include <aomap_fragment>', `
          vec3 N = normalize(normal); vec3 V = normalize(vViewPosition); vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
          vec3 amb = mix(aBas, aHaut, 0.5 + 0.5 * dot(N, up)); vec3 ombre = mix(vec3(0.50, 0.32, 0.25), vec3(1.0), vOcc);
          reflectedLight.indirectDiffuse = amb * 0.82 * diffuseColor.rgb * ombre * mix(0.80, 1.0, h) * aTeinte; reflectedLight.directDiffuse *= 1.02 * ombre;
          #if NUM_DIR_LIGHTS > 0
          vec3 F = normalize(vFil); vec3 H = normalize(directionalLights[0].direction + V); float cs = dot(F, H); float lu = pow(max(0.0, 1.0 - cs * cs), 13.0) * 0.030 * h * vOcc; reflectedLight.directDiffuse += directionalLights[0].color * lu * mix(vec3(1.0), diffuseColor.rgb, 0.5);
          float bord = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.6); reflectedLight.directDiffuse += (vec3(1.0, 0.88, 0.68) * 0.42 * max(0.0, 0.55 + 0.45 * dot(N, directionalLights[1].direction)) + 0.04) * bord * h * diffuseColor.rgb * vOcc;
          #endif`);
    };
    m.customProgramCacheKey = () => `poil${densite}`; const c = mesh.isSkinnedMesh ? new T.SkinnedMesh(mesh.geometry, m) : new T.Mesh(mesh.geometry, m); if (mesh.isSkinnedMesh) c.bind(mesh.skeleton, mesh.bindMatrix); c.receiveShadow = true; c.castShadow = false; c.frustumCulled = false; c.renderOrder = 3 + i * 0.03; mesh.add(c); L.push(c);
  }
  mesh.material.color?.setScalar(1.08);
  return { elan, coques: L, /** qualite de 0 à 1 : nombre de coques dessinées */ qualite(q) { const p = q > 0.8 ? 0 : q > 0.3 ? 1 : 2; L.forEach((c, i) => { c.visible = p === 0 || (p === 1 ? i % 3 !== 1 : i % 2 === 1); }); } };
}
const brillant = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, ...o });
/** Œil vivant : cornée brillante, iris en fibres vu à travers elle, pupille, blanc de l'œil, paupières à cils, regard mobile. */
export function oeil(r, { iris = ['#c8752f', '#5a2a12', '#170906'], peau = '#c9945f', poil = '#fff2e2', cote = 1, lisse = false } = {}) {
  const g = new T.Group(); const globe = new T.Group(); g.add(globe); const u = { regard: { value: new T.Vector2() }, pupille: { value: 0.50 }, i0: { value: new T.Color(iris[0]) }, i1: { value: new T.Color(iris[1]) }, i2: { value: new T.Color(iris[2]) }, cote: { value: cote } };
  const m = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO, vV;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvO = position / ${r.toFixed(4)}; vV = (inverse(modelViewMatrix) * vec4(0.,0.,0.,1.)).xyz / ${r.toFixed(4)} - vO;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO, vV; uniform vec2 regard; uniform float pupille, cote; uniform vec3 i0, i1, i2; float brille;
      float h1(float n){ return fract(sin(n * 91.7) * 4375.85); } float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h1(i), h1(i+1.), f); }`)
      .replace('#include <color_fragment>', `
        vec3 v = normalize(vV); vec3 rf = refract(-v, normalize(vO), 0.72); vec2 p = vO.xy + rf.xy / max(-rf.z, 0.35) * 0.20; vec2 q = (p - regard) / vec2(0.93, 0.95); float d = length(q); float an = atan(q.y, q.x);
        float fi = n1(an * 26. + 40.) * .5 + n1(an * 61. + 90.) * .3 + n1(an * 11. + d * 5.) * .35; float bas = smoothstep(0.75, -0.85, q.y);
        vec3 ir = mix(i1, i0, clamp((0.18 + 0.95 * bas) * (0.55 + 0.75 * fi) * smoothstep(1.0, 0.55, d) * 1.15, 0., 1.)); ir = mix(ir, i2, smoothstep(0.70, 1.0, d)); ir += i0 * 0.55 * exp(-pow((d - pupille - 0.10) / 0.09, 2.)) * bas * fi;
        ir = mix(vec3(0.006, 0.004, 0.004), ir, smoothstep(pupille - 0.035, pupille + 0.045, d + 0.02 * fi));
        vec3 bl = mix(vec3(0.93, 0.90, 0.87), vec3(0.62, 0.42, 0.36), smoothstep(0.86, 1.10, length(vO.xy))); vec3 co = mix(ir, bl, smoothstep(0.985, 1.045, d));
        co *= mix(1.0, 0.45, smoothstep(0.25, 1.0, vO.y)); diffuseColor.rgb = co;
        vec2 f = (vO.xy - vec2(-0.27, 0.40) - regard * 0.35) / vec2(1.0, 1.12); float fen = 1. - smoothstep(0.215, 0.255, length(f)); float pt = 1. - smoothstep(0.085, 0.125, length(vO.xy - vec2(0.32, -0.34) - regard * 0.35)); float arc = smoothstep(0.10, 0.0, abs(length(vO.xy) - 0.78)) * smoothstep(-0.25, -0.75, vO.y) * 0.16; brille = max(fen, pt * 0.75) + arc;`)
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(1.15), clamp(brille, 0., 1.));\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'oeil'; const e = new T.Mesh(new T.SphereGeometry(r, 40, 30), m); e.scale.set(1, 1.16, 0.66); e.receiveShadow = true; globe.add(e);
  // Paupières : deux calottes qui pivotent ; un trait de cils borde celle du haut.
  const peauM = new T.MeshStandardMaterial({ color: peau, roughness: 0.85, side: T.DoubleSide }); const cilM = new T.MeshStandardMaterial({ color: '#2a1610', roughness: 0.55 }); const R1 = r * 1.02;
  const calotte = () => new T.SphereGeometry(R1, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2); const boite = new T.Group(); boite.scale.set(1, 1.16, 0.70); globe.add(boite);
  const haut = new T.Group(); haut.add(new T.Mesh(calotte(), peauM)); const bord = new T.Mesh(new T.TorusGeometry(R1, r * 0.055, 8, 40, Math.PI), cilM); bord.rotation.x = Math.PI / 2; haut.add(bord);
  const bas = new T.Group(); const cb = new T.Mesh(calotte(), peauM); cb.rotation.x = Math.PI; bas.add(cb); haut.rotation.z = -cote * 0.24; boite.add(haut, bas);
  const pg = new T.SphereGeometry(r, 26, 18); pg.scale(0.99, 1.13, 0.50); pg.computeVertexNormals(); const N = pg.attributes.position.count; const lp = new Uint8Array(N).fill(100); const cp = new Int8Array(N * 3); const co = new Float32Array(N * 3); const oc = new Float32Array(N).fill(1); const cl = new T.Color(poil);
  for (let i = 0; i < N; i += 1) { const x = pg.attributes.position.getX(i); const y = pg.attributes.position.getY(i); const l = Math.hypot(x, y) + 1e-4; cp.set([(x / l) * 90, (y / l) * 90 * (y > 0 ? 1 : 1), 0], i * 3); co.set([cl.r, cl.g, cl.b], i * 3); oc[i] = 1; }
  pg.setAttribute('lp', new T.BufferAttribute(lp, 1, true)); pg.setAttribute('cp', new T.BufferAttribute(cp, 3, true)); pg.setAttribute('color', new T.BufferAttribute(co, 3)); pg.setAttribute('occ', new T.BufferAttribute(oc, 1));
  const close = new T.Mesh(pg, new T.MeshLambertMaterial({ color: poil })); if (lisse) close.material = new T.MeshPhysicalMaterial({ color: poil, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 }); else pelage(close, { coques: 12 }); close.visible = false; g.add(close);
  const arc = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([-1, -0.55, 0, 0.55, 1].map((x) => new T.Vector3(x * r * 0.98, r * (0.42 - 0.78 * x * x), r * (0.88 - 0.24 * x * x)))), 28, r * 0.13, 10), cilM); arc.visible = false; g.add(arc);
  return { g, globe, u, /** o : 1 ouvert, 0 fermé ; joie : yeux en arc ; rx, ry : direction du regard ; pup : taille de pupille */
    pose(o, joie = 0, rx = 0, ry = 0, pup = 0.62) { const j = joie > 0.5; arc.visible = j; globe.visible = !j; close.visible = j; haut.rotation.x = lerpA(0.12, -1.08, o); bas.rotation.x = lerpA(-0.02, 1.25, o); u.regard.value.set(rx, ry); u.pupille.value = pup; } };
}
const lerpA = (a, b, t) => a + (b - a) * t;
export { brillant };
