// Deterministic screenshot poses (?shot=chase|runway|title|landed): the same
// renderer and state the player sees, parked at a photogenic moment.
import { WORLD } from './config.js';
import { scoreLanding } from './missions.js';

export function applyShotPose(state, shot) {
  if (!shot) return false;
  if (shot === 'title') { state.mode = 'title'; return true; }
  state.mode = 'flying';
  if (shot === 'chase') {
    const ring = state.rings[1];
    state.rings[0].done = true;
    state.ringIndex = 1; state.score = 2450; state.combo = 1; state.elapsed = 58;
    state.x = ring.x - 150; state.y = ring.y - 900; state.altM = ring.altM - 34;
    state.headingDeg = 3; state.speedKt = 124; state.throttle = 0.74;
    state.pitch = 0.05; state.roll = 0.16; state.fuel = 76; state.verticalFpm = 420;
  } else if (shot === 'runway') {
    state.rings.forEach((r) => { r.done = true; });
    state.ringIndex = state.rings.length;
    state.score = 6850; state.elapsed = 176; state.fuel = 34;
    state.x = WORLD.runway.x + 26; state.y = WORLD.runway.y - 820;
    state.altM = WORLD.runway.elevation + 102;
    state.headingDeg = 358; state.speedKt = 84; state.throttle = 0.34;
    state.pitch = -0.06; state.roll = -0.05; state.flaps = 2;
    state.verticalFpm = -430; state.camera = 'cockpit';
  } else if (shot === 'landed') {
    state.rings.forEach((r) => { r.done = true; });
    state.ringIndex = state.rings.length;
    state.score = 6850; state.elapsed = 188; state.fuel = 29; state.hull = 96;
    state.x = WORLD.runway.x; state.y = WORLD.runway.y - 60;
    state.altM = WORLD.runway.elevation + 6;
    state.headingDeg = 2; state.speedKt = 41; state.throttle = 0.08;
    state.landed = scoreLanding(state, { label: 'Butter-smooth ice landing', points: 1600 });
    state.mode = 'landed';
  } else return false;
  return true;
}
