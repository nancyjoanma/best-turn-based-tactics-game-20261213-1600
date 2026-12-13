// Emberline Wardens — turn-based tactics on a flooded glassworks causeway.
// Four wardens (Lantern Pike, Glassbow, Tide Medic, Ember Sapper) vs six rust automatons
// per map, three campaign maps, initiative order, move + action points, abilities with
// cooldowns, terrain (reed cover, kiln high ground, furnaces, slag, floodwater), enemy AI.
import { COLS, ROWS, CELL, TERRAIN, CLASSES, ENEMY_TYPES, MAPS } from './data.js';
import { drawBoard } from './render.js';
import { sfx, setMuted, isMuted, startAmbient } from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
let rngState = seed * 2654435761 >>> 0;
function rng() {
  rngState ^= rngState << 13; rngState ^= rngState >>> 17; rngState ^= rngState << 5;
  return (rngState >>> 0) / 4294967296;
}
const $ = (id) => document.getElementById(id);
const canvas = $('board');
const ctx = canvas.getContext('2d');
const key = (x, y) => `${x},${y}`;
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

const state = {
  maps: MAPS,
  mapIndex: 0,
  units: [],
  order: [],
  turnIndex: 0,
  round: 1,
  score: 0,
  screen: 'title',
  selected: null,
  cursor: { x: 1, y: 4 },
  hover: null,
  moveTiles: new Set(),
  attackTiles: new Set(),
  abilityArmed: false,
  attackArmed: false,
  log: [],
  floaters: [],
  effects: [],
  busy: false,
  shotMode: null,
  campaignDone: false,
  activeUnit() { return this.units.find((u) => u.id === this.order[this.turnIndex]) || null; },
  setActive(unit) {
    const i = this.order.indexOf(unit.id);
    if (i >= 0) this.turnIndex = i;
    this.selected = unit;
    unit.moveLeft = unit.move;
    unit.acted = false;
  },
  refreshRanges() { refreshRanges(); },
};

function terrainAt(x, y) { return MAPS[state.mapIndex].grid[y][x]; }
function unitAt(x, y) { return state.units.find((u) => u.alive && u.x === x && u.y === y) || null; }
function effRange(u) {
  return u.range + (terrainAt(u.x, u.y) === 'k' && u.range > 1 ? 1 : 0);
}
function hasLOS(a, b) {
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 2;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(a.x + (b.x - a.x) * i / steps);
    const y = Math.round(a.y + (b.y - a.y) * i / steps);
    if ((x !== b.x || y !== b.y) && terrainAt(x, y) === '#') return false;
  }
  return true;
}
function reachable(u, budget) {
  const seen = new Map([[key(u.x, u.y), 0]]);
  const queue = [{ x: u.x, y: u.y, c: 0 }];
  while (queue.length) {
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const t = TERRAIN[terrainAt(x, y)];
      if (t.blocker) continue;
      const occ = unitAt(x, y);
      if (occ && occ !== u) continue;
      const c = cur.c + t.cost;
      if (c > budget) continue;
      if (seen.has(key(x, y)) && seen.get(key(x, y)) <= c) continue;
      seen.set(key(x, y), c);
      queue.push({ x, y, c });
    }
  }
  seen.delete(key(u.x, u.y));
  return seen;
}

function makeUnit(kind, side, x, y, n) {
  const base = side === 'player' ? CLASSES[kind] : ENEMY_TYPES[kind];
  return {
    id: `${side}-${kind}-${n}`,
    kind, side, x, y,
    name: side === 'player' ? base.name : `${base.cls.split(' ').pop()} ${n}`,
    cls: base.cls,
    hp: base.hp, maxHp: base.hp,
    move: base.move, moveLeft: base.move,
    range: base.range, dmg: base.dmg, speed: base.speed,
    color: base.color, dark: base.dark,
    ability: base.ability || null,
    abilityText: base.abilityText || '',
    blurb: base.blurb || '',
    cooldown: 0, acted: false, alive: true,
  };
}

