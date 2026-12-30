// The screens before and between cities: title, new city in three steps, saved cities, how to play. main.js supplies the actions.
import { MISSIONS, DIFF, HOUSES } from './data.js';
import * as G from './sim.js';
import { ROMAN } from './guide.js';
import { store, saves } from './saves.js';
import { tr, num, lang, LANGS } from './i18n.js';

const fmt = n => num(Math.round(n)), all = Object.entries(MISSIONS);
export const done = () => JSON.parse(store.get('civ-done') || '[]');
const open = k => !MISSIONS[k].req || done().includes(MISSIONS[k].req), guideOn = () => store.get('civ-guide') !== 'off';
const year = m => Math.floor(m / 12) + 1, when = t => new Date(t).toLocaleString(lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
const btn = (t, a, c = '', o = '') => `<button data-a="${a}" class="${c}" ${o}>${t}</button>`;

export const MODES = {
  camp: { n: 'Campaign', t: 'Seven cities, from a first settlement to a city of palaces. Each one teaches you something new.', of: ([, o]) => !o.free && !o.mil, gate: 'lavinium' },
  mil: { n: 'Military campaign', t: 'Build under threat. Arm your legions, hold the walls and take enemy cities.', of: ([, o]) => o.mil, gate: 'cyrene' },
  free: { n: 'Free build', t: 'No goals and no time limit. Pick a landscape and build what you like.', of: ([, o]) => o.free, gate: 'fields' },
};
export const SCENES = [ // pictures for the three ways to play
  [10.5, ['town', -1.5, -1.5], ['house', 3, -1.6, 0, 3], ['house', 3.8, 1.4, 0, 1], ['matron', -.4, 2.3], ['worker', 1.2, 2], ['boy', .3, 2.6], ['elder', 2.2, 2.7], ['tree1', -5.6, 1]],
  [11.5, ['fort', 0, -1.6], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ['hoplite', -1.9 + (i % 4) * 1.1, 2.6 + (i >> 2) * .9, .1]), ['watch', 4.6, 0]],
  [13.5, ['lighthouse', 4.8, -2], ['pantheon', -3.6, -1.4], ['fount1', 1, .8], ['veiled', .6, 2.8], ['girl', 1.4, 3], ['bearded', -1, 2.7], ['cyp', 1.8, -2.6], ['cyp', -7, 1.4]],
];
const ui = { page: 'title', step: 0, mode: 'camp', city: 'lavinium', end: '', ask: '' };
export const go = o => Object.assign(ui, { ask: '' }, o);
export const page = () => ui;
export const cities = mode => all.filter(MODES[mode].of);
export function pickMode(mode) { const l = cities(mode); ui.mode = mode; ui.city = (l.find(([k]) => open(k) && !done().includes(k)) || l.find(([k]) => open(k)) || l[0])[0]; }
export const nextCity = () => { const k = G.S.mission, n = all.find(([, o]) => o.req === k && !!o.mil === !!MISSIONS[k].mil); return n && n[0]; };

