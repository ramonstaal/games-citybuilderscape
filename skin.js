// Surfaces: texture loading and the shader patches that use them. Knows nothing about the game.
import * as THREE from 'three';

// name: [world units one repeat covers, how much of the photo's own colour to keep, relief, roughness, contrast]
const SURF = { roof: [1.7, .55, 1, .85], thatch: [1.3, .1, 1.2, 1], plaster: [2.4, .15, .5, .95], marble: [2.2, .5, .4, .5], stone: [2, .5, 1, .9], cobble: [2, .5, .8, 1, .85], wood: [1.1, .4, .8, .9], grass: [3.2, .1, .4, 1, .45], sand: [3.5, .15, .5, 1] };
export const NAMES = Object.keys(SURF), LAYER = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const PX = 512, MID = 110; // colour is stored relative to its average (MID), so textures add detail and the palette sets the hue
const array = fill => { const t = new THREE.DataArrayTexture(new Uint8Array(PX * PX * 4 * NAMES.length).fill(fill), PX, PX, NAMES.length); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; return t; };
const tCol = array(MID), tNor = array(128), time = { value: 0 };
export const tick = t => time.value = t;

async function pixels(url, g) { const i = new Image(); i.src = url; await i.decode(); g.drawImage(i, 0, 0, PX, PX); return g.getImageData(0, 0, PX, PX).data; }
export async function load() { // a texture that fails to load leaves its surface plain
  const g = Object.assign(document.createElement('canvas'), { width: PX, height: PX }).getContext('2d', { willReadFrequently: true }), size = PX * PX * 4;
  for (let i = 3; i < tNor.image.data.length; i += 4) tNor.image.data[i - 1] = 255;
  await Promise.all(NAMES.map(async (n, l) => {
    try {
      const c = await pixels(`assets/${n}_diff.jpg`, g), m = [0, 0, 0], keep = SURF[n][1], o = tCol.image.data; for (let i = 0; i < size; i++) if (i % 4 < 3) m[i % 4] += c[i] / (PX * PX); const avg = (m[0] + m[1] + m[2]) / 3;
      for (let i = 0; i < size; i += 4) { const v = 1 + ((c[i] + c[i + 1] + c[i + 2]) / 3 / avg - 1) * (SURF[n][4] || 1); for (let k = 0; k < 3; k++) o[l * size + i + k] = Math.min(255, (v * (1 - keep) + c[i + k] / m[k] * keep) * MID); }
      tNor.image.data.set(await pixels(`assets/${n}_nor.jpg`, g), l * size);
    } catch (e) { console.warn('No texture for', n, e); }
  }));
  tCol.needsUpdate = tNor.needsUpdate = true;
}

// Box-projects a non-indexed geometry: u runs level, v runs up the slope. Round walls stay continuous.
export function project(geo, layer, shift = 0) {
  const p = geo.attributes.position, out = new Float32Array(p.count * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), k = layer < 0 ? 1 : 1 / SURF[NAMES[layer]][0], r = v => Math.round(v * 1e4) / 1e4 + 0;
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); n.copy(c).sub(b).cross(a.clone().sub(b)).normalize();
    const flat = Math.abs(n.y) > .995, h = Math.hypot(n.x, n.z) || 1, ux = r(n.z / h), uz = r(-n.x / h), arc = flat ? 0 : Math.atan2(r(n.x), r(n.z)) * n.dot(a);
    [a, b, c].forEach((q, j) => { const u = flat ? q.x : q.x * ux + q.z * uz + arc, v = flat ? q.z : q.y / h; out.set([(u + shift) * k, v * k, layer], (i + j) * 3); });
  }
  geo.setAttribute('tuv', new THREE.BufferAttribute(out, 3)); return geo;
}

const HEAD = `uniform highp sampler2DArray tCol, tNor;
vec3 detail(vec3 q) { vec3 d = texture(tCol, q).rgb * ${(255 / MID).toFixed(4)}; return d * d; }
vec3 relief(vec3 n, vec3 m, vec2 uv, float k) {
  vec3 p = -vViewPosition, q0 = dFdx(p), q1 = dFdy(p), q1p = cross(q1, n), q0p = cross(n, q0); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float d = max(dot(T, T), dot(B, B)); m = m * 2. - 1.; m.xy *= k;
  return d == 0. ? n : normalize((T * m.x + B * m.y) * inversesqrt(d) + n * max(m.z, .2)); }
`;
const patch = (m, key, fn) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, { tCol: { value: tCol }, tNor: { value: tNor }, time }); fn(s); }; m.customProgramCacheKey = () => key; return m; };
const swap = (src, pairs) => pairs.reduce((s, [a, b]) => s.replace(`#include <${a}>`, `#include <${a}>\n${b}`), src);

