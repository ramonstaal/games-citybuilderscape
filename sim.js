// Simulation only: no DOM, no rendering. State S is plain JSON so saving is JSON.stringify.
import { N, MONTH, GOODS, EDIBLE, DEF, HOUSES, NEEDS, BOOST, TECH, CIVTECH, SHOWS, CITIES, MISSIONS, NAMES, WNAMES, FAMILY } from './data.js';

export let S = null;
export let ver = 1;                       // bumps whenever the map changes
export let occ = new Int32Array(N * N);   // tile → building id
let fields = new Map(), feed = null, onMsg = () => {};
export const setMsg = f => onMsg = f;
const TOWN = () => S.b[S.town];
const { min, max, floor, ceil, abs, hypot, round } = Math;
const clamp = (v, a = 0, b = 100) => min(b, max(a, v));
const rnd = n => floor(Math.random() * n), pick = a => a[rnd(a.length)];
export const T = { grass: 0, fresh: 1, sea: 2, forest: 3, stone: 4, iron: 5, marble: 6 };
export const at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x;
export const mid = b => [b.x + (b.s - 1) / 2, b.y + (b.s - 1) / 2];
export const blds = () => Object.values(S.b);
export const has = t => S.tech.includes(t);
export const month = () => floor(S.time / MONTH);
export const pop = () => S.a.length * 100;
const far = (a, b) => { const p = mid(a), q = mid(b); return hypot(p[0] - q[0], p[1] - q[1]); };
const water = t => t === 1 || t === 2;
// Text for the player: English, with values kept apart, so saves hold no language. i18n.js turns it into words.
export const msg = (key, vals) => vals ? [key, vals] : key;
export const say = (text, kind = 'info', x, y) => { S.log.unshift({ m: month(), text, kind }); S.log.length = min(S.log.length, 40); onMsg(text, kind, x, y); };
const led = (k, v) => { S.money += v; S.led[k] = (S.led[k] || 0) + v; };

// ---------- map generation ----------
export function noise(seed) {
  const h = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed, 982451653); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  return (x, y) => { const a = floor(x), b = floor(y), u = (x - a) ** 2 * (3 - 2 * (x - a)), v = (y - b) ** 2 * (3 - 2 * (y - b)); return (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - v) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * v; };
}
function terrain(o) {
  const g = noise(o.seed), t = Array(N * N).fill(0), fert = [], c = N / 2;
  const bend = y => N * .27 + (g(y / 14, 3) - .5) * 26;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = at(x, y), w = (g(x / 9, y / 9 + 90) - .5) * 9;
    fert[i] = +clamp((o.dry ? .15 : .4) + (g(x / 13 + 40, y / 13) - .3) * .9, 0, 1).toFixed(2);
    if (g(x / 7 + 9, y / 7 + 9) > .68 && hypot(x - c, y - c) > 9) t[i] = T.forest;
    if (o.river && abs(x - bend(y)) < 2.2 + g(y / 6, 8)) t[i] = T.fresh;
    if (o.sea === 1 && y > N - 11 + w || o.sea === 2 && hypot(x - c, y - c) > 35 + w) t[i] = T.sea;
  }
  const blob = (k, n, r) => { for (let j = 0, tries = 0; j < n && tries < 400; tries++) {
    const x = floor(8 + g(tries * 7.3, k * 31) * (N - 16)), y = floor(8 + g(k * 17, tries * 5.1) * (N - 16)), d = hypot(x - c, y - c);
    if (d < 11 || d > 31 || water(t[at(x, y)]) || t[at(x, y)] > 3) continue;
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const i = at(x + a, y + b); if (i >= 0 && hypot(a, b) < r + .3 && !water(t[i])) t[i] = k; }
    j++;
  } };
  blob(T.forest, 5, 4); blob(T.stone, o.rocky ? 9 : 3, 3); if (o.iron) blob(T.iron, 2, 3); if (o.marble) blob(T.marble, 2, 3);
  return { t, fert };
}

// ---------- lifecycle ----------
export function newGame(mission, diff = 0) {
  const m = MISSIONS[mission], g = terrain(m.map);
  S = {
    v: 1, mission, diff, time: 0, money: m.money, t: g.t, fert: g.fert, road: Array(N * N).fill(0), aq: Array(N * N).fill(0),
    b: {}, a: [], nid: 1, town: 0, wages: 5, rations: 2, work: 5, hap: 10, civ: null, tech: [], res: null, temp: [], loans: m.loans[0], loan: m.loans[diff + 1],
    led: {}, last: {}, log: [], stage: 0, stageAt: 0, cnt: { wed: 0, race: 0, capture: 0 }, visit: {}, sold: {}, freq: {}, seen: {}, hist: [],
    pts: 0, open: {}, trade: {}, own: {}, foes: [], armies: [], req: null, rT: 1, rR: 0, garr: {}, won: 0, lost: 0,
  };
  for (const [id, c] of Object.entries(CITIES)) if (c[4] === 'roman') S.open[id] = 1;
  for (const f of m.f || []) S.garr[f[0]] = f[3];
  touch(); S.civ = civ();
}
export function load(json) { S = JSON.parse(json); touch(); }
export function touch() {
  ver++; feed = null; occ = new Int32Array(N * N);
  for (const b of blds()) if (!b.over) for (let y = 0; y < b.s; y++) for (let x = 0; x < b.s; x++) occ[at(b.x + x, b.y + y)] = b.id;
}

// ---------- pathfinding: one flow field per destination, cached until the map changes ----------
const solid = i => occ[i] && !DEF[S.b[occ[i]].type].walk;
const DIRS = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]];
function tileCost(i, foe) {
  if (water(S.t[i]) && !S.road[i]) return 0;
  if (solid(i)) return foe ? 24 : 0;
  return S.road[i] ? 1 : S.t[i] === 3 ? 3 : 2;
}
function field(key, seeds, foe) {
  let f = fields.get(key);
  if (f && f.v === ver) return f.d;
  if (fields.size > 900) fields.clear();
  f = { v: ver, d: f ? f.d : new Int32Array(N * N) }; fields.set(key, f);
  const d = f.d.fill(1e9), q = Array.from({ length: 128 }, () => []); let left = 0;
  for (const s of seeds) { d[s] = 0; q[0].push(s); left++; }
  for (let c = 0; left; c++) { const b = q[c & 127]; while (b.length) {
    const i = b.pop(); left--; if (d[i] !== c) continue;
    const x = i % N, y = (i / N) | 0;
    for (const [dx, dy, k] of DIRS) {
      const j = at(x + dx, y + dy); if (j < 0) continue;
      const w = tileCost(j, foe); if (!w) continue;
      if (k === 3 && !foe && (!tileCost(at(x + dx, y)) || !tileCost(at(x, y + dy)))) continue;
      if (c + w * k < d[j]) { d[j] = c + w * k; q[d[j] & 127].push(j); left++; }
    }
  } }
  return d;
}
function access(b) {
  const r = [], add = (x, y) => { const i = at(x, y); if (i >= 0 && tileCost(i)) r.push(i); };
  if (DEF[b.type].walk) add(b.x + (b.s >> 1), b.y + (b.s >> 1));
  for (let k = 0; k < b.s; k++) { add(b.x + k, b.y - 1); add(b.x + k, b.y + b.s); add(b.x - 1, b.y + k); add(b.x + b.s, b.y + k); }
  return r;
}
const fieldTo = b => field(b.id, access(b));
function dist(a, b) { const f = fieldTo(b); let d = 1e9; for (const i of access(a)) d = min(d, f[i]); return d; }
// No way from the Town Center, and nobody got in lately (a settlement of its own across the water does work).
export const blocked = b => { if (!TOWN()) return false; const f = fieldTo(TOWN()); return !(S.time - b.in < MONTH * 4) && !access(b).some(i => f[i] < 1e9); };
function step(o, f, sp, dt, foe) { // move o downhill on f; true on arrival
  let m = sp * dt;
  while (m > 0) {
    if (o.nx == null) {
      const x = round(o.x), y = round(o.y), i = at(x, y);
      if (f[i] === 0) return true;
      let best = f[i] >= 1e9 ? 1e9 : f[i], bx = null, by;
      for (const [dx, dy, k] of DIRS) { const j = at(x + dx, y + dy); if (j < 0 || f[j] >= best) continue; if (k === 3 && !foe && (!tileCost(at(x + dx, y)) || !tileCost(at(x, y + dy)))) continue; best = f[j]; bx = x + dx; by = y + dy; }
      if (bx == null) return true;
      o.nx = bx; o.ny = by;
    }
    const i = at(o.nx, o.ny);
    if (foe && solid(i)) return i;
    const rd = S.road[i], v = foe ? 1 : rd ? 2 * (has('The Wheel') ? 1.2 : has('Engineering') ? 1.1 : 1) : S.t[i] === 3 ? .7 : 1;
    const dx = o.nx - o.x, dy = o.ny - o.y, l = hypot(dx, dy), go = min(l, m * v);
    if (!foe) { S.rT += go; if (rd) S.rR += go; }
    if (l > 1e-6) { o.x += dx / l * go; o.y += dy / l * go; o.r = Math.atan2(dx, dy); }
    m -= go / v; if (l - go < 1e-6) { o.x = o.nx; o.y = o.ny; o.nx = null; if (m < 1e-9) break; }
  }
  return false;
}

