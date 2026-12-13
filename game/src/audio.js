// Tiny WebAudio synth — no audio files, no network. Starts on first user gesture.
let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function sfx(name) {
  if (muted) return;
  switch (name) {
    case 'select': tone(660, 0.07, 'triangle', 0.05); break;
    case 'move': tone(320, 0.12, 'sine', 0.05, 420); break;
    case 'hit': tone(180, 0.16, 'square', 0.07, 70); tone(90, 0.2, 'sawtooth', 0.05, 45); break;
    case 'shoot': tone(980, 0.14, 'triangle', 0.06, 340); break;
    case 'heal': tone(523, 0.18, 'sine', 0.06); tone(784, 0.24, 'sine', 0.06, null, 0.09); break;
    case 'blast': tone(120, 0.4, 'sawtooth', 0.11, 38); tone(60, 0.5, 'sine', 0.12, 30); break;
    case 'death': tone(300, 0.35, 'square', 0.06, 60); break;
    case 'turn': tone(440, 0.09, 'triangle', 0.045); tone(587, 0.11, 'triangle', 0.045, null, 0.07); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.07, null, i * 0.13)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.07, null, i * 0.15)); break;
    default: break;
  }
}

// Ambient causeway hum, started once after a gesture; kept very quiet.
let ambientStarted = false;
export function startAmbient() {
  if (ambientStarted || muted) return;
  const ac = ensure();
  if (!ac) return;
  ambientStarted = true;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = 'sine';
  osc.frequency.value = 82;
  g.gain.value = 0.012;
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  lfo.frequency.value = 0.13;
  lfoGain.gain.value = 0.006;
  lfo.connect(lfoGain).connect(g.gain);
  osc.connect(g).connect(ac.destination);
  osc.start();
  lfo.start();
}
