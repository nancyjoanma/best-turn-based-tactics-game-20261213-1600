// Canvas rendering: flooded glassworks causeway, vector-drawn wardens and automatons.
import { COLS, ROWS, CELL } from './data.js';

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function tile(ctx, ch, x, y) {
  const px = x * CELL, py = y * CELL;
  const alt = (x + y) % 2 === 0;
  const base = { '.': alt ? '#2b4a44' : '#26423d', '~': '#17455c', r: '#24483a', k: '#5c4630', '#': '#3a2c28', s: '#4a2c1c' }[ch] || '#2b4a44';
  ctx.fillStyle = base;
  ctx.fillRect(px, py, CELL, CELL);
  ctx.strokeStyle = 'rgba(10,24,22,0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, CELL - 1, CELL - 1);
  const r1 = hash(x, y), r2 = hash(y + 40, x + 9);
  if (ch === '.') {
    ctx.strokeStyle = 'rgba(190,230,215,0.13)';
    ctx.beginPath();
    ctx.moveTo(px + 6 + r1 * 20, py + CELL - 8);
    ctx.lineTo(px + 26 + r1 * 24, py + 10 + r2 * 14);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,217,160,0.10)';
    ctx.fillRect(px + 8 + r2 * 40, py + 8 + r1 * 40, 3, 3);
  } else if (ch === '~') {
    ctx.strokeStyle = 'rgba(168,230,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const wy = py + 16 + i * 16 + r1 * 5;
      ctx.moveTo(px + 7, wy);
      ctx.quadraticCurveTo(px + 22, wy - 6, px + 36, wy);
      ctx.quadraticCurveTo(px + 48, wy + 6, px + 57, wy);
      ctx.stroke();
    }
  } else if (ch === 'r') {
    ctx.strokeStyle = '#69b97e';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const bx = px + 10 + i * 9 + r1 * 4;
      ctx.beginPath();
      ctx.moveTo(bx, py + CELL - 6);
      ctx.quadraticCurveTo(bx + (i % 2 ? 6 : -6), py + 30, bx + (i % 2 ? 10 : -4), py + 10 + (i % 3) * 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#a8e063';
    ctx.beginPath(); ctx.arc(px + 20 + r2 * 24, py + 16, 3, 0, 7); ctx.fill();
  } else if (ch === 'k') {
    ctx.fillStyle = '#77572f';
    ctx.fillRect(px + 5, py + 38, CELL - 10, 20);
    ctx.fillStyle = '#8f6a38';
    ctx.fillRect(px + 11, py + 22, CELL - 22, 18);
    ctx.fillStyle = '#a97e42';
    ctx.fillRect(px + 18, py + 8, CELL - 36, 16);
    ctx.fillStyle = 'rgba(255,154,60,0.85)';
    ctx.beginPath(); ctx.arc(px + 32, py + 16, 4, 0, 7); ctx.fill();
  } else if (ch === '#') {
    ctx.fillStyle = '#57403a';
    ctx.fillRect(px + 8, py + 14, CELL - 16, CELL - 20);
    ctx.fillStyle = '#6e4f42';
    ctx.fillRect(px + 14, py + 6, 14, 16);
    ctx.fillStyle = '#ff7a2e';
    ctx.beginPath(); ctx.arc(px + 32, py + 38, 10 + r1 * 3, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(px + 32, py + 38, 5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2c1d18'; ctx.lineWidth = 3;
    ctx.strokeRect(px + 8, py + 14, CELL - 16, CELL - 20);
  } else if (ch === 's') {
    ctx.fillStyle = '#2c1a12';
    ctx.beginPath(); ctx.ellipse(px + 32, py + 34, 24, 17, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ff7a2e'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 40); ctx.lineTo(px + 28, py + 28); ctx.lineTo(px + 40, py + 42); ctx.lineTo(px + 54, py + 30);
    ctx.stroke();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(px + 28 + r2 * 12, py + 30 + r1 * 10, 3.5, 0, 7); ctx.fill();
  }
}

function highlight(ctx, x, y, fill, stroke) {
  const px = x * CELL, py = y * CELL;
  ctx.fillStyle = fill;
  ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
  if (stroke) {
    ctx.strokeStyle = stroke; ctx.lineWidth = 2;
    ctx.strokeRect(px + 3, py + 3, CELL - 6, CELL - 6);
  }
}

function drawWarden(ctx, u, cx, cy) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 22, 17, 6, 0, 0, 7); ctx.fill();
  // cloak / body
  ctx.fillStyle = u.dark;
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy + 22); ctx.lineTo(cx - 9, cy - 8); ctx.lineTo(cx + 9, cy - 8); ctx.lineTo(cx + 14, cy + 22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = u.color;
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy + 20); ctx.lineTo(cx - 5, cy - 6); ctx.lineTo(cx + 5, cy - 6); ctx.lineTo(cx + 9, cy + 20);
  ctx.closePath(); ctx.fill();
  // head + hood
  ctx.fillStyle = '#f2d5b8';
  ctx.beginPath(); ctx.arc(cx, cy - 14, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = u.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy - 15, 10, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  ctx.fillStyle = '#20302c';
  ctx.fillRect(cx - 4, cy - 15, 2.4, 2.4); ctx.fillRect(cx + 2, cy - 15, 2.4, 2.4);
  if (u.kind === 'pike') {
    ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx + 13, cy + 20); ctx.lineTo(cx + 20, cy - 26); ctx.stroke();
    ctx.fillStyle = '#e8f0ee';
    ctx.beginPath(); ctx.moveTo(cx + 20, cy - 32); ctx.lineTo(cx + 16, cy - 22); ctx.lineTo(cx + 24, cy - 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(cx - 16, cy + 2, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 2;
    ctx.strokeRect(cx - 21, cy - 5, 10, 14);
  } else if (u.kind === 'bow') {
    ctx.strokeStyle = '#bfeee2'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx + 14, cy - 2, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx + 19, cy - 18); ctx.lineTo(cx + 19, cy + 14); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + 2, cy - 2); ctx.lineTo(cx + 24, cy - 2); ctx.stroke();
  } else if (u.kind === 'medic') {
    ctx.fillStyle = '#eaffff';
    ctx.fillRect(cx - 3, cy - 2, 6, 16); ctx.fillRect(cx - 8, cy + 3, 16, 6);
    ctx.fillStyle = '#57b8d9';
    ctx.beginPath();
    ctx.moveTo(cx + 16, cy - 12);
    ctx.quadraticCurveTo(cx + 23, cy - 1, cx + 16, cy + 4);
    ctx.quadraticCurveTo(cx + 9, cy - 1, cx + 16, cy - 12);
    ctx.fill();
  } else if (u.kind === 'sapper') {
    ctx.fillStyle = '#2c1d18';
    ctx.beginPath(); ctx.arc(cx + 15, cy + 8, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + 15, cy - 1); ctx.quadraticCurveTo(cx + 20, cy - 9, cx + 25, cy - 8); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(cx + 26, cy - 8, 3.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#7e3c10';
    ctx.fillRect(cx - 15, cy + 2, 9, 14);
  }
}

function drawAutomaton(ctx, u, cx, cy) {
  const big = u.kind === 'brute' ? 1.22 : u.kind === 'skitter' ? 0.82 : 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(big, big);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 22, 18, 6, 0, 0, 7); ctx.fill();
  // legs / base
  ctx.strokeStyle = u.dark; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(-13, 22); ctx.moveTo(8, 10); ctx.lineTo(13, 22); ctx.stroke();
  // riveted boiler body
  ctx.fillStyle = u.color;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-15, -14, 30, 28, 7); else ctx.rect(-15, -14, 30, 28);
  ctx.fill();
  ctx.strokeStyle = u.dark; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = u.dark;
  [[-10, -9], [10, -9], [-10, 9], [10, 9]].forEach(([rx, ry]) => { ctx.beginPath(); ctx.arc(rx, ry, 2, 0, 7); ctx.fill(); });
  // furnace mouth + eye
  ctx.fillStyle = '#ff7a2e';
  ctx.beginPath(); ctx.arc(0, 6, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, 6, 3, 0, 7); ctx.fill();
  ctx.fillStyle = '#1c1210';
  ctx.beginPath(); ctx.arc(0, -20, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffcf5c';
  ctx.beginPath(); ctx.arc(-3.5, -20, 2.6, 0, 7); ctx.arc(3.5, -20, 2.6, 0, 7); ctx.fill();
  if (u.kind === 'spitter') {
    ctx.strokeStyle = u.dark; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(-24, -10); ctx.stroke();
    ctx.fillStyle = '#d9c9a8';
    ctx.beginPath(); ctx.arc(-26, -11, 4, 0, 7); ctx.fill();
  } else if (u.kind === 'brute') {
    ctx.fillStyle = u.dark;
    ctx.fillRect(-24, -12, 9, 22); ctx.fillRect(15, -12, 9, 22);
    ctx.fillStyle = '#6e4f42';
    ctx.fillRect(-4, -38, 8, 12);
    ctx.fillStyle = 'rgba(220,220,220,0.55)';
    ctx.beginPath(); ctx.arc(2, -42, 5, 0, 7); ctx.arc(8, -47, 4, 0, 7); ctx.fill();
  } else if (u.kind === 'skitter') {
    ctx.strokeStyle = u.dark; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-13, -4 + i * 7); ctx.lineTo(-23, 2 + i * 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(13, -4 + i * 7); ctx.lineTo(23, 2 + i * 7); ctx.stroke();
    }
  } else {
    ctx.strokeStyle = u.dark; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-15, -6); ctx.lineTo(-23, 8); ctx.moveTo(15, -6); ctx.lineTo(23, 8); ctx.stroke();
  }
  ctx.restore();
}

