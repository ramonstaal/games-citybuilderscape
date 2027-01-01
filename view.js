// Rendering only: reads S, never changes it. Models are built from primitives, except those that folk.js and models.js load.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { N, DEF, HOUSES, GOODS } from './data.js';
import * as G from './sim.js';
import * as K from './skin.js';
import * as Folk from './folk.js';
import * as Models from './models.js';
import * as Tree from './tree.js';

const C = { plaster: '#e6d3b1', ochre: '#d3a55c', red: '#a8452f', tile: '#b85c3c', tile2: '#9d4a31', thatch: '#b89a5c', wood: '#7a573a', dark: '#46342a', stone: '#bdb4a2', marble: '#efe9dc', gold: '#d8a73a', green: '#5f7f3a', deep: '#3f5f34', water: '#4a98a0', soil: '#8a6a43', sand: '#d8c08c' };
const { PI, sin, cos, max, min, hypot, floor, round } = Math;
const SKIN = {}; // palette colour -> surface; 'colour|surface' overrides it
for (const [l, ...cs] of [['roof', C.tile, C.tile2], ['thatch', C.thatch], ['plaster', C.plaster, C.ochre, C.red], ['marble', C.marble, '#dccfb4', '#efe9dc'], ['stone', C.stone], ['wood', C.wood, C.dark, '#94704c'], ['grass', C.green, C.deep, '#7f9a4a', '#93a052', '#8a9560'], ['sand', C.soil, C.sand]]) for (const c of cs) SKIN[c] = K.LAYER[l];
const rough = (x, y, z) => { const v = sin(x * 91.7 + y * 47.3 + z * 73.1) * 43758.5; return v - floor(v); };

