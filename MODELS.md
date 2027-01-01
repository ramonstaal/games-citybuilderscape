# Building models still to make

Buildings without a Meshy model are drawn from simple shapes in `view.js`. As of 31 December 2026, 65 buildings and all 15 home levels have a model, sharing 36 files. The Small and Large tree, and every forest tree, use a Meshy model too, stored in `tree.js`. The 47 below do not.

To add one: save it as `assets/built/<file>.glb`, add a line to `BUILT` in `models.js` (`<file>: [['<id>0', width in tiles, height scale]]`), and tick it here. One file can serve several buildings.

The number after each id is the plot size in tiles.

To see every asset on one map, run `npm start` and open http://localhost:5173/test.html. Orange dots mark what still uses simple shapes.

## Make first
About 10 shared models cover these 23 buildings. File names are suggestions.

- **Gladiator school** (`ludus`)
  - [ ] Murmillo school: `murmillo`, 3
  - [ ] Thracian school: `thracian`, 3
  - [ ] Retiarius school: `retiarius`, 3
- **Animal station** (`menagerie`), without animals in the model
  - [ ] Crocodile station: `crocodile`, 3
  - [ ] Ostrich station: `ostrich`, 3
  - [ ] Lion station: `lion`, 3
  - [ ] Leopard station: `leopard`, 3
  - [ ] Giraffe station: `giraffe`, 3
  - [ ] Elephant station: `elephant`, 3
- **School** (`school`)
  - [ ] Musician school: `musician`, 3
  - [ ] Actor school: `actors`, 3
  - [ ] Grammaticus: `school`, 3
- **Medical** (`clinic`)
  - [ ] Doctor's office: `doctor`, 3
  - [ ] Hospital: `hospital`, 4
- **Tower** (`tower`)
  - [ ] Watch tower: `watch`, 2
  - [ ] Fire watch: `fire`, 2
  - [ ] Stone tower: `tower`, 2
- **Boatyard** (`boatyard`)
  - [ ] Small boatyard: `boatyard`, 3
  - [ ] Large boatyard: `shipyard`, 4
- **One model each**
  - [ ] Trade dock: `dock`, 4
  - [ ] Fishing jetty: `jetty`, 2
  - [ ] Horse trainer: `horse`, 4
  - [ ] Triumphal arch: `arch2`, 3

## Make later
- [ ] Charioteer school: `charioteer`, 4
- [ ] Chariot maker: `chariot`, 3
- [ ] Slave station: `slaves`, 3
- [ ] Street cleaner: `cleaner`, 2
- [ ] Piazza: `piazza`, 3
- [ ] Trajan's Column: `trajan`, 3
- [ ] Obelisk: `obelisk`, 3
- [ ] Small obelisk: `obel1`, 1
- [ ] Large obelisk: `obel2`, 2
- [ ] Small column: `col`, 1
- [ ] Arch: `arch`, 1

## Keep as simple shapes
- Pieces that must join up: Road `road`, Stone bridge `bridge`, Aqueduct `aqueduct`, Stone wall `wall`, City gate `gate`
- Greenery: Small bush `bush1`, Large bush `bush2`, Tiny garden `gard1`, Small garden `gard2`, Medium garden `gard3`, Large garden `gard4`, Grand garden `gard5`, Water garden `water`