function loadMap(index, keepScore = false) {
  state.mapIndex = index;
  if (!keepScore) state.score = 0;
  state.round = 1;
  state.abilityArmed = false;
  state.attackArmed = false;
  state.floaters = [];
  state.effects = [];
  state.busy = false;
  const map = MAPS[index];
  state.units = [
    ...map.players.map(([kind, x, y], i) => makeUnit(kind, 'player', x, y, i + 1)),
    ...map.enemies.map(([kind, x, y], i) => makeUnit(kind, 'enemy', x, y, i + 1)),
  ];
  state.order = [...state.units]
    .sort((a, b) => b.speed - a.speed || (a.side === 'player' ? -1 : 1))
    .map((u) => u.id);
  state.turnIndex = 0;
  state.log = [`Map ${index + 1}: ${map.title}. ${map.objective}`];
  const first = state.activeUnit();
  state.selected = first.side === 'player' ? first : state.units.find((u) => u.side === 'player');
  state.cursor = { x: state.selected.x, y: state.selected.y };
  refreshRanges();
  renderAll();
}

function refreshRanges() {
  state.moveTiles = new Set();
  state.attackTiles = new Set();
  const u = state.selected;
  if (!u || !u.alive || state.screen === 'victory' || state.screen === 'defeat') return;
  const active = state.activeUnit();
  const isActive = u === active && u.side === 'player' && state.screen === 'play';
  if (u.side === 'player') {
    const budget = isActive ? u.moveLeft : u.move;
    if (budget > 0) for (const k of reachable(u, budget).keys()) state.moveTiles.add(k);
  }
  let range = effRange(u);
  if (state.abilityArmed && isActive) {
    if (u.kind === 'bow') range = 5;
    else if (u.kind === 'pike') range = 1;
    else range = 3;
  }
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (Math.abs(x - u.x) + Math.abs(y - u.y) <= range && !(x === u.x && y === u.y)) {
      if (range <= 1 || hasLOS(u, { x, y })) state.attackTiles.add(key(x, y));
    }
  }
}

function addLog(msg) {
  state.log.unshift(msg);
  state.log = state.log.slice(0, 9);
}
function addFloater(u, text, color) {
  state.floaters.push({ x: u.x, y: u.y, text, color, rise: 0, born: performance.now() });
}
function addEffect(x, y, r, color) {
  state.effects.push({ x, y, r, color, born: performance.now() });
}

function dealDamage(attacker, defender, base, opts = {}) {
  let dmg = base + Math.floor(rng() * 5) - 2;
  if (terrainAt(attacker.x, attacker.y) === 'k' && attacker.range > 1) dmg += 2;
  if (terrainAt(defender.x, defender.y) === 'r' && !opts.ignoreCover && dist(attacker, defender) > 1) {
    dmg -= 2;
    addLog(`${defender.name} is in reed cover (-2).`);
  }
  dmg = Math.max(1, dmg);
  defender.hp -= dmg;
  addFloater(defender, `-${dmg}`, defender.side === 'enemy' ? '#ffd166' : '#ff8a70');
  addEffect(defender.x, defender.y, 26, defender.side === 'enemy' ? '#ff9a3c' : '#ff6b4a');
  if (attacker.side === 'player') state.score += dmg * 2;
  if (defender.hp <= 0 && defender.alive) {
    defender.hp = 0;
    defender.alive = false;
    addLog(`${defender.name} (${defender.cls}) is destroyed!`);
    addFloater(defender, 'DOWN', '#ffffff');
    if (defender.side === 'enemy') state.score += 100;
    sfx('death');
  }
  return dmg;
}

function healUnit(healer, ally, amount) {
  const healed = Math.min(amount, ally.maxHp - ally.hp);
  ally.hp += healed;
  addFloater(ally, `+${healed}`, '#7dffb0');
  addEffect(ally.x, ally.y, 28, '#57d98d');
  state.score += healed;
  sfx('heal');
  return healed;
}

