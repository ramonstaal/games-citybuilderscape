// Interface: input, panels, reports. All rules live in sim.js.
import { N, MONTH, GOODS, CATS, DEF, HOUSES, NEEDS, TREES, TECH, CITIES, MISSIONS, DIFF } from './data.js';
import * as G from './sim.js';
import * as V from './view.js';
import { STEPS, ROMAN } from './guide.js';
import { store, saves, write, read, remove, adopt } from './saves.js';
import * as Start from './start.js';
import * as Town from './town.js';
import { tr, num, lang, setLang } from './i18n.js';

const $ = id => document.getElementById(id), { min, max, round, floor, abs, sin, cos } = Math;
const fmt = n => num(round(n)), sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + num(+abs(n).toFixed(1)), gn = g => tr(GOODS[g].n);
const bar = (v, c = '') => `<span class="bar"><u class="${c}" style="width:${min(100, max(0, v))}%"></u></span>`;
const row = (a, b, c = '') => `<div class="row"><span>${a}</span><span class="${c}">${b}</span></div>`;
const btn = (t, a, o = '') => `<button data-a="${a}" ${o}>${t}</button>`;
let speed = 1, paused = false, cat = null, tool = null, rot = 0, sel = null, dlg = null, coh = null, jobFor = 0, diff = +(store.get('civ-diff') || 0), cityPick = 'rome', mouse = [0, 0], drag = null, pic = {}, endShown = 0, sendFor = 0, gOpen = false, gDue = 0, gPics = null;
const set = (id, h) => { const e = typeof id === 'string' ? $(id) : id; if (e.h !== h) { e.h = h; e.innerHTML = h; } };

