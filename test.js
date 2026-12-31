// Headless check: a bot builds a city and the rules must carry it forward.
import assert from 'node:assert';
import * as G from './sim.js';
import { tr } from './i18n.js';
import { DEF, N, MISSIONS, HOUSES, NEEDS, TECH, GOODS, MONTH, CITIES } from './data.js';
// data integrity
for (const d of Object.values(DEF)) { for (const g of [...Object.keys(d.in || {}), d.out].filter(Boolean)) assert(GOODS[g], d.id + ' ' + g); if (d.tech) assert(TECH[d.tech], d.tech); }
for (const h of HOUSES.slice(1)) for (const n of h.needs) assert(NEEDS[n] && (n === 'piped' || Object.values(DEF).some(d => d.need === n || d.need2 === n || NEEDS[n].g && d.out === NEEDS[n].g)), n);
for (const t of Object.values(TECH)) assert(!t.req || TECH[t.req], t.n);
for (const c of Object.values(CITIES)) for (const g of (c[5] + ' ' + c[6]).split(' ')) assert(GOODS[g], g);
assert.equal(Object.keys(NEEDS).length, 28);
const near = (id, cx, cy, h) => { for (let r = 0; r < 42; r++) for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== r) continue; if ((x % 7 === 0 || y % 7 === 0) && id !== 'road') { } const s = G.sizeOf(id, h); let ok = true; if (id !== 'road' && id !== 'aqueduct') { for (let k = 0; k < s; k++) if ((x + k) % 8 === 0 || (y + k) % 8 === 0) ok = false; } if (ok && !G.canPlace(id, x, y, h)) return G.place(id, x, y, 0, h) || [x, y]; } return null; };
const months = n => { for (let i = 0; i < n * MONTH * 10; i++) G.tick(.1); };
const stat = l => { const s = G.S, hs = {}; for (const b of G.blds()) if (b.type === 'house') hs[b.l] = (hs[b.l] || 0) + 1; console.log(l.padEnd(10), 'm', G.month(), 'pop', G.pop(), '$', Math.round(s.money), 'hap', Math.round(s.hap), 'stage', s.stage, 'civ', s.civ.total.toFixed(0), 'houses', JSON.stringify(hs), 'meat', G.total('meat') | 0, 'stone', G.total('stone') | 0); };
for (const id in MISSIONS) { G.newGame(id, 1); const c = {}; for (const t of G.S.t) c[t] = (c[t] || 0) + 1; for (const [k, t] of [['stone', 4], ...(MISSIONS[id].map.iron ? [['iron', 5]] : []), ...(MISSIONS[id].map.marble ? [['marble', 6]] : []), ['wood', 3], ['river', 1]]) assert(c[t] > 15, id + ' lacks ' + k); assert(!G.canPlace('town', 38, 38), id + ' town: ' + tr(G.canPlace('town', 38, 38))); }