function checkEnd() {
  const enemiesLeft = state.units.filter((u) => u.side === 'enemy' && u.alive).length;
  const playersLeft = state.units.filter((u) => u.side === 'player' && u.alive).length;
  if (enemiesLeft === 0 && state.screen === 'play') {
    state.screen = 'victory';
    state.score += Math.max(0, 300 - state.round * 25);
    state.campaignDone = state.mapIndex >= MAPS.length - 1;
    try {
      const prev = Number(localStorage.getItem('emberline-progress') || 0);
      localStorage.setItem('emberline-progress', String(Math.max(prev, state.mapIndex + 1)));
      const best = Number(localStorage.getItem('emberline-best') || 0);
      if (state.score > best) localStorage.setItem('emberline-best', String(state.score));
    } catch { /* storage unavailable */ }
    addLog('Causeway clear — the lanterns stay lit.');
    sfx('win');
    refreshRanges();
    renderAll();
    return true;
  }
  if (playersLeft === 0 && state.screen === 'play') {
    state.screen = 'defeat';
    addLog('The wardens fall. The rust takes the causeway.');
    sfx('lose');
    refreshRanges();
    renderAll();
    return true;
  }
  return false;
}

function afterAction(u) {
  state.abilityArmed = false;
  state.attackArmed = false;
  if (checkEnd()) return;
  refreshRanges();
  renderAll();
  if (u.side === 'player' && u.acted && u.moveLeft <= 0) {
    setTimeout(() => { if (state.activeUnit() === u && state.screen === 'play') endActivation(); }, 450);
  }
}

function doAttack(attacker, defender) {
  attacker.acted = true;
  const dmg = dealDamage(attacker, defender, attacker.dmg);
  addLog(`${attacker.name} hits ${defender.name} for ${dmg}.`);
  sfx(attacker.range > 1 ? 'shoot' : 'hit');
  afterAction(attacker);
}

function doAbility(u, target) {
  if (u.cooldown > 0 || u.acted) return;
  if (u.kind === 'pike') {
    u.acted = true;
    u.cooldown = 3;
    let hit = 0;
    for (const e of state.units.filter((v) => v.side === 'enemy' && v.alive && dist(u, v) === 1)) {
      dealDamage(u, e, 7, { ignoreCover: true });
      hit++;
    }
    addEffect(u.x, u.y, 52, '#ffd166');
    addLog(hit ? `Mira's Lantern Sweep scorches ${hit} automaton${hit > 1 ? 's' : ''}!` : 'Mira sweeps her lantern — no automaton adjacent.');
    sfx('blast');
    afterAction(u);
    return;
  }
  if (!target) return;
  u.acted = true;
  if (u.kind === 'bow') {
    u.cooldown = 3;
    const dmg = dealDamage(u, target, 13, { ignoreCover: true });
    addLog(`Tobin looses a Piercing Shard into ${target.name} for ${dmg}.`);
    sfx('shoot');
  } else if (u.kind === 'medic') {
    u.cooldown = 2;
    const healed = healUnit(u, target, 14);
    addLog(`Sella's Tide Mend restores ${healed} HP to ${target.name}.`);
  } else if (u.kind === 'sapper') {
    u.cooldown = 3;
    addEffect(target.x, target.y, 56, '#ff9a3c');
    let hit = 0;
    for (const v of state.units.filter((w) => w.alive && Math.abs(w.x - target.x) <= 1 && Math.abs(w.y - target.y) <= 1)) {
      dealDamage(u, v, 8, { ignoreCover: true });
      hit++;
    }
    addLog(`Joss lobs an Ember Lob — blast catches ${hit} unit${hit === 1 ? '' : 's'}!`);
    sfx('blast');
  }
  afterAction(u);
}