// ---------- goods ----------
export const CAP = 400, LIMIT = 60; // store capacity and default limit per good (tuned)
const roomIn = (b, g) => min(CAP - Object.values(b.stock).reduce((a, v) => a + v, 0), (b.lim || LIMIT) - (b.stock[g] || 0));
const storesFor = g => blds().filter(b => DEF[b.type].store === GOODS[g].s && !b.block?.[g]);
export const total = g => blds().reduce((n, b) => n + (DEF[b.type].store ? b.stock[g] || 0 : 0), 0);
const put = (b, g, n) => { b.stock[g] = (b.stock[g] || 0) + n; };
export function takeStore(g, n) { let got = 0; for (const b of blds()) if (DEF[b.type].store && b.stock[g] > 0) { const k = min(b.stock[g], n - got); b.stock[g] -= k; got += k; if (got >= n - 1e-9) break; } return got; }
function putStore(g, n) { for (const b of storesFor(g)) { const k = min(roomIn(b, g), n); if (k > 0) { put(b, g, k); n -= k; } } return n; }
const makers = g => blds().filter(b => DEF[b.type].out === g);
const ready = g => makers(g).reduce((n, b) => n + floor(b.stock[g] || 0), 0);
function takeMade(g, n) { for (const b of makers(g)) { const k = min(floor(b.stock[g] || 0), n); if (k) { b.stock[g] -= k; n -= k; } if (!n) return; } }
const boost = b => { let p = 0; for (const [t, v] of BOOST[b.type] || []) if (has(t)) p = v; return (1 + p / 100) * (DEF[b.type].farm ? .6 + .8 * b.fert : 1); };
export const radius = () => [24, 20, 16][S.diff];

// ---------- building ----------
export const locked = id => { const d = DEF[id]; return MISSIONS[S.mission].no?.includes(id) ? msg('Not available here') : d.tech && !has(d.tech) ? msg('Research {x}', { x: d.tech }) : d.wonder && blds().some(b => b.type === id) ? msg('Already built') : !S.town && id !== 'town' ? msg('Place the Town Center first') : S.town && id === 'town' ? msg('Already built') : id === 'fort' && blds().filter(b => b.type === 'fort').length >= 3 ? msg('Three forts at most') : ''; };
export function cost(id) {
  const d = DEF[id]; if (d.free && has(d.free) || id === 'road' && has('Concrete') || (id === 'aqueduct' || id === 'cistern') && has('Mosaic Working')) return 0;
  return ceil(d.cost * (has('Surveying') ? .9 : 1) * (d.god && has('Terracotta') ? .5 : 1));
}
export const sizeOf = (id, h) => h ? HOUSES[h.l + (h.mv ? 0 : 1)].s : id === 'insula' ? 3 : DEF[id].s;
export function canPlace(id, x, y, h) { // h = house being moved up; returns '' or the reason
  const d = DEF[id], s = sizeOf(id, h), lk = !h && locked(id); if (lk) return lk;
  if (at(x, y) < 0 || at(x + s - 1, y + s - 1) < 0) return msg('Outside the map');
  if (S.money < (h ? 0 : cost(id))) return msg('Not enough denarii');
  if (d.mat && MISSIONS[S.mission].free && total(d.mat) < 1) return hinted(msg('Needs 1 {x|low} from a warehouse', { x: GOODS[d.mat].n }), waysTo(d.mat));
  const i0 = at(x, y);
  if (id === 'aqueduct') return S.aq[i0] ? msg('Already built') : occ[i0] && !DEF[S.b[occ[i0]].type].walk ? msg('Blocked by a building') : S.t[i0] === 2 ? msg('Cannot cross the sea') : '';
  if (id === 'bridge') return !water(S.t[i0]) ? msg('Bridges go on water') : S.road[i0] ? msg('Already built') : '';
  if (id === 'road') return water(S.t[i0]) ? msg('Use a bridge on water') : S.road[i0] ? msg('Already built') : occ[i0] && S.b[occ[i0]].type !== 'rubble' ? msg('Blocked by a building') : '';
  if (id === 'insula' || h && s === 3) { const o = S.b[occ[i0]]; if (o && DEF[o.type].cat === 'com' && o.x === x && o.y === y && o.s === 3 && !o.top) return ''; }
  let dep = 0, shore = 0, fresh = 0;
  for (let b = y - 1; b <= y + s; b++) for (let a = x - 1; a <= x + s; a++) {
    const i = at(a, b), inside = a >= x && b >= y && a < x + s && b < y + s; if (i < 0) continue;
    if (!inside) { if (water(S.t[i])) shore++; continue; }
    if (water(S.t[i])) return msg('Cannot build on water');
    const o = S.b[occ[i]]; if (o && o.type !== 'rubble' && !(h && o === h)) return msg('Blocked by a building');
    if (S.road[i]) return msg('Blocked by a road'); if (S.aq[i]) return msg('Blocked by an aqueduct');
    if (d.on && S.t[i] === T[d.on]) dep++;
  }
  if (d.on === 'forest') { dep = 0; for (let b = y - 4; b < y + s + 4; b++) for (let a = x - 4; a < x + s + 4; a++) { const i = at(a, b); if (i >= 0 && S.t[i] === 3) dep++; } }
  if (d.on && dep < 5) return d.on === 'forest' ? msg('Must be near a forest') : msg('Must sit on a {x|low} deposit', { x: GOODS[d.on].n });
  if (d.shore && !shore) return msg('Must touch water');
  return '';
}
export function place(id, x, y, rot = 0, h) {
  const why = canPlace(id, x, y, h); if (why) return why;
  const d = DEF[id], i = at(x, y), c = h ? 0 : cost(id);
  if (c) led('Construction', -c);
  if (d.mat && MISSIONS[S.mission].free) takeStore(d.mat, 1);
  if (id === 'aqueduct') { S.aq[i] = 1; touch(); return ''; }
  if (id === 'road' || id === 'bridge') { if (occ[i]) delete S.b[occ[i]]; S.road[i] = 1; touch(); return ''; }
  const s = sizeOf(id, h), shop = S.b[occ[i]], over = shop && !(h && shop === h) && DEF[shop.type].cat === 'com' ? shop.id : 0;
  let fert = 0; if (!over) for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) { const j = at(x + a, y + b), o = S.b[occ[j]]; fert += S.fert[j]; if (o && o.type === 'rubble') delete S.b[o.id]; if (S.t[j] === 3) S.t[j] = 0; }
  if (h) { if (h.over) S.b[h.over].top = 0; Object.assign(h, { x, y, s, over, rot, l: h.l + (h.mv ? 0 : 1), mv: 0, ready: 0, crisis: 0, dil: 0 }); if (over) shop.top = h.id; touch(); return ''; }
  const house = id === 'shack' || id === 'insula', b = { id: S.nid++, type: house ? 'house' : id, x, y, s, rot, hp: d.hp, stock: {}, prog: 0, risk: 0, fert: fert / s / s };
  if (house) Object.assign(b, { l: id === 'shack' ? 1 : 8, m: {}, cl: {}, own: 0, fam: 0, riot: 0, over }); if (over) shop.top = b.id;
  if (d.wonder) b.got = 0;
  if (id === 'fort') b.coh = [0, 1, 2].map(k => ({ t: k === 2 && !MISSIONS[S.mission].no?.includes('javelins') ? 'javelin' : 'sword', n: 0, x: x + k * 2, y: y + s, form: 'line' }));
  if (id === 'granary' && !S.gift) { S.gift = 1; b.stock.bread = 40; say(msg('Rome has filled your first granary with 40 bread. Produce food before it runs out.')); } // (tuned)
  if (d.trade) b.tr = { city: '', g: '', mode: 'sell', n: 20 };
  if (id === 'amphi' || id === 'amphi2' || id === 'coliseum') b.show = 0;
  S.b[b.id] = b; touch();
  if (id === 'town') { S.town = b.id; for (let k = 0; k < 6; k++) newCit(); say(msg('Rome sends its first settlers. Open workplaces to give them jobs.')); }
  return '';
}
export function removeAt(x, y) {
  const i = at(x, y); if (i < 0) return;
  if (S.aq[i]) { S.aq[i] = 0; touch(); return; }
  const b = S.b[occ[i]]; if (b) { if (b.type !== 'town') destroy(b.top ? S.b[b.top] : b); return; }
  if (S.road[i]) { S.road[i] = 0; touch(); }
}
export function destroy(b, rubble) {
  if (!S.b[b.id]) return;
  if (b.top && S.b[b.top]) destroy(S.b[b.top], 0);
  if (b.over && S.b[b.over]) S.b[b.over].top = 0;
  if (b.type === 'house') evict(b);
  else for (const a of S.a.filter(a => a.job === b.id)) removeCit(a);
  for (const a of S.a) { if (a.to === b.id || a.at === b.id) { a.to = 0; a.at = 0; a.carry = null; a.nx = null; } }
  delete S.b[b.id];
  if (rubble && !b.over) { const id = S.nid++; S.b[id] = { id, type: 'rubble', x: b.x, y: b.y, s: b.s, hp: 1, stock: {}, was: b.type === 'house' ? HOUSES[b.l].n : DEF[b.type].n }; }
  if (b.type === 'town') { S.lost = 1; say(msg('The Town Center has fallen. The city is lost.'), 'bad'); }
  touch();
}

