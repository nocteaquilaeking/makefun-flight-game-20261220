// EMBER CANYON POST — catalogue: contracts, airframes, refits, fronts, parts, feats.
// One job: the countable depth of the season, as plain data the sim and screens share.

export const PARTS = [
  { id: 'prop',   name: 'Propeller',  hurts: 'thrust fades' },
  { id: 'engine', name: 'Engine',     hurts: 'power + fuel burn' },
  { id: 'upper',  name: 'Upper Wing', hurts: 'roll goes lazy' },
  { id: 'lower',  name: 'Lower Wing', hurts: 'lift bleeds off' },
  { id: 'tail',   name: 'Tailplane',  hurts: 'pitch wanders' },
  { id: 'gear',   name: 'Landing Gear', hurts: 'touchdown grade' },
  { id: 'rack',   name: 'Mail Rack',  hurts: 'drop accuracy' },
];

// 14 named mail contracts down the canyon. route nm, payload kg, wind kt cross,
// gates = glowing rings to thread, drop = mail target, front = dust front index or -1.
export const CONTRACTS = [
  { name: 'First Light to Coyote Wells', route: 9,  payload: 60,  wind: 4,  gates: 3, thermals: 2, front: -1, pay: 40,  note: 'Gentle dawn hop. Learn the thermals.' },
  { name: 'Ribbon River Letters',        route: 11, payload: 80,  wind: 6,  gates: 4, thermals: 2, front: -1, pay: 55,  note: 'Follow the river ribbon, drop at the ford.' },
  { name: 'Sister Mesas Parcel Run',     route: 12, payload: 95,  wind: 8,  gates: 4, thermals: 3, front: -1, pay: 70,  note: 'Two mesa strips, one narrow saddle.' },
  { name: 'The Ochre Wall',              route: 13, payload: 90,  wind: 9,  gates: 5, thermals: 3, front: 0,  pay: 95,  note: 'First dust. Push through or swing wide.' },
  { name: 'Vulture Thermal School',      route: 12, payload: 50,  wind: 5,  gates: 4, thermals: 5, front: -1, pay: 80,  note: 'Surf every column; arrive with fuel to spare.' },
  { name: 'Copper Town Pay Packets',     route: 15, payload: 130, wind: 10, gates: 5, thermals: 3, front: -1, pay: 120, note: 'Heavy sacks, short strip, miners waiting.' },
  { name: 'Shear at Red Notch',          route: 14, payload: 100, wind: 14, gates: 5, thermals: 2, front: -1, pay: 125, note: 'Crosswind shear funnels through the notch.' },
  { name: 'The Long Amber Reach',        route: 18, payload: 110, wind: 8,  gates: 6, thermals: 4, front: 1,  pay: 160, note: 'Fuel planner earns its keep out here.' },
  { name: 'Widowmaker Bend',             route: 15, payload: 105, wind: 12, gates: 6, thermals: 3, front: -1, pay: 155, note: 'Tight rings hugging the canyon wall.' },
  { name: 'Stormglass Flats',            route: 16, payload: 120, wind: 11, gates: 5, thermals: 3, front: 2,  pay: 180, note: 'A rolling wall of dust over the flats.' },
  { name: 'Night Mail, Dawn Landing',    route: 17, payload: 95,  wind: 7,  gates: 6, thermals: 4, front: -1, pay: 175, note: 'Beacon strip on the far mesa. Fly the lights.' },
  { name: 'The Furnace Run',             route: 18, payload: 140, wind: 13, gates: 6, thermals: 5, front: 3,  pay: 230, note: 'Hottest thermals, heaviest load, worst dust.' },
  { name: 'Four Corners Circuit',        route: 20, payload: 125, wind: 12, gates: 7, thermals: 5, front: 1,  pay: 260, note: 'Every trick the canyon knows, in one sortie.' },
  { name: 'Ember Crown Finale',          route: 22, payload: 150, wind: 15, gates: 8, thermals: 6, front: 3,  pay: 340, note: 'The season crown. Bring her home graded S.' },
];

// 4 airframes. cruise kt, climb ft/min, tank gal, maxPayload kg, stall kt, tough 0..1, colour.
export const AIRFRAMES = [
  { name: 'Kestrel Pup',   cruise: 82,  climb: 620, tank: 34, maxPayload: 110, stall: 46, tough: 0.45, color: '#c63a2e', trim: '#f3d9a4', blurb: 'Nimble, forgiving stall.' },
  { name: 'Ember Mule',    cruise: 88,  climb: 540, tank: 46, maxPayload: 170, stall: 52, tough: 0.7,  color: '#b85c1e', trim: '#ffe9bd', blurb: 'Hauls anything, climbs slow.' },
  { name: 'Dawn Dart',     cruise: 104, climb: 780, tank: 38, maxPayload: 120, stall: 58, tough: 0.4,  color: '#274b73', trim: '#ffd166', blurb: 'Fast scout, hot landings.' },
  { name: 'Canyon Matriarch', cruise: 94, climb: 660, tank: 54, maxPayload: 155, stall: 50, tough: 0.85, color: '#5d2a4a', trim: '#f6c177', blurb: 'Shrugs off dust and shear.' },
];

