// Modelled buildings, made with Meshy. Each one takes the place of the simple version built from primitives.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// file: the buildings it stands in for, each [id + house level, width on the map in tiles, height scale]
export const BUILT = {
  shack: [['house1', 1.5, .9], ['shack0', 1.6, .9]], hut: [['house2', 1.55, 1], ['house3', 1.7, 1.05], ['house4', 1.85, 1.1]], house: [['house5', 1.6, .85], ['house6', 1.75, .92], ['house7', 1.9, 1]],
  insula: [['house8', 2.45, .7], ['house9', 2.62, .78], ['house10', 2.8, .85], ['insula0', 2.45, .7]], domus: [['house11', 3.4, 1.05], ['house12', 3.62, 1.15], ['house13', 3.85, 1.25]], villa: [['house14', 4.8, 1]], palace: [['house15', 5.8, 1]],
  temple: [['jupiter0', 4.75, 1], ['mars0', 4.75, 1], ['venus0', 4.75, 1]], shrine: [['mercury0', 2.7, .78], ['diana0', 2.7, .78], ['mithras0', 2.7, .78]], bathhouse: [['bath0', 3.85, 1.1], ['spa0', 3.85, 1.25]], town: [['town0', 4.85, 1]],
  well: [['well0', .95, 1.1]], cistern: [['cistern0', 1.9, 1]], warehouse: [['warehouse0', 3.85, .85]], granary: [['granary0', 3.85, .8]], woodcutter: [['wood0', 2.9, 1]], quarry: [['stone0', 2.9, 1], ['iron0', 2.9, 1], ['marble0', 2.9, 1]],
  farmhouse: ['goat', 'geese', 'flax', 'olive', 'wheat', 'grape', 'fruit', 'date'].map(f => [f + '0', 1.8, 1.1]), market: [['market0', 3.85, 1.15]], taverna: [['taverna0', 2.9, 1]],
  foodshop: ['butcher', 'fishmonger', 'fruiter', 'winery', 'dater', 'gooser', 'florist'].map(f => [f + '0', 2.85, .95]), clothier: ['tunics', 'tailor', 'dressmaker', 'barber'].map(f => [f + '0', 2.85, .95]),
  carpenter: ['carpenter', 'cabinet'].map(f => [f + '0', 2.85, .95]), furnace: ['bakery', 'blower', 'swords', 'javelins'].map(f => [f + '0', 2.85, .95]), mill: ['mill', 'press'].map(f => [f + '0', 2.85, 1.05]),
  amphitheatre: [['amphi0', 4.85, 1], ['amphi20', 6.8, 1.05]], coliseum: [['coliseum0', 7.8, 1.2]], circus: [['circus0', 6.85, 1.2], ['maximus0', 8.8, 1.3]], theatre: [['theatre0', 4.85, .9]],
  senate: [['senate0', 5.85, 1]], pantheon: [['pantheon0', 5.8, 1]], library: [['library0', 3.85, 1], ['greatlib0', 4.85, 1.1]], lighthouse: [['lighthouse0', 3.6, .9]], fort: [['fort0', 5.85, 1]],
  fountain: [['fount10', 1.9, 1], ['fount20', 2.85, 1]], statue: [['stat10', .52, 1], ['stat20', .66, 1], ['stat30', 1.08, 1]],
};
const ALTAR = (x, y, z) => z > .32; // stood off the edge of the shrine's plot
const TURN = { warehouse: Math.PI / 2, circus: Math.PI / 2 }; // models whose front came out on the side
const BOWLS = [[-1.17, 1.05, 2.05], [1.17, 1.05, 2.05]];
export const FLAMES = { jupiter: BOWLS, mars: BOWLS, venus: BOWLS, lighthouse: [[0, 4.5, 0, .75]] }; // where small fires burn, from the middle of the building, and their size

const drop = (g, test) => { const p = g.attributes.position, ix = g.index.array, keep = []; for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; if (!t.every(v => test(p.getX(v), p.getY(v), p.getZ(v)))) keep.push(...t); } g.setIndex(keep); };
function fit(g, wide, tall) { // stand it on the ground, centred, at the size of its plot; the extra attributes match the primitive kit
  g.computeBoundingBox(); const { min, max } = g.boundingBox, k = wide / Math.max(max.x - min.x, max.z - min.z), n = g.attributes.position.count;
  g.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2).scale(k, k * tall, k);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('tuv', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-1), 3)); return g;
}
function join(g, extra) { // add a part made with the kit; it keeps the kit's own material
  extra.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(extra.attributes.position.count * 2), 2)); const flat = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(flat.attributes)) if (!extra.attributes[a]) flat.deleteAttribute(a);
  return mergeGeometries([flat, extra], true);
}
export async function load(geos, Kit, mat, dull, extra) { // a model that fails to load leaves the simple building in place; extra(id) gives kit parts that go with a model
  const io = new GLTFLoader();
  await Promise.all(Object.entries(BUILT).map(async ([f, uses]) => { try {
    let mesh; (await io.loadAsync(`assets/built/${f}.glb`)).scene.traverse(o => { if (o.isMesh) mesh = o; });
    const skin = new THREE.MeshStandardMaterial({ map: mesh.material.map, roughness: .85, side: THREE.DoubleSide }), old = skin.clone(); let raw = mesh.geometry; old.color.set('#9a8f80'); skin.map.anisotropy = 4;
    if (f === 'temple') drop(raw, (x, y, z) => y > -.205 && y < -.1 && Math.abs(Math.abs(x) - .235) < .05 && z > .36); // painted flames
    if (f === 'shrine') { drop(raw, ALTAR); raw = raw.toNonIndexed(); } // so the altar no longer counts towards its size
    if (f === 'circus') raw.scale(1.35, 1, 1); // broader, to fill its square plot
    if (TURN[f]) raw.rotateY(TURN[f]);
    for (const [id, wide, tall] of uses) {
      let g = fit(raw.clone(), wide, tall); const name = id.replace(/^house\d+$|\d$/, ''), k = f === 'temple' ? new Kit().roof(2.95, .84, 3.5, 0, 3.1, -.25, undefined, 1).box(4.32, .265, 4.3, 0, 0, -.17, '#a99a80|stone').box(3.82, .555, 3.75, 0, 0, -.2, '#a99a80|stone').box(3.2, .7, 3.1, 0, 0, -.22, '#a99a80|stone') : extra(name, wide); // tiles over the rough roof, and stone where the steps have gaps
      if (f === 'foodshop') drop(g, (x, y, z) => z > .56 && y > .085 && y < 1.25); // the shared awning and baskets make way for each shop's own
      if (f === 'farmhouse') g.translate(-.98, .04, -1.18);
      if (k) g = join(g, k.done());
      g.computeBoundingSphere(); g.userData = g.groups.length ? { skin: [skin, mat], old: [old, dull] } : { skin, old }; geos[id] = g;
    }
  } catch (e) { console.warn('No model for', f, e); } }));
}
