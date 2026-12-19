// Chase/cockpit projection and the world itself: aurora sky, projected
// fjord mesh, frozen runway, glowing delivery rings, pines and stations.
import { WORLD } from './config.js';
import { surfaceKind, terrainHeight } from './terrain.js';

const SKIES = [
  { top: '#10294d', mid: '#1d5f74', low: '#e8a06a', fog: '#8fa8b8', aurora: '#5df2b0' },
  { top: '#050d2b', mid: '#123a5e', low: '#3d7ea6', fog: '#5d86a3', aurora: '#7ef0c9' },
  { top: '#33475e', mid: '#6d8aa3', low: '#d9e4e8', fog: '#c3d2da', aurora: '#a8e6cf' },
];
const SURFACE = {
  water: [22, 88, 116], shore: [198, 216, 226], pine: [34, 86, 70],
  rock: [82, 98, 118], snow: [234, 242, 248],
};

export function makeProjector(state, w, h) {
  const rad = state.headingDeg * Math.PI / 180;
  const fwd = { x: Math.sin(rad), y: Math.cos(rad) };
  const right = { x: fwd.y, y: -fwd.x };
  const camAlt = state.altM + (state.camera === 'chase' ? 17 : 3);
  const focal = h * 1.02;
  const horizonY = h * 0.44 + state.pitch * h * 0.55;
  const tilt = -state.roll * 0.5;
  const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
  function project(x, y, z) {
    const dx = x - state.x, dy = y - state.y;
    const forward = dx * fwd.x + dy * fwd.y;
    const lateral = dx * right.x + dy * right.y;
    if (forward < 8) return null;
    const scale = focal / forward;
    let sx = w / 2 + lateral * scale;
    let sy = horizonY + (camAlt - z) * scale;
    const ox = sx - w / 2, oy = sy - h / 2;
    sx = w / 2 + ox * cosT - oy * sinT;
    sy = h / 2 + ox * sinT + oy * cosT;
    return { x: sx, y: sy, forward, scale };
  }
  project.fwd = fwd; project.right = right; project.horizonY = horizonY;
  return project;
}

function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }

export function drawSky(ctx, state, w, h, t, horizonY = h * 0.44) {
  const sky = SKIES[state.mission.sky];
  const grad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  grad.addColorStop(0, sky.top); grad.addColorStop(0.55, sky.mid); grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  // Ground haze below the horizon so the near field never shows bare sky.
  const ground = ctx.createLinearGradient(0, horizonY, 0, h);
  ground.addColorStop(0, sky.fog); ground.addColorStop(1, '#274b57');
  ctx.fillStyle = ground; ctx.fillRect(0, horizonY, w, h - horizonY);
  // Stars drift against heading; the moon rides high right.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 150; i++) {
    const sx = ((hash(i) * w * 1.6 - state.headingDeg * 2.2) % (w * 1.6) + w * 1.6) % (w * 1.6) - w * 0.3;
    const sy = hash(i + 400) * h * 0.42;
    ctx.globalAlpha = 0.25 + hash(i + 800) * 0.7;
    ctx.fillRect(sx, sy, hash(i + 9) > 0.9 ? 2.4 : 1.3, 1.3);
  }
  ctx.globalAlpha = 1;
  const moonX = w * 0.82 - Math.sin(state.headingDeg * Math.PI / 180) * 60;
  ctx.fillStyle = '#f6ecd2';
  ctx.beginPath(); ctx.arc(moonX, h * 0.14, 27, 0, 7); ctx.fill();
  ctx.fillStyle = sky.top;
  ctx.beginPath(); ctx.arc(moonX + 13, h * 0.14 - 7, 23, 0, 7); ctx.fill();
  drawAurora(ctx, sky, w, h, t);
  drawFarPeaks(ctx, state, sky, w, h);
}

function drawAurora(ctx, sky, w, h, t) {
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = -40; x <= w + 40; x += 26) {
      const y = h * (0.10 + band * 0.075) +
        Math.sin(x * 0.0042 + t * 0.35 + band * 1.7) * 34 +
        Math.sin(x * 0.011 - t * 0.22) * 13;
      x === -40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let x = w + 40; x >= -40; x -= 26) {
      const y = h * (0.10 + band * 0.075) + 74 + band * 22 +
        Math.sin(x * 0.0042 + t * 0.35 + band * 1.7) * 34;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, h * 0.05, 0, h * 0.42);
    g.addColorStop(0, sky.aurora + '88'); g.addColorStop(1, sky.aurora + '00');
    ctx.fillStyle = g; ctx.fill();
  }
}

function drawFarPeaks(ctx, state, sky, w, h) {
  ctx.beginPath(); ctx.moveTo(0, h * 0.52);
  for (let x = 0; x <= w; x += 34) {
    const n = hash(Math.floor((x + state.headingDeg * 9) / 34));
    ctx.lineTo(x, h * (0.52 - 0.05 - n * 0.13));
  }
  ctx.lineTo(w, h * 0.56); ctx.lineTo(0, h * 0.56); ctx.closePath();
  ctx.fillStyle = 'rgba(24,48,72,0.55)'; ctx.fill();
  ctx.fillStyle = sky.fog + '33'; ctx.fillRect(0, h * 0.47, w, h * 0.1);
}

