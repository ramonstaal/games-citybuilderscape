// Modelled buildings, made with Meshy. Each one takes the place of the simple version built from primitives.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// file: [building + house level it replaces, width on the map in tiles, height scale]
const BUILT = { house: ['house7', 1.9, 1], insula: ['house10', 2.8, .85], temple: ['jupiter0', 4.75, 1], bathhouse: ['bath0', 3.85, 1.1], town: ['town0', 4.85, 1] };
export const FLAMES = { jupiter: [[-1.17, 1.05, 2.05], [1.17, 1.05, 2.05]] }; // where small fires burn, from the middle of the building

const drop = (g, test) => { const p = g.attributes.position, ix = g.index.array, keep = []; for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; if (!t.every(v => test(p.getX(v), p.getY(v), p.getZ(v)))) keep.push(...t); } g.setIndex(keep); };
function fit(g, wide, tall) { // stand it on the ground, centred, at the size of its plot; the extra attributes match the primitive kit
  g.computeBoundingBox(); const { min, max } = g.boundingBox, k = wide / Math.max(max.x - min.x, max.z - min.z), n = g.attributes.position.count;
  g.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2).scale(k, k * tall, k);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('tuv', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-1), 3)); return g;
}
function join(g, extra) { // add a part made with the kit; it keeps the kit's own material
  extra.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(extra.attributes.position.count * 2), 2)); const flat = g.toNonIndexed(); for (const a of Object.keys(flat.attributes)) if (!extra.attributes[a]) flat.deleteAttribute(a);
  return mergeGeometries([flat, extra], true);
}
export async function load(geos, Kit, mat, dull) { // a model that fails to load leaves the simple building in place
  const io = new GLTFLoader();
  await Promise.all(Object.entries(BUILT).map(async ([f, [id, wide, tall]]) => { try {
    let mesh; (await io.loadAsync(`assets/built/${f}.glb`)).scene.traverse(o => { if (o.isMesh) mesh = o; });
    const skin = new THREE.MeshStandardMaterial({ map: mesh.material.map, roughness: .85, side: THREE.DoubleSide }), old = skin.clone(); old.color.set('#9a8f80'); skin.map.anisotropy = 4;
    let g = mesh.geometry; if (f === 'temple') drop(g, (x, y, z) => y > -.205 && y < -.1 && Math.abs(Math.abs(x) - .235) < .05 && z > .36); // painted flames
    g = fit(g, wide, tall);
    if (f === 'temple') g = join(g, new Kit().roof(2.95, .84, 3.5, 0, 3.1, -.25, undefined, 1).box(4.32, .265, 4.3, 0, 0, -.17, '#a99a80|stone').box(3.82, .555, 3.75, 0, 0, -.2, '#a99a80|stone').box(3.2, .7, 3.1, 0, 0, -.22, '#a99a80|stone').done()); // tiles over the rough roof, and stone where the steps have gaps
    g.computeBoundingSphere(); g.userData = g.groups.length ? { skin: [skin, mat], old: [old, dull] } : { skin, old }; geos[id] = g;
  } catch (e) { console.warn('No model for', f, e); } }));
}
