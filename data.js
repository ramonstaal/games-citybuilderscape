// Rules from GAMEPLAY.md. Values marked (tuned) are not documented anywhere and were chosen for play.
export const N = 80;          // map is N x N tiles
export const MONTH = 12;      // seconds per month at 1x (tuned)

// id: [name, store (g granary, w warehouse, - not storable), price]
export const GOODS = Object.fromEntries(Object.entries({
  meat: ['Meat', 'g', 6], bread: ['Bread', 'g', 12], fruit: ['Fruit', 'g', 12], dates: ['Dates', 'g', 14], goose: ['Goose', 'g', 20],
  wine: ['Wine', 'g', 20], wheat: ['Wheat', 'g', 8], flour: ['Flour', 'g', 10], grapes: ['Grapes', 'g', 8],
  rfruit: ['Picked fruit', 'g', 8], rdates: ['Picked dates', 'g', 9], rgoose: ['Live geese', 'g', 12],
  wood: ['Wood', 'w', 9], stone: ['Stone', 'w', 10], iron: ['Iron', 'w', 45], marble: ['Marble', 'w', 40],
  linen: ['Linen', 'w', 4], olives: ['Olives', 'w', 9], tunic: ['Tunics', 'w', 12], toga: ['Togas', 'w', 20], dress: ['Dresses', 'w', 24],
  oil: ['Olive oil', 'w', 15], bed: ['Beds', 'w', 18], recliner: ['Recliners', 'w', 24], glass: ['Glassware', 'w', 20], flowers: ['Flowers', 'w', 10],
  sword: ['Swords', 'w', 40], javelin: ['Javelins', 'w', 10],
  goat: ['Goats', '-'], fish: ['Raw fish', '-'], boat: ['Fishing boats', '-'], ship: ['Trade ships', '-'], horse: ['Horses', '-'], chariot: ['Chariots', '-'], team: ['Chariot teams', '-'],
  music: ['Musicians', '-'], actor: ['Actors', '-'], murmillo: ['Murmillo', '-'], thracian: ['Thracian', '-'], retiarius: ['Retiarius', '-'],
  crocodile: ['Crocodile', '-'], ostrich: ['Ostrich', '-'], lion: ['Lion', '-'], leopard: ['Leopard', '-'], giraffe: ['Giraffe', '-'], elephant: ['Elephant', '-'],
}).map(([k, [n, s, p]]) => [k, { n, s, p }]));
export const EDIBLE = ['meat', 'bread', 'fruit', 'dates', 'goose'];

export const CATS = { inf: 'Infrastructure', farm: 'Farms & Fishing', com: 'Commerce', ent: 'Entertainment', srv: 'Services', sec: 'Security', dec: 'Beautification' };

