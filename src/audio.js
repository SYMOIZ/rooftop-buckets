// Synthesised sound effects (Web Audio), so the game ships no audio files.
let ctx;
let muted = false;

export function unlock() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.15, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export const sfx = {
  rim: () => tone(520, 0.25, 'square', 0.08),
  board: () => tone(170, 0.15, 'triangle', 0.2),
  floor: () => tone(90, 0.12, 'sine', 0.25),
  score: () => [660, 880, 1175].forEach((f, i) => tone(f, 0.18, 'triangle', 0.15, i * 0.07)),
  buzzer: () => tone(150, 0.9, 'sawtooth', 0.14),
};