// ---------- tiny modelling kit ----------
class Kit {
  g = [];
  add(geo, x, y, z, c, ry = 0, leafy) {
    const four = geo.parameters?.radialSegments === 4, [hex, surf] = c.split('|'); geo = geo.index ? geo.toNonIndexed() : geo; geo.deleteAttribute('uv'); if (four) geo.computeVertexNormals(); if (ry) geo.rotateY(ry);
    K.project(geo, surf ? K.LAYER[surf] : SKIN[hex] ?? -1, (x + z) * .37); geo.computeBoundingBox(); const { min: lo, max: hi } = geo.boundingBox, tall = hi.y - lo.y, p = geo.attributes.position, n = p.count, col = new THREE.Color(hex), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const t = (p.getY(i) - lo.y) / tall, k = leafy ? .55 + .6 * t : tall > .4 && y + lo.y < .35 ? .72 + .28 * min(1, t) : 1; a[i * 3] = col.r * k; a[i * 3 + 1] = col.g * k; a[i * 3 + 2] = col.b * k; } // shade towards the foot
    geo.translate(x, y, z); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.g.push(geo); return this;
  }
  box(w, h, d, x, y, z, c, ry) { return this.add(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, c, ry); }
  cyl(r, h, x, y, z, c, r2 = r, n = 10) {
    if (c !== C.marble || h < r * 7) return this.add(new THREE.CylinderGeometry(r2, r, h, n), x, y + h / 2, z, c);
    const b = min(.09, h * .08), w = r * 2.7; // slender marble: a column with base, taper and capital
    return this.box(w, b, w, x, y, z, c).add(new THREE.CylinderGeometry(r * .82, r, h - b * 2.6, 10, 1, true), x, y + h / 2 - b * .3, z, c).add(new THREE.CylinderGeometry(r * 1.3, r * .85, b * .8, 10, 1, true), x, y + h - b * 1.2, z, c).box(w, b * .8, w, x, y + h - b * .8, z, c);
  }
  ball(r, x, y, z, c) { return this.add(new THREE.IcosahedronGeometry(r, 1), x, y, z, c); }
  roof(w, h, d, x, y, z, c = C.tile, turn) { // gable, ridge along x
    const a = w / 2, b = d / 2, tiled = c === C.tile || c === C.tile2, ry = turn ? PI / 2 : 0, part = (v, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); this.add(g, x, y, z, c, ry); };
    part([[-a, 0, b], [a, 0, b], [a, h, 0], [-a, 0, b], [a, h, 0], [-a, h, 0], [a, 0, -b], [-a, 0, -b], [-a, h, 0], [a, 0, -b], [-a, h, 0], [a, h, 0]], c);
    const e = tiled ? a - .06 : a; part([[e, 0, b], [e, 0, -b], [e, h, 0], [-e, 0, -b], [-e, 0, b], [-e, h, 0]], tiled ? turn ? C.marble : C.plaster : c);
    if (tiled || c === C.thatch) { const q = tiled ? .05 : .09; this.add(new THREE.CylinderGeometry(q, q, w + .02, 6).rotateZ(PI / 2), x, y + h, z, c, ry); for (const s of [-1, 1]) this.add(new THREE.BoxGeometry(w, .05, .05).translate(0, 0, s * b), x, y, z, tiled ? C.tile2 : c, ry); }
    return this;
  }
  pyr(w, h, x, y, z, c = C.tile) { return this.add(new THREE.ConeGeometry(w * .7071, h, 4, 1).rotateY(PI / 4), x, y + h / 2, z, c); }
  cols(w, d, h, y, n, m, c = C.marble, r = .09) { for (let i = 0; i < n; i++) for (const s of [-1, 1]) this.cyl(r, h, -w / 2 + w * i / (n - 1), y, s * d / 2, c, r * .85, 7); for (let i = 1; i < m - 1; i++) for (const s of [-1, 1]) this.cyl(r, h, s * w / 2, y, -d / 2 + d * i / (m - 1), c, r * .85, 7); return this; }
  windows(w, d, y, n, c = C.dark) { for (let i = 0; i < n; i++) { const t = -w / 2 + w * (i + .5) / n; for (const s of [-1, 1]) { this.box(.2, .3, .04, t, y, s * (d / 2 + .01), c).box(.28, .04, .1, t, y - .04, s * (d / 2 + .02), C.marble); this.box(.04, .3, .2, s * (w / 2 + .01), y, t * d / w, c).box(.1, .04, .28, s * (w / 2 + .02), y - .04, t * d / w, C.marble); } } return this; }
  leaf(r, x, y, z, c, flat = .85) { // ragged clump of foliage
    const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i), k = .8 + .36 * rough(round(a / r * 50) + x * 9, round(b / r * 50), round(d / r * 50) + z * 9); p.setXYZ(i, a * k, b * k * flat, d * k); }
    return this.add(g, x, y, z, c, 0, 1);
  }
  tree(x, z, h = 1, c = C.green) {
    for (const [part, tint, leafy] of [[Tree.wood, C.wood], [Tree.leaf, c, 1]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Tree.v.map(n => n * .00118 * h), 3)); g.setIndex(part); g.computeVertexNormals(); this.add(g, x, 0, z, tint, 0, leafy); }
    return this;
  }
  cypress(x, z, h = 1.2) {
    const g = new THREE.CylinderGeometry(.015 * h, .1 * h, h, 9, 7), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h + .5, a = Math.atan2(p.getX(i), p.getZ(i)), q = t > .99 ? .005 : .155 * h * sin(PI * min(1, t * .8 + .2) ** .8) * (.82 + .34 * rough(round(sin(a) * 9), round(t * 20), round(cos(a) * 9))); p.setX(i, sin(a) * q); p.setZ(i, cos(a) * q); }
    g.computeVertexNormals(); return this.cyl(.04, .2, x, 0, z, C.wood).add(g, x, .1 + h / 2, z, C.deep, 0, 1);
  }
  ring(r1, r2, h, y, c, n = 28, sx = 1, sz = 1) { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, PI * 2); const o = new THREE.Path(); o.absarc(0, 0, r2, 0, PI * 2, true); s.holes.push(o); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: n }); g.rotateX(-PI / 2); g.scale(sx, 1, sz); return this.add(g, 0, y, 0, c); }
  done() { const g = mergeGeometries(this.g); g.computeBoundingSphere(); return g; }
}
const court = (k, s, h, wall, roof, th = 1) => { const o = (s - th) / 2; for (const q of [-1, 1]) k.box(s, h, th, 0, 0, q * o, wall).roof(s + .2, .4, th + .25, 0, h, q * o, roof).box(th, h, s - th * 2, q * o, 0, 0, wall).roof(s - th * 2 + .5, .36, th + .2, q * o, h, 0, roof, 1); return k; };
function house(k, l) {
  if (l === 1) return k.box(1.1, .55, .9, 0, 0, 0, C.wood).roof(1.35, .5, 1.2, 0, .55, 0, C.thatch).box(.25, .4, .05, 0, 0, .46, C.dark).box(.4, .2, .3, .65, 0, .5, C.soil);
  if (l < 5) { const w = 1 + l * .13, r = l === 4 ? C.tile : C.thatch; k.box(w, .7, 1.1, 0, 0, 0, l > 2 ? C.plaster : C.ochre).roof(w + .25, .5, 1.4, 0, .7, 0, r).box(.26, .48, .05, 0, 0, .56, C.dark); if (l > 2) k.box(.5, .5, .5, -.6, 0, .5, C.ochre).box(.62, .06, .6, -.6, .5, .5, r); return k; }
  if (l < 8) { const h = [.9, 1.05, 1.5][l - 5]; k.box(1.5, h, 1.15, 0, 0, -.2, C.plaster).box(1.52, .25, 1.17, 0, 0, -.2, C.red).roof(1.75, .5, 1.4, 0, h, -.2, C.tile).box(.3, .5, .05, 0, 0, .39, C.dark).box(.7, .55, .5, .4, 0, .6, C.ochre).box(.82, .07, .62, .4, .55, .6, C.tile2); if (l > 5) k.windows(1.5, 1.15, h - .4, 2).tree(-.65, .7, .7); return k; }
  if (l < 11) { const f = l - 6, h = f * .62; k.box(2.6, h, 2.6, 0, 0, 0, l === 9 ? C.ochre : C.plaster).box(2.64, .5, 2.64, 0, 0, 0, C.red); for (let i = 1; i < f; i++) k.windows(2.6, 2.6, i * .62 + .15, 4).box(2.7, .05, 2.7, 0, i * .62, 0, C.stone); for (const x of [-.8, 0, .8]) k.box(.4, .42, .05, x, 0, 1.32, C.dark); return k.pyr(2.95, .75, 0, h, 0); }
  if (l < 14) { court(k, 3.7, 1 + (l - 11) * .25, l === 12 ? C.ochre : C.marble, C.tile, 1.05).box(1.5, .08, 1.5, 0, 0, 0, C.stone).box(.9, .1, .9, 0, 0, 0, C.water).box(3.74, .3, 3.74, 0, 0, 0, C.red).box(.5, .8, .08, 0, 0, 1.88, C.dark); for (const x of [-.45, .45]) k.cyl(.08, .95, x, 0, 1.98, C.marble); if (l === 13) k.box(1.5, .6, 1.1, 0, 1.4, -1.3, C.plaster).roof(1.7, .4, 1.3, 0, 2, -1.3); return k; }
  if (l === 14) { court(k, 3.9, 1.3, C.marble, C.tile, 1.1).cols(4.3, 4.3, 1, 0, 7, 7).box(4.6, .1, 4.6, 0, 0, 0, C.stone).box(1, .14, 1, 0, 0, 0, C.water).box(1.6, .8, 1.2, 0, 1.4, -1.4, C.ochre).roof(1.9, .45, 1.45, 0, 2.2, -1.4); for (const x of [-2.2, 2.2]) k.cypress(x, 2.2); return k; }
  court(k.box(5.6, .3, 5.6, 0, 0, 0, C.stone), 4.7, 1.9, C.marble, C.tile, 1.2).cols(5.2, 5.2, 1.5, .3, 9, 9).box(2.4, 1.5, 1.7, 0, 1.9, -1.7, C.marble).roof(2.8, .6, 2, 0, 3.4, -1.7).box(1.5, .4, 1.5, 0, 0, 0, C.water).box(1.4, 2.3, .5, 0, .3, 2.45, C.red).roof(.6, .6, 1.8, 0, 2.6, 2.45, C.gold, 1); for (const x of [-2.5, 2.5]) k.cypress(x, 2.6, 1.6); return k;
}
const GC = { fish: '#8fb3c4', goat: '#e6dcc8', meat: '#b02f2a', bread: '#d2a65a', fruit: '#f09a2a', dates: '#7d4a2c', goose: '#ddd8c8', wine: '#6f2d45', flour: '#e9e2cf', tunic: '#4f7d8c', toga: '#efe6d8', dress: '#b0567a', oil: '#8d8f3c', bed: '#8d6a45', recliner: '#a5562f', glass: '#6fb0a8', flowers: '#d26a86', sword: '#8b9198', javelin: '#9a7a4a', wood: '#7a573a', stone: '#b0a898', iron: '#8a5a44', marble: '#efe9dc', wheat: '#d9b44c', grapes: '#5d3a63', olives: '#6d7436', linen: '#cfd3b0', rfruit: '#f0a63c', rdates: '#8a5a34', rgoose: '#e6e2d6' };
function shop(k, c, tall) { k.box(2.5, 1.1, 1.8, 0, 0, -.3, C.plaster).box(2.54, .28, 1.84, 0, 0, -.3, C.red).roof(2.8, .6, 2.1, 0, 1.1, -.3).box(1.9, .7, .05, 0, .1, .62, C.dark); for (let i = 0; i < 5; i++) k.box(.42, .05, .7, -.84 + i * .42, .92, .95, i % 2 ? '#efe3c8' : c); for (const x of [-.95, .95]) k.cyl(.04, .92, x, 0, 1.25, C.wood); k.box(1.4, .35, .3, 0, 0, 1, C.wood); for (let i = 0; i < 4; i++) k.ball(.13, -.5 + i * .33, .42, 1, c); if (tall) k.box(.4, 1.2, .4, .8, 1, -.7, C.tile2).box(.24, .06, .24, .8, 2.2, -.7, C.dark); return k; }
function hall(k, s, wall, o = {}) { const w = s - .5, h = o.h || 1.3; k.box(w, h, w * .8, 0, 0, -.1 * s, wall).box(w + .04, .3, w * .8 + .04, 0, 0, -.1 * s, C.red).roof(w + .3, .7, w * .8 + .3, 0, h, -.1 * s, o.roof || C.tile).windows(w, w * .8, .6, 0).box(.5, .8, .06, 0, 0, w * .4 - .1 * s + .02, C.dark); if (o.porch) { for (let i = 0; i < 4; i++) k.cyl(.08, .9, -w / 2 + .2 + i * (w - .4) / 3, 0, s / 2 - .25, C.marble); k.box(w, .1, .6, 0, .9, s / 2 - .42, C.tile2); } return k; }
const pen = (k, s) => { for (const q of [-1, 1]) for (const y of [.18, .4]) k.box(s, .06, .06, 0, y, q * s / 2, C.wood).box(.06, .06, s, q * s / 2, y, 0, C.wood); return k; };
const beast = (k, x, z, c, h = .3, l = .5) => {
  const lump = (a, b, d, px, py) => k.add(new THREE.IcosahedronGeometry(1, 2).scale(a, b, d), px, py, z, c);
  lump(l * .56, h * .4, h * .38, x, h * .95); lump(h * .2, h * .34, h * .2, x + l * .5, h * 1.2); lump(h * .32, h * .22, h * .2, x + l * .5 + h * .25, h * 1.45);
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(h * .07, h * .8, x + a * l * .36, 0, z + b * h * .22, c, h * .1, 6); return k;
};
function temple(k, s, big) { const w = s - .5; k.box(w, .2, w, 0, 0, 0, C.stone).box(w - .3, .2, w - .3, 0, .2, 0, C.stone); const h = big ? 1.9 : 1.2; k.box(w - 1.2, h, w - 1.4, 0, .4, -.15, C.plaster).cols(w - .6, w - .6, h, .4, big ? 6 : 4, big ? 7 : 5, C.marble, big ? .13 : .09).box(w - .35, .22, w - .35, 0, .4 + h, 0, C.marble).roof(w - .2, big ? 1 : .7, w - .2, 0, .62 + h, 0, C.tile, 1); return k.box(.5, h * .8, .08, 0, .4, w / 2 - .75, big ? C.gold : C.dark); }
function arena(k, s, tiers, c) { const r = s / 2 - .2; k.cyl(r * .55, .08, 0, 0, 0, C.sand, r * .55, 28); for (let i = 0; i < tiers + 2; i++) k.ring(r, r * (.58 + .42 * i / (tiers + 2)), .38, i * .38, i % 2 ? c : C.stone); const n = 16 + tiers * 4; for (let f = 0; f <= tiers; f++) for (let i = 0; i < n; i++) { const a = i / n * PI * 2; k.box(.28, .4, .08, sin(a) * r, .12 + f * .62, cos(a) * r, C.dark, a); } return k; }
function circus(k, s) { const L = s - .4, W = s * .62; k.box(L, .1, W, 0, 0, 0, C.sand); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) k.box(L, .35, .4, 0, i * .35, q * (W / 2 + .15 + i * .35), i % 2 ? C.marble : C.stone); for (let i = 0; i < 3; i++) k.box(.4, .35, W, -L / 2 - .05 + i * -.02, i * .35, 0, C.stone); k.box(L * .6, .25, .3, 0, 0, 0, C.red); for (const x of [-1, 0, 1]) k.box(.18, x ? .8 : 1.8, .18, x * L * .25, .2, 0, C.gold); return k; }
const statue = (k, h) => { // robed figure with a spear
  k.box(.5 * h, .34 * h, .5 * h, 0, 0, 0, C.stone).box(.56 * h, .05 * h, .56 * h, 0, .34 * h, 0, C.marble);
  k.cyl(.15 * h, .4 * h, 0, .39 * h, 0, C.marble, .09 * h, 12).cyl(.09 * h, .24 * h, 0, .79 * h, 0, C.marble, .13 * h, 12).box(.32 * h, .06 * h, .13 * h, 0, 1.01 * h, 0, C.marble).cyl(.035 * h, .07 * h, 0, 1.06 * h, 0, C.marble).ball(.075 * h, 0, 1.18 * h, 0, C.marble);
  return k.box(.06 * h, .32 * h, .07 * h, -.17 * h, .74 * h, 0, C.marble).box(.06 * h, .07 * h, .26 * h, .17 * h, .95 * h, .1 * h, C.marble).box(.025 * h, .95 * h, .025 * h, .17 * h, .39 * h, .22 * h, C.gold).box(.2 * h, .5 * h, .04 * h, -.04 * h, .5 * h, -.12 * h, C.marble, .15);
};
const obel = (k, h, w) => k.box(w * 2, .25, w * 2, 0, 0, 0, C.stone).add(new THREE.CylinderGeometry(w * .5, w, h, 4).rotateY(PI / 4), 0, .25 + h / 2, 0, '#c98f63').add(new THREE.ConeGeometry(w * .5, w, 4).rotateY(PI / 4), 0, .25 + h + w / 2, 0, C.gold);
function garden(k, s, o = {}) { k.box(s - .1, .06, s - .1, 0, 0, 0, '#7f9a4a'); if (s < 2) return k.box(.7, .22, .7, 0, 0, 0, C.green).ball(.14, .1, .3, 0, '#d26a86').ball(.12, -.18, .28, .15, C.gold); k.box(s - .2, .08, .3, 0, 0, 0, C.sand).box(.3, .08, s - .2, 0, 0, 0, C.sand); for (const x of [-1, 1]) for (const z of [-1, 1]) { const q = s * .27; k.box(s * .3, .24, s * .3, x * q, 0, z * q, C.green).ball(.14, x * q, .32, z * q, x * z > 0 ? '#d26a86' : C.gold); if (s > 2) k.cypress(x * (s / 2 - .3), z * (s / 2 - .3)); } if (o.water) k.box(s * .55, .14, s * .55, 0, 0, 0, C.stone).box(s * .47, .16, s * .47, 0, 0, 0, C.water); return k; }
function fountain(k, s) { const r = s / 2 - .2; return k.cyl(r, .3, 0, 0, 0, C.marble, r, 20).cyl(r * .88, .32, 0, 0, 0, C.water, r * .88, 20).cyl(.12, .9 * s / 2, 0, .2, 0, C.marble).cyl(.15, .12, 0, .2 + .9 * s / 2, 0, C.marble, r * .45, 14).ball(.13, 0, .45 + .9 * s / 2, 0, '#bfe3e2'); }
function arch(k, s) { const w = s * .3; for (const q of [-1, 1]) k.box(w, s * .9, s * .4, q * (s / 2 - w / 2), 0, 0, C.marble); return k.box(s, s * .35, s * .45, 0, s * .9, 0, C.marble).box(s * .8, .1, s * .47, 0, s * 1.02, 0, C.gold); }
const towerM = (k, h, c, top) => { k.box(1.3, h, 1.3, 0, 0, 0, c).box(1.6, .15, 1.6, 0, h, 0, C.wood); for (const x of [-.65, .65]) for (const z of [-.65, .65]) k.box(.1, .7, .1, x, h, z, C.wood); return k.pyr(1.9, .6, 0, h + .7, 0, top).box(.35, .6, .05, 0, 0, .66, C.dark); };
function farm(k, id, bare) { // bare: only the field, for the modelled farmhouse
  const gc = GC[DEF[id].out] || C.green; k.box(3.8, .05, 3.8, 0, 0, 0, C.soil); if (!bare) k.box(1.3, .8, 1, -1.1, 0, -1.2, C.plaster).roof(1.5, .5, 1.25, -1.1, .8, -1.2);
  if (id === 'goat' || id === 'geese') { pen(k, 3.6).box(3.4, .07, 3.4, 0, 0, 0, '#93a052'); for (const [x, z] of [[.4, .2], [1, -.8], [-.6, 1], [.9, 1.1], [-1.1, .3]]) id === 'goat' ? beast(k, x, z, x > .5 ? '#6f5a48' : '#e6dcc8') : k.ball(.15, x, .2, z, '#f1ede2').box(.05, .25, .05, x + .1, .25, z, '#f1ede2'); return k; }
  const orchard = /olive|fruit|date/.test(id);
  for (let i = 0; i < 6; i++) for (let j = 0; j < (orchard ? 5 : 1); j++) { const z = -1.6 + i * .64, x0 = z < -.5 ? .9 : 0, w = z < -.5 ? 1.8 : 3.4;
    if (!orchard) k.box(w, id === 'grape' ? .5 : .3, id === 'grape' ? .16 : .38, x0, .04, z, id === 'grape' ? '#6d7d3c|grass' : id === 'flax' ? '#8fa3b8|grass' : gc + '|thatch'); else if (!(i % 2) && (z > -.5 || j > 2)) { const x = -1.5 + j * .75; if (id === 'date') { k.cyl(.05, .9, x, 0, z, C.wood); for (let q = 0; q < 5; q++) k.box(.42, .04, .1, x + sin(q * 1.26) * .17, .9, z + cos(q * 1.26) * .17, C.deep, q * 1.26 - PI / 2); } else k.tree(x, z, .72, id === 'olive' ? '#8a9560' : C.green).ball(.1, x + .15, .6, z + .18, gc); } }
  return k;
}
const crates = (k, c, s) => { for (const [x, z, h] of [[.9, 1, .4], [.4, 1.1, .3], [1, .45, .55]]) k.box(.4, h, .4, x * s / 3, 0, z * s / 3, c); return k; };
function model(id, l) {
  const k = new Kit(), d = DEF[id], s = d.s;
  if (id === 'house') return house(k, l); if (id === 'shack') return house(k, 1); if (id === 'insula') return house(k, 8);
  if (d.farm) return farm(k, id);
  if (/^stat/.test(id)) return statue(k, [1, 1.25, 1.9][id[4] - 1]); if (d.kind === 'fountain') return fountain(k, s); if (/^gard/.test(id)) return garden(k, s); if (d.god) return temple(k, s, s > 4);
  if (d.cat === 'com' && id !== 'barber' && id !== 'mill') return shop(k, GC[d.out] || C.red, d.hot || id === 'press');
  switch (id) {
    case 'town': return hall(k.box(4.8, .2, 4.8, 0, 0, 0, C.stone).box(4, 1.7, 2.4, 0, .2, -.8, C.marble).box(4.04, .35, 2.44, 0, .2, -.8, C.red), .5, C.red).roof(4.4, .9, 2.8, 0, 1.9, -.8).box(1, 3.2, 1, -1.4, .2, -.9, C.plaster).pyr(1.3, .7, -1.4, 3.4, -.9).cols(3.6, .01, 1.2, .2, 6, 2).box(4, .15, 1.1, 0, 1.4, .1, C.tile2).box(.5, .5, .5, 1.3, .2, 1.6, C.stone).cyl(.13, .5, 1.3, .7, 1.6, C.gold, .08).box(.24, .07, .1, 1.3, 1.16, 1.6, C.gold).ball(.075, 1.3, 1.3, 1.6, C.gold).box(.025, .75, .025, 1.44, .7, 1.66, C.gold);
    case 'road': return k.box(1, .08, 1, 0, 0, 0, '#a3957d|cobble');
    case 'bridge': return k.box(1, .2, 1, 0, .3, 0, C.stone).box(1, .25, .1, 0, .5, .45, C.marble).box(1, .25, .1, 0, .5, -.45, C.marble).box(.3, .4, .9, 0, 0, 0, C.stone);
    case 'aqueduct': return k.box(1, .3, .4, 0, 1.5, 0, C.ochre).box(1, .05, .2, 0, 1.8, 0, C.water).box(.28, 1.5, .36, -.4, 0, 0, C.stone).box(.28, 1.5, .36, .4, 0, 0, C.stone).box(1, .2, .36, 0, 1.3, 0, C.stone);
    case 'cistern': return k.box(1.7, .9, 1.7, 0, 0, 0, C.stone).box(1.8, .12, 1.8, 0, .9, 0, C.marble).box(1.3, .14, 1.3, 0, .92, 0, C.water).box(.4, .5, .05, 0, 0, .86, C.red);
    case 'well': return k.cyl(.32, .4, 0, 0, 0, C.stone).cyl(.24, .42, 0, 0, 0, C.water).box(.06, .9, .06, -.3, 0, 0, C.wood).box(.06, .9, .06, .3, 0, 0, C.wood).roof(.9, .3, .6, 0, .9, 0, C.tile);
    case 'warehouse': return crates(hall(k, 4, C.ochre, { h: 1.2 }), C.wood, 4);
    case 'granary': k.box(3.6, .12, 3.6, 0, 0, 0, C.stone); for (const x of [-.85, .85]) for (const z of [-.85, .85]) k.cyl(.7, 1.3, x, .1, z, C.plaster, .7, 14).cyl(.82, .6, x, 1.4, z, C.thatch, .05, 14); return k;
    case 'wood': k.box(1.2, .7, 1, -.6, 0, -.6, C.wood).roof(1.4, .5, 1.25, -.6, .7, -.6, C.thatch); for (let i = 0; i < 6; i++) k.box(1.4, .2, .2, .4, (i / 3 | 0) * .2, .4 + i % 3 * .24, i % 2 ? '#94704c' : C.wood); return k;
    case 'stone': case 'iron': case 'marble': k.box(1, .8, .9, -.8, 0, -.8, C.plaster).roof(1.2, .4, 1.1, -.8, .8, -.8); for (const [x, z, h] of [[.6, .6, .5], [.1, .9, .35], [.9, 0, .7], [-.6, .7, .3]]) k.box(.5, h, .5, x, 0, z, GC[id] + '|sand', x); return k.box(.08, 1.6, .08, .3, 0, -.6, C.wood).box(1.1, .08, .08, .6, 1.5, -.6, C.wood);
    case 'boatyard': case 'shipyard': k.box(s - .3, .1, s - .3, 0, 0, 0, C.wood).box(1.1, .9, .9, -s / 4, .1, -s / 4, C.plaster).roof(1.3, .5, 1.15, -s / 4, 1, -s / 4); return k.box(s * .5, .35, .6, .2, .25, s * .2, '#94704c').box(.06, s * .4, .06, .2, .4, s * .2, C.wood);
    case 'jetty': return k.box(1.9, .12, 1.2, 0, .1, 0, C.wood).box(.7, .6, .7, -.5, .2, 0, C.ochre).roof(.9, .3, .9, -.5, .8, 0, C.thatch).box(.9, .18, .32, .4, 0, .75, '#94704c');
    case 'mill': return k.box(2.3, 1, 2, 0, 0, 0, C.plaster).roof(2.6, .6, 2.3, 0, 1, 0).cyl(.5, .3, .6, 0, 1.15, C.stone).cyl(.35, .3, .6, .3, 1.15, C.stone, .2);
    case 'barber': return shop(k, '#5b8a9a');
    case 'taverna': return shop(k, C.gold).box(1.2, 1, 1.2, -.5, 1.1, -.4, C.ochre).pyr(1.5, .5, -.5, 2.1, -.4);
    case 'piazza': k.box(2.96, .07, 2.96, 0, 0, 0, '#d9c7a0|marble'); for (let i = 0; i < 9; i++) if (i % 2) k.box(.9, .08, .9, (i % 3 - 1) * .96, 0, ((i / 3 | 0) - 1) * .96, '#b9603f|marble'); return k.cyl(.45, .16, 0, 0, 0, C.marble);
    case 'theatre': for (let i = 0; i < 5; i++) { const sh = new THREE.Shape(); sh.absarc(0, 0, 2.3, 0, PI); sh.absarc(0, 0, .9 + i * .28, PI, 0, true); const g = new THREE.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: false, curveSegments: 18 }); g.rotateX(-PI / 2); k.add(g, 0, i * .3, .3, i % 2 ? C.marble : C.stone); } return k.box(4, 1.2, .6, 0, 0, 1.6, C.plaster).cols(3.6, .01, 1, .1, 7, 2).roof(4.2, .4, .9, 0, 1.2, 1.6);
    case 'amphi': return arena(k, 5, 0, C.ochre); case 'amphi2': return arena(k, 7, 1, C.plaster); case 'coliseum': return arena(k, 8, 3, C.marble);
    case 'circus': case 'maximus': return circus(k, s);
    case 'horse': case 'charioteer': pen(k, 3.6).box(3.6, .05, 3.6, 0, 0, 0, C.sand).box(2.6, .9, 1, -.3, 0, -1.2, C.plaster).roof(2.9, .5, 1.3, -.3, .9, -1.2); return beast(beast(k, .5, .6, '#5f4030', .5, .8), -.8, .9, '#c9b08c', .5, .8);
    case 'cleaner': return k.box(1.4, .7, 1, 0, 0, -.2, C.plaster).roof(1.6, .4, 1.2, 0, .7, -.2).cyl(.18, .3, .5, 0, .6, C.wood);
    case 'bath': case 'spa': return k.box(3.6, 1, 3.6, 0, 0, 0, C.plaster).box(3.64, .3, 3.64, 0, 0, 0, C.red).box(3.7, .1, 3.7, 0, 1, 0, C.stone).add(new THREE.SphereGeometry(id === 'spa' ? 1.25 : 1, 16, 8, 0, PI * 2, 0, PI / 2), 0, 1.1, -.5, C.tile).box(2, .13, .8, 0, 1, 1.1, C.water).box(.6, .7, .06, 0, 0, 1.82, C.dark);
    case 'library': case 'greatlib': { const w = s - .4; k.box(w, .25, w, 0, 0, 0, C.stone).box(w - .6, 1.7, w - 1, 0, .25, -.2, C.marble).roof(w - .3, .7, w - .6, 0, 1.95, -.2); for (let i = 0; i < 6; i++) k.cyl(.1, 1.5, -w / 2 + .4 + i * (w - .8) / 5, .25, w / 2 - .25, C.marble); return k.box(w - .3, .2, .7, 0, 1.75, w / 2 - .45, id === 'library' ? C.red : C.gold); }
    case 'senate': return temple(k, 6, 1).box(5.7, .1, 5.7, 0, 0, 0, C.gold);
    case 'market': k.box(3.7, .06, 3.7, 0, 0, 0, '#d9c7a0|marble'); for (const [x, z, c] of [[-1, -1, C.red], [1, -1, '#4f7d8c'], [-1, .9, C.gold], [1, .9, C.green]]) { for (const a of [-.5, .5]) for (const b of [-.4, .4]) k.box(.06, .9, .06, x + a, 0, z + b, C.wood); k.roof(1.3, .35, 1.1, x, .9, z, c).box(.8, .35, .5, x, 0, z, C.wood); } return k;
    case 'dock': return crates(k.box(3.8, .2, 3.8, 0, 0, 0, C.stone).box(2, 1, 1.4, -.6, .2, -.9, C.ochre).roof(2.3, .5, 1.7, -.6, 1.2, -.9), C.wood, 5).box(.1, 1.8, .1, 1.2, .2, -.8, C.wood).box(1.2, .1, .1, 1.5, 1.9, -.8, C.wood);
    case 'watch': return towerM(k, 1.9, C.stone, C.tile); case 'fire': return towerM(k, 1.3, C.red, C.gold);
    case 'tower': k.box(1.8, 2, 1.8, 0, 0, 0, C.stone); for (const x of [-.75, 0, .75]) for (const z of [-.75, 0, .75]) if (x || z) k.box(.4, .3, .4, x, 2, z, C.stone); return k;
    case 'wall': return k.box(1, 1.1, 1, 0, 0, 0, C.stone).box(.45, .25, 1, -.27, 1.1, 0, '#a89f8d|stone');
    case 'gate': return k.box(.2, 1.5, 1, -.4, 0, 0, C.stone).box(.2, 1.5, 1, .4, 0, 0, C.stone).box(1, .35, 1, 0, 1.3, 0, C.wood);
    case 'fort': court(k.box(5.6, .06, 5.6, 0, 0, 0, C.sand), 5.4, 1, C.stone, C.tile2, .6); for (const x of [-2.4, 2.4]) for (const z of [-2.4, 2.4]) k.box(1, 1.8, 1, x, 0, z, C.stone).pyr(1.2, .5, x, 1.8, z); return hall(k, 3, C.red);
    case 'bush1': return k.leaf(.27, 0, .18, 0, C.green); case 'bush2': return k.leaf(.38, 0, .28, 0, C.green).leaf(.24, .25, .2, .2, C.deep);
    case 'tree1': return k.tree(0, 0, 1); case 'tree2': return k.tree(0, 0, 1.6);
    case 'water': return garden(k, 3, { water: 1 });
    case 'col': return k.box(.6, .2, .6, 0, 0, 0, C.stone).cyl(.17, 1.4, 0, .2, 0, C.marble).box(.5, .15, .5, 0, 1.6, 0, C.marble);
    case 'obel1': return obel(k, 1.5, .22); case 'obel2': return obel(k, 2.8, .4); case 'obelisk': return obel(k, 5, .65).box(2.7, .15, 2.7, 0, 0, 0, C.marble);
    case 'arch': return arch(k, 1); case 'arch2': return arch(k, 2.8);
    case 'lighthouse': return k.box(3.6, .5, 3.6, 0, 0, 0, C.stone).box(2, 2.4, 2, 0, .5, 0, C.marble).cyl(.8, 1.6, 0, 2.9, 0, C.plaster, .65, 8).cyl(.45, .6, 0, 4.5, 0, C.gold).pyr(1.2, .5, 0, 5.1, 0);
    case 'pantheon': k.cyl(2.3, 1.9, 0, 0, -.6, C.plaster, 2.3, 28).add(new THREE.SphereGeometry(2.2, 24, 10, 0, PI * 2, .18, PI / 2 - .18), 0, 1.9, -.6, C.stone).box(3.6, .15, 1.6, 0, 0, 2, C.stone); for (let i = 0; i < 6; i++) k.cyl(.14, 1.6, -1.5 + i * .6, .15, 2.6, C.marble); return k.box(3.6, .2, 1.7, 0, 1.75, 2, C.marble).roof(1.8, .8, 3.7, 0, 1.95, 2, C.tile, 1);
    case 'trajan': k.box(2, .9, 2, 0, 0, 0, C.marble); for (let i = 0; i < 9; i++) k.cyl(.45, .42, 0, .9 + i * .45, 0, i % 2 ? '#dccfb4' : C.marble, .45, 14); return k.box(1.1, .2, 1.1, 0, 4.95, 0, C.marble).cyl(.16, .8, 0, 5.15, 0, C.gold);
  }
  if (d.cat === 'ent' && DEF[id].out && DEF[id].w === 1 && id !== 'musician' && id !== 'chariot') { pen(k, 2.8).box(2.8, .05, 2.8, 0, 0, 0, C.sand).box(1.2, .9, .9, -.6, 0, -.8, C.stone).roof(1.4, .4, 1.1, -.6, .9, -.8); const [c, h, l2] = { crocodile: ['#5f7040', .25, 1.1], ostrich: ['#3e3634', .6, .4], lion: ['#c99a4e', .45, .8], leopard: ['#d8b765', .38, .75], giraffe: ['#d9a95a', .8, .6], elephant: ['#8d8a86', .95, 1.2] }[id]; beast(k, .3, .5, c, h, l2); if (id === 'giraffe') k.box(.14, .9, .14, .65, .8, .5, c); return k; }
  if (/mus|act|murm|thra|reti/.test(id)) return hall(k, s, { musician: '#c98a5a', actors: C.ochre }[id] || C.plaster, { porch: 1 });
  return hall(k, s, d.cat === 'sec' ? C.stone : C.plaster, { porch: d.cat === 'srv' });
}
// ---------- food shops: one shared model, told apart by awning and wares ----------
const blob = (k, a, b, d, x, y, z, c, ry = 0, tilt = 0) => k.add(new THREE.IcosahedronGeometry(1, 2).scale(a, b, d).rotateZ(tilt), x, y, z, c, ry);
const fishy = (k, s, x, y, z, c, ry = 0) => { // lying on its side, head towards +x
  blob(k, s, s * .3, s * .42, x, y, z, c, ry).add(new THREE.ConeGeometry(s * .5, s * .6, 4).scale(1, 1, .3).rotateX(PI / 2).rotateY(PI / 2).translate(-s * 1.15, 0, 0), x, y, z, c, ry);
  return k.add(new THREE.IcosahedronGeometry(s * .1, 1).translate(s * .66, s * .2, s * .1), x, y, z, C.dark, ry);
};
const ham = (k, x, y, z, s = 1) => blob(k, .1 * s, .16 * s, .1 * s, x, y, z, '#b02f2a').cyl(.022 * s, .16 * s, x, y + .12 * s, z, '#f3e8d2').add(new THREE.CylinderGeometry(.07 * s, .1 * s, .05 * s, 10), x, y + .08 * s, z, '#f0cfc0');
const crate = (k, x, z, w, d, h = .2) => k.box(w, h, d, x, .08, z, C.wood).box(w - .06, .02, d - .06, x, .08 + h, z, C.dark);
const heap = (k, x, z, w, d, r, cs, h = .2) => { crate(k, x, z, w, d, h); const n = max(2, round(w / r / 2.1)), m = max(2, round(d / r / 2.1)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.ball(r, x + (i - (n - 1) / 2) * r * 2, .08 + h + r * .7, z + (j - (m - 1) / 2) * r * 2, cs[(i + j) % cs.length]); for (let i = 0; i < n - 1; i++) k.ball(r, x + (i - (n - 2) / 2) * r * 2, .08 + h + r * 2, z, cs[(i + 1) % cs.length]); return k; };
const STALLS = { // awning colour, then the wares
  butcher: ['#8f1f1c', k => { // hams on a rail, a chopping block and cuts of meat
    for (const x of [-1.32, -.8]) k.box(.05, .95, .05, x, .08, 1.12, C.wood); k.box(.62, .05, .05, -1.06, 1, 1.12, C.wood); for (const x of [-1.24, -1.06, -.88]) ham(k, x, .74, 1.12, 1.15);
    k.cyl(.2, .3, 1.08, .08, 1.08, C.wood, .2, 12); blob(k, .16, .08, .12, 1.08, .45, 1.08, '#b02f2a', .5); k.box(.05, .05, .2, 1.12, .52, 1.06, '#f3e8d2', .5);
    k.box(1.1, .24, .3, .05, .08, 1.18, C.wood); for (let i = 0; i < 4; i++) blob(k, .11, .06, .12, -.35 + i * .27, .37, 1.18, i % 2 ? '#d5655a' : '#b02f2a').ball(.03, -.35 + i * .27, .43, 1.18, '#f3e8d2');
  }],
  fishmonger: ['#2f6f9f', k => { // fish on a wet marble slab, a big one hung up and a tub of water
    k.box(1.5, .26, .42, -.05, .08, 1.14, C.stone).box(1.56, .04, .46, -.05, .34, 1.14, '#e4f0f2'); for (let i = 0; i < 5; i++) fishy(k, .15, -.62 + i * .29, .43, 1.15, i % 2 ? '#e58a6d' : '#8fb3c4', PI / 2 + .25);
    for (const x of [-1.32, -.92]) k.box(.05, .95, .05, x, .08, .85, C.wood); k.box(.5, .05, .05, -1.12, 1, .85, C.wood); for (const x of [-1.22, -1.02]) { blob(k, .085, .26, .06, x, .68, .85, '#7fa6ba').add(new THREE.ConeGeometry(.1, .14, 4).scale(1, 1, .3).rotateZ(PI), x, .95, .85, '#7fa6ba'); }
    k.cyl(.22, .26, 1.12, .08, 1.05, C.wood, .25, 14).cyl(.22, .02, 1.12, .33, 1.05, C.water, .22, 14); fishy(k, .13, 1.12, .38, 1.05, '#8fb3c4', .7);
  }],
  fruiter: ['#3f8a3a', k => { heap(k, -.95, 1.1, .5, .4, .075, ['#c8281e', '#d8432a']); heap(k, -.38, 1.13, .5, .36, .075, ['#f0932a']); heap(k, .2, 1.13, .5, .36, .075, ['#8fbf3a', '#a9cc4a']); heap(k, .92, 1.08, .6, .42, .085, ['#f4c72e', '#f0932a']); k.tree(1.12, .72, .62, C.green); for (const [x, y, z] of [[1.28, .5, .82], [1, .56, .86], [1.16, .64, .84]]) k.ball(.05, x, y, z, '#d8432a'); }],
  dater: ['#d9a02c', k => { k.cyl(.16, .24, -1.05, .08, 1.02, '#b5603f', .2, 12).cyl(.05, .75, -1.05, .3, 1.02, C.wood); for (let q = 0; q < 7; q++) k.add(new THREE.BoxGeometry(.42, .03, .11).translate(.2, 0, 0).rotateZ(-.35), -1.05, 1.08, 1.02, C.deep, q * PI * 2 / 7); for (const x of [-.35, .25, .95]) heap(k, x, 1.12, .5, .38, .055, ['#6b3a1e', '#84502a']); }],
  gooser: ['#f0ead8', k => { for (const [x, z, a] of [[-1.05, 1.05, .5], [-.5, 1.15, -.6], [.05, 1.12, .3]]) { const dx = cos(a) * .15, dz = -sin(a) * .15; blob(k, .2, .13, .13, x, .28, z, '#fbf8ee', a).cyl(.035, .26, x + dx, .32, z + dz, '#fbf8ee').ball(.055, x + dx, .6, z + dz, '#fbf8ee').add(new THREE.ConeGeometry(.03, .1, 6).rotateZ(-PI / 2).translate(.09, 0, 0), x + dx, .59, z + dz, '#ee8a22', a).box(.03, .1, .12, x, .08, z, '#ee8a22', a); } k.box(.62, .06, .5, .98, .08, 1.02, C.wood).box(.62, .05, .5, .98, .5, 1.02, C.wood); for (let i = 0; i < 5; i++) for (const z of [.79, 1.25]) k.box(.03, .4, .03, .71 + i * .135, .1, z, C.wood); blob(k, .2, .13, .13, .98, .27, 1.02, '#fbf8ee'); }],
  winery: ['#6a2550', k => { for (const [x, z] of [[-1.15, 1], [-.85, 1.15], [-.5, 1.12]]) k.cyl(.05, .3, x, .08, z, '#c0683c', .14, 12).cyl(.14, .12, x, .38, z, '#c0683c', .06, 12).cyl(.05, .14, x, .48, z, '#c0683c', .07, 12); for (const [x, y, z] of [[.8, .25, 1.05], [1.16, .25, 1.05], [.98, .55, 1.05]]) { k.add(new THREE.CylinderGeometry(.17, .17, .46, 14).rotateX(PI / 2), x, y, z, C.wood); for (const q of [-.15, .15]) k.add(new THREE.CylinderGeometry(.18, .18, .04, 14).rotateX(PI / 2), x, y, z + q, C.dark); } heap(k, .15, 1.13, .5, .36, .055, ['#5a2a78', '#6f3a90']); }],
  florist: ['#d9628c', k => { [[-1.12, .95, '#d9486e'], [-.78, 1.15, '#f4c72e'], [-.4, 1.15, '#fbf4ee'], [0, 1.15, '#8a5cc0'], [.4, 1.15, '#d9486e'], [.8, 1.15, '#f08a3a'], [1.14, .95, '#8a5cc0']].forEach(([x, z, c]) => { k.cyl(.09, .18, x, .08, z, '#b5603f', .13, 10); blob(k, .15, .12, .15, x, .36, z, C.green); for (let i = 0; i < 6; i++) k.ball(.055, x + sin(i * 1.05) * .11, .45 + (i % 2) * .05, z + cos(i * 1.05) * .11, c); }); }],
};
function stall(id) {
  const k = new Kit(), [c, wares] = STALLS[id], pale = id === 'gooser' ? '#a9793f' : '#f3e8d2';
  for (let i = 0; i < 9; i++) { const x = -.72 + i * .18, q = i % 2 ? pale : c; k.add(new THREE.BoxGeometry(.18, .035, .58).rotateX(.36), x, 1.08, .8, q).box(.18, .13, .03, x, .85, 1.07, q); } // striped awning
  for (const x of [-.78, .78]) k.cyl(.03, .9, x, .08, 1.05, C.wood); wares(k); return k;
}
function extra(id, wide) { // kit parts that go with a modelled building: fields, and goods or rocks that tell apart those sharing a model
  const k = new Kit(), d = DEF[id], c = d && GC[d.out]; if (!d) return; if (d.farm) return farm(k, id, true);
  if (/swords|javelins/.test(id)) { k.box(.9, .06, .08, .75, .45, 1.15, C.wood); for (const x of [.32, 1.18]) k.box(.07, .5, .07, x, .06, 1.15, C.wood); for (let i = 0; i < 5; i++) id === 'swords' ? k.box(.07, .6, .02, .45 + i * .15, .12, 1.21, c).box(.16, .04, .05, .45 + i * .15, .6, 1.21, C.gold) : k.box(.03, 1, .03, .45 + i * .15, .08, 1.21, c).box(.05, .12, .02, .45 + i * .15, 1.08, 1.21, GC.sword); return k; } // a rack of weapons
  if (STALLS[id]) return stall(id);
  if (id === 'barber') return k.cyl(.17, .3, .75, .06, 1.15, C.wood, .19).cyl(.13, .34, 1.15, .06, 1.1, C.marble, .2).cyl(.17, .02, 1.15, .39, 1.1, C.water); // a stool and a basin
  if (/carpenter|cabinet/.test(id)) k.box(2.72, .05, 2.36, 0, 0, 0, C.stone); // its paving has gaps
  if (d.cat === 'com' && c && id !== 'mill') { for (const [x, z, n] of [[.95, 1.12, .3], [.6, 1.2, .24], [1.15, .8, .24]]) { k.box(n, .24, n, x, .08, z, C.wood); for (let i = 0; i < 4; i++) k.ball(n * .25, x + (i % 2 - .5) * n * .5, .34, z + ((i >> 1) - .5) * n * .5, c); } return k; }
  if (d.kind === 'fountain') return k.cyl(wide * .34, .02, 0, wide * .2, 0, C.water, wide * .34, 28); // the model's basin came out dry
  if (id === 'iron' || id === 'marble') { for (const [x, z, h] of [[1.05, .95, .42], [.72, 1.12, .3], [1.1, .55, .3], [.1, 1.1, .34]]) k.box(.4, h, .36, x, .06, z, GC[id] + '|sand', x); return k; }
}
const geos = {}; const geo = (id, l = 0) => geos[id + l] ||= (model(id, l) || new Kit().box(1, 1, 1, 0, 0, 0, C.red)).done();
const rubble = s => geos['r' + s] ||= (() => { const k = new Kit(); for (let i = 0; i < s * s * 3; i++) k.box(.3, .15 + (i % 3) * .07, .22, sin(i * 9.1) * (s / 2 - .3), 0, sin(i * 5.3 + 1) * (s / 2 - .3), i % 3 ? C.stone : C.tile2, i); return k.done(); })();

// ---------- scene ----------
let R, scene, cam, sun, land, bg = new THREE.Group(), meshes = new Map(), inst = {}, seenVer = -1, game = null, time = 0, ring, ghost, line;
const mat = K.surface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }));
export const view = { x: 40, z: 42, yaw: .6, pitch: .85, d: 34 };
export async function init(canvas) {
  await K.load();
  R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.04;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#c3d3d1'); scene.fog = new THREE.Fog('#c3d3d1', 60, 135); scene.environment = K.sky(R); scene.environmentIntensity = .55;
  cam = new THREE.PerspectiveCamera(38, 1, 1, 260); scene.add(new THREE.HemisphereLight('#dbe8f0', '#9b7f55', .75), bg);
  sun = new THREE.DirectionalLight('#ffe2b4', 3.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
  ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#8fd06a', transparent: true, opacity: .8, depthWrite: false })); ring.visible = false; scene.add(ring);
  ghost = new THREE.Mesh(geo('well'), new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .75 })); ghost.visible = false; scene.add(ghost);
  line = pool(new THREE.BoxGeometry(.94, .12, .94), new THREE.MeshBasicMaterial({ transparent: true, opacity: .65 }), 200);
  kin = Folk.figures(Kit); await Promise.all([Folk.load(kin), Models.load(geos, Kit, mat, dull, extra)]); flesh = Folk.material(); for (const n in kin) crowd[n] = people(n, 1000);
  inst.load = pool(new THREE.BoxGeometry(.17, .14, .17).translate(0, .3, .17), new THREE.MeshStandardMaterial(), 1200);
  inst.mark = pool(new THREE.ConeGeometry(.3, .6, 4).rotateX(PI), new THREE.MeshBasicMaterial(), 300); inst.fire = pool(new THREE.ConeGeometry(.35, 1.1, 6).translate(0, .5, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: .85 }), 300);
  const cv = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), g = cv.getContext('2d'), px = g.createImageData(64, 64), edge = v => { v = min(1, min(v, 63 - v) / 15); return v * v * (3 - 2 * v); }; for (let i = 0; i < 4096; i++) px.data[i * 4 + 3] = 255 * edge(i % 64) * edge(i >> 6); g.putImageData(px, 0, 0);
  inst.foot = pool(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#2a2012', map: new THREE.CanvasTexture(cv), transparent: true, opacity: .5, depthWrite: false }), 4000); // soft shadow where a building meets the ground
  addEventListener('resize', size); size();
}
function size() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), W = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), COL = new THREE.Color();
function pool(g, m, n, shadow) { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.cap = n; o.frustumCulled = false; o.castShadow = !!shadow; o.setColorAt(0, COL.set('#fff')); scene.add(o); return o; }
function put(o, x, y, z, ry, s, c, sy = s) { if (o.count >= o.cap) return; Q.setFromAxisAngle(Y, ry); o.setMatrixAt(o.count, M4.compose(V.set(x, y, z), Q, W.set(s, sy, s))); if (c) o.setColorAt(o.count, COL.set(c)); o.count++; }
const flush = o => { for (const a of [o.instanceMatrix, o.instanceColor, o.geometry.attributes.look]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, o.count * a.itemSize); a.needsUpdate = true; } }; // upload only what is in use