// ---------- panels ----------
function top() {
  const S = G.S, m = G.month(), r = S.res;
  set('top', btn(tr('Menu'), 'menu') + btn(`<span>${tr('Rating')}</span><b>${fmt(S.civ.total)}</b>`, 'dlg:Civilization') + btn(`<span>${tr('Treasury')}</span><b class="${S.money < 0 ? 'bad' : ''}">${fmt(S.money)} d</b>`, 'dlg:Finances')
    + btn(r ? `${tr(r.n)}${bar(100 - r.left / r.tot * 100)}` : `<span>${tr('Research')}</span><b>${tr('none')}</b>`, 'dlg:Research') + btn(`<span>${tr('Population')}</span><b>${fmt(G.pop())}</b>`, 'dlg:Population')
    + btn(`<span>${tr('Happiness')}</span><b class="${S.hap < 0 ? 'bad' : 'good'}">${fmt(S.hap)}</b>`, 'dlg:Happiness') + btn(tr('Empire'), 'dlg:Empire') + btn(tr('Senate'), 'dlg:Senate', S.req ? 'class="on"' : '') + btn(tr('Army'), 'dlg:Army', S.foes.length || S.armies.length ? 'class="on"' : '')
    + `<i></i><span class="dim">${tr('Year {y}, month {m}', { y: floor(m / 12) + 1, m: m % 12 + 1 })}</span>` + btn(tr('Pause'), 'pause', `class="${paused ? 'on' : ''}"`) + [1, 3, 8].map(v => btn(v + '×', 'speed:' + v, `class="${!paused && speed === v ? 'on' : ''}"`)).join(''));
}
const rep = { inf: 'town', farm: 'wheat', com: 'tunics', ent: 'amphi', srv: 'jupiter', sec: 'fort', dec: 'fount2' };
function tray() {
  document.body.classList.toggle('tray', !!cat); $('tray').hidden = !cat;
  set('cats', Object.entries(CATS).map(([k, n]) => btn(`<img src="${pic[rep[k]]}" alt="">${tr(n)}`, 'cat:' + k, `class="${cat === k ? 'on' : ''}${todo().some(t => DEF[t.id]?.cat === k) ? ' next' : ''}"`)).join('') + btn(tr('Delete@tool'), 'tool:delete', `class="${tool?.id === 'delete' ? 'on' : ''}"`));
  if (cat) set('tray', `<h2>${tr(CATS[cat])}</h2>` + Object.values(DEF).filter(d => d.cat === cat).map(d => { const l = tr(G.locked(d.id)), c = G.cost(d.id); return `<button data-a="tool:${d.id}" ${l ? 'disabled' : ''} class="${tool?.id === d.id ? 'on' : ''}${todo().some(t => t.id === d.id) ? ' next' : ''}" title="${l || about(d)}"><img src="${pic[d.id]}" alt="">${tr(d.n)}<small class="${!l && c > G.S.money ? 'bad' : ''}">${l || (c ? fmt(c) + ' d' : tr('Free'))}</small></button>`; }).join(''));
}
// Buildings that supply something, in order; a click picks one to build.
const chip = id => { const l = tr(G.locked(id)), ok = G.built(id); return btn(`${ok ? '✓ ' : ''}${tr(DEF[id].n)}`, 'ggo:' + id, `class="${ok ? 'have' : ''}" ${l ? 'disabled' : ''} title="${l || (ok ? tr('Built. Click to add another.') : tr('Not built yet. Click to build it.'))}"`); };
const chain = (ways, n = 2) => ways?.length ? `<div class="chain">${ways.slice(0, n).map(w => `<div>${w.map((id, i) => (i ? `<i>${G.route(id).length > 1 || DEF[id].store || DEF[id].trade ? '→' : '+'}</i>` : '') + chip(id)).join('')}</div>`).join(`<span class="dim">${tr('or')}</span>`)}</div>` : '';
function uses(d) { // who wants what this building provides
  const l = HOUSES.findIndex(h => h?.needs.some(n => d.out ? NEEDS[n].g === d.out : n === d.need || d.id === 'cistern' && n === 'piped')), by = d.out ? Object.values(DEF).filter(o => o.in?.[d.out]).map(o => tr(o.n)) : [];
  return (l > 0 ? [tr('Homes need this to become a {x|low}.', { x: HOUSES[l + 1].n })] : []).concat(by.length ? tr('Used by: {list}.', { list: by.join(', ') }) : []);
}
function about(d) {
  const p = [tr(d.tip)], [a, b] = Object.keys(d.in || {}).map(g => GOODS[g].n), x = d.out && GOODS[d.out].n;
  if (d.out) p.push(b ? tr('{a} and {b} into {x|low}.', { a, b, x }) : a ? tr('{a} into {x|low}.', { a, x }) : tr('Produces {x|low}.', { x }));
  if (d.store) p.push(d.store === 'g' ? tr('Stores food. Needs no staff.') : tr('Stores goods. Needs no staff.')); if (d.need) p.push(tr('Serves {x|low}.', { x: NEEDS[d.need].n }));
  if (d.venue) p.push({ music: tr('Needs a musician school.'), play: tr('Needs an actor school.'), arena: tr('Needs gladiator schools or animal stations.'), race: tr('Needs two trained chariot teams.') }[d.venue]);
  if (d.piped) p.push(tr('Needs piped water.')); if (d.trade) p.push(d.trade === 'sea' ? tr('Trades one good by sea.') : tr('Trades one good by land.'));
  if (d.id === 'watch') p.push(tr('Lowers riot risk and drives off wolves.')); if (d.id === 'fire') p.push(tr('Lowers fire risk and fights fires.')); if (d.id === 'fort') p.push(tr('Three cohorts of 25, armed from your warehouses.'));
  if (d.wonder) p.push(tr('Wonder. Workers bring {n} stone from a warehouse.', { n: d.wonder })); if (d.w) p.push(d.w > 1 ? tr('{n} workers.', { n: d.w }) : tr('1 worker.')); p.push(...uses(d)); return p.filter(Boolean).join(' ');
}
function goals() {
  const S = G.S, M = MISSIONS[S.mission], st = M.stages[S.stage]; $('goals').hidden = !st && !G.shortages().length;
  set('goals', (!st ? '' : `<b>${tr(M.n)}</b>${M.stages.length > 1 ? ` <span class="dim">${tr('Stage {n} of {m}', { n: S.stage + 1, m: M.stages.length })}</span>` : ''}` + st.map(g => { const v = G.goalNow(g), p = min(1, max(0, v / g[1])); return `<div class="g"><svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#4a1510" stroke-width="5"/><circle cx="12" cy="12" r="9" fill="none" stroke="${p >= 1 ? '#8fbf5f' : '#c98f3a'}" stroke-width="5" stroke-dasharray="${p * 56.6} 99" transform="rotate(-90 12 12)"/></svg><span>${tr(G.goalText(g))}<br><span class="dim">${tr('{n} now', { n: floor(v) })}</span></span></div>${p < 1 && !guiding() && !G.goalWays(g)[0]?.every(G.built) ? chain(G.goalWays(g), 1) : ''}`; }).join('') + (M.limit && !S.stage ? `<span class="dim">${tr('{n} months left', { n: M.limit - G.month() })}</span>` : '') + tasks()) + scarce());
}
function scarce() { // what is missing or running out; a click shows where
  const l = G.shortages(), n = guiding() ? 2 : 4; if (!l.length) return '';
  return `<div class="short"><h3>${tr('Shortages')}</h3>` + l.slice(0, n).map(s => btn(`${tr(s.text)}${s.why ? `<small>${tr(s.why)}</small>` : ''}`, 'look:' + (s.b || ''), s.b ? '' : 'disabled') + chain(s.ways, 1)).join('') + (l.length > n ? `<p class="dim">${tr('And {n} more', { n: l.length - n })}</p>` : '') + '</div>';
}
// ---------- guide for new players: S.gd is the step, S.gl the tasks already met ----------
const guiding = () => G.S?.gd >= 0 && !G.S.won && !G.S.lost && G.S.gd < STEPS.length;
const todo = () => guiding() ? STEPS[G.S.gd].tasks.filter((t, i) => !G.S.gl[i]) : [];
const count = t => min(t.n, floor(t.v(sel)));
const tasks = () => { if (!guiding() || gOpen) return ''; const s = STEPS[G.S.gd]; return `<div class="todo"><div class="row"><h3>${tr(s.h)}</h3>${btn(tr('Explain'), 'gshow')}</div>` + s.tasks.map((t, i) => { const ok = G.S.gl[i], v = ok ? t.n : count(t), go = t.id || t.go; return `<button class="task${ok ? ' done' : ''}" data-a="ggo:${go || ''}" ${ok || !go ? 'disabled' : ''}><span>${tr(t.t)}</span><span>${ok ? tr('Done') : t.n > 1 ? tr('{n} of {m}', { n: v, m: t.n }) : go ? tr('Show@task') : ''}</span></button>`; }).join('') + '</div>'; };
function guide() {
  const S = G.S; document.body.classList.toggle('guide', guiding());
  if (guiding() && !gOpen) {
    STEPS[S.gd].tasks.forEach((t, i) => { if (!S.gl[i] && count(t) >= t.n) S.gl[i] = 1; });
    while (STEPS[S.gd].tasks.length && !todo().length) { S.gd++; S.gl = STEPS[S.gd].tasks.map(t => count(t) >= t.n ? 1 : 0); gDue = performance.now() + 1400; } // a moment to see the result first
    if (gDue && performance.now() > gDue && !drag && !dlg) { gDue = 0; openGuide(); return; }
  } else if (!guiding()) { gOpen = false; gDue = 0; }
  $('hud').inert = gOpen; const was = $('guide').hidden; $('guide').hidden = !gOpen; if (!gOpen) return;
  const i = S.gd, s = STEPS[i]; gPics ||= V.scenes(STEPS.map(s => s.scene));
  set($('guide').firstElementChild, `<img src="${gPics[i]}" alt=""><div class="say"><div class="row"><h2 id="gh">${tr(s.h)}</h2><span class="dim" aria-label="${tr('Step {n} of {m}', { n: i + 1, m: STEPS.length })}">${tr('{n} of {m}', { n: ROMAN[i], m: ROMAN[STEPS.length - 1] })}</span></div>${s.p.map(p => `<p>${tr(p)}</p>`).join('')}<p class="dim tip">${tr(s.tip)}</p><div class="btns">${btn(tr(s.b), 'ggo:' + s.go, 'class="on"')}${s.go === 'end' ? '' : btn(tr('Skip the guide'), 'gskip', 'class="quiet"')}</div></div>`);
  if (was) $('guide').querySelector('button').focus({ preventScroll: true });
}
function openGuide() { gOpen = true; keys.clear(); setTool(null); }
function toDeposit(k) { // look at the deposit nearest the town
  const S = G.S, t = S.b[S.town], c = t ? G.mid(t) : [40, 40], all = S.t.flatMap((v, i) => v === k ? [[i % N, floor(i / N)]] : []), far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); if (!all.length) return;
  const n = all.reduce((a, b) => far(b, c) < far(a, c) ? b : a), blob = all.filter(p => far(p, n) < 7); V.view.x = blob.reduce((a, p) => a + p[0], 0) / blob.length; V.view.z = blob.reduce((a, p) => a + p[1], 0) / blob.length; V.view.d = 26;
}
const tripText = b => b.trip.home ? tr('Marching home, {n} months left.', { n: b.trip.left }) : tr('On campaign, {n} months left.', { n: b.trip.left });
function info() {
  const S = G.S, e = $('info'); if (e.contains(document.activeElement) && /SELECT|INPUT/.test(document.activeElement.tagName)) return;
  let h = ''; const b = sel?.b && S.b[sel.b], a = sel?.a && S.a.find(a => a.i === sel.a); if (sel && !b && !a) { sel = null; } e.hidden = !sel || !!dlg; if (!sel) return;
  if (a) {
    const J = S.b[a.job], H = S.b[a.home], T = S.b[a.to];
    h = `<h2>${a.name}</h2><p class="dim">${{ cit: J ? tr('Works at the {x|low}', { x: DEF[J.type].n }) : tr('Vagrant, looking for work'), wife: tr('Wife'), child: tr('Child'), slave: tr('Slave') }[a.k]}</p>` + row(tr('Home'), tr(H ? HOUSES[H.l].n : 'None')) + row(tr('Doing'), T ? { work: tr('Walking to work'), pick: tr('Collecting materials'), store: tr('Delivering goods'), buy: tr('Going shopping'), visit: tr('Going to the {x|low}', { x: DEF[T.type].n }), home: tr('Walking home'), rest: tr('Resting') }[a.act] : a.at === a.job && J ? tr('At work') : tr('At rest')) + (a.carry ? row(tr('Carrying'), tr('{n} {x|low}', { n: a.carry.n, x: GOODS[a.carry.g].n })) : '') + (a.k === 'cit' ? `<div class="btns">${btn(jobFor === a.i ? tr('Click a workplace…') : tr('Change job'), 'job:' + a.i)}</div>` : '') + `<p class="dim">${tr('Green marks home, red work, blue where they are going.')}</p>`;
  } else if (b.type === 'house') {
    const d = HOUSES[b.l], next = HOUSES[b.l + 1], hold = HOUSES.slice(1, b.l).flatMap(o => o.needs), o = S.a.find(a => a.i === b.own);
    const nr = n => { const v = b.m[n] || 0; let t = '', c = ''; if (b.own) { const s = G.supplier(b, n); if (!s.b && v < 45) c = chain(G.waysFor(n)); t = v >= 45 ? s.b ? tr(DEF[s.b.type].n) : '' : s.b ? (n === 'school' && !S.a.some(a => a.home === b.id && a.k === 'child') ? tr('Waiting for a child') : v > 0 ? tr(DEF[s.b.type].n) : tr('Will collect soon')) : tr(s.why); } return `<div style="margin:5px 0"><div class="row"><span>${tr(NEEDS[n].n)}</span><span class="${v > 0 ? 'dim' : 'bad'}">${t}</span></div>${bar(v, v > 45 ? 'good' : v > 0 ? '' : 'bad')}${c}</div>`; };
    h = `<h2>${b.dil ? tr('{x} (dilapidated)', { x: d.n }) : tr(d.n)}</h2><p class="dim">${o ? tr('Home of {name}, household of {n}', { name: o.name, n: S.a.filter(a => a.home === b.id).length }) : tr('Vacant. A worker without a home will move in.')}</p>` + row(tr('Tax each month'), fmt(d.tax) + ' d') + (b.crisis ? `<p class="bad">${tr('Needs are unmet. This home will decline in {n} months.', { n: round(b.crisis) })}</p>` : '') + (b.ready ? `<p class="good">${tr('Ready to become a {x|low} ({s}×{s}).', { x: next.n, s: next.s })}</p><div class="btns">${btn(tr('Place the {x|low}', { x: next.n }), 'up:' + b.id, 'class="on"')}</div>` : '')
      + (b.own ? (next ? `<h3>${tr('To become a {x|low}', { x: next.n })}</h3>${d.needs.map(nr).join('')}` : '') + (hold.length ? `<h3>${tr('To stay as it is')}</h3>${hold.map(nr).join('')}` : '') : '') + `<div class="btns">${btn(tr('Move'), 'move:' + b.id)}${btn(tr('Demolish'), 'raze:' + b.id)}</div>`;
  } else {
    const d = DEF[b.type], w = d.w ? G.workers(b) : [];
    h = `<h2>${tr(d.n)}</h2><p class="dim">${b.type === 'rubble' ? tr('Remains of a {x|low}. Build over it freely.', { x: b.was }) : about(d)}</p>`;
    if (d.w && !(b.got >= 1e6)) h += row(tr('Staff'), tr('{n} of {m}', { n: w.length, m: d.w }), w.length ? '' : 'bad');
    if (d.w && !(b.got >= 1e6) && G.blocked(b)) h += `<p class="bad">${tr('No path to this workplace. Leave a free tile beside it that people can walk to.')}</p>`;
    if (b.pri && !b.off && !(b.got >= 1e6) && w.length < d.w) h += `<p class="dim">${tr('First in line for free settlers.')}</p>`;
    if (b.off) h += `<p class="bad">${tr('Closed.')}</p>`; else if (b.why && !(d.w && !w.length)) h += `<p class="bad">${tr(b.why)}.</p>`; else if (d.w && !w.length && !(b.got >= 1e6)) h += `<p class="bad">${tr('Nobody works here yet. New settlers take open jobs.')}</p>`;
    if (d.farm) h += row(tr('Soil quality'), fmt(b.fert * 100) + '%'); if (d.piped || b.type === 'cistern') h += row(tr('Water'), b.wet ? tr('Connected') : b.type === 'cistern' ? tr('No fed aqueduct within 6 tiles') : tr('No cistern in range'), b.wet ? 'good' : 'bad');
    const sup = G.supplies(b).filter(([, w]) => w.length); if (sup.length) h += `<h3>${tr('Where it comes from')}</h3>` + sup.map(([g, w]) => `<div>${g ? gn(g) : tr('Water')}</div>${chain(w)}`).join('');
    if (d.wonder && b.got < 1e6) h += row(tr('Stone delivered'), tr('{n} of {m}', { n: b.got, m: d.wonder })) + bar(b.got / d.wonder * 50 + b.prog / d.wonder * 25);
    if (d.out && !d.store) h += `<h3>${tr('Work in progress')}</h3>${bar(b.prog / d.t * 100)}`;
    const st = Object.entries(b.stock || {}).filter(([, v]) => v >= .5); if (st.length) h += `<h3>${tr('In stock')}</h3>` + st.map(([g, v]) => row(gn(g), fmt(v))).join('');
    if (d.venue) h += row(tr('Show'), b.on > 0 ? tr('Running, {n} months left', { n: round(b.on) }) : tr('Not running'), b.on > 0 ? 'good' : 'bad');
    if (d.venue === 'arena' && b.got !== 0) h += `<h3>${tr('Match-up')}</h3><select data-c="show:${b.id}">` + `<option value="-1" ${b.show < 0 ? 'selected' : ''}>${tr('Any available')}</option>` + G.showsFor(d.tier).map(([i, s]) => `<option value="${i}" ${b.show === i ? 'selected' : ''}>${tr('{a} against {b}', { a: GOODS[s[0]].n, b: GOODS[s[1]].n })}</option>`).join('') + '</select>';
    if (d.store) {
      h += `<h3>${tr('Accepted goods')}</h3><div class="btns" style="gap:3px">` + Object.keys(GOODS).filter(g => GOODS[g].s === d.store).map(g => btn(gn(g), `block:${b.id}:${g}`, `style="padding:2px 7px;font-size:12px" class="${b.block?.[g] ? '' : 'on'}" aria-pressed="${!b.block?.[g]}"`)).join('') + '</div>'
        + `<h3>${tr('Limit per good: {n}', { n: b.lim || G.LIMIT })}</h3><input type="range" min="20" max="300" step="20" value="${b.lim || G.LIMIT}" data-c="lim:${b.id}" aria-label="${tr('Limit per good')}">`
        + `<h3>${tr('Donkey cart')}</h3>${b.send ? `<p>${tr('Sends stock above {n} to another {x|low}.', { n: b.send.keep, x: d.n })}</p><input type="range" min="0" max="60" step="5" value="${b.send.keep}" data-c="keep:${b.id}" aria-label="${tr('Keep at least')}"><div class="btns">${btn(tr('Stop sending'), 'unsend:' + b.id)}</div>` : `<div class="btns">${btn(sendFor === b.id ? tr('Click a {x|low}…', { x: d.n }) : tr('Send surplus to…'), 'send:' + b.id)}</div>`}`;
    }
    if (d.trade) {
      const t = b.tr, cs = Object.keys(CITIES).filter(c => S.open[c] && CITIES[c][3] === d.trade), cg = t.city ? G.cityGoods(t.city)[t.mode === 'sell' ? 'buys' : 'sells'] : [], opt = (v, n, s) => `<option value="${v}" ${s ? 'selected' : ''}>${n}</option>`;
      h += `<h3>${tr('Trade')}</h3>${cs.length ? '' : `<p class="bad">${d.trade === 'sea' ? tr('No open sea route. Open one on the empire map.') : tr('No open land route. Open one on the empire map.')}</p>`}<p><select data-c="tcity:${b.id}">${opt('', tr('Choose a city'), !t.city)}${cs.map(c => opt(c, tr(CITIES[c][0]), c === t.city)).join('')}</select> <select data-c="tmode:${b.id}">${opt('sell', tr('Sell'), t.mode === 'sell')}${opt('buy', tr('Buy'), t.mode === 'buy')}</select></p><p><select data-c="tgood:${b.id}">${opt('', tr('Choose a good'), !t.g)}${cg.map(g => opt(g, `${gn(g)}, ${GOODS[g].p} d`, g === t.g)).join('')}</select></p><p>${tr('Up to {n} each trip', { n: t.n })}</p><input type="range" min="0" max="100" step="5" value="${t.n}" data-c="tn:${b.id}" aria-label="${tr('Units each trip')}">` + (b.go ? row(tr('Under way'), tr('{n} {x|low}', { n: b.go.n, x: GOODS[b.go.g].n })) + bar(100 - b.go.left / b.go.tot * 100) : '');
    }
    if (b.coh) h += b.trip ? `<p>${tripText(b)}</p>` : `<h3>${tr('Cohorts')}</h3>` + b.coh.map((c, k) => `<div class="row"><span>${c.t === 'sword' ? tr('Legionaries') : tr('Velites')} ${Math.ceil(c.n)}/25</span><span>${btn(tr('Order'), `coh:${b.id}:${k}`, `class="${coh && coh[0] === b.id && coh[1] === k ? 'on' : ''}"`)} ${btn(c.form === 'line' ? tr('Line') : tr('Turtle'), `form:${b.id}:${k}`)} ${btn(tr('Swap'), `arm:${b.id}:${k}`, c.n >= 1 || MISSIONS[S.mission].no?.includes('javelins') ? 'disabled' : '')}</span></div>`).join('') + `<p class="dim">${tr('Each soldier needs a sword or javelin from a warehouse. Send the legion abroad from the Army report.')}</p>`;
    if (S.diff === 2 && b.risk > 1) h += `<h3>${tr('Fire risk')}</h3>${bar(b.risk, 'bad')}`;
    h += `<div class="btns">${d.w && !(b.got >= 1e6) ? btn(b.off ? tr('Open') : tr('Close'), 'off:' + b.id) + btn(tr('Priority'), 'pri:' + b.id, `class="${b.pri ? 'on' : ''}" aria-pressed="${!!b.pri}"`) : ''}${b.type !== 'town' ? btn(tr('Demolish'), 'raze:' + b.id) : ''}${b.top ? btn(tr('Residents upstairs'), 'sel:' + b.top) : ''}</div>`;
  }
  set('info', h);
}
// ---------- reports ----------
const lon = x => (x + 11) * 1.62, lat = y => (56 - y) * 2.05, pts = s => s.trim().split(' ').map(p => p.split(',')).map(([x, y]) => lon(+x).toFixed(1) + ',' + lat(+y).toFixed(1)).join(' ');
const SEA = ['-5.6,36 -2,36.8 0,38.7 0,40 3,41.9 4,43.4 7.5,43.8 9,44.3 10.3,43.5 12.3,41.7 15,40.2 16,38.6 15.7,38 17,39 17,40.4 18.4,39.9 16,41.8 13.6,43.6 12.4,45.2 13.7,45.6 16,43.5 19.4,41.8 19.5,40 21.3,38 21.7,36.8 23,36.5 24,37.8 23,39.2 23,40.4 26,40.8 26.5,39 27.3,37 30.5,36.5 33,36 36,36.7 35.8,34.5 34.5,31.6 32,31.2 29,30.9 25,31.7 22,32.8 20,31 19,30.3 15.3,32.2 11,33.3 10.2,34.5 11,37 5,36.8 0,35.8 -5.6,35.8', '-11,29 -9.7,30 -6,35.7 -5.6,36 -6.3,36.8 -9,37 -9.3,43.2 -1.8,43.4 -1,45.8 -4.7,48.4 -1.5,48.7 1.6,50.9 4,52 8,54 8,56 -11,56', '28,41.3 28,43.5 31,46.5 37,45 41,42.5 36,41.5 31,41.2'], ISLE = ['12.4,38 15.5,38.2 15.1,36.7', '8.2,40.9 9.7,41 9.5,39.1 8.4,39', '8.6,42.6 9.4,43 9.4,41.5', '23.5,35.5 26.2,35.2 24.7,34.9', '32.3,35 34.5,35.6 33.6,34.6', '-5.5,50.1 1.4,51.2 1.6,52.8 0,53.5 -1.5,55 -2,56 -5,56 -3,54 -4.5,53 -3,51.4', '-10,52 -6.3,52.2 -6,54.5 -8.5,55 -10,54'];
const REPORT = {
  Civilization() { const c = G.S.civ, t = { ent: tr('Entertainment'), rel: tr('Religion'), civic: tr('Civic services'), spl: tr('Splendor') }; const danger = G.S.foes.length || G.blds().some(b => b.burn || b.mob); return `<p>${tr('Your rating is <b>{n}</b>. Rome expects <b>{m}</b> from a city this size.', { n: round(c.total), m: round(c.expect) })}</p><div class="cols">` + Object.keys(t).map(k => `<div><h3>${t[k]}: ${fmt(c.tot[k])}</h3>${Object.entries(c.parts[k]).map(([n, v]) => row(tr(n), fmt(v)) + bar(v)).join('')}${c.bonus[k] ? row(tr('Wonders and research'), '+' + c.bonus[k], 'good') : ''}</div>`).join('') + `</div><h3>${tr('Danger')}</h3>${bar(danger ? 100 : 0, 'bad')}<p class="dim">${danger ? tr('The city is under threat.') : tr('All is calm.')}</p>`; },
  Happiness() { const m = G.mood(), S = G.S, W = [tr('None'), tr('Miserly'), tr('Very low'), tr('Low'), tr('Lean'), tr('Standard'), tr('Fair'), tr('Good'), tr('High'), tr('Lavish'), tr('Extravagant')]; return `<div class="cols"><div><h3>${tr('Policies')}</h3>${row(tr('Wages'), W[S.wages])}<input type="range" min="0" max="10" value="${S.wages}" data-c="pol:wages" aria-label="${tr('Wages')}">${row(tr('Rations'), [tr('None'), tr('Half'), tr('Normal'), tr('Extra'), tr('Double')][S.rations])}<input type="range" min="0" max="4" value="${S.rations}" data-c="pol:rations" aria-label="${tr('Rations')}">${row(tr('Work time'), tr('{n}% of the day', { n: round(G.worktime() * 100) }))}<input type="range" min="0" max="10" value="${S.work}" data-c="pol:work" aria-label="${tr('Work time')}"><p class="dim">${tr('Long hours raise output but leave less time to shop, so homes may fall behind.')}</p>${S.fed < S.rations ? `<p class="bad">${tr('Food stocks cannot support this ration level.')}</p>` : ''}</div><div><h3>${tr('Change next month')}</h3>${Object.entries(m.f).map(([k, v]) => row(tr(k), sg(v), v > .05 ? 'good' : v < -.05 ? 'bad' : 'dim')).join('')}<hr>${row(`<b>${tr('Overall')}</b>`, `<b>${sg(m.sum)}</b>`)}${row(tr('Happiness now'), fmt(S.hap))}<p class="dim">${tr('Above zero, settlers arrive. Below zero, people leave.')}</p></div></div>`; },
  Finances() { const S = G.S, t = o => { const v = Object.entries(o); return v.length ? v.map(([k, v]) => row(tr(k), fmt(v) + ' d', v < 0 ? 'bad' : 'good')).join('') + '<hr>' + row(`<b>${tr('Balance')}</b>`, fmt(v.reduce((a, [, v]) => a + v, 0)) + ' d') : `<p class="dim">${tr('Nothing yet.')}</p>`; }; return `<div class="cols"><div><h3>${tr('This month')}</h3>${t(S.led)}</div><div><h3>${tr('Last month')}</h3>${t(S.last)}</div></div>${spark('m', tr('Treasury'))}<p>${S.loans === 1 ? tr('The Senate will cover a debt 1 more time, with {loan} d. After that, an empty treasury ends the mission.', { loan: S.loan }) : tr('The Senate will cover a debt {n} more times, with {loan} d each. After that, an empty treasury ends the mission.', { n: S.loans, loan: S.loan })}</p>`; },
  Population() { const S = G.S, c = S.a.filter(a => a.k === 'cit'), k = {}; for (const b of G.blds()) if (b.type === 'house') k[b.l] = (k[b.l] || 0) + 1; const open = G.blds().reduce((n, b) => n + (b.off || b.got >= 1e6 ? 0 : max(0, DEF[b.type].w - G.workers(b).length)), 0); return `<div class="cols"><div><h3>${tr('People')}</h3>${row(tr('Workers'), fmt(c.filter(a => a.job).length * 100))}${row(tr('Vagrants'), fmt(c.filter(a => !a.job).length * 100))}${row(tr('Workers without a home'), fmt(c.filter(a => a.job && !a.home).length * 100))}${row(tr('Family and slaves'), fmt((S.a.length - c.length) * 100))}${row(tr('Open jobs'), open)}<p class="dim">${tr('Each figure stands for 100 people.')}</p></div><div><h3>${tr('Homes')}</h3>${HOUSES.map((h, i) => i && k[i] ? row(tr(h.n), k[i]) : '').join('') || `<p class="dim">${tr('None yet.')}</p>`}</div><div><h3>${tr('In storage')}</h3>${Object.keys(GOODS).filter(g => G.total(g) >= 1).map(g => row(gn(g), fmt(G.total(g)))).join('') || `<p class="dim">${tr('Nothing stored.')}</p>`}</div></div>${spark('p', tr('Population'))}`; },
  Research() { const S = G.S; return Object.entries(TREES).map(([n, l]) => `<h3>${tr(n)}</h3><div class="tech">` + l.map(t => { const d = G.has(t.n), now = S.res?.n === t.n, ok = !d && !S.res && (!t.req || G.has(t.req)) && S.money >= t.cost; return `<button data-a="tech:${t.n}" ${ok ? '' : 'disabled'} class="${d ? 'done' : now ? 'now' : ''}">${tr(t.n)}<small>${tr(t.fx)}</small><small>${d ? tr('Known') : now ? tr('{n} months left', { n: Math.ceil(S.res.left) }) : tr('{cost} d, {n} months', { cost: t.cost, n: t.mo }) + (t.req && !G.has(t.req) ? tr('. Needs {x}', { x: t.req }) : '')}</small></button>`; }).join('') + '</div>').join(''); },
  Empire() {
    const S = G.S, M = MISSIONS[S.mission], c = CITIES[cityPick], g = G.cityGoods(cityPick), dot = (x, y, f, n, a = '', r = .75) => `<g ${a ? `class="city" data-a="${a}"` : ''}><circle cx="${lon(x)}" cy="${lat(y)}" r="${r}" fill="${f}" stroke="#2a1712" stroke-width=".2"/><text x="${lon(x) + 1.1}" y="${lat(y) + .35}">${n}</text></g>`;
    return `<p>${tr('<b>{n}</b> empire points. Choose a city to see its trade.', { n: S.pts })}</p><svg id="map" viewBox="0 0 84 54" role="img" aria-label="${tr('Map of the empire')}">${SEA.map(s => `<polygon points="${pts(s)}" fill="#6fa3a4"/>`).join('')}${ISLE.map(s => `<polygon points="${pts(s)}" fill="#c9ae74"/>`).join('')}${Object.entries(CITIES).map(([k, c]) => (S.open[k] ? `<line x1="${lon(M.at[0])}" y1="${lat(M.at[1])}" x2="${lon(c[1])}" y2="${lat(c[2])}" stroke="${c[3] === 'sea' ? '#f8ead0' : '#6d2219'}" stroke-width="${S.trade[k] ? .5 : .25}" stroke-dasharray="${S.trade[k] ? '' : '.8 .5'}"/>` : '') + dot(c[1], c[2], k === cityPick ? '#ffe2a0' : S.open[k] ? '#8a2f22' : '#8d7a58', tr(c[0]), 'city:' + k)).join('')}${(M.f || []).map(f => dot(f[1], f[2], S.own[f[0]] ? '#8fbf5f' : '#111', S.own[f[0]] ? tr('{x}, ours', { x: f[0] }) : `${tr(f[0])} (${S.garr[f[0]]})`)).join('')}${S.armies.map(a => { const k = a.left / 8; return dot(M.at[0] + (a.lon - M.at[0]) * k, M.at[1] + (a.lat - M.at[1]) * k, '#e0593f', tr('{n} {people}', a), '', .9); }).join('')}${dot(...M.at, '#e2ad4a', tr(M.n), '', 1.1)}</svg>
    <h3>${tr(c[0])}</h3><div class="cols"><div>${row(tr('Route'), c[3] === 'sea' ? tr('By sea, from a trade dock') : tr('By land, from a trade market'))}${row(tr('Sells to you'), g.sells.map(x => `${gn(x)} ${GOODS[x].p}`).join(', '))}${row(tr('Buys from you'), g.buys.map(x => `${gn(x)} ${GOODS[x].p}`).join(', '))}</div><div class="btns">${S.open[cityPick] ? `<span class="good">${tr('Route open.')}</span>` + (c[3] === 'land' ? S.trade[cityPick] ? ` <span class="good">${tr('Trade road built.')}</span>` : btn(tr('Build trade road, 400 d'), 'troad', S.money < 400 ? 'disabled' : '') : '') : btn(tr('Open route, {n} d', { n: G.routeCost() }), 'open', S.money < G.routeCost() ? 'disabled' : '')}</div></div>`;
  },
  Senate() { const S = G.S, r = S.req; return `<p>${tr('You hold <b>{n}</b> empire points.', { n: S.pts })}</p>` + (r ? `<h3>${tr('Request')}</h3><p>${tr('Send {n} {x|low} within {m} months. Reward {gain} points, penalty {loss}.', { ...r, x: GOODS[r.g].n, m: r.due - G.month() })}</p>${row(tr('In storage'), fmt(G.total(r.g)))}<div class="btns">${btn(tr('Dispatch goods'), 'send!', G.total(r.g) < r.n ? 'disabled' : '')}</div>${G.total(r.g) < r.n ? chain(G.waysTo(r.g)) : ''}` : `<p class="dim">${tr('The Senate asks for nothing at present.')}</p>`) + `<h3>${tr('Chronicle')}</h3>` + S.log.slice(0, 25).map(l => `<div class="row"><span class="${l.kind}">${tr(l.text)}</span><span class="dim">${tr('Month {n}', { n: l.m + 1 })}</span></div>`).join(''); },
  Army() { const S = G.S, f = G.blds().filter(b => b.type === 'fort'), foes = (MISSIONS[S.mission].f || []); return (f.map((b, i) => `<h3>${tr('Legion {n}', { n: ROMAN[i] })}</h3>${row(tr('Strength'), fmt(G.might(b)))}${b.coh.map(c => row(c.t === 'sword' ? tr('Legionaries') : tr('Velites'), tr('{n} of {m}', { n: Math.ceil(c.n), m: 25 }))).join('')}${b.trip ? `<p>${tripText(b)}</p>` : `<div class="btns">${S.armies.map(a => btn(tr('Intercept {n} {people}', a), `march:${b.id}:a:${a.i}`)).join('')}${foes.filter(x => x[4] && !S.own[x[0]]).map(x => btn(tr('Attack {x} ({n})', { x: x[0], n: S.garr[x[0]] }), `march:${b.id}:c:${x[0]}`)).join('')}</div>`}`).join('') || `<p>${tr('You have no legions. Build a fort, then stock swords or javelins in a warehouse.')}</p>`) + `<h3>${tr('Threats')}</h3>` + (S.armies.map(a => row(tr('{people} army of {n}', a), tr('{n} months away', { n: a.left }), 'bad')).join('') + (S.foes.length ? `<p class="bad">${tr('Enemies are inside the city.')}</p>` : '') || `<p class="dim">${foes.length ? tr('No army is marching on you now. Enemy bases: {list}.', { list: foes.map(x => x[4] ? tr(x[0]) : tr('{x} (cannot be captured)', { x: x[0] })).join(', ') }) : tr('No enemies threaten this province.')}</p>`); },
};
function spark(k, n) { const h = G.S.hist.map(o => o[k]); if (h.length < 3) return ''; const a = min(...h, 0), b = max(...h, 1); return `<h3>${tr('{x} over {n} months', { x: n, n: h.length })}</h3><svg viewBox="0 0 400 70" width="100%" height="80" preserveAspectRatio="none" role="img" aria-label="${tr('{x} trend', { x: n })}"><polyline fill="none" stroke="#e2ad4a" stroke-width="2" vector-effect="non-scaling-stroke" points="${h.map((v, i) => `${(i / (h.length - 1) * 400).toFixed(1)},${(66 - (v - a) / (b - a) * 62).toFixed(1)}`).join(' ')}"/></svg>`; }
function dialog() {
  $('dlg').hidden = !dlg; if (!dlg || $('dlg').contains(document.activeElement) && document.activeElement.tagName === 'INPUT' && drag === 'slider') return;
  set($('dlg').firstElementChild, Object.keys(REPORT).map(k => btn(tr(k), 'dlg:' + k, `class="${k === dlg ? 'on' : ''}"`)).join('') + '<i></i>' + btn(tr('Close'), 'close')); set('body', REPORT[dlg]());
}
// ---------- start screens ----------
const playing = () => !$('hud').hidden, info4 = (S, pic) => ({ month: floor(S.time / MONTH), pop: S.a.length * 100, pic });
const keep = auto => write(G.S, auto, info4(G.S, V.snap()));
const autosave = () => { if (playing() && G.S.town && !G.S.lost && G.S.time > 3) return keep(1); };
let modePics = null, menuFocus = '';
function draw() {
  const e = $('menu'), key = Start.page().page + Start.page().step, at = e.contains(document.activeElement) && document.activeElement.dataset.a; $('menu').hidden = false; document.body.classList.add('inmenu');
  set(e, Start.html(diff, playing(), () => modePics ||= V.scenes(Start.SCENES), SEA.map(s => `<polygon points="${pts(s)}" fill="#6fa3a4"/>`).join('') + ISLE.map(s => `<polygon points="${pts(s)}" fill="#c9ae74"/>`).join('')));
  const same = key === menuFocus && at && e.querySelector(`[data-a="${at}"]:not(:disabled)`); (same || e.querySelector('[aria-pressed=true]:not(.two *), .go, .cont') || e.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true }); if (key !== menuFocus) e.querySelector('.scroll')?.scrollTo(0, 0); if (key.replace(/\d/, '') !== menuFocus.replace(/\d/, '')) e.firstElementChild.classList.add('in'); menuFocus = key; // fade in when a screen opens, not on every choice
}
function menu(end = '') { autosave(); menuFocus = ''; Start.go({ page: 'title', end }); draw(); }
function back() { const p = Start.page(); if (p.page === 'title') { if (playing() && !G.S.lost) A.resume(); } else { Start.go(p.page === 'new' && p.step ? { step: p.step - 1 } : { page: 'title' }); draw(); } }
// ---------- actions ----------
const setTool = t => { tool = t; coh = null; jobFor = 0; sendFor = 0; V.setGhost(null); V.setLine([]); if (t) { sel = null; hover(); } else $('hint').hidden = true; refresh(); };
const B = id => G.S.b[id];
const A = {
  menu: () => menu(), resume: () => { $('menu').hidden = true; document.body.classList.remove('inmenu'); },
  mpage: p => { if (p === 'new') Start.pickMode('camp'); Start.go({ page: p, step: 0 }); draw(); }, mstep: i => { Start.go({ step: +i }); draw(); }, mback: () => back(), mmode: m => { Start.pickMode(m); draw(); }, mcity: k => { Start.go({ city: k }); draw(); },
  mdiff: i => { diff = +i; store.set('civ-diff', i); draw(); }, mnext: k => { Start.pickMode(MISSIONS[k].mil ? 'mil' : 'camp'); Start.go({ page: 'new', step: 1, city: k }); draw(); }, mask: (...k) => { Start.go({ ask: k.join(':') }); draw(); }, mdel: (...k) => { remove(k.join(':')); Start.go(saves().length ? {} : { page: 'title' }); draw(); },
  mstart: k => { G.newGame(k, diff); begin(); toast(tr(MISSIONS[k].text)); if (k === 'lavinium' && store.get('civ-guide') !== 'off') { G.S.gd = 0; G.S.gl = []; openGuide(); } else setTool({ id: 'town' }); },
  mlang: l => { setLang(l); localize(); draw(); },
  mguide: i => { store.set('civ-guide', +i ? 'off' : 'on'); const S = G.S; if (playing() && S.mission === 'lavinium') { if (+i) S.gd = -1; else if (!guiding()) { S.gd = 0; S.gl = []; gDue = 1; } } draw(); },
  gshow: () => openGuide(), gskip: () => { G.S.gd = -1; gOpen = false; store.set('civ-guide', 'off'); toast(tr('Guide off. Turn it back on from the menu.')); if (!G.S.town) setTool({ id: 'town' }); },
  ggo: go => {
    gOpen = false; dlg = null; if (go === 'end') { G.S.gd = -1; store.set('civ-guide', 'off'); } else if (go === 'fast') { speed = 3; paused = false; } else if (go === 'home') { const h = G.blds().find(b => b.type === 'house' && b.own) || G.blds().find(b => b.type === 'house'); if (h) { setTool(null); sel = { b: h.id }; [V.view.x, V.view.z] = G.mid(h); } }
    else if (DEF[go]) { if (DEF[go].on && go !== 'wood') toDeposit(G.T[go]); if (go !== 'town') cat = DEF[go].cat; setTool({ id: go }); setTimeout(() => tool && hover(), 60); }
  },
  save: () => { const ok = keep(0); A.resume(); toast(ok ? tr('City saved.') : tr('This browser has no room for another save. Delete an old city from the menu.'), ok ? 'good' : 'bad'); },
  load: (...k) => { const j = read(k.join(':')); if (!j) return; G.load(j); diff = G.S.diff; begin(); },
  pause: () => paused = !paused, speed: v => { speed = +v; paused = false; }, cat: k => { cat = cat === k ? null : k; }, tool: id => setTool(tool?.id === id ? null : { id }),
  look: id => { const b = B(id); if (!b) return; setTool(null); dlg = null; sel = { b: b.id }; [V.view.x, V.view.z] = G.mid(b); },
  dlg: k => dlg = dlg === k ? null : k, close: () => dlg = null, tech: n => G.research(n), city: k => cityPick = k, open: () => G.openRoute(cityPick), troad: () => G.tradeRoad(cityPick), 'send!': () => G.sendRequest(),
  up: id => setTool({ id: 'house', h: B(id) }), move: id => { const h = B(id); setTool({ id: 'house', h, mv: 1 }); }, raze: id => { G.destroy(B(id)); sel = null; }, off: id => B(id).off = !B(id).off, pri: id => B(id).pri = B(id).pri ? 0 : 1, sel: id => sel = { b: +id }, job: i => jobFor = +i,
  block: (id, g) => { const b = B(id); b.block ||= {}; b.block[g] = b.block[g] ? 0 : 1; }, send: id => sendFor = +id, unsend: id => B(id).send = null,
  coh: (id, k) => coh = coh && coh[0] === +id && coh[1] === +k ? null : [+id, +k], form: (id, k) => { const c = B(id).coh[k]; c.form = c.form === 'line' ? 'turtle' : 'line'; }, arm: (id, k) => { const c = B(id).coh[k]; c.t = c.t === 'sword' ? 'javelin' : 'sword'; },
  march: (id, t, x) => { const f = MISSIONS[G.S.mission].f?.find(f => f[0] === x), a = G.S.armies.find(a => a.i === +x); G.march(B(id), t === 'a' ? { army: a.i, lon: a.lon, lat: a.lat } : { city: x, lon: f[1], lat: f[2] }); },
};
const CH = { pol: (k, v) => G.S[k] = +v, lim: (id, v) => B(id).lim = +v, keep: (id, v) => B(id).send.keep = +v, show: (id, v) => B(id).show = +v, tcity: (id, v) => Object.assign(B(id).tr, { city: v, g: '' }), tmode: (id, v) => Object.assign(B(id).tr, { mode: v, g: '' }), tgood: (id, v) => B(id).tr.g = v, tn: (id, v) => B(id).tr.n = +v };
const act = e => { const t = e.target.closest?.('[data-a]'); if (!t || t.disabled) return; const [f, ...a] = t.dataset.a.split(':'); A[f]?.(...a); refresh(); };
addEventListener('pointerdown', e => { if (e.target.type === 'range') drag = 'slider'; else if (e.button === 0 && !e.target.closest?.('#menu')) act(e); }); addEventListener('click', e => { if (e.detail === 0 || e.target.closest?.('#menu')) act(e); }); // menus wait for the full click, so a finger can scroll them
addEventListener('pointerup', () => { if (drag === 'slider') drag = null; });
for (const ev of ['input', 'change']) addEventListener(ev, e => { const c = e.target.dataset?.c; if (!c) return; const [f, k] = c.split(':'); CH[f](k, e.target.value); if (ev === 'change') { e.target.blur(); refresh(); } });
function toast(text, kind = 'info', x, y) { const d = document.createElement('div'); d.className = kind; d.textContent = text; if (x != null) d.onpointerdown = () => { V.view.x = x; V.view.z = y; }; $('log').append(d); while ($('log').children.length > 5) $('log').firstChild.remove(); setTimeout(() => d.remove(), 9000); }
G.setMsg((text, ...rest) => toast(tr(text), ...rest));
function localize() { document.documentElement.lang = lang; document.title = tr('Civitas: build a Roman city'); $('c').setAttribute('aria-label', tr('City view')); }
function begin() { A.resume(); saved = G.S.time; $('hud').hidden = false; $('log').innerHTML = ''; sel = dlg = cat = null; gOpen = false; gDue = 0; endShown = G.S.won; paused = false; V.view.yaw = .6; const t = G.S.b[G.S.town]; V.view.x = t ? t.x + 2 : 40; V.view.z = t ? t.y + 2 : 40; V.view.d = 36; setTool(null); }

