// Every text the player can see must have an entry in each language file, with the same {values}, and no entry may be left over.
import { readFileSync } from 'node:fs';
import * as D from './data.js';
import * as G from './sim.js';
import { STEPS } from './guide.js';
import { MODES, KEYS } from './start.js';
import { LANGS } from './i18n.js';

const used = new Set(), add = (...a) => a.flat(9).forEach(s => typeof s === 'string' && s && used.add(s)), V = Object.values, names = o => V(o).forEach(x => add(x.n, x.tip, x.t, x.fx, x.text));
// text written in the code: tr('…'), msg('…'), ledger entries and report names
for (const f of ['main.js', 'start.js', 'sim.js', 'guide.js']) {
  const src = readFileSync(new URL(f, import.meta.url), 'utf8');
  for (const m of src.matchAll(/\b(?:tr|msg|led)\((?:'((?:[^'\\]|\\.)*)'|"([^"]*)")/g)) add(m[1] ?? m[2]);
  for (const m of src.matchAll(/'dlg:([A-Z]\w+)'/g)) add(m[1]);
}
// text in the data
[D.GOODS, D.DEF, D.HOUSES.slice(1), D.NEEDS, D.TECH, D.MISSIONS, MODES].forEach(names); add(V(D.CATS), D.DIFF, Object.keys(D.TREES), V(D.CITIES).map(c => c[0]), KEYS.map(([t, , o]) => [t, o]));
for (const m of V(D.MISSIONS)) for (const f of m.f || []) add(f[0], f[5]);
for (const s of STEPS) add(s.h, s.p, s.tip, s.b, s.tasks.map(t => Array.isArray(t.t) ? t.t[0] : t.t));
G.newGame('fields', 0); add(Object.keys(G.mood().f), V(G.S.civ.parts).map(p => Object.keys(p)));

let bad = 0; const holes = s => (s.match(/\{\w+(?=[|}])/g) || []).sort().join(), say = (l, what, k) => { bad++; console.log(`${l}: ${what}: ${k}`); };
for (const [l, [, dict]] of Object.entries(LANGS)) if (l !== 'en') {
  for (const k of used) if (!dict[k]) say(l, 'missing', k); else if (holes(k) !== holes(dict[k])) say(l, 'values differ', k);
  for (const k in dict) if (!used.has(k)) say(l, 'not used', k);
}
if (bad) process.exit(1); console.log(`languages ok, ${used.size} texts`);
