// audio.js — every sound the room makes, synthesized with WebAudio.
// No audio files: clicks, dial ticks, a drawer rattle, the clock's chime and
// the door's long creak are all oscillators and filtered noise, so the game
// ships as code alone and never asks the network for anything.

let context = null;
let rainNodes = null;

// Browsers only allow sound after a gesture; main.js calls this on the
// first click or key press, and every play function is safe before it.
export function unlockAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  context = new AudioCtor();
  startRain();
}

function tone({ freq, end, type = 'sine', at = 0, length = 0.15, gain = 0.12 }) {
  if (!context) return;
  const t0 = context.currentTime + at;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t0 + length);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(amp).connect(context.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

function noiseBurst({ at = 0, length = 0.12, gain = 0.08, low = 400, high = 2400 }) {
  if (!context) return;
  const t0 = context.currentTime + at;
  const frames = Math.max(1, Math.floor(context.sampleRate * length));
  const buffer = context.createBuffer(1, frames, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = (low + high) / 2;
  filter.Q.value = 0.7;
  const amp = context.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  source.connect(filter).connect(amp).connect(context.destination);
  source.start(t0);
}

// A soft loop of filtered noise under everything: rain on the window,
// quiet enough to forget until it stops.
function startRain() {
  if (!context || rainNodes) return;
  const seconds = 3;
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.72 + white * 0.28; // brown-ish, so it rumbles rather than hisses
    data[i] = last * 0.6;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const amp = context.createGain();
  amp.gain.value = 0.035;
  source.connect(filter).connect(amp).connect(context.destination);
  source.start();
  rainNodes = { source, amp };
}

const SOUNDS = {
  click() {
    tone({ freq: 660, end: 440, type: 'triangle', length: 0.07, gain: 0.06 });
  },
  dial() {
    tone({ freq: 1180, type: 'square', length: 0.035, gain: 0.025 });
    noiseBurst({ length: 0.03, gain: 0.03, low: 1800, high: 4200 });
  },
  pickup() {
    tone({ freq: 523, type: 'triangle', length: 0.12, gain: 0.09 });
    tone({ freq: 784, type: 'triangle', at: 0.07, length: 0.16, gain: 0.09 });
    tone({ freq: 1047, type: 'sine', at: 0.14, length: 0.22, gain: 0.07 });
  },
  unlock() {
    noiseBurst({ length: 0.08, gain: 0.1, low: 500, high: 1800 });
    tone({ freq: 196, end: 98, type: 'triangle', at: 0.05, length: 0.28, gain: 0.14 });
    tone({ freq: 880, type: 'sine', at: 0.16, length: 0.3, gain: 0.06 });
  },
  rattle() {
    noiseBurst({ length: 0.06, gain: 0.09, low: 900, high: 3000 });
    noiseBurst({ at: 0.09, length: 0.06, gain: 0.07, low: 900, high: 3000 });
    tone({ freq: 220, end: 165, type: 'square', length: 0.09, gain: 0.03 });
  },
  error() {
    tone({ freq: 164, type: 'sawtooth', length: 0.22, gain: 0.05 });
    tone({ freq: 155, type: 'sawtooth', at: 0.02, length: 0.22, gain: 0.05 });
  },
  creak() {
    tone({ freq: 140, end: 320, type: 'sawtooth', length: 0.45, gain: 0.025 });
    noiseBurst({ length: 0.4, gain: 0.02, low: 300, high: 900 });
  },
  chime() {
    // The clock finds its voice: two struck notes, then ticking implied.
    tone({ freq: 659, type: 'sine', length: 0.9, gain: 0.1 });
    tone({ freq: 1319, type: 'sine', length: 0.5, gain: 0.03 });
    tone({ freq: 494, type: 'sine', at: 0.55, length: 1.1, gain: 0.1 });
    tone({ freq: 988, type: 'sine', at: 0.55, length: 0.6, gain: 0.03 });
  },
  hint() {
    tone({ freq: 988, type: 'sine', length: 0.18, gain: 0.05 });
    tone({ freq: 1319, type: 'sine', at: 0.1, length: 0.26, gain: 0.05 });
  },
  escape() {
    tone({ freq: 90, end: 240, type: 'sawtooth', length: 0.8, gain: 0.03 }); // the long creak
    noiseBurst({ at: 0.5, length: 0.5, gain: 0.04, low: 400, high: 1600 });
    [392, 523, 659, 784].forEach((freq, i) => {
      tone({ freq, type: 'triangle', at: 0.65 + i * 0.16, length: 0.7, gain: 0.09 });
    });
  },
};

export function playSound(name) {
  const sound = SOUNDS[name];
  if (sound) sound();
}