function startActivation() {
  const u = state.activeUnit();
  if (!u) return;
  if (!u.alive) { advanceTurn(); return; }
  u.moveLeft = u.move;
  u.acted = false;
  if (u.cooldown > 0) u.cooldown--;
  state.abilityArmed = false;
  state.attackArmed = false;
  if (terrainAt(u.x, u.y) === 's') {
    u.hp -= 3;
    addFloater(u, '-3 slag', '#ff9a3c');
    addLog(`${u.name} stands in slag and takes 3 damage.`);
    if (u.hp <= 0) { u.hp = 0; u.alive = false; addLog(`${u.name} melts into the slag.`); }
    if (checkEnd()) return;
    if (!u.alive) { advanceTurn(); return; }
  }
  if (u.side === 'player') {
    state.selected = u;
    state.cursor = { x: u.x, y: u.y };
    addLog(`${u.name} (${u.cls}) is active — move ${u.move}, range ${effRange(u)}.`);
    sfx('turn');
    refreshRanges();
    renderAll();
  } else {
    state.selected = u;
    refreshRanges();
    renderAll();
    if (!state.shotMode) setTimeout(() => enemyTurn(u), 520);
  }
}

function advanceTurn() {
  if (state.screen !== 'play') return;
  let guard = 0;
  do {
    state.turnIndex++;
    if (state.turnIndex >= state.order.length) {
      state.turnIndex = 0;
      state.round++;
      addLog(`— Round ${state.round} —`);
    }
    guard++;
  } while (!state.activeUnit().alive && guard < 30);
  startActivation();
}

function endActivation() {
  const u = state.activeUnit();
  if (u && u.side === 'player') addLog(`${u.name} ends their turn.`);
  state.busy = false;
  advanceTurn();
}

// Enemy AI: pick the reachable tile + target that deals the most (kills first,
// weakest wardens preferred), otherwise advance on the nearest warden.
function enemyTurn(u) {
  if (state.screen !== 'play' || !u.alive || state.activeUnit() !== u) return;
  state.busy = true;
  const players = state.units.filter((p) => p.side === 'player' && p.alive);
  const tiles = [{ x: u.x, y: u.y, c: 0 }, ...[...reachable(u, u.move)].map(([k, c]) => {
    const [x, y] = k.split(',').map(Number);
    return { x, y, c };
  })];
  let best = null;
  for (const t of tiles) {
    const rangeHere = u.range + (terrainAt(t.x, t.y) === 'k' && u.range > 1 ? 1 : 0);
    for (const p of players) {
      const d = Math.abs(p.x - t.x) + Math.abs(p.y - t.y);
      if (d <= rangeHere && (rangeHere <= 1 || hasLOS(t, p))) {
        const kill = u.dmg >= p.hp ? 1000 : 0;
        const score = kill + u.dmg * 10 - p.hp - t.c * 2 - (terrainAt(t.x, t.y) === 's' ? 60 : 0);
        if (!best || score > best.score) best = { tile: t, target: p, score };
      }
    }
  }
  let dest = { x: u.x, y: u.y };
  if (best) {
    dest = best.tile;
  } else if (players.length) {
    const target = players.reduce((a, b) => (dist(u, a) <= dist(u, b) ? a : b));
    let bestScore = Infinity;
    for (const t of tiles) {
      const d = Math.abs(target.x - t.x) + Math.abs(target.y - t.y);
      const score = d * 10 + t.c + (terrainAt(t.x, t.y) === 's' ? 50 : 0);
      if (score < bestScore) { bestScore = score; dest = t; }
    }
  }
  const moved = dest.x !== u.x || dest.y !== u.y;
  u.x = dest.x; u.y = dest.y;
  u.moveLeft = 0;
  if (moved) { addLog(`${u.name} (${u.cls}) clanks to ${String.fromCharCode(65 + u.x)}${u.y + 1}.`); sfx('move'); }
  refreshRanges();
  renderAll();
  setTimeout(() => {
    if (state.screen !== 'play' || !u.alive) { state.busy = false; return; }
    const inRange = players.filter((p) => p.alive && dist(u, p) <= effRange(u) && (effRange(u) <= 1 || hasLOS(u, p)));
    if (inRange.length) {
      const target = (best && best.target.alive && inRange.includes(best.target))
        ? best.target
        : inRange.reduce((a, b) => (a.hp <= b.hp ? a : b));
      u.acted = true;
      const dmg = dealDamage(u, target, u.dmg);
      addLog(`${u.name} hits ${target.name} for ${dmg}.`);
      sfx(u.range > 1 ? 'shoot' : 'hit');
      renderAll();
      if (checkEnd()) { state.busy = false; return; }
    }
    setTimeout(() => { state.busy = false; advanceTurn(); }, 420);
  }, moved ? 480 : 260);
}