export function drawBoard(ctx, state) {
  const map = state.maps[state.mapIndex];
  ctx.clearRect(0, 0, COLS * CELL, ROWS * CELL);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) tile(ctx, map.grid[y][x], x, y);

  // Move range (blue) then attack/ability range (red) for the selected warden.
  for (const key of state.moveTiles) {
    const [x, y] = key.split(',').map(Number);
    highlight(ctx, x, y, 'rgba(70,150,255,0.34)', 'rgba(140,200,255,0.8)');
  }
  for (const key of state.attackTiles) {
    const [x, y] = key.split(',').map(Number);
    highlight(ctx, x, y, 'rgba(255,70,50,0.24)', 'rgba(255,120,90,0.9)');
  }
  if (state.hover && state.abilityArmed) {
    const u = state.activeUnit();
    if (u && u.kind === 'sapper') {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = state.hover.x + dx, y = state.hover.y + dy;
        if (x >= 0 && y >= 0 && x < COLS && y < ROWS) highlight(ctx, x, y, 'rgba(255,154,60,0.4)', '#ffb347');
      }
    }
  }

  // Ability effect rings (ember blast / lantern sweep / mend).
  for (const fx of state.effects) {
    const cx = fx.x * CELL + CELL / 2, cy = fx.y * CELL + CELL / 2;
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, fx.r, 0, 7); ctx.stroke();
    ctx.fillStyle = fx.color;
    ctx.globalAlpha = 0.22;
    ctx.beginPath(); ctx.arc(cx, cy, fx.r, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }

  const active = state.activeUnit();
  for (const u of state.units) {
    if (!u.alive) continue;
    const cx = u.x * CELL + CELL / 2, cy = u.y * CELL + CELL / 2 + 2;
    if (u === state.selected) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy + 2, 27, 0, 7); ctx.stroke();
    }
    if (u === active) {
      ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.arc(cx, cy + 2, 30, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(cx - 7, u.y * CELL + 2); ctx.lineTo(cx + 7, u.y * CELL + 2); ctx.lineTo(cx, u.y * CELL + 12);
      ctx.closePath(); ctx.fill();
    }
    if (u.side === 'player') drawWarden(ctx, u, cx, cy); else drawAutomaton(ctx, u, cx, cy);
    // health bar + name
    const bw = 46, bx = cx - bw / 2, by = u.y * CELL + CELL - 11;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 8);
    ctx.fillStyle = u.side === 'player' ? '#57d98d' : '#ff6b4a';
    ctx.fillRect(bx, by, bw * Math.max(0, u.hp / u.maxHp), 6);
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const label = `${u.name} ${u.hp}`;
    ctx.fillText(label, cx + 1, u.y * CELL + 13);
    ctx.fillStyle = u.side === 'player' ? '#eafff8' : '#ffd9c9';
    ctx.fillText(label, cx, u.y * CELL + 12);
    // action pips for the active unit
    if (u === active && u.side === 'player') {
      ctx.fillStyle = u.moveLeft > 0 ? '#6db9ff' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(cx - 10, by - 8, 4, 0, 7); ctx.fill();
      ctx.fillStyle = !u.acted ? '#ffb347' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(cx + 10, by - 8, 4, 0, 7); ctx.fill();
    }
  }

  // Keyboard cursor
  if (state.cursor) {
    ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 3;
    ctx.strokeRect(state.cursor.x * CELL + 4, state.cursor.y * CELL + 4, CELL - 8, CELL - 8);
  }

  // Floating damage / heal numbers
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(f.text, f.x * CELL + CELL / 2 + 1, f.y * CELL + 20 - f.rise + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x * CELL + CELL / 2, f.y * CELL + 20 - f.rise);
  }

  // Vignette
  const grad = ctx.createRadialGradient(384, 288, 320, 384, 288, 620);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
}