function fogColor(rgb, dist, sky) {
  const f = Math.min(0.82, dist / 7200);
  const fog = [parseInt(sky.fog.slice(1, 3), 16), parseInt(sky.fog.slice(3, 5), 16), parseInt(sky.fog.slice(5, 7), 16)];
  return `rgb(${rgb.map((c, i) => Math.round(c + (fog[i] - c) * f)).join(',')})`;
}

export function drawTerrain(ctx, state, project, w, h, t) {
  const sky = SKIES[state.mission.sky];
  const rows = [26, 48, 78, 120, 178, 262, 384, 562, 820, 1190, 1720, 2480, 3550, 5050, 7100];
  const cols = 27;
  const grid = rows.map((dist) => {
    const halfWidth = dist * 1.55 + 60;
    const pts = [];
    for (let c = 0; c < cols; c++) {
      const lat = -halfWidth + (2 * halfWidth * c) / (cols - 1);
      const wx = state.x + project.fwd.x * dist + project.right.x * lat;
      const wy = state.y + project.fwd.y * dist + project.right.y * lat;
      const z = terrainHeight(wx, wy);
      pts.push({ p: project(wx, wy, Math.max(z, -2)), z, wx, wy, dist });
    }
    return pts;
  });
  for (let r = grid.length - 2; r >= 0; r--) {
    for (let c = 0; c < cols - 1; c++) {
      const a = grid[r][c], b = grid[r][c + 1], d = grid[r + 1][c + 1], e = grid[r + 1][c];
      if (!a.p || !b.p || !d.p || !e.p) continue;
      const zAvg = (a.z + b.z + d.z + e.z) / 4;
      const slope = Math.abs(b.z - a.z) / Math.max(30, a.dist * 0.18);
      let rgb = SURFACE[surfaceKind(zAvg, slope)];
      if (zAvg < 2) { // water shimmer
        const glint = 0.5 + 0.5 * Math.sin(a.wx * 0.02 + a.wy * 0.013 + t * 1.6);
        rgb = [rgb[0] + glint * 26, rgb[1] + glint * 34, rgb[2] + glint * 30];
      }
      const jitter = 0.93 + hash(Math.round(a.wx / 40) * 3 + Math.round(a.wy / 40)) * 0.14;
      const shade = (0.82 + Math.min(0.3, Math.max(0, (b.z - a.z)) / 260)) * jitter;
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y);
      ctx.lineTo(d.p.x, d.p.y); ctx.lineTo(e.p.x, e.p.y);
      ctx.closePath();
      ctx.fillStyle = fogColor(rgb.map((v) => Math.min(255, v * shade)), a.dist, sky);
      ctx.fill();
    }
  }
}

export function drawRunway(ctx, state, project, t) {
  const r = WORLD.runway;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) =>
    project(r.x + sx * r.width / 2, r.y + sy * r.length / 2, r.elevation + 1));
  if (corners.some((p) => !p)) return;
  ctx.beginPath();
  corners.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath();
  ctx.fillStyle = '#33424f'; ctx.fill();
  ctx.strokeStyle = 'rgba(190,235,255,0.9)'; ctx.lineWidth = 2; ctx.stroke();
  // Threshold bars, centreline dashes and blinking edge lights.
  for (let i = 0; i <= 10; i++) {
    const y = r.y - r.length / 2 + (r.length * i) / 10;
    const a = project(r.x - r.width / 2, y, r.elevation + 1.4);
    const b = project(r.x + r.width / 2, y, r.elevation + 1.4);
    if (!a || !b) continue;
    ctx.strokeStyle = i % 5 === 0 ? 'rgba(255,255,255,0.95)' : 'rgba(255,220,150,0.55)';
    ctx.lineWidth = Math.max(1, a.scale * 1.6);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    for (const side of [-1, 1]) {
      const lamp = project(r.x + side * (r.width / 2 + 5), y, r.elevation + 3);
      if (!lamp) continue;
      const on = Math.sin(t * 4 + i) > -0.2;
      ctx.fillStyle = on ? '#ffd98a' : '#8a6a3a';
      ctx.beginPath(); ctx.arc(lamp.x, lamp.y, Math.max(1.6, lamp.scale * 1.5), 0, 7); ctx.fill();
    }
  }
  const label = project(r.x, r.y - r.length / 2 - 90, r.elevation + 30);
  if (label && label.forward < 4200) {
    ctx.font = `700 ${Math.max(11, Math.min(22, label.scale * 16))}px system-ui`;
    ctx.textAlign = 'center'; ctx.fillStyle = '#dff4ff';
    ctx.fillText('NORTHLIGHT ICE STRIP', label.x, label.y);
  }
}