function renderTurnOrder() {
  const el = $('turnorder');
  el.innerHTML = '';
  state.order.forEach((id, i) => {
    const u = state.units.find((v) => v.id === id);
    const chip = document.createElement('div');
    chip.className = `chip ${u.side}${i === state.turnIndex ? ' active' : ''}${i < state.turnIndex ? ' done' : ''}${!u.alive ? ' dead' : ''}`;
    chip.innerHTML = `<b>${u.side === 'player' ? u.name : u.cls.split(' ').pop()}</b><span>${u.alive ? `${u.hp} HP` : 'down'}</span>`;
    chip.title = `${u.name} — ${u.cls}, speed ${u.speed}`;
    el.appendChild(chip);
  });
  $('roundbox').textContent = `Map ${state.mapIndex + 1}/3 · Round ${state.round} · Score ${state.score}`;
}

function renderPanel() {
  const map = MAPS[state.mapIndex];
  const enemiesLeft = state.units.filter((u) => u.side === 'enemy' && u.alive).length;
  $('objective').innerHTML = `<b>${map.title}</b> — ${map.objective}<br>Automatons left: <b>${enemiesLeft}/6</b> · Wardens standing: <b>${state.units.filter((u) => u.side === 'player' && u.alive).length}/4</b>`;
  const u = state.selected || state.activeUnit();
  const active = state.activeUnit();
  if (u) {
    const terr = TERRAIN[terrainAt(u.x, u.y)].name;
    $('unitcard').innerHTML = `
      <div class="cls">${u.side === 'player' ? 'Warden' : 'Automaton'} · ${u.cls}${u === active ? ' · ACTIVE' : ''}</div>
      <h2>${u.name}</h2>
      <div class="hpbar"><div class="hpfill" style="width:${Math.max(0, u.hp / u.maxHp * 100)}%"></div></div>
      <div class="stats">
        <span>HP <b>${u.hp}/${u.maxHp}</b></span><span>Move <b>${u === active ? u.moveLeft : u.move}/${u.move}</b></span>
        <span>Range <b>${effRange(u)}</b></span><span>Damage <b>${u.dmg}</b></span>
        <span>Speed <b>${u.speed}</b></span><span>Tile <b>${terr}</b></span>
      </div>
      ${u.ability ? `<div class="ability"><b>${u.ability}</b>${u.cooldown > 0 ? ` (cooldown ${u.cooldown})` : ' (ready)'} — ${u.abilityText}<br>${u.blurb}</div>` : `<div class="ability">It hunts the weakest warden it can reach. Reed cover blunts its shots.</div>`}`;
  }
  const canAct = state.screen === 'play' && active && active.side === 'player' && !state.busy;
  $('btn-attack').disabled = !canAct || active.acted;
  $('btn-attack').textContent = active && active.kind === 'medic' ? 'Heal / Sting (F)' : 'Attack (F)';
  $('btn-attack').className = state.attackArmed ? 'armed' : '';
  $('btn-ability').disabled = !canAct || active.acted || active.cooldown > 0;
  $('btn-ability').textContent = active && active.ability ? `${active.ability}${active.cooldown > 0 ? ` (${active.cooldown})` : ''} (Q)` : 'Ability (Q)';
  $('btn-ability').className = state.abilityArmed ? 'armed' : '';
  $('btn-wait').disabled = !canAct;
  $('btn-end').disabled = !canAct;
  $('legend').innerHTML = `
    <span class="sw" style="background:#4696ff"></span>move range
    <span class="sw" style="background:#ff4632"></span>attack range<br>
    Reeds: cover -2 · Kiln steps: +1 range, +2 dmg<br>
    Floodwater: move cost 2 · Slag: 3 dmg · Furnace: blocks`;
  $('log').innerHTML = state.log.slice(0, 7).map((m) => `<li>${m}</li>`).join('');
}