// id: [name, category, size, cost, workers, options]
// in/out: chain · t: worker-seconds per batch (tuned) · q: batch size · need: need served · on: deposit · shore: must touch water
const D = {
  town: ['Town Center', 'inf', 5, 50, 0, { hp: 1500, tip: 'Place this first. Immigrants arrive here.' }],
  shack: ['Shack', 'inf', 2, 1, 0, { tip: 'A home for one worker family. Upgrades as its needs are met.' }],
  insula: ['Small insula', 'inf', 3, 20, 0, { tip: 'Vacant home that a ready large hovel moves into. Can sit on top of a shop.' }],
  road: ['Road', 'inf', 1, 4, 0, { line: 1, tip: 'Drag to lay. Doubles walking speed.' }],
  bridge: ['Stone bridge', 'inf', 1, 25, 0, { line: 1, mat: 'stone', tip: 'Drag across water.' }],
  aqueduct: ['Aqueduct', 'inf', 1, 25, 0, { line: 1, mat: 'stone', tip: 'Drag from fresh water. Roads may pass beneath.' }],
  cistern: ['Cistern', 'inf', 2, 1000, 0, { r: 16, tip: 'Pipes water to homes in range. Needs a fed aqueduct within 6 tiles.' }],
  well: ['Well', 'inf', 1, 50, 1, { need: 'water' }],
  warehouse: ['Warehouse', 'inf', 4, 50, 0, { store: 'w' }],
  granary: ['Granary', 'inf', 4, 50, 0, { store: 'g' }],
  wood: ['Wood camp', 'inf', 3, 50, 2, { out: 'wood', t: 5, on: 'forest' }],
  stone: ['Stone camp', 'inf', 3, 50, 2, { out: 'stone', t: 6, on: 'stone' }],
  iron: ['Iron mine', 'inf', 3, 750, 2, { out: 'iron', t: 9, on: 'iron' }],
  marble: ['Marble quarry', 'inf', 3, 1000, 2, { out: 'marble', t: 9, on: 'marble' }],

  goat: ['Goat farm', 'farm', 4, 50, 1, { out: 'goat', t: 4, farm: 1 }],
  flax: ['Flax farm', 'farm', 4, 50, 3, { out: 'linen', t: 8, farm: 1 }],
  olive: ['Olive farm', 'farm', 4, 50, 3, { out: 'olives', t: 8, farm: 1 }],
  wheat: ['Wheat farm', 'farm', 4, 50, 3, { out: 'wheat', t: 7, farm: 1 }],
  grape: ['Grape farm', 'farm', 4, 50, 3, { out: 'grapes', t: 8, farm: 1 }],
  fruit: ['Fruit farm', 'farm', 4, 50, 3, { out: 'rfruit', t: 8, farm: 1 }],
  date: ['Date farm', 'farm', 4, 50, 3, { out: 'rdates', t: 8, farm: 1 }],
  geese: ['Goose farm', 'farm', 4, 50, 1, { out: 'rgoose', t: 6, farm: 1 }],
  boatyard: ['Small boatyard', 'farm', 3, 400, 1, { in: { wood: 3 }, out: 'boat', t: 12, max: 2, shore: 1 }],
  jetty: ['Fishing jetty', 'farm', 2, 50, 3, { in: { boat: .04 }, out: 'fish', t: 9, shore: 1 }],

  butcher: ['Butcher', 'com', 3, 100, 1, { in: { goat: 1 }, out: 'meat', t: 4, q: 3 }],
  tunics: ['Tunic shop', 'com', 3, 100, 1, { in: { linen: 1 }, out: 'tunic', t: 4, q: 3 }],
  press: ['Olive press', 'com', 3, 100, 1, { in: { olives: 1 }, out: 'oil', t: 4, q: 3 }],
  carpenter: ['Carpenter', 'com', 3, 100, 1, { in: { wood: 1 }, out: 'bed', t: 5 }],
  mill: ['Mill', 'com', 3, 200, 3, { in: { wheat: 1 }, out: 'flour', t: 3 }],
  bakery: ['Bakery', 'com', 3, 100, 1, { in: { flour: 1 }, out: 'bread', t: 4, q: 3, hot: 1 }],
  fishmonger: ['Fishmonger', 'com', 3, 100, 1, { in: { fish: 1 }, out: 'meat', t: 4, q: 3 }],
  fruiter: ['Fruit stand', 'com', 3, 100, 1, { in: { rfruit: 1 }, out: 'fruit', t: 4, q: 2 }],
  tailor: ['Tailor', 'com', 3, 100, 1, { in: { linen: 1 }, out: 'toga', t: 5 }],
  winery: ['Winery', 'com', 3, 100, 2, { in: { grapes: 1 }, out: 'wine', t: 4, q: 3 }],
  blower: ['Glass blower', 'com', 3, 300, 1, { out: 'glass', t: 6, hot: 1 }],
  dater: ['Date stand', 'com', 3, 100, 1, { in: { rdates: 1 }, out: 'dates', t: 4, q: 2 }],
  cabinet: ['Cabinet maker', 'com', 3, 300, 1, { in: { wood: 1 }, out: 'recliner', t: 6 }],
  barber: ['Barber', 'com', 3, 300, 1, { need: 'barber' }],
  dressmaker: ['Dressmaker', 'com', 3, 300, 1, { in: { linen: 1 }, out: 'dress', t: 6 }],
  florist: ['Flower shop', 'com', 3, 300, 1, { out: 'flowers', t: 5 }],
  gooser: ['Goose shop', 'com', 3, 100, 1, { in: { rgoose: 1 }, out: 'goose', t: 5, q: 2 }],

  taverna: ['Taverna', 'ent', 3, 350, 1, { need: 'ent', val: 35 }],
  musician: ['Musician school', 'ent', 3, 100, 1, { out: 'music', t: 10, max: 2 }],
  piazza: ['Piazza', 'ent', 3, 50, 0, { walk: 1, need: 'ent', val: 50, venue: 'music', free: 'Masonry', spl: 2 }],
  actors: ['Actor school', 'ent', 3, 200, 2, { out: 'actor', t: 12, max: 2 }],
  theatre: ['Theatre', 'ent', 5, 500, 0, { need: 'ent', val: 75, venue: 'play' }],
  murmillo: ['Murmillo school', 'ent', 3, 250, 2, { out: 'murmillo', t: 14, max: 2 }],
  thracian: ['Thracian school', 'ent', 3, 250, 2, { out: 'thracian', t: 14, max: 2 }],
  retiarius: ['Retiarius school', 'ent', 3, 250, 2, { out: 'retiarius', t: 14, max: 2 }],
  crocodile: ['Crocodile station', 'ent', 3, 250, 1, { out: 'crocodile', t: 14, max: 2 }],
  ostrich: ['Ostrich station', 'ent', 3, 250, 1, { out: 'ostrich', t: 14, max: 2 }],
  lion: ['Lion station', 'ent', 3, 250, 1, { out: 'lion', t: 14, max: 2 }],
  leopard: ['Leopard station', 'ent', 3, 250, 1, { out: 'leopard', t: 14, max: 2 }],
  giraffe: ['Giraffe station', 'ent', 3, 250, 1, { out: 'giraffe', t: 14, max: 2 }],
  elephant: ['Elephant station', 'ent', 3, 250, 1, { out: 'elephant', t: 14, max: 2 }],
  amphi: ['Small amphitheatre', 'ent', 5, 750, 0, { need: 'ent', val: 100, venue: 'arena', tier: 1 }],
  amphi2: ['Large amphitheatre', 'ent', 7, 3000, 0, { need: 'ent', val: 100, venue: 'arena', tier: 2 }],
  horse: ['Horse trainer', 'ent', 4, 200, 1, { out: 'horse', t: 10, max: 4 }],
  chariot: ['Chariot maker', 'ent', 3, 500, 1, { in: { wood: 2, horse: 1 }, out: 'chariot', t: 12, max: 2 }],
  charioteer: ['Charioteer school', 'ent', 4, 500, 1, { in: { chariot: 1 }, out: 'team', t: 14, max: 2 }],
  circus: ['Circus', 'ent', 7, 5000, 0, { need: 'ent', val: 100, venue: 'race' }],

  mercury: ['Temple of Mercury', 'srv', 3, 250, 1, { need: 'temple', god: 1 }],
  diana: ['Temple of Diana', 'srv', 3, 250, 1, { need: 'temple', god: 1 }],
  mithras: ['Temple of Mithras', 'srv', 3, 250, 1, { need: 'temple', god: 1 }],
  jupiter: ['Temple of Jupiter', 'srv', 5, 750, 1, { need: 'temple', god: 1 }],
  mars: ['Temple of Mars', 'srv', 5, 750, 1, { need: 'temple', god: 1 }],
  venus: ['Temple of Venus', 'srv', 5, 750, 1, { need: 'temple', god: 1 }],
  cleaner: ['Street cleaner', 'srv', 2, 50, 1, {}],
  bath: ['Bathhouse', 'srv', 4, 300, 1, { need: 'bath', piped: 1 }],
  school: ['Grammaticus', 'srv', 3, 300, 1, { need: 'school' }],
  doctor: ["Doctor's office", 'srv', 3, 100, 1, { need: 'doctor' }],
  hospital: ['Hospital', 'srv', 4, 500, 2, { need: 'hospital' }],
  slaves: ['Slave station', 'srv', 3, 400, 1, { need: 'slave1', need2: 'slave2' }],
  library: ['Library', 'srv', 4, 750, 1, { need: 'library' }],
  spa: ['Spa', 'srv', 4, 600, 1, { need: 'spa', piped: 1 }],
  senate: ['Senate', 'srv', 6, 5000, 2, { need: 'senate' }],
  market: ['Trade market', 'srv', 4, 250, 1, { trade: 'land' }],
  dock: ['Trade dock', 'srv', 4, 500, 1, { trade: 'sea', shore: 1 }],
  shipyard: ['Large boatyard', 'srv', 4, 200, 2, { in: { wood: 5 }, out: 'ship', t: 20, max: 1, shore: 1 }],

  watch: ['Watch tower', 'sec', 2, 200, 2, { r: 14 }],
  fire: ['Fire watch', 'sec', 2, 200, 2, { r: 14 }],
  fort: ['Fort', 'sec', 6, 1000, 0, { hp: 600 }],
  swords: ['Sword maker', 'sec', 3, 500, 1, { in: { iron: 1 }, out: 'sword', t: 7, q: 2, hot: 1 }],
  javelins: ['Javelin maker', 'sec', 3, 300, 1, { in: { wood: 1 }, out: 'javelin', t: 6, q: 2 }],
  wall: ['Stone wall', 'sec', 1, 8, 0, { line: 1, hp: 400 }],
  tower: ['Stone tower', 'sec', 2, 400, 0, { hp: 900 }],
  gate: ['City gate', 'sec', 1, 100, 0, { walk: 1, hp: 400 }],

  // tier 3 wonders: [stone, tech]
  lighthouse: ['Great Lighthouse', 'dec', 4, 500, 4, { wonder: 30, tech: 'The Anchor', civ: { civic: 15, spl: 15 } }], // stone (tuned)
  greatlib: ['Great Library', 'dec', 5, 1000, 4, { wonder: 50, tech: 'Poetry', civ: { civic: 20 } }],
  pantheon: ['Pantheon', 'dec', 6, 2500, 4, { wonder: 100, tech: 'Divination', civ: { rel: 35 } }],
  trajan: ["Trajan's Column", 'dec', 3, 1000, 4, { wonder: 30, tech: 'Imperial Rule', civ: { spl: 15 }, hap: 2 }],
  obelisk: ['Obelisk', 'dec', 3, 900, 4, { wonder: 30, tech: 'Fine Art', civ: { spl: 25 } }],
  coliseum: ['Coliseum', 'dec', 8, 7200, 6, { wonder: 100, tech: 'Architecture', civ: { ent: 20 }, need: 'ent', val: 100, venue: 'arena', tier: 3 }],
  maximus: ['Circus Maximus', 'dec', 9, 9000, 6, { wonder: 150, tech: 'Public Spectacles', civ: { ent: 30 }, need: 'ent', val: 100, venue: 'race' }],
};
for (const [id, n, s, c, spl] of [
  ['bush1', 'Small bush', 1, 25, 1], ['bush2', 'Large bush', 1, 40, 2], ['tree1', 'Small tree', 1, 40, 2], ['tree2', 'Large tree', 1, 70, 3],
  ['gard1', 'Tiny garden', 1, 50, 2], ['gard2', 'Small garden', 2, 70, 3], ['gard3', 'Medium garden', 2, 90, 4], ['gard4', 'Large garden', 3, 120, 6], ['gard5', 'Grand garden', 4, 150, 8],
  ['water', 'Water garden', 3, 150, 7], ['fount1', 'Fountain', 2, 250, 8], ['fount2', 'Grand fountain', 3, 500, 14],
  ['stat1', 'Small statue', 1, 50, 3], ['stat2', 'Medium statue', 1, 50, 3], ['stat3', 'Large statue', 2, 100, 5],
  ['col', 'Small column', 1, 100, 4], ['obel1', 'Small obelisk', 1, 100, 4], ['obel2', 'Large obelisk', 2, 300, 9], ['arch', 'Arch', 1, 300, 9], ['arch2', 'Triumphal arch', 3, 500, 14],
]) D[id] = [n, 'dec', s, c, 0, {
  spl, walk: /gard|arch|bush|tree/.test(id) ? 1 : 0, kind: /gard|water|bush|tree/.test(id) ? 'garden' : /fount/.test(id) ? 'fountain' : 'statue',
  piped: /fount/.test(id) ? 1 : 0, free: /gard|water/.test(id) ? 'Gardening' : 0, mat: /stat/.test(id) ? 'marble' : 0,
}];
D.house = ['House', '', 2, 0, 0, {}];
D.rubble = ['Rubble', '', 1, 0, 0, { walk: 1 }];
export const DEF = Object.fromEntries(Object.entries(D).map(([id, [n, cat, s, cost, w, o]]) => [id, { id, n, cat, s, cost, w, hp: 100, q: 1, max: 12, ...o }]));

