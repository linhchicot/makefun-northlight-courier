// Lit instruments and screens: compass tape, speed/altitude tapes, horizon,
// throttle/fuel/hull gauges, mission card, minimap, title and debrief.
import { MISSIONS, PALETTE, PLANE, WORLD } from './config.js';
import { gradeFor } from './missions.js';
import { M_TO_FT, objective } from './physics.js';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PALETTE.panel; ctx.fill();
  ctx.strokeStyle = PALETTE.line; ctx.lineWidth = 1.4; ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#eaf6ff', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
const pad3 = (n) => String(Math.round(((n % 360) + 360) % 360)).padStart(3, '0');
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function drawHud(ctx, state, w, h, t) {
  drawCompass(ctx, state, w);
  drawTape(ctx, 18, h * 0.30, 86, h * 0.34, state.speedKt, 20, 'KT', PLANE.stallKt);
  drawTape(ctx, w - 104, h * 0.30, 86, h * 0.34, state.altM * M_TO_FT, 500, 'FT', null);
  drawMissionCard(ctx, state, w);
  drawScoreCard(ctx, state, w);
  drawInstrumentPanel(ctx, state, w, h, t);
  drawMinimap(ctx, state, w, h);
  drawObjectiveArrow(ctx, state, w, h);
  if (state.warning && state.mode === 'flying') {
    const flash = Math.sin(t * 7) > -0.35;
    if (flash) {
      panel(ctx, w / 2 - 215, h * 0.155, 430, 42, 10);
      text(ctx, `⚠ ${state.warning}`, w / 2, h * 0.155 + 28, 19, PALETTE.red, 'center', 800);
    }
  }
  if (state.messageT > 0) {
    text(ctx, state.message, w / 2, h * 0.245, 27, PALETTE.glow, 'center', 800);
  }
}

