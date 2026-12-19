// Deterministic fjord terrain: a winding water channel, snow peaks, pine
// benches, scattered islets, and a flattened frozen-lake runway plateau.
import { WORLD } from './config.js';

function hashNoise(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function smoothNoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hashNoise(xi, yi), b = hashNoise(xi + 1, yi);
  const c = hashNoise(xi, yi + 1), d = hashNoise(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fjordCenter(y) {
  return Math.sin(y * 0.00042) * 900 + Math.sin(y * 0.0011 + 1.7) * 320;
}

const ISLETS = [
  [-1500, -900, 520, 90], [1750, 300, 640, 130], [-2100, 1900, 760, 180],
  [2300, 2900, 700, 150], [-900, 4200, 560, 110], [1500, 5400, 820, 200],
  [-2600, 6600, 900, 240], [900, 7600, 620, 120],
];

export function terrainHeight(x, y) {
  const dx = Math.abs(x - fjordCenter(y));
  const channel = Math.max(0, (dx - 620) / 1500);
  let h = Math.pow(channel, 1.65) * 780;
  h += smoothNoise(x * 0.00045, y * 0.00045) * 340 * Math.min(1, channel + 0.15);
  h += smoothNoise(x * 0.0022 + 9, y * 0.0022) * 46;
  for (const [ix, iy, r, peak] of ISLETS) {
    const d = Math.hypot(x - ix, y - iy) / r;
    if (d < 1) h += Math.pow(1 - d, 1.6) * peak;
  }
  if (dx < 620) h = Math.min(h, -6 + smoothNoise(x * 0.004, y * 0.004) * 5);
  // Frozen-lake plateau carrying the runway: blend every height toward it.
  const rx = Math.abs(x - WORLD.runway.x), ry = Math.abs(y - WORLD.runway.y);
  const blend = Math.max(0, 1 - Math.max(rx / 620, ry / 980));
  if (blend > 0) h = h * (1 - blend) + WORLD.runway.elevation * blend;
  return h;
}

export function surfaceKind(height, slope) {
  if (height < 2) return 'water';
  if (height < 26) return 'shore';
  if (height < 190 && slope < 0.55) return 'pine';
  if (height < 430) return 'rock';
  return 'snow';
}

export function onRunway(x, y) {
  const r = WORLD.runway;
  return Math.abs(x - r.x) <= r.width / 2 + 6 && Math.abs(y - r.y) <= r.length / 2;
}