function overlayHTML() {
  if (state.screen === 'title') {
    let progress = 0;
    try { progress = Number(localStorage.getItem('emberline-progress') || 0); } catch { /* ignore */ }
    return `<div class="card">
      <h1>EMBERLINE</h1><h2>WARDENS</h2>
      <p class="big">Hold the flooded glassworks causeway.</p>
      <p>Four wardens. Six rust automatons per map. Three maps that end.<br>
      Blue tiles are moves, red tiles are attack range — the bar above is the turn order.</p>
      <div class="roster"><span>Mira · Lantern Pike</span><span>Tobin · Glassbow</span><span>Sella · Tide Medic</span><span>Joss · Ember Sapper</span></div>
      <button data-act="start" class="primary">Begin Map 1</button>
      ${progress > 0 && progress < 3 ? `<button data-act="continue">Continue Map ${progress + 1}</button>` : ''}
      <button data-act="help">How to play</button>
    </div>`;
  }
  if (state.screen === 'help') {
    return `<div class="card">
      <h1 style="font-size:32px">HOW TO PLAY</h1>
      <p>Units act in initiative order (top bar). On a warden's turn: <b>move</b> on blue tiles and take <b>one action</b> — attack an enemy in red range, use an ability (Q), or wait. Space ends the turn.</p>
      <p>Reeds give cover (-2 damage). Kiln steps give +1 range and +2 damage. Floodwater costs 2 to cross. Slag burns for 3. Furnaces block movement and shots.</p>
      <p>Automatons hunt your weakest warden — keep Sella healing, Joss blasting clusters, and Mira in the choke points. Clear all 6 automatons on each of the 3 maps.</p>
      <p>Mouse or Arrows/WASD + Enter · Tab cycle wardens · Esc cancel · M mute</p>
      <button data-act="back" class="primary">Back</button>
    </div>`;
  }
  if (state.screen === 'victory') {
    return `<div class="card">
      <h1 style="font-size:38px">${state.campaignDone ? 'CAUSEWAY HELD!' : 'MAP CLEAR!'}</h1>
      <h2>${MAPS[state.mapIndex].title.toUpperCase()}</h2>
      <p class="big">All 6 automatons destroyed in ${state.round} rounds.</p>
      <p>Score <b>${state.score}</b> · Wardens standing: ${state.units.filter((u) => u.side === 'player' && u.alive).length}/4</p>
      ${state.campaignDone
        ? '<p>The glass heart cools, the lanterns stay lit, and the flood takes the rust away.</p><button data-act="restart" class="primary">Play the campaign again</button>'
        : `<button data-act="next" class="primary">Advance to Map ${state.mapIndex + 2}: ${MAPS[state.mapIndex + 1].title}</button>`}
    </div>`;
  }
  if (state.screen === 'defeat') {
    return `<div class="card">
      <h1 style="font-size:38px">THE RUST PREVAILS</h1>
      <p class="big">The wardens fall on ${MAPS[state.mapIndex].title}.</p>
      <p>Score ${state.score} · Survived ${state.round} rounds. Use reed cover, kiln steps, and Sella's mend.</p>
      <button data-act="retry" class="primary">Retry this map</button>
      <button data-act="restart">Restart campaign</button>
    </div>`;
  }
  return '';
}

function renderAll() {
  renderTurnOrder();
  renderPanel();
  const ov = $('overlay');
  const html = overlayHTML();
  ov.innerHTML = html;
  ov.className = html ? 'show' : '';
  drawBoard(ctx, state);
}

function playerCanAct() {
  const a = state.activeUnit();
  return state.screen === 'play' && a && a.side === 'player' && a.alive && !state.busy && !state.shotMode;
}

