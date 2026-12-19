// Keyboard + mouse controls. Mouse position steers when it has moved
// recently; arrow keys always work and blend with the mouse.
export function createInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false, lastMove: -1e9 };
  const state = { pitch: 0, roll: 0, rudder: 0, throttleDelta: 0 };

  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat) hooks.onKey(k);
    keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
    mouse.active = true;
    mouse.lastMove = performance.now();
  });
  canvas.addEventListener('pointerdown', (e) => hooks.onPointer(e.clientX, e.clientY));

  function poll(nowMs) {
    const keyPitch = (keys.has('arrowup') ? 1 : 0) - (keys.has('arrowdown') ? 1 : 0);
    const keyRoll = (keys.has('arrowright') ? 1 : 0) - (keys.has('arrowleft') ? 1 : 0);
    const mouseFresh = mouse.active && nowMs - mouse.lastMove < 6000;
    const dead = (v) => Math.abs(v) < 0.08 ? 0 : v;
    state.pitch = keyPitch || (mouseFresh ? dead(-mouse.y) * 0.9 : 0);
    state.roll = keyRoll || (mouseFresh ? dead(mouse.x) * 1.05 : 0);
    state.rudder = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
    state.throttleDelta = (keys.has('w') || keys.has('shift') ? 1 : 0) -
      (keys.has('s') || keys.has('control') ? 1 : 0);
    return state;
  }
  return { poll, keys };
}
