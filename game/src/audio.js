// Tiny WebAudio sound kit: no audio files, everything is synthesized.
let ctx = null;
export let soundOn = true;
export function setSound(on) { soundOn = on; }

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.09, type = 'sine', gain = 0.12, when = 0) {
  if (!soundOn) return;
  try {
    const a = ac(), t = a.currentTime + when;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch { /* audio is decoration; never break the game for it */ }
}

export const sfx = {
  step: () => tone(220, 0.05, 'triangle', 0.05),
  bump: () => tone(110, 0.08, 'square', 0.06),
  fly: () => { tone(880, 0.09, 'sine', 0.12); tone(1318, 0.12, 'sine', 0.1, 0.07); },
  unlock: () => { tone(523, 0.1); tone(659, 0.1, 'sine', 0.12, 0.09); tone(784, 0.16, 'sine', 0.12, 0.18); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.13, i * 0.11)),
  peek: () => tone(392, 0.08, 'sine', 0.08),
};