function clickTile(x, y) {
  startAmbient();
  if (state.screen !== 'play' || state.shotMode) return;
  state.cursor = { x, y };
  const clicked = unitAt(x, y);
  const active = state.activeUnit();
  if (!playerCanAct()) {
    if (clicked) { state.selected = clicked; refreshRanges(); renderAll(); }
    return;
  }
  // Ability targeting
  if (state.abilityArmed && !active.acted) {
    if (active.kind === 'sapper' && state.attackTiles.has(key(x, y))) { doAbility(active, { x, y }); return; }
    if (active.kind === 'bow' && clicked && clicked.side === 'enemy' && state.attackTiles.has(key(x, y))) { doAbility(active, clicked); return; }
    if (active.kind === 'medic' && clicked && clicked.side === 'player' && (dist(active, clicked) <= 3)) { doAbility(active, clicked); return; }
    state.abilityArmed = false;
    refreshRanges(); renderAll();
    return;
  }
  // Attack / heal a unit in range
  if (clicked && clicked !== active && !active.acted) {
    if (clicked.side === 'enemy' && dist(active, clicked) <= effRange(active) && (effRange(active) <= 1 || hasLOS(active, clicked))) {
      state.selected = active;
      doAttack(active, clicked);
      return;
    }
    if (active.kind === 'medic' && clicked.side === 'player' && dist(active, clicked) <= 3) {
      active.acted = true;
      const healed = healUnit(active, clicked, 8);
      addLog(`Sella mends ${clicked.name} for ${healed} HP.`);
      afterAction(active);
      return;
    }
  }
  // Move
  if (state.selected === active && state.moveTiles.has(key(x, y)) && active.moveLeft > 0) {
    const cost = reachable(active, active.moveLeft).get(key(x, y)) || 1;
    active.x = x; active.y = y;
    active.moveLeft -= cost;
    addLog(`${active.name} moves to ${String.fromCharCode(65 + x)}${y + 1} (${active.moveLeft} move left).`);
    if (terrainAt(x, y) === 's') {
      active.hp -= 3;
      addFloater(active, '-3 slag', '#ff9a3c');
      addLog(`${active.name} wades through slag and takes 3 damage.`);
      if (active.hp <= 0) { active.hp = 0; active.alive = false; }
    }
    sfx('move');
    if (checkEnd()) return;
    if (!active.alive) { advanceTurn(); return; }
    refreshRanges();
    renderAll();
    if (active.acted && active.moveLeft <= 0) {
      setTimeout(() => { if (state.activeUnit() === active && state.screen === 'play') endActivation(); }, 450);
    }
    return;
  }
  // Inspect any unit
  if (clicked) {
    state.selected = clicked;
    sfx('select');
    refreshRanges();
    renderAll();
  }
}

canvas.addEventListener('click', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((ev.clientX - rect.left) / rect.width * COLS);
  const y = Math.floor((ev.clientY - rect.top) / rect.height * ROWS);
  if (inBounds(x, y)) clickTile(x, y);
});
canvas.addEventListener('mousemove', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((ev.clientX - rect.left) / rect.width * COLS);
  const y = Math.floor((ev.clientY - rect.top) / rect.height * ROWS);
  if (inBounds(x, y) && (!state.hover || state.hover.x !== x || state.hover.y !== y)) {
    state.hover = { x, y };
    if (state.abilityArmed) drawBoard(ctx, state);
  }
});

$('btn-attack').addEventListener('click', () => {
  if (!playerCanAct()) return;
  state.attackArmed = !state.attackArmed;
  state.abilityArmed = false;
  state.selected = state.activeUnit();
  addLog(state.attackArmed ? 'Choose a target in red range.' : 'Attack cancelled.');
  refreshRanges(); renderAll();
});
$('btn-ability').addEventListener('click', () => {
  if (!playerCanAct()) return;
  const a = state.activeUnit();
  state.selected = a;
  if (a.kind === 'pike') { doAbility(a, null); return; }
  state.abilityArmed = !state.abilityArmed;
  state.attackArmed = false;
  addLog(state.abilityArmed ? `${a.ability}: choose a target in red range.` : 'Ability cancelled.');
  refreshRanges(); renderAll();
});
$('btn-wait').addEventListener('click', () => {
  if (!playerCanAct()) return;
  const a = state.activeUnit();
  a.acted = true;
  a.moveLeft = 0;
  addLog(`${a.name} waits, lantern raised.`);
  endActivation();
});
$('btn-end').addEventListener('click', () => { if (playerCanAct()) endActivation(); });

