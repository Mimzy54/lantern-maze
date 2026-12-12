// Every sound in Lantern Maze is a synthesized WebAudio tone — footsteps,
// wall bumps, firefly chimes and the gate unlocking. No audio files ship
// with the game, and a browser that refuses audio never breaks a run.
let context = null;
export let soundOn = true;

export function setSound(on) {
  soundOn = on;
}

function audioContext() {
  if (!context) {
    context = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, seconds = 0.09, wave = 'sine', volume = 0.12, delay = 0) {
  if (!soundOn) return;
  try {
    const ac = audioContext();
    const start = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  } catch {
    // Sound is decoration; silence is an acceptable failure.
  }
}

export const sfx = {
  step: () => tone(220, 0.05, 'triangle', 0.05),
  bump: () => tone(110, 0.08, 'square', 0.06),
  fly: () => {
    tone(880, 0.09, 'sine', 0.12);
    tone(1318, 0.12, 'sine', 0.1, 0.07);
  },
  unlock: () => {
    tone(523, 0.1);
    tone(659, 0.1, 'sine', 0.12, 0.09);
    tone(784, 0.16, 'sine', 0.12, 0.18);
  },
  win: () => [523, 659, 784, 1046].forEach(
    (freq, i) => tone(freq, 0.16, 'triangle', 0.13, i * 0.11),
  ),
  peek: () => tone(392, 0.08, 'sine', 0.08),
};