// [name, tax, size, needs to advance]
export const HOUSES = [null,
  ['Shack', 2, 2, ['water']], ['Small hut', 3, 2, ['meat']], ['Medium hut', 6, 2, ['tunic']], ['Large hut', 9, 2, ['oil']],
  ['Small hovel', 12, 2, ['bed', 'temple']], ['Medium hovel', 15, 2, ['bread', 'ent']], ['Large hovel', 22, 2, ['bath', 'piped']],
  ['Small insula', 30, 3, ['school']], ['Medium insula', 37, 3, ['fruit', 'doctor']], ['Large insula', 45, 3, ['hospital', 'slave1']],
  ['Small domus', 60, 4, ['toga', 'library']], ['Medium domus', 75, 4, ['wine', 'glass', 'spa']], ['Large domus', 90, 4, ['dates', 'recliner', 'barber', 'slave2']],
  ['Villa', 105, 5, ['senate', 'dress', 'flowers', 'goose']], ['Palace', 135, 6, []],
].map(h => h && { n: h[0], tax: h[1], s: h[2], needs: h[3] });

// id: [name, months until empty (tuned), good, tech that halves decay]
export const NEEDS = Object.fromEntries(Object.entries({
  water: ['Water', 14, 0, 'Pottery'], meat: ['Meat', 14, 'meat'], tunic: ['Tunic', 24, 'tunic'], oil: ['Olive oil', 16, 'oil'], bed: ['Bed', 60, 'bed'],
  temple: ['Temple', 24], bread: ['Bread', 14, 'bread'], ent: ['Entertainment', 20], bath: ['Bath', 18], piped: ['Piped water', 0],
  school: ['Grammaticus', 24], fruit: ['Fruit', 16, 'fruit'], doctor: ['Doctor', 24], hospital: ['Hospital', 30], slave1: ['First slave', 0],
  toga: ['Toga', 30, 'toga'], library: ['Library', 24], wine: ['Wine', 18, 'wine'], glass: ['Glassware', 40, 'glass', 'Glassworking'], spa: ['Spa', 22],
  dates: ['Dates', 18, 'dates'], recliner: ['Recliner', 60, 'recliner'], barber: ['Barber', 20, 0, 'The Razor'], slave2: ['Second slave', 0],
  senate: ['Senate', 30], dress: ['Dress', 30, 'dress', 'Dressmaking'], flowers: ['Flowers', 18, 'flowers', 'Floristry'], goose: ['Goose', 20, 'goose'],
}).map(([k, [n, dur, g, half]]) => [k, { n, dur, g, half }]));

