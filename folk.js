// The people: simple figures built from primitives (soldiers, and a fallback for the rest), then the modelled characters. Kit comes from view.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const { PI, sin, cos } = Math, LINE = '#ffffff';
// what a part is made of; the shader colours skin, hair and cloth for each person
const FIXED = 0, CLOTH = 1, SKIN = 2, HAIR = 3, WRAP = 4;

const BODY = [[.03, .104], [.12, .092], [.22, .084], [.3, .073], [.38, .088], [.42, .084], [.447, .058], [.458, .03]]; // robe outline

export function figures(Kit) {
  class Fig extends Kit {
    part = FIXED; limb = [0, 0];
    as(part, swing = 0, pivot = 0) { this.part = part; this.limb = [swing, pivot]; return this; }
    add(...a) { super.add(...a); const g = this.g.at(-1), n = g.attributes.position.count; g.deleteAttribute('tuv'); g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n).fill(this.part), 1)); g.setAttribute('limb', new THREE.BufferAttribute(Float32Array.from({ length: n * 2 }, (_, i) => this.limb[i % 2]), 2)); return this; }
    orb(rx, ry, rz, x, y, z, c = LINE, n = 10) { return this.add(new THREE.SphereGeometry(1, n, Math.ceil(n * .7)).scale(rx, ry, rz), x, y, z, c); }
    drape(prof, pleat = .06, c = LINE, sz = .8) { // cloth hanging in folds; prof is [height, radius] from the hem up
      const n = 36, v = [], ix = []; prof.forEach(([y, r]) => { const fold = pleat * Math.max(0, 1 - (y - prof[0][0]) / .34); for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, k = r * (1 + fold * cos(a * 9)); v.push(sin(a) * k, y, cos(a) * k * sz); } });
      for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return this.add(g, 0, 0, 0, c);
    }
    limbs(long) { // legs with sandals, bare arms
      for (const s of [-1, 1]) { const w = s * (long ? .4 : 1); this.as(SKIN, w, .22).cyl(.018, .2, s * .04, .02, 0, LINE, .028, 7).as(FIXED, w, .22).box(.038, .018, .078, s * .04, 0, .014, '#6b4527').box(.042, .01, .012, s * .04, .05, .004, '#6b4527');
        this.as(SKIN, -s * (long ? .5 : 1), .43).add(new THREE.CylinderGeometry(.022, .016, .2, 7).rotateZ(s * .17), s * .1, .33, 0, LINE).orb(.024, .024, .024, s * .083, .42, 0, LINE, 8).orb(.017, .022, .018, s * .118, .222, 0, LINE, 7); }
      return this;
    }
    head({ beard, hair = 'short', big = 1 } = {}) {
      const y = .5 + (big - 1) * .06, k = big; this.as(SKIN).cyl(.026, .06, 0, .425, 0, LINE, .024, 8).orb(.061 * k, .072 * k, .065 * k, 0, y, 0, LINE, 14).orb(.011 * k, .016 * k, .014 * k, 0, y - .006 * k, .067 * k, LINE, 6);
      for (const s of [-1, 1]) this.as(SKIN).orb(.01 * k, .016 * k, .012 * k, s * .061 * k, y, 0, LINE, 6).as(FIXED).orb(.0125 * k, .0085 * k, .006 * k, s * .024 * k, y + .008 * k, .057 * k, '#f3ece0', 7).orb(.0066 * k, .0076 * k, .005 * k, s * .024 * k, y + .008 * k, .0615 * k, '#2a1a12', 6).as(HAIR).box(.024 * k, .006 * k, .008 * k, s * .024 * k, y + .022 * k, .058 * k, LINE);
      this.as(FIXED).box(.022 * k, .006 * k, .006 * k, 0, y - .034 * k, beard ? .068 : .055 * k, '#9c4a3c').as(HAIR);
      if (beard) this.orb(.046, beard === 'long' ? .052 : .034, .036, 0, y - (beard === 'long' ? .062 : .05), .032, LINE, 9).box(.036, .008, .01, 0, y - .026, .06, LINE);
      const cap = (r, open, tilt) => this.add(new THREE.SphereGeometry(r * k, 14, 7, 0, PI * 2, 0, open).scale(.94, 1.06, 1).rotateX(tilt), 0, y + .006 * k, -.004 * k, LINE);
      cap(.07, 1.6, -.5);
      if (hair === 'curls') for (let i = 0; i < 13; i++) { const a = i * 2.4, r = Math.sqrt(i / 13); this.orb(.02 * k, .019 * k, .02 * k, sin(a) * .058 * r * k, y + (.076 - .05 * r * r) * k, (cos(a) * .056 * r - .012) * k, LINE, 6); }
      if (hair === 'bun') this.orb(.031, .03, .03, 0, y + .022, -.082, LINE, 8);
      if (hair === 'braid') { this.orb(.052, .06, .03, 0, y - .03, -.045, LINE, 9); for (let i = 0; i < 4; i++) this.orb(.021 - i * .002, .024, .019, 0, y - .075 - i * .036, -.07 - (i < 2 ? .004 : 0), LINE, 7); }
      if (hair === 'tail') for (let i = 0; i < 3; i++) this.orb(.02 - i * .004, .026, .018, 0, y + (.03 - i * .034) * k, -.082 - (i ? .006 : 0), LINE, 7);
      return this;
    }
    band() { return this.as(WRAP).add(new THREE.TorusGeometry(.068, .006, 5, 18).rotateX(PI / 2 - .3).scale(.95, 1, 1.02), 0, .525, -.002, LINE); }
    belt(y, r, c = '#6b4527') { return this.as(FIXED).add(new THREE.CylinderGeometry(r, r, .013, 20, 1, true).scale(1, 1, .82), 0, y, 0, c); }
    swathe(hem, top, gap, rows = 7) { // cloth wound round the body; hem and top give its height for each side (-1 right, 1 left)
      const n = 36, v = [], ix = [], body = y => { let k = 1; while (k < BODY.length - 1 && BODY[k][0] < y) k++; const [a, p] = BODY[k - 1], [b, q] = BODY[k]; return p + (q - p) * Math.min(1, Math.max(0, (y - a) / (b - a))); };
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, x = sin(a), t = j / rows, y = hem(x) + (top(x) - hem(x)) * t, k = body(y) + gap + .004 * cos(a * 4 + t * 7); v.push(x * k, y, cos(a) * k * .84); if (i < n && j < rows) { const q = j * (n + 1) + i, u = q + n + 1; ix.push(q, q + 1, u, u, q + 1, u + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return this.add(g, 0, 0, 0, LINE);
    }
    himation() { // wool cloak: under the right arm, over the left shoulder, its end falling down the back
      const end = new THREE.BoxGeometry(.075, .27, .016, 6, 5, 1), p = end.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + sin(p.getX(i) * 170) * .006); end.computeVertexNormals();
      return this.as(WRAP).swathe(x => .17 - x * .05, x => .365 + x * .083, .013).orb(.036, .022, .064, .064, .438, 0, LINE, 10).add(end, .055, .31, -.092, LINE);
    }
  }
  const short = f => f.as(CLOTH).drape([[.165, .1], [.23, .086], [.29, .068], [.3, .07], [.37, .088], [.42, .084], [.447, .058], [.458, .026]]).as(WRAP).drape([[.163, .1025], [.182, .0985]]);
  const long = f => f.as(CLOTH).drape([[.03, .104], [.12, .092], [.22, .08], [.3, .07], [.38, .084], [.42, .08], [.447, .055], [.458, .026]], .08).as(WRAP).drape([[.028, .1065], [.048, .104]], .08);
  const peplos = f => long(f).as(CLOTH).drape([[.245, .094], [.3, .078], [.37, .09], [.422, .084], [.448, .058], [.459, .027]], .07).belt(.302, .08, '#c9a24a');
  const work = f => f.as(CLOTH).drape([[.165, .1], [.23, .086], [.29, .07], [.31, .07]]).as(SKIN).drape([[.295, .064], [.37, .083], [.42, .08], [.447, .055], [.458, .026]], 0).as(CLOTH).swathe(() => .295, x => .365 + x * .08, .005, 5);
  const hat = f => f.as(FIXED).add(new THREE.CylinderGeometry(.118, .124, .008, 18), 0, .552, -.004, '#c9a860').orb(.058, .042, .058, 0, .556, -.004, '#d3b46c', 12).add(new THREE.CylinderGeometry(.06, .06, .01, 14), 0, .563, -.004, '#7a4a2c');
  const F = () => new Fig(), all = {
    chiton: short(F().limbs()).belt(.296, .073).head({ hair: 'curls' }).band(),
    bearded: short(F().limbs()).belt(.296, .073).head({ beard: 'short', hair: 'curls' }),
    elder: long(F().limbs(1)).himation().head({ beard: 'long', hair: 'curls' }),
    worker: hat(work(F().limbs()).belt(.3, .075).head({ beard: 'short' })),
    slave: work(F().limbs()).belt(.3, .075).head({ hair: 'curls' }),
    matron: peplos(F().limbs(1)).head({ hair: 'bun' }).band(),
    maiden: peplos(F().limbs(1)).head({ hair: 'braid' }).as(FIXED).add(new THREE.TorusGeometry(.066, .005, 5, 18, PI).rotateX(-.5), 0, .53, .006, '#d8a73a'),
    veiled: long(F().limbs(1)).himation().head({ hair: 'short' }).as(WRAP).add(new THREE.SphereGeometry(.08, 16, 9, 0, PI * 2, 0, 1.75).scale(.98, 1.08, 1.02).rotateX(-.62), 0, .506, -.008, LINE).drape([[.3, .074], [.4, .072], [.46, .058], [.5, .062]].map(([y, r]) => [y, r]), .05, LINE, .01),
    boy: short(F().limbs()).belt(.296, .073).head({ hair: 'curls', big: 1.22 }),
    girl: peplos(F().limbs(1)).head({ hair: 'tail', big: 1.22 }),
    hoplite: short(F().limbs()).as(FIXED).drape([[.27, .08], [.3, .079], [.37, .096], [.42, .09], [.45, .06]], 0, '#d9cba6').drape([[.27, .083], [.284, .0825]], 0, '#8a2f22').head({ beard: 'short' }).as(FIXED).add(new THREE.SphereGeometry(.079, 14, 8, 0, PI * 2, 0, 1.75).scale(.96, 1.08, 1.02).rotateX(-.42), 0, .508, -.003, '#b98a3c').box(.012, .05, .014, 0, .486, .069, '#b98a3c').as(CLOTH).add(new THREE.TorusGeometry(.086, .016, 6, 12, PI * .95).rotateY(PI / 2).rotateX(-.35).scale(.7, 1, 1), 0, .52, 0, LINE),
  };
  return Object.fromEntries(Object.entries(all).map(([k, f]) => [k, f.done()]));
}