function drawCompass(ctx, state, w) {
  const cw = Math.min(520, w * 0.44), x = w / 2 - cw / 2;
  panel(ctx, x, 14, cw, 52, 10);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 4, 18, cw - 8, 44, 8); ctx.clip();
  const pxPerDeg = cw / 90;
  for (let d = -60; d <= 60; d += 5) {
    const deg = ((Math.round(state.headingDeg / 5) * 5 + d) % 360 + 360) % 360;
    const sx = w / 2 + (deg - state.headingDeg + (deg - state.headingDeg > 180 ? -360 : deg - state.headingDeg < -180 ? 360 : 0)) * pxPerDeg;
    const cardinal = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[deg];
    ctx.strokeStyle = 'rgba(200,235,255,0.8)'; ctx.lineWidth = deg % 15 ? 1 : 2;
    ctx.beginPath(); ctx.moveTo(sx, 52); ctx.lineTo(sx, deg % 15 ? 58 : 62); ctx.stroke();
    if (cardinal) text(ctx, cardinal, sx, 44, 17, deg === 0 ? PALETTE.amber : '#eaf6ff', 'center', 800);
    else if (deg % 30 === 0) text(ctx, pad3(deg), sx, 44, 12, '#a9cadd', 'center');
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath(); ctx.moveTo(w / 2 - 8, 14); ctx.lineTo(w / 2 + 8, 14); ctx.lineTo(w / 2, 27); ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${pad3(state.headingDeg)}°`, w / 2, 84, 15, PALETTE.cream, 'center', 800);
}

function drawTape(ctx, x, y, w, h, value, step, unit, redBelow) {
  panel(ctx, x, y, w, h, 10);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 8); ctx.clip();
  const range = step * 7, pxPer = h / range;
  const base = Math.floor((value - range / 2) / step) * step;
  for (let v = base; v < value + range / 2 + step; v += step) {
    if (v < 0) continue;
    const sy = y + h / 2 - (v - value) * pxPer;
    const danger = redBelow !== null && v <= redBelow;
    ctx.strokeStyle = danger ? PALETTE.red : 'rgba(200,235,255,0.75)';
    ctx.beginPath(); ctx.moveTo(x + w - 16, sy); ctx.lineTo(x + w - 5, sy); ctx.stroke();
    text(ctx, String(Math.round(v)), x + w - 21, sy + 5, 14, danger ? PALETTE.red : '#cfe9f7', 'right', 700);
  }
  ctx.restore();
  ctx.fillStyle = '#0e2c3f';
  ctx.beginPath(); ctx.roundRect(x + 6, y + h / 2 - 19, w - 12, 38, 7); ctx.fill();
  ctx.strokeStyle = PALETTE.glow; ctx.stroke();
  text(ctx, String(Math.round(value)), x + w / 2 - 8, y + h / 2 + 8, 24, '#ffffff', 'center', 800);
  text(ctx, unit, x + w - 15, y + h / 2 + 7, 11, PALETTE.glow, 'center', 800);
}

function drawMissionCard(ctx, state, w) {
  panel(ctx, 18, 14, 292, 118, 12);
  text(ctx, state.mission.name.toUpperCase(), 34, 42, 17, PALETTE.amber, 'left', 800);
  const obj = objective(state);
  const label = obj.isRunway ? 'Land on the ice strip' :
    `Ring ${state.ringIndex + 1} of ${state.rings.length} · parcel aboard`;
  text(ctx, label, 34, 68, 16, '#eaf6ff', 'left', 700);
  text(ctx, `${(obj.distanceM / 1000).toFixed(1)} km · brg ${pad3(obj.bearingDeg)}° · ` +
    `${obj.altDeltaM >= 0 ? 'climb' : 'descend'} ${Math.abs(Math.round(obj.altDeltaM * M_TO_FT))} ft`,
    34, 92, 14, '#a9cadd');
  for (let i = 0; i < state.rings.length; i++) {
    ctx.fillStyle = state.rings[i].done ? PALETTE.glow :
      i === state.ringIndex ? PALETTE.amber : 'rgba(170,205,225,0.35)';
    ctx.beginPath(); ctx.arc(42 + i * 24, 114, 7, 0, 7); ctx.fill();
  }
  text(ctx, '🛬', 42 + state.rings.length * 24 + 4, 120, 15, '#eaf6ff');
}

function drawScoreCard(ctx, state, w) {
  panel(ctx, w - 236, 14, 218, 118, 12);
  text(ctx, 'SCORE', w - 220, 40, 13, '#a9cadd', 'left', 800);
  text(ctx, state.score.toLocaleString('en-US'), w - 34, 46, 30, '#ffffff', 'right', 800);
  text(ctx, `⏱ ${clock(state.elapsed)} / par ${clock(state.mission.parSec)}`, w - 220, 74, 15, '#cfe9f7');
  text(ctx, `Wind ${state.mission.windKt} kt · combo ×${state.combo}`, w - 220, 98, 14, '#a9cadd');
  text(ctx, state.camera === 'chase' ? 'CHASE CAM · C cockpit' : 'COCKPIT · C chase',
    w - 220, 120, 12, PALETTE.glow, 'left', 700);
}

function gaugeBar(ctx, x, y, w, label, frac, color, value) {
  text(ctx, label, x, y + 4, 11, '#a9cadd', 'left', 800);
  ctx.fillStyle = 'rgba(120,170,200,0.25)';
  ctx.beginPath(); ctx.roundRect(x + 52, y - 8, w, 13, 6); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x + 52, y - 8, Math.max(4, w * Math.max(0, Math.min(1, frac))), 13, 6); ctx.fill();
  text(ctx, value, x + 60 + w, y + 4, 12, '#eaf6ff', 'left', 700);
}

function drawInstrumentPanel(ctx, state, w, h, t) {
  const pw = Math.min(640, w * 0.58), x = w / 2 - pw / 2, y = h - 132;
  panel(ctx, x, y, pw, 118, 16);
  // Artificial horizon.
  const hx = x + 76, hy = y + 59, hr = 47;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-state.roll);
  const pitchPx = state.pitch * 90;
  ctx.fillStyle = '#2e7fb8'; ctx.fillRect(-hr - 8, -hr - 8 + pitchPx, hr * 2 + 16, hr + 8);
  ctx.fillStyle = '#7a5a38'; ctx.fillRect(-hr - 8, pitchPx, hr * 2 + 16, hr + 8);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-hr, pitchPx); ctx.lineTo(hr, pitchPx); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = PALETTE.line; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.stroke();
  ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hx - 30, hy); ctx.lineTo(hx - 10, hy); ctx.lineTo(hx, hy + 7);
  ctx.lineTo(hx + 10, hy); ctx.lineTo(hx + 30, hy); ctx.stroke();
  text(ctx, 'ATT', hx, y + 116, 10, '#a9cadd', 'center', 800);

  const bx = x + 148, bw = pw - 392;
  gaugeBar(ctx, bx, y + 30, bw, 'THR', state.throttle, PALETTE.amber, `${Math.round(state.throttle * 100)}%`);
  gaugeBar(ctx, bx, y + 58, bw, 'FUEL', state.fuel / 100,
    state.fuel < 15 ? PALETTE.red : PALETTE.glow, `${Math.round(state.fuel)}%`);
  gaugeBar(ctx, bx, y + 86, bw, 'HULL', state.hull / 100,
    state.hull < 40 ? PALETTE.red : '#7ec8f2', `${Math.round(state.hull)}%`);
  text(ctx, `VS ${state.verticalFpm >= 0 ? '+' : ''}${Math.round(state.verticalFpm)} fpm`,
    bx + 52, y + 112, 13, '#cfe9f7', 'left', 700);

  // Gear / flap / stall lamps.
  const lx = x + pw - 118;
  const lamp = (ly, label, on, color) => {
    ctx.fillStyle = on ? color : 'rgba(120,150,170,0.3)';
    ctx.shadowColor = color; ctx.shadowBlur = on ? 12 : 0;
    ctx.beginPath(); ctx.arc(lx, ly, 8, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    text(ctx, label, lx + 15, ly + 5, 13, on ? '#ffffff' : '#8fb2c6', 'left', 800);
  };
  lamp(y + 30, state.gearDown ? 'GEAR ▼' : 'GEAR ▲', state.gearDown, '#38f28a');
  lamp(y + 58, `FLAP ${state.flaps}`, state.flaps > 0, PALETTE.amber);
  lamp(y + 86, 'STALL', state.stalled && Math.sin(t * 9) > -0.4, PALETTE.red);
}

function drawMinimap(ctx, state, w, h) {
  const mw = 176, mh = 176, x = w - mw - 18, y = h - mh - 18;
  panel(ctx, x, y, mw, mh, 12);
  const toMap = (wx, wy) => [
    x + mw / 2 + (wx - state.x) * 0.0075,
    y + mh / 2 - (wy - state.y) * 0.0075,
  ];
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 4, y + 4, mw - 8, mh - 8, 9); ctx.clip();
  ctx.fillStyle = 'rgba(20,70,96,0.55)'; ctx.fillRect(x, y, mw, mh);
  const [rx, ry] = toMap(WORLD.runway.x, WORLD.runway.y);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(rx - 3, ry - 12, 6, 24);
  state.rings.forEach((ring, i) => {
    const [px, py] = toMap(ring.x, ring.y);
    ctx.strokeStyle = ring.done ? PALETTE.glow : i === state.ringIndex ? PALETTE.amber : '#9fc6da';
    ctx.lineWidth = i === state.ringIndex ? 3 : 2;
    ctx.beginPath(); ctx.arc(px, py, i === state.ringIndex ? 8 : 6, 0, 7); ctx.stroke();
  });
  ctx.translate(x + mw / 2, y + mh / 2);
  ctx.rotate(state.headingDeg * Math.PI / 180);
  ctx.fillStyle = '#ff6b5e';
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, 10); ctx.lineTo(0, 5); ctx.lineTo(-8, 10);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, 'N ↑  CHART', x + 12, y + 20, 12, PALETTE.amber, 'left', 800);
}

function drawObjectiveArrow(ctx, state, w, h) {
  if (state.mode !== 'flying') return;
  const obj = objective(state);
  let rel = obj.bearingDeg - state.headingDeg;
  rel = ((rel + 540) % 360) - 180;
  const cx = w / 2, cy = h * 0.36;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rel * Math.PI / 180);
  ctx.fillStyle = obj.isRunway ? PALETTE.amber : PALETTE.glow;
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(11, -12); ctx.lineTo(-11, -12);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawTitle(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(4,16,28,0.42)'; ctx.fillRect(0, 0, w, h);
  const pw = Math.min(760, w * 0.9), x = w / 2 - pw / 2, y = h * 0.13;
  panel(ctx, x, y, pw, h * 0.72, 22);
  text(ctx, '✦ NORTHLIGHT COURIER ✦', w / 2, y + 66, 44, '#ffffff', 'center', 900);
  text(ctx, 'Fly the mail through aurora rings over a frozen fjord — then land her on the ice.',
    w / 2, y + 100, 17, '#cfe9f7', 'center');
  MISSIONS.forEach((m, i) => {
    const my = y + 128 + i * 78;
    const selected = state.mission.id === m.id;
    ctx.beginPath(); ctx.roundRect(x + 42, my, pw - 84, 64, 13);
    ctx.fillStyle = selected ? 'rgba(126,240,201,0.20)' : 'rgba(90,140,175,0.14)'; ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.glow : 'rgba(150,200,230,0.35)';
    ctx.lineWidth = selected ? 2.4 : 1.2; ctx.stroke();
    text(ctx, m.name, x + 66, my + 29, 20, selected ? PALETTE.glow : '#eaf6ff', 'left', 800);
    text(ctx, m.brief, x + 66, my + 52, 15, '#b9d6e8');
    text(ctx, `fuel ${m.fuel}% · wind ${m.windKt}kt`, x + pw - 66, my + 29, 14, PALETTE.amber, 'right', 700);
  });
  const cy = y + 128 + 3 * 78 + 16;
  text(ctx, 'Mouse / ↑↓←→ steer · W/S throttle · A/D rudder · G gear · F flaps · C camera',
    w / 2, cy, 16, '#eaf6ff', 'center', 700);
  text(ctx, 'P pause · R restart · M mute — mind the stall, the fuel, and the mountains.',
    w / 2, cy + 27, 15, '#a9cadd', 'center');
  ctx.beginPath(); ctx.roundRect(w / 2 - 170, cy + 44, 340, 52, 14);
  ctx.fillStyle = '#c63a2e'; ctx.fill();
  ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '▶  TAKE OFF  (Enter)', w / 2, cy + 78, 22, '#ffffff', 'center', 900);
}

export function drawEndScreen(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(4,16,28,0.5)'; ctx.fillRect(0, 0, w, h);
  const pw = Math.min(640, w * 0.9), x = w / 2 - pw / 2, y = h * 0.16;
  panel(ctx, x, y, pw, h * 0.66, 22);
  if (state.mode === 'landed') {
    const L = state.landed;
    text(ctx, '🛬 DELIVERED!', w / 2, y + 72, 42, PALETTE.glow, 'center', 900);
    text(ctx, L.quality.label, w / 2, y + 108, 19, '#eaf6ff', 'center', 700);
    const rows = [
      ['Rings & flying', state.score], ['Landing', L.quality.points],
      ['Fuel remaining', L.fuelBonus], ['Hull intact', L.hullBonus],
      ['Beat the par clock', L.timeBonus],
    ];
    rows.forEach(([label, pts], i) => {
      text(ctx, label, x + 90, y + 158 + i * 36, 17, '#cfe9f7');
      text(ctx, pts.toLocaleString('en-US'), x + pw - 90, y + 158 + i * 36, 17, '#ffffff', 'right', 800);
    });
    text(ctx, `TOTAL  ${L.total.toLocaleString('en-US')}`, w / 2, y + 368, 32, PALETTE.amber, 'center', 900);
    text(ctx, gradeFor(L.total, state.mission), w / 2, y + 404, 18, PALETTE.glow, 'center', 800);
  } else {
    text(ctx, '💥 DOWN IN THE NORTH', w / 2, y + 84, 38, PALETTE.red, 'center', 900);
    text(ctx, state.crashWhy ?? 'The fjord keeps another secret.', w / 2, y + 128, 19, '#eaf6ff', 'center');
    text(ctx, `Rings cleared ${state.ringIndex}/${state.rings.length} · score ${state.score.toLocaleString('en-US')}`,
      w / 2, y + 190, 18, '#cfe9f7', 'center', 700);
    text(ctx, 'The rescue sled is already harnessing the dogs.', w / 2, y + 232, 16, '#a9cadd', 'center');
  }
  text(ctx, 'Enter — fly again · 1/2/3 — choose sortie · Esc — title',
    w / 2, y + h * 0.66 - 34, 16, '#eaf6ff', 'center', 700);
}

export function drawPaused(ctx, w, h) {
  ctx.fillStyle = 'rgba(4,16,28,0.45)'; ctx.fillRect(0, 0, w, h);
  text(ctx, '⏸ PAUSED', w / 2, h * 0.46, 44, '#ffffff', 'center', 900);
  text(ctx, 'P or Enter to resume · R to restart', w / 2, h * 0.46 + 42, 17, '#cfe9f7', 'center');
}
