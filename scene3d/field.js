// The living field, rendered like film: physically based light and materials, a sky that lights the scene,
// see-through leaves, soft shadows, sun shafts, bloom and a colour grade. Everything is driven by the farm's
// data: crop, stage, soil, weather and the local time. Build with: npm run build (see scene3d/README.md).
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { LEAF, burlap, knit, plaid, plaster, roofTiles, seeded, strawWeave, tex, wood } from "./textures.js";
import { GRADE, NOISE, RAYS, SKY_FRAG, SKY_VERT, groundMaterial } from "./shaders.js";

const SOIL = { // sunlit crumb, shaded crumb, deep soil
  "Black (clay)": ["#5a4636", "#33261d", "#1f1610"], "Clay loam": ["#7a5a3f", "#4a3424", "#2c1e14"], "Loam": ["#8b6644", "#553b27", "#332217"],
  "Red (laterite)": ["#a4512f", "#6b2d19", "#431a0e"], "Sandy": ["#cba873", "#93703f", "#5f4526"], "Not sure": ["#8b6644", "#553b27", "#332217"],
};
// zenith, horizon, glow round the sun, sunlight, sun height (degrees), light, sky light, mist, cloud cover, exposure, shafts, warmth
const LOOK = {
  day:    { zen: "#0d52b4", hor: "#93c4e6", glow: "#ffdc9e", sun: "#ffe2b4", elev: 24, key: 5.4, amb: 1.05, fog: 0.0062, cov: 0.4, lit: "#fff6e8", shade: "#8aa2c2", exp: 1.08, ray: 0.16, warm: 0.5 },
  golden: { zen: "#39629f", hor: "#f6bf90", glow: "#ff8a45", sun: "#ffad6e", elev: 8, key: 5.8, amb: 0.95, fog: 0.0095, cov: 0.5, lit: "#ffcba0", shade: "#7f6f92", exp: 0.94, ray: 0.34, warm: 0.4 },
  night:  { zen: "#0a1a40", hor: "#31527f", glow: "#b9cdf5", sun: "#a9c4ff", elev: 17, key: 2.0, amb: 0.85, fog: 0.013, cov: 0.42, lit: "#5f7cab", shade: "#14203d", exp: 1.25, ray: 0.12, warm: -0.5 },
  rain:   { zen: "#4f6272", hor: "#a9b6ba", glow: "#c3ced2", sun: "#d5dfe4", elev: 42, key: 1.6, amb: 1.0, fog: 0.015, cov: 0.95, lit: "#b4bec4", shade: "#57646e", exp: 1.0, ray: 0, warm: -0.25 },
  cloud:  { zen: "#4a7fae", hor: "#bcd0d8", glow: "#fbe9c8", sun: "#fff0d4", elev: 28, key: 3.6, amb: 0.95, fog: 0.009, cov: 0.66, lit: "#eef0ee", shade: "#8494a1", exp: 0.96, ray: 0.15, warm: 0.1 },
  snow:   { zen: "#6f9bc4", hor: "#dfe7ec", glow: "#ffedd0", sun: "#ffe6c4", elev: 15, key: 3.1, amb: 0.95, fog: 0.016, cov: 0.62, lit: "#fbf6ef", shade: "#93a6bb", exp: 0.84, ray: 0.2, warm: 0.05 },
  hot:    { zen: "#5d8fb5", hor: "#ffd9a0", glow: "#ffc76a", sun: "#ffdca0", elev: 22, key: 5.6, amb: 0.8, fog: 0.017, cov: 0.22, lit: "#fff0d2", shade: "#b79f86", exp: 0.94, ray: 0.45, warm: 0.75 },
};
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h);
const FRONT = 3, ROW = 0.95;

