// Sky, soil and film-finish shaders.
import * as THREE from "three";

export const NOISE = /* glsl */ `
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+1.0), f.x), f.y); }
float fbm(vec2 p, int n){ float s = 0.0, a = 0.5; for (int i = 0; i < 7; i++) { if (i >= n) break; s += a * vnoise(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 11.3; a *= 0.5; } return s; }
`;

export const SKY_VERT = /* glsl */ `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }`;

export const SKY_FRAG = /* glsl */ `
uniform vec3 uZen, uHor, uGlow, uLit, uShade, uGround, uSun; uniform float uCov, uT, uNight, uDisc; uniform int uOct; uniform sampler2D uPhotoD, uPhotoG; uniform float uMixD, uMixG; varying vec3 vD;
void main(){
  vec3 v = normalize(vD); float d = max(0.0, dot(v, uSun)), up = max(0.0, v.y);
  vec3 col = mix(uHor, uZen, pow(clamp(up * 1.9, 0.0, 1.0), 0.62));
  float haze = exp(-up * 7.0);
  col += uGlow * (pow(d, 5.0) * 0.34 * (0.35 + haze) + pow(d, 40.0) * 0.5 + pow(d, 350.0) * 1.4) * (1.0 - uCov * 0.55);
  if (uNight > 0.01) { vec2 g = vec2(atan(v.x, -v.z) * 70.0, v.y * 80.0); float s = hash(floor(g)); vec2 f = fract(g) - 0.5; float tw = 0.7 + 0.3 * sin(uT * 2.0 + s * 60.0); col += vec3(0.9, 0.95, 1.1) * smoothstep(0.16, 0.0, length(f - (vec2(hash(floor(g) + 3.0), hash(floor(g) + 7.0)) - 0.5) * 0.6)) * step(0.955, s) * tw * uNight * smoothstep(0.02, 0.2, v.y) * 1.2; }
  col += uGlow * uDisc * (mix(smoothstep(0.99962, 0.99978, d) * 26.0, smoothstep(0.99925, 0.99945, d) * (2.4 + 0.9 * vnoise(v.xy * 260.0)), uNight)) * (1.0 - smoothstep(0.7, 0.9, uCov));
  // photographed skies (Poly Haven, CC0): a real cloudscape for clear days, a real sunset for golden hour
  float az = atan(v.x, -v.z), el = asin(clamp(v.y, -1.0, 1.0)) * 57.2958; vec2 su = vec2(0.5 + az / 1.2 + sin(uT * 0.008) * 0.035, clamp((el + 0.6) / 20.0, 0.004, 0.996)); float inSky = smoothstep(-0.6, 0.4, el);
  if (uMixD > 0.01) { vec3 ph = texture2D(uPhotoD, su).rgb; float pl = dot(ph, vec3(0.333)); ph = mix(vec3(pl), ph, 1.4) * (1.05 + 1.6 * pl * pl); ph *= mix(vec3(1.0), uGlow, pow(d, 3.0) * 0.4); col = mix(col, ph, uMixD * inSky); }
  if (uMixG > 0.01) { vec3 ph = texture2D(uPhotoG, su).rgb; float l = dot(ph, vec3(0.333)); ph = mix(vec3(l), ph, 1.7) * mix(vec3(1.05, 0.72, 0.62), vec3(1.5, 0.92, 0.5), smoothstep(0.2, 0.8, l)) * (1.2 + 1.8 * l * l); col = mix(col, ph + uGlow * pow(d, 24.0) * 1.4, uMixG * inSky * 0.8); }
  float own = 1.0 - max(uMixD, uMixG * 0.75);
  // high thin cloud
  vec2 p = v.xz / (up + 0.1); float ci = fbm(p * vec2(0.55, 1.5) + vec2(uT * 0.006, 0.0) + fbm(p * 0.8, 3) * 1.4, uOct);
  float a1 = smoothstep(0.7 - uCov * 0.3, 1.0 - uCov * 0.26, ci) * smoothstep(0.03, 0.2, up) * (0.4 + uCov * 0.55) * own;
  col = mix(col, mix(uShade, uLit, 0.72 + pow(d, 3.0) * 0.5) * (1.0 + pow(d, 8.0) * 0.9), a1);
  // heaped cloud standing over the horizon, lit from the sun's side
  vec2 q = vec2(atan(v.x, -v.z) * 4.6 + uT * 0.004, v.y * 13.0);
  vec2 w = vec2(fbm(q * 1.4 + 4.0, 3), fbm(q * 1.4 + 19.0, 3)) - 0.45;
  float shape = fbm(q * vec2(0.85, 1.05) + w * 0.55, uOct) + (fbm(q * 5.5 + w, 4) - 0.47) * 0.16;
  float base = smoothstep(0.045, 0.085, v.y) * smoothstep(0.62, 0.16, v.y);
  float th = 0.66 - uCov * 0.32; float dens = smoothstep(th, th + 0.1, shape * (0.72 + 0.28 * base)) * base * own;
  if (dens > 0.002) {
    vec2 L = normalize(vec2(sin(atan(uSun.x, -uSun.z) - atan(v.x, -v.z)), (uSun.y - v.y) * 1.2 + 0.35));
    float s1 = fbm((q + L * 0.16) * vec2(0.85, 1.05) + w * 0.55, uOct), s2 = fbm((q + L * 0.42) * vec2(0.85, 1.05) + w * 0.55, 4);
    float li = clamp(0.56 + (shape - s1) * 4.2 + (shape - s2) * 1.6, 0.0, 1.0); li = mix(li, 1.0, (1.0 - dens) * 0.45);
    vec3 cc = mix(uShade, uLit, li) * (0.92 + 0.22 * li); cc += uGlow * pow(d, 6.0) * (0.25 + 0.9 * (1.0 - dens)) * 0.8; cc = mix(cc, uHor, haze * 0.55);
    col = mix(col, cc, dens * 0.96);
  }
  col = mix(col, uGround * 0.5, smoothstep(0.0, -0.12, v.y));
  gl_FragColor = vec4(min(col, vec3(40.0)), 1.0);
}`;