// Output bonus in %; later techs replace earlier ones
const farm = [['Agriculture', 10], ['Plough', 20], ['Irrigation', 30]];
export const BOOST = {
  butcher: [['Animal Husbandry', 50]], jetty: [['Fishing', 10], ['Salting Process', 30]], winery: [['Winemaking', 30]], bakery: [['Baking', 30]],
  tunics: [['Weaving', 100]], carpenter: [['Carpentry', 100]], cabinet: [['Cabinet Making', 100]], swords: [['Charcoal', 100]], javelins: [['Charcoal', 100]],
  charioteer: [['Chariots', 100]], wood: [['Tool Making', 20], ['Forestry', 30]], stone: [['Mining', 20], ['Quarrying', 30]], iron: [['Iron Working', 20]], marble: [['Marble Working', 20]],
  goat: farm, flax: farm, olive: farm, wheat: farm, grape: farm, fruit: farm, date: farm, geese: farm,
};

// tree → "tech;requires;cost;months;effect" (manual figures)
export const TREES = Object.fromEntries(Object.entries({
  Alphabet: `Alphabet;;250;12;Research 10% faster
Medicine;Alphabet;250;12;Doctors work faster
Surgery;Medicine;250;12;Hospitals work faster
Anaesthetics;Medicine;750;24;+5 civic services
Basic Education;Alphabet;500;12;Research 20% faster
Books;Basic Education;500;24;Schools and libraries hold 8
Plays;Books;750;24;+5 entertainment
Poetry;Plays;1000;36;Unlocks Great Library
Further Education;Basic Education;750;12;Research 30% faster
Musical Education;Further Education;750;24;+5 entertainment`,
  Mysticism: `Mysticism;;100;8;+10 happiness, temporary
Religion;Mysticism;500;24;Faster temple visits
Marriage;Religion;500;24;+1 happiness, permanent
Divination;Marriage;1000;36;Unlocks Pantheon
Ceremonial Burial;Religion;750;24;+5 religion
Philosophy;Mysticism;200;8;+10 happiness, temporary
Code of Laws;Philosophy;300;24;+1 happiness, permanent
Collective Government;Code of Laws;500;24;+5 civic services
Republic;Collective Government;500;36;+1 happiness, permanent
Civil Services;Code of Laws;500;40;+5 civic services
Imperial Rule;Civil Services;1000;30;Unlocks Trajan's Column`,
  Mathematics: `Mathematics;;500;24;Tax +10%
Engineering;Mathematics;500;24;Smooth roads, 10% faster
Surveying;Engineering;500;36;Building costs −10%
Architecture;Surveying;1000;36;Unlocks Coliseum
The Wheel;Engineering;500;24;Highways, 20% faster
Chariots;The Wheel;250;12;Teams train 100% faster
Public Spectacles;Chariots;1000;36;Unlocks Circus Maximus
Sanitation;Engineering;500;12;Better street cleaners
Hypocaust;Sanitation;250;12;Baths and spas work faster
The Razor;Sanitation;250;12;Barber need halved
Masonry;Engineering;500;12;Free piazzas
Mosaic Working;Masonry;500;30;Free aqueducts and cisterns
Concrete;Mosaic Working;250;12;Free roads
Coinage;Mathematics;500;36;Tax +20%
Banking;Coinage;500;48;Tax +30%
Free Enterprise;Coinage;500;24;Trade income +10%`,
  'Animal Husbandry': `Animal Husbandry;;250;12;Butchers yield 50% more
Agriculture;Animal Husbandry;250;18;Farms +10%
Plough;Agriculture;500;24;Farms +20%
Irrigation;Plough;500;24;Farms +30%
Winemaking;Agriculture;500;12;Wine +30%
Baking;Agriculture;500;12;Bread +30%
Weaving;Agriculture;500;18;Tunics +100%
Dressmaking;Weaving;750;12;Dress need halved
Gardening;Agriculture;200;36;Free gardens
Floristry;Gardening;200;12;Flower need halved`,
  Exploration: `Exploration;;100;8;+10 empire points
Fishing;Exploration;250;12;Fish +10%
Salting Process;Fishing;500;24;Fish +30%
Sundial;Exploration;250;24;Trade routes −25%
Astronomy;Sundial;250;24;Land trade 50% faster
Cartography;Astronomy;250;24;Trade routes −50%
Rope Making;Sundial;500;12;Ships load 100% faster
Ship's Keel;Rope Making;500;24;Ships 50% faster
Double Skinned Hull;Ship's Keel;500;24;Ships 100% faster
The Anchor;Rope Making;1000;30;Unlocks Great Lighthouse`,
  'Tool Making': `Tool Making;;200;12;Wood +20%
Mining;Tool Making;300;18;Stone +20%
Iron Working;Mining;400;24;Iron +20%
Charcoal;Iron Working;500;24;Weapon workshops +100%
Bronze Working;Mining;1000;18;Soldiers +25% in combat
Lead Working;Bronze Working;250;24;City-wide cistern cover
Quarrying;Mining;500;24;Stone +30%
Marble Working;Quarrying;500;18;Marble +20%
Fine Art;Marble Working;1000;24;Unlocks Obelisk
Forestry;Tool Making;500;18;Wood +30%
Carpentry;Forestry;500;24;Beds +100%
Cabinet Making;Carpentry;250;30;Recliners +100%
Pottery;Forestry;200;8;Well-water need halved
Terracotta;Pottery;200;24;Temples −50% cost
Glassworking;Pottery;250;12;Glassware need halved`,
}).map(([k, s]) => [k, s.split('\n').map(l => { const [n, req, cost, mo, fx] = l.split(';'); return { n, req, cost: +cost, mo: +mo, fx }; })]));
export const TECH = Object.fromEntries(Object.values(TREES).flat().map(t => [t.n, t]));
export const CIVTECH = { Anaesthetics: 'civic', 'Collective Government': 'civic', 'Civil Services': 'civic', Plays: 'ent', 'Musical Education': 'ent', 'Ceremonial Burial': 'rel' };

