// Small synthesized sounds (no audio files). iOS only lets audio start
// after a touch, so `unlock` must be called from a user gesture.
const SOUNDS = Object.freeze({
  shoot: [{ type: 'triangle', from: 520, to: 880, duration: 0.09, volume: 0.12 }],
  swap: [{ type: 'sine', from: 660, to: 990, duration: 0.07, volume: 0.1 }],
  land: [{ type: 'sine', from: 320, to: 170, duration: 0.09, volume: 0.16 }],
  pop: [
    { type: 'sine', from: 700, to: 1400, duration: 0.12, volume: 0.2 },
    { type: 'triangle', from: 1050, to: 2100, duration: 0.1, volume: 0.08, delay: 0.04 },
  ],
  drop: [{ type: 'sine', from: 900, to: 260, duration: 0.35, volume: 0.13 }],
  row: [{ type: 'square', from: 150, to: 90, duration: 0.2, volume: 0.06 }],
  clear: [523, 659, 784, 1047].map((freq, index) => ({
    type: 'triangle',
    from: freq,
    to: freq * 1.01,
    duration: 0.16,
    volume: 0.14,
    delay: index * 0.09,
  })),
  over: [494, 392, 311, 247].map((freq, index) => ({
    type: 'triangle',
    from: freq,
    to: freq * 0.97,
    duration: 0.22,
    volume: 0.14,
    delay: index * 0.16,
  })),
});

const SILENCE = 0.0001; // exponential ramps cannot reach 0
const ATTACK = 0.01;

export function createAudio(storage) {
  let context = null;
  let isMuted = storage.loadMuted();

  function unlock() {
    if (context === null) {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) {
        return;
      }
      context = new AudioContextClass();
    }
    if (context.state !== 'running') {
      context.resume().catch((error) => console.warn('RomsBubble: audio could not start', error));
    }
  }

  function playTone(tone) {
    const start = context.currentTime + (tone.delay ?? 0);
    const end = start + tone.duration;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = tone.type;
    oscillator.frequency.setValueAtTime(tone.from, start);
    oscillator.frequency.exponentialRampToValueAtTime(tone.to, end);
    gain.gain.setValueAtTime(SILENCE, start);
    gain.gain.exponentialRampToValueAtTime(tone.volume, start + ATTACK);
    gain.gain.exponentialRampToValueAtTime(SILENCE, end);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(end + ATTACK);
  }

  function play(name) {
    if (isMuted || context === null || context.state !== 'running') {
      return;
    }
    (SOUNDS[name] ?? []).forEach(playTone);
  }

  function toggleMuted() {
    isMuted = !isMuted;
    storage.saveMuted(isMuted);
    return isMuted;
  }

  return { unlock, play, toggleMuted, isMuted: () => isMuted };
}
