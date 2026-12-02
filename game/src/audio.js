// WebAudio synth sounds and a gentle music loop — no audio files.
// Every effect is built from oscillators and filtered noise, so the game
// ships no assets and loads nothing over the network.

let ctx = null;
let musicTimer = null;
let muted = false;
let musicOn = true;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.15, when = 0, slideTo = null) {
  const ac = audioCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol = 0.12, filterFreq = 1200, when = 0) {
  const ac = audioCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  plant() { tone(520, 0.12, 'triangle', 0.16); tone(780, 0.14, 'triangle', 0.1, 0.06); },
  water() { noiseBurst(0.35, 0.14, 900); tone(300, 0.2, 'sine', 0.05, 0, 180); },
  harvest() { tone(660, 0.1, 'triangle', 0.16); tone(880, 0.12, 'triangle', 0.16, 0.08); tone(1320, 0.2, 'triangle', 0.12, 0.16); },
  coin() { tone(990, 0.08, 'square', 0.06); tone(1320, 0.16, 'square', 0.06, 0.07); },
  weed() { noiseBurst(0.15, 0.12, 500); },
  pest() { tone(220, 0.25, 'sawtooth', 0.08, 0, 140); },
  shoo() { tone(440, 0.1, 'triangle', 0.14, 0, 880); noiseBurst(0.12, 0.08, 2400, 0.05); },
  bite() { tone(180, 0.18, 'sawtooth', 0.1, 0, 90); },
  rain() { noiseBurst(0.5, 0.05, 1600); },
  thunder() { noiseBurst(0.7, 0.2, 220); tone(70, 0.6, 'sine', 0.18, 0, 40); },
  job() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.14, i * 0.09)); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.15, i * 0.12)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'triangle', 0.14, i * 0.16)); },
  click() { tone(700, 0.05, 'triangle', 0.08); },
  error() { tone(160, 0.15, 'square', 0.07); },
};

// A slow, soft arpeggio in C major pentatonic — one plucked note at a time.
const MELODY = [523, 587, 659, 784, 880, 784, 659, 587, 698, 659, 587, 523];
export function startMusic() {
  if (musicTimer || !musicOn) return;
  let step = 0;
  musicTimer = setInterval(() => {
    if (muted || !musicOn) return;
    const note = MELODY[step % MELODY.length];
    tone(note, 0.9, 'sine', 0.045);
    if (step % 4 === 0) tone(note / 2, 1.4, 'sine', 0.03);
    step += 1;
  }, 420);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }
