// Fully procedural audio: engine growl, wind wash, ring chimes, warnings.
export function createAudio() {
  let ctx = null, engine = null, engineGain = null, windGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
    const noise = ctx.createBufferSource();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buf; noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = 900;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(band).connect(windGain).connect(ctx.destination);
    noise.start();
  }

  function tone(freq, t0, dur, type = 'sine', gain = 0.16) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t0 + dur);
    o.connect(g).connect(ctx.destination);
    o.start(ctx.currentTime + t0); o.stop(ctx.currentTime + t0 + dur + 0.05);
  }

  return {
    unlock: ensure,
    toggleMute() { muted = !muted; return muted; },
    update(state) {
      if (!ctx) return;
      const flying = state.mode === 'flying' && !muted;
      engine.frequency.value = 52 + state.throttle * 96 + state.speedKt * 0.12;
      engineGain.gain.value = flying ? 0.028 + state.throttle * 0.05 : 0;
      windGain.gain.value = flying ? Math.min(0.09, state.speedKt / 2600) : 0;
    },
    ring(clean) { [660, 880, clean ? 1320 : 990].forEach((f, i) => tone(f, i * 0.09, 0.42)); },
    warn() { tone(1180, 0, 0.14, 'square', 0.05); },
    thump() { tone(72, 0, 0.5, 'sine', 0.3); tone(196, 0.05, 0.3, 'triangle', 0.12); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.6, 'triangle', 0.15)); },
  };
}
