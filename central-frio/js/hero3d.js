// Cena 3D do topo: refrigerador expositor de duas portas + ar-condicionado split.
// Modelos construídos em código (sem arquivos externos), com névoa fria e movimento suave no mouse.
import * as T from './three.module.min.js';

const host = document.getElementById('gl');
const hero = host.closest('.hero');
let renderer;
try {
  renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) { host.classList.add('nogl'); throw e; }
const coarse = matchMedia('(pointer:coarse)').matches;
let PR = Math.min(devicePixelRatio, coarse ? 1.2 : 1.25); renderer.setPixelRatio(PR);
// a montagem é dividida em etapas curtas para não travar a página enquanto carrega
const step = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = !coarse; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
host.appendChild(renderer.domElement);

const scene = new T.Scene();
const cam = new T.PerspectiveCamera(28, 1, 0.1, 50);

/* ---------- ambiente para reflexos (estúdio simples gerado em código) ---------- */
{
  const env = new T.Scene();
  const c = document.createElement('canvas'); c.width = 16; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#9fd2ff'); gr.addColorStop(.45, '#0b2a6b'); gr.addColorStop(1, '#020614');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const sky = new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), side: T.BackSide }));
  env.add(sky);
  const box = (x, y, z, w, h, col) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  box(-6, 5, 6, 7, 5, 0xffffff); box(7, 3, 4, 4, 7, 0xbfe4ff); box(0, 8, -2, 8, 3, 0xffffff); box(2, -1, 9, 3, 6, 0x6fb8ff);
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.03).texture;
  pm.dispose();
}

await step();
/* ---------- luzes ---------- */
scene.add(new T.HemisphereLight(0xcfe8ff, 0x050a1e, 0.55));
const key = new T.DirectionalLight(0xffffff, 2.4); key.position.set(-2.6, 4.2, 6); scene.add(key);
key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 16 });
const fill = new T.DirectionalLight(0xdfeaff, .7); fill.position.set(4, 1.5, 5); scene.add(fill);
const rim = new T.DirectionalLight(0x6fbfff, .9); rim.position.set(5, 2, -4); scene.add(rim);

/* ---------- utilidades ---------- */
const M = (o) => new T.MeshStandardMaterial(o);
const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent && parent.add(m); return m; };
const boxG = (w, h, d) => new T.BoxGeometry(w, h, d);
const rbox = (w, h, d, r = .012) => { r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001); const sh = new T.Shape(); sh.moveTo(-w / 2 + r, -h / 2 + r); sh.lineTo(w / 2 - r, -h / 2 + r); sh.lineTo(w / 2 - r, h / 2 - r); sh.lineTo(-w / 2 + r, h / 2 - r); sh.closePath(); const g = new T.ExtrudeGeometry(sh, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 4 }); g.translate(0, 0, -(d - 2 * r) / 2); return g; };
const softTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
})();

/* =====================================================================
   REFRIGERADOR EXPOSITOR
   ===================================================================== */