// ---------- citizens ----------
const byId = i => S.a.find(a => a.i === i);
function person(k, name, x, y, home) { const a = { i: S.nid++, k, name, x, y, job: 0, home, at: home, to: 0, t: 0, ph: Math.random(), money: 20 + rnd(80) }; S.a.push(a); return a; }
function newCit() { const t = TOWN(), an = Math.random() * 6.28, [x, y] = mid(t); return person('cit', pick(NAMES) + ' ' + pick(FAMILY), x + Math.cos(an) * 3.6, y + Math.sin(an) * 3.6, 0); }
function evict(h) { const o = byId(h.own); if (o) { o.home = 0; if (o.at === h.id) o.at = 0; } S.a = S.a.filter(a => a.k === 'cit' || a.home !== h.id); h.own = 0; h.fam = 0; h.m = {}; h.cl = {}; h.wed = null; h.crisis = 0; }
function removeCit(a) { const h = S.b[a.home]; if (h) { evict(h); if (h.l < 8) h.l = 1; } S.a = S.a.filter(o => o !== a); }
export const workers = b => S.a.filter(a => a.job === b.id);
export function setJob(a, b) {
  const w = workers(b); if (!DEF[b.type].w) return msg('Nobody works there');
  if (w.length >= DEF[b.type].w) { const o = w.find(o => !o.home) || w[0]; o.job = 0; o.to = 0; o.at = 0; }
  a.job = b.id; a.to = 0; a.carry = null; a.nx = null; return '';
}
function go(a, b, act, x) {
  const from = S.b[a.at];
  if (from && from.id === b.id) { a.act = act; a.x2 = x; arrive(a, b); return true; }
  const f = fieldTo(b);
  if (from) { let best = 1e9, bi = -1; for (const i of access(from)) if (f[i] < best) { best = f[i]; bi = i; } if (bi < 0) { a.t = 3; return false; } a.x = bi % N; a.y = (bi / N) | 0; }
  else if (f[at(round(a.x), round(a.y))] >= 1e9) { const s = access(b); if (!s.length) { a.t = 3; return false; } a.x = s[0] % N; a.y = (s[0] / N) | 0; }
  a.nx = null; a.at = 0; a.to = b.id; a.act = act; a.x2 = x; return true;
}
function arrive(a, b) {
  a.to = 0; a.at = b.id; b.in = S.time; [a.x, a.y] = mid(b); const x = a.x2;
  if (a.act === 'pick') { const k = min(floor((b.stock[x.g] || 0) + 1e-6), x.n); if (k > 0) { b.stock[x.g] -= k; a.carry = { g: x.g, n: k }; } a.t = .5; }
  else if (a.act === 'store') { if (a.carry) { const k = min(a.carry.n, DEF[b.type].store ? roomIn(b, a.carry.g) : 99); if (k > 0) put(b, a.carry.g, k); a.carry = null; } a.t = .5; }
  else if (a.act === 'buy') { const g = x.g; if ((b.stock[g] || 0) >= 1) { b.stock[g]--; a.carry = { g, n: 1, need: x.need }; } a.t = .7; }
  else if (a.act === 'visit') {
    const cap = /school|library/.test(b.type) ? has('Books') ? 8 : 4 : 40;
    if (S.a.filter(o => o !== a && o.at === b.id && o.vis).length >= cap) a.t = 2;
    else { const quick = { doctor: 'Medicine', hospital: 'Surgery', temple: 'Religion', bath: 'Hypocaust', spa: 'Hypocaust' }[x.need]; a.vis = x.need; a.t = quick && has(quick) ? 1 : 2; }
  } else if (a.act === 'home' && a.carry) { b.m[a.carry.need] = 100; delete b.cl[a.carry.need]; a.carry = null; }
}
function doneVisit(a) {
  const h = S.b[a.home], b = S.b[a.at], n = a.vis; a.vis = null; if (!h || !b) return;
  delete h.cl[n]; h.m[n] = n === 'ent' ? max(h.m.ent || 0, DEF[b.type].val) : 100; S.visit[n] = (S.visit[n] || 0) + 1;
  if (n === 'temple' && h.wed == null) { h.wed = 0; h.fam++; S.cnt.wed++; person('wife', pick(WNAMES) + ' ' + a.name.split(' ')[1], a.x, a.y, h.id); say(msg('{name} has married.', { name: a.name })); }
  if (n === 'slave1' || n === 'slave2') { h.fam++; person('slave', pick(NAMES), a.x, a.y, h.id); }
}
export const reach = h => 15 + max(0, h.l - 7) * 1.5;
export const wants = h => HOUSES.slice(1, h.l + 1).flatMap(o => o.needs);
export const staffed = b => !DEF[b.type].w || b.got >= 1e6 || S.a.some(a => a.job === b.id);
export function supplier(h, n) { // {b, g} or {why}
  const nd = NEEDS[n], g = nd.g; let best = null, bd = 1e9, near = 0, why = '';
  if (n === 'piped') return { why: msg('Needs a cistern in range') };
  for (const b of blds()) {
    const d = DEF[b.type]; if (g ? !(d.out === g || d.store && d.store === GOODS[g].s) : d.need !== n && d.need2 !== n) continue;
    if (far(h, b) > reach(h) + b.s / 2) continue; if (!d.store) near = 1;
    if (g ? !((b.stock[g] || 0) >= 1) : 0) { why ||= msg('Out of stock nearby'); continue; }
    if (!g && !staffed(b)) { why = msg('No staff at the nearest one'); continue; }
    if (d.wonder && b.got < 1e6) continue;
    if (d.venue && !(b.on > 0)) { why = msg('No show running'); continue; }
    if (d.piped && !b.wet) { why = msg('Building has no piped water'); continue; }
    const k = dist(h, b) - (n === 'ent' ? d.val * 3 : 0); if (k < bd && k < 1e8) { bd = k; best = b; }
  }
  return best ? { b: best, g } : { why: near ? why || msg('No path') : blds().some(b => { const d = DEF[b.type]; return g ? d.out === g || d.store && b.stock[g] >= 1 : (d.need === n || d.need2 === n) && !(d.wonder && b.got < 1e6); }) ? msg('Too far from this home') : msg('Not built yet') };
}
function errand(a) {
  const h = S.b[a.home]; if (!h) return false;
  if (a.carry) return a.carry.need ? go(a, h, 'home') : (a.carry = null, false);
  let list = wants(h).filter(n => (h.m[n] || 0) < 45 && n !== 'piped' && !(h.cl[n] > S.time));
  list = list.filter(n => n === 'school' ? a.k === 'child' : NEEDS[n].g || n === 'water' ? 1 : n === 'temple' && h.wed == null || n === 'slave1' || n === 'slave2' ? a.k === 'cit' : a.k !== 'slave');
  list.sort((p, q) => (h.m[p] || 0) - (h.m[q] || 0));
  for (const n of list) {
    const s = supplier(h, n); if (!s.b) { h.cl[n] = S.time + 3; continue; }
    h.cl[n] = S.time + 25; return go(a, s.b, s.g ? 'buy' : 'visit', { need: n, g: s.g });
  }
  return false;
}
export const worktime = () => .35 + S.work * .05;
function decide(a) {
  const J = S.b[a.job], H = S.b[a.home];
  if (a.k === 'cit') {
    if (!J) { a.t = 1 + Math.random(); if (!H) { a.at = 0; } return; }
    if ((S.time / (MONTH * 2) + a.ph) % 1 < worktime() && !a.carry?.need) return a.at !== J.id ? a.carry ? go(a, J, 'store') : go(a, J, 'work') : labour(a, J);
    if (a.carry && !a.carry.need) return go(a, J, 'store');
    if (!H) { if (a.at !== J.id) go(a, J, 'rest'); a.t = 1; return; }
  }
  if (errand(a)) return;
  if (H && a.at !== H.id) return go(a, H, 'home');
  a.t = 1 + Math.random();
}
function labour(a, b) {
  const d = DEF[b.type]; a.t = 1; b.why = '';
  if (b.off || b.burn) return;
  if (d.wonder) {
    if (b.got >= 1e6) return;
    if (b.got + (b.stock.stone || 0) < d.wonder) { if (b.stock.stone) { b.got += b.stock.stone; b.stock.stone = 0; } if (b.got < d.wonder) return fetch(a, b, 'stone', 5, 1); }
    if (b.stock.stone) { b.got += b.stock.stone; b.stock.stone = 0; }
    b.prog += 1; if (b.prog >= d.wonder * 2) { b.got = 1e6; say(msg('{x} is complete.', { x: d.n }), 'good'); }
    return;
  }
  if (!d.out) return;
  const have = b.stock[d.out] || 0, keep = d.cat === 'com' ? 4 : 0;
  if (GOODS[d.out].s !== '-' && have >= keep + 5 && !S.a.some(o => o !== a && o.job === b.id && o.carry?.g === d.out)) {
    let best = null, bd = 1e8; for (const s of storesFor(d.out)) if (roomIn(s, d.out) >= 5) { const k = dist(b, s); if (k < bd) { bd = k; best = s; } }
    if (best) { b.stock[d.out] -= 5; a.carry = { g: d.out, n: 5 }; return go(a, best, 'store'); }
    b.why = GOODS[d.out].s === 'g' ? msg('No granary with room') : msg('No warehouse with room');
  }
  if (have >= d.max) { a.t = 2; if (GOODS[d.out].s === '-') b.why = msg('Full'); return; }
  for (const g in d.in) if ((b.stock[g] || 0) < d.in[g] - 1e-6) return fetch(a, b, g, d.in[g] < 1 ? 1 : max(5, d.in[g]));
  b.prog += boost(b);
  if (b.prog >= d.t) { b.prog -= d.t; for (const g in d.in) b.stock[g] = max(0, b.stock[g] - d.in[g]); put(b, d.out, d.q); }
}
function fetch(a, b, g, n, anywhere) {
  let best = null, bd = 1e8;
  for (const s of blds()) { const d = DEF[s.type]; if (s === b || !(d.out === g || d.store) || (s.stock[g] || 0) < 1 || !anywhere && far(b, s) > radius()) continue; const k = dist(b, s); if (k < bd) { bd = k; best = s; } }
  if (best) b.lack = null; else if (b.lack?.g !== g) b.lack = { g, t: S.time }; // since when, for the shortage list
  if (!best) { b.why = msg('Needs {x|low} within reach', { x: GOODS[g].n }); a.t = 2; return; }
  go(a, best, 'pick', { g, n });
}
function tickAgent(a, dt) {
  if (a.to) { const b = S.b[a.to]; if (!b) { a.to = 0; return; } if (step(a, fieldTo(b), 1.9, dt)) arrive(a, b); return; }
  if (a.t > 0) { a.t -= dt; return; }
  if (a.vis) doneVisit(a);
  if (a.at && !S.b[a.at]) a.at = 0;
  decide(a);
}