export function createFieldScene(host, canvas, onPoke, base = "") {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = Math.min(innerWidth, innerHeight) < 600;
  let tier = small ? 1 : 2; // 2 full film look, 1 phone, 0 slow machines
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 2, 0.1, 420);
  scene.fog = new THREE.FogExp2("#bcd7e8", 0.01);
  const st = { wind: 8, hour: 12, kind: "day", wet: 0, soil: "Loam", frozen: false, country: "IN", crop: "", stage: "", temp: 20 };
  const U = { uT: { value: 0 }, uWind: { value: 0.1 }, uSunV: { value: V(0, 0, 1) }, uSunC: { value: C("#fff") } };
  // photographs (Poly Haven, CC0); the scene draws without them and improves when they arrive
  const uTex = { value: 0 }, mgr = new THREE.LoadingManager(() => { uTex.value = 1; wake(); }), loader = new THREE.TextureLoader(mgr), shots = {};
  const shot = (n, { rx = 1, ry = rx, srgb = true, turn = 0, mirror = false } = {}) => { const k = n + rx + ry + turn + srgb; if (shots[k]) return shots[k]; const t = loader.load(base + "photo/" + n + ".jpg"); t.wrapS = t.wrapT = mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; t.repeat.set(rx, ry); t.rotation = turn; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (shots[k] = t); };
  U.photo = { uTex, tSoil: { value: shot("soil") }, tCrack: { value: shot("cracked") }, tSnow: { value: shot("snow") }, tGrass: { value: shot("grass") } };
  let rnd = seeded(7), look = 2.5;

  // ---------- small noise for shaping geometry
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (h2(i, j) * (1 - f) + h2(i + 1, j) * f) * (1 - g) + (h2(i, j + 1) * (1 - f) + h2(i + 1, j + 1) * f) * g; };
  const fbm = (x, y, n = 4) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * vn(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; } return s; };

  // ---------- geometry helpers
  const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
  function shade(g, fn) { // per-vertex light, used as baked occlusion
    const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const v = fn(p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v; }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g;
  }
  function tint(g, hex, vary = 0.06) { const p = g.attributes.position, c = new Float32Array(p.count * 3), a = C(hex), t = new THREE.Color(); for (let i = 0; i < p.count; i++) { t.copy(a).multiplyScalar(1 + (h2(p.getX(i) * 9, p.getY(i) * 7) - 0.5) * vary * 2); t.toArray(c, i * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; }
  function card(w, l, bend = 0, segs = 4, droop = 0) { // a leaf card that grows up +y and curls forward
    const g = new THREE.PlaneGeometry(w, l, 2, segs); g.translate(0, l / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / l, x = p.getX(i); p.setXYZ(i, x, l * (t - droop * t * t * 0.62), bend * l * t * t + Math.abs(x) * -0.18); }
    return g;
  }
  const merged = (list) => { const g = mergeGeometries(list.map((x) => (x.index ? x.toNonIndexed() : x)), false); list.forEach((x) => x.dispose()); return g; };
  function puff(g, cy, flat = 1) { // round the normals so foliage shades like a volume, not like paper
    const p = g.attributes.position, n = g.attributes.normal, v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) { v.set(p.getX(i), (p.getY(i) - cy) * flat + 0.35, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    return g;
  }

  // ---------- materials
  const WIND = `#include <begin_vertex>
    #ifdef USE_INSTANCING
    { float hh = max(0.0, position.y); vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
      float gust = sin(uT * 1.1 + ip.x * 0.28 + ip.z * 0.22) * 0.6 + sin(uT * 2.7 + ip.x * 0.9) * 0.3 + sin(uT * 7.0 + ip.x * 4.0 + position.y * 5.0) * 0.07;
      transformed.x += gust * hh * hh * uWind; transformed.z += gust * hh * hh * uWind * 0.4; }
    #endif`;
  function foliage(t, { rough = 0.9, trans = 1, color = "#ffffff", wind = true, cut = 0.4 } = {}) {
    const m = new THREE.MeshStandardMaterial({ map: t.map, alphaMap: t.alphaMap, alphaTest: cut, side: THREE.DoubleSide, roughness: rough, vertexColors: true, color, envMapIntensity: 0.75 });
    m.alphaToCoverage = tier > 1;
    m.onBeforeCompile = (sh) => {
      const { photo, ...W } = U; Object.assign(sh.uniforms, W, { uTrans: { value: trans } });
      if (wind) sh.vertexShader = "uniform float uT, uWind;\n" + sh.vertexShader.replace("#include <begin_vertex>", WIND);
      sh.fragmentShader = "uniform vec3 uSunV, uSunC; uniform float uTrans;\n" + sh.fragmentShader
        .replace("#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;")
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
          { vec3 vv = normalize(vViewPosition); float thru = pow(saturate(dot(-vv, uSunV) * 0.5 + 0.5), 5.0), back = saturate(0.35 - dot(normal, uSunV) * 0.65);
            float lum = dot(vColor, vec3(0.333));
            reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.95, 1.15, 0.3) * uSunC * (thru * 0.11 + back * 0.03) * uTrans * lum * lum; }`);
    };
    return m;
  }
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const stemMat = std({ vertexColors: true, roughness: 0.75 });
  stemMat.onBeforeCompile = (sh) => { const { photo, ...W } = U; Object.assign(sh.uniforms, W); sh.vertexShader = "uniform float uT, uWind;\n" + sh.vertexShader.replace("#include <begin_vertex>", WIND); };
  const T = {}; const once = (k, f) => T[k] || (T[k] = f());
  const add = (g, m, parent, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
  function wipe(g) { [...g.children].forEach((c) => { g.remove(c); c.traverse((o) => { o.geometry?.dispose(); o.isInstancedMesh && o.dispose(); }); }); }

  // ---------- sky and light
  const skyU = { uZen: { value: C("#000") }, uHor: { value: C("#000") }, uGlow: { value: C("#000") }, uLit: { value: C("#000") }, uShade: { value: C("#000") }, uGround: { value: C("#3a2f22") }, uSun: { value: V(0, 1, 0) }, uCov: { value: 0.5 }, uT: U.uT, uNight: { value: 0 }, uDisc: { value: 1 }, uOct: { value: small ? 4 : 6 }, uPhotoD: { value: shot("sky-day", { mirror: true }) }, uPhotoG: { value: shot("sky-golden", { mirror: true }) }, uMixD: { value: 0 }, uMixG: { value: 0 } };
  const skyMat = new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VERT, fragmentShader: NOISE + SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 32), skyMat); dome.frustumCulled = false; scene.add(dome);
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), new THREE.ShaderMaterial({ uniforms: { ...skyU, uDisc: { value: 0 }, uOct: { value: 3 } }, vertexShader: SKY_VERT, fragmentShader: NOISE + SKY_FRAG, side: THREE.BackSide })));
  const pmrem = new THREE.PMREMGenerator(R); let envRT = null, envAge = 9;
  const sun = new THREE.DirectionalLight("#fff", 4); sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 12, bottom: -12, near: 1, far: 70 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.radius = 5;
  const fill = new THREE.DirectionalLight("#ffe3c2", 0.5), lamp = new THREE.PointLight("#ffa347", 0, 9, 1.7), hearth = new THREE.PointLight("#ff9a3c", 0, 13, 1.6);
  fill.position.set(-5, 5, 12); scene.add(sun, sun.target, fill, lamp, hearth);

  // ---------- ground
  const groundY = (x, z) => (FRONT - z) * 0.04 + Math.sin(x * 0.16 + z * 0.12) * 0.13 * Math.min(1, (FRONT - z) / 6) + 0.085 * Math.cos((x / ROW) * Math.PI * 2) * Math.max(0, 1 - (FRONT - z) / 26);
  const clod = (x, z) => (fbm(x * 2.6, z * 2.6, 4) - 0.47) * 0.16 + (fbm(x * 8, z * 8, 2) - 0.37) * 0.05;
  const ground = groundMaterial(U, "top"), face = groundMaterial(U, "face"), land = groundMaterial(U, "land");
  {
    const g = new THREE.PlaneGeometry(64, 25, small ? 420 : 760, small ? 110 : 200); g.rotateX(-Math.PI / 2); g.translate(0, 0, FRONT - 12.5);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundY(x, z) + clod(x, z) * Math.max(0.15, 1 - (FRONT - z) / 20)); }
    g.computeVertexNormals(); add(g, ground, scene, false);
    const f = new THREE.PlaneGeometry(64, 3.4, 760, 26); f.translate(0, -1.7, FRONT);
    const q = f.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), t = Math.max(0, 1 + y / 0.7), top = groundY(x, FRONT) + clod(x, FRONT); q.setXYZ(i, x, y + top * t, FRONT + (fbm(x * 3, y * 4) - 0.5) * 0.22 * Math.min(1, -y * 5) - t * t * 0.02); }
    f.computeVertexNormals(); add(f, face, scene, false);
  }
  const far = new THREE.Group(); scene.add(far);
  function hillY(x, z) { const d = Math.max(0, -z - 24), k = { CA: 0.16, IN: 0.72, GH: 0.6, KE: 1.15 }[st.country] ?? 0.7; return 0.92 + Math.min(1, d / 70) * (fbm(x * 0.017 + 3, z * 0.02 + 8, 5) - 0.24) * 30 * k * Math.min(1, d / 34) + (fbm(x * 0.2, z * 0.2, 2) - 0.4) * 0.35; }
  function buildLand() {
    wipe(far); rnd = seeded(st.seed || 11);
    const g = new THREE.PlaneGeometry(340, 160, 170, 100); g.rotateX(-Math.PI / 2); g.translate(0, 0, -100);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hillY(p.getX(i), p.getZ(i)) - 0.03); g.computeVertexNormals(); add(g, land, far, false);
    buildTrees(); buildHouse(); buildGrass();
  }

  // ---------- trees
  function makeTree(kind, seed, cards) {
    const r = seeded(seed), W = [], L = [], c = V(0, 0, 0), lobes = [];
    const limb = (a, b, r0, r1) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 7, 3); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); g.translate(a.x, a.y, a.z); W.push(g); };
    if (kind === "palm") {
      let a = V(0, 0, 0); const lean = (r() - 0.5) * 0.5; for (let i = 0; i < 7; i++) { const b = V(lean * Math.pow((i + 1) / 7, 2) * 1.6, (i + 1) * 0.62, 0); limb(a, b, 0.17 - i * 0.012, 0.16 - i * 0.012); a = b; }
      for (let i = 0; i < 22; i++) { const g = card(0.62, 2.5, 0.42, 7, 0.75 + r() * 0.5); g.applyMatrix4(M4(a.x, a.y - 0.05, a.z, 0, i * 2.4, 0).multiply(M4(0, 0, 0, 0.35 + (i / 22) * 1.15, 0, 0))); L.push(g); }
      c.copy(a);
    } else if (kind === "conifer") {
      limb(V(0, 0, 0), V(0, 4.5, 0), 0.17, 0.02);
      for (let t = 0; t < 17; t++) { const y = 0.45 + t * 0.265, rad = (1 - t / 18) * 1.6, n = 10; for (let i = 0; i < n; i++) { const g = card(rad * 1.15, rad * 1.15, -0.1, 3, 0.05); g.applyMatrix4(M4(0, y + r() * 0.15, 0, 0, i * 0.698 + t * 0.4 + r() * 0.3, 0).multiply(M4(0, 0, 0, 1.38 + r() * 0.3, 0, (r() - 0.5) * 0.4))); L.push(g); } }
      c.set(0, 2.2, 0);
    } else {
      const ac = kind === "acacia", top = ac ? 2.7 : 1.5, n = ac ? 7 : 6; limb(V(0, 0, 0), V(0.06, top * 0.62, 0), 0.22, 0.16);
      for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), d = ac ? 0.6 + (i / n) * 1.7 : 0.5 + r() * 0.75, b = V(Math.cos(a) * d, ac ? top + 0.5 + r() * 0.35 : top + 0.35 + r() * 1.5, Math.sin(a) * d); limb(V(0.06, top * 0.6, 0), b, 0.11, 0.03); lobes.push([b, ac ? 0.95 : 0.82 + r() * 0.3]); }
      if (!ac) lobes.push([V(0, top + 1.9, 0), 0.85]); c.set(0, ac ? top : top + 0.8, 0);
      for (let i = 0; i < cards; i++) { const [b, s] = lobes[i % lobes.length], u = r() * 2 - 1, a = r() * 6.28, q = Math.sqrt(1 - u * u), rr = s * Math.pow(r(), 0.35), v = V(Math.cos(a) * q * rr, u * rr * (ac ? 0.26 : 0.85), Math.sin(a) * q * rr).add(b); const g = new THREE.PlaneGeometry(0.86, 0.86); g.applyMatrix4(M4(v.x, v.y, v.z, r() * 6.28, r() * 6.28, r() * 6.28, 0.75 + r() * 0.5)); L.push(g); }
    }
    const leaf = merged(L); puff(leaf, c.y, 0.9);
    shade(leaf, (x, y, z) => { const d = Math.hypot(x - c.x, (y - c.y) * 0.9, z - c.z); return Math.min(1, 0.22 + d * 0.36 + Math.max(0, y - c.y) * 0.16); });
    return { leaf, wood: merged(W) };
  }
  function scatter(geo, mat, spots, parent, { cast = false, vary = 0.12, hue = 0.02 } = {}) {
    const im = new THREE.InstancedMesh(geo, mat, spots.length), t = new THREE.Color();
    spots.forEach(([x, y, z, s, ry, rx = 0, rz = 0], i) => { im.setMatrixAt(i, M4(x, y, z, rx, ry, rz, s)); if (vary) im.setColorAt(i, t.setHSL(0.17 + (rnd() - 0.5) * hue, 0.12, 0.5).multiplyScalar(2 * (1 - vary + rnd() * vary * 2) * 0.95)); });
    im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im;
  }
  const houseX = () => (cam.aspect < 1 ? -halfW(-17) * 0.42 : halfW(-17) * 0.12);
  function buildTrees() {
    const kind = { GH: "palm", CA: "conifer", KE: "acacia" }[st.country] || "round", snow = st.white;
    const mat = kind === "palm" ? once("palm", () => foliage(LEAF.frond(), { trans: 0.8 })) : kind === "conifer" ? once("con" + snow, () => foliage(LEAF.needles(snow), { trans: 0.08, color: snow ? "#c9d4da" : "#ffffff" })) : kind === "acacia" ? once("aca", () => foliage(LEAF.cluster([86, 30, 24], 190))) : once("tree", () => foliage(LEAF.cluster()));
    const bark = once("bark", () => std({ map: shot("bark", { rx: 1, ry: 2 }), bumpMap: shot("bark", { rx: 1, ry: 2 }), bumpScale: 4, roughness: 0.95, color: "#b7a894" }));
    const second = kind === "palm" ? makeTree("round", 5, 160) : null, secondMat = second && once("tree", () => foliage(LEAF.cluster()));
    const hx = houseX(), near = [], mid = [];
    for (let i = 0; i < 26; i++) { const z = -22 - rnd() * 13, x = (rnd() - 0.5) * 70; if (Math.abs(x - hx) < 3.6) continue; near.push([x, hillY(x, z) - 0.1, z, (kind === "conifer" ? 0.85 : 0.95) + rnd() * 0.6, rnd() * 6.28]); }
    for (const x of [hx - 4.4, hx + 4.7]) near.push([x, 0.75, -19.5, 1.35, rnd() * 6.28]);
    for (let i = 0; i < (small ? 70 : 150); i++) { const z = -40 - rnd() * 55, x = (rnd() - 0.5) * (70 + -z * 1.3); if (fbm(x * 0.05, z * 0.05) < 0.42) continue; mid.push([x, hillY(x, z) - 0.2, z, 1 + rnd() * 0.8, rnd() * 6.28]); }
    for (let k = 0; k < 3; k++) { const t = makeTree(kind, 40 + k * 7, small ? 130 : 230), s = near.filter((_, i) => i % 3 === k); scatter(t.leaf, mat, s, far); scatter(t.wood, bark, s, far, { vary: 0 }); }
    const lo = makeTree(second ? "round" : kind, 90, 70); scatter(lo.leaf, second ? secondMat : mat, mid, far, { vary: 0.22, hue: 0.06 });
    if (second) { const s = []; for (let i = 0; i < 9; i++) { const z = -24 - rnd() * 14, x = (rnd() - 0.5) * 66; if (Math.abs(x - hx) > 4) s.push([x, hillY(x, z) - 0.1, z, 1 + rnd() * 0.6, rnd() * 6]); } scatter(second.leaf, secondMat, s, far); scatter(second.wood, bark, s, far, { vary: 0 }); }
  }
  function buildGrass() { // a rough verge where the field ends
    const dry = st.white ? [48, 22, 46] : st.country === "KE" || st.country === "GH" ? [62, 36, 38] : [80, 36, 32], m = once("grass" + dry, () => foliage(LEAF.grass(dry), { trans: 0.9, rough: 0.75 }));
    const g = merged([0, 1.05, 2.1].map((a) => card(0.9, 0.8, 0.12, 3).applyMatrix4(M4(0, -0.05, 0, 0, a, 0)))); puff(g, 0, 1); shade(g, (x, y) => 0.32 + Math.min(0.68, y * 1.1));
    const s = []; for (let i = 0; i < (small ? 350 : 900); i++) { const z = -20.2 - Math.pow(rnd(), 2) * 18, x = (rnd() - 0.5) * 72; s.push([x, hillY(x, z) - 0.08, z, 0.6 + rnd() * 0.8, rnd() * 6.28]); } scatter(g, m, s, far, { vary: 0.25, hue: 0.09 });
  }

  // ---------- the farmhouse
  const windows = [];
  function buildHouse() {
    windows.length = 0; const H = new THREE.Group(), box = (w, h, d, m, x, y, z, p = H) => { const o = add(new THREE.BoxGeometry(w, h, d), m, p); o.position.set(x, y, z); return o; };
    const timber = once("timber", () => std({ map: shot("planks", { turn: Math.PI / 2 }), bumpMap: shot("planks", { turn: Math.PI / 2 }), bumpScale: 2 })), pane = std({ color: "#1a1d22", roughness: 0.15, emissive: "#ff9d42", emissiveIntensity: 0 });
    const window_ = (x, y, z, w = 0.5, h = 0.55) => { const o = box(w, h, 0.05, pane, x, y, z); windows.push(o); box(w + 0.14, 0.07, 0.12, timber, x, y - h / 2, z + 0.02); box(w + 0.14, 0.07, 0.1, timber, x, y + h / 2, z + 0.02); for (const s of [-1, 1]) box(0.07, h + 0.1, 0.1, timber, x + (s * (w + 0.07)) / 2, y, z + 0.02); box(0.035, h, 0.08, timber, x, y, z + 0.01); };
    const door = (x, z, hex, h = 1.15) => { box(0.66, h, 0.06, std({ ...wood(30), color: hex }), x, h / 2 + 0.12, z); box(0.8, 0.08, 0.14, timber, x, h + 0.16, z); for (const s of [-1, 1]) box(0.07, h, 0.12, timber, x + s * 0.37, h / 2 + 0.12, z); };
    const roof = (w, d, rise, m, y, over = 0.4) => { const W = w + over * 2, D = d / 2 + over, len = Math.hypot(D, rise); for (const s of [-1, 1]) { const o = box(W, 0.09, len, m, 0, y + rise / 2, (s * D) / 2); o.rotation.x = s * Math.atan2(rise, D); } const t = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise * 0.82)]); return t; };
    const gable = (w, shape, y, m) => { const g = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }); g.rotateY(Math.PI / 2); const o = add(g, m, H); o.position.set(-w / 2, y, 0); };
    if (st.country === "GH") {
      const mud = std({ map: shot("plaster", { rx: 3, ry: 1 }), bumpMap: shot("plaster", { rx: 3, ry: 1 }), bumpScale: 3, color: "#f2b98a" }), th = once("thatch", () => std({ map: shot("thatch", { rx: 6, ry: 1.4 }), bumpMap: shot("thatch", { rx: 6, ry: 1.4 }), bumpScale: 6, color: new THREE.Color(3.4, 2.35, 1.25) }));
      const hut = (x, z, r, h) => { const o = add(new THREE.CylinderGeometry(r, r * 1.04, h, 40), mud, H); o.position.set(x, h / 2, z); for (let k = 0; k < 2; k++) { const c = add(new THREE.ConeGeometry(r * (1.5 - k * 0.1), h * (0.92 - k * 0.06), 64, 6, true), th, H); c.position.set(x, h + h * (0.36 + k * 0.05), z); c.geometry.attributes.position.array.forEach((_, i, a) => { if (i % 3 !== 1) a[i] *= 1 + (h2(i, k) - 0.5) * 0.06; else a[i] += (h2(i, k + 3) - 0.5) * 0.07; }); c.geometry.computeVertexNormals(); c.material.side = THREE.DoubleSide; } };
      hut(0, 0, 1.3, 1.5); hut(2.7, -0.6, 0.85, 1.15); box(0.62, 1.12, 0.1, std({ color: "#1a0f08" }), 0, 0.56, 1.29); hut(-2.6, -1.2, 0.95, 1.2);
    } else if (st.country === "CA") {
      const boards = std({ map: shot("planks", { rx: 1.6, ry: 1.2, turn: Math.PI / 2 }), bumpMap: shot("planks", { rx: 1.6, ry: 1.2, turn: Math.PI / 2 }), color: new THREE.Color(3.1, 0.62, 0.5), bumpScale: 3 }); const snow = std({ color: "#eef4f8", roughness: 0.7 }), dark = std({ color: "#50565c", metalness: 0.5, roughness: 0.5 });
      box(3.2, 1.9, 2.6, boards, 0, 0.95, 0); gable(3.2, roof(3.2, 2.6, 1.25, st.white ? snow : dark, 1.86), 1.86, boards); const white = std({ color: "#e9e4da" }); for (const s of [-1, 1]) { box(0.62, 1.4, 0.06, boards, s * 0.34, 0.72, 1.32); box(0.06, 1.4, 0.08, white, s * 0.66, 0.72, 1.34); box(0.64, 0.06, 0.08, white, s * 0.34, 1.4, 1.34); const x = box(0.05, 1.5, 0.07, white, s * 0.34, 0.72, 1.35); x.rotation.z = s * 0.4; } window_(-1.15, 1.25, 1.31, 0.36, 0.36); window_(1.15, 1.25, 1.31, 0.36, 0.36);
      const steel = std({ color: "#b9c1c6", metalness: 0.75, roughness: 0.38 }); const silo = add(new THREE.CylinderGeometry(0.72, 0.72, 3.1, 40, 18), steel, H); silo.position.set(2.9, 1.55, -0.4); const p = silo.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getY(i) * 34) * 0.012; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } silo.geometry.computeVertexNormals(); const cap = add(new THREE.ConeGeometry(0.8, 0.6, 40), st.white ? snow : steel, H); cap.position.set(2.9, 3.4, -0.4);
    } else {
      const ke = st.country === "KE", wall = std({ ...plaster(ke ? "#c9ab7c" : "#e6d6b6"), bumpMap: shot("plaster"), bumpScale: 2 }), top = ke ? std({ map: shot("iron", { rx: 3, ry: 2 }), bumpMap: shot("iron", { rx: 3, ry: 2 }), metalness: 0.5, roughness: 0.5, bumpScale: 6, color: new THREE.Color(2.4, 2.5, 2.6) }) : std({ map: shot("tiles", { rx: 2.2, ry: 1.1 }), normalMap: shot("tiles-n", { rx: 2.2, ry: 1.1, srgb: false }), roughness: 0.9, color: "#e0b7a2" });
      box(3.4, 1.6, 2.2, wall, 0, 0.8, 0); gable(3.4, roof(3.4, 2.2, ke ? 0.7 : 1.05, top, 1.56), 1.56, wall); box(3.9, 0.14, 3.4, std({ ...plaster("#8f8272"), bumpScale: 3 }), 0, 0.05, 0.4);
      const porch = box(3.8, 0.07, 1.15, top, 0, 1.42, 1.58); porch.rotation.x = 0.24; for (const x of [-1.7, -0.6, 0.6, 1.7]) { const o = add(new THREE.CylinderGeometry(0.06, 0.07, 1.32, 10), timber, H); o.position.set(x, 0.72, 2.02); }
      door(-0.55, 1.13, ke ? "#3f7f87" : "#3c79b8"); window_(0.7, 0.92, 1.12); window_(-1.35, 0.92, 1.12, 0.36, 0.5);
      for (let i = 0; i < 3; i++) { const o = add(new THREE.LatheGeometry([[0, 0], [0.13, 0.02], [0.2, 0.16], [0.17, 0.3], [0.08, 0.36], [0.11, 0.41]].map(([x, y]) => new THREE.Vector2(x, y)), 24), std({ color: "#8e4a2c", roughness: 0.8 }), H); o.position.set(1.2 + i * 0.36, 0.1, 1.75 - (i % 2) * 0.15); }
    }
    const x = houseX(); H.position.set(x, groundY(x, -17) - 0.12, -17.2); H.rotation.y = -0.32; H.scale.setScalar(1.55); far.add(H); hearth.position.set(x - 0.5, 2, -13.6);
  }

  // ---------- crops
  const crops = new THREE.Group(); scene.add(crops);
  function bushGeo(n, len, wid, spread, up = 0.2) {
    const r = seeded(19), o = [];
    for (let i = 0; i < n; i++) { const t = i / n, g = card(wid * (0.8 + r() * 0.4), len * (1.05 - t * 0.35) * (0.85 + r() * 0.3), 0.16 + r() * 0.16, 3, 0.15); g.applyMatrix4(M4(0, t * up * 0.5, 0, 0, i * 2.4 + r() * 0.5, 0).multiply(M4(0, 0, 0.03, 0.12 + t * spread, 0, (r() - 0.5) * 0.3))); o.push(g); }
    const g = merged(o); puff(g, 0.15, 0.8); shade(g, (x, y, z) => Math.min(1, 0.2 + y * 0.95 + Math.hypot(x, z) * 0.4)); return g;
  }
  function stalk(h, r0, hex) { const g = new THREE.CylinderGeometry(r0 * 0.6, r0, h, 8, 5); g.translate(0, h / 2, 0); return tint(g, hex, 0.15); }
  const dots = (n, size, h0, h1, rad, seed) => { const r = seeded(seed), o = []; for (let i = 0; i < n; i++) { const a = i * 2.4, y = h0 + r() * (h1 - h0), q = rad * (0.55 + r() * 0.5); o.push(new THREE.PlaneGeometry(size, size).applyMatrix4(M4(Math.sin(a) * q, y, Math.cos(a) * q, -0.5 + (r() - 0.5), a, 0))); } const g = merged(o); puff(g, 0); shade(g, () => 1); return g; };
  function plan() { // list of [geometry, material, castsShadow] for one plant, its size and its spacing
    const c = (st.crop || "").toLowerCase(), s = st.stage, ripe = s === "Harvest", fl = s === "Flowering", k = { "Young plants": 0.5, "Growing": 0.82 }[s] || 1;
    if (s === "Planning") return null;
    if (s === "After harvest") { const g = merged([0, 1, 2, 3, 4].map((i) => stalk(0.2 + (i % 3) * 0.07, 0.022, i % 2 ? "#b9924f" : "#9d783c").applyMatrix4(M4(Math.sin(i * 2.4) * 0.09, -0.02, Math.cos(i * 2.4) * 0.07, (i - 2) * 0.1, 0, Math.sin(i * 5) * 0.2)))); const d = merged([0, 1].map((i) => card(0.42, 0.3, 0.5, 3, 0.5).applyMatrix4(M4(0, 0, 0, 0.6, i * 2.1, 0)))); puff(d, 0); shade(d, (x, y) => 0.5 + y); return { parts: [[g, stemMat, 1], [d, once("straw", () => foliage(LEAF.grass([42, 42, 46]), { trans: 0.4, rough: 0.9 })), 0]], k: 1, row: ROW, dz: 0.52 }; }
    if (s === "Sowing") return { parts: [[bushGeo(5, 0.22, 0.2, 0.9), once("sprig", () => foliage(LEAF.sprig())), 1]], k: 1, row: ROW, dz: 0.55 };
    if (/maize|corn|sorghum|jowar|sugarcane|millet|bajra/.test(c)) {
      const m = ripe ? once("bladeR", () => foliage(LEAF.blade([42, 40, 45]), { trans: 0.7, rough: 0.8 })) : once("blade", () => foliage(LEAF.blade(), { rough: 0.7 })), r = seeded(8), o = [];
      for (let i = 0; i < 10; i++) { const L = 1.15 - Math.abs(i - 4) * 0.06, g = card(0.15, L, 0.5, 9, 0.75 + r() * 0.5); g.applyMatrix4(M4(0, 0.18 + i * 0.16, 0, 0, i * Math.PI + (r() - 0.5) * 1.1 + i * 0.25, 0).multiply(M4(0, 0, 0.02, 0.42 + r() * 0.2, 0, 0))); o.push(g); }
      const g = merged(o); puff(g, 0.7, 0.6); shade(g, (x, y, z) => Math.min(1, 0.26 + y * 0.5 + Math.hypot(x, z) * 0.3));
      const P = [[g, m, 1], [stalk(1.95, 0.042, ripe ? "#a98a4a" : "#5e7c38"), stemMat, 1]];
      if (fl || ripe) { const t = merged([0, 1, 2, 3, 4].map((i) => card(0.1, 0.5, 0.35, 3).applyMatrix4(M4(0, 1.85, 0, 0, i * 1.26, 0).multiply(M4(0, 0, 0, i ? 0.5 : 0))))); puff(t, 1.6); shade(t, () => 1); P.push([t, once("tassel", () => foliage(LEAF.ear(true), { trans: 0.8 })), 0]); const cob = new THREE.SphereGeometry(0.085, 14, 12); cob.scale(1, 2.4, 1); cob.applyMatrix4(M4(0.1, 1, 0.05, 0, 0, -0.3)); P.push([tint(cob, ripe ? "#c9a24c" : "#8ca04c", 0.2), stemMat, 0]); }
      return { parts: P, k: k * 1.08, row: ROW, dz: 0.62 };
    }
    if (/wheat|rice|paddy|barley|oat/.test(c)) {
      const r = seeded(5), o = [], e = []; for (let i = 0; i < 9; i++) { const g = card(0.06, 0.8, 0.22, 4, 0.2); g.applyMatrix4(M4(Math.sin(i * 2.4) * 0.07, 0, Math.cos(i * 2.4) * 0.07, 0, i * 2.4, 0).multiply(M4(0, 0, 0, 0.15 + r() * 0.2))); o.push(g); if (ripe || fl) e.push(card(0.2, 0.62, 0.2, 4).applyMatrix4(M4(Math.sin(i * 2.4) * 0.08, 0.42, Math.cos(i * 2.4) * 0.08, 0, i * 1.7, 0).multiply(M4(0, 0, 0, 0.1 + r() * 0.15)))); }
      const g = merged(o); puff(g, 0); shade(g, (x, y) => 0.25 + y); const P = [[g, ripe ? once("bladeR", () => foliage(LEAF.blade([42, 40, 45]), { trans: 0.7, rough: 0.8 })) : once("blade", () => foliage(LEAF.blade())), 1]]; if (e.length) { const x = merged(e); puff(x, 0.2); shade(x, (a, y) => 0.4 + y * 0.6); P.push([x, once("ear" + ripe, () => foliage(LEAF.ear(ripe), { trans: 1 })), 1]); }
      return { parts: P, k: k * 1.1, row: ROW / 2, dz: 0.3 };
    }
    if (/cocoa|plantain|banana|cassava|yam|coffee|tea|mango/.test(c)) { const t = makeTree("round", 14, 90); tint(t.wood, "#6b4f33"); return { parts: [[t.leaf, once("bigleaf", () => foliage(LEAF.broad([112, 42, 27]))), 1], [t.wood, stemMat, 1]], k: 0.7 * k, row: ROW * 2, dz: 1.7 }; }
    const cotton = /cotton/.test(c), yellow = /canola|mustard/.test(c), fine = /chana|lentil|pea|gram/.test(c);
    const P = [[fine ? bushGeo(20, 0.82, 0.6, 1.05) : bushGeo(26, 0.6, 0.4, 1.25, 0.9), fine ? once("sprig", () => foliage(LEAF.sprig())) : cotton ? once("palmate" + ripe, () => foliage(LEAF.broad(ripe ? [64, 34, 30] : [104, 36, 28], true))) : once("broad" + ripe, () => foliage(LEAF.broad(ripe ? [58, 44, 38] : [104, 42, 30]))), 1]];
    if (!fine) P.push([stalk(0.55, 0.03, "#6b5a35"), stemMat, 1]);
    if (cotton && (ripe || fl)) { const r = seeded(3), o = []; for (let i = 0; i < 6; i++) { const a = i * 2.4, g = new THREE.IcosahedronGeometry(0.062, 2), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const v = V(p.getX(j), p.getY(j), p.getZ(j)), n = 0.78 + fbm(v.x * 22 + i * 5, (v.y + v.z) * 22, 3) * 0.6; p.setXYZ(j, v.x * n, v.y * n * 0.85, v.z * n); } g.computeVertexNormals(); g.applyMatrix4(M4(Math.sin(a) * (0.2 + r() * 0.22), 0.36 + r() * 0.5, Math.cos(a) * (0.2 + r() * 0.22))); o.push(tint(g, "#e9e2d2", 0.12)); } P.push([merged(o), stemMat, 1]); }
    else if (fl || (ripe && yellow)) P.push([dots(yellow ? 26 : 12, yellow ? 0.15 : 0.085, 0.45, yellow ? 1 : 0.75, 0.36, 4), yellow ? once("fy", () => foliage(LEAF.flower("#f6d21e", "#b9a21b", 4), { trans: 1.2 })) : once("fp", () => foliage(LEAF.flower("#d96aa8"), { trans: 1.2 })), 0]);
    return { parts: P, k: k * 1.05, row: ROW, dz: fine ? 0.5 : 0.62 };
  }
  function halfW(z) { return (cam.position.z - z) * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect; }
  function buildCrops() {
    wipe(crops); rnd = seeded(23); buildProps();
    const P = plan(); if (!P) return;
    const near = [], rest = [], back = small ? -14 : -20.5;
    for (let z = FRONT - 0.5; z > back; z -= P.dz * (z < -8 ? 1.25 : 1)) { const w = halfW(z) + 1.5; for (let i = -Math.ceil(w / P.row); i <= w / P.row; i++) { const x = i * P.row + (rnd() - 0.5) * 0.16, zz = z + (rnd() - 0.5) * 0.3; if (Math.hypot(x - crow.position.x, (zz - crow.position.z) * 1.1) < 1.15) continue; if (rnd() < 0.025) continue; (z > -7 ? near : rest).push([x, groundY(x, zz) - 0.03, zz, P.k * (0.78 + rnd() * 0.42), rnd() * 6.28, (rnd() - 0.5) * 0.16, (rnd() - 0.5) * 0.16]); } }
    for (const [g, m, cast] of P.parts) { const sd = rnd; scatter(g, m, near, crops, { cast: !!cast, vary: m === stemMat ? 0.08 : 0.2, hue: 0.07 }); rnd = sd; scatter(g, m, rest, crops, { cast: !!cast && !small, vary: m === stemMat ? 0.08 : 0.2, hue: 0.07 }); }
  }
  function buildProps() {
    // stones, clods and dry litter on the bare ground
    const r = seeded(2), stone = new THREE.IcosahedronGeometry(0.06, 2), p = stone.attributes.position; for (let i = 0; i < p.count; i++) { const n = 0.7 + fbm(p.getX(i) * 14 + 4, (p.getY(i) + p.getZ(i)) * 14) * 0.75; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n * 0.7, p.getZ(i) * n); } stone.computeVertexNormals();
    if (!st.white) { const s = []; for (let i = 0; i < 520; i++) { const z = FRONT - 0.05 - Math.pow(r(), 1.8) * 11, x = (r() - 0.5) * 2 * (halfW(z) + 1); s.push([x, groundY(x, z) + clod(x, z), z, 0.35 + Math.pow(r(), 3) * 1.9, r() * 6, r() * 3, r() * 3]); } scatter(stone, std({ color: (SOIL[st.soil] || SOIL.Loam)[0], roughness: 1 }), s, crops, { cast: true, vary: 0.25 });
      const g = merged([0, 1.6].map((a) => card(0.34, 0.3, 0.5, 2, 0.4).applyMatrix4(M4(0, 0, 0, 0.5, a, 0)))); puff(g, 0); shade(g, (x, y) => 0.45 + y * 1.4); const t = []; for (let i = 0; i < 150; i++) { const z = FRONT - 0.04 - Math.pow(r(), 2) * 8, x = (r() - 0.5) * 2 * (halfW(z) + 1); t.push([x, groundY(x, z), z, 0.4 + r() * 0.7, r() * 6]); } scatter(g, once("litter", () => foliage(LEAF.grass([52, 36, 40]), { trans: 0.5, rough: 0.9 })), t, crops, { vary: 0.3, hue: 0.06 }); }
    // the crow's fence post
    const [bx, by, bz] = birds[0].home, post = new THREE.CylinderGeometry(0.1, 0.13, by + 0.3, 14, 8), q = post.attributes.position; for (let i = 0; i < q.count; i++) { const n = 1 + (fbm(q.getX(i) * 9, q.getY(i) * 3) - 0.5) * 0.3; q.setX(i, q.getX(i) * n); q.setZ(i, q.getZ(i) * n); } post.computeVertexNormals(); const o = add(post, once("timber", () => std({ ...wood(30), bumpScale: 2 })), crops); o.position.set(bx, by / 2 - 0.22, bz); o.rotation.z = 0.04;
    if (st.stage === "After harvest" || st.stage === "Harvest") { // grain sacks
      const t = once("sack", () => std({ ...burlap(false, base + "photo/hessian.jpg"), bumpScale: 2.4, roughness: 0.95 })), at = crow.position.x - 1.75;
      [[0, 0.42, 1.55, 0.2], [0.82, 0.42, 1.35, -0.3], [0.4, 1.02, 1.42, 1.2]].forEach(([x, y, z, ry], i) => { const g = new THREE.SphereGeometry(0.46, 48, 36), a = g.attributes.position; for (let j = 0; j < a.count; j++) { const sq = (n) => Math.sign(n) * Math.pow(Math.abs(n), 0.62), vx = sq(a.getX(j) / 0.46) * 0.4, vy = sq(a.getY(j) / 0.46) * 0.46, vz = sq(a.getZ(j) / 0.46) * 0.46, nk = vy > 0.3 ? Math.max(0.3, 1 - (vy - 0.3) * 4.6) : 1 + (0.3 - vy) * 0.18, f = 1 + (fbm(Math.atan2(vz, vx) * 2 + 9 + i, vy * 5) - 0.5) * 0.22 + (vy > 0.15 ? Math.sin(Math.atan2(vz, vx) * 11) * 0.05 : 0); a.setXYZ(j, vx * 0.98 * nk * f, Math.max(-0.42, vy * (vy > 0.3 ? 1.3 : 1.05)), vz * 0.72 * nk * f); } g.computeVertexNormals(); const m = add(g, t, crops); m.position.set(at + x, groundY(at + x, z) + y - 0.06, z); m.rotation.y = ry; const k = add(new THREE.TorusGeometry(0.15, 0.028, 8, 20), once("rope", () => std({ color: "#7a5a30" })), crops); k.position.set(at + x, groundY(at + x, z) + y + 0.4, z); k.scale.setScalar(0.85); k.rotation.x = Math.PI / 2; });
    }
  }

  // ---------- the scarecrow: burlap, plaid, straw and string
  const crow = new THREE.Group(), head = new THREE.Group(), arms = new THREE.Group(), part = {}; crow.name = "scarecrow"; scene.add(crow); crow.baseY = 0;
  function tube(curve, r0, r1, n = 40, m = 28, crease = 0.07) { // cloth sleeve with creases
    const g = new THREE.TubeGeometry(curve, n, 1, m, false), p = g.attributes.position, uv = g.attributes.uv, c = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (m + 1)) / n, a = ((i % (m + 1)) / m) * 6.283; curve.getPointAt(Math.min(1, u), c); const r = (r0 + (r1 - r0) * u) * (1 + Math.sin(u * 34 + Math.sin(a) * 2.2 + fbm(u * 6, a) * 6) * crease * (0.5 + 0.5 * Math.sin(a + 1)) + (fbm(u * 5 + 3, Math.cos(a) * 1.4 + 2) - 0.45) * 0.28); p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r); uv.setXY(i, u * 0.9, (a / 6.283) * 0.8); }
    g.computeVertexNormals(); return g;
  }
  function strawBurst(parent, n, place, len = 0.5) { const g = new THREE.CylinderGeometry(0.007, 0.011, 1, 5, 3); g.translate(0, 0.5, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.pow(p.getY(i), 2) * 0.09); g.computeVertexNormals(); const im = new THREE.InstancedMesh(g, once("strawM", () => std({ roughness: 0.75 })), n), t = new THREE.Color(); for (let i = 0; i < n; i++) { const [x, y, z, rx, ry, rz, s = 1] = place(i, rnd); im.setMatrixAt(i, M4(x, y, z, rx, ry, rz, 1, len * s * (0.6 + rnd() * 0.7), 1)); im.setColorAt(i, t.setHSL(0.115 + rnd() * 0.025, 0.5 + rnd() * 0.2, 0.42 + rnd() * 0.25)); } im.castShadow = true; parent.add(im); }
  function buildScarecrow() {
    [crow, head, arms].forEach((g) => [...g.children].forEach((c) => { g.remove(c); if (c !== head && c !== arms) c.traverse((o) => o.geometry?.dispose()); })); rnd = seeded(3);
    const cold = st.frozen || st.temp <= 4, [base, s1, s2, accent] = { IN: ["#b0285c", "#6e1238", "#e3a53a", "#d9962b"], GH: ["#c9761b", "#7d3f0e", "#2c5c38", "#2c6b40"], CA: ["#a3251f", "#1f1512", "#1f1512", "#2b2f36"], KE: ["#1f6f80", "#0f3d49", "#d8573c", "#c24a34"] }[st.country] || ["#b0285c", "#6e1238", "#e3a53a", "#d9962b"];
    const cloth = once("plaid" + base, () => std({ ...plaid(base, s1, s2), bumpScale: 1.2, roughness: 0.92, side: THREE.DoubleSide })), sack = once("sackface", () => std({ ...burlap(true, base + "photo/hessian.jpg"), bumpScale: 3, roughness: 0.96 })), timber = once("timber", () => std({ ...wood(30), bumpScale: 2 })), thread = once("thread", () => std({ color: "#1b120c", roughness: 0.7 })), rope = once("rope", () => std({ color: "#7a5a30" }));
    add(new THREE.CylinderGeometry(0.1, 0.13, 2.7, 16), timber, crow).position.y = 1.15;
    // the coat: a turned shape, then folds
    const prof = [[0.2, 2.72], [0.36, 2.62], [0.5, 2.44], [0.52, 2.1], [0.55, 1.75], [0.63, 1.4], [0.75, 1.12], [0.79, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)), coat = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(60), 120), cp = coat.attributes.position;
    for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), a = Math.atan2(z, x), low = Math.max(0, (2.35 - y) / 1.3), f = 1 + (Math.sin(a * 9 + Math.sin(y * 3) * 1.1) * 0.055 + Math.sin(a * 17 - y * 5) * 0.022) * low * low + (fbm(a * 1.5 + 5, y * 3) - 0.47) * 0.13; cp.setXYZ(i, x * f, y + (y < 1.1 ? Math.sin(a * 13) * 0.03 + (fbm(a * 4 + 9, 2) - 0.4) * 0.16 : 0), z * f * 0.8); }
    coat.computeVertexNormals(); add(coat, cloth, crow);
    const placket = add(new THREE.PlaneGeometry(0.16, 1.5, 4, 30), cloth, crow), pp = placket.geometry.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) + 1.86, q = 0.44 + Math.max(0, 2.1 - y) * 0.2; pp.setXYZ(i, pp.getX(i) + 0.02, y, q - Math.abs(pp.getX(i)) * 0.4 + 0.02); } placket.geometry.computeVertexNormals();
    for (let i = 0; i < 4; i++) { const y = 2.4 - i * 0.3, o = add(new THREE.CylinderGeometry(0.052, 0.052, 0.026, 24), once("button", () => std({ color: "#d9cfb8", roughness: 0.35 })), crow); o.position.set(0.02, y, 0.475 + Math.max(0, 2.1 - y) * 0.2); o.rotation.x = Math.PI / 2 - 0.16; }
    const patch = add(new THREE.PlaneGeometry(0.36, 0.38, 8, 8), once("patch" + accent, () => std({ ...knit(accent), bumpScale: 1, roughness: 0.95, side: THREE.DoubleSide })), crow); patch.position.set(-0.3, 1.62, 0.53); patch.rotation.set(-0.16, -0.42, 0.14);
    for (let i = 0; i < 16; i++) { const s = Math.floor(i / 4), t = ((i % 4) - 1.5) * 0.1, o = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.065, 0.014), thread); const [x, y, rz] = [[t, 0.19, 0], [t, -0.19, 0], [0.18, t, 1.57], [-0.18, t, 1.57]][s]; o.position.set(x, y, 0.012); o.rotation.z = rz; patch.add(o); }
    strawBurst(crow, 170, (i, r) => { const a = r() * 6.28, q = 0.4 + r() * 0.35; return [Math.cos(a) * q, 1.12, Math.sin(a) * q * 0.8, Math.PI + Math.sin(a) * 0.25 + (r() - 0.5) * 0.3, 0, -Math.cos(a) * 0.25 + (r() - 0.5) * 0.3]; }, 0.5);
    strawBurst(crow, 70, (i, r) => { const a = r() * 6.28; return [Math.cos(a) * 0.3, 2.62, Math.sin(a) * 0.26, Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1]; }, 0.32);
    // sleeves and straw hands
    for (const s of [-1, 1]) {
      const cv = new THREE.CatmullRomCurve3([V(s * 0.24, 0.2, 0), V(s * 0.7, 0.16, 0.02), V(s * 1.15, 0.03, 0.05), V(s * 1.55, 0.06, 0.08)]);
      add(tube(cv, 0.24, 0.27), cloth, arms); const cuff = add(new THREE.TorusGeometry(0.2, 0.026, 8, 28), rope, arms); cuff.position.set(s * 1.5, 0.06, 0.08); cuff.rotation.y = Math.PI / 2;
      strawBurst(arms, 90, (i, r) => { const a = r() * 6.28, q = r() * 0.14; return [s * 1.46, 0.06 + Math.sin(a) * q, 0.08 + Math.cos(a) * q, Math.cos(a) * 0.45 * r(), 0, -s * (Math.PI / 2) + Math.sin(a) * 0.42 * r()]; }, 0.62);
    }
    const bar = add(new THREE.CylinderGeometry(0.06, 0.06, 3.3, 12), timber, arms); bar.rotation.z = Math.PI / 2; bar.position.y = 0.1; arms.position.set(0, 2.3, 0); crow.add(arms);
    // head: a stuffed, tied sack with button eyes and a stitched smile
    const hg = new THREE.SphereGeometry(0.62, 96, 72), hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i), a = Math.atan2(z, x), n = 1 + (fbm(x * 2.4 + 8, y * 2.4 + z) - 0.47) * 0.13, neck = y < -0.36 ? 1 - Math.min(0.62, (-0.36 - y) * 2.5) : 1, pl = y < -0.28 ? 1 + Math.sin(a * 15) * 0.045 * Math.min(1, (-0.28 - y) * 6) : 1; hp.setXYZ(i, x * n * neck * pl * 1.02, y * (y < -0.36 ? 1.25 : 1) * n, z * n * neck * pl * 0.95); } hg.computeVertexNormals(); add(hg, sack, head);
    const tie = add(new THREE.TorusGeometry(0.3, 0.035, 10, 40), rope, head); tie.position.y = -0.62; tie.rotation.x = Math.PI / 2;
    const bone = once("eye", () => new THREE.MeshPhysicalMaterial({ color: "#15100d", roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15 }));
    part.eyes = [-0.22, 0.22].map((x) => { const e = new THREE.Group(), felt = add(new THREE.CylinderGeometry(0.158, 0.168, 0.03, 40), once("felt", () => std({ color: "#f3e6c8", roughness: 1 })), e), glint = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), once("glint", () => new THREE.MeshBasicMaterial({ color: "#ffffff" }))), d = add(new THREE.CylinderGeometry(0.115, 0.115, 0.04, 40), bone, e), rim = add(new THREE.TorusGeometry(0.1, 0.02, 10, 40), bone, e); felt.rotation.x = d.rotation.x = Math.PI / 2; felt.position.z = -0.02; glint.position.set(0.035, 0.045, 0.034); glint.scale.z = 0.4; e.add(glint); rim.position.z = 0.02; e.position.set(x, 0.11, 0.57); e.rotation.y = x * 0.75; head.add(e); return e; });
    const arc = new THREE.CatmullRomCurve3([[-0.33, -0.13], [-0.19, -0.27], [0, -0.32], [0.19, -0.27], [0.33, -0.13]].map(([x, y]) => V(x, y, Math.sqrt(Math.max(0.04, 0.375 - x * x - y * y)) * 0.975)));
    part.mouth = new THREE.Group(); part.mouth.add(new THREE.Mesh(new THREE.TubeGeometry(arc, 40, 0.021, 8), thread)); for (const i of [0.4, 9.6]) { const p = arc.getPoint(i / 10), o = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.11, 6), thread); o.position.copy(p); o.rotation.z = (i - 5) * 0.16; part.mouth.add(o); } head.add(part.mouth);
    const nose = add(new THREE.ConeGeometry(0.085, 0.3, 20, 1), once("nose", () => std({ ...knit("#e2701f"), roughness: 0.95 })), head); nose.position.set(0, -0.04, 0.7); nose.rotation.set(Math.PI / 2 + 0.12, 0, 0);
    if (cold) {
      const kn = once("beanie", () => std({ ...knit("#2d4a66"), bumpScale: 3, roughness: 0.98 })), wool = once("wool", () => std({ ...knit("#c8b27c"), bumpScale: 3, roughness: 0.98 })), b = add(new THREE.SphereGeometry(0.66, 64, 32, 0, 6.2832, 0, 1.42), kn, head); b.position.y = 0.22; b.scale.y = 1.08; const t = add(new THREE.TorusGeometry(0.6, 0.11, 16, 60), wool, head); t.position.y = 0.34; t.rotation.x = Math.PI / 2 - 0.1; t.scale.z = 1.35;
      const pg = new THREE.ConeGeometry(0.012, 0.2, 4); pg.translate(0, 0.1, 0); const im = new THREE.InstancedMesh(pg, wool, 420); for (let i = 0; i < 420; i++) { const y = 1 - (2 * i) / 420, a = i * 2.4; const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y))); im.setMatrixAt(i, new THREE.Matrix4().compose(V(0, 1.02, 0), q, V(1.5, 1, 1.5))); } head.add(im);
    } else {
      const weave = once("weave", () => std({ ...strawWeave(), bumpScale: 3, roughness: 0.85, side: THREE.DoubleSide })), hat = new THREE.Group(), brim = new THREE.RingGeometry(0.5, 1.12, 96, 14), bp = brim.attributes.position; brim.rotateX(-Math.PI / 2); for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), z = bp.getZ(i), d = Math.hypot(x, z), a = Math.atan2(z, x), t = (d - 0.5) / 0.62; bp.setY(i, Math.sin(a * 2 + 0.6) * 0.09 * t + Math.sin(a * 5) * 0.025 * t - t * t * 0.13 + fbm(a * 3 + 4, d * 3) * 0.05); } brim.computeVertexNormals(); add(brim, weave, hat);
      const crown = new THREE.LatheGeometry(new THREE.SplineCurve([[0.56, -0.04], [0.55, 0.16], [0.5, 0.42], [0.4, 0.58], [0.2, 0.64], [0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40), 72), kp = crown.attributes.position; for (let i = 0; i < kp.count; i++) { const x = kp.getX(i), y = kp.getY(i), z = kp.getZ(i), f = 1 + (fbm(x * 3 + 5, z * 3 + y) - 0.47) * 0.14; kp.setXYZ(i, x * f, y - (y > 0.4 ? Math.max(0, 0.2 - Math.abs(x) * 0.7) * 0.5 : 0), z * f); } crown.computeVertexNormals(); add(crown, weave, hat);
      const band = add(new THREE.CylinderGeometry(0.555, 0.575, 0.15, 64, 1, true), once("band" + accent, () => std({ ...knit(accent), bumpScale: 1, side: THREE.DoubleSide })), hat); band.position.y = 0.09;
      strawBurst(hat, 110, (i, r) => { const a = r() * 6.28; return [Math.cos(a) * 1.04, -0.1 + Math.sin(a * 2 + 0.6) * 0.09, Math.sin(a) * 1.04, Math.sin(a) * 1.5 + (r() - 0.5) * 0.4, 0, -Math.cos(a) * 1.5 + (r() - 0.5) * 0.4]; }, 0.2);
      hat.position.y = 0.4; hat.rotation.set(-0.2, 0, -0.13); head.add(hat);
      strawBurst(head, 60, (i, r) => { const a = r() * 6.28; return [Math.cos(a) * 0.56, 0.36, Math.sin(a) * 0.5 - 0.05, Math.PI + Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.35]; }, 0.3);
    }
    head.position.set(0, 3.18, 0.04); crow.add(head);
    const sm = once("scarf" + accent, () => std({ ...knit(accent), bumpScale: 2.5, roughness: 0.98, side: THREE.DoubleSide })), sc = add(new THREE.TorusGeometry(0.36, cold ? 0.18 : 0.11, 18, 60), sm, crow), sp = sc.geometry.attributes.position; for (let i = 0; i < sp.count; i++) { const n = 1 + (fbm(sp.getX(i) * 4 + 3, sp.getY(i) * 4 + sp.getZ(i) * 5) - 0.45) * 0.3; sp.setXYZ(i, sp.getX(i) * n, sp.getY(i) * n, sp.getZ(i) * n); } sc.geometry.computeVertexNormals(); sc.position.set(0, 2.62, 0.02); sc.rotation.x = Math.PI / 2 - 0.12;
    const tail = new THREE.PlaneGeometry(0.26, cold ? 0.95 : 0.55, 8, 24), tp = tail.attributes.position; for (let i = 0; i < tp.count; i++) tp.setZ(i, Math.sin(tp.getX(i) * 22 + tp.getY(i) * 3) * 0.03 + Math.sin(tp.getY(i) * 5) * 0.03); tail.computeVertexNormals(); part.tail = add(tail, sm, crow); part.tail.position.set(0.22, cold ? 2.12 : 2.28, 0.53); part.tail.rotation.set(-0.1, 0.1, 0.1);
    // umbrella for wet days, lantern for the night
    const um = new THREE.Group(), ug = new THREE.SphereGeometry(1.7, 64, 16, 0, 6.2832, 0, 0.98), up = ug.attributes.position; for (let i = 0; i < up.count; i++) { const x = up.getX(i), y = up.getY(i), z = up.getZ(i), a = Math.atan2(z, x), d = Math.hypot(x, z) / 1.42; up.setY(i, y * 0.62 - 0.35 - Math.pow(Math.abs(Math.sin(a * 4)), 1.4) * 0.15 * d * d); } ug.computeVertexNormals(); add(ug, once("umb", () => std({ color: "#e0a91f", roughness: 0.42, side: THREE.DoubleSide })), um).position.y = 1.35; add(new THREE.CylinderGeometry(0.028, 0.028, 2.6, 10), timber, um).position.y = 0.7; um.position.set(1.62, 0.12, 0.12); um.rotation.z = -0.1; um.visible = false; part.umbrella = um; arms.add(um);
    const la = new THREE.Group(), iron = once("iron", () => std({ color: "#2a2622", metalness: 0.8, roughness: 0.5 })), gl = add(new THREE.SphereGeometry(0.13, 24, 18), new THREE.MeshStandardMaterial({ color: "#ffcf8a", emissive: "#ff9a3a", emissiveIntensity: 7, roughness: 0.2 }), la, false); gl.scale.y = 1.2; for (const y of [-0.2, 0.2]) add(new THREE.CylinderGeometry(0.1, 0.13, 0.07, 20), iron, la).position.y = y; for (let i = 0; i < 4; i++) { const o = add(new THREE.CylinderGeometry(0.009, 0.009, 0.42, 6), iron, la); o.position.set(Math.cos(i * 1.57) * 0.135, 0, Math.sin(i * 1.57) * 0.135); } const hd = add(new THREE.TorusGeometry(0.14, 0.01, 8, 24, Math.PI), iron, la); hd.position.y = 0.22; la.position.set(1.5, -0.42, 0.16); la.visible = false; part.lantern = la; arms.add(la);
  }

  // ---------- crows you can shoo
  const feather = new THREE.MeshPhysicalMaterial({ color: "#0c0d12", roughness: 0.42, sheen: 1, sheenColor: C("#1b2740"), sheenRoughness: 0.5, side: THREE.DoubleSide });
  const birds = [0, 1].map((i) => {
    const b = new THREE.Group(); b.name = "bird";
    const body = new THREE.SphereGeometry(0.2, 32, 24), p = body.attributes.position; for (let j = 0; j < p.count; j++) { const z = p.getZ(j), t = z / 0.2, k = t < 0 ? 1 - t * t * 0.45 : 1 - t * 0.12; p.setXYZ(j, p.getX(j) * 0.82 * k, p.getY(j) * 0.86 * k + (t < 0 ? t * 0.05 : t * 0.06), z * (t < 0 ? 2.1 : 1.25)); } body.computeVertexNormals(); add(body, feather, b);
    const hd = add(new THREE.SphereGeometry(0.125, 28, 20), feather, b); hd.position.set(0, 0.17, 0.2); hd.scale.z = 1.12; const bk = add(new THREE.ConeGeometry(0.036, 0.2, 12), once("beak", () => std({ color: "#17151a", roughness: 0.3 })), b); bk.position.set(0, 0.155, 0.38); bk.rotation.x = Math.PI / 2 + 0.12; bk.scale.x = 0.8;
    for (const s of [-1, 1]) { const e = add(new THREE.SphereGeometry(0.018, 12, 10), once("birdeye", () => std({ color: "#050505", roughness: 0.05, envMapIntensity: 3 })), b, false); e.position.set(s * 0.1, 0.205, 0.265); const l = add(new THREE.CylinderGeometry(0.011, 0.013, 0.2, 6), once("beak", () => std({ color: "#17151a" })), b); l.position.set(s * 0.06, -0.2, 0); }
    const tl = add(new THREE.PlaneGeometry(0.16, 0.4), feather, b); tl.position.set(0, -0.06, -0.55); tl.rotation.x = -Math.PI / 2 + 0.2;
    b.folded = [-1, 1].map((s) => { const g = new THREE.SphereGeometry(0.2, 28, 20), q = g.attributes.position; for (let j = 0; j < q.count; j++) { const z = q.getZ(j) / 0.2; q.setXYZ(j, q.getX(j) * 0.26, q.getY(j) * 0.66 * (z < 0 ? 1 - z * z * 0.75 : 1) + Math.min(0, z) * 0.05, q.getZ(j) * (z < 0 ? 2.3 : 1)); } g.computeVertexNormals(); const w = add(g, feather, b); w.position.set(s * 0.145, 0.015, -0.04); w.rotation.y = s * -0.1; return w; });
    b.wings = [-1, 1].map((s) => { const sh = new THREE.Shape(); sh.moveTo(0, 0.2); sh.quadraticCurveTo(0.42, 0.24, 0.8, -0.02); for (let k = 0; k < 6; k++) { const x = 0.74 - k * 0.1; sh.lineTo(x, -0.2 - k * 0.022); sh.lineTo(x - 0.04, -0.1 - k * 0.02); } sh.lineTo(0, -0.2); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); if (s < 0) g.scale(-1, 1, 1); const w = new THREE.Group(); add(g, feather, w); w.position.set(s * 0.12, 0.07, -0.02); b.add(w); return w; });
    b.fly = 0; b.i = i; scene.add(b); return b;
  });
  function perch(b) { const x = crow.position.x, o = cam.aspect < 1 ? 1.35 : 3.5; b.home = b.i ? [x - 1.2 * crow.scale.x, crow.baseY + 2.71 * crow.scale.x, crow.position.z + 0.04] : [x + o, groundY(x + o, 1.7) + 1.5, 1.7]; b.position.set(...b.home); }

  // ---------- rain, snow, dust in the light, fireflies
  const N = small ? 420 : 1100, drop = []; for (let i = 0; i < N; i++) drop.push([(rnd() - 0.5) * 34, rnd() * 13, 10 - rnd() * 24, 13 + rnd() * 8]);
  const rp = new Float32Array(N * 6), rainG = new THREE.BufferGeometry(); rainG.setAttribute("position", new THREE.BufferAttribute(rp, 3)); const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: "#dfe9ee", transparent: true, opacity: 0.36, fog: false }));
  const dc = document.createElement("canvas"); dc.width = dc.height = 64; { const g = dc.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(0.35, "rgba(255,255,255,.75)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const dot = tex(dc, { wrap: false }), pts = (n, size, color, opacity) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color, size, map: dot, transparent: true, opacity, depthWrite: false, fog: false, blending: color === "#ffffff" ? THREE.NormalBlending : THREE.AdditiveBlending })); p.frustumCulled = false; scene.add(p); return p; };
  const snow = pts(N, 0.13, "#ffffff", 0.9), dust = pts(small ? 60 : 150, 0.045, "#ffdca6", 0.5), flies = pts(46, 0.16, "#ffe05a", 1); flies.material.color.multiplyScalar(2.4); rain.frustumCulled = false; scene.add(rain);
  const seed3 = (n, w, h0, h1, z0, z1) => Array.from({ length: n }, () => [(rnd() - 0.5) * w, h0 + rnd() * (h1 - h0), z0 - rnd() * (z0 - z1), rnd() * 20]), dustS = seed3(dust.geometry.attributes.position.count, 20, 0.3, 5, 6, -8), flyS = seed3(46, 20, 0.5, 2.8, 2, -9);

  // ---------- film finish
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4 }), composer = new EffectComposer(R, target);
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.26, 0.75, 1.0), rays = new ShaderPass(RAYS), grade = new ShaderPass(GRADE);
  composer.addPass(new RenderPass(scene, cam)); composer.addPass(rays); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(grade);
  function quality() { const dpr = window.devicePixelRatio || 1; R.setPixelRatio(tier === 2 ? Math.min(1.5, dpr) : tier === 1 ? Math.min(1.25, dpr) : 1); composer.setPixelRatio(R.getPixelRatio()); rays.enabled = tier > 1; bloom.enabled = tier > 0; }

  // ---------- weather
  const now = {}, want = {};
  function applyWeather(jump) {
    const P = LOOK[st.kind] || LOOK.day, night = st.kind === "night";
    Object.assign(want, { zen: C(P.zen), hor: C(P.hor), glow: C(P.glow), sun: C(P.sun), lit: C(P.lit), shade: C(P.shade), elev: P.elev, key: P.key, amb: P.amb, fog: P.fog, cov: P.cov, exp: P.exp, ray: P.ray, warm: P.warm, mixD: { day: 1, hot: 0.7 }[st.kind] || 0, mixG: st.kind === "golden" ? 0.75 : 0, night: night ? 1 : 0, rain: st.kind === "rain" ? 0.3 + st.wet * 0.7 : 0, snow: st.kind === "snow" ? 1 : 0, wet: st.kind === "rain" ? 1 : 0 });
    if (st.white && !night) { want.key *= 0.62; want.exp *= 0.86; want.ray *= 0.25; want.amb *= 0.85; want.cov = Math.max(want.cov, 0.5); want.hor.lerp(C("#a9c6dd"), 0.6); want.fog *= 0.6; }
    if (jump || now.key == null) for (const k in want) now[k] = want[k].isColor ? want[k].clone() : want[k];
    flies.visible = night && !st.white; dust.visible = ["golden", "hot", "day"].includes(st.kind); if (part.umbrella) { part.umbrella.visible = st.kind === "rain"; part.lantern.visible = night; }
    windows.forEach((w) => (w.material.emissiveIntensity = night ? 5 : 0)); host.classList.toggle("is-dark", night); envAge = 9; settle = 2.2;
    if (still) draw(0);
  }
  let settle = 2;
  const sd = V(0, 1, 0), tv = V(0, 0, 0);
  function blend(k, dt) {
    for (const n in want) want[n].isColor ? now[n].lerp(want[n], k) : (now[n] += (want[n] - now[n]) * k);
    const e = (now.elev * Math.PI) / 180, az = cam.aspect < 1 ? -0.16 : 0.475; sd.set(Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)).normalize();
    skyU.uZen.value.copy(now.zen); skyU.uHor.value.copy(now.hor); skyU.uGlow.value.copy(now.glow); skyU.uLit.value.copy(now.lit); skyU.uShade.value.copy(now.shade); skyU.uSun.value.copy(sd); skyU.uCov.value = now.cov; skyU.uNight.value = now.night; skyU.uMixD.value = now.mixD * uTex.value; skyU.uMixG.value = now.mixG * uTex.value; skyU.uGround.value.set((SOIL[st.soil] || SOIL.Loam)[0]).multiplyScalar(st.white ? 0 : 0.55); if (st.white) skyU.uGround.value.set("#aebccb");
    sun.position.copy(sd).multiplyScalar(34).add(tv.set(0, 0, -3)); sun.target.position.set(0, 0, -3); if (sun.position.y < 7) sun.position.y = 7; sun.color.copy(now.sun); sun.intensity = now.key * 0.82; fill.color.copy(now.hor).lerp(now.sun, 0.45); fill.intensity = now.key * (0.4 + now.night * 0.1);
    scene.fog.color.copy(now.hor).lerp(now.zen, 0.16).multiplyScalar(0.92); scene.fog.density = now.fog; scene.environmentIntensity = now.amb; R.toneMappingExposure = now.exp;
    U.uSunV.value.copy(sd).transformDirection(cam.matrixWorldInverse); U.uSunC.value.copy(now.sun).multiplyScalar(now.key);
    for (const m of [ground, face, land]) { m.userData.u.uWet.value = now.wet; m.userData.u.uSnow.value = st.white ? 1 : 0; }
    lamp.intensity = now.night * (15 + Math.sin(uTime() * 9) * 0.6 + Math.sin(uTime() * 23) * 0.4); hearth.intensity = now.night * 26; lamp.position.set(crow.position.x + 1.5 * crow.scale.x, crow.baseY + 1.95 * crow.scale.x, crow.position.z + 0.75);
    const s = tv.copy(sd).multiplyScalar(200).add(cam.position).project(cam); rays.uniforms.uSun.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5); rays.uniforms.uK.value = s.z < 1 ? now.ray : 0; grade.uniforms.uWarm.value = now.warm; grade.uniforms.uSat.value = st.white ? 1.02 : 1.2;
    envAge += dt; settle -= dt; if (envAge > (settle > 0 ? 0.35 : 25)) { envAge = 0; const n = pmrem.fromScene(envScene, 0, 0.1, 120); scene.environment = n.texture; envRT?.dispose(); envRT = n; }
  }
  const uTime = () => U.uT.value;

  // ---------- frame
  const ptr = { x: 0, y: 0 }; let last = 0, seen = true, raf = 0, talk = 0, wave = 0, hop = 0, slow = 0, frames = 0, shadowAge = 0;
  function draw(dt) {
    U.uT.value += dt; const t = U.uT.value; U.uWind.value = 0.014 + Math.min(0.1, st.wind * 0.003);
    cam.position.x += (ptr.x * 0.75 - cam.position.x) * Math.min(1, dt * 3); cam.lookAt(cam.position.x * 0.25, look, 0); cam.updateMatrixWorld(); dome.position.copy(cam.position);
    blend(still ? 1 : 1 - Math.exp(-dt * 2.6), dt);
    talk = Math.max(0, talk - dt); wave = Math.max(0, wave - dt); hop = Math.max(0, hop - dt);
    const g = Math.sin(t * 1.1) * 0.6 + Math.sin(t * 2.7) * 0.4; crow.rotation.z = g * (0.008 + st.wind * 0.0012); crow.position.y = crow.baseY + Math.abs(Math.sin(hop * 9)) * 0.16 * Math.min(1, hop);
    head.rotation.y += (ptr.x * 0.45 - 0.22 - head.rotation.y) * Math.min(1, dt * 4); head.rotation.x += (ptr.y * 0.16 + 0.03 - head.rotation.x) * Math.min(1, dt * 4); head.rotation.z = Math.sin(t * 0.9) * 0.03 + (talk > 0 ? Math.sin(t * 8) * 0.045 * Math.min(1, talk) : 0);
    arms.rotation.z = g * 0.02 + (wave > 0 ? Math.sin(wave * 11) * 0.2 * Math.min(1, wave) : 0); if (part.mouth) part.mouth.scale.y = talk > 0 ? 1 + Math.abs(Math.sin(t * 10)) * 0.28 : 1; if (part.tail) part.tail.rotation.z = 0.1 + g * 0.08; if (part.lantern) part.lantern.rotation.z = -arms.rotation.z + g * 0.12;
    birds.forEach((b) => {
      if (b.fly > 0) { b.fly -= dt; const q = 7 - b.fly, k = Math.min(1, q / 1.6) - Math.min(1, Math.max(0, (q - 5) / 2)); b.position.set(b.home[0] + k * 9 * (b.i ? -1 : 1), b.home[1] + Math.sin(Math.min(1, k) * 1.57) * 6, b.home[2] - k * 8); b.rotation.y = (b.i ? -1 : 1) * (q < 4 ? 1.9 : -1.2); b.folded.forEach((w) => (w.visible = false)); b.wings.forEach((w, i) => { w.visible = true; w.scale.set(1, 1, 1); w.rotation.set(0, 0, Math.sin(t * 20) * 0.85 * (i ? 1 : -1)); }); if (b.fly <= 0) perch(b); }
      else { b.wings.forEach((w) => (w.visible = false)); b.folded.forEach((w) => (w.visible = true)); b.position.y = b.home[1] + (Math.sin(t * 1.3 + b.i * 2) > 0.96 ? 0.06 : 0); b.rotation.y = (b.i ? 0.7 : -0.85) + Math.sin(t * 0.6 + b.i) * 0.3; b.rotation.x = Math.sin(t * 0.43 + b.i * 3) > 0.8 ? 0.22 : 0; }
    });
    rain.visible = now.rain > 0.03; snow.visible = now.snow > 0.05;
    if (rain.visible || snow.visible) { const a = rain.visible, n = Math.floor(N * now.rain), q = snow.geometry.attributes.position; drop.forEach((d, i) => { d[1] -= d[3] * dt * (a ? 1 : 0.09); if (d[1] < 0) d[1] += 13; if (a) { const o = i * 6, l = i < n ? 0.55 : 0; rp[o] = d[0]; rp[o + 1] = d[1]; rp[o + 2] = rp[o + 5] = d[2]; rp[o + 3] = d[0] + l * 0.1; rp[o + 4] = d[1] + l; } else q.setXYZ(i, d[0] + Math.sin(t * 0.8 + i) * 0.4 - t * 0.0, d[1], d[2]); }); a ? (rainG.attributes.position.needsUpdate = true) : ((q.needsUpdate = true), (snow.material.opacity = now.snow * 0.9)); }
    if (dust.visible) { const q = dust.geometry.attributes.position; dustS.forEach((d, i) => q.setXYZ(i, d[0] + Math.sin(t * 0.13 + d[3]) * 2, d[1] + Math.sin(t * 0.21 + d[3] * 2) * 0.6, d[2])); q.needsUpdate = true; dust.material.opacity = 0.35; }
    if (flies.visible) { const q = flies.geometry.attributes.position; flyS.forEach((d, i) => q.setXYZ(i, d[0] + Math.sin(t * 0.5 + d[3]) * 0.8, Math.sin(t * 1.4 + d[3] * 3) > -0.2 ? d[1] + Math.sin(t * 0.9 + d[3]) * 0.35 : -50, d[2])); q.needsUpdate = true; }
    // shadows sway so slowly that a fresh map every few frames looks the same and saves a lot of drawing
    R.shadowMap.autoUpdate = false; if (still || shadowAge++ % [8, 4, 3][tier] === 0) R.shadowMap.needsUpdate = true;
    grade.uniforms.uT.value = t; composer.render();
  }
  function loop(ts) {
    raf = 0; if (!seen || document.hidden) return; const raw = (ts - last) / 1000; last = ts; draw(Math.min(0.05, raw || 0.016));
    if (++frames > 40 && raw < 0.5) { slow = slow * 0.97 + raw * 0.03; if (frames > 160 && slow > 0.026 && tier > 0) { tier--; frames = 0; slow = 0; quality(); resize(); } }
    raf = requestAnimationFrame(loop);
  }
  function wake() { if (still) { draw(0); return; } if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; const tall = w / h < 1.15, changed = Math.abs(cam.aspect - w / h) > 0.25;
    R.setSize(w, h, false); composer.setSize(w, h); cam.aspect = w / h; cam.fov = tall ? 37 : 32; cam.position.set(cam.position.x, tall ? 3.1 : 2.7, tall ? 14.5 : 14); look = tall ? 3.25 : 2.62; cam.updateProjectionMatrix();
    const x = tall ? Math.min(1.1, halfW(1) * 0.3) : Math.min(5, halfW(1) * 0.47);
    if (changed || !crow.placed || Math.abs(x - crow.position.x) > 0.4) { crow.placed = true; crow.position.set(x, 0, 0.9); crow.baseY = groundY(x, 0.9) - 0.1; crow.scale.setScalar(tall ? 0.8 : 1.08); birds.forEach(perch); if (st.stage) { buildCrops(); buildLand(); } }
    applyWeather(true); wake();
  }
  quality(); new ResizeObserver(resize).observe(host); new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(host); document.addEventListener("visibilitychange", wake);
  addEventListener("pointermove", (e) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  function hit(e) { const b = canvas.getBoundingClientRect(); v2.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); ray.setFromCamera(v2, cam); for (const b of birds) if (ray.ray.distanceToPoint(tv.copy(b.position)) < 0.34) return b; const c = tv.copy(crow.position); c.y += 2.4 * crow.scale.y; return ray.ray.distanceToPoint(c) < 1.35 * crow.scale.y ? crow : null; }
  canvas.addEventListener("pointermove", (e) => { canvas.style.cursor = hit(e) ? "pointer" : ""; });
  canvas.addEventListener("click", (e) => { const o = hit(e); if (!o) return; if (o === crow) { wave = 1.2; hop = 0.7; onPoke("scarecrow"); } else if (!(o.fly > 0)) { o.fly = 7; onPoke("bird"); } wake(); });

  buildScarecrow(); resize();
  return {
    set(n) {
      const farm = ["crop", "stage", "soil", "country", "frozen", "seed"].some((k) => k in n && n[k] !== st[k]), dress = ["country", "frozen"].some((k) => k in n && n[k] !== st[k]) || ("temp" in n && n.temp <= 4 !== st.temp <= 4);
      Object.assign(st, n); if ("frozen" in n) st.white = !!n.frozen;
      const [a, b, c] = SOIL[st.soil] || SOIL.Loam; for (const m of [ground, face, land]) { m.userData.u.uC0.value.set(a); m.userData.u.uC1.value.set(b); m.userData.u.uC2.value.set(c); m.userData.u.uDry.value = { KE: 0.55, GH: 0.6, IN: 0.35, CA: 0.5 }[st.country] ?? 0.4; }
      face.userData.u.uMoist.value = Math.min(1, ((n.layers || []).slice(-2).reduce((s, l) => s + l.available, 0) || 80) / 200); ground.userData.u.uCrack.value = n.cracked ? 1 : 0;
      if (dress) buildScarecrow(); if (farm) { buildLand(); buildCrops(); }
      applyWeather(farm); wake();
    },
    weather(n) { Object.assign(st, n); applyWeather(false); wake(); },
    speak() { talk = 1.3; wake(); },
    wave() { wave = 1.2; hop = 0.7; wake(); },
    get tier() { return tier; },
  };
}
