// Flight model: throttle/pitch energy exchange, banked turns, stall, wind
// drift and gusts, fuel burn, ring capture, terrain strike and landing.
import { PLANE, WORLD } from './config.js';
import { onRunway, terrainHeight } from './terrain.js';
import { scoreLanding } from './missions.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrapDeg = (d) => ((d % 360) + 360) % 360;
export const KT_TO_MS = 0.514444;
export const M_TO_FT = 3.28084;

export function stepFlight(state, input, dt) {
  if (state.mode !== 'flying') return;
  state.elapsed += dt;
  state.gustPhase += dt;

  // Throttle lever and pitch/roll targets from keyboard + mouse.
  state.throttle = clamp(state.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  const pitchTarget = clamp(input.pitch, -1, 1) * 0.42;
  const rollTarget = clamp(input.roll, -1, 1) * 0.95;
  state.pitch += (pitchTarget - state.pitch) * Math.min(1, dt * 3.2);
  state.roll += (rollTarget - state.roll) * Math.min(1, dt * 4.2);

  // Energy: engine pushes toward a throttle speed, climbing bleeds it off,
  // diving buys it back. Flaps and gear add drag but lower the stall.
  const flapDrag = state.flaps * 9, gearDrag = state.gearDown ? 6 : 0;
  const engineKt = PLANE.minKt + state.throttle * (PLANE.maxKt - PLANE.minKt);
  const gravityKt = -Math.sin(state.pitch) * 62;
  state.speedKt += ((engineKt - flapDrag - gearDrag - state.speedKt) * 0.24 + gravityKt) * dt;
  state.speedKt = clamp(state.speedKt, 18, 205);

  const stallKt = PLANE.stallKt - state.flaps * 7;
  state.stalled = state.speedKt < stallKt;
  if (state.stalled) state.pitch -= dt * 0.55; // nose drops, as it should

  const turnAuthority = clamp(state.speedKt / PLANE.cruiseKt, 0.35, 1.25);
  state.headingDeg = wrapDeg(state.headingDeg +
    Math.sin(state.roll) * PLANE.turnRateDeg * turnAuthority * dt +
    input.rudder * 7 * dt);

  const lift = clamp((state.speedKt - stallKt) / 42, -0.7, 1.25);
  state.verticalFpm = Math.sin(state.pitch) * state.speedKt * 96 * Math.max(0.12, lift)
    - (state.stalled ? 1150 : 0);
  state.altM += (state.verticalFpm / 60 / M_TO_FT) * dt;
  state.altM = Math.min(state.altM, WORLD.ceilingFt / M_TO_FT);

  // Ground track: heading velocity plus mission wind and sinusoidal gusts.
  const rad = state.headingDeg * Math.PI / 180;
  const speedMs = state.speedKt * KT_TO_MS;
  const gust = (Math.sin(state.gustPhase * 1.7) + Math.sin(state.gustPhase * 4.3) * 0.35) *
    state.mission.gust * 5.5;
  const windMs = (state.mission.windKt + gust) * KT_TO_MS;
  const windRad = state.windDeg * Math.PI / 180;
  state.x += (Math.sin(rad) * speedMs + Math.sin(windRad) * windMs) * dt;
  state.y += (Math.cos(rad) * speedMs + Math.cos(windRad) * windMs) * dt;
  state.shake = Math.max(0, state.shake - dt * 2.4) +
    (state.stalled ? dt * 0.5 : 0) + Math.abs(gust) * dt * 0.012;

  // Fuel: idle sip, full-throttle gulp; empty tanks mean a glider.
  if (state.fuel > 0) state.fuel = Math.max(0, state.fuel - dt * (0.16 + state.throttle * 0.62));
  else state.throttle = Math.max(0, state.throttle - dt * 0.4);

  captureRing(state);
  checkGround(state);
  updateWarnings(state);
  if (state.messageT > 0) state.messageT -= dt;
}

function captureRing(state) {
  const ring = state.rings[state.ringIndex];
  if (!ring) return;
  const dist = Math.hypot(state.x - ring.x, state.y - ring.y, state.altM - ring.altM);
  if (dist > ring.radiusM) return;
  ring.done = true;
  state.ringIndex++;
  state.parcels = Math.max(0, state.parcels - 1);
  const centered = dist < ring.radiusM * 0.45;
  state.combo = centered ? state.combo + 1 : 0;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  if (centered) state.cleanRings++;
  const points = 700 + (centered ? 300 : 0) + state.combo * 120;
  state.score += points;
  state.message = centered ? `Clean through! +${points}` : `Parcel away +${points}`;
  state.messageT = 2.4;
  state.justRang = true;
}

function checkGround(state) {
  const ground = Math.max(terrainHeight(state.x, state.y), 0);
  if (state.altM > ground + 4) return;
  state.altM = ground + 4;
  const aligned = Math.min(state.headingDeg, 360 - state.headingDeg) < 16 ||
    Math.abs(state.headingDeg - 180) < 16;
  if (onRunway(state.x, state.y) && state.ringIndex >= state.rings.length) {
    land(state, aligned);
  } else if (onRunway(state.x, state.y) && state.speedKt < 78 && aligned && state.gearDown) {
    state.message = 'Touch-and-go — rings still waiting!';
    state.messageT = 2.4;
    state.altM = ground + 26;
    state.pitch = Math.max(state.pitch, 0.16);
    state.score += 150;
  } else {
    crash(state, ground <= 2 ? 'Ditched in the fjord' : 'Struck the mountainside');
  }
}

function land(state, aligned) {
  const sink = -state.verticalFpm;
  let quality;
  if (!state.gearDown) quality = { label: 'Belly landing on the ice', points: 350 };
  else if (aligned && sink < 260 && state.speedKt < 86) quality = { label: 'Butter-smooth ice landing', points: 1600 };
  else if (aligned && sink < 520 && state.speedKt < 112) quality = { label: 'Firm but honest landing', points: 950 };
  else if (sink < 900) quality = { label: 'Arrived in one piece, roughly', points: 450 };
  else return crash(state, 'Came in far too hot and steep');
  if (!state.gearDown) state.hull = Math.max(12, state.hull - 38);
  state.landed = scoreLanding(state, quality);
  state.mode = 'landed';
}

function crash(state, why) {
  state.hull = 0;
  state.crashWhy = why;
  state.mode = 'crashed';
  state.shake = 1.4;
}

function updateWarnings(state) {
  if (state.stalled) state.warning = 'STALL — nose down, add power';
  else if (state.fuel <= 0) state.warning = 'TANKS DRY — glide for the strip';
  else if (state.fuel < 14) state.warning = 'LOW FUEL';
  else if (state.ringIndex >= state.rings.length && !state.gearDown &&
    state.altM - WORLD.runway.elevation < 160) state.warning = 'GEAR UP — press G';
  else if (state.altM - Math.max(terrainHeight(state.x, state.y), 0) < 55 &&
    state.verticalFpm < -500) state.warning = 'TERRAIN — pull up';
  else state.warning = '';
}

export function objective(state) {
  const ring = state.rings[state.ringIndex];
  const target = ring ?? { x: WORLD.runway.x, y: WORLD.runway.y, altM: WORLD.runway.elevation };
  const dx = target.x - state.x, dy = target.y - state.y;
  return {
    isRunway: !ring,
    distanceM: Math.hypot(dx, dy),
    bearingDeg: wrapDeg(Math.atan2(dx, dy) * 180 / Math.PI),
    altDeltaM: target.altM - state.altM,
  };
}