// Soil and land: shaped and coloured in the shader, so it stays sharp right up to the camera.
export function groundMaterial(U, mode) {
  const u = { uC0: { value: new THREE.Color("#8b6644") }, uC1: { value: new THREE.Color("#553b27") }, uC2: { value: new THREE.Color("#332217") }, uWet: { value: 0 }, uSnow: { value: 0 }, uMoist: { value: 0.4 }, uCrack: { value: 0 }, uDry: { value: 0.4 }, ...(U.photo || {}) };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.9 }); m.userData.u = u;
  const BODY = {
    top: /* glsl */ `
      vec2 p = vW.xz; float d = length(vW - cameraPosition), fade = exp(-d * 0.045), e = 0.008 + d * 0.0011;
      float h = H(p), hx = H(p + vec2(e, 0.0)), hz = H(p + vec2(0.0, e));
      float fur = 0.5 + 0.5 * cos(p.x / 0.95 * 6.28318);
      vec3 n = normalize(vNw + vec3(h - hx, 0.0, h - hz) / e * 0.21 * (0.25 + fade));
      vec3 c = mix(uC1, uC0, smoothstep(0.28, 0.8, h) * 0.75 + fur * 0.25);
      c *= 0.62 + 0.62 * fbm(p * 0.7, 3) + (vnoise(p * 37.0) - 0.5) * 0.5 * fade;
      if (uTex > 0.5) { vec3 a1 = texture2D(tSoil, p * 0.58).rgb, a2 = texture2D(tSoil, p.yx * 0.17 + 0.31).rgb; float l0 = dot(a1, vec3(0.5)), q1 = dot(texture2D(tSoil, (p + vec2(0.012, 0.0)) * 0.58).rgb, vec3(0.5)), q2 = dot(texture2D(tSoil, (p + vec2(0.0, 0.012)) * 0.58).rgb, vec3(0.5));
        c *= clamp(mix(vec3(1.0), a1 / vec3(0.195, 0.121, 0.059), 0.85) * mix(vec3(1.0), a2 / vec3(0.195, 0.121, 0.059), 0.4), 0.12, 3.2); n = normalize(n + vec3(l0 - q1, 0.0, l0 - q2) * 7.0 * fade); }
      c = mix(c, uC0 * vec3(1.18, 1.14, 1.05), smoothstep(0.62, 0.9, h) * 0.5 * (1.0 - uWet));
      if (uCrack > 0.5) { vec2 q = p * 1.5 + (vec2(fbm(p * 2.0, 3), fbm(p * 2.0 + 9.0, 3)) - 0.5) * 0.9, i = floor(q), f = fract(q); float a = 9.0, b = 9.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 g = vec2(float(x), float(y)); vec2 o = g + vec2(hash(i + g), hash(i + g + 31.0)) - f; float l = dot(o, o); if (l < a) { b = a; a = l; } else if (l < b) b = l; } float k = 1.0 - smoothstep(0.0, 0.09, sqrt(b) - sqrt(a)); c *= 1.0 - k * 0.72 * (0.4 + fade); }
      if (uCrack > 0.5 && uTex > 0.5) { float k = dot(texture2D(tCrack, p * 0.4).rgb, vec3(0.78)); c *= clamp(pow(k, 1.7), 0.3, 1.25); }
      float low = 1.0 - fur, wet = uWet * (0.6 + 0.4 * low); c *= mix(1.0, 0.42, wet); gR = mix(0.97, 0.5, wet);
      float pool = uWet * smoothstep(0.5, 0.36, h) * smoothstep(0.45, 0.9, low); gR = mix(gR, 0.05, pool); n = normalize(mix(n, vec3(0.0, 1.0, 0.0), pool * 0.96)); c = mix(c, c * 0.35, pool);
      if (uSnow > 0.5) { float sn = smoothstep(0.1, 0.42, 1.0 - h * 0.35 + (fbm(p * 1.3, 3) - 0.5) * 0.4); float dr = fbm(p * vec2(0.8, 2.6), 4); vec3 sc = vec3(0.9, 0.9, 0.91) * (0.82 + 0.26 * dr); if (uTex > 0.5) sc *= mix(vec3(1.0), texture2D(tSnow, p * 0.22).rgb / 0.39, 0.4); c = mix(c, sc, sn * (0.9 + 0.1 * low)); n = normalize(mix(n, vNw + vec3(fbm(p * 3.0 + e, 3) - fbm(p * 3.0, 3), 0.0, 0.0) * 2.0, sn * 0.8)); gR = mix(gR, 0.55, sn); c += step(0.9975, hash(floor(p * 190.0))) * 0.8 * fade; }
      gC = c; gN = n;`,
    face: /* glsl */ `
      vec2 p = vec2(vW.x, vW.y * 1.15); float e = 0.006; float h = H(p * 1.3), hx = H((p + vec2(e, 0.0)) * 1.3), hy = H((p + vec2(0.0, e)) * 1.3);
      vec3 n = normalize(vNw + vec3(h - hx, h - hy, 0.0) / e * 0.22);
      float dep = -vW.y + (fbm(p * 1.1, 4) - 0.5) * 0.4;
      vec3 c = mix(uC0 * 0.95, uC1, smoothstep(0.02, 0.3, dep)); c = mix(c, uC2, smoothstep(0.35, 0.95, dep)); c *= 0.6 + 0.75 * h; if (uTex > 0.5) c *= clamp(texture2D(tSoil, p * 0.7).rgb / vec3(0.195, 0.121, 0.059), 0.2, 2.6);
      vec2 q = p * vec2(3.2, 4.2), i = floor(q), f = fract(q); float best = 9.0; vec2 bo = vec2(0.0); float id = 0.0;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 g = vec2(float(x), float(y)); float r = hash(i + g); vec2 o = g + vec2(hash(i + g + 5.0), hash(i + g + 17.0)) - f; float l = length(o * vec2(1.0, 1.35)) / (0.08 + r * r * 0.28); if (r > 0.45 && l < best) { best = l; bo = o; id = r; } }
      float st = smoothstep(1.0, 0.86, best); vec3 sc = mix(vec3(0.34, 0.29, 0.24), vec3(0.5, 0.45, 0.39), fract(id * 17.0)) * (0.7 + 0.5 * vnoise(p * 44.0)); c = mix(c, sc, st * 0.9); n = normalize(mix(n, vec3(-bo.x * 2.0, -bo.y * 2.6, 0.8), st * 0.75));
      float rt = 1.0 - smoothstep(0.0, 0.016, abs(fract(p.x * 1.4 + fbm(vec2(p.x * 2.0, p.y * 2.4), 3) * 0.9) - 0.5) * (0.4 + dep)); c = mix(c, vec3(0.42, 0.31, 0.19), rt * smoothstep(0.9, 0.1, dep) * 0.55);
      c *= mix(1.12, 0.6, uMoist * smoothstep(0.1, 0.6, dep)); gR = mix(0.97, 0.62, uMoist * smoothstep(0.2, 0.8, dep));
      if (uSnow > 0.5) c = mix(vec3(0.9, 0.94, 0.98), mix(c, vec3(0.6, 0.68, 0.75), 0.28), smoothstep(0.0, 0.09, dep + 0.02));
      gC = c; gN = n;`,
    land: /* glsl */ `
      vec2 p = vW.xz; float d = length(vW - cameraPosition), e = 0.05; float g = fbm(p * 0.9, 5), gx = fbm((p + vec2(e, 0.0)) * 0.9, 5), gz = fbm((p + vec2(0.0, e)) * 0.9, 5);
      vec3 n = normalize(vNw + vec3(g - gx, 0.0, g - gz) / e * 0.35 * exp(-d * 0.012));
      vec2 f = floor((p + (vec2(fbm(p * 0.03, 3), fbm(p * 0.03 + 7.0, 3)) - 0.5) * 26.0) / vec2(19.0, 14.0)); float k = hash(f);
      vec3 lush = mix(vec3(0.062, 0.12, 0.026), vec3(0.14, 0.2, 0.05), g), dry = mix(vec3(0.27, 0.2, 0.085), vec3(0.42, 0.32, 0.15), g);
      vec3 c = mix(lush, dry, clamp(uDry * 0.7 + (k - 0.5) * 0.8 + (g - 0.5) * 0.5, 0.0, 1.0)); c = mix(c, uC0 * 0.7, step(0.86, k) * 0.7); c *= 0.75 + 0.5 * fbm(p * 4.0, 3); if (uTex > 0.5) c *= clamp(mix(vec3(1.0), vec3(dot(texture2D(tGrass, p * 0.21).rgb, vec3(0.333)) / 0.043), 0.7), 0.35, 2.2);
      if (uSnow > 0.5) c = mix(vec3(0.8, 0.85, 0.91) * (0.85 + 0.2 * g), c * 0.6, smoothstep(0.66, 0.8, g) * 0.4);
      c *= mix(1.0, 0.72, uWet); gC = c; gN = n; gR = 0.95;`,
  }[mode];
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = "varying vec3 vW, vNw;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz; vNw = normalize(mat3(modelMatrix) * objectNormal);");
    sh.fragmentShader = `varying vec3 vW, vNw; uniform vec3 uC0, uC1, uC2; uniform float uWet, uSnow, uMoist, uCrack, uDry, uTex; uniform sampler2D tSoil, tCrack, tSnow, tGrass; vec3 gC, gN; float gR = 0.95;\n${NOISE}
      float H(vec2 p){ float r = 1.0 - abs(vnoise(p * 3.3) * 2.0 - 1.0); return fbm(p * 1.9, 4) * 0.5 + fbm(p * 7.0 + 9.0, 3) * 0.32 + r * 0.16 + vnoise(p * 24.0) * 0.07; }\n` + sh.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>\n { ${BODY} } diffuseColor.rgb = gC;`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = gR;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz);");
  };
  m.customProgramCacheKey = () => "ground-" + mode;
  return m;
}

const FS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
export const RAYS = { // light shafts: smear the brightest sky away from the sun; anything in front blocks it
  uniforms: { tDiffuse: { value: null }, uSun: { value: new THREE.Vector2(0.8, 0.6) }, uK: { value: 0 } }, vertexShader: FS,
  fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform vec2 uSun; uniform float uK; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); if (uK > 0.01) { vec2 dv = (uSun - vUv) * 0.82 / 30.0, p = vUv; float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5); p += dv * j; vec3 s = vec3(0.0); float w = 1.0; for (int i = 0; i < 30; i++) { vec3 t = texture2D(tDiffuse, clamp(p, 0.001, 0.999)).rgb; s += min(max(t - 0.72, 0.0), 2.5) * w; w *= 0.955; p += dv; } c.rgb += s / 30.0 * uK; } gl_FragColor = c; }`,
};
export const GRADE = { // the colour grade: warm light, cool shade, a soft shoulder, a vignette and a breath of grain
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uWarm: { value: 0.3 }, uSat: { value: 1.2 } }, vertexShader: FS,
  fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform float uT, uWarm, uSat; varying vec2 vUv;
    void main(){ vec2 q = vUv - 0.5; vec3 c; c.r = texture2D(tDiffuse, vUv + q * 0.0011).r; c.g = texture2D(tDiffuse, vUv).g; c.b = texture2D(tDiffuse, vUv - q * 0.0011).b;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uSat);
      vec3 hi = vec3(1.0 + 0.05 * uWarm, 1.0 + 0.012 * uWarm, 1.0 - 0.06 * uWarm), lo = vec3(0.965, 0.995, 1.06); c *= mix(lo, hi, smoothstep(0.08, 0.7, l));
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.34); c *= 1.0 - dot(q, q) * 0.42;
      float g = fract(sin(dot(gl_FragCoord.xy + fract(uT) * 91.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; c += g * 0.022 * (1.0 - l * 0.6);
      gl_FragColor = vec4(c, 1.0); }`,
};
