// Deterministic screenshot scenes: ?shot=cover|ranges|battle|victory&seed=7
// Each scene sets up real game state (positions, HP, log, effects) and freezes AI/overlay flow.
export function applyShot(state, name) {
  state.shotMode = name;
  const byKind = (kind) => state.units.find((u) => u.kind === kind);
  const enemies = state.units.filter((u) => u.side === 'enemy');

  if (name === 'cover') {
    state.screen = 'title';
    state.selected = byKind('pike');
    state.refreshRanges();
    return;
  }
  if (name === 'ranges') {
    state.screen = 'play';
    // Advance initiative to Mira the Lantern Pike and step her to the causeway centre,
    // so her blue move range and red reach-2 attack range are both visible.
    const pike = byKind('pike');
    pike.x = 4; pike.y = 4;
    byKind('bow').x = 3; byKind('bow').y = 2;
    byKind('medic').x = 2; byKind('medic').y = 6;
    byKind('sapper').x = 3; byKind('sapper').y = 5;
    state.setActive(pike);
    state.cursor = { x: 4, y: 4 };
    state.log.unshift('Mira the Lantern Pike is active — blue tiles are moves, red tiles are her reach.');
    state.refreshRanges();
    return;
  }
  if (name === 'battle') {
    state.screen = 'play';
    state.round = 3;
    const pike = byKind('pike'); pike.x = 6; pike.y = 4; pike.hp = 21;
    const bow = byKind('bow'); bow.x = 4; bow.y = 2; bow.hp = 22;
    const medic = byKind('medic'); medic.x = 4; medic.y = 6; medic.hp = 18;
    const sapper = byKind('sapper'); sapper.x = 5; sapper.y = 5; sapper.hp = 24;
    const spots = [[8, 3, 12], [9, 5, 20], [10, 2, 9], [9, 7, 16], [7, 4, 6], [10, 4, 27]];
    enemies.forEach((e, i) => { e.x = spots[i][0]; e.y = spots[i][1]; e.hp = spots[i][2]; });
    state.setActive(sapper);
    state.abilityArmed = true;
    state.hover = { x: 8, y: 4 };
    state.effects = [
      { x: 8, y: 4, r: 52, color: '#ff9a3c' },
      { x: 7, y: 4, r: 30, color: '#ffd166' },
      { x: 6, y: 4, r: 26, color: '#a8e6ff' },
    ];
    state.floaters = [
      { x: 7, y: 4, text: '-8', color: '#ffd166', rise: 6 },
      { x: 8, y: 3, text: '-8', color: '#ff9a3c', rise: 14 },
      { x: 6, y: 4, text: '+8', color: '#7dffb0', rise: 10 },
    ];
    state.score = 340;
    state.log = [
      'Joss lobs an Ember Lob — blast catches 3 automatons!',
      'Sella mends Mira for 8 HP.',
      'Tobin pierces the Rivet Spitter for 11.',
      'Rust Husk claws Mira for 7 (reed cover -2).',
    ];
    state.cursor = { x: 8, y: 4 };
    state.refreshRanges();
    return;
  }
  if (name === 'victory') {
    state.screen = 'victory';
    state.round = 6;
    state.score = 920;
    const pike = byKind('pike'); pike.x = 8; pike.y = 4; pike.hp = 19;
    const bow = byKind('bow'); bow.x = 6; bow.y = 2; bow.hp = 22;
    const medic = byKind('medic'); medic.x = 6; medic.y = 6; medic.hp = 24;
    const sapper = byKind('sapper'); sapper.x = 7; sapper.y = 5; sapper.hp = 15;
    enemies.forEach((e) => { e.alive = false; e.hp = 0; });
    state.setActive(pike);
    state.effects = [{ x: 8, y: 4, r: 44, color: '#ffd166' }];
    state.floaters = [{ x: 8, y: 4, text: 'CLEAR!', color: '#ffd166', rise: 8 }];
    state.cursor = { x: 8, y: 4 };
    state.log = [
      'The Boiler Brute collapses into the floodwater.',
      'Causeway clear — the lanterns stay lit.',
    ];
    state.refreshRanges();
  }
}
