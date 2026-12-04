// 배경음: music.ts 의 악보를 OfflineAudioContext 로 한 번 그려 두고(게임 루프 밖에서 비동기로), 버퍼 하나를 돌려 튼다.
// 재생 중인 노드는 곡마다 소스 하나와 게인 하나뿐이다. 장면이 바뀌면 tune.bgmFade 초 동안 서로 바꿔 튼다.
// 배경음 음량이 0 이거나 음소거면 틀지 않는다(그리지도 않는다).
import { tune } from '../config';
import { G } from '../core/globals';
import { getSettings, onSettings } from '../settings/index';
import { audio, onAudioStart } from './engine';
import { LOOPS, loopFrames, midiHz, trackFor } from './music';
import type { LoopSpec, Track } from './music';

const RENDER_RATE = 22050; // 2kHz 아래의 부드러운 소리뿐이라 낮은 표본화율로 충분하다 (버퍼가 작아진다)

/** 악보를 그 컨텍스트에 passes 번 이어서 깐다. 한 바퀴의 길이는 frames / sampleRate. */
export function scoreLoop(ac: BaseAudioContext, dest: AudioNode, spec: LoopSpec, frames: number, passes: number) {
  const L = frames / ac.sampleRate, bar = L / spec.chords.length, beat = bar / 4;
  const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 1500; soft.Q.value = 0.5; soft.connect(dest);
  const tone = (hz: number, type: OscillatorType, t: number, len: number, vol: number, attack: number, release: number) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = hz;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, Math.max(t + attack, t + len)); g.gain.linearRampToValueAtTime(0, Math.max(t + attack, t + len) + release);
    o.connect(g); g.connect(soft); o.start(t); o.stop(Math.max(t + attack, t + len) + release + 0.02);
  };
  for (let p = 0; p < passes; p++) spec.chords.forEach((chord, i) => {
    const t = p * L + i * bar;
    for (const m of chord) { // 화음: 천천히 올라와 다음 마디 위로 겹치며 사라진다
      tone(midiHz(m), 'sine', t, bar - 0.2, spec.pad, 0.5, 1.2);
      tone(midiHz(m) * 1.002, 'triangle', t, bar - 0.2, spec.pad * 0.35, 0.7, 1.2);
    }
    for (const [at, k] of spec.top) tone(midiHz(chord[k % chord.length] + 12), 'sine', t + at * beat, 0.02, spec.topVol, 0.015, spec.topLen);
  });
}

/**
 * 루프 하나를 버퍼로 그린다. 두 바퀴를 그려 둘째 바퀴만 쓴다: 끝에서 넘어온 여운이 앞에 이미 들어 있어서 이음매가 맞는다.
 * OfflineAudioContext 가 없으면 null.
 */
export async function renderLoop(spec: LoopSpec, sampleRate = RENDER_RATE): Promise<AudioBuffer | null> {
  const Off = window.OfflineAudioContext;
  if (!Off) return null;
  const n = loopFrames(spec, sampleRate), off = new Off(1, n * 2, sampleRate);
  scoreLoop(off, off.destination, spec, n, 2);
  const both = await off.startRendering(), out = off.createBuffer(1, n, sampleRate);
  out.getChannelData(0).set(both.getChannelData(0).subarray(n, n * 2));
  return out;
}

interface Playing { track: Track; src: AudioBufferSourceNode; gain: GainNode }
const buffers: Partial<Record<Track, Promise<AudioBuffer | null>>> = {};
let sceneTrack: Track | null = 'title';
let now: Playing | null = null, want: Track | null = null, fading = 0, timer: ReturnType<typeof setInterval> | null = null;

function bufferOf(track: Track): Promise<AudioBuffer | null> {
  return buffers[track] || (buffers[track] = renderLoop(LOOPS[track], RENDER_RATE).catch(() => renderLoop(LOOPS[track], audio ? audio.ac.sampleRate : 44100)).catch(() => null));
}
function fadeOut(p: Playing) {
  if (!audio) return;
  const t = audio.ac.currentTime, g = p.gain.gain;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + tune.bgmFade);
  fading++;
  p.src.onended = () => { p.src.disconnect(); p.gain.disconnect(); fading--; };
  p.src.stop(t + tune.bgmFade + 0.05);
}
function switchTo(track: Track | null) {
  if (track === want) return;
  want = track;
  if (now) { fadeOut(now); now = null; }
  if (!track || !audio) return;
  void bufferOf(track).then(buf => {
    if (!buf || !audio || want !== track || now) return; // 그리는 동안 장면이 또 바뀌었다
    const src = audio.ac.createBufferSource(), gain = audio.ac.createGain(), t = audio.ac.currentTime;
    src.buffer = buf; src.loop = true;
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + tune.bgmFade);
    src.connect(gain); gain.connect(audio.bgm); src.start(t);
    now = { track, src, gain };
  });
}
/** 지금 장면과 설정에 맞는 배경음으로 맞춘다. 주기적으로, 그리고 설정이 바뀔 때 부른다. */
export function syncBgm() {
  if (!audio) return;
  const s = getSettings(), on = s.bgm > 0 && !s.muted && tune.bgmLevel > 0;
  const here = trackFor(G.scene);
  if (here !== undefined) sceneTrack = here; // 설정 화면에서는 들어오기 전 장면의 곡을 그대로 쓴다
  switchTo(on ? sceneTrack : null);
}
/** 배경음의 지금 상태 (점검용): 틀고 있는 곡, 사라지는 중인 소스 수. */
export function bgmState(): { track: Track | null; want: Track | null; fading: number } {
  return { track: now ? now.track : null, want, fading };
}

onAudioStart(() => {
  syncBgm();
  if (!timer) timer = setInterval(() => { if (document.visibilityState !== 'hidden') syncBgm(); }, 200); // 장면이 바뀌었는지는 여기서 본다: 장면 코드는 배경음을 모른다
});
onSettings(() => syncBgm());