const vec = c => { const k = new THREE.Color(c); return `vec3(${[k.r, k.g, k.b].map(v => v.toFixed(4)).join()})`; }, list = a => `vec3[${a.length}](${a.map(vec).join()})`;
const TONE = ['#e2b48e', '#cf9a70', '#b87f55', '#96623f'], LOCKS = ['#2b1a12', '#4a2e1c', '#6d4527', '#1c1614', '#a5733c', '#9a948a'], WOOL = ['#f1e8d4', '#a63a2c', '#2f5673', '#d39a35', '#6e7a3c', '#6c3a5c', '#efe6d0', '#3d7a78'];
// look: [skin, hair, second cloth], each 0 to 1. Arms and legs swing with distance covered, so people who stand still stand still.
export const material = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide }); m.onBeforeCompile = s => {
  s.vertexShader = 'attribute vec2 limb; attribute float part; attribute vec3 look;\n' + s.vertexShader
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += sin(instanceMatrix[3].x * 9. + instanceMatrix[3].z * 7.) * limb.x * (limb.y - position.y) * .8;')
    .replace('#include <color_vertex>', `const vec3 TONE[${TONE.length}] = ${list(TONE)}; const vec3 LOCKS[${LOCKS.length}] = ${list(LOCKS)}; const vec3 WOOL[${WOOL.length}] = ${list(WOOL)};
int pt = int(part + .5); vec3 dye = pt == ${CLOTH} ? instanceColor : pt == ${SKIN} ? TONE[int(look.x * ${TONE.length - .01})] : pt == ${HAIR} ? LOCKS[int(look.y * ${LOCKS.length - .01})] : pt == ${WRAP} ? WOOL[int(look.z * ${WOOL.length - .01})] : vec3(1.);
vColor.rgb = color.rgb * dye;`);
}; m.customProgramCacheKey = () => 'folk'; return m; };