// Arena match-ups: [a, b, lowest arena tier]
const G = ['murmillo', 'thracian', 'retiarius'];
export const SHOWS = [
  ...G.flatMap((a, i) => G.slice(i).map(b => [a, b, 1])), ...G.map(a => [a, 'crocodile', 2]), ['ostrich', 'ostrich', 2],
  ...G.flatMap(a => [[a, 'lion', 3], [a, 'leopard', 3]]), ...['lion', 'leopard'].flatMap(a => [[a, 'elephant', 3], [a, 'giraffe', 3]]),
];

// id: [name, lon, lat, route, status, sells, buys]
export const CITIES = {
  rome: ['Rome', 12.5, 41.9, 'land', 'roman', 'wheat wood', 'wine oil tunic stone marble'],
  capua: ['Capua', 15.2, 41, 'land', 'neutral', 'olives linen', 'meat bed glass wine'],
  lugdunum: ['Lugdunum', 4.8, 45.8, 'land', 'neutral', 'wood iron', 'wine toga oil dress'],
  salonae: ['Salonae', 17, 44, 'land', 'neutral', 'stone marble', 'wheat bread tunic recliner'],
  byzantium: ['Byzantium', 28.9, 41, 'land', 'neutral', 'iron glass', 'dates fruit bed sword'],
  toletum: ['Toletum', -4, 39.9, 'land', 'neutral', 'iron olives', 'flowers stone javelin toga'],
  syracuse: ['Syracuse', 15, 37, 'sea', 'roman', 'wheat grapes', 'stone wood tunic oil'],
  carthage: ['Carthage', 10.3, 36.6, 'sea', 'neutral', 'rdates rgoose', 'wood wine toga glass'],
  athens: ['Athens', 23.7, 38, 'sea', 'neutral', 'marble olives', 'wheat meat wine recliner'],
  alexandria: ['Alexandria', 29.9, 31.2, 'sea', 'neutral', 'linen wheat rdates', 'wood iron oil flowers'],
  antioch: ['Antioch', 36.2, 36.2, 'sea', 'neutral', 'glass rfruit', 'toga goose dress sword'],
};