const PAD = 45, SPAN = N + PAD * 2, LEVEL = .2, bed = v => { v = max(0, min(1, (v - .4) / .5)); return .9 * v * v * (3 - 2 * v); };
function buildLand() {
  const S = G.S, cl = v => min(N - 1, max(0, v)), nz = G.noise(5), T = SPAN * SPAN, pal = ['#b89a58', '#7d9a45', '#dcc797', '#647f38', '#aca392', '#9a5f45', '#e8e1d2'].map(c => new THREE.Color(c)), a = new THREE.Color();
  let wet = new Float32Array(T); const tint = new Float32Array(T * 3), bare = new Float32Array(T), cell = (x, y) => min(SPAN - 1, max(0, y)) * SPAN + min(SPAN - 1, max(0, x));
  for (let i = 0; i < T; i++) { const j = cl(floor(i / SPAN) - PAD) * N + cl(i % SPAN - PAD), k = S.t[j], f = min(1, S.fert[j] * 1.35), w = k === 1 || k === 2; wet[i] = w ? 1 : 0; a.copy(pal[0]).lerp(pal[1], w ? 0 : f); if (w) a.lerp(pal[2], .8); else if (k > 2) a.lerp(pal[k], k === 3 ? .6 : .8); a.toArray(tint, i * 3); bare[i] = w || k > 3 ? 1 : k === 3 ? .1 : 1 - f; }
  for (let q = 0; q < 2; q++) { const o = new Float32Array(T); for (let i = 0; i < T; i++) { const x = i % SPAN, y = floor(i / SPAN); let v = 0; for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) v += wet[cell(x + c, y + b)] * (2 - b * b) * (2 - c * c); o[i] = v / 16; } wet = o; }
  const g = new THREE.PlaneGeometry(SPAN, SPAN, SPAN * 2, SPAN * 2).rotateX(-PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), sand = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { // blend the tile values smoothly across a finer mesh
    const gx = p.getX(i) + SPAN / 2, gy = p.getZ(i) + SPAN / 2, ux = gx - .5, uy = gy - .5, x0 = floor(ux), y0 = floor(uy), fx = ux - x0, fy = uy - y0; let w = 0, s = 0, c0 = 0, c1 = 0, c2 = 0;
    for (const [dx, dy, k] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) { const j = cell(x0 + dx, y0 + dy); w += wet[j] * k; s += bare[j] * k; c0 += tint[j * 3] * k; c1 += tint[j * 3 + 1] * k; c2 += tint[j * 3 + 2] * k; }
    const x = gx - PAD, y = gy - PAD, out = max(0, 1 - x, 1 - y, x - N + 1, y - N + 1), shore = min(1, max(0, (w - .12) / .28)), v = .9 + nz(x * .9, y * .9) * .2;
    p.setXYZ(i, x - .5, out > 1 ? max(0, min(1, out / 14) * (nz(x / 11 + 50, y / 11 + 50) * 9 - 1.2)) * (1 - shore) - bed(w) : -bed(w), y - .5);
    a.setRGB(c0, c1, c2).lerp(pal[2], shore * .8).multiplyScalar(v).toArray(col, i * 3); sand[i] = max(s, shore);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('bare', new THREE.BufferAttribute(sand, 1)); g.computeVertexNormals();
  if (land) { scene.remove(land); land.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); land.wet.dispose(); } land = new THREE.Group(); const m = new THREE.Mesh(g, K.ground(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))); m.receiveShadow = true;
  const tex = land.wet = new THREE.DataTexture(Uint8Array.from(wet, v => v * 255), SPAN, SPAN, THREE.RedFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-PI / 2), K.water(new THREE.MeshStandardMaterial({ roughness: .14, transparent: true, envMapIntensity: 1.6 }), tex, '.9 * smoothstep(.4, .9, wt)', [PAD + .5, SPAN], LEVEL)); sea.position.set(40, -LEVEL, 40); sea.receiveShadow = true; land.add(m, sea); scene.add(land);
}
const blades = () => { const v = [], c = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .05 + i * .02, x = sin(a) * r, z = cos(a) * r, h = .13 + (i % 3) * .05; v.push(x - cos(a) * .022, 0, z + sin(a) * .022, x + cos(a) * .022, 0, z - sin(a) * .022, x * 1.9, h, z * 1.9); c.push(.85, .85, .85, .85, .85, .85, 1.2, 1.2, 1.05); v.push(...v.slice(-6, -3), ...v.slice(-9, -6), ...v.slice(-3)); c.push(...c.slice(-9)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return g; };
const turf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.FrontSide });
function layer(name, g, items, shadow = true, m = mat) { // rebuild one static instanced layer
  let o = inst[name]; if (!o || o.cap < items.length) { if (o) { scene.remove(o); o.dispose(); } o = inst[name] = pool(g, m, max(64, items.length * 2), shadow); o.receiveShadow = true; } o.count = 0; for (const i of items) put(o, ...i); flush(o);
}
const GREEN = ['#ffffff', '#e4f0b8', '#f6e6b0', '#cfe6c8'];
function rebuild() {
  const S = G.S, roads = [], br = [], aq = [], tr = [], cy = [], rocks = [[], [], []], tufts = [], wat = i => S.t[i] === 1 || S.t[i] === 2, smooth = G.has('The Wheel') ? '#f3e6cc' : G.has('Engineering') ? '#f7ead6' : '#ffffff', hsh = i => (Math.imul(i + 7, 2654435761) >>> 0) / 4294967296;
  for (let i = 0; i < N * N; i++) {
    const x = i % N, y = floor(i / N), h = hsh(i);
    if (S.road[i]) { const v = S.road[G.at(x, y - 1)] || S.road[G.at(x, y + 1)]; wat(i) ? br.push([x, 0, y, v ? PI / 2 : 0, 1]) : roads.push([x, 0, y, 0, 1, smooth]); }
    if (S.aq[i]) { const hz = S.aq[G.at(x - 1, y)] || S.aq[G.at(x + 1, y)], v = S.aq[G.at(x, y - 1)] || S.aq[G.at(x, y + 1)]; if (hz || !v) aq.push([x, 0, y, 0, 1]); if (v) aq.push([x, .01, y, PI / 2, 1]); }
    if (G.occ[i] || S.road[i]) continue;
    if (S.t[i] === 3) (h < .3 ? cy : tr).push([x + h * .5 - .25, 0, y + hsh(i + 999) * .5 - .25, h * 6, .8 + h * .7, GREEN[i % 4]]);
    else if (S.t[i] > 3 && h < .75) rocks[S.t[i] - 4].push([x, 0, y, h * 9, .6 + h * .7]);
    else if (S.t[i] === 0 && h > .985) tr.push([x, 0, y, h * 50, .7 + (h - .985) * 30, GREEN[i % 4]]);
    if (S.t[i] === 0 && S.fert[i] > .3) for (let q = 0; q < 2; q++) { const u = hsh(i * 3 + q + 5e4), v = hsh(i * 3 + q + 9e4); if (u * .9 + .2 < S.fert[i]) tufts.push([x + u - .5, 0, y + v - .5, v * 6, .6 + u * .6, u > .4 ? '#8aa04a' : '#a3a552']); }
  }
  layer('road', geo('road'), roads); layer('bridge', geo('bridge'), br); layer('aq', geo('aqueduct'), aq); layer('tree', geo('tree1'), tr); layer('tuft', geos.tuft ||= blades(), tufts, false, turf); layer('cyp', cyp(), cy);
  ['stone', 'iron', 'marble'].forEach((k, i) => layer('rock' + i, boulder(k), rocks[i]));
}
const cyp = () => geos.cyp ||= new Kit().cypress(0, 0, 1.4).done(), boulder = k => geos['k' + k] ||= new Kit().box(.5, .4, .45, 0, 0, 0, GC[k] + '|sand', .4).box(.3, .25, .3, .3, 0, .25, GC[k] + '|sand', 1).done();
const topOf = b => b.over ? 1.75 : 0;
function buildings() {
  const S = G.S;
  for (const b of Object.values(S.b)) {
    const d = DEF[b.type], prog = d.wonder && b.got < 1e6 ? min(1, .06 + (b.got + b.prog / 2) / d.wonder / 2) : 1, key = [b.type, b.l, b.x, b.y, b.rot, b.top ? 1 : 0, b.s, prog.toFixed(2), b.dil ? 1 : 0].join(); let m = meshes.get(b.id);
    if (m?.key === key) continue; if (m) bg.remove(m); const g = b.type === 'rubble' ? rubble(b.s) : geo(b.type, b.l || 0);
    m = new THREE.Mesh(g, b.dil ? g.userData.old || dull : g.userData.skin || mat); m.key = key; m.bid = b.id; m.castShadow = m.receiveShadow = true; const [x, z] = G.mid(b); m.position.set(x, topOf(b) + (prog < 1 ? .06 : 0), z); m.rotation.y = -(b.rot || 0) * PI / 2; m.scale.y = prog; if (b.type === 'aqueduct') m.visible = false; bg.add(m); meshes.set(b.id, m);
  }
  for (const [id, m] of meshes) if (!S.b[id]) { bg.remove(m); meshes.delete(id); }
}
// ---------- people ----------
let kin, flesh; const crowd = {}, frac = v => v - floor(v);
function people(n, cap, to = scene) { const g = new THREE.BufferGeometry(); for (const k in kin[n].attributes) g.setAttribute(k, kin[n].attributes[k]); g.setIndex(kin[n].index); g.setAttribute('look', new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3)); const { skin, shade } = kin[n].userData, o = pool(g, skin || flesh, cap, 1); if (skin) { o.posed = true; o.customDepthMaterial = shade; } o.young = !/elder|worker|bearded|veiled/.test(n); if (to !== scene) to.add(o); return o; }
function person(o, x, y, z, r, s, c, i, row = 0) { if (o.count >= o.cap) return; if (o.posed) { o.geometry.attributes.look.setXYZ(o.count, row, 0, 0); return put(o, x, y, z, r, s, c === IDLE ? '#c4bdb2' : SHADE[i % SHADE.length]); } o.geometry.attributes.look.setXYZ(o.count, frac(i * .6180), frac(i * .7549 + .3) * (o.young ? .83 : 1), frac(i * .5698 + .1)); put(o, x, y, z, r, s, c); }
const IDLE = '#b3aa9a', SHADE = ['#ffffff', '#f1e9de', '#e4dacd', '#fff3e4'], gait = new WeakMap(); // modelled people have painted clothes, so they only vary a little in tone
function stride(a, x, z, dt) { // which step of the walk someone is in, from the ground they have covered
  let w = gait.get(a); if (!w) gait.set(a, w = { x, z, d: a.i * .37, v: 0 }); const m = Math.hypot(x - w.x, z - w.z); w.x = x; w.z = z; if (m < 1) w.d += m; if (dt > 0) w.v += (m / dt - w.v) * min(1, dt * 8);
  return w.v > .06 ? 1 + floor(frac(w.d) * Folk.STEPS) : 0;
}
function outfit(a, job) { // clothes follow age, sex and trade
  if (a.k === 'child') return a.i % 2 ? 'girl' : 'boy'; if (a.k === 'wife') return ['matron', 'maiden', 'veiled'][a.i % 3]; if (a.k === 'slave') return 'slave';
  const d = job && DEF[job.type]; if (d) { if (d.farm || d.on || d.shore) return a.i % 3 ? 'worker' : 'slave'; if (d.god || /school|library|senate|doctor|hospital|actors|market/.test(d.id)) return 'elder'; }
  return ['chiton', 'bearded', 'chiton', 'elder'][a.i % 4];
}
const dull = K.surface(mat.clone()); dull.color.set('#9a8f80');
const TUNIC = { cit: ['#f1e8d4', '#d9b777', '#b9694a', '#87a0a0', '#e6dcc0', '#93a066'], wife: ['#b8505f', '#7d92bd', '#dca04a', '#f1e8d4', '#8fae9a', '#a77a9c'], child: ['#ecc960', '#a9c07a', '#e3a07c', '#a5c0cc'], slave: ['#9a8060', '#8c7358'] };
export function frame(dt, sel) {
  const S = G.S; K.tick(time += dt);
  if (S && S !== game) { game = S; for (const m of meshes.values()) bg.remove(m); meshes.clear(); buildLand(); seenVer = -1; }
  if (S) {
    if (seenVer !== G.ver) { seenVer = G.ver; rebuild(); } buildings();
    const { load, mark, fire, foot } = inst, live = [load, mark, fire, foot, ...Object.values(crowd)]; for (const o of live) o.count = 0;
    for (const a of S.a) {
      const b = S.b[a.at], busy = b && a.job === b.id && (DEF[b.type].farm || DEF[b.type].on || DEF[b.type].walk); if (b && !busy && !a.to) continue;
      const s = a.k === 'child' ? .85 : 1.2; let x = a.x, z = a.y; if (busy && !a.to) { x += sin(time * .3 + a.i * 2) * 1.3; z += cos(time * .23 + a.i) * 1.2; } else { x += sin(a.i * 7) * .22; z += cos(a.i * 5) * .22; }
      const o = crowd[outfit(a, S.b[a.job])], yy = (S.road[G.at(round(a.x), round(a.y))] && [1, 2].includes(S.t[G.at(round(a.x), round(a.y))]) ? .5 : .05) + (a.to && !o.posed ? Math.abs(sin(time * 9 + a.i)) * .05 : 0);
      person(o, x, yy, z, a.r || 0, s, a.k === 'cit' && !a.job ? IDLE : TUNIC[a.k][a.i % TUNIC[a.k].length], a.i, stride(a, x, z, dt)); if (a.carry) put(load, x, yy + .1, z, a.r || 0, 1.3, GC[a.carry.g] || C.wood);
    }
    const troop = (q, n, x, z, c, cs) => { const m = Math.ceil(n), w = q.form === 'turtle' ? 4 : 7; for (let i = 0; i < m; i++) { const px = x + (i % w - w / 2) * .33, pz = z + (floor(i / w) - 1) * .33; person(crowd.hoplite, px, .05, pz, q.r || 0, 1.15, c, i); put(load, px, .1, pz, q.r || 0, 1.5, cs); } };
    for (const b of Object.values(S.b)) {
      if (b.type === 'fort' && !b.trip) for (const c of b.coh) if (c.n > 0) troop(c, c.n, c.x, c.y, '#a3271f', c.t === 'sword' ? '#c9a13a' : '#d8d2c4');
      const d0 = DEF[b.type], [x, z] = G.mid(b), y = topOf(b) + 3 + sin(time * 4) * .15; if (!b.over && b.type !== 'rubble' && b.type !== 'aqueduct') put(foot, x, .05, z, 0, b.s + .75);
      if (b.ready) put(mark, x, y, z, time, 1, '#6cc24a'); else if (b.crisis) put(mark, x, y, z, time, .8, '#d2362a'); else if (DEF[b.type].w && !(b.got >= 1e6) && !G.staffed(b)) put(mark, x, y, z, time, .6, '#e0b13c');
      if (!b.burn && Models.FLAMES[b.type] && !(d0.wonder && b.got < 1e6)) for (const [fx, fy, fz, fs = .28] of Models.FLAMES[b.type]) { const t = -(b.rot || 0) * PI / 2; put(fire, x + fx * cos(t) + fz * sin(t), fy, z + fz * cos(t) - fx * sin(t), time * 2 + fx, fs, '#f7b03e', fs * .8 + sin(time * 11 + fx * 5) * .05); }
      if (b.burn || b.mob) for (let i = 0; i < 6; i++) put(fire, x + sin(i * 2.4) * b.s * .35, topOf(b) + .6, z + cos(i * 2.4) * b.s * .35, time * 3 + i, 1, b.mob ? '#7a2a2a' : i % 2 ? '#f08a24' : '#f7c93e', 1 + sin(time * 11 + i * 2) * .4);
    }
    for (const e of S.foes) if (e.t === 'wolf') for (let i = 0; i < Math.ceil(e.n); i++) put(load, e.x + i * .5, .1, e.y + i * .3, e.r || 0, 3, '#5b544e'); else troop(e, e.n, e.x, e.y, { Egyptian: '#3a7f86', Carthaginian: '#6a4a8a', Germanic: '#4d6236' }[e.people] || '#444', '#5a4a3a');
    if (sel?.links) for (const [b, c] of sel.links) if (b) { const [x, z] = G.mid(b); put(mark, x, topOf(b) + 3.4, z, 0, 1.2, c); }
    for (const o of live) flush(o);
  }
  if (!S) view.yaw += dt * .03;
  const v = view; cam.position.set(v.x + sin(v.yaw) * cos(v.pitch) * v.d, sin(v.pitch) * v.d, v.z + cos(v.yaw) * cos(v.pitch) * v.d); cam.lookAt(v.x, 0, v.z); scene.fog.near = v.d + 30; scene.fog.far = v.d * 1.3 + 90;
  const e = max(22, v.d * .85), sc = sun.shadow.camera; if (sc.right !== e) { sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.far = 160; sc.updateProjectionMatrix(); }
  sun.target.position.set(round(v.x), 0, round(v.z)); sun.position.set(round(v.x) - 38, 52, round(v.z) + 24); R.render(scene, cam);
}
export function snap() { // a small picture of the city for its save
  const c = Object.assign(document.createElement('canvas'), { width: 384, height: 216 }), e = R.domElement, w = min(e.width, e.height * 16 / 9), h = w * 9 / 16, hide = [ghost, ring, line, inst.mark], was = hide.map(o => o.visible);
  hide.forEach(o => o.visible = false); R.render(scene, cam); c.getContext('2d').drawImage(e, (e.width - w) / 2, (e.height - h) / 2, w, h, 0, 0, 384, 216); hide.forEach((o, i) => o.visible = was[i]); return c.toDataURL('image/jpeg', .72);
}
// ---------- interaction helpers ----------
const ray = new THREE.Raycaster(), ground = new THREE.Plane(Y, 0);
const aim = (px, py) => ray.setFromCamera({ x: px / innerWidth * 2 - 1, y: 1 - py / innerHeight * 2 }, cam);
export function project(x, y, z) { V.set(x, y, z).project(cam); return V.z < 1 && [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight]; } // map to screen
export function tileAt(px, py) { aim(px, py); const p = ray.ray.intersectPlane(ground, new THREE.Vector3()); return p && [p.x, p.z]; }
export function buildingAt(px, py) { aim(px, py); const h = ray.intersectObjects(bg.children, false)[0]; return h && G.S.b[h.object.bid]; }
export function setGhost(o) { ghost.visible = !!o; if (!o) return; ghost.geometry = geo(o.id, o.l); ghost.position.set(o.x + (o.s - 1) / 2, o.up ? 1.75 : .03, o.y + (o.s - 1) / 2); ghost.rotation.y = -o.rot * PI / 2; ghost.material.color.set(o.ok ? '#a8f08a' : '#ff6a55'); }
export function setLine(list) { line.count = 0; for (const [x, y, ok] of list) put(line, x, .12, y, 0, 1, ok ? '#7fd05c' : '#d8412f'); flush(line); }
export function setRing(x, z, r, c = '#8fd06a') { ring.visible = r > 0; if (!r) return; if (ring.r !== r) { ring.r = r; ring.geometry.dispose(); ring.geometry = new THREE.RingGeometry(r - .14, r + .06, 96).rotateX(-PI / 2); } ring.material.color.set(c); ring.position.set(x, .14, z); }
export function thumbs(ids) { // small portraits for the build menu
  const c = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(132, 104, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.2;
  const s = new THREE.Scene(), l = new THREE.DirectionalLight('#ffe9c6', 3); l.position.set(-3, 6, 5); s.add(l, new THREE.HemisphereLight('#e2ecf2', '#a08a66', 2)); const k = new THREE.PerspectiveCamera(28, 132 / 104, .1, 100), m = new THREE.Mesh(geo('well'), mat); s.add(m); const out = {};
  for (const id of ids) { m.geometry = geo(id); m.material = m.geometry.userData.skin || mat; const b = m.geometry.boundingSphere, q = b.radius * 3.7; k.position.set(b.center.x + q * .5, b.center.y + q * .5, b.center.z + q * .71); k.lookAt(b.center); r.render(s, k); out[id] = c.toDataURL(); }
  r.dispose(); r.forceContextLoss(); return out;
}

export function scenes(list) { // small dioramas for the guide, built from the game's own models
  const W = 1120, H = 480, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
  const lawn = geos.lawn ||= new Kit().box(120, .02, 120, 0, -.02, 0, '#86a04c|grass').done(), env = K.sky(r), out = list.map(([d, ...items]) => {
    const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, W / H, .1, 200), l = new THREE.DirectionalLight('#ffe2b4', 3.3), add = (g, m, x, z, t = 0, k = 1) => { const o = new THREE.Mesh(g, g.userData.skin || m); o.position.set(x, 0, z); o.rotation.y = t * PI / 2; o.scale.setScalar(k); o.castShadow = o.receiveShadow = true; s.add(o); return o; };
    s.background = new THREE.Color('#c9dbe0'); s.fog = new THREE.Fog('#c9dbe0', d * 2.2, d * 6); s.environment = env; s.environmentIntensity = .55; l.position.set(-9, 13, 9); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -.0006; l.shadow.normalBias = .04; Object.assign(l.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 50 }); s.add(l, new THREE.HemisphereLight('#dbe8f0', '#9b7f55', .75));
    add(lawn, mat, 0, 0).castShadow = false; for (let i = 0; i < 70; i++) { const h = frac(i * .618), x = (frac(i * .7549) - .5) * d * 4; add(i % 3 ? geo('tree1') : cyp(), mat, x, -d * (.62 + h * 1.1), i, 1 + h * .6); }
    items.forEach(([id, x, z, t, lv], i) => { if (kin[id]) { const o = people(id, 1, s); person(o, x, 0, z, (t || i % 4) * PI / 2, id === 'boy' || id === 'girl' ? .85 : 1.2, (/boy|girl/.test(id) ? TUNIC.child : /matron|maiden|veiled/.test(id) ? TUNIC.wife : TUNIC.cit)[i % 4], i * 3 + 1); } else add(id === 'cyp' ? cyp() : id === 'rock' ? boulder('stone') : geo(id, lv || 0), mat, x, z, t || (/tree|cyp|rock/.test(id) ? i * .7 : 0), id === 'rock' ? 1.3 : 1); });
    c.position.set(d * .22, d * .4, d * 1.08); c.lookAt(0, d * (d > 11 ? .1 : .07), 0); r.render(s, c); l.shadow.map?.dispose(); return r.domElement.toDataURL('image/jpeg', .88);
  });
  env.dispose(); r.dispose(); r.forceContextLoss(); return out;
}
