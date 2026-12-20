// EMBER CANYON POST — WebAudio: radial engine, slipstream wind, ring chime.
// One job: sound that follows the throttle. Starts on first user gesture only.
let ctx = null, engineOsc = null, engineGain = null, windGain = null, windFilter = null;

export function startAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // engine: two detuned saws through a lowpass, pitch follows throttle
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 62;
    const sub = ctx.createOscillator(); sub.type = 'square'; sub.frequency.value = 31;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(lp); sub.connect(lp); lp.connect(engineGain); engineGain.connect(master);
    engineOsc.start(); sub.start();
    engineOsc._sub = sub; engineOsc._lp = lp;
    // wind: filtered noise, gain follows airspeed
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.04 * white) / 1.04; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 700; windFilter.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    src.connect(windFilter); windFilter.connect(windGain); windGain.connect(master);
    src.start();
    ctx._master = master;
  } catch { ctx = null; }
}

export function updateAudio(f) {
  if (!ctx || !f) return;
  const t = ctx.currentTime;
  const flying = f.phase === 'fly' && !f.paused;
  engineOsc.frequency.setTargetAtTime(48 + f.throttle * 74, t, 0.08);
  engineOsc._sub.frequency.setTargetAtTime(24 + f.throttle * 37, t, 0.08);
  engineOsc._lp.frequency.setTargetAtTime(320 + f.throttle * 640, t, 0.1);
  engineGain.gain.setTargetAtTime(flying ? 0.05 + f.throttle * 0.11 : 0, t, 0.12);
  windGain.gain.setTargetAtTime(flying ? Math.min(0.16, f.spd / 700) : 0, t, 0.15);
  windFilter.frequency.setTargetAtTime(480 + f.spd * 6, t, 0.15);
}

function blip(freq, dur, type = 'sine', gain = 0.16, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(ctx._master); o.start(); o.stop(t + dur + 0.02);
}
export const sfx = {
  ring: () => { blip(1175, 0.28, 'sine', 0.15); setTimeout(() => blip(1568, 0.34, 'sine', 0.13), 70); },
  drop: () => blip(520, 0.4, 'triangle', 0.14, -320),
  thud: () => blip(72, 0.4, 'sine', 0.3, -34),
  stall: () => blip(880, 0.16, 'square', 0.05),
  click: () => blip(660, 0.07, 'triangle', 0.1),
};
