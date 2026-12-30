// The guide for new players: what each step says, shows and waits for. main.js translates and draws it.
import { DEF, GOODS } from './data.js';
import * as G from './sim.js';

const have = id => G.blds().filter(b => b.type === (id === 'shack' ? 'house' : id)).length;
const build = (id, n = 1, t = n > 1 ? G.msg('Build {n} {x|low}s', { n, x: DEF[id].n }) : G.msg('Build a {x|low}', { x: DEF[id].n })) => ({ t, id, n, v: () => have(id) });
const store = (g, n, stage) => ({ t: G.msg('Store {n} {x|low}', { n, x: GOODS[g].n }), n, v: () => G.S.stage >= stage ? n : G.total(g) });
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

// scene: [camera distance, [model, x, z, quarter turns, house level], ...]; go: what the main button does (a building to pick, or a word main.js knows)
export const STEPS = [
  { h: 'Found your town', p: ['Every city grows around its Town Center. Settlers arrive there and look for work.', 'Move the outline over open ground and click to build. It turns red where the ground is taken.'],
    tip: 'Drag or use WASD to look around, and the wheel to zoom', go: 'town', b: 'Place the Town Center', tasks: [build('town', 1, 'Place the Town Center')],
    scene: [12, ['town', 0, 0], ['chiton', 1, 3], ['bearded', 1.7, 3.3], ['elder', -.8, 3.5], ['chiton', 3.1, 2.4], ['tree1', -4, -2], ['tree2', -5, 1], ['cyp', 4.4, -2.5], ['cyp', 5, -1.5], ['tree1', 5.5, 1.5]] },
  { h: 'Give the settlers work', p: ['Six settlers are waiting by the Town Center. They take any open job on their own, so you only need to build workplaces.', 'Start with a stone camp. It has to sit on a stone deposit, the grey ground scattered with blocks.'],
    tip: 'Each figure stands for 100 people', go: 'stone', b: 'Show me the stone', tasks: [build('stone')],
    scene: [8.5, ['stone', 0, 0], ['rock', 2.4, 1], ['rock', 3, -.6], ['rock', -2.4, 1.3], ['rock', -2.9, -.4], ['worker', 1.7, 1.5], ['slave', -.9, 2], ['cyp', -3.7, -2.4], ['tree1', 3.8, -2.4]] },
  { h: 'Store what you make', p: ['Your first goal is 10 stone, and only stone in a warehouse counts. Workers carry it there from the camp.', 'Build the warehouse close to the camp to keep that walk short.'],
    tip: 'Goods go in a warehouse, food goes in a granary', go: 'warehouse', b: 'Choose the warehouse', tasks: [build('warehouse')],
    scene: [10.5, ['warehouse', .4, 0], ['rock', -3.4, .8], ['rock', -3.9, -.6], ['worker', -2.1, 1.9], ['bearded', -2.8, 2.2], ['tree1', 4, -2], ['cyp', 4.6, .2]] },
  { h: 'Lay a road', p: ['People walk twice as fast on a road, so every road makes the city produce more.', 'Hold the mouse button and drag from the stone camp to the warehouse. Later, bring roads to homes and shops too.'],
    tip: 'Press Esc to put a tool away', go: 'road', b: 'Choose the road', tasks: [{ t: 'Lay 6 tiles of road', id: 'road', n: 6, v: () => G.S.road.reduce((a, r) => a + (r ? 1 : 0), 0) }],
    scene: [9, ...[-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map(x => ['road', x, 1]), ['stone', -2.6, -1.2], ['warehouse', 2, -1.6], ['worker', -1.4, 1, 1], ['matron', .4, 1.1, 1], ['bearded', 2.9, .9, 3], ['tree1', -5, -1.6]] },
  { h: 'House your workers', p: ['Anyone with a job will move into an empty shack. Each home pays tax every month, and that is your main income for now.', 'Homes need water first. One well can serve many homes, as long as someone works there and a path leads to it.'],
    tip: 'Leave a free tile between buildings so people can walk through', go: 'shack', b: 'Choose the shack', tasks: [build('shack', 3), build('well')],
    scene: [6.6, ['house', -1.9, -.5, 0, 1], ['house', 0, -1.1, 0, 1], ['house', 2, -.5, 0, 1], ['well', .1, 1], ['veiled', .8, 1.2, 3], ['boy', -.9, 1.5, 1], ['tree1', -3.6, -1.5], ['cyp', 3.6, -1.7]] },
  { h: 'Let time run', p: ['Your workers know what to do. Watch the stone goal fill up in the corner.', 'The buttons at the top right set the pace. Use 3× or 8× while you wait, and Pause when you want to plan.'],
    tip: 'Click any person or building to see what they are doing', go: 'fast', b: 'Run at 3×', tasks: [store('stone', 10, 1)],
    scene: [11.5, ...[-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map(x => ['road', x, 1.6]), ['warehouse', 1.8, -1], ['stone', -2.4, -.6], ['house', -3, 3.3, 2, 1], ['house', -.6, 3.3, 2, 1], ['worker', -.4, 1.6, 1], ['maiden', 3.4, 1.5, 3], ['elder', 1.2, 1.7, 1]] },
  { h: 'Feed the city', p: ['Meat takes three buildings. A goat farm raises goats, a butcher turns each goat into 3 meat, and a granary stores it.', 'Keep all three within 15 tiles of your homes. Goats grow faster on greener ground.'],
    tip: 'Rome fills your first granary with 40 bread', go: 'goat', b: 'Choose the goat farm', tasks: [build('goat'), build('butcher'), build('granary')],
    scene: [13, ['goat', -4, 0], ['butcher', .2, .2], ['granary', 4.2, 0], ['worker', -1.6, 1.9, 1], ['matron', 1.6, 2.3, 3], ['tree1', -1.6, -2.4], ['cyp', 1.9, -2.4]] },
  { h: 'Help homes improve', p: ['A home that gets what it needs becomes a better one and pays more tax. A shack wants water, a small hut wants meat, a medium hut wants tunics.', 'Click a home to see its needs. A red line tells you what is missing and why.'],
    tip: 'No one collects goods from a shop without staff', go: 'home', b: 'Show me a home', tasks: [{ t: 'Look inside a home', n: 1, go: 'home', v: sel => sel?.b && G.S.b[sel.b]?.type === 'house' ? 1 : 0 }, store('meat', 50, 2), store('stone', 30, 2)],
    scene: [9.2, ['house', -3.3, 0, 0, 1], ['house', -1.1, 0, 0, 2], ['house', 1.2, 0, 0, 3], ['house', 3.6, 0, 0, 4], ['girl', -2.2, 1.6, 1], ['maiden', 2.4, 1.6, 3], ['tree1', 0, -2.6], ['cyp', -4.8, -2]] },
  { h: 'Clothe your people', p: ['Five large huts will finish Lavinium. They need tunics, which a tunic shop sews from flax.', 'Wolves will soon come out of the forest as well. A watch tower near your homes drives them off.'],
    tip: 'If jobs stay empty, wait for more settlers before you build', go: 'flax', b: 'Choose the flax farm', tasks: [build('flax'), build('tunics'), build('shack', 5, 'Have 5 homes'), build('watch')],
    scene: [12, ['flax', -3.4, 0], ['tunics', .8, 0], ['watch', 4.2, -.4], ['worker', -.9, 1.9, 1], ['veiled', 2.6, 1.7, 3], ['tree2', 6, -2], ['cyp', -6, -2]] },
  { h: 'The city is yours', p: ['Keep every home supplied and the last goal will follow. Watch Happiness at the top. Above zero, settlers arrive. Below zero, people leave.', 'Next come temples, baths and markets. Research opens the way, and each mission adds something new.'],
    tip: 'You can bring this guide back from the menu', go: 'end', b: 'Keep building', tasks: [],
    scene: [21, ['jupiter', 0, -3], ['house', -5.2, -2, 0, 9], ['house', 5.6, -2.4, 0, 12], ['fount1', 0, 2.4], ['trajan', -3.2, 1.8], ['house', 4.6, 2.2, 0, 7], ['elder', 1.6, 2.6], ['maiden', -1.4, 3], ['boy', 1.9, 1.5], ['cyp', -7.4, 1], ['cyp', 8, 1], ['cyp', 2.2, 3.6], ['cyp', -2, 3.9]] },
];