G.newGame(process.argv[2] || 'fields', 0); G.S.money = 60000;
const B = (id, n = 1) => { for (let i = 0; i < n; i++) if (!near(id, 40, 40)) console.log('no room', id); };
assert.equal(G.place('town', 38, 38), '');
for (let k = 8; k < 72; k += 8) for (let j = 12; j < 68; j++) { G.place('road', k, j); G.place('road', j, k); }
B('warehouse'); B('granary'); B('wood', 2); B('stone'); B('well', 2); B('goat'); B('butcher'); B('shack', 8); months(12); stat('start');
B('flax'); B('tunics'); B('shack', 6); B('goat',2); B('butcher',2); B('olive'); B('press'); months(16); stat('huts');
B('carpenter'); B('mercury'); B('jupiter'); B('wheat', 2); B('mill'); B('bakery'); B('taverna'); B('goat',2); B('butcher',2); B('granary'); B('tunics'); B('press'); B('shack', 10); months(24); stat('hovels');
// water: cistern + aqueduct from the river
B('cistern'); B('bath'); const cis = G.blds().find(b => b.type === 'cistern');
{ let y = Math.round(cis.y / 8) * 8, x = cis.x; while (x > 0 && G.S.t[y * N + x] !== 1) { G.place('aqueduct', x, y); x--; } }
G.touch(); console.log('fed', G.water4().length, cis.wet);
B('wheat',2); B('mill'); B('bakery'); B('warehouse'); B('school'); B('doctor'); B('hospital'); B('fruit'); B('fruiter'); B('slaves'); B('library'); B('tailor'); B('musician'); B('piazza');
const grow = n => { for (let i = 0; i < n; i++) { months(6); for (const h of G.blds()) if (h.ready) { for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (!G.canPlace('house', h.x + dx, h.y + dy, h)) { G.place('house', h.x + dx, h.y + dy, 0, h); break; } if (h.ready) near('house', h.x, h.y, h); } if (!G.S.res) { const t = Object.values(TECH).find(t => !G.has(t.n) && (!t.req || G.has(t.req)) && t.cost < G.S.money); if (t) G.research(t.n); } } };
grow(8); stat('insulae');
B('grape'); B('winery'); B('blower'); B('spa'); B('date'); B('dater'); B('cabinet'); B('barber'); B('senate'); B('dressmaker'); B('florist'); B('geese'); B('gooser'); B('theatre'); B('actors'); B('market'); B('shack', 8);
grow(16); stat('domus');
const mk = G.blds().find(b => b.type === 'market'); if (mk) mk.tr = { city: 'rome', g: 'wine', mode: 'sell', n: 10 };
grow(24); stat('late'); console.log('sold', G.S.sold, 'tech', G.S.tech.length, 'visits', JSON.stringify(G.S.visit));
const need = {}; for (const h of G.blds()) if (h.type === 'house' && h.own) for (const n of G.wants(h)) if (!(h.m[n] > 0)) { const s = G.supplier(h, n); const k = h.l + ':' + n + ' ' + (tr(s.why) || 'ok'); need[k] = (need[k] || 0) + 1; } console.log(need);
console.log(G.mood().f, G.S.last); const why = {}; for (const b of G.blds()) if (b.why) why[b.type + ': ' + tr(b.why)] = 1; console.log(Object.keys(why)); console.log(G.S.log.slice(0, 6).map(l => tr(l.text)));
const json = JSON.stringify(G.S); G.load(json); months(1); assert(Math.max(...G.blds().map(b => b.l || 0)) >= 8, 'nobody reached an insula'); console.log('ok, save size', json.length);
// Second scenario: with goods supplied, one home must climb all 15 levels.
G.newGame('fields', 0); G.S.money = 90000; G.place('town', 38, 38);
for (let k = 8; k < 72; k += 8) for (let j = 12; j < 68; j++) { G.place('road', k, j); G.place('road', j, k); }
for (const id of ['shack', 'warehouse', 'granary', 'well', 'senate', 'cistern', 'bath', 'spa', 'school', 'doctor', 'hospital', 'slaves', 'library', 'barber', 'mercury', 'taverna', 'fire', 'watch']) B(id);
B('shack', 14);
const pipe = () => { G.blds().find(b => b.type === 'warehouse').stock.stone = 99; // free build: aqueducts consume stone
  const c = G.blds().find(b => b.type === 'cistern'), y = c.y > 40 ? Math.ceil(c.y / 8) * 8 : Math.floor(c.y / 8) * 8; for (const d of [-1, 1]) { let x = c.x; while (x > 0 && x < N && G.S.t[y * N + x] !== 1) x += d; if (x > 0 && x < N) { for (let k = c.x; k !== x; k += d) G.place('aqueduct', k, y); break; } } G.touch(); console.log('cistern', c.x, c.y, 'fed', G.water4().length, !!c.wet); }; pipe();