const stats = m => [tr('Year {n}', { n: year(m.month) }), tr('{n} people', { n: m.pop }), `${fmt(m.money)} d`].join(', ');
const shot = m => m.pic ? `<img src="${m.pic}" alt="">` : '<span class="nopic"></span>';
function title(diff, playing) {
  const S = G.S, list = saves(), last = list[0], M = MISSIONS[S.mission], item = (t, a, x = '') => btn(`<span>${t}</span><small>${x}</small>`, a, 'm');
  let head = `<h1>Civitas</h1><p>${tr('Raise a Roman city from a handful of shacks to palaces')}</p>`, main = '';
  if (playing && S.lost) { head = `<h1>${tr('{x} is lost', { x: M.n })}</h1><p>${tr(ui.end)}</p>`; const own = list.find(m => S.sid && m.key.includes(`:${S.sid}:`)); main = (own ? btn(tr('Load year {n} of this city', { n: year(own.month) }), 'load:' + own.key, 'go') : '') + btn(tr('Start this city again'), 'mstart:' + S.mission, own ? '' : 'go'); }
  else if (playing && ui.end) { const n = nextCity(); head = `<h1>${tr('{x} is complete', { x: M.n })}</h1><p>${tr(ui.end)}</p>`; main = (n ? btn(tr('Go on to {x}', { x: MISSIONS[n].n }), 'mnext:' + n, 'go') : '') + btn(tr('Keep building here'), 'resume', n ? '' : 'go'); }
  else if (playing) { head = `<h1>${tr(M.n)}</h1><p>${stats({ month: G.month(), pop: G.pop(), money: S.money })}</p>`; main = btn(tr('Return to city'), 'resume', 'go') + btn(tr('Save'), 'save'); }
  else if (last) main = `<button class="cont" data-a="load:${last.key}">${last.pic ? shot(last) : ''}<span><b>${tr('Continue {x}', { x: MISSIONS[last.mission].n })}</b><small>${stats(last)}</small></span></button>`;
  else main = btn(tr('Found your first city'), 'mpage:new', 'go');
  return `<div class="p card"><div class="head">${head}</div><div class="main">${main}</div><nav>${playing || last ? item(tr('New city'), 'mpage:new') : ''}${list.length ? item(tr('Load a city'), 'mpage:load', tr('{n} saved', { n: list.length })) : ''}${item(tr('How to play'), 'mpage:help')}<div class="lang"><span>${tr('Language')}</span><span class="two">${Object.entries(LANGS).map(([k, [n]]) => btn(n, 'mlang:' + k, '', `lang="${k}" aria-pressed="${lang === k}"`)).join('')}</span></div></nav></div>`;
}
const LON = x => (x + 11) * 1.62, LAT = y => (56 - y) * 2.05;
function map(base) { // the empire, with the campaign as a road from city to city
  const l = cities(ui.mode), at = ([, o]) => `${LON(o.at[0]).toFixed(1)},${LAT(o.at[1]).toFixed(1)}`, pick = l.find(([k]) => k === ui.city), dot = ([k, o]) => { const on = k === ui.city, ok = open(k); return `<circle cx="${LON(o.at[0])}" cy="${LAT(o.at[1])}" r="${on ? 1.5 : 1}" fill="${on ? '#a83423' : done().includes(k) ? '#5b6b34' : ok ? '#e2ad4a' : '#8d7a58'}" stroke="#2a1712" stroke-width=".3" ${ok ? `class="city" data-a="mcity:${k}"` : ''}/>`; };
  const [x, y] = [LON(pick[1].at[0]), LAT(pick[1].at[1])], end = x > 58;
  return `<svg class="empire" viewBox="0 6 84 47" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${base}${ui.mode === 'free' ? '' : `<polyline points="${l.map(at).join(' ')}" fill="none" stroke="#6d2219" stroke-width=".55" stroke-dasharray="1.2 .7" stroke-linejoin="round"/>`}${l.filter(c => c !== pick).map(dot).join('')}${dot(pick)}<text x="${x + (end ? -2.4 : 2.4)}" y="${y + .9}" text-anchor="${end ? 'end' : 'start'}">${tr(pick[1].n)}</text></svg>`;
}
const row = (a, b) => `<div class="row"><span class="dim">${a}</span><span>${b}</span></div>`;
const goals = o => o.stages.length ? o.stages[0].map(g => tr(G.goalText(g))).join('<br>') : tr('None');
const ground = o => [tr('Stone'), tr('forest'), tr('river'), o.map.sea && tr('sea'), o.map.iron && tr('iron'), o.map.marble && tr('marble'), o.map.dry && tr('poor soil')].filter(Boolean).join(', ');
function fresh(diff, pics, base) {
  const M = MISSIONS[ui.city], i = ui.step, d = done(), names = [tr('Way to play'), tr('Place'), tr('Difficulty')], chosen = [MODES[ui.mode].n, M.n, DIFF[diff]].map(x => tr(x));
  const steps = `<ol class="steps">${names.map((n, k) => `<li class="${k === i ? 'now' : k < i ? 'past' : ''}"><button data-a="mstep:${k}" ${k > i ? 'disabled' : ''} ${k === i ? 'aria-current="step"' : ''}><b>${ROMAN[k]}</b><span>${n}<small>${k < i ? chosen[k] : ''}</small></span></button></li>`).join('')}</ol>`;
  const body = [
    () => `<h2>${tr('Choose how to play')}</h2><div class="picks">${Object.entries(MODES).map(([k, m], n) => { const l = cities(k), ok = open(m.gate), c = l.filter(([x]) => d.includes(x)).length; return `<button class="pick" data-a="mmode:${k}" aria-pressed="${ui.mode === k}" ${ok ? '' : 'disabled'}><img src="${pics[n]}" alt=""><span><b>${tr(m.n)}</b>${tr(m.t)}<small>${!ok ? tr('Opens when {x} is complete', { x: MISSIONS[MISSIONS[m.gate].req].n }) : k === 'free' ? tr('{n} landscapes', { n: l.length }) : tr('{n} of {m} complete', { n: c, m: l.length })}</small></span></button>`; }).join('')}</div>`,
    () => `<h2>${tr('Choose where to build')}</h2><div class="where"><div>${map(base)}<div class="about"><h3>${tr(M.n)}</h3><p>${tr(M.text)}</p><div class="facts">${row(tr('First goals'), goals(M))}${row(tr('Treasury'), fmt(M.money) + ' d')}${row(tr('Land'), ground(M))}${M.f ? row(tr('Enemy bases'), M.f.length) : ''}</div></div></div><div class="list">${cities(ui.mode).map(([k, o]) => `<button class="spot" data-a="mcity:${k}" aria-pressed="${ui.city === k}" ${open(k) ? '' : 'disabled'}><span>${tr(o.n)}</span><small>${d.includes(k) ? tr('Complete') : open(k) ? '' : tr('After {x}', { x: MISSIONS[o.req].n })}</small></button>`).join('')}</div></div>`,
    () => `<h2>${tr('Choose the difficulty')}</h2><div class="hard"><div class="list">${DIFF.map((n, k) => `<button class="level" data-a="mdiff:${k}" aria-pressed="${diff === k}"><b>${tr(n)}</b><span>${[tr('For a first city, or a relaxed one'), tr('For players who know the supply chains'), tr('Fires and riots break out at random')][k]}</span><small>${tr('Workshops fetch from {n} tiles away. The Senate lends {loan} d, {times} times.', { n: [24, 20, 16][k], loan: M.loans[k + 1], times: M.loans[0] })}</small></button>`).join('')}</div><div class="about"><h3>${tr(M.n)}</h3>${row(tr('First goals'), goals(M))}${row(tr('Treasury'), fmt(M.money) + ' d')}${ui.city === 'lavinium' ? `<div class="ask"><span>${tr('Guide for new players')}<small>${tr('Explains each first step as you reach it')}</small></span><span class="two">${[tr('On'), tr('Off')].map((t, k) => btn(t, 'mguide:' + k, '', `aria-pressed="${guideOn() === !k}"`)).join('')}</span></div>` : ''}</div></div>`,
  ][i]();
  return `<div class="p wide">${steps}<div class="scroll">${body}</div><footer>${btn(tr('Back'), 'mback', 'quiet')}${i < 2 ? btn(tr('Next'), 'mstep:' + (i + 1), 'go') : btn(M.free ? tr('Start building') : tr('Found {x}', { x: M.n }), 'mstart:' + ui.city, 'go')}</footer></div>`;
}
function load() {
  const l = saves();
  return `<div class="p wide"><header><h2>${tr('Saved cities')}</h2><p class="dim">${tr('Kept in this browser. Clearing its data removes them.')}</p></header><div class="scroll">${l.map(m => `<div class="saved"><button class="pick" data-a="load:${m.key}">${shot(m)}<span><b>${tr(MISSIONS[m.mission].n)}</b>${stats(m)}<small>${m.auto ? tr('Autosave') : tr('Your save')}, ${when(m.at)}, ${tr(DIFF[m.diff]).toLowerCase()}</small></span></button>${ui.ask === m.key ? `<span class="two">${btn(tr('Delete save'), 'mdel:' + m.key, 'warn')}${btn(tr('Keep'), 'mask:')}</span>` : btn(tr('Delete'), 'mask:' + m.key, 'quiet', `aria-label="${tr('Delete {x}, {when}', { x: MISSIONS[m.mission].n, when: when(m.at) })}"`)}</div>`).join('') || `<p>${tr('No saved cities yet')}</p>`}</div><footer>${btn(tr('Back'), 'mback', 'quiet')}</footer></div>`;
}
export const KEYS = [['Look around', 'W A S D', 'or drag the ground'], ['Zoom', 'R F', 'or the mouse wheel'], ['Turn the view', 'Q E', 'or drag with the right button'], ['Turn a building', 'R', 'while placing it'], ['Pause', 'P', ''], ['Change speed', '+ −', ''], ['Pick a common building', '1 … 9', ''], ['Demolish', '0', ''], ['Cancel, or open the menu', 'Esc', '']];
const help = () => `<div class="p wide small"><header><h2>${tr('How to play')}</h2><p class="dim">${tr('Give settlers jobs, then homes, then what those homes ask for. Better homes pay more tax.')}</p></header><div class="scroll"><div class="keys">${KEYS.map(([t, k, o]) => `<div><span>${tr(t)}</span><span>${k.split(' ').map(x => x === '…' ? tr('to') : `<kbd>${x}</kbd>`).join(' ')} <small>${tr(o)}</small></span></div>`).join('')}</div><div class="ask"><span>${tr('Guide for new players')}<small>${tr('Walks you through Lavinium, the first city')}</small></span><span class="two">${[tr('On'), tr('Off')].map((t, k) => btn(t, 'mguide:' + k, '', `aria-pressed="${guideOn() === !k}"`)).join('')}</span></div></div><footer>${btn(tr('Back'), 'mback', 'quiet')}</footer></div>`;
export const html = (diff, playing, pics, base) => ({ title: () => title(diff, playing), new: () => fresh(diff, pics(), base), load, help })[ui.page]();
