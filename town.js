// The town behind the title screen: a fixed layout with people walking its roads. Nothing here is simulated.
import { DEF, HOUSES, N } from './data.js';
import * as G from './sim.js';
const PLAN = [ // [building, x, y, house level]
  ['jupiter', 37, 38], ['bath', 43, 39], ['town', 37, 45], ['fount1', 43, 45], ['stat3', 45.5, 45], ['house', 43, 48, 9], ['house', 37, 51, 12], ['house', 42, 52, 6], ['house', 45, 52, 7],
  ['amphi2', 49, 36], ['house', 49, 45, 12], ['house', 53, 45, 9], ['tunics', 49, 50], ['bakery', 52.5, 50], ['house', 49, 54, 7], ['house', 52, 54, 6],
  ['market', 31, 45], ['house', 33, 41, 7], ['house', 30, 41, 6], ['house', 30, 38, 7], ['house', 33, 38, 6], ['winery', 32, 50], ['gard3', 30, 35], ['house', 33, 35, 5],
  ['trajan', 57, 40], ['house', 57, 45, 10], ['house', 61, 45, 7], ['house', 61, 48, 6], ['house', 57, 49, 7], ['wheat', 61, 39], ['grape', 61, 34], ['library', 57, 34], ['diana', 43, 34], ['gard4', 37, 34],
].map(([t, x, y, l]) => [t, Math.floor(x), y, l || 0]);
const LINES = [[24, 44, 68, 44], [36, 33, 36, 56], [48, 33, 48, 58], [56, 33, 56, 56]]; // roads: x1, y1, x2, y2
let folk = [];
export function raise() {
  G.newGame('fields', 0); const S = G.S;
  for (let i = 0; i < N * N; i++) if (S.t[i] > 3 && i / N > 44) S.t[i] = 0;
  for (const [a, b, c, d] of LINES) for (let x = a; x <= c; x++) for (let y = b; y <= d; y++) { const i = G.at(x, y); if (S.t[i] !== 1) S.t[i] = 0; S.road[i] = 1; }
  for (let x = 24; x <= 66; x++) S.aq[G.at(x, 32)] = 1;
  for (const [type, x, y, l] of PLAN) { const s = l ? HOUSES[l].s : DEF[type].s, id = S.nid++; S.b[id] = { id, type, x, y, s, l, rot: 0, hp: 1, stock: {}, m: {}, cl: {}, got: 1e6, on: 1, wet: 1, off: 1, fert: 1 }; for (let a = -1; a <= s; a++) for (let b = -1; b <= s; b++) { const i = G.at(x + a, y + b); if (S.t[i] > 2) S.t[i] = 0; } }
  const kinds = ['cit', 'wife', 'cit', 'child', 'cit', 'wife', 'slave'];
  folk = Array.from({ length: 54 }, (_, i) => { const L = LINES[[0, 0, 1, 2, 3][i % 5]], a = { i: i + 1, k: kinds[i % 7], name: '', job: 1, home: 0, at: 0, to: 1, x: 0, y: 0, r: 0 }; S.a.push(a); return { a, L, p: (i * .618) % 1, d: i % 2 ? 1 : -1, v: .5 + (i * .37 % 1) * .35, side: (i % 2 ? .22 : -.22) }; });
  G.touch(); walk(0);
}
export function walk(dt) {
  for (const f of folk) { const [a, b, c, d] = f.L, len = c - a + d - b, flat = c > a; f.p += f.d * f.v * dt / len; if (f.p > 1 || f.p < 0) { f.d *= -1; f.p = Math.min(1, Math.max(0, f.p)); }
    f.a.x = a + (c - a) * f.p + (flat ? 0 : f.side); f.a.y = b + (d - b) * f.p + (flat ? f.side : 0); f.a.r = flat ? f.d * Math.PI / 2 : f.d > 0 ? 0 : Math.PI; }
}