// ---------- water ----------
export function water4() { // cisterns fed by an aqueduct that starts beside fresh water
  if (feed) return feed;
  const seen = new Set(), q = [];
  for (let i = 0; i < N * N; i++) if (S.aq[i]) { const x = i % N, y = (i / N) | 0; if (S.t[i] === 1 || DIRS.some(([a, b]) => S.t[at(x + a, y + b)] === 1)) { seen.add(i); q.push(i); } }
  while (q.length) { const i = q.pop(), x = i % N, y = (i / N) | 0; for (const [a, b] of DIRS) { const j = at(x + a, y + b); if (j >= 0 && S.aq[j] && !seen.has(j)) { seen.add(j); q.push(j); } } }
  const fed = [...seen], cs = blds().filter(b => b.type === 'cistern' && (b.wet = fed.some(i => hypot(i % N - b.x - .5, ((i / N) | 0) - b.y - .5) <= 7)));
  for (const b of blds()) if (b.type !== 'cistern') b.wet = cs.length > 0 && (has('Lead Working') || cs.some(c => far(b, c) <= DEF.cistern.r + b.s / 2));
  return feed = fed;
}

// ---------- houses ----------
function tickHouse(h, mo) {
  if (!h.own) return;
  const w = wants(h), hold = HOUSES.slice(1, h.l).flatMap(o => o.needs);
  if (h.wet) { h.m.piped = 100; if (h.l > 1) h.m.water = 100; } else h.m.piped = max(0, (h.m.piped || 0) - mo * 25);
  for (const n of w) { const d = NEEDS[n]; if (d.dur) h.m[n] = max(0, (h.m[n] || 0) - mo * 100 / d.dur * (d.half && has(d.half) ? .5 : 1)); }
  if (h.wed != null && h.wed < 1e3) { h.wed += mo; if (h.wed > 5) { h.wed = 1e3; h.fam++; const o = byId(h.own); person('child', pick(NAMES) + ' ' + (o ? o.name.split(' ')[1] : ''), ...mid(h), h.id); } }
  const lack = hold.filter(n => !(h.m[n] > 0));
  if (lack.length) {
    h.ready = 0;
    if (!h.crisis) h.crisis = 6;
    else if ((h.crisis -= mo) <= 0) {
      h.crisis = 0; const base = h.l < 8 ? 1 : h.l < 11 ? 8 : h.l < 14 ? 11 : h.l;
      if (h.l > base) { h.l--; say(hinted(msg('A {a|low} fell to {b|low}: no {x|low}', { a: HOUSES[h.l + 1].n, b: HOUSES[h.l].n, x: NEEDS[lack[0]].n }), waysFor(lack[0])), 'bad', ...mid(h)); } else if (!h.dil) { h.dil = 1; say(msg('A {a|low} has become dilapidated.', { a: HOUSES[h.l].n }), 'bad', ...mid(h)); }
    }
    return;
  }
  h.crisis = 0; h.dil = 0;
  if (h.l < 15 && w.every(n => h.m[n] > 0)) {
    if (HOUSES[h.l + 1].s === h.s) { h.l++; return; }
    if (h.l === 7) { const v = blds().find(b => b.type === 'house' && b.l === 8 && !b.own); if (v) { moveInto(h, v); return; } }
    if (!h.ready) { h.ready = 1; say(msg('A {a|low} is ready to become a {b|low}. Click it to place the new home.', { a: HOUSES[h.l].n, b: HOUSES[h.l + 1].n }), 'good', ...mid(h)); }
  }
}
function moveInto(h, v) {
  for (const a of S.a) { if (a.home === h.id) a.home = v.id; if (a.at === h.id) a.at = v.id; if (a.to === h.id) { a.to = v.id; a.nx = null; } }
  Object.assign(v, { own: h.own, fam: h.fam, m: h.m, cl: {}, wed: h.wed }); h.own = 0; h.fam = 0; h.m = {}; h.wed = null; destroy(h);
}