const top = () => Math.max(...G.blds().map(b => b.l || 0)); let last = 0;
for (let i = 0; i < 90 && top() < 15; i++) {
  for (const b of G.blds()) if (DEF[b.type].store) for (const g in GOODS) if (GOODS[g].s === DEF[b.type].store) b.stock[g] = 30;
  grow(1); if (top() !== last) { last = top(); console.log('month', G.month(), HOUSES[last].n); }
}
const hi = G.blds().filter(b => b.l).sort((a, b) => b.l - a.l)[0]; if (hi.l < 15) console.log(hi, G.wants(hi).filter(n => !(hi.m[n] > 0)).map(n => n + ': ' + (tr(G.supplier(hi, n).why) || 'ok')));
assert.equal(top(), 15, 'no palace');
// Third: war, shows, wonders
G.newGame('cyrene', 2); G.S.money = 90000; G.S.tech.push('Fine Art', 'Architecture'); G.place('town', 38, 38);
B('warehouse', 3); B('granary'); B('obelisk'); B('fort'); B('amphi'); B('murmillo'); B('thracian'); B('shack', 6); B('watch'); B('fire');
for (let i = 0; i < 70; i++) { for (const b of G.blds()) { if (b.type === 'warehouse') { b.stock.sword = 20; b.stock.stone = 50; } if (b.type === 'granary') b.stock.meat = 100; } months(1);
  const f = G.blds().find(b => b.type === 'fort'), n = G.might(f); if (i === 40) G.march(f, { city: 'Egyptian outpost', lon: 26, lat: 30 }); if (G.S.foes[0]) for (const c of f.coh) G.order(c, G.S.foes[0].x, G.S.foes[0].y); }
console.log('captured', G.S.cnt.capture, 'foes', G.S.foes.length, 'arena shows', G.S.freq.arena, 'obelisk', G.blds().find(b => b.type === 'obelisk')?.got); console.log(G.S.log.slice(0, 14).map(l => l.m + ' ' + tr(l.text)));
assert(G.S.cnt.capture === 1 && G.S.freq.arena > 0);
console.log('all good');
// Fourth: the opening missions are winnable on their own budget, on every difficulty.
for (const diff of [0, 1, 2]) {
  const play = (id, steps, cap) => { G.newGame(id, diff); assert.equal(G.place('town', 38, 38), ''); for (let j = 24; j < 57; j++) { G.place('road', j, 48); G.place('road', 48, j); }
    for (const [ids, wait] of steps) { for (const b of ids) if (!near(b, 41, 41)) console.log('no room for', b, G.canPlace(b, 41, 41)); months(wait); }
    while (!G.S.won && !G.S.lost && G.month() < cap) months(1); console.log(id, diff, 'won', G.S.won, 'lost', G.S.lost, 'month', G.month(), 'money', Math.round(G.S.money), 'loans left', G.S.loans, 'pop', G.pop(), 'hap', Math.round(G.S.hap)); if (!G.S.won) stat(id); assert(G.S.won, id); };
  play('lavinium', [[['warehouse', 'granary', 'stone', 'well', 'goat', 'butcher', 'shack', 'shack', 'shack', 'shack'], 8], [['flax', 'tunics', 'watch', 'shack', 'shack', 'shack', 'shack'], 8], [['goat', 'butcher', 'shack', 'shack', 'shack', 'shack'], 6]], 150);
  play('capena', [[['warehouse', 'granary', 'well', 'goat', 'butcher', 'shack', 'shack', 'shack', 'shack'], 8], [['flax', 'tunics', 'fire', 'shack', 'shack', 'shack', 'shack'], 8], [['olive', 'press', 'goat', 'butcher', 'shack', 'shack', 'shack'], 10], [['wood', 'carpenter', 'mercury', 'shack', 'shack'], 8], [['wheat', 'mill', 'bakery', 'taverna', 'shack', 'shack', 'shack'], 10]], 260);
}
// Fifth: invaders reach the city, damage it, and a cohort beats them.
G.newGame('mediolanum', 1); G.S.money = 90000; G.place('town', 38, 38); B('warehouse'); B('granary'); B('fort'); B('shack', 4); B('well'); B('goat'); B('butcher');
{ let seen = 0, met = 0; for (let i = 0; i < 100; i++) { for (const b of G.blds()) { if (b.type === 'warehouse') b.stock.sword = 40; if (b.type === 'granary') b.stock.meat = 60; }
  for (let k = 0; k < MONTH; k++) { if (G.S.foes.length) { seen = 1; for (const c of G.blds().find(b => b.type === 'fort')?.coh || []) G.order(c, G.S.foes[0].x, G.S.foes[0].y); } else if (seen) met = 1; for (let j = 0; j < 10; j++) G.tick(.1); } }
  console.log('invasion seen', seen, 'beaten', met, 'lost', G.S.lost); assert(seen && met && !G.S.lost); }
