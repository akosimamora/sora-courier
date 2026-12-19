// audio.js — tiny WebAudio synth: engine hum tied to throttle, ring chime,
// landing thud, warning beep. No audio files, starts on first user gesture.

let ctx = null, engine = null, engineGain = null, muted = false;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = "sawtooth"; engine.frequency.value = 72;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
  } catch { ctx = null; }
}

export function engineSound(throttle, flying) {
  if (!ctx || !engine) return;
  const t = ctx.currentTime;
  engine.frequency.setTargetAtTime(58 + throttle * 88, t, 0.08);
  engineGain.gain.setTargetAtTime(muted || !flying ? 0 : 0.028 + throttle * 0.05, t, 0.1);
}

function tone(freq, dur, type = "sine", vol = 0.16, when = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}

export const ringChime = (combo) => { tone(880 + combo * 60, 0.22, "sine", 0.2); tone(1320 + combo * 60, 0.3, "sine", 0.14, 0.07); };
export const missBuzz = () => tone(196, 0.28, "square", 0.08);
export const thud = () => { tone(64, 0.4, "sine", 0.4); tone(48, 0.5, "triangle", 0.3, 0.03); };
export const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, "triangle", 0.18, i * 0.11));
export function toggleMute() { muted = !muted; return muted; }