// ---------- ratings ----------
export function civ() {
  const P = max(pop(), 800), by = {}, c = id => by[id] || 0; for (const b of blds()) if (staffed(b) || !DEF[b.type].w) by[b.type] = (by[b.type] || 0) + 1;
  const acc = (n, per) => clamp(n * per / P * 100), d = (k, w) => { let s = 0; for (const id in by) if (DEF[id].kind === k) s += by[id] * DEF[id].spl; return clamp(s * w / P * 100); };
  const hs = blds().filter(b => b.type === 'house' && b.own), gods = ['jupiter', 'mars', 'venus', 'mercury', 'diana', 'mithras'], g = gods.map(c), avg = o => Object.values(o).reduce((a, v) => a + v, 0) / Object.keys(o).length;
  const parts = {
    ent: { 'Venue access': acc(c('theatre') * 1 + c('amphi') + c('amphi2') * 2 + c('circus') * 2 + c('coliseum') * 3 + c('maximus') * 3, 2500), 'Show frequency': clamp(Object.values(S.freq).reduce((a, v) => a + v, 0) * 100000 / P / 4), 'Arena variety': clamp(Object.values(S.seen).filter(m => month() - m < 60).length * 20) },
    rel: { 'Temples overall': acc(g.reduce((a, v) => a + v, 0), 1500), ...Object.fromEntries(gods.map((k, i) => [DEF[k].n.slice(10), clamp(g[i] * 50)])) },
    civic: { Doctors: acc(c('doctor'), 3000), Hospitals: acc(c('hospital'), 6000), Grammaticus: acc(c('school'), 3500), Libraries: acc(c('library'), 5000), Senate: c('senate') ? 100 : 0, 'Road travel': clamp(S.rR / S.rT * 115) },
    spl: { Gardens: d('garden', 90), Piazzas: acc(c('piazza'), 2500), Fountains: water4() && clamp(blds().filter(b => /fount/.test(b.type) && b.wet).length * 2500 / P * 100), Statues: d('statue', 90), Housing: hs.length ? clamp(hs.reduce((a, h) => a + h.l, 0) / hs.length / 12 * 100) : 0, 'Street cleanliness': acc(c('cleaner') * (has('Sanitation') ? 2 : 1), 2000) },
  };
  const tot = {}, bonus = { ent: 0, rel: 0, civic: 0, spl: 0 };
  for (const t in CIVTECH) if (has(t)) bonus[CIVTECH[t]] += 5;
  for (const b of blds()) if (b.got >= 1e6) for (const k in DEF[b.type].civ) bonus[k] += DEF[b.type].civ[k];
  for (const k in parts) tot[k] = S.town ? clamp(avg(parts[k]) + bonus[k]) : 0;
  return { parts, tot, bonus, total: avg(tot), expect: clamp((pop() - 2500) / 260, 0, 85) };
}
const RATION = [0, .5, 1, 1.5, 2];
export function mood() {
  const P = pop(), cit = S.a.filter(a => a.k === 'cit'), job = cit.filter(a => a.job), idle = cit.length - job.length, housed = job.filter(a => a.home).length / max(1, job.length), c = S.civ;
  const f = {
    Wages: (S.wages - 5) * .8, Rations: S.hungry ? -6 : [-5, -2, 0, 2, 4][S.fed ?? S.rations], 'Work time': (5 - S.work) * .8,
    Civilization: clamp((c.total - c.expect) / 8, -5, 5), 'City foundation': max(0, 5 - P / 900), Unemployment: -clamp((idle - 6) * .25 * min(1, P / 5000), 0, 5),
    'Housed workers': job.length ? housed < .5 ? -4 * (1 - housed * 2) : 2 : 0,
    Wonders: blds().reduce((a, b) => a + (b.got >= 1e6 && DEF[b.type].hap || 0), 0), 'External events': 0, Research: ['Marriage', 'Code of Laws', 'Republic'].filter(has).length,
  };
  for (const t of S.temp) f[t.k] += t.v * t.left / t.len;
  return { f, sum: Object.values(f).reduce((a, v) => a + v, 0) };
}

// ---------- monthly ----------
function monthly() {
  const m = month(), M = MISSIONS[S.mission], cit = S.a.filter(a => a.k === 'cit');
  S.last = S.led; S.led = {}; S.hist.push({ p: pop(), m: round(S.money), h: round(S.hap) }); if (S.hist.length > 120) S.hist.shift();
  const bonus = has('Banking') ? .3 : has('Coinage') ? .2 : has('Mathematics') ? .1 : 0; let tax = 0;
  for (const h of blds()) if (h.type === 'house' && h.own && !h.dil && byId(h.own)?.job) tax += M.lowtax && h.l < 5 ? [0, 1, 2, 4, 4][h.l] : HOUSES[h.l].tax;
  led('House tax', tax * (1 + bonus)); led('Wages', -cit.filter(a => a.job).length * S.wages * .75);
  // food
  const food = EDIBLE.reduce((n, g) => n + total(g), 0); let r = S.rations; while (r && RATION[r] * S.a.length * .06 > food) r--;
  S.hungry = food < .5 && m > 14; S.fed = r; let eat = min(food, RATION[r] * S.a.length * .06);
  if (food > 0) { const share = eat / food; for (const g of EDIBLE) takeStore(g, total(g) * share); }
  // happiness and migration
  S.civ = civ(); const md = mood(); S.hap = clamp(S.hap + md.sum, -100, 100);
  S.temp = S.temp.filter(t => --t.left > 0);
  const idle = cit.filter(a => !a.job).length;
  if (S.hap > 0) for (let k = 1 + floor(S.hap / 12); k-- && S.a.filter(a => a.k === 'cit' && !a.job).length < min(20, 6 + cit.length / 3);) newCit();
  else for (let k = ceil(-S.hap / 15); k--;) { const c = S.a.filter(a => a.k === 'cit'), v = c.find(a => !a.job) || c.find(a => !a.home) || c.sort((p, q) => S.b[p.home].l - S.b[q.home].l)[0]; if (v) removeCit(v); }
  if (S.hungry && m % 6 === 0) say(msg('The granaries are empty and the people are hungry.'), 'bad');
  if (Math.random() < .025 && m > 10) { const g = Math.random() < .6, who = pick(['Caesar', 'Cleopatra', 'Attila']); S.temp.push({ k: 'External events', v: g ? 6 : -5, left: 6, len: 6 }); say(g ? msg('Good news of {who} cheers the city.', { who }) : msg('Troubling news of {who} reaches the city.', { who }), g ? 'good' : 'bad'); }
  // research
  if (S.res) { S.res.left -= 1 / (has('Further Education') ? .7 : has('Basic Education') ? .8 : has('Alphabet') ? .9 : 1); if (S.res.left <= 0) { const t = S.res.n; S.tech.push(t); S.res = null; if (/temporary/.test(TECH[t].fx)) S.temp.push({ k: 'Research', v: 10, left: 6, len: 6 }); if (t === 'Exploration') S.pts += 10; feed = null; say(msg('{x} is complete. {fx}.', { x: t, fx: TECH[t].fx }), 'good'); } }
  for (const k in S.freq) S.freq[k] *= .93; S.rR *= .97; S.rT = S.rT * .97 + .01;
  // donkey carts
  for (const b of blds()) if (b.send && S.b[b.send.to]) { const o = S.b[b.send.to]; let n = 20; for (const g in b.stock) { const k = min(n, b.stock[g] - b.send.keep, roomIn(o, g)); if (k > 0 && !o.block?.[g]) { b.stock[g] -= k; put(o, g, k); n -= k; } } }
  // forts recruit: one weapon, one soldier
  for (const b of blds()) if (b.type === 'fort' && !b.trip) for (const c of b.coh) if (c.n < 25) c.n += floor(takeStore(c.t, min(8, 25 - ceil(c.n))));
  S.stk = [...(S.stk || []), Object.fromEntries(Object.keys(GOODS).map(g => [g, total(g)]).filter(([, n]) => n > 0))].slice(-4);
  const w = S.warned ||= {}, s = shortages().find(s => !(m - w[s.k] < 12)); if (s) { w[s.k] = m; say(hinted(s.text, s.ways), 'bad', ...(s.b ? mid(S.b[s.b]) : [])); } // one a month, each at most once a year
  senate(m); hazards(m, M); war(m, M);
  if (S.money < 0) { if (S.loans > 0) { S.loans--; led('Senate loan', S.loan); say(msg('The Senate grants a loan of {n} d. {left} left.', { n: S.loan, left: S.loans }), 'bad'); } else { S.lost = 1; say(msg('The treasury is empty and the Senate will lend no more.'), 'bad'); } }
}
function senate(m) {
  if (S.req) { if (m > S.req.due) { S.pts -= S.req.loss; say(msg("The Senate's request went unmet. −{n} empire points.", { n: S.req.loss }), 'bad'); S.req = null; } }
  else if (m > 30 && Math.random() < .03) { const g = pick(['wheat', 'stone', 'meat', 'wood', 'oil', 'wine']), n = 20 * (1 + rnd(4)); S.req = { g, n, due: m + 48, gain: 5 + n / 20, loss: 10 }; say(msg('The Senate requests {n} {x|low} within 48 months.', { n, x: GOODS[g].n })); }
}
export function sendRequest() { const r = S.req; if (!r || total(r.g) < r.n) return; takeStore(r.g, r.n); S.pts += r.gain; S.req = null; say(msg('The Senate thanks you. +{n} empire points.', { n: r.gain }), 'good'); }
export const near = (b, type) => blds().some(o => o.type === type && staffed(o) && far(o, b) <= 14 + b.s / 2);
function hazards(m, M) {
  const hard = S.diff === 2;
  for (const b of blds()) {
    const d = DEF[b.type]; if (b.type === 'rubble' || d.cat === 'dec' || b.type === 'well') continue;
    if (hard) { b.risk = clamp((b.risk || 0) + (d.hot ? 5 : 1.6) * (.5 + Math.random()) - (near(b, 'fire') ? 9 : 0)); if (b.risk >= 100) ignite(b); }
    if (b.type === 'house' && hard && b.own && pop() > 2500) { b.riot = clamp(b.riot + max(0, 9 - b.l) * .5 * min(2, pop() / 5000) * (near(b, 'watch') ? .25 : 1)); if (b.riot >= 100) { b.riot = 0; b.mob = 14; say(msg('A riot has broken out!'), 'bad', ...mid(b)); } }
  }
  if (m > 20 && M.bf && Math.random() < .03) { const c = blds().filter(b => b.type !== 'town' && DEF[b.type].cat !== 'dec' && b.type !== 'rubble'); if (c.length) { say(msg('A bush fire has reached the city.'), 'bad'); ignite(pick(c)); } }
  if (m > 40 && M.eq && Math.random() < .012) { say(msg('An earthquake strikes!'), 'bad'); S.quake = S.time; for (const b of blds()) if (b.type !== 'town' && b.type !== 'rubble' && Math.random() < .07) destroy(b, 1); }
  if (M.an === S.stage && !S.wolves) S.wolves = m; if (S.wolves && (m - S.wolves) % 24 === 6) { spawn('wolf', 3); say(msg('Wolves have come out of the forest. Watch towers will drive them off.'), 'bad'); }
}
function ignite(b) { if (b.burn) return; b.burn = 1; b.risk = 0; say(msg('{x} is on fire!', { x: b.type === 'house' ? msg('A house') : DEF[b.type].n }), 'bad', ...mid(b)); }