// 21 refits, one chosen between contracts. mods feed the sim directly.
export const REFITS = [
  { name: 'Polished Prop',        desc: '+6 kt cruise',            mods: { cruise: 6 } },
  { name: 'Long-Range Tank',      desc: '+10 gal fuel',           mods: { tank: 10 } },
  { name: 'Feathered Rigging',    desc: 'stall 4 kt slower',       mods: { stall: -4 } },
  { name: 'Reinforced Gear',      desc: 'touchdowns grade kinder', mods: { gear: 0.35 } },
  { name: 'Dust Filters',         desc: 'dust damage halved',      mods: { dust: 0.5 } },
  { name: 'Thermal Charts',       desc: 'thermals lift 30% more',  mods: { thermal: 1.3 } },
  { name: 'Light Mail Rack',      desc: '+25 kg payload',          mods: { payload: 25 } },
  { name: 'High-Compression Heads', desc: '+120 ft/min climb',    mods: { climb: 120 } },
  { name: 'Slick Dope Finish',    desc: 'fuel burn -12%',          mods: { burn: 0.88 } },
  { name: 'Winglet Tips',         desc: 'roll answers faster',     mods: { roll: 1.3 } },
  { name: 'Trim Tabs',            desc: 'pitch holds steady',      mods: { pitch: 1.3 } },
  { name: 'Armoured Belly',       desc: 'all damage -25%',         mods: { tough: 0.25 } },
  { name: 'Drop Sight',           desc: 'mail drops land truer',   mods: { drop: 1.5 } },
  { name: 'Beacon Lamps',         desc: 'strip seen from afar',    mods: { beacon: 1 } },
  { name: 'Spare Magneto',        desc: 'engine damage capped',    mods: { engineCap: 0.5 } },
  { name: 'Canvas Patch Kit',     desc: 'wings mend 20% nightly',  mods: { mend: 0.2 } },
  { name: 'Aux Oil Cooler',       desc: 'full throttle runs cool', mods: { cool: 1 } },
  { name: 'Compass Rose',         desc: 'crosswind drift -30%',    mods: { drift: 0.7 } },
  { name: 'Featherweight Sacks',  desc: 'payload feels 15 kg less', mods: { light: 15 } },
  { name: 'Ridge Runner Skis',    desc: 'rough strips grade kinder', mods: { gear: 0.2, tough: 0.1 } },
  { name: 'Ember Crown Livery',   desc: 'season pride: +10% pay',  mods: { pay: 1.1 } },
];

// 4 dust fronts: the push-or-divert decision. severity scales turbulence + damage,
// divertNm is the extra distance around the open flank.
export const DUST_FRONTS = [
  { name: 'Ochre Veil',    severity: 0.5, divertNm: 1.6, note: 'Thin veil. Pushing through is cheap.' },
  { name: 'Amber Wall',    severity: 0.8, divertNm: 2.4, note: 'Solid wall, open flank to the east.' },
  { name: 'Stormglass Roll', severity: 1.1, divertNm: 3.1, note: 'Rolling dust. Divert unless fuel is tight.' },
  { name: 'The Furnace',   severity: 1.45, divertNm: 3.8, note: 'Grit that eats props. Respect it.' },
];

// 24 feats for the season log.
export const FEATS = [
  'First Ring Threaded', 'Three Rings Clean', 'All Rings, One Sortie', 'Thermal Surfer (10s)',
  'Thermal Master (30s)', 'Bullseye Mail Drop', 'Mail Delivered', 'Feather Touchdown',
  'S-Grade Landing', 'A-Grade Landing', 'Dust Pusher', 'Wise Divert',
  'Fuel Miser (half tank home)', 'Heavy Hauler (130 kg+)', 'Stall Recovered', 'Shear Rider',
  'No Damage Sortie', 'Contract Paid', 'Five Contracts Done', 'Ten Contracts Done',
  'Season Complete', 'Dawn Dart Sprint', 'Matriarch Unbowed', 'Ember Crown S',
];

export const GRADE_POINTS = { S: 100, A: 85, B: 70, C: 55, D: 40, F: 10 };