export const surface = m => patch(m, 'surface', s => { // needs the tuv attribute from project()
  s.vertexShader = 'attribute vec3 tuv; varying vec3 vT;\n' + swap(s.vertexShader, [['begin_vertex', `vT = tuv;
#ifdef USE_INSTANCING
if (tuv.z == ${LAYER.cobble}.) vT.xy = (instanceMatrix * vec4(position, 1.)).xz / ${SURF.cobble[0].toFixed(1)}; // paving runs on across tiles
#endif`]]);
  const table = i => `float[${NAMES.length}](${NAMES.map(n => SURF[n][i].toFixed(2)).join()})`;
  s.fragmentShader = 'varying vec3 vT;\n' + swap(s.fragmentShader, [['clipping_planes_pars_fragment', HEAD],
    ['color_fragment', 'float on = step(-.5, vT.z); int li = int(max(vT.z, 0.) + .5); vec3 tq = vec3(vT.xy, float(li)); diffuseColor.rgb *= mix(vec3(1.), detail(tq), on);'],
    ['roughnessmap_fragment', `const float ROU[${NAMES.length}] = ${table(3)}; roughnessFactor = mix(roughnessFactor, ROU[li], on);`],
    ['normal_fragment_maps', `const float REL[${NAMES.length}] = ${table(2)}; vec3 nm = texture(tNor, tq).xyz; if (on > .5) normal = relief(normal, nm, vT.xy, REL[li]);`]]);
});

export const ground = m => patch(m, 'ground', s => { // attribute bare: 0 grass, 1 sand
  s.vertexShader = 'attribute float bare; varying vec3 vT;\n' + swap(s.vertexShader, [['begin_vertex', 'vT = vec3(position.xz, bare);']]);
  s.fragmentShader = 'varying vec3 vT;\n' + swap(s.fragmentShader, [['clipping_planes_pars_fragment', HEAD],
    ['color_fragment', `vec3 g1 = vec3(vT.xy / 3.2, ${LAYER.grass}.), g2 = vec3(vT.yx / 11.3, ${LAYER.grass}.), s1 = vec3(vT.xy / 3.5, ${LAYER.sand}.), s2 = vec3(vT.yx / 12.7, ${LAYER.sand}.); float bw = smoothstep(.15, .85, vT.z);
diffuseColor.rgb *= mix(detail(g1) * mix(vec3(1.), detail(g2), .5), detail(s1) * mix(vec3(1.), detail(s2), .5), bw);`],
    ['normal_fragment_maps', 'normal = relief(normal, mix(texture(tNor, g1).xyz, texture(tNor, s1).xyz, bw), vT.xy, .55);']]);
});

function ripples() { // tiling normal map from a sum of waves
  const n = 256, d = new Uint8Array(n * n * 4), w = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, f = 2 + i * .55; w.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), i * 1.7, 1 / (1 + f * .5)]); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let sx = 0, sy = 0; for (const [a, b, p, k] of w) { const c = Math.cos((a * x + b * y) / n * Math.PI * 2 + p) * k; sx += a * c; sy += b * c; } d.set([128 + Math.max(-127, Math.min(127, sx * 11)), 128 + Math.max(-127, Math.min(127, sy * 11)), 255, 255], (y * n + x) * 4); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// wet: texture of how wet each tile is; bed: GLSL turning that into depth below ground; box: [offset, size] of the texture in tiles
export const water = (m, wet, bed, [off, size], level) => patch(m, 'water', s => {
  Object.assign(s.uniforms, { tWet: { value: wet }, tRip: { value: ripples() } });
  s.vertexShader = 'varying vec2 vW;\n' + swap(s.vertexShader, [['begin_vertex', 'vW = (modelMatrix * vec4(position, 1.)).xz;']]);
  s.fragmentShader = 'varying vec2 vW; uniform sampler2D tWet, tRip; uniform float time;\n' + swap(s.fragmentShader, [
    ['color_fragment', `float wt = texture(tWet, (vW + ${off.toFixed(1)}) / ${size.toFixed(1)}).r, deep = ${bed} - ${level.toFixed(2)};
vec2 r1 = texture(tRip, vW / 7. + time * vec2(.012, .017)).xy - .5, r2 = texture(tRip, vW.yx / 4.3 - time * vec2(.019, .008)).xy - .5, rip = r1 + r2;
diffuseColor.rgb = mix(vec3(.13, .42, .42), vec3(.025, .17, .23), smoothstep(.05, .65, deep)); diffuseColor.a = mix(.45, .93, smoothstep(.0, .45, deep));
float lap = deep - .035 - .025 * sin(time * .9 + vW.x * .7 + vW.y * .5) - rip.x * .07, foam = (1. - smoothstep(.0, .05, abs(lap))) * .55; diffuseColor = mix(diffuseColor, vec4(.86, .92, .88, .9), foam);`],
    ['normal_fragment_maps', 'normal = normalize(normal + (viewMatrix * vec4(rip.x, 0., rip.y, 0.)).xyz * .38);']]);
});

// Legs and arms swing with distance covered, so people who stand still stand still.
export const walker = m => patch(m, 'walker', s => { s.vertexShader = 'attribute vec2 limb;\n' + swap(s.vertexShader, [['begin_vertex', '#ifdef USE_INSTANCING\ntransformed.z += sin(instanceMatrix[3].x * 9. + instanceMatrix[3].z * 7.) * limb.x * (limb.y - position.y) * .8;\n#endif']]); });

export function sky(R) { // soft daylight for reflections and fill
  const g = new THREE.SphereGeometry(10, 24, 16), p = g.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color(), stops = ['#8a7a58', '#e6e2d2', '#a9c3d6'].map(x => new THREE.Color(x));
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 10; k.copy(stops[1]).lerp(stops[h < 0 ? 0 : 2], Math.min(1, Math.abs(h) * 1.6)).toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const s = new THREE.Scene(); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); const gen = new THREE.PMREMGenerator(R), t = gen.fromScene(s).texture; gen.dispose(); return t;
}
