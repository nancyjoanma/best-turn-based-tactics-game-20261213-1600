// Emberline Wardens — static data: terrain, classes, enemy types, campaign maps.
// Terrain chars: . causeway, ~ floodwater (cost 2), r reeds (cover), k kiln steps (high ground),
// # furnace blocker, s slag (hazard). Grid is always 12 x 9.
export const COLS = 12;
export const ROWS = 9;
export const CELL = 64;

export const TERRAIN = {
  '.': { name: 'Causeway', cost: 1 },
  '~': { name: 'Floodwater', cost: 2 },
  r: { name: 'Reed cover', cost: 1, cover: 2 },
  k: { name: 'Kiln steps', cost: 1, high: true },
  '#': { name: 'Furnace', cost: Infinity, blocker: true },
  s: { name: 'Slag', cost: 1, hazard: 3 },
};

export const CLASSES = {
  pike: {
    cls: 'Lantern Pike', name: 'Mira', hp: 30, move: 4, range: 2, dmg: 9, speed: 8,
    color: '#ffd166', dark: '#8a5a12',
    ability: 'Lantern Sweep', abilityText: 'Sweep: 7 damage to every adjacent automaton. Cooldown 3.',
    blurb: 'Melee reach 2. Holds the line where the causeway narrows.',
  },
  bow: {
    cls: 'Glassbow Archer', name: 'Tobin', hp: 22, move: 4, range: 4, dmg: 8, speed: 10,
    color: '#7fd4c1', dark: '#1d5c4d',
    ability: 'Piercing Shard', abilityText: 'Shard: 13 damage at range 5, ignores reed cover. Cooldown 3.',
    blurb: 'Range 4. Kiln steps add +1 range and +2 damage.',
  },
  medic: {
    cls: 'Tide Medic', name: 'Sella', hp: 24, move: 4, range: 3, dmg: 5, speed: 9,
    color: '#a8e6ff', dark: '#27607e',
    ability: 'Tide Mend', abilityText: 'Mend: heal an ally for 14 at range 3. Cooldown 2. Basic action heals 8 or stings for 5.',
    blurb: 'Heals allies at range 3; can sting automatons when nobody is hurt.',
  },
  sapper: {
    cls: 'Ember Sapper', name: 'Joss', hp: 24, move: 3, range: 3, dmg: 7, speed: 6,
    color: '#ff9a3c', dark: '#7e3c10',
    ability: 'Ember Lob', abilityText: 'Lob: 8 damage in a 3x3 blast at range 3. Cooldown 3. Mind friendly fire.',
    blurb: 'Short legs, loud pockets. Blasts clustered rust.',
  },
};

export const ENEMY_TYPES = {
  husk: { cls: 'Rust Husk', hp: 20, move: 3, range: 1, dmg: 7, speed: 5, color: '#c96f4a', dark: '#5e2c18' },
  spitter: { cls: 'Rivet Spitter', hp: 16, move: 3, range: 3, dmg: 6, speed: 7, color: '#b08968', dark: '#54402c' },
  brute: { cls: 'Boiler Brute', hp: 36, move: 2, range: 1, dmg: 12, speed: 3, color: '#9d4a3a', dark: '#471d14' },
  skitter: { cls: 'Slag Skitter', hp: 14, move: 5, range: 1, dmg: 6, speed: 11, color: '#d9a441', dark: '#6b4a12' },
};

// Three campaign maps. Player spawns on the west causeway; six automatons hold the east.
// Each map ends: clear every automaton to advance. The campaign ends after map 3.
export const MAPS = [
  {
    title: 'The Flooded Causeway',
    objective: 'Defeat all 6 rust automatons holding the causeway.',
    grid: [
      '..r...~~..r.',
      '.k..#..~~...',
      '....#..r..k.',
      '..r....s....',
      '.....##..r..',
      '..k....s....',
      '....r..#..k.',
      '.r....~~..#.',
      '..k...~~.r..',
    ],
    players: [['pike', 1, 4], ['bow', 0, 2], ['medic', 0, 6], ['sapper', 1, 6]],
    enemies: [['husk', 9, 3], ['husk', 10, 5], ['spitter', 11, 2], ['spitter', 10, 7], ['skitter', 8, 4], ['brute', 11, 4]],
  },
  {
    title: 'Kiln Yard',
    objective: 'Take the kiln steps and break the boiler guard — 6 automatons.',
    grid: [
      '.kk..#....r.',
      '.kk..#..s...',
      '..r....s..k.',
      '....##......',
      '.r....~~..#.',
      '....##..~~..',
      '..s....r..k.',
      '.k..#....s..',
      '.kk..#..r...',
    ],
    players: [['pike', 2, 4], ['bow', 0, 1], ['medic', 0, 7], ['sapper', 2, 6]],
    enemies: [['brute', 9, 4], ['husk', 8, 2], ['husk', 8, 6], ['spitter', 11, 1], ['spitter', 11, 7], ['skitter', 7, 4]],
  },
  {
    title: 'The Glass Heart',
    objective: 'The last furnace-heart guard: 6 automatons, one brute at the core.',
    grid: [
      '..r..s...r..',
      '.k...#...k..',
      '....r.r.....',
      '..#..s..#...',
      '.r...kk...r.',
      '..#..s..#...',
      '.....r.r....',
      '.k...#...k..',
      '..r..s...r..',
    ],
    players: [['pike', 1, 4], ['bow', 0, 3], ['medic', 0, 5], ['sapper', 1, 6]],
    enemies: [['brute', 10, 4], ['husk', 8, 3], ['husk', 8, 5], ['spitter', 11, 2], ['spitter', 11, 6], ['skitter', 7, 4]],
  },
];