// Sixth: shortages are reported while they last, and only then.
G.newGame('fields', 1); G.S.money = 90000; G.place('town', 38, 38); B('shack', 3); B('butcher'); B('warehouse'); B('granary'); months(9);
{ const keys = () => G.shortages().map(s => s.k); for (const k of ['home:water', 'work:goat']) assert(keys().includes(k), k + ' not in ' + keys()); assert(G.S.log.some(l => tr(l.text).includes('water')), 'no warning');
  B('well'); B('goat', 2); months(8); for (const k of ['home:water', 'work:goat']) assert(!keys().includes(k), k + ' still reported');
  const g = G.blds().find(b => b.type === 'granary'); for (const b of G.blds()) if (b.type === 'goat' || b.type === 'butcher') { b.off = 1; b.stock = {}; } const seen = new Set(); g.stock = { bread: 12 }; for (let i = 0; i < 24; i++) { months(1); G.shortages().forEach(s => seen.add(s.k + ' ' + tr(s.text))); } console.log([...seen]); assert([...seen].some(s => /food Food: gone/.test(s)) && [...seen].some(s => /No food/.test(s)), 'food');
  G.S.money = 30; G.S.wages = 10; months(1); G.S.money = 1; G.touch(); assert(keys().includes('money'), 'money'); }
// Every need and every good can be traced to buildings the mission allows, or to trade; hints name the first missing one.
for (const id in MISSIONS) { G.newGame(id, 1); for (const n in NEEDS) assert(G.waysFor(n).length && G.waysFor(n).every(w => w.every(b => DEF[b] && !MISSIONS[id].no?.includes(b))), id + ' ' + n); }
G.newGame('fields', 1); G.S.money = 90000; G.place('town', 38, 38); assert.deepEqual(G.waysFor('bed'), [['wood', 'carpenter']]); assert.deepEqual(G.waysFor('bread'), [['wheat', 'mill', 'bakery']]); assert.equal(G.waysFor('meat')[0].at(-1), 'butcher');
{ B('shack'); const h = G.blds().find(b => b.type === 'house'); assert.equal(tr(G.supplier(h, 'bed').why), 'Not built yet'); B('carpenter'); assert.equal(tr(G.supplier(h, 'bed').why), 'Out of stock nearby'); }
// Seventh: a priority workplace is staffed before older ones, and an enclosed one is reported.
G.newGame('fields', 0); G.S.money = 90000; G.place('town', 38, 38); B('warehouse'); B('flax', 4); B('cabinet');
{ const c = G.blds().find(b => b.type === 'cabinet'); c.pri = 1; for (let i = 0; i < 15; i++) G.tick(.1); assert.equal(G.workers(c).length, 1, 'priority'); assert(!G.blocked(c) && G.blds().some(b => !G.staffed(b)));
  for (let k = 0; k < c.s; k++) for (const [x, y] of [[c.x + k, c.y - 1], [c.x + k, c.y + c.s], [c.x - 1, c.y + k], [c.x + c.s, c.y + k]]) G.place('wall', x, y); // a neighbour may already fill the tile
  months(6); assert(G.blocked(c) && G.shortages().some(s => s.k === 'path'), 'enclosed'); for (const b of G.blds()) if (b.type === 'wall') G.destroy(b); assert(!G.blocked(c), 'reopened');
  G.destroy(G.S.b[G.S.town]); G.blocked(c); G.shortages(); assert(G.S.lost, 'the open panel survives the fall of the city'); }
console.log('everything passed');