// ---------- war ----------
const MIL = () => MISSIONS[S.mission].f || [];
const foeField = () => field('foe', access(TOWN()), 1);
function spawn(t, n, people) { // on a random map edge that has a way into the city
  const f = foeField(), edge = []; for (let k = 1; k < N - 1; k++) edge.push(at(k, 1), at(k, N - 2), at(1, k), at(N - 2, k));
  let e = edge.filter(i => f[i] < 1e9 && !occ[i]); if (!e.length) e = [...f.keys()].filter(i => f[i] < 1e9 && f[i] > 40 && !occ[i]); if (!e.length) return;
  const i = pick(e); S.foes.push({ i: S.nid++, t, n, x: i % N, y: (i / N) | 0, people });
}
export const might = b => b.coh.reduce((a, c) => a + c.n * (c.t === 'sword' ? 1.5 : 1), 0) * (has('Bronze Working') ? 1.25 : 1);
const hurt = (b, f) => { for (const c of b.coh) c.n = floor(c.n * (1 - f)); };
function war(m, M) {
  for (const f of MIL()) { if (S.own[f[0]]) continue; const g = S.garr[f[0]]; if (g < f[3]) S.garr[f[0]] = min(f[3], g + 1);
    if (m > 48 && m % 30 === 0) { S.armies.push({ i: S.nid++, from: f[0], people: f[5], lon: f[1], lat: f[2], n: round(f[3] * .25 * (1 + S.diff * .25) + m / 12), left: 8 }); say(msg('An army has left {x} and marches on the city.', { x: f[0] }), 'bad'); } }
  for (const a of S.armies) if (--a.left <= 0) { for (let n = a.n; n > 0; n -= 25) spawn(n > a.n / 2 ? 'melee' : 'archer', min(25, n), a.people); say(msg('{people} troops are at the edge of the city. Order your cohorts to meet them.', { people: a.people }), 'bad'); }
  S.armies = S.armies.filter(a => a.left > 0);
  for (const b of blds()) if (b.trip && --b.trip.left <= 0) {
    const t = b.trip, foe = t.army ? S.armies.find(a => a.i === t.army) : null, p = might(b); if (t.home) { b.trip = null; for (const [k, c] of b.coh.entries()) { c.x = b.x + k * 2; c.y = b.y + b.s; c.tx = null; } say(msg('A legion has returned to its fort.')); continue; }
    const e = t.army ? foe?.n : S.garr[t.city]; b.trip = { home: 1, left: 3, lon: t.lon, lat: t.lat };
    if (!e || S.own[t.city]) continue;
    if (p >= e) { hurt(b, (e / p) ** 1.5 * .8); if (foe) { S.armies = S.armies.filter(a => a !== foe); say(msg('Our legion destroyed the enemy army.'), 'good'); } else { S.own[t.city] = 1; S.cnt.capture++; S.pts += 25; say(msg('{x} has been captured. +25 empire points.', { x: t.city }), 'good'); } }
    else { const left = ceil(e * (1 - (p / e) ** 1.5 * .8)); if (foe) foe.n = left; else S.garr[t.city] = left; hurt(b, .85); say(msg('Our legion was beaten back with heavy losses.'), 'bad'); }
  }
}
export function order(c, x, y) { // send a cohort to the open tile nearest (x, y)
  let best = 1e9; for (let i = 0; i < N * N; i++) { const d = hypot(i % N - x, ((i / N) | 0) - y); if (d < best && tileCost(i)) { best = d; c.tx = i % N; c.ty = (i / N) | 0; } } c.nx = null;
}
export function march(b, to) { if (b.trip || might(b) < 1) return; b.trip = { left: to.army ? 2 : 5, ...to }; }
function combat(dt) {
  const sq = blds().filter(b => b.type === 'fort' && !b.trip).flatMap(b => b.coh.filter(c => c.n > 0)), bz = has('Bronze Working') ? 1.25 : 1;
  for (const c of sq) if (c.tx != null) { const f = field('p' + at(c.tx, c.ty), [at(c.tx, c.ty)]); if (step(c, f, c.t === 'sword' ? 1.3 : 1.9, dt)) c.tx = null; }
  for (const e of S.foes) {
    const foe = sq.map(c => [hypot(c.x - e.x, c.y - e.y), c]).sort((a, b) => a[0] - b[0])[0], r = e.t === 'archer' ? 6 : 1.8;
    if (foe && foe[0] < r) { foe[1].n = max(0, foe[1].n - e.n * dt * (e.t === 'archer' ? foe[1].form === 'turtle' ? .015 : .05 : e.t === 'wolf' ? .01 : .06) / (foe[1].t === 'sword' ? 1.4 : 1)); continue; }
    const t = TOWN(); if (!t) return;
    const hit = step(e, foeField(), e.t === 'wolf' ? 1.3 : .9, dt, 1);
    if (hit === true && e.t === 'wolf') { e.n = 0; continue; } // finding only the town square, wolves slink off
    if (hit) { const b = hit === true ? t : S.b[occ[hit]]; if (b) { b.hp -= e.n * dt * (e.t === 'wolf' ? .5 : .35); if (b.hp <= 0) { say(msg('{x} was destroyed.', { x: b.type === 'house' ? msg('A house') : DEF[b.type].n }), 'bad', e.x, e.y); destroy(b, 1); } } }
  }
  for (const c of sq) { const tw = S.foes.length && blds().some(b => b.type === 'tower' && far(b, { x: c.x, y: c.y, s: 1 }) < 3), R = c.t === 'sword' ? 1.8 : tw ? 9 : 6; const e = S.foes.find(e => hypot(c.x - e.x, c.y - e.y) < R); if (e) e.n -= c.n * dt * (c.t === 'sword' ? c.form === 'turtle' ? .04 : .1 : R > 2 && hypot(c.x - e.x, c.y - e.y) < 1.8 ? .03 : .06) * bz; }
  for (const e of S.foes) if (e.t === 'wolf' && near({ x: e.x, y: e.y, s: 1 }, 'watch')) e.n -= dt * .5;
  if (S.foes.length) { S.foes = S.foes.filter(e => e.n > .3); if (!S.foes.length) say(msg('The city is safe again.'), 'good'); }
}