// Goals: [kind, amount, detail]. f = foes: [name, lon, lat, garrison, can be captured, people]
const L = (n, ...a) => [n, ...a];
export const MISSIONS = {
  lavinium: { n: 'Lavinium', at: [12.5, 41.7], money: 5000, loans: [2, 20000, 5000, 1250], map: { seed: 11, river: 1 }, lowtax: 1, an: 2, stages: [[L('good', 10, 'stone')], [L('good', 50, 'meat'), L('good', 30, 'stone')], [L('house', 5, 4), L('good', 50, 'stone')]], text: 'Found a settlement, open a stone camp, and turn shacks into huts.' },
  capena: { n: 'Capena', at: [12.6, 42.2], req: 'lavinium', money: 3000, loans: [2, 20000, 5000, 1250], map: { seed: 23, river: 1 }, bf: 1, stages: [[L('good', 10, 'oil'), L('house', 5, 5)], [L('wed', 3), L('house', 5, 6)]], text: 'Press olive oil and build the temples where families begin. Bush fires are common here.' },
  tarentum: { n: 'Tarentum', at: [17.2, 40.5], req: 'capena', money: 7000, loans: [2, 12000, 3000, 750], map: { seed: 37, river: 1, sea: 1 }, stages: [[L('sold', 60, 'wine'), L('sold', 50, 'stone'), L('house', 6, 7)], [L('visit', 12, 'bath'), L('house', 8, 8)]], text: 'Trade wine and stone, then bring piped water to the baths.' },
  massilia: { n: 'Massilia', at: [5.4, 43.3], req: 'tarentum', money: 9000, loans: [2, 12000, 3000, 750], map: { seed: 41, river: 1, sea: 1 }, stages: [[L('money', 20000), L('empire', 50)], [L('civ', 30), L('house', 10, 10)]], text: 'Grow rich on trade routes and win standing with the Senate.' },
  creta: { n: 'Creta', at: [25, 35.2], req: 'massilia', money: 4000, loans: [2, 12000, 3000, 750], map: { seed: 53, river: 1, sea: 1, marble: 1 }, eq: 1, stages: [[L('pop', 10000), L('house', 3, 11)], [L('pop', 15000), L('civ', 55), L('house', 5, 12)]], text: 'Raise a luxurious city on ground that shakes.' },
  ctesiphon: { n: 'Ctesiphon', at: [38, 34], req: 'creta', money: 4000, loans: [2, 8000, 2000, 500], map: { seed: 67, river: 1, dry: 1 }, stages: [[L('pop', 8000), L('house', 8, 5)], [L('race', 4), L('civ', 70), L('good', 200, 'wheat')]], limit: 140, text: 'Finish the first stage within 140 months, then hold chariot races.' },
  londinium: { n: 'Londinium', at: [-.1, 51.5], req: 'ctesiphon', money: 4000, loans: [2, 8000, 2000, 500], map: { seed: 71, river: 1, sea: 1, marble: 1, iron: 1 }, stages: [[L('pop', 20000), L('civ', 95), L('house', 5, 15)]], text: 'The final test: a city of palaces worthy of an emperor.' },
  cyrene: { n: 'Cyrene', at: [21.9, 32.8], req: 'tarentum', mil: 1, money: 4000, loans: [3, 8000, 2000, 500], map: { seed: 83, river: 1, iron: 1, dry: 1 }, no: ['javelins'], f: [['Egyptian outpost', 26, 30.5, 40, 1, 'Egyptian']], stages: [[L('pop', 6000), L('house', 5, 8)]], text: 'A small Egyptian outpost is watching. Swords only.' },
  mediolanum: { n: 'Mediolanum', at: [9.2, 45.5], req: 'cyrene', mil: 1, money: 6000, loans: [2, 6000, 1500, 375], map: { seed: 97, river: 1, iron: 1 }, no: ['javelins'], f: [['Carthaginian rally point', 6, 47.5, 70, 0, 'Carthaginian']], stages: [[L('civ', 40), L('pop', 8000), L('house', 2, 11)]], text: 'Carthaginians gather in the passes with elephants.' },
  saguntum: { n: 'Saguntum', at: [-.3, 39.7], req: 'mediolanum', mil: 1, money: 8000, loans: [2, 8000, 2000, 500], map: { seed: 101, river: 1, sea: 1, dry: 1 }, f: [['Carthaginian garrison', -2.5, 37.8, 150, 1, 'Carthaginian']], stages: [[L('money', 25000)]], text: 'Poor soil, no local iron, and a large garrison nearby.' },
  pelusium: { n: 'Pelusium', at: [32.5, 31], req: 'saguntum', mil: 1, money: 10000, loans: [2, 12000, 3000, 750], map: { seed: 113, river: 1, sea: 1, iron: 1, dry: 1 }, no: ['olive'], f: [['Egyptian rally point', 30.5, 29.6, 70, 0, 'Egyptian'], ['Nile rally point', 34, 29.6, 70, 0, 'Egyptian']], stages: [[L('good', 300, 'wheat')]], text: 'Two rally points attack together. Olives will not grow here.' },
  colonia: { n: 'Colonia', at: [7, 50.9], req: 'pelusium', mil: 1, money: 6000, loans: [2, 4000, 1000, 250], map: { seed: 127, river: 1, iron: 1, marble: 1 }, no: ['wheat'], f: [['Germanic garrison', 9.5, 52, 80, 1, 'Germanic'], ['Rhine garrison', 10, 49.8, 90, 1, 'Germanic'], ['Forest outpost', 12, 51.5, 100, 1, 'Germanic'], ['Elbe outpost', 13, 53, 110, 1, 'Germanic'], ['Danube outpost', 13, 48.8, 110, 1, 'Germanic']], stages: [[L('pop', 8000), L('capture', 2)], [L('pop', 15000), L('civ', 80), L('house', 2, 15)]], text: 'Take the frontier. No wheat grows here, so import flour or bread.' },
  fields: { n: 'Open Fields', at: [-1.5, 52.5], free: 1, money: 15000, loans: [2, 12000, 3000, 750], map: { seed: 7, river: 1, iron: 1, marble: 1 }, stages: [], text: 'Britannia. Broad, fertile and quiet.' },
  jewel: { n: 'Jewel in the Sea', at: [3, 39.6], free: 1, money: 15000, loans: [2, 12000, 3000, 750], map: { seed: 19, river: 1, sea: 2, iron: 1, marble: 1 }, stages: [], text: 'A Mediterranean island with water on every side.' },
  hill: { n: 'City on the Hill', at: [22.5, 40.8], free: 1, money: 15000, loans: [2, 12000, 3000, 750], map: { seed: 29, river: 1, iron: 1, marble: 1, rocky: 1 }, stages: [], text: 'Macedonia. Rich in stone, short on open ground.' },
};
export const DIFF = ['Easy', 'Medium', 'Hard'];
export const NAMES = 'Marcus Lucius Gaius Quintus Titus Publius Aulus Decimus Servius Gnaeus Sextus Manius Spurius Tiberius Appius Numerius'.split(' ');
export const WNAMES = 'Julia Cornelia Livia Claudia Octavia Aemilia Flavia Fabia Valeria Antonia Marcia Lucretia'.split(' ');
export const FAMILY = 'Fabius Cornelius Julius Claudius Valerius Aemilius Licinius Horatius Junius Marius Sulpicius Tullius Varro Crassus Cassius Naevius'.split(' ');