const fridge = new T.Group(); scene.add(fridge);
const W = 1.3, H = 2.05, D = 0.74, PL = 0.36;           // largura, altura, profundidade, rodapé
const y0 = -H / 2, top = H / 2, floorY = y0 + PL;       // base, topo, piso interno
const black = M({ color: 0x0d0e11, roughness: .34, metalness: .45 });
const blackMat = M({ color: 0x0a0a0c, roughness: .7, metalness: .2 });
const inner = M({ color: 0x15171c, roughness: .8, metalness: .1 });
const t = 0.035;
// carcaça oca
mesh(rbox(t, H - PL, D, .01), black, -W / 2 + t / 2, floorY + (H - PL) / 2, 0, fridge);
mesh(rbox(t, H - PL, D, .01), black, W / 2 - t / 2, floorY + (H - PL) / 2, 0, fridge);
mesh(rbox(W, t, D, .01), black, 0, top - t / 2, 0, fridge);
{ const ev = mesh(boxG(W - 2 * t - .08, .13, .34), blackMat, 0, top - t - .065, -.12, fridge); for (let i = 0; i < 14; i++) mesh(boxG(.012, .09, .006), inner, -W / 2 + .16 + i * ((W - .32) / 13), top - t - .065, .052, fridge); }
mesh(boxG(W - 2 * t, H - PL, t), inner, 0, floorY + (H - PL) / 2, -D / 2 + t / 2, fridge);
[-1, 1].forEach(q => mesh(boxG(.004, H - PL - .05, D - .07), inner, q * (W / 2 - t - .002), floorY + (H - PL) / 2, -.01, fridge));
mesh(boxG(W - 2 * t, t, D - t), inner, 0, floorY + t / 2, 0, fridge);
mesh(boxG(t * .9, H - PL - t, .05), black, 0, floorY + (H - PL) / 2, D / 2 - .03, fridge);      // coluna central
// rodapé com grade
mesh(rbox(W, PL - .012, D, .014), black, 0, y0 + PL / 2 - .006, 0, fridge);
mesh(boxG(W - .02, .012, D - .02), blackMat, 0, floorY - .006, 0, fridge);
mesh(boxG(W * .7, PL * .5, .05), M({ color: 0x030304, roughness: .9 }), 0, y0 + PL * .33, D / 2 - .02, fridge);
for (let i = 0; i < 7; i++) { const s = mesh(rbox(W * .7, .01, .034, .004), black, 0, y0 + PL * .12 + i * .024, D / 2 + .004, fridge); s.rotation.x = .6; }
const chrome = M({ color: 0xcfd6df, roughness: .2, metalness: 1 });
[[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => mesh(new T.CylinderGeometry(.03, .035, .05, 16), chrome, a * (W / 2 - .09), y0 - .025, b * (D / 2 - .09), fridge));

// prateleiras
const shelfY = [floorY + t, floorY + .37, floorY + .66, floorY + .93, floorY + 1.17];
shelfY.slice(1).forEach(y => { mesh(boxG(W - 2 * t, .014, D - .16), blackMat, 0, y - .007, -.02, fridge); mesh(boxG(W - 2 * t, .03, .012), black, 0, y, D / 2 - .1, fridge); });

// iluminação interna: fita de LED + luzes
const ledMat = new T.MeshBasicMaterial({ color: 0xffffff }), leds = [];
[-1, 1].forEach(s => {
  const x = s * (W / 2 - t - .012);
  for (let i = 0; i < 26; i++) leds.push({ x, y: floorY + .12 + i * .052, z: D / 2 - .09 });
});
{ const im = new T.InstancedMesh(new T.SphereGeometry(.008, 6, 4), ledMat, leds.length), o = new T.Object3D(); leds.forEach((l, i) => { o.position.set(l.x, l.y, l.z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); fridge.add(im); }
[[0, .5], [0, -.3]].forEach(([x, y]) => { const p = new T.PointLight(0xeaf6ff, 1.5, 2.4, 1.6); p.position.set(x, y, D / 2 - .08); fridge.add(p); });

await step();
/* ---------- bebidas (sem marca) ---------- */
function instanced(geo, mat, items) {
  const im = new T.InstancedMesh(geo, mat, items.length), d = new T.Object3D(), c = new T.Color();
  items.forEach((it, i) => { const j = (n) => (Math.sin((it.x * 91.7 + it.z * 37.3 + it.y * 13.1) * n) * .5) * .007; d.position.set(it.x + j(7), it.y, it.z + j(11)); d.scale.setScalar(it.s || 1); d.rotation.y = it.x * 40 + it.z * 17; d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(it.c)); });
  im.instanceColor.needsUpdate = true; fridge.add(im); return im;
}
const lathe = (pts) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 20);
const petG = lathe([[0, .006], [.012, 0], [.028, .002], [.033, .016], [.033, .05], [.0315, .058], [.033, .066], [.033, .128], [.03, .146], [.02, .172], [.014, .19], [.0125, .196], [.016, .199], [.0125, .202], [.0125, .215]]);
const glassG = lathe([[0, 0], [.027, 0], [.03, .008], [.03, .11], [.0125, .17], [.011, .225]]);
const canG = lathe([[0, .004], [.024, 0], [.031, .01], [.031, .1], [.0265, .113], [.0265, .118], [.024, .118]]);
const canTopG = new T.CylinderGeometry(.0255, .0255, .004, 20); canTopG.translate(0, .1145, 0);
const capG = new T.CylinderGeometry(.0145, .0145, .016, 14);
const bandG = new T.CylinderGeometry(.0338, .0338, .055, 20, 1, true);

const cans = [], canTops = [], pets = [], petCaps = [], petBands = [], glass = [], glassCaps = [], glassBands = [];
const colsX = (side) => { const a = [], n = 5, x0 = side * .095, dx = (W / 2 - t - .12) / (n - 1); for (let i = 0; i < n; i++)a.push(side * (.085 + i * dx * .98) + 0 * x0); return a; };
const zRows = [D / 2 - .17, D / 2 - .27, D / 2 - .37];
const CAN = [0xd9342b, 0x1f6fd6, 0x23a55a, 0xf08a24, 0xc9d1d9, 0x7b3fc4, 0xe7c531, 0x15171c, 0xe2468a, 0x19b8c2];
const PET = [[0x2a1206, 0xd9342b, 0xd9342b], [0xf28a1c, 0xf28a1c, 0xfff2d9], [0x86c232, 0x1f8a3a, 0x1f8a3a], [0x6b2fb3, 0x6b2fb3, 0xf1e6ff], [0xe9d22a, 0xe9d22a, 0x1f6fd6], [0xbfe3f5, 0x1f6fd6, 0x1f6fd6]];
let k = 0;
[-1, 1].forEach(side => {
  const xs = colsX(side);
  xs.forEach((x, i) => zRows.forEach((z, zi) => {
    // 0: garrafas PET grandes
    const p0 = PET[(i + (side > 0 ? 2 : 0)) % 3 + (side > 0 ? 0 : 0)], s0 = 1.42;
    pets.push({ x, y: shelfY[0], z, s: s0, c: p0[0] }); petCaps.push({ x, y: shelfY[0] + .222 * s0, z, s: s0, c: p0[1] }); petBands.push({ x, y: shelfY[0] + .085 * s0, z, s: s0, c: p0[2] });
    // 1: PET pequenas coloridas / garrafas de vidro
    if (side < 0) { const p = PET[3 + (i % 3)]; pets.push({ x, y: shelfY[1], z, c: p[0] }); petCaps.push({ x, y: shelfY[1] + .222, z, c: p[1] }); petBands.push({ x, y: shelfY[1] + .085, z, c: p[2] }); }
    else { const amber = i % 2 === 0; glass.push({ x, y: shelfY[1], z, c: amber ? 0x7a3d0c : 0x1d6b34 }); glassCaps.push({ x, y: shelfY[1] + .228, z, s: .88, c: amber ? 0xe0b23a : 0xc9d1d9 }); glassBands.push({ x, y: shelfY[1] + .065, z, s: .9, c: 0xf3ead6 }); }
    // 2: água / vidro
    if (side < 0) { pets.push({ x, y: shelfY[2], z, s: .95, c: 0xbfe3f5 }); petCaps.push({ x, y: shelfY[2] + .222 * .95, z, s: .95, c: 0x1f6fd6 }); petBands.push({ x, y: shelfY[2] + .085 * .95, z, s: .95, c: i % 2 ? 0x1f6fd6 : 0x23a55a }); }
    else { const p = PET[i % 3]; pets.push({ x, y: shelfY[2], z, s: .95, c: p[0] }); petCaps.push({ x, y: shelfY[2] + .222 * .95, z, s: .95, c: p[1] }); petBands.push({ x, y: shelfY[2] + .085 * .95, z, s: .95, c: p[2] }); }
    // 3: latas empilhadas
    for (let l = 0; l < 2; l++) { const c = CAN[(i + l * 3 + (side > 0 ? 5 : 0) + zi) % CAN.length]; cans.push({ x, y: shelfY[3] + l * .122, z, c, r: k++ }); canTops.push({ x, y: shelfY[3] + l * .122, z, c: 0xd8dde3 }); }
    // 4: latas
    { const c = CAN[(i * 2 + (side > 0 ? 1 : 6)) % CAN.length]; cans.push({ x, y: shelfY[4], z, c }); canTops.push({ x, y: shelfY[4], z, c: 0xd8dde3 }); }
  }));
});
instanced(canG, M({ roughness: .28, metalness: .75 }), cans);
instanced(canTopG, M({ roughness: .25, metalness: 1 }), canTops);
instanced(petG, M({ roughness: .1, metalness: .05 }), pets);
instanced(capG, M({ roughness: .5 }), petCaps);
instanced(bandG, M({ roughness: .6, side: T.DoubleSide }), petBands);
instanced(glassG, M({ roughness: .06, metalness: .05 }), glass);
instanced(capG, M({ roughness: .3, metalness: .8 }), glassCaps);
instanced(bandG, M({ roughness: .7, side: T.DoubleSide }), glassBands);

await step();
/* ---------- portas de vidro com gelo ---------- */
const noise = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const v = Math.random() * 255 | 0, r = Math.random() * 9 + 1; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, r, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1;
  for (let i = 0; i < 160; i++) { let x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * 6.28; (function br(x, y, a, l, n) { if (!n) return; const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); br(ex, ey, a + .6, l * .65, n - 1); br(ex, ey, a - .6, l * .65, n - 1); })(x, y, a, 10, 3); }
  const tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; return tx;
})();
const frostU = { g: { value: 0 }, n: { value: noise }, r: { value: new T.Vector2(1, 2.6) } };
const frostMat = new T.ShaderMaterial({
  uniforms: frostU, transparent: true, depthWrite: false,
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform float g;uniform sampler2D n;uniform vec2 r;
  void main(){vec2 p=v*r;float d=min(min(p.x,r.x-p.x),min(p.y,r.y-p.y));
   float a=texture2D(n,p*.9).r,b=texture2D(n,p*2.3+.37).r;
   float e=d+(a-.5)*.26+(b-.5)*.1;
   float f=1.-smoothstep(g*.25-.02,g+.001,e);
   float haze=g*.1*(.6+.8*a);
   float al=clamp(f*(.7+.4*b)+haze,0.,.95);
   gl_FragColor=vec4(mix(vec3(.80,.90,1.),vec3(1.),f*b),al);}`
});
const glassMat = M({ color: 0xffffff, transparent: true, opacity: .1, roughness: 0, metalness: 0, envMapIntensity: 1.8, depthWrite: false });
const streak = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 256, 300); gr.addColorStop(.18, 'rgba(255,255,255,0)'); gr.addColorStop(.3, 'rgba(255,255,255,.2)'); gr.addColorStop(.38, 'rgba(255,255,255,.04)'); gr.addColorStop(.46, 'rgba(255,255,255,.13)'); gr.addColorStop(.56, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 512); return new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending }); })();
const dW = W / 2 - .012, dH = H - PL - .02, fr = .045, dz = D / 2 + .022;
[-1, 1].forEach(s => {
  const d = new T.Group(); d.position.set(s * (dW / 2 + .004), floorY + dH / 2 + .01, dz); fridge.add(d);
  mesh(rbox(dW, fr, .042, .008), black, 0, dH / 2 - fr / 2, 0, d); mesh(rbox(dW, fr, .042, .008), black, 0, -dH / 2 + fr / 2, 0, d);
  mesh(rbox(fr, dH, .042, .008), black, -dW / 2 + fr / 2, 0, 0, d); mesh(rbox(fr, dH, .042, .008), black, dW / 2 - fr / 2, 0, 0, d);
  [1, -1].forEach(v => mesh(new T.CylinderGeometry(.012, .012, .035, 12), chrome, s * (dW / 2 - .012), v * (dH / 2 + .012), .0, d));
  { const g2 = dW - 2 * fr, h2 = dH - 2 * fr, gk = M({ color: 0x24262b, roughness: .9 }); mesh(boxG(g2, .008, .01), gk, 0, h2 / 2 - .004, .016, d); mesh(boxG(g2, .008, .01), gk, 0, -h2 / 2 + .004, .016, d); mesh(boxG(.008, h2, .01), gk, -g2 / 2 + .004, 0, .016, d); mesh(boxG(.008, h2, .01), gk, g2 / 2 - .004, 0, .016, d); }
  const gw = dW - 2 * fr, gh = dH - 2 * fr;
  mesh(new T.PlaneGeometry(gw, .17), M({ color: 0x1a1d24, roughness: .5, metalness: .3 }), 0, gh / 2 - .085, -.012, d);   // faixa superior
  const gl = mesh(new T.PlaneGeometry(gw, gh), glassMat, 0, 0, .004, d); gl.renderOrder = 2;
  const st = mesh(new T.PlaneGeometry(gw, gh), streak, 0, 0, .006, d); st.renderOrder = 2;
  const f = mesh(new T.PlaneGeometry(gw, gh), frostMat, 0, 0, .008, d); f.renderOrder = 3;
  mesh(rbox(.024, .36, .03, .008), black, -s * (dW / 2 - fr * .5), 0, .05, d); [1, -1].forEach(v => mesh(boxG(.018, .02, .03), black, -s * (dW / 2 - fr * .5), v * .15, .03, d));                                         // puxador
});
// sombra de contato
{ const sh = mesh(new T.PlaneGeometry(2.4, 1.7), new T.MeshBasicMaterial({ map: softTex, color: 0x000000, transparent: true, opacity: .6, depthWrite: false }), 0, y0 - .05, 0, fridge); sh.rotation.x = -Math.PI / 2;
  const fl = mesh(new T.PlaneGeometry(9, 9), new T.ShadowMaterial({ opacity: .2 }), 0, y0 - .052, 0, fridge); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; fl.userData.noCast = true; }

/* =====================================================================
   AR-CONDICIONADO SPLIT (genérico, branco)
   ===================================================================== */
await step();
const ac = new T.Group(); scene.add(ac);
const AW = 1.12, AH = .34, AD = .25;
const white = M({ color: 0xf1f2f4, roughness: .4, metalness: 0 });
{
  const s = new T.Shape();
  s.moveTo(0, .035); s.lineTo(0, AH); s.lineTo(AD * .55, AH); s.quadraticCurveTo(AD, AH, AD, AH * .72);
  s.lineTo(AD, AH * .34); s.quadraticCurveTo(AD * .98, .03, AD * .62, 0); s.lineTo(.03, 0); s.quadraticCurveTo(0, 0, 0, .035);
  const g = new T.ExtrudeGeometry(s, { depth: AW, bevelEnabled: true, bevelSize: .016, bevelThickness: .016, bevelSegments: 6, curveSegments: 28 });
  g.rotateY(-Math.PI / 2); g.translate(AW / 2, -AH / 2, -AD / 2);
  mesh(g, white, 0, 0, 0, ac);
  const dark = M({ color: 0x1b1f27, roughness: .7 });
  const vent = mesh(boxG(AW * .88, .04, .07), M({ color: 0x08090c, roughness: .95 }), 0, -AH / 2 + .034, AD / 2 - .06, ac); vent.rotation.x = .75;
  for (let i = 0; i < 15; i++) { const v = mesh(boxG(.004, .03, .04), M({ color: 0x9aa1ab, roughness: .6 }), -AW * .42 + i * (AW * .84 / 14), -AH / 2 + .03, AD / 2 - .05, ac); v.rotation.x = .75; }
  const seam = M({ color: 0x9aa0a9, roughness: .7 });
  [-1, 1].forEach(q => mesh(boxG(.0025, AH * .52, .003), seam, q * AW * .455, .035, AD / 2 + .0125, ac));
  mesh(boxG(AW * .91, .0025, .003), seam, 0, AH / 2 - .055, AD / 2 - .012, ac);      // saída de ar
  for (let i = 0; i < 9; i++) mesh(boxG(AW * .8, .004, .012), dark, 0, AH / 2 + .013, -AD / 2 + .03 + i * .014, ac);   // entrada superior
  mesh(boxG(AW * .98, .003, .004), M({ color: 0xc3c9d2, roughness: .5 }), 0, -AH / 2 + .135, AD / 2 + .011, ac);       // friso
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = 'rgba(255,255,255,.92)'; x.font = '300 44px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('18°', 64, 34);
  mesh(new T.PlaneGeometry(.09, .045), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true }), AW / 2 - .16, -.02, AD / 2 + .014, ac);
  mesh(new T.SphereGeometry(.006, 10, 8), new T.MeshBasicMaterial({ color: 0x3dff8a }), AW / 2 - .07, -.02, AD / 2 + .012, ac);
}
const louver = new T.Group(); louver.position.set(0, -AH / 2 + .03, AD / 2 - .07); ac.add(louver);
mesh(rbox(AW * .87, .007, .08, .003), white, 0, 0, .035, louver);

[fridge, ac].forEach(g => g.traverse(o => { if (o.isMesh && !o.material.transparent && !o.userData.noCast && !o.material.isMeshBasicMaterial) { o.castShadow = true; o.receiveShadow = true; } }));

await step();
/* ---------- névoa fria ---------- */
function fog(parent, n, spawn, color = 0xe6f4ff) {
  const ps = [];
  for (let i = 0; i < n; i++) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: softTex, color, transparent: true, opacity: 0, depthWrite: false }));
    parent.add(s); const p = { s, age: 0, life: 1, v: new T.Vector3(), k: 1, o: 1 }; spawn(p); p.age = Math.random() * p.life; ps.push(p);
  }
  return (dt) => ps.forEach(p => {
    p.age += dt; if (p.age > p.life) { spawn(p); p.age = 0; }
    const u = p.age / p.life; p.s.position.addScaledVector(p.v, dt);
    if (p.floor !== undefined && p.s.position.y < p.floor) { p.s.position.y = p.floor; p.v.y = 0; p.v.x *= 1.004; }
    const sc = p.k * (.35 + u * 1.5); p.s.scale.set(sc, sc, 1);
    p.s.material.opacity = p.o * Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 1.4;
  });
}
const R = (a, b) => a + Math.random() * (b - a);
const fogAC = fog(ac, 14, p => { p.s.position.set(R(-AW * .4, AW * .4), -AH / 2 + .01, AD / 2 - .02); p.v.set(R(-.03, .03), R(-.34, -.2), R(.1, .2)); p.life = R(2.2, 3.6); p.k = R(.22, .36); p.o = R(.1, .2); });
const fogFr = fog(fridge, 18, p => {
  const topSeam = false;
  p.s.position.set(R(-W * .46, W * .46), topSeam ? top - .08 : floorY + R(-.02, .1), D / 2 + .05);
  p.v.set(R(-.07, .07), topSeam ? R(-.2, -.1) : R(-.16, -.07), R(.05, .16)); p.life = R(3.5, 6); p.k = R(.3, .52); p.o = R(.08, .17); p.floor = y0 + .04;
});

/* ---------- enquadramento ---------- */
const BASE = { fy: -.52, ay: .42 };
function layout() {
  const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); cam.aspect = w / h;
  // composição fixa: o palco tem sempre a mesma proporção (4:5), então nada muda de lugar entre telas
  fridge.position.x = .28; ac.position.set(-.3, 1.06, -.2); ac.scale.setScalar(.8);
  const tan = Math.tan(T.MathUtils.degToRad(cam.fov / 2)), halfH = 1.5, halfW = 1.2;
  cam.position.set(.05, -.02, Math.max(halfH / tan, halfW / (tan * cam.aspect))); cam.lookAt(.05, -.02, 0); cam.updateProjectionMatrix();
  const vit = host.parentNode; vit.style.setProperty('--k', Math.max(.62, Math.min(1.15, vit.clientWidth / 520)).toFixed(3));
}
fridge.position.y = -.12;
layout(); new ResizeObserver(layout).observe(host);

/* ---------- interação: movimento suave com o mouse ---------- */
let mx = 0, my = 0, tx = 0, ty = 0;
let lastMove = -1e9;
hero.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; lastMove = performance.now(); const r = hero.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width) * 2 - 1; ty = ((e.clientY - r.top) / r.height) * 2 - 1; });
hero.addEventListener('pointerleave', () => { tx = ty = 0; });

let visible = false, running = false, last = performance.now(), time = 0, frames = 0, slow = 0, tier = 0;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
function start() { if (running || !visible || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(tick); }
function tick(now) {
  if (!visible || document.hidden) { running = false; return; }
  // em repouso (ou no celular) roda a 30 quadros por segundo; com o mouse em movimento, a 60
  const minDt = (coarse || now - lastMove > 1400) ? 1 / 31 : 0, raw = (now - last) / 1000;
  if (raw < minDt - .003) { requestAnimationFrame(tick); return; }
  const dt = Math.min(.05, raw); last = now; time += dt;
  if (renderer.shadowMap.enabled && (frames % 3 === 0 || minDt === 0)) renderer.shadowMap.needsUpdate = true;
  // qualidade adaptativa: se o aparelho não acompanha, reduz resolução e depois desliga sombras
  if (++frames > 20 && frames < 400) { if (raw > Math.max(minDt, 1 / 60) + .016) slow++; if (slow > 25 && tier < 2) { slow = 0; tier++; if (tier === 1) { PR = Math.min(PR, 1); renderer.setPixelRatio(PR); layout(); } else { renderer.shadowMap.enabled = false; key.castShadow = false; scene.traverse(o => o.material && (o.material.needsUpdate = true)); } } }
  const kf = 1 - Math.exp(-dt * 4.5); mx += (tx - mx) * kf; my += (ty - my) * kf;
  fridge.rotation.y = BASE.fy + mx * .42 + Math.sin(time * .45) * .035;
  fridge.rotation.x = my * .07;
  fridge.position.y = -.12 + Math.sin(time * .9) * .012;
  ac.rotation.y = BASE.ay + mx * .09 + Math.sin(time * .4 + 1) * .008;
  ac.rotation.x = .08 + my * .025;
  louver.rotation.x = .55 + Math.sin(time * .5) * .16;
  frostU.g.value = Math.min(.26, time * .026) * (.94 + .06 * Math.sin(time * .6));   // o gelo avança das bordas para o centro
  fogAC(dt); fogFr(dt);
  renderer.render(scene, cam);
  if (still) { running = false; return; }
  requestAnimationFrame(tick);
}
new IntersectionObserver(es => { visible = es[0].isIntersecting; start(); }).observe(host);
document.addEventListener('visibilitychange', start);
// compila os shaders sem travar a página e só então mostra a cena
(renderer.compileAsync ? renderer.compileAsync(scene, cam) : Promise.resolve()).then(() => { host.classList.add('ready'); start(); });
