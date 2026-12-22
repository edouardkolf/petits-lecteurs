import * as T from 'three'; import { corps, oeil, brillant } from './corps.js'; import J from '../lapin.json';
const [W, H] = [innerWidth, innerHeight]; const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NeutralToneMapping; document.body.append(R.domElement);
const S = new T.Scene(); S.background = new T.Color('#9fd46a');
const env = new T.Scene(); env.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p; void main(){ float y=normalize(p).y; vec3 c=mix(vec3(.30,.42,.16),vec3(.75,.92,1.15),smoothstep(-.25,.35,y)); c+=vec3(3.,2.5,1.8)*pow(max(dot(normalize(p),normalize(vec3(-.5,.75,.45))),0.),24.); gl_FragColor=vec4(c,1.);}' })));
S.environment = new T.PMREMGenerator(R).fromScene(env, 0.03).texture; S.environmentIntensity = 0.75;
const L = new T.DirectionalLight('#fff0d6', 2.6); L.position.set(-3, 5, 4); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2 }); L.shadow.radius = 5; L.shadow.normalBias = 0.03; S.add(L);
const c2 = new T.DirectionalLight('#ffd9a8', 1.2); c2.position.set(3, 3, -4); S.add(c2);
const sol = new T.Mesh(new T.PlaneGeometry(20, 20), new T.MeshStandardMaterial({ color: '#86c452', roughness: 1 })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; S.add(sol);
for (const [x, a] of [[-1.7, 0], [0, -38], [1.7, -150]]) { const L1 = corps(J); const t = L1.os.tete; const y0 = L1.monde.tete;
  for (const s of [-1, 1]) { const o = oeil(0.088); o.g.position.set(s * 0.205 - y0[0], 1.475 - y0[1], 0.462 - y0[2]); o.g.rotation.y = s * 0.36; o.g.rotation.x = -0.05; t.add(o.g); if (x === 0) o.pose(1, 0); if (x > 0) o.pose(1, 1); }
  const n = new T.Mesh(new T.SphereGeometry(0.055, 24, 16), brillant('#f0808c', { roughness: 0.3 })); n.scale.set(1.15, 0.8, 0.8); n.position.set(0, 1.385 - y0[1], 0.575 - y0[2]); t.add(n);
  L1.mesh.position.x = x; L1.mesh.rotation.y = a * Math.PI / 180; S.add(L1.mesh); }
const C = new T.PerspectiveCamera(30, W / H, 0.1, 100); C.position.set(0, 2.1, 8.2); C.lookAt(0, 1.3, 0); R.render(S, C); document.title = 'pret';