// ---------- trade ----------
export const routeCost = () => 500 * (has('Cartography') ? .5 : has('Sundial') ? .75 : 1);
export const cityGoods = id => { const c = CITIES[id]; return { sells: c[5].split(' '), buys: c[6].split(' ') }; };
export function openRoute(id) { if (S.open[id] || S.money < routeCost()) return; led('Trade routes', -routeCost()); S.open[id] = 1; S.pts += 8; say(msg('A trade route to {x} is open. +8 empire points.', { x: CITIES[id][0] }), 'good'); }
export function tradeRoad(id) { if (S.trade[id] || S.money < 400) return; led('Trade routes', -400); S.trade[id] = 1; S.pts += 5; }
export function tripMonths(b, id) {
  const c = CITIES[id], m = MISSIONS[S.mission].at, d = hypot(c[1] - m[0], c[2] - m[1]), sea = c[3] === 'sea';
  return sea ? (has('Rope Making') ? .5 : 1) + d / 7 / (has('Double Skinned Hull') ? 2 : has("Ship's Keel") ? 1.5 : 1) : 1 + d / 6 * (S.trade[id] ? .6 : 1) / (has('Astronomy') ? 1.5 : 1);
}
function tickTrade(b, mo) {
  const t = b.tr, sea = DEF[b.type].trade === 'sea'; b.why = '';
  if (b.go) { if ((b.go.left -= mo) <= 0) { const g = b.go; b.go = null; const v = GOODS[g.g].p * g.n;
    if (g.mode === 'sell') { led('Trade income', v * (has('Free Enterprise') ? 1.1 : 1)); S.sold[g.g] = (S.sold[g.g] || 0) + g.n; } else putStore(g.g, g.n); } return; }
  if (!staffed(b)) return; if (!t.city || !t.g || !S.open[t.city] || t.n < 1) { b.why = msg('Choose a city and a good'); return; }
  if (sea && !b.ship) { if (ready('ship')) { takeMade('ship', 1); b.ship = 1; } else { b.why = msg('Needs a ship from a large boatyard'); return; } }
  if (t.mode === 'sell') { const n = floor(min(t.n, total(t.g))); if (n < 1) { b.why = msg('No {x|low} in storage', { x: GOODS[t.g].n }); return; } takeStore(t.g, n); b.go = { g: t.g, n, mode: 'sell' }; }
  else { const room = storesFor(t.g).reduce((a, s) => a + max(0, roomIn(s, t.g)), 0), n = floor(min(t.n, room, max(0, S.money) / GOODS[t.g].p)); if (n < 1) { b.why = room < 1 ? msg('No storage room') : msg('Not enough denarii'); return; } led('Imports', -n * GOODS[t.g].p); b.go = { g: t.g, n, mode: 'buy' }; }
  b.go.left = b.go.tot = tripMonths(b, t.city);
}

// ---------- shows ----------
export const showsFor = tier => SHOWS.map((s, i) => [i, s]).filter(([, s]) => s[2] <= tier);
function tickVenue(b, mo) {
  const d = DEF[b.type]; if (d.wonder && b.got < 1e6) return;
  if (b.on > 0) { b.on -= mo; return; }
  let need, key = d.venue;
  if (d.venue === 'arena') { const list = showsFor(d.tier), [i, s] = b.show != null && b.show >= 0 ? list.find(l => l[0] === b.show) || list[0] : list.find(([, s]) => s[0] === s[1] ? ready(s[0]) > 1 : ready(s[0]) && ready(s[1])) || list[0]; need = s[0] === s[1] ? { [s[0]]: 2 } : { [s[0]]: 1, [s[1]]: 1 }; key = i; }
  else need = { music: { music: 1 }, play: { actor: 2 }, race: { team: 2 } }[d.venue];
  const miss = Object.keys(need).filter(g => ready(g) < need[g]);
  if (miss.length) { const [a, c] = miss.map(g => msg('{n} {x|low}', { n: need[g], x: GOODS[g].n })); b.why = c ? msg('Waiting for {a} and {b}', { a, b: c }) : msg('Waiting for {a}', { a }); return; }
  for (const g in need) takeMade(g, need[g]);
  b.why = ''; b.on = 5; S.freq[d.venue] = (S.freq[d.venue] || 0) + 1; if (d.venue === 'arena') S.seen[key] = month(); if (d.venue === 'race') S.cnt.race++;
}

// ---------- supply: which buildings provide something, in the order goods pass through them ----------
const allowed = d => !d.wonder && !MISSIONS[S.mission].no?.includes(d.id) && !(d.on && !S.t.includes(T[d.on]));
const source = f => Object.values(DEF).filter(d => allowed(d) && f(d)).map(d => d.id);
const importers = g => [...new Set(Object.values(CITIES).filter(c => c[5].split(' ').includes(g)).map(c => c[3] === 'sea' ? 'dock' : 'market'))].filter(id => allowed(DEF[id])); // for goods that cannot be made here
export const built = id => id === 'aqueduct' ? S.aq.some(v => v) : id === 'shack' ? blds().some(b => b.type === 'house') : blds().some(b => b.type === id);
const showGoods = (d, show) => d.venue === 'arena' ? [...new Set((showsFor(d.tier).find(([i]) => i === show) || showsFor(d.tier)[0])[1].slice(0, 2))] : { music: ['music'], play: ['actor'], race: ['team'] }[d.venue] || [];
export function route(id) { // the building itself, after everything it depends on
  const d = DEF[id], from = [...Object.keys(d.in || {}), ...showGoods(d)].flatMap(g => waysTo(g)[0] || []);
  return [...new Set([...from, ...(d.piped || id === 'cistern' ? ['aqueduct', 'cistern'] : []), id])];
}
const lacking = w => w.filter(id => !built(id)).length;
const ways = ids => ids.map(route).sort((a, b) => lacking(a) - lacking(b)); // the way that is closest to complete comes first
export const waysTo = g => { const m = source(d => d.out === g); return ways(m.length ? m : importers(g)); };
export const waysFor = n => n === 'piped' ? [route('cistern')] : NEEDS[n].g ? waysTo(NEEDS[n].g) : ways(source(d => d.need === n || d.need2 === n));
const hinted = (text, w = []) => { const id = w[0]?.find(id => !built(id)), c = id || w[0]?.at(-1); const v = c && { x: text, c: DEF[c].n }; return !c ? text : id ? msg('{x}. You still need: {c}.', v) : c === 'shack' ? msg('{x}. Build more: {c}.', v) : msg('{x}. Supplied by: {c}.', v); };
export function supplies(b) { // what a building takes in, for its panel: [[good or '', ways]]
  const d = DEF[b.type], r = [...Object.keys(d.in || {}), ...(d.wonder && b.got < 1e6 ? [] : showGoods(d, b.show))];
  if (d.wonder && b.got < d.wonder) r.push('stone'); if (b.coh) r.push(...new Set(b.coh.map(c => c.t))); if (d.trade === 'sea' && !b.ship) r.push('ship'); if (d.trade && b.tr?.mode === 'sell' && b.tr.g) r.push(b.tr.g);
  return [...r.map(g => [g, waysTo(g)]), ...((d.piped || b.type === 'cistern') && !b.wet ? [['', [route('cistern').slice(0, d.piped ? 2 : 1)]]] : [])];
}
export function goalWays([k, n, x]) { // buildings that move a goal forward
  return k === 'good' ? waysTo(x).map(w => [...w, GOODS[x].s === 'g' ? 'granary' : 'warehouse']) : k === 'sold' ? waysTo(x).map(w => [...w, 'market']) : k === 'visit' ? waysFor(x) : k === 'wed' ? waysFor('temple') : k === 'race' ? [route('circus')] : k === 'capture' ? [['fort']] : [];
}

