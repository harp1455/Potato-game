// 효과음: 오실레이터로 내는 짧은 소리
import { tune } from '../config';
import { audioContext } from '../hook';
import type { Loose } from '../core/types';

// ---- Audio --------------------------------------------------------------------------------
export let audio: Loose = null, muted = false;
export function startAudio() {
  if (!audio) {
    const ac = audioContext();
    const out = ac.createGain(); out.gain.value = muted ? 0 : tune.volume;
    out.connect(ac.destination); audio = { ac, out };
  }
  if (audio.ac.state === 'suspended') audio.ac.resume();
}
export function setMuted(m: Loose) { muted = m; if (audio) audio.out.gain.value = m ? 0 : tune.volume; }
addEventListener('tune', () => setMuted(muted));
function tone(freq: Loose, dur: Loose, type = 'square', vol = 0.3, delay = 0) {
  if (!audio || muted) return;
  const t = audio.ac.currentTime + delay, o = audio.ac.createOscillator(), g = audio.ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.out); o.start(t); o.stop(t + dur);
}
export const sfx = {
  tap: () => tone(520, 0.05, 'triangle', 0.2),
  drop: (k: Loose) => tone(300 + k * 60, 0.07, 'triangle', 0.25),
  ready: () => { tone(700, 0.08, 'triangle', 0.25); tone(1050, 0.1, 'triangle', 0.2, 0.06); },
  serve: () => { tone(880, 0.1, 'triangle', 0.3); tone(1320, 0.16, 'triangle', 0.3, 0.08); },
  bad: () => tone(150, 0.22, 'sawtooth', 0.2),
  peak: () => { tone(660, 0.15, 'square', 0.2); tone(990, 0.25, 'square', 0.2, 0.15); },
  blip: (who: Loose) => tone(({ minjun: 190, gwangsik: 150, gwancheol: 220, daeheon: 300, taebeom: 170, seongdo: 330 } as Record<string, number>)[who] || 260, 0.03, 'square', 0.08),
  choice: () => { tone(600, 0.08, 'triangle', 0.25); tone(900, 0.12, 'triangle', 0.25, 0.07); },
  stamp: () => { tone(220, 0.2, 'triangle', 0.35); tone(880, 0.3, 'triangle', 0.25, 0.1); },
};
