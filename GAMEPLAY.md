# CivCity: Rome – gameplay reference

City builder by Firefly Studios and Firaxis, published by 2K, July 2006 (PC, single-player).
Compiled 2026-12-29 from the official manual and fan sources. Nothing here was measured in the running game.

Source tags: **[M]** official manual · **[SN]** Stronghold Nation · **[FAQ]** deadgreg's FAQ v0.70 (patch 1.1) · **[P]** 1.1 patch readme · **[W]** Civilization Wiki · **[GO]** GRY-OnLine guide · **[T]** Steam player tips.
When sources disagree, prefer [M] for rules and [P] for patch 1.1 behaviour. Currency is denarii (d).

## Contents

1. [Core loop](#1-core-loop)
2. [Citizens](#2-citizens)
3. [Housing](#3-housing)
4. [City happiness](#4-city-happiness)
5. [Civilization rating](#5-civilization-rating)
6. [Money](#6-money)
7. [Goods and production chains](#7-goods-and-production-chains)
8. [Storage, water and transport](#8-storage-water-and-transport)
9. [Building costs](#9-building-costs)
10. [Entertainment and arenas](#10-entertainment-and-arenas)
11. [Research tree](#11-research-tree)
12. [Wonders](#12-wonders)
13. [Empire map, trade and Senate](#13-empire-map-trade-and-senate)
14. [Military](#14-military)
15. [Hazards](#15-hazards)
16. [Campaign](#16-campaign)
17. [Single missions](#17-single-missions)
18. [Interface and controls](#18-interface-and-controls)
19. [Conflicts and gaps](#19-conflicts-and-gaps)
20. [Sources](#20-sources)

## 1. Core loop

1. Place the Town Center. It must come first; immigrants arrive there as vagrants.
2. Place workplaces. Vagrants take the open jobs.
3. Place shacks so workers have homes. Housed workers pay tax.
4. In their free time, workers walk to shops and services within range of their house and bring back what it needs.
5. Meeting needs upgrades the house, which pays more tax and asks for more.
6. Tax pays for wages, buildings, research and trade routes.
7. Positive happiness brings people in; negative happiness drives them out.

Two things set it apart from Caesar-style games: residents **fetch** their goods rather than waiting for walkers to pass, and the player balances **work time against shopping time**.

## 2. Citizens

- One figure on the map represents 100 citizens. [M]
- Each has a name, money, a home, a job and a day split into work time and free time. [M]
- Citizens without a house stay at their workplace in free time. [M]
- **Vagrants** are unemployed arrivals. They pay no tax, cannot be housed, raise unemployment, and leave first when happiness is negative. Unhoused workers leave next, then housed workers from the poorest houses up. [M][FAQ]
- At most 20 vagrant figures gather at the Town Center [W]; vagrants rarely exceed about a third of the population [FAQ].
- A worker can be reassigned by hand: select the person, click the job-change button, then a workplace. If it is full, someone is displaced, unhoused workers first. [FAQ]
- Deleting a house sends its residents to live at work. Deleting a workplace removes its workers from the map. [M]
- As a house rises, its owner can move to a higher-status job (a goat farmer may become a doctor). [W]

**Family.** Extra members are extra hands for collecting goods. [M][P]

| Member | How gained | Notes |
|---|---|---|
| Wife | Marriage at a temple, from small hovel | Needed in practice to progress |
| Child | Appears over time after marriage | Required: a small insula cannot use the Grammaticus without one |
| Slave 1 | Slave Station, at large insula | |
| Slave 2 | Slave Station, at large domus | |

## 3. Housing

Only the shack is placed directly (empty small insulae can also be pre-placed). Each level keeps **all earlier needs** and adds new ones. "Needs to advance" is what that level must obtain to reach the next.

| # | Level | Class | Needs to advance | Tax/month (d) |
|---|---|---|---|---|
| 1 | Shack | Country | Well water | 2 |
| 2 | Small hut | Country | Meat | 3 |
| 3 | Medium hut | Country | Tunics | 6 |
| 4 | Large hut | Country | Olive oil | 9 |
| 5 | Small hovel | Country | Bed, temple/marriage | 12 |
| 6 | Medium hovel | Country | Bread, entertainment | 15 |
| 7 | Large hovel | Country | Bath, piped water | 22 |
| 8 | Small insula | City | Grammaticus (needs a child) | 30 |
| 9 | Medium insula | City | Fruit, doctor | 37 |
| 10 | Large insula | City | Hospital, 1st slave | 45 |
| 11 | Small domus | Luxury | Toga, library | 60 |
| 12 | Medium domus | Luxury | Wine, glassware, spa | 75 |
| 13 | Large domus | Luxury | Dates, recliner, barber, 2nd slave | 90 |
| 14 | Villa | Luxury | Senate, dress, flowers, goose | 105 |
| 15 | Palace | Luxury | – (top level) | 135 |

Needs: [M][FAQ]. Tax: [FAQ]; GRY-OnLine confirms 2 and 135. The Lavinium missions use lower tax: 1, 2, 4, 4 for the first four levels.

**Upgrading**
- Levels 1–7 share one footprint and upgrade automatically. [M]
- Large hovel → small insula, large insula → small domus, large domus → villa, and villa → palace change footprint. A green arrow flashes and the player must place the new house. [M]
- Insulae can sit **on top of a shop**, and a shop can be placed under an insula that lacks one. [M]
- A ready large hovel moves automatically into a vacant pre-placed small insula. [SN]
- Houses can be moved at any time. [M]

**Need meters and decline** [FAQ]
- Each met need has a bar that drains until it is collected again.
- An empty bar starts a crisis: a red arrow and a red countdown. If it runs out, the house drops.
- Country houses can fall back to a shack. Insulae and better fall only within their type, then become *dilapidated*.

**Range**
- A house collects only within its green circle, which grows with level. [M] The wiki says it first grows at small insula. [W]
- Living far from work eats into collection time and can stall upgrades. [P]

## 4. City happiness

Ranges from −100 to +100. [FAQ] Each month the sum of the factors below is added to the current value, so they are **rates of change**, not a level. The report's "overall" line shows the next change. [M]

| Factor | Player control | Behaviour |
|---|---|---|
| Wages | Slider (10 steps [GO]) | Higher is happier but costs more |
| Rations | Slider | Higher is happier and empties granaries faster; bigger populations eat more |
| Work time | Slider | Less work is happier but cuts output |
| Civilization | Indirect | About −5 to +5, from rating versus Rome's expectation [P] |
| City foundation | None | Early bonus that fades with growth; returns if population collapses |
| Unemployment | Indirect | Penalty grows with vagrants, mostly in larger cities |
| Housed workers | Indirect | Bonus peaks at about half housed; penalty below that |
| Wonders | Indirect | Permanent boost from certain wonders |
| External events | None | News from figures such as Caesar, Cleopatra or Attila; fades. A good event can start at +10 [GO] |
| Research | Indirect | Permanent or temporary boosts from certain techs |

- Migration speed follows happiness: near 0 is a trickle, near ±90 a flood. [FAQ]
- Holding it between −10 and +10 keeps population roughly stable. [T]
- With no granary, or empty ones, people eat nothing and are very unhappy whatever the ration setting. [M] If stocks cannot support the chosen ration level, the game drops to the next one it can. [P]

## 5. Civilization rating

Four parts, each a quarter of the total. [M] Most "access" scores are **building count ÷ population**, so they are easy to max early and must be kept up with growth.

| Part | Components |
|---|---|
| **Entertainment** | Venue access (theatres, arenas, circuses) · frequency of recitals, plays, arena fights and races · variety of arena shows · wonders and research |
| **Religion** | Total temples ÷ population · a separate score for each of the six gods · wonders and research |
| **Civic services** | Doctors · hospitals · Grammaticus · libraries · Senate (one maxes it) · share of journeys made by road · wonders and research |
| **Splendor** | Gardens · piazzas · working fountains · statues · overall housing quality · street cleanliness · wonders and research |

- Rome's expected rating starts at 0 and rises with population past a certain size. Beating it raises happiness; missing it lowers happiness. [M]
- Tavernas satisfy residents but add nothing to the entertainment rating. [M]
- Temples and decorations count wherever they stand, even unvisited. [GO]
- Two temples per god is a good target. [P] The wiki gives 12 points per temple. [W]
- The security bar is meant to be empty; it fills during riots or attacks. [P]
- The Town Center's appearance improves with the rating. [SN]

## 6. Money

**Income:** house tax (main source), trade. The player cannot set tax rates; only housing level and research change them.
**Costs:** wages, construction, research, imports, trade routes and roads.

- Missions give a starting sum and usually 2–3 Senate loans, larger on easier settings. Running out with no loans left loses the mission. [P][FAQ]
- Selling is unlimited at the listed price. Imports can drain the treasury without warning. [FAQ]

## 7. Goods and production chains

**Food (granary)**

| Product | Chain | Boosted by |
|---|---|---|
| Meat | Goat farm → butcher | Animal Husbandry |
| Meat (fish) | Wood → small boatyard → fishing jetty → fishmonger | Fishing, Salting Process |
| Bread | Wheat farm → mill (flour) → bakery | Baking |
| Fruit | Fruit farm → fruit stand | farm techs |
| Dates | Date farm → date stand | farm techs |
| Goose | Goose farm → goose shop | – |
| Wine | Grape farm → winery | Winemaking |

**Goods (warehouse)**

| Product | Chain | Boosted by |
|---|---|---|
| Tunics | Flax farm (linen) → tunic shop | Weaving |
| Togas | Flax farm → tailor | – |
| Dresses | Flax farm → dressmaker | Dressmaking (halves need) |
| Olive oil | Olive farm → olive press | – |
| Beds | Wood camp → carpenter | Carpentry |
| Recliners | Wood camp → cabinet maker | Cabinet Making |
| Glassware | Glass blower (no input) | Glassworking (halves need) |
| Flowers | Flower shop (no input) | Floristry (halves need) |
| Swords | Iron mine → sword maker | Charcoal |
| Javelins | Wood camp → javelin maker | Charcoal |
| Chariot teams | Horse trainer + wood → chariot maker → charioteer school | Chariots |

Wells, barbers and slave stations also need no input.

**Known staffing**

| Building | Workers |
|---|---|
| Wood camp, stone camp, iron mine, marble quarry | 2 |
| Flax, olive, grape, fruit, wheat, date farm | 3 |
| Fishing jetty | 3 |
| Mill | 3 [W] |
| Winery | 2 [W] |
| Carpenter, cabinet maker | 1 [W] |
| Well | 1 |
| Watch tower, fire watch | 2, on opposite shifts |

**Other rules**
- Raw goat and raw fish cannot be stored. [FAQ]
- Surplus food from shops goes to granaries and feeds the whole city through rations. [M]
- Shops and workshops have a pickup radius, which is larger on easier difficulty. [M]
- Residents can also collect goods straight from storage. [SN]
- Mines and quarries must sit on their deposits. [M]
- Greener ground gives better farm yields. [FAQ]
- Wood is the busiest input: beds, recliners, chariots, javelins and both kinds of boat.

## 8. Storage, water and transport

**Storage**
- Warehouses hold goods, granaries hold food. Neither needs staff.
- Each can allow or block individual goods.
- Each has one donkey cart that can **send** stock above a chosen threshold to another store of the same type, continuously and over almost any distance. It cannot fetch. It stops when stock is at the threshold or the target is full.

**Water**
- Wells cover early houses. Shacks can only use wells [P], although Stronghold Nation says they benefit from cisterns.
- Piped water: an aqueduct starting in **fresh** water (not sea) → a cistern near its end (about 6 tiles [FAQ]) → every house in the cistern's radius. Baths and fountains need it too.
- Roads can run beneath aqueducts.
- Lead Working extends cistern cover to the whole city.

**Transport**
- Roads are optional but much faster, and count towards the civic rating. Engineering turns them into smooth roads and The Wheel into highways, at no extra cost.
- Stone bridges are quick to cross but block boats.
- Transport jetties work in pairs, carry a few people at a time, are slow, and leave the river open.

## 9. Building costs

All from [SN], in denarii. The manual gives no building prices.

**Infrastructure**

| Building | Cost | Building | Cost |
|---|---|---|---|
| Town Center | 50 | Aqueduct | 25 (per section) |
| Shack | 1 | Cistern | 1000 |
| Small insula | 20 | Stone bridge | 25 (rises with length) |
| Warehouse | 50 | Transport jetty | 50 |
| Granary | 50 | Stone camp | 50 |
| Road | 4 per tile | Wood camp | 50 |
| Well | 50 | Iron mine | 750 |
| | | Marble quarry | 1000 |

**Farms and fishing:** every farm and the fishing jetty 50; small boatyard 400.

**Commerce**

| Cost | Buildings |
|---|---|
| 100 | Carpenter, winery, butcher, bakery, fruit stand, fishmonger, date stand, goose shop, tunic shop, olive press, tailor |
| 200 | Mill |
| 300 | Cabinet maker, barber, glass blower, dressmaker, flower shop |

**Entertainment**

| Building | Cost | Building | Cost |
|---|---|---|---|
| Taverna | 350 | Small amphitheatre | 750 |
| Musician school | 100 | Large amphitheatre | 3000 |
| Piazza | 50 | Each animal station (6 types) | 250 |
| Actor school | 200 | Horse trainer | 200 |
| Theatre | 500 | Chariot maker | 500 |
| Each gladiator school (3 types) | 250 | Charioteer school | 500 |
| | | Circus | 5000 |

**Services**

| Building | Cost | Building | Cost |
|---|---|---|---|
| Street cleaner | 50 | Small temple (Mercury, Diana, Mithras) | 250 |
| Doctor's office | 100 | Large temple (Jupiter, Mars, Venus) | 750 |
| Hospital | 500 | Trade market | 250 |
| Grammaticus | 300 | Trade dock | 500 |
| Library | 750 | Large boatyard | 200 |
| Bathhouse | 300 | Slave station | 400 |
| Spa | 600 | Senate | 5000 |

**Security**

| Building | Cost | Building | Cost |
|---|---|---|---|
| Fort | 1000 | Fire watch | 200 |
| Sword maker | 500 | Stone wall | 8 (per section) |
| Javelin maker | 300 | Stone tower | 400 |
| Watch tower | 200 | City gate | 100 |

**Beautification**

| Item | Cost | Item | Cost |
|---|---|---|---|
| Small bush | 25 | Water garden | 150 |
| Large bush | 40 | Fountain | 250 |
| Small tree | 40 | Grand fountain | 500 |
| Large tree | 70 | Small statue | 50 |
| Tiny garden | 50 | Medium statue | 50 |
| Small garden | 70 | Large statue | 100 |
| Medium garden | 90 | Small column | 100 |
| Large garden | 120 | Small obelisk | 100 |
| Grand garden | 150 | Large obelisk | 300 |
| | | Arch | 300 |
| | | Triumphal arch | 500 |

Outside the campaign, some buildings also need materials: aqueducts and bridges take stone, and statues appear to take marble. [FAQ][M]

## 10. Entertainment and arenas

| Type | Requires | Effect on the resident's need |
|---|---|---|
| Taverna | Nothing else | Weakest; wears off fast |
| Music | Musician school + piazza (about one school each) | Low |
| Plays | Actor school (2 actors) + theatre | Medium; lasts longer |
| Arena | Venue + a gladiator school (2 gladiators each), or animal stations | Large |
| Races | Circus + two trained chariot teams | Large |

**Who can appear where** [M]

| Fighter | Small amphitheatre | Large amphitheatre | Coliseum |
|---|---|---|---|
| Murmillo, Thracian, Retiarius | Yes | Yes | Yes |
| Crocodile, ostrich | No | Yes | Yes |
| Lion | No | Yes* | Yes |
| Leopard | No | No* | Yes |
| Giraffe, elephant | No | No | Yes |

**Valid match-ups** [M]
- Gladiator v any gladiator: all arenas
- Gladiator v crocodile: large amphitheatre, Coliseum
- Gladiator v lion: Coliseum
- Gladiator v leopard: Coliseum*
- Lion or leopard v elephant or giraffe: Coliseum
- Ostrich v ostrich: large amphitheatre, Coliseum

\* The manual contradicts itself on lions and leopards in the large amphitheatre.

## 11. Research tree

One tech at a time, paid in denarii and months. 72 techs in six trees. Cost, time and prerequisites are from the manual; the last column shows [SN]'s cost, which often differs.

**Alphabet**

| Tech | Requires | Cost | Months | Effect | SN cost |
|---|---|---|---|---|---|
| Alphabet | – | 250 | 12 | Research 10% faster | 100 |
| Medicine | Alphabet | 250 | 12 | Doctors work faster | 250 |
| Surgery | Medicine | 250 | 12 | Hospitals work faster | 250 |
| Anaesthetics | Medicine | 750 | 24 | +5 civic services | 750 |
| Basic Education | Alphabet | 500 | 12 | Research 20% faster | 250 |
| Books | Basic Education | 500 | 24 | Schools and libraries hold up to 8 | 500 |
| Plays | Books | 750 | 24 | +5 entertainment | 750 |
| Poetry | Plays | 1000 | 36 | Unlocks Great Library | 1000 |
| Further Education | Basic Education | 750 | 12 | Research 30% faster | 500 |
| Musical Education | Further Education | 750 | 24 | +5 entertainment | 750 |

**Mysticism**

| Tech | Requires | Cost | Months | Effect | SN cost |
|---|---|---|---|---|---|
| Mysticism | – | 100 | 8 | +10 happiness, temporary | 25 |
| Religion | Mysticism | 500 | 24 | Faster temple visits | 250 |
| Marriage | Religion | 500 | 24 | +1 happiness, permanent | 500 |
| Divination | Marriage | 1000 | 36 | Unlocks Pantheon | 1000 |
| Ceremonial Burial | Religion | 750 | 24 | +5 religion | 750 |
| Philosophy | Mysticism | 200 | 8 | +10 happiness, temporary | 50 |
| Code of Laws | Philosophy | 300 | 24 | +1 happiness, permanent | 300 |
| Collective Government | Code of Laws | 500 | 24 | +5 civic services | 500 |
| Republic | Collective Government | 500 | 36 | +1 happiness, permanent | 500 |
| Civil Services | Code of Laws | 500 | 40 | +5 civic services | 500 |
| Imperial Rule | Civil Services | 1000 | 30 | Unlocks Trajan's Column | 1000 |

**Mathematics**

| Tech | Requires | Cost | Months | Effect | SN cost |
|---|---|---|---|---|---|
| Mathematics | – | 500 | 24 | Tax +10% | 100 |
| Engineering | Mathematics | 500 | 24 | Smooth roads, 10% faster | 250 |
| Surveying | Engineering | 500 | 36 | Building costs −10% | 500 |
| Architecture | Surveying | 1000 | 36 | Unlocks Coliseum | 1000 |
| The Wheel | Engineering | 500 | 24 | Highways, 20% faster | 500 |
| Chariots | The Wheel | 250 | 12 | Teams train 100% faster | 250 |
| Public Spectacles | Chariots | 1000 | 36 | Unlocks Circus Maximus | 1000 |
| Sanitation | Engineering | 500 | 12 | Better street cleaners | 100 |
| Hypocaust | Sanitation | 250 | 12 | Baths and spas work faster | 250 |
| The Razor | Sanitation | 250 | 12 | Barber need cut to 50% | 250 |
| Masonry | Engineering | 500 | 12 | Free piazzas | 50 |
| Mosaic Working | Masonry | 500 | 30 | Free aqueducts and cisterns | 500 |
| Concrete | Mosaic Working | 250 | 12 | Free roads | 250 |
| Coinage | Mathematics | 500 | 36 | Tax +20% | 200 |
| Banking | Coinage | 500 | 48 | Tax +30% | 300 |
| Free Enterprise | Coinage | 500 | 24 | Trade income +10% | 500 |

**Animal Husbandry**

| Tech | Requires | Cost | Months | Effect | SN cost |
|---|---|---|---|---|---|
| Animal Husbandry | – | 250 | 12 | Butchers yield 50% more | 250 |
| Agriculture | Animal Husbandry | 250 | 18 | Farms +10% | 250 |
| Plough | Agriculture | 500 | 24 | Farms +20% | 250 |
| Irrigation | Plough | 500 | 24 | Farms +30% | 250 |
| Winemaking | Agriculture | 500 | 12 | Wine +30% | 250 |
| Baking | Agriculture | 500 | 12 | Bread +30% | 250 |
| Weaving | Agriculture | 500 | 18 | Tunics +100% | 250 |
| Dressmaking | Weaving | 750 | 12 | Dress need halved | 100 |
| Gardening | Agriculture? | 200 | 36 | Gardens grow twice as fast (SN: free gardens) | 500 |
| Floristry | Gardening | 200 | 12 | Flower need halved | 100 |

**Exploration**

| Tech | Requires | Cost | Months | Effect | SN cost |
|---|---|---|---|---|---|
| Exploration | – | 100 | 8 | +10 empire points | 100 |
| Fishing | Exploration | 250 | 12 | Fish +10% | 100 |
| Salting Process | Fishing | 500 | 24 | Fish +30% | 200 |
| Sundial | Exploration | 250 | 24 | Trade routes −25% | 100 |
| Astronomy | Sundial | 250 | 24 | Land trade 50% faster | 250 |
| Cartography | Astronomy | 250 | 24 | Trade routes −50% | 100 |
| Rope Making | Sundial | 500 | 12 | Ships load 100% faster | 250 |
| Ship's Keel | Rope Making | 500 | 24 | Ships 50% faster | 250 |
| Double Skinned Hull | Ship's Keel | 500 | 24 | Ships 100% faster | 250 |
| The Anchor | Rope Making | 1000 | 30 | Unlocks Great Lighthouse | 1000 |

**Tool Making**

| Tech | Requires | Cost | Months | Effect | SN cost |
|---|---|---|---|---|---|
| Tool Making | – | 200 | 12 | Wood +20% | 200 |
| Mining | Tool Making | 300 | 18 | Stone +20% | 200 |
| Iron Working | Mining | 400 | 24 | Iron +20% | 300 |
| Charcoal | Iron Working | 500 | 24 | Weapon workshops +100% | 300 |
| Bronze Working | Mining | 1000 | 18 | Soldiers +25% in combat | 500 |
| Lead Working | Bronze Working | 250 | 24 | City-wide cistern cover | 750 |
| Quarrying | Mining | 500 | 24 | Stone +30% (SN: +20%) | 200 |
| Marble Working | Quarrying | 500 | 18 | Marble +20% | 300 |
| Fine Art | Marble Working | 1000 | 24 | Unlocks Obelisk | 1000 |
| Forestry | Tool Making | 500 | 18 | Wood +30% (SN: +20%) | 100 |
| Carpentry | Forestry | 500 | 24 | Beds +100% | 250 |
| Cabinet Making | Carpentry | 250 | 30 | Recliners +100% | 250 |
| Pottery | Forestry | 200 | 8 | Well-water need halved | 200 |
| Terracotta | Pottery | 200 | 24 | Temples −50% cost | 200 |
| Glassworking | Pottery | 250 | 12 | Glassware need halved | 100 |

For wood, stone and farms the manual describes later techs as raising the bonus *to* the new figure ("up to 30%"), so they appear to replace the earlier bonus rather than stack.

## 12. Wonders

The only buildings that take time to build. A blueprint is placed, then dedicated workers carry stone from the warehouse. One of each per city. [M][SN]

| Wonder | Tech | Cost (d) | Stone | Effect |
|---|---|---|---|---|
| Great Lighthouse | The Anchor | 500 | ? | Civic services + splendor |
| Great Library | Poetry | 1000 | 50 | Civic services |
| Pantheon | Divination | 2500 | 100 | Religion, large |
| Trajan's Column | Imperial Rule | 1000 | 30 | Splendor + permanent happiness |
| Obelisk | Fine Art | 900 | 30 | Splendor, large |
| Coliseum | Architecture | 7200 | 100 | Entertainment; hosts every arena show |
| Circus Maximus | Public Spectacles | 9000 | 150 | Entertainment, large; hosts races |

Owning all seven reportedly offsets the unhappiness from long working hours.

## 13. Empire map, trade and Senate

**Cities:** Roman cities (route already open), neutral cities (pay to open a route), and enemy cities or staging areas (no trade; may attack). [M]

**Trade**
- Each city buys and sells a fixed list at fixed prices.
- Land routes need a trade market (mule train). Sea routes need a trade dock plus a ship from a large boatyard, which needs wood.
- Each market or dock handles **one good at a time**, 1–100 units per trip. 0 stops trading.
- A road speeds up land trade. Moving its waypoints can make it cheaper but slower.
- Routes can jam when bridges, shallow water or walls without gates are in the way.
- Prices seen in the campaign: wheat 8, stone 10, meat 6, olives 6–12, wood 6–12, wine 20, togas 20, geese 20, glassware 20, fruit 12, linen 4, flowers 10, iron 30–60, marble 40, javelins 10, swords 40.

**Empire points** come from opening routes, building trade roads, capturing enemy cities, meeting Senate requests and researching Exploration (+10). They are lost only by failing requests, and do not affect happiness. [FAQ]

**Senate requests** ask for a quantity of a good within a number of months, for a stated gain or loss of points. Goods leave storage at once when dispatched from the report. Example: 80 wheat in 48 months, +5/−10. [M][FAQ]

## 14. Military

- Maximum three forts per city; each houses one legion of three cohorts, 25 soldiers per cohort. [M]
- A new fort comes with a legate and three centurions. If one dies, a soldier is promoted. [M]
- Each cohort is set to one type:

| Unit | Weapon | Role |
|---|---|---|
| Legionary | Sword (iron) | Strong melee, well armoured, slow |
| Velite | Javelin (wood) | Ranged, light, fast, weak up close; suits towers |

- Troops appear and are replaced automatically while the right weapons are in a warehouse. One weapon makes one soldier. [M][W]
- **In the city:** move whole cohorts directly. *Line* formation is for attack; *turtle* is static and resists missiles. Troops do **not** defend by themselves, and do not deal with rioters or animals. [M][P]
- **On the empire map:** send legions to intercept armies or attack cities. Battles resolve automatically on numbers and quality. Staging areas cannot be captured. [M]
- Three enemy peoples: Egyptians (camels), Carthaginians (elephants), Germanic tribes (archers, swordsmen, axemen).
- Walls, towers and gates delay attackers. Walls need gates or trade and movement stop.
- Tip: intercept outside the city, then return to refill after about two fights. A full legion can beat two enemy groups. [GO]

## 15. Hazards

| Hazard | Cause | Response |
|---|---|---|
| Fire | A risk bar fills over time; faster for some (bakeries), never for others (wells) | Fire watch lowers risk in range and fights fires; nearby wells help |
| Bush fire | Scripted or random, any difficulty | Fire watch |
| Riot | A risk bar on houses; highest for shacks, none for the best houses; rises with population | Watch tower. Shacks still climb in range, only slower |
| Wild animals | Come from forests on some maps | Watch tower |
| Earthquake | Random in some regions | None; rebuild. Rubble shows what stood there |
| Invasion | Military missions | Legions, walls |

Fires and riots happen **only on hard**, apart from mission-scripted ones. [P] Riot risk depends on the house, not on city happiness. [FAQ]

## 16. Campaign

The player rises from engineer to emperor. A military branch opens after Tarentum. Loans are per loan, easy/medium/hard. All from [FAQ].

**Peaceful branch**

| City | Start (d) | Loans | Mission goals |
|---|---|---|---|
| Lavinium | 5000 | 2 × 20k/5k/1250 | **1:** 10 stone. **2:** 50 meat, 30 stone. **3:** 5 large huts, 50 stone; wild animals |
| Capena | 3000 | 2 × 20k/5k/1250 | **1:** 10 olive oil, 5 small hovels. **2:** 3 weddings, 5 medium hovels; bush fires |
| Tarentum | 7000 | 2 × 12k/3k/750 | **1:** sell 60 wine and 50 stone, 6 large hovels. **2:** 12 baths taken, 8 small insulae |
| Massilia | 9000 | 2 × 12k/3k/750 | **1:** 20,000 d, 50 empire points. **2:** civ rating 30, 10 large insulae |
| Creta | 4000 | 2 × 12k/3k/750 | **1:** population 10,000, 3 small domus. **2:** population 15,000, rating 55, 5 medium domus; earthquakes |
| Ctesiphon | 4000 | 2 × 8k/2k/500 | **1:** population 8,000, 8 small hovels within 140 months. **2:** 4 chariot races, rating 70, 200 wheat |
| Londinium | 4000 | 2? × 8k/2k/500 | Population 20,000, rating 95, 5 palaces |

**Military branch**

| City | Start (d) | Loans | Goals | Threat |
|---|---|---|---|---|
| Cyrene | 4000 | 3 × 8k/2k/500 | Population 6,000, 5 small insulae | One small Egyptian outpost; swords only |
| Mediolanum | 6000 | 2 × 6k/1500/375 | Rating 40, population 8,000, 2 small domus | Carthaginian rally point; no javelins |
| Saguntum | 8000 | 2 × 8k/2k/500 | 25,000 d | Large garrison; no local iron, poor soil |
| Pelusium | 10000 | 2? × 12k/3k/750 | 300 wheat | Two Egyptian rally points attacking together; no olives |
| Colonia 1 | 6000 | 2 × 4k/1k/250 | Population 8,000, capture 2 enemy cities | Two Germanic garrisons; no wheat |
| Colonia 2 | – | – | Population 15,000, rating 80, 2 palaces | Three more outposts |

Pattern worth noting: each mission introduces one or two new house levels, plus the systems needed to reach them.

## 17. Single missions

| Type | Missions |
|---|---|
| Free build | Open Fields (Britannia), Jewel in the Sea (Mediterranean island), City on the Hill (Macedonia) |
| Military service | Constantinople, Blood in the Nile, War with Carthage |
| Imperial service | For the Empire, In the Mountains, Olive Groves, Edge of the World, A New Circus |

The game also has a scenario editor and the Civilopedia, an encyclopedia of Roman life. Wikipedia counts 34 missions and 27 maps.

## 18. Interface and controls

**Top bar:** menu, civilization rating, denarii, research progress, population, happiness, reports, empire map.
**Left bar:** Infrastructure, Farms & Fishing, Commerce, Entertainment, Services, Security, Beautification, Delete.
**Reports:** civilization, happiness, finances, population, families, Senate requests, military.
**Objectives:** circles at the top left whose outer ring fills with progress.
**Selecting things:** a citizen shows green (home), red (work) and blue (destination) arrows; a house shows its range and needs; a shop shows its pickup radius.

| Key | Action | Key | Action |
|---|---|---|---|
| P | Pause | 1 | Road |
| WASD / arrows | Scroll | 2 | Shack |
| R, F / wheel | Zoom | 3 | Well |
| Q, E / middle drag | Rotate map | 4 | Butcher |
| R / wheel while placing | Rotate building | 5 | Tunic shop |
| Numpad + / − | Speed | 6 | Warehouse |
| Alt+F | Toggle panel | 7 | Granary |
| Esc | Menu | 8 | Watch tower |
| | | 9 | Fire watch |
| | | 0 | Delete |

## 19. Conflicts and gaps

**Sources disagree**
- **Research costs:** the manual and Stronghold Nation differ on many techs. Manuals are often printed before final balancing, so check in-game.
- **Palace needs:** 32 (manual) or 28 (FAQ).
- **Gardening:** faster growth (manual) or free gardens (Stronghold Nation).
- **Glassworking, Dressmaking, Floristry:** halve demand (manual) or raise output (wiki).
- **Large amphitheatre:** lion and leopard rules (section 10).
- **Jetty capacity:** 3 (wiki) or 4 (FAQ).

**Not found in any source**
- Happiness value and cost of each wage, ration and work-time step
- Production rates, storage capacities and need decay times
- Exact ranges and most building footprints
- Workers for most shops and services
- Formula for Rome's expected civilization rating
- Unit health, damage and speed
- Stone cost of the Great Lighthouse
- Goals of the single missions

These need measuring in a running copy of the game.

## 20. Sources

- [Official manual (PDF)](http://wizzywizzyweb.gmgcdn.com/media/products/civcity-rome/manual/civcity-rome_manual.pdf)
- [Stronghold Nation: buildings](https://www.stronghold-nation.com/article/89-buildings-civcity-rome) and [research tree](https://www.stronghold-nation.com/article/155-research-tree)
- [General FAQ v0.70 by deadgreg (T. Gregory Drummond)](https://www.cyberly.org/game-cheats/pc-walkthroughs/civcity-rome-general-faq.html)
- [1.1 patch FAQ on Steam](https://steamcommunity.com/app/3980/discussions/0/3824162576332691990)
- [Player tips on Steam](https://steamcommunity.com/app/3980/discussions/0/594820656463612434)
- [Civilization Wiki: buildings](https://civilization.fandom.com/wiki/CivCity:_Rome/Buildings) and [units](https://civilization.fandom.com/wiki/CivCity:_Rome/Units)
- [GRY-OnLine guide (Polish)](https://www.gry-online.pl/poradniki/civcity-rome/)
- [Gaming the Past: the happiness metric](https://gamingthepast.net/2010/12/16/the-happiness-metric-in-civcityrome-and-the-critique-of-simulation-games-2/)
- [Cheatbook: wonders and work time](https://www.cheatbook.de/files/civctyrome.htm)
- [Wikipedia](https://en.wikipedia.org/wiki/CivCity:_Rome)
