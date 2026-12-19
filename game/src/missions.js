// Sortie construction: ring courses that follow the fjord, plus scoring.
import { WORLD } from './config.js';
import { fjordCenter, terrainHeight } from './terrain.js';

export function buildCourse(mission) {
  const rings = [];
  for (let i = 0; i < mission.rings; i++) {
    const y = -1250 + i * 1180 + (i % 2) * 240;
    const sway = Math.sin(i * 2.35 + mission.sky) * 430;
    const x = fjordCenter(y) + sway;
    const ground = Math.max(0, terrainHeight(x, y));
    const altM = ground + 215 + (i % 3) * 85 + mission.sky * 25;
    rings.push({ x, y, altM, radiusM: 62, done: false, index: i });
  }
  return rings;
}

export function startState(mission) {
  return {
    mode: 'title', mission, camera: 'chase',
    x: WORLD.runway.x, y: WORLD.runway.y - 1500, altM: 330,
    headingDeg: 4, speedKt: 112, throttle: 0.68,
    pitch: 0.04, roll: 0, verticalFpm: 120,
    fuel: mission.fuel, hull: 100, score: 0, parcels: mission.rings,
    rings: buildCourse(mission), ringIndex: 0,
    elapsed: 0, gearDown: true, flaps: 0, stalled: false,
    warning: '', message: '', messageT: 0, shake: 0,
    windDeg: 285 + mission.sky * 35, gustPhase: 0,
    landed: null, bestCombo: 0, combo: 0, cleanRings: 0,
  };
}

export function scoreLanding(state, quality) {
  const fuelBonus = Math.round(state.fuel * 6);
  const hullBonus = Math.round(state.hull * 4);
  const timeBonus = Math.max(0, Math.round((state.mission.parSec - state.elapsed) * 5));
  const total = state.score + quality.points + fuelBonus + hullBonus + timeBonus;
  return { quality, fuelBonus, hullBonus, timeBonus, total };
}

export function gradeFor(total, mission) {
  const par = mission.rings * 1000 + 2400;
  if (total >= par) return 'S — Postmaster of the Northlight';
  if (total >= par * 0.78) return 'A — Aurora regular';
  if (total >= par * 0.55) return 'B — Fjord-worthy';
  if (total >= par * 0.32) return 'C — Delivered, eventually';
  return 'D — The parcels survived. Mostly.';
}
