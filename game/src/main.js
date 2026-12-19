// Northlight Courier — game loop, mode transitions and rendering order.
import { MISSIONS } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { startState } from './missions.js';
import { stepFlight } from './physics.js';
import { drawChasePlane, drawCockpitFrame, drawPlaneShadow } from './render-plane.js';
import {
  drawCloudsAndSnow, drawPinesAndStations, drawRings, drawRunway,
  drawSky, drawTerrain, makeProjector,
} from './render-world.js';
import { drawEndScreen, drawHud, drawPaused, drawTitle } from './hud.js';
import { applyShotPose } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = createAudio();
const params = new URLSearchParams(location.search);
let missionIndex = Math.min(2, Math.max(0, Number(params.get('mission') ?? 0) || 0));
let state = startState(MISSIONS[missionIndex]);
const shotMode = applyShotPose(state, params.get('shot'));
let paused = false;
let warnCooldown = 0;

function resize() {
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

function reset(index = missionIndex, mode = 'flying') {
  missionIndex = index;
  state = startState(MISSIONS[missionIndex]);
  state.mode = mode;
  paused = false;
  status.textContent = `${state.mission.name}: ${state.mission.brief}`;
}

function onKey(k) {
  audio.unlock();
  if (k === '1' || k === '2' || k === '3') {
    reset(Number(k) - 1, state.mode === 'title' ? 'title' : 'flying');
  } else if (k === 'enter') {
    if (paused) paused = false;
    else if (state.mode !== 'flying') reset(missionIndex, 'flying');
  } else if (k === 'escape') reset(missionIndex, 'title');
  else if (k === 'r') reset(missionIndex, 'flying');
  else if (k === 'p') { if (state.mode === 'flying') paused = !paused; }
  else if (k === 'c') state.camera = state.camera === 'chase' ? 'cockpit' : 'chase';
  else if (k === 'g') { state.gearDown = !state.gearDown; state.message = state.gearDown ? 'Gear down ▼' : 'Gear up ▲'; state.messageT = 1.4; }
  else if (k === 'f') { state.flaps = (state.flaps + 1) % 3; state.message = `Flaps ${state.flaps}`; state.messageT = 1.4; }
  else if (k === 'm') { state.message = audio.toggleMute() ? 'Muted' : 'Sound on'; state.messageT = 1.4; }
}

function onPointer(x, y) {
  audio.unlock();
  if (state.mode === 'title') {
    const pw = Math.min(760, innerWidth * 0.9);
    const left = innerWidth / 2 - pw / 2, top = innerHeight * 0.13;
    for (let i = 0; i < 3; i++) {
      const my = top + 128 + i * 78;
      if (x > left + 42 && x < left + pw - 42 && y > my && y < my + 64) reset(i, 'title');
    }
    const buttonY = top + 128 + 3 * 78 + 60;
    if (Math.abs(x - innerWidth / 2) < 170 && y > buttonY && y < buttonY + 52) reset(missionIndex, 'flying');
  } else if (state.mode !== 'flying') reset(missionIndex, 'flying');
}

const input = createInput(canvas, { onKey, onPointer });
let last = performance.now();
let announcedMode = state.mode;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (!shotMode && !paused) {
    const before = state.mode;
    stepFlight(state, input.poll(now), dt);
    if (state.justRang) { audio.ring(state.combo > 0); state.justRang = false; }
    if (before === 'flying' && state.mode === 'landed') { audio.thump(); audio.fanfare(); }
    if (before === 'flying' && state.mode === 'crashed') audio.thump();
    warnCooldown -= dt;
    if (state.warning && warnCooldown <= 0) { audio.warn(); warnCooldown = 1.6; }
  }
  audio.update(state);
  if (state.mode !== announcedMode) {
    announcedMode = state.mode;
    status.textContent = state.mode === 'landed' ? 'Delivered and landed.' :
      state.mode === 'crashed' ? `Crashed: ${state.crashWhy}` : state.mode;
  }
  render(t);
  requestAnimationFrame(frame);
}

function render(t) {
  const w = canvas.width, h = canvas.height;
  const project = makeProjector(state, w, h);
  drawSky(ctx, state, w, h, t, project.horizonY);
  drawTerrain(ctx, state, project, w, h, t);
  drawRunway(ctx, state, project, t);
  drawPinesAndStations(ctx, state, project);
  drawRings(ctx, state, project, t);
  drawCloudsAndSnow(ctx, state, project, w, h, t);
  if (state.camera === 'chase') {
    drawPlaneShadow(ctx, state, project);
    drawChasePlane(ctx, state, w, h, t);
  } else {
    drawCockpitFrame(ctx, state, w, h, t);
  }
  drawHud(ctx, state, w, h, t);
  if (state.mode === 'title') drawTitle(ctx, state, w, h);
  if (state.mode === 'landed' || state.mode === 'crashed') drawEndScreen(ctx, state, w, h);
  if (paused) drawPaused(ctx, w, h);
}

status.textContent = 'Northlight Courier. Press Enter to take off.';
requestAnimationFrame(frame);