// ---------- world input ----------
const cv = $('c'), keys = new Set();
const origin = () => { const s = tool.mv ? tool.h.s : G.sizeOf(tool.id, tool.h), p = V.tileAt(...mouse); return p && [round(p[0] - (s - 1) / 2), round(p[1] - (s - 1) / 2), s]; };
function path(a, b) { const r = []; const dx = abs(b[0] - a[0]) >= abs(b[1] - a[1]); let [x, y] = a; r.push([x, y]); for (const h of dx ? [1, 0] : [0, 1]) { const k = h ? 0 : 1; while ([x, y][k] !== b[k]) { h ? x += Math.sign(b[0] - x) : y += Math.sign(b[1] - y); r.push([x, y]); } } return r; }
function hint(t) { $('hint').hidden = !t; if (t) { set('hint', tr(t)); $('hint').style.left = min(mouse[0], innerWidth - 270) + 'px'; $('hint').style.top = min(mouse[1], innerHeight - 70) + 'px'; } }
function hover() {
  if (!tool || !G.S) return; const p = V.tileAt(...mouse); if (!p) return; const t = [round(p[0]), round(p[1])];
  if (tool.id === 'delete') { V.setLine([[...t, 0]]); hint(tr('Click to demolish')); return; }
  const d = DEF[tool.id];
  if (d.line) { const l = drag?.from ? path(drag.from, t) : [t], ok = l.map(q => [...q, !G.canPlace(tool.id, ...q)]), n = ok.filter(q => q[2]).length; V.setLine(ok); hint(n ? `${tr(d.n)}: ${fmt(n * G.cost(tool.id))} d` : G.canPlace(tool.id, ...t)); return; }
  const o = origin(); if (!o) return; if (tool.h) tool.h.mv = tool.mv; const why = G.canPlace(tool.id, o[0], o[1], tool.h), u = G.S.b[G.occ[G.at(o[0], o[1])]], l = tool.h ? tool.h.l + (tool.mv ? 0 : 1) : 0; if (tool.h) tool.h.mv = 0;
  V.setGhost({ id: tool.id, l, x: o[0], y: o[1], s: o[2], rot, ok: !why, up: !why && u && u !== tool.h && u.type !== 'rubble' }); hint(why || (tool.h ? HOUSES[l].n : `${tr(d.n)}: ${fmt(G.cost(tool.id))} d`));
}
function build() {
  const o = origin(); if (!o) return; if (tool.h) tool.h.mv = tool.mv; const why = G.place(tool.id, o[0], o[1], rot, tool.h); if (tool.h) tool.h.mv = 0;
  if (why) toast(tr(why), 'bad'); else if (tool.h || tool.id === 'town' || DEF[tool.id].wonder) setTool(null); refresh();
}
function pick() {
  const S = G.S, p = V.tileAt(...mouse), b = V.buildingAt(...mouse); if (!p) return;
  if (coh && B(coh[0])?.coh) { G.order(B(coh[0]).coh[coh[1]], ...p); toast(tr('The cohort marches.')); return; }
  if (jobFor) { const a = S.a.find(a => a.i === jobFor); jobFor = 0; if (a && b) { const e = G.setJob(a, b); toast(e ? tr(e) : tr('{name} now works at the {x|low}.', { name: a.name, x: DEF[b.type].n }), e ? 'bad' : 'info'); } return; }
  if (sendFor) { const s = B(sendFor); sendFor = 0; if (b && s && b !== s && b.type === s.type) s.send = { to: b.id, keep: 20 }; else toast(tr('Choose another building of the same type.'), 'bad'); return; }
  const a = S.a.filter(a => (a.to || !a.at)).map(a => [Math.hypot(a.x - p[0], a.y - p[1]), a]).sort((x, y) => x[0] - y[0])[0];
  sel = a && a[0] < .55 ? { a: a[1].i } : b ? { b: b.id } : null; if (b?.ready && sel?.b) A.up(b.id);
}
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { if (!G.S || !$('menu').hidden) return; cv.setPointerCapture(e.pointerId); mouse = [e.clientX, e.clientY]; document.activeElement?.blur(); const p = V.tileAt(...mouse); drag = { b: e.button, x: e.clientX, y: e.clientY, far: 0, from: tool && e.button === 0 && DEF[tool.id]?.line && p ? [round(p[0]), round(p[1])] : null }; hover(); });
cv.addEventListener('pointermove', e => {
  const dx = e.clientX - mouse[0], dy = e.clientY - mouse[1]; mouse = [e.clientX, e.clientY];
  if (drag && drag !== 'slider') { drag.far = max(drag.far, abs(mouse[0] - drag.x) + abs(mouse[1] - drag.y)); if (drag.b) { V.view.yaw -= dx * .006; V.view.pitch = max(.35, min(1.4, V.view.pitch + dy * .005)); } else if (tool?.id === 'delete') { if (drag.far > 6) wipe(); } else if (!drag.from && drag.far > 6) pan(-dx, -dy, V.view.d * .0009); }
  hover();
});
const wipe = () => { const b = V.buildingAt(...mouse), p = V.tileAt(...mouse); if (b && b.type !== 'town') G.destroy(b); else if (p) G.removeAt(round(p[0]), round(p[1])); refresh(); };
cv.addEventListener('pointerup', e => {
  const d = drag; drag = null; if (!d || d === 'slider' || !G.S) return;
  if (d.b === 2 && d.far < 6) return setTool(null); if (d.b) return;
  if (d.from) { const p = V.tileAt(...mouse); if (p) for (const q of path(d.from, [round(p[0]), round(p[1])])) if (!G.canPlace(tool.id, ...q)) G.place(tool.id, ...q); hover(); refresh(); }
  else if (d.far < 7) { if (tool?.id === 'delete') wipe(); else if (tool) { build(); hover(); } else pick(); refresh(); }
});
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(1 + max(-60, min(60, e.deltaY)) * .003); }, { passive: false });
const zoom = k => V.view.d = max(9, min(85, V.view.d * k));
function pan(x, y, k) { const v = V.view; v.x = max(0, min(N, v.x + (x * cos(v.yaw) + y * sin(v.yaw)) * k)); v.z = max(0, min(N, v.z + (y * cos(v.yaw) - x * sin(v.yaw)) * k)); }
const HOT = { 1: 'road', 2: 'shack', 3: 'well', 4: 'butcher', 5: 'tunics', 6: 'warehouse', 7: 'granary', 8: 'watch', 9: 'fire', 0: 'delete' };
addEventListener('keydown', e => {
  if (gOpen && $('menu').hidden) { if (e.key === 'Escape') { gOpen = false; if (!G.S.town) setTool({ id: 'town' }); refresh(); } return; }
  if (!$('menu').hidden) { if (e.key === 'Escape') back(); return; }
  if (!G.S || e.metaKey || e.ctrlKey || /INPUT|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
  if (k === 'escape') { if (tool || coh) setTool(null); else if (dlg) dlg = null; else if (sel) sel = null; else if (cat) cat = null; else menu(); } else if (k === 'p') paused = !paused; else if (k === '+' || k === '=') speed = min(8, speed * 2); else if (k === '-') speed = max(1, speed / 2);
  else if (k === 'r' && tool) { rot = (rot + 1) % 4; hover(); return; } else if (e.altKey && e.code === 'KeyF') { e.preventDefault(); cat = cat ? null : 'inf'; } else if (HOT[k] && (HOT[k] === 'delete' || !G.locked(HOT[k]))) setTool({ id: HOT[k] }); else { keys.add(k); return; }
  refresh();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());

// ---------- loop ----------
function refresh() { if (!G.S || $('hud').hidden) return; top(); tray(); goals(); info(); dialog(); guide(); }
function links() {
  const S = G.S; if (!S || !sel) { V.setRing(0, 0, 0); return null; }
  if (sel.a) { const a = S.a.find(a => a.i === sel.a); if (!a) return null; V.setRing(a.x, a.y, .6, '#ffe2a0'); return { links: [[S.b[a.home], '#6cc24a'], [S.b[a.job], '#d2362a'], [a.to !== a.home && a.to !== a.job && S.b[a.to], '#4a90d2']] }; }
  const b = S.b[sel.b]; if (!b) { V.setRing(0, 0, 0); return null; } const d = DEF[b.type], r = b.type === 'house' ? G.reach(b) : d.r || (d.in ? G.radius() : 0); V.setRing(...G.mid(b), r || b.s * .75, r ? '#8fd06a' : '#ffe2a0'); return null;
}
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function titleView() { Object.assign(V.view, innerWidth > 760 ? { x: 37, z: 47, d: 40, yaw: .5, pitch: .5 } : { x: 44, z: 50, d: 46, yaw: .5, pitch: .6 }); } // the town sits to the right of the panel
let last = performance.now(), ui = 0, saved = 0, fullTold = 0;
function loop(now) {
  const dt = min(.1, (now - last) / 1000); last = now; const S = G.S, live = S && $('menu').hidden;
  if (live) {
    const k = V.view.d * dt * .9, on = (...a) => !gOpen && a.some(x => keys.has(x)); pan((on('d', 'arrowright') - on('a', 'arrowleft')) * k, (on('s', 'arrowdown') - on('w', 'arrowup')) * k, 1); V.view.yaw += (on('q') - on('e')) * dt * 1.6; if (on('r')) zoom(1 - dt * 1.4); if (on('f')) zoom(1 + dt * 1.4);
    if (!paused && !gOpen) for (let t = dt * speed; t > 1e-4; t -= .1) G.tick(min(.1, t));
    if ((ui += dt) > .4) { ui = 0; refresh(); }
    if (S.time - saved > MONTH * 6) { saved = S.time; if (autosave() === 0 && !fullTold) { fullTold = 1; toast(tr('Autosave is off because this browser has no room. Delete an old city from the menu.'), 'bad'); } }
    if (S.lost) menu(S.log[0]?.text || G.msg('The city has fallen.')); else if (S.won && !endShown) { endShown = 1; const d = Start.done(); if (!d.includes(S.mission)) store.set('civ-done', JSON.stringify([...d, S.mission])); const n = Start.nextCity(); menu(n ? G.msg('All goals met in {n} months. {x} is open.', { n: G.month(), x: MISSIONS[n].n }) : G.msg('All goals met in {n} months.', { n: G.month() })); }
  }
  if (!playing() && !calm) Town.walk(dt);
  V.frame(dt, playing() ? links() : null); requestAnimationFrame(loop);
}
localize(); $('menu').querySelector('.head p').textContent = tr('Raising the town…');
await V.init(cv); pic = V.thumbs([...new Set(Object.values(DEF).filter(d => d.cat).map(d => d.id))]); adopt(info4); Town.raise(); titleView(); menu(); requestAnimationFrame(loop);
addEventListener('resize', () => { if (!playing()) titleView(); }); addEventListener('pagehide', autosave); document.addEventListener('visibilitychange', () => { if (document.hidden) autosave(); });
window.game = { G, V, A, get tool() { return tool; } }; // for debugging in the console