export function drawRings(ctx, state, project, t) {
  const sorted = [...state.rings].sort((a, b) =>
    Math.hypot(b.x - state.x, b.y - state.y) - Math.hypot(a.x - state.x, a.y - state.y));
  for (const ring of sorted) {
    const p = project(ring.x, ring.y, ring.altM);
    if (!p || p.forward > 9000) continue;
    const isNext = ring.index === state.ringIndex;
    const radius = Math.max(5, ring.radiusM * p.scale);
    if (isNext) { // beacon column so the objective reads at a glance
      const ground = project(ring.x, ring.y, Math.max(0, terrainHeight(ring.x, ring.y)));
      if (ground) {
        const g = ctx.createLinearGradient(0, p.y, 0, ground.y);
        g.addColorStop(0, 'rgba(126,240,201,0.5)'); g.addColorStop(1, 'rgba(126,240,201,0)');
        ctx.fillStyle = g;
        ctx.fillRect(p.x - radius * 0.16, p.y, radius * 0.32, ground.y - p.y);
      }
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-state.roll * 0.35);
    const pulse = isNext ? 1 + Math.sin(t * 4.5) * 0.045 : 1;
    ctx.scale(pulse, pulse * 0.96);
    ctx.shadowColor = ring.done ? '#3d7ea6' : isNext ? '#7ef0c9' : '#ffc46b';
    ctx.shadowBlur = isNext ? 26 : 12;
    ctx.strokeStyle = ring.done ? 'rgba(110,170,205,0.5)' : isNext ? '#7ef0c9' : '#ffc46b';
    ctx.lineWidth = Math.max(2.5, radius * 0.085);
    ctx.setLineDash([radius * 0.55, radius * 0.16]);
    ctx.lineDashOffset = -t * radius * 0.7;
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(1, radius * 0.028);
    ctx.beginPath(); ctx.arc(0, 0, radius * 0.9, 0, 7); ctx.stroke();
    ctx.restore();
    if (isNext && p.forward < 5200) {
      ctx.font = '700 15px system-ui'; ctx.textAlign = 'center';
      ctx.fillStyle = '#eafff5';
      ctx.fillText(`RING ${ring.index + 1} · ${Math.round(p.forward)} m`, p.x, p.y - radius - 12);
    }
  }
}

export function drawPinesAndStations(ctx, state, project) {
  const cell = 130;
  const cx = Math.round(state.x / cell), cy = Math.round(state.y / cell);
  for (let i = -9; i <= 9; i++) for (let j = -2; j <= 16; j++) {
    const gx = cx + i, gy = cy + j;
    const wx = gx * cell + hash(gx * 31 + gy) * 90;
    const wy = gy * cell + hash(gy * 57 + gx) * 90;
    const z = terrainHeight(wx, wy);
    if (z < 26 || z > 210) continue;
    const p = project(wx, wy, z);
    if (!p || p.forward > 2600) continue;
    const s = Math.max(2, p.scale * 17);
    ctx.fillStyle = 'rgba(16,58,48,0.92)';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x - s * 0.34, p.y);
    ctx.lineTo(p.x + s * 0.34, p.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(240,248,252,0.8)';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x - s * 0.15, p.y - s * 0.62);
    ctx.lineTo(p.x + s * 0.15, p.y - s * 0.62); ctx.closePath(); ctx.fill();
  }
  for (const ring of state.rings) {
    const wx = ring.x + 150, wy = ring.y - 60;
    const z = Math.max(2, terrainHeight(wx, wy));
    const p = project(wx, wy, z);
    if (!p || p.forward > 3400) continue;
    const s = Math.max(3, p.scale * 26);
    ctx.fillStyle = '#7a4632'; ctx.fillRect(p.x - s, p.y - s * 0.62, s * 2, s * 0.62);
    ctx.fillStyle = '#e8f2f7';
    ctx.beginPath();
    ctx.moveTo(p.x - s * 1.15, p.y - s * 0.62); ctx.lineTo(p.x, p.y - s * 1.15);
    ctx.lineTo(p.x + s * 1.15, p.y - s * 0.62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(p.x - s * 0.16, p.y - s * 0.45, s * 0.32, s * 0.3);
  }
}

export function drawCloudsAndSnow(ctx, state, project, w, h, t) {
  for (let i = 0; i < 26; i++) {
    const wx = Math.floor(state.x / 1600) * 1600 + hash(i * 3) * 5200 - 1600;
    const wy = Math.floor(state.y / 1600) * 1600 + hash(i * 7) * 6400 - 600;
    const p = project(wx, wy, 780 + hash(i) * 320);
    if (!p || p.forward > 8000) continue;
    const s = Math.max(12, p.scale * 240);
    ctx.fillStyle = 'rgba(235,244,250,0.20)';
    for (const [ox, oy, r] of [[0, 0, 1], [-0.7, 0.12, 0.66], [0.72, 0.1, 0.72]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * s, p.y + oy * s * 0.3, s * r, s * 0.24 * r, 0, 0, 7); ctx.fill();
    }
  }
  if (state.mission.sky === 2 || state.speedKt > 130) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 70; i++) {
      const x = (hash(i * 13) * w + t * (140 + state.speedKt)) % w;
      const y = (hash(i * 29) * h + t * 260) % h;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 15); ctx.stroke();
    }
  }
}