$('overlay').addEventListener('click', (ev) => {
  const act = ev.target.dataset && ev.target.dataset.act;
  if (!act) return;
  startAmbient();
  if (act === 'start') { state.screen = 'play'; loadMap(0); startActivation(); }
  else if (act === 'continue') {
    let p = 0;
    try { p = Number(localStorage.getItem('emberline-progress') || 0); } catch { /* ignore */ }
    state.screen = 'play'; loadMap(Math.min(p, 2)); startActivation();
  } else if (act === 'help') { state.screen = 'help'; renderAll(); }
  else if (act === 'back') { state.screen = 'title'; renderAll(); }
  else if (act === 'next') { state.screen = 'play'; loadMap(state.mapIndex + 1, true); startActivation(); }
  else if (act === 'retry') { state.screen = 'play'; loadMap(state.mapIndex, true); startActivation(); }
  else if (act === 'restart') { state.screen = 'play'; loadMap(0); startActivation(); }
});

document.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) ev.preventDefault();
  startAmbient();
  if (k === 'm') { setMuted(!isMuted()); addLog(isMuted() ? 'Sound muted.' : 'Sound on.'); renderAll(); return; }
  if (k === 'h') {
    if (state.screen === 'play' || state.screen === 'title') { state.screen = 'help'; renderAll(); }
    else if (state.screen === 'help') { state.screen = 'title'; renderAll(); }
    return;
  }
  if (state.screen !== 'play') {
    if (k === 'enter' || k === ' ') {
      if (state.screen === 'title') { state.screen = 'play'; loadMap(0); startActivation(); }
      else if (state.screen === 'victory' && !state.campaignDone) { state.screen = 'play'; loadMap(state.mapIndex + 1, true); startActivation(); }
      else if (state.screen === 'defeat') { state.screen = 'play'; loadMap(state.mapIndex, true); startActivation(); }
    }
    if (k === 'escape' && state.screen === 'help') { state.screen = 'title'; renderAll(); }
    return;
  }
  const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (k === 'f') { $('btn-attack').click(); return; }
  if (moves[k]) {
    const [dx, dy] = moves[k];
    state.cursor = {
      x: Math.min(COLS - 1, Math.max(0, state.cursor.x + dx)),
      y: Math.min(ROWS - 1, Math.max(0, state.cursor.y + dy)),
    };
    state.hover = { ...state.cursor };
    drawBoard(ctx, state);
    return;
  }
  if (k === 'enter') { clickTile(state.cursor.x, state.cursor.y); return; }
  if (k === 'escape') {
    state.abilityArmed = false;
    state.attackArmed = false;
    state.selected = state.activeUnit();
    refreshRanges(); renderAll();
    return;
  }
  if (k === 'tab') {
    const players = state.units.filter((u) => u.side === 'player' && u.alive);
    const i = players.indexOf(state.selected);
    state.selected = players[(i + 1) % players.length];
    state.cursor = { x: state.selected.x, y: state.selected.y };
    sfx('select');
    refreshRanges(); renderAll();
    return;
  }
  if (k === 'q') { $('btn-ability').click(); return; }
  if (k === ' ') { if (playerCanAct()) endActivation(); }
});

// Animation loop: floating numbers rise, effect rings fade. Frozen in shot mode.
function loop(now) {
  if (!state.shotMode) {
    let dirty = false;
    state.floaters = state.floaters.filter((f) => {
      f.rise = (now - f.born) / 28;
      dirty = true;
      return now - f.born < 1300;
    });
    state.effects = state.effects.filter((e) => { dirty = true; return now - e.born < 750; });
    if (dirty) drawBoard(ctx, state);
  }
  requestAnimationFrame(loop);
}

// Boot: title over map 1, or a deterministic screenshot scene.
loadMap(0);
const shot = params.get('shot');
if (shot && ['cover', 'ranges', 'battle', 'victory'].includes(shot)) {
  applyShot(state, shot);
  renderAll();
} else {
  state.screen = 'title';
  renderAll();
}
requestAnimationFrame(loop);