// ---------- modelled people ----------
// Rigged characters made with Meshy. Each walk is baked to a small texture of bone matrices, so the graphics card poses the whole crowd.
// Row 0 is standing still; rows 1 to STEPS are one full walk cycle. look.x picks the row.
export const STEPS = 32;
const CAST = { chiton: 'craftsman', bearded: 'craftsman', worker: 'farmhand', slave: 'farmhand', elder: 'elder', matron: 'matron', maiden: 'weaver', veiled: 'priestess', girl: 'girl', boy: 'boy' }, TALL = .58;

const posed = (m, tex) => { m.onBeforeCompile = s => {
  s.uniforms.bones = { value: tex };
  s.vertexShader = `uniform highp sampler2D bones; attribute vec4 skinIndex, skinWeight; attribute vec3 look; mat4 pose;
mat4 bone(float i) { int x = int(i + .5) * 4, y = int(look.x + .5); return mat4(texelFetch(bones, ivec2(x, y), 0), texelFetch(bones, ivec2(x + 1, y), 0), texelFetch(bones, ivec2(x + 2, y), 0), texelFetch(bones, ivec2(x + 3, y), 0)); }
` + s.vertexShader
    .replace('void main() {', 'void main() {\npose = bone(skinIndex.x) * skinWeight.x + bone(skinIndex.y) * skinWeight.y + bone(skinIndex.z) * skinWeight.z + bone(skinIndex.w) * skinWeight.w;')
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(mat3(pose) * objectNormal);')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = (pose * vec4(transformed, 1.)).xyz;');
}; m.customProgramCacheKey = () => 'posed'; return m; };

