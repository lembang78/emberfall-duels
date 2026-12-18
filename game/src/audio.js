// Emberfall Duels — original synthesized sound. No audio files: every effect
// is a few oscillators shaped by envelopes, composed for this game.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx?.state === "suspended") ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, { type = "sine", dur = 0.18, gain = 0.12, slide = 0, delay = 0 } = {}) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.15, gain = 0.1, delay = 0, freq = 900 } = {}) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  draw: () => noise({ dur: 0.12, gain: 0.05, freq: 2400 }),
  play: () => { tone(392, { type: "triangle", dur: 0.16 }); tone(587, { type: "triangle", dur: 0.2, delay: 0.07 }); },
  summon: () => { tone(196, { type: "sawtooth", dur: 0.28, gain: 0.06, slide: 196 }); noise({ dur: 0.2, gain: 0.04, freq: 500 }); },
  attack: () => { noise({ dur: 0.16, gain: 0.14, freq: 700 }); tone(140, { type: "square", dur: 0.14, gain: 0.07, slide: -70 }); },
  hurt: () => tone(220, { type: "sawtooth", dur: 0.22, gain: 0.08, slide: -110 }),
  heal: () => [523, 659, 784].forEach((f, i) => tone(f, { type: "sine", dur: 0.3, gain: 0.07, delay: i * 0.09 })),
  spell: () => tone(880, { type: "sine", dur: 0.35, gain: 0.08, slide: 660 }),
  death: () => tone(330, { type: "triangle", dur: 0.4, gain: 0.09, slide: -240 }),
  turn: () => tone(440, { type: "triangle", dur: 0.14, gain: 0.07 }),
  error: () => tone(160, { type: "square", dur: 0.12, gain: 0.05 }),
  win: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, { type: "triangle", dur: 0.5, gain: 0.1, delay: i * 0.14 })),
  loss: () => [392, 330, 262, 196].forEach((f, i) => tone(f, { type: "triangle", dur: 0.55, gain: 0.1, delay: i * 0.18 })),
};