// ---------- shortages: what is missing or running out, most urgent first ----------
const gone = (x, n) => n <= 1 ? msg('{x}: gone within a month', { x }) : msg('{x}: gone in about {n} months', { x, n: ceil(n) });
let short = [], shortAt = '';
export function shortages() { // [{ k: key, text, why, ways: buildings that supply it, b: building to look at }]
  const key = floor(S.time / 3) + ':' + ver; if (key === shortAt) return short; shortAt = key;
  const r = [], all = blds(), homes = all.filter(b => b.type === 'house' && b.own), add = (k, text, o) => r.push({ k, text, ...o }), stk = S.stk || [];
  const left = f => { const v = stk.map(f); return v.length > 3 && v.every((n, i) => !i || n < v[i - 1]) ? v[3] / ((v[0] - v[3]) / 3) : 1e9; }; // months until empty, when it fell three months running
  const food = left(o => EDIBLE.reduce((n, g) => n + (o[g] || 0), 0));
  if (S.hungry) add('food', msg('No food in the granaries'), { ways: ways(source(d => EDIBLE.includes(d.out))) }); else if (food <= 6) add('food', gone(msg('Food'), food), { ways: ways(source(d => EDIBLE.includes(d.out))) });
  const net = Object.entries(S.last).reduce((n, [k, v]) => n + (/Construction|Research|Trade routes|Senate loan/.test(k) ? 0 : v), 0); // running costs only
  if (net < 0 && S.money < -net * 6) add('money', gone(msg('Treasury'), max(0, S.money) / -net), { why: msg('Running costs are higher than income') });
  // homes that miss something they need to stay as they are, and cannot get it
  const lack = {}; for (const h of homes) for (const n of h.l === 1 ? wants(h) : HOUSES.slice(1, h.l).flatMap(o => o.needs)) if ((h.m[n] || 0) < 25) { const { why } = supplier(h, n); if (why) (lack[n] ||= { n: 0, b: h.id, why }).n++; }
  for (const [n, o] of Object.entries(lack).sort((a, b) => b[1].n - a[1].n)) { const x = NEEDS[n].n; add('home:' + (NEEDS[n].g || n), o.n > 1 ? msg('{n} homes lack {x|low}', { n: o.n, x }) : msg('1 home lacks {x|low}', { x }), { b: o.b, why: o.why, ways: waysFor(n) }); }
  // workshops that have waited two months for a material
  const idle = {}; for (const b of all) if (b.lack && !b.off && !(b.got >= 1e6) && S.time - b.lack.t > MONTH * 2 && staffed(b)) (idle[b.lack.g] ||= []).push(b);
  for (const [g, l] of Object.entries(idle)) { const x = GOODS[g].n; add('work:' + g, l.length > 1 ? msg('{n} workplaces lack {x|low}', { n: l.length, x }) : msg('{b}: lacks {x|low}', { b: DEF[l[0].type].n, x }), { b: l[0].id, ways: waysTo(g) }); }
  // people
  const cit = S.a.filter(a => a.k === 'cit'), job = cit.filter(a => a.job), out = job.filter(a => !a.home).length, bare = job.length === cit.length ? all.filter(b => DEF[b.type].w && !b.off && !staffed(b) && !blocked(b)) : [], cut = all.filter(b => DEF[b.type].w && !b.off && !(b.got >= 1e6) && blocked(b));
  if (cut.length) add('path', cut.length > 1 ? msg('{n} workplaces cannot be reached', { n: cut.length }) : msg('{b}: cannot be reached', { b: DEF[cut[0].type].n }), { b: cut[0].id, why: msg('Leave a free tile beside it that people can walk to') });
  if (bare.length) add('staff', bare.length > 1 ? msg('{n} workplaces have no staff', { n: bare.length }) : msg('{b}: no staff', { b: DEF[bare[0].type].n }), { b: bare[0].id, why: msg('Wait for settlers, give it priority, or close a workplace you can spare') });
  if (month() >= 6 && out * 2 > job.length) add('house', msg('{n} workers have no home', { n: out * 100 }), { ways: [['shack']] });
  for (const t of ['sword', 'javelin']) { const f = all.find(b => b.type === 'fort' && !b.trip && b.coh.some(c => c.t === t && c.n < 25)); if (f && total(t) < 1) add('arms:' + t, msg('Fort: waiting for {x|low}', { x: GOODS[t].n }), { b: f.id, ways: waysTo(t) }); }
  // stored goods that homes or workshops use and that keep falling
  const used = new Set([...homes.flatMap(h => wants(h).map(n => NEEDS[n].g)), ...all.flatMap(b => Object.keys(DEF[b.type].in || {}))]);
  for (const g of used) if (g && total(g) > 0 && !lack[g] && !idle[g]) { const n = left(o => o[g] || 0); if (n <= 4) add('low:' + g, gone(GOODS[g].n, n), { ways: waysTo(g) }); }
  return short = r;
}

// ---------- goals ----------
export function goalNow([k, n, x]) { return k === 'good' ? total(x) : k === 'house' ? blds().filter(b => b.type === 'house' && b.own && b.l >= x).length : k === 'pop' ? pop() : k === 'civ' ? S.civ.total : k === 'money' ? S.money : k === 'empire' ? S.pts : k === 'sold' ? S.sold[x] || 0 : k === 'visit' ? S.visit[x] || 0 : S.cnt[k]; }
export function goalText([k, n, x]) {
  return { good: () => msg('Store {n} {x|low}', { n, x: GOODS[x].n }), house: () => msg('{n} homes at {x|low} or better', { n, x: HOUSES[x].n }), pop: () => msg('Population {n}', { n }), civ: () => msg('Civilization rating {n}', { n }), money: () => msg('Hold {n} d', { n }), empire: () => msg('{n} empire points', { n }),
    sold: () => msg('Sell {n} {x|low}', { n, x: GOODS[x].n }), visit: () => msg('{n} baths taken', { n }), wed: () => msg('{n} weddings', { n }), race: () => msg('{n} chariot races', { n }), capture: () => msg('Capture {n} enemy cities', { n }) }[k]();
}
function goals() {
  const M = MISSIONS[S.mission], st = M.stages[S.stage]; if (!st || S.won) return;
  if (M.limit && S.stage === 0 && month() > M.limit) { S.lost = 1; say(msg('Time has run out.'), 'bad'); return; }
  if (st.every(g => goalNow(g) >= g[1])) { S.stage++; if (S.stage >= M.stages.length) { S.won = 1; say(msg('{x} is complete.', { x: M.n }), 'good'); } else { say(msg('Stage complete. New goals have arrived.'), 'good'); } }
}
export function research(n) { const t = TECH[n]; if (S.res || has(n) || t.req && !has(t.req) || S.money < t.cost) return; led('Research', -t.cost); S.res = { n, left: t.mo, tot: t.mo }; }

// ---------- main tick ----------
let sec = 0;
function secondly() {
  water4(); const mo = 1 / MONTH;
  // jobs, then homes
  const count = {}; for (const a of S.a) if (a.job) count[a.job] = (count[a.job] || 0) + 1;
  let idle = S.a.filter(a => a.k === 'cit' && !a.job);
  for (const b of blds().sort((p, q) => (q.pri || 0) - (p.pri || 0))) { const d = DEF[b.type]; if (!d.w || b.off || b.got >= 1e6) continue; while (idle.length && (count[b.id] || 0) < d.w) { idle.pop().job = b.id; count[b.id] = (count[b.id] || 0) + 1; } if (!idle.length) break; }
  let homeless = S.a.filter(a => a.k === 'cit' && a.job && !a.home && S.b[a.job]);
  for (const h of blds()) if (h.type === 'house' && !h.own && homeless.length) { const a = homeless.reduce((p, q) => far(S.b[p.job], h) <= far(S.b[q.job], h) ? p : q); a.home = h.id; h.own = a.i; if (h.l === 8 && !h.wed) for (const n of HOUSES.slice(1, 8).flatMap(o => o.needs)) h.m[n] = 60; homeless = homeless.filter(o => o !== a); }
  for (const b of blds()) {
    if (!S.b[b.id]) continue; const d = DEF[b.type];
    if (b.type === 'house') tickHouse(b, mo); if (d.trade) tickTrade(b, mo); if (d.venue) tickVenue(b, mo);
    if (b.off || b.got >= 1e6 && d.w) for (const a of workers(b)) { a.job = 0; if (a.at === b.id) a.at = a.home; }
    if (b.burn || b.mob) {
      const help = near(b, b.burn ? 'fire' : 'watch'), wet = b.burn && blds().some(o => o.type === 'well' && far(o, b) < 5);
      if (b.burn) { b.hp -= help ? 1 : 4; if (Math.random() < (help ? .15 : .01) + (wet ? .05 : 0)) b.burn = 0; }
      if (b.mob) { if (--b.mob <= 0 || help && Math.random() < .3) b.mob = 0; }
      if (Math.random() < .05) { const o = blds().find(o => o !== b && !o.burn && o.type !== 'rubble' && o.type !== 'town' && far(o, b) < (o.s + b.s) / 2 + 1.5); if (o) if (b.mob) o.hp -= 30; else if (Math.random() < .3) ignite(o); if (o && o.hp <= 0) destroy(o, 1); }
      if (b.hp <= 0) { destroy(b, 1); say(msg('A building burned down.'), 'bad', b.x, b.y); }
    } else if (b.hp < d.hp && !S.foes.length) b.hp = min(d.hp, b.hp + .5);
  }
  goals();
}
export function tick(dt) {
  if (!S || S.lost || !S.town) return;
  const m = month(); S.time += dt;
  for (const a of S.a.slice()) tickAgent(a, dt);
  combat(dt);
  if ((sec += dt) >= 1) { sec -= 1; secondly(); }
  if (month() !== m) monthly();
}
