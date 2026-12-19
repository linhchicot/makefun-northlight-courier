// Headless flight-model tests: ring capture, stall, fuel, landing, crash.
import assert from 'node:assert/strict';
import test from 'node:test';
import { MISSIONS, WORLD } from '../game/src/config.js';
import { startState } from '../game/src/missions.js';
import { objective, stepFlight } from '../game/src/physics.js';
import { terrainHeight } from '../game/src/terrain.js';

const level = { pitch: 0, roll: 0, rudder: 0, throttleDelta: 0 };
function flying(mission = MISSIONS[0]) {
  const s = startState(mission);
  s.mode = 'flying';
  return s;
}

test('terrain: fjord is water, flanks rise, runway plateau is flat', () => {
  assert.ok(terrainHeight(0, 1500) < 60);
  assert.ok(Math.abs(terrainHeight(WORLD.runway.x, WORLD.runway.y) - WORLD.runway.elevation) < 1);
  assert.ok(terrainHeight(4200, 1500) > 250);
});

test('course: rings ascend the fjord above the ground', () => {
  const s = flying();
  assert.equal(s.rings.length, 6);
  for (const ring of s.rings) assert.ok(ring.altM > Math.max(0, terrainHeight(ring.x, ring.y)) + 120);
  assert.ok(objective(s).distanceM > 500);
});

test('ring capture scores and advances the objective', () => {
  const s = flying();
  const ring = s.rings[0];
  s.x = ring.x; s.y = ring.y - 30; s.altM = ring.altM; s.speedKt = 120;
  for (let i = 0; i < 30 && s.ringIndex === 0; i++) stepFlight(s, level, 1 / 60);
  assert.equal(s.ringIndex, 1);
  assert.ok(s.score >= 700);
  assert.equal(s.parcels, 5);
});

test('slow flight stalls and drops the nose; power recovers speed', () => {
  const s = flying();
  s.speedKt = 40; s.throttle = 0; s.altM = 900;
  stepFlight(s, level, 1 / 30);
  assert.equal(s.stalled, true);
  assert.match(s.warning, /STALL/);
  const before = s.speedKt;
  s.throttle = 1;
  for (let i = 0; i < 240; i++) stepFlight(s, { ...level, pitch: -0.4 }, 1 / 60);
  assert.ok(s.speedKt > before + 25);
});

test('banked turn changes heading and fuel burns with throttle', () => {
  const s = flying();
  const fuel0 = s.fuel, hdg0 = s.headingDeg;
  for (let i = 0; i < 180; i++) stepFlight(s, { ...level, roll: 0.8 }, 1 / 60);
  assert.ok(Math.abs(s.headingDeg - hdg0) > 25);
  assert.ok(s.fuel < fuel0 - 1);
});

test('gentle aligned touchdown on the strip after all rings lands', () => {
  const s = flying();
  s.rings.forEach((r) => { r.done = true; });
  s.ringIndex = s.rings.length;
  s.x = WORLD.runway.x; s.y = WORLD.runway.y - 200;
  s.altM = WORLD.runway.elevation + 5; s.headingDeg = 0;
  s.speedKt = 72; s.throttle = 0.15; s.pitch = -0.03; s.verticalFpm = -180;
  for (let i = 0; i < 240 && s.mode === 'flying'; i++) stepFlight(s, level, 1 / 60);
  assert.equal(s.mode, 'landed');
  assert.ok(s.landed.total > s.score);
});

test('flying into a mountainside crashes', () => {
  const s = flying();
  s.x = 4200; s.y = 1500; s.altM = terrainHeight(4200, 1500) + 3;
  s.headingDeg = 90; s.speedKt = 130;
  stepFlight(s, level, 1 / 60);
  assert.equal(s.mode, 'crashed');
  assert.equal(s.hull, 0);
});
