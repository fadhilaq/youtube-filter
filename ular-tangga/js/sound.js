// Suara: membacakan soal dalam Bahasa Indonesia dan efek bunyi sederhana.
const synth = window.speechSynthesis;
let on = true;
let audio;

export const setSound = value => { on = value; if (!on) synth?.cancel(); };

const voice = () => (synth?.getVoices() || []).find(v => /^(id|in)\b/i.test(v.lang.replace('_', '-')));

// true = ada, false = tidak ada, null = belum diketahui (daftar suara belum dimuat).
export const hasIndonesianVoice = () => (synth && !synth.getVoices().length ? null : Boolean(voice()));

export function speak(text, { queue = false } = {}) {
  if (!on || !synth) return;
  if (!queue) synth.cancel();
  const line = new SpeechSynthesisUtterance(text);
  line.lang = 'id-ID';
  line.rate = 0.85;
  line.pitch = 1.15;
  const match = voice();
  if (match) line.voice = match;
  synth.speak(line);
}

function tone(freq, at = 0, length = 0.15, to = freq) {
  if (!on) return;
  try {
    audio ||= new AudioContext();
    audio.resume();
    const start = audio.currentTime + at;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(0.18, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + length);
  } catch { /* tanpa bunyi pun permainan tetap jalan */ }
}

export const sfx = {
  dice: () => [0, 0.1, 0.2, 0.3].forEach((t, i) => tone(200 + 60 * (i % 2), t, 0.07)),
  hop: step => tone(330 * 2 ** (step / 12 * 2), 0, 0.14),
  up: () => tone(300, 0, 0.9, 1000),
  down: () => tone(800, 0, 0.9, 200),
  good: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.11, 0.25)),
  bad: () => tone(260, 0, 0.3, 180),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.16, 0.35)),
};