function bake({ scene, animations: [clip] }) {
  let mesh; scene.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
  const { bones, boneInverses } = mesh.skeleton, n = bones.length, data = new Float32Array(n * 16 * (STEPS + 1)), g = mesh.geometry, box = new THREE.Box3().setFromBufferAttribute(g.attributes.position);
  const k = TALL / (box.max.y - box.min.y), size = new THREE.Matrix4().makeScale(k, k, k), M = new THREE.Matrix4(), mix = new THREE.AnimationMixer(scene), sum = bones.map(() => ({ p: new THREE.Vector3(), q: new THREE.Vector4() })), Q = new THREE.Vector4();
  const write = row => { scene.updateMatrixWorld(true); bones.forEach((b, i) => M.multiplyMatrices(size, b.matrixWorld).multiply(boneInverses[i]).toArray(data, (row * n + i) * 16)); };
  mix.clipAction(clip).play();
  for (let f = 0; f < STEPS; f++) { mix.setTime(f / STEPS * clip.duration); write(f + 1); bones.forEach((b, i) => { Q.copy(b.quaternion); if (Q.dot(sum[i].q) < 0) Q.negate(); sum[i].q.add(Q); sum[i].p.add(b.position); }); }
  mix.stopAllAction(); bones.forEach((b, i) => { b.position.copy(sum[i].p).divideScalar(STEPS); b.quaternion.copy(sum[i].q.normalize()); }); write(0); // the middle of the walk is a natural way to stand
  const tex = new THREE.DataTexture(data, n * 4, STEPS + 1, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  g.userData = { skin: posed(new THREE.MeshStandardMaterial({ map: mesh.material.map, roughness: .85, side: THREE.DoubleSide }), tex), shade: posed(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), tex) };
  return g;
}
export async function load(kin) { // swap in the modelled people; anyone who fails to load keeps their simple figure
  const io = new GLTFLoader(), got = {};
  await Promise.all([...new Set(Object.values(CAST))].map(async f => { try { got[f] = bake(await io.loadAsync(`assets/folk/${f}.glb`)); } catch (e) { console.warn('No model for', f, e); } }));
  for (const n in CAST) if (got[CAST[n]]) kin[n] = got[CAST[n]];
}
