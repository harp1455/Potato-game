// 배경음: 곡 파일(assets/music/, music.ts 의 MUSIC)이 있으면 <audio> 요소로 흘려 틀고(곡 전체를 풀어 메모리에 두지 않는다),
// 없으면 music.ts 의 악보를 OfflineAudioContext 로 한 번 그려 두고 버퍼 하나를 돌려 튼다.
// 장면이 바뀌거나 피크타임이 시작·끝나면 tune.bgmFade 초 동안 서로 바꿔 튼다. 곡 파일은 멈춘 자리를 기억했다가 이어 튼다.
// 배경음 음량이 0 이거나 음소거면 틀지 않는다(그리지도 않는다).
import { tune } from '../config';
import { G } from '../core/globals';
import { getSettings, onSettings } from '../settings/index';
import { audio, onAudioStart } from './engine';
import { inPeak } from '../shop/day';
import { LOOPS, MUSIC, MUSIC_PRIVATE, loopFrames, midiHz, publicSlot, trackFor } from './music';
import type { LoopSpec, MusicFile, Track } from './music';

// 곡 파일의 주소: 받은 곡 assets-private/music/*.mp3 (공개 빌드에서는 빈 목록)이 먼저, 없으면 공개 곡 assets/music/*.mp3.
// 빌드가 해시를 붙이고, 한 파일 빌드는 안에 넣는다. 둘 다 없으면 합성 악보로 튼다.
const publicFiles = __GB_PUBLIC_MUSIC__ ? import.meta.glob('../../assets/music/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string> : {};
const privateFiles = __GB_PRIVATE__ ? import.meta.glob('../../assets-private/music/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string> : {};
/** 그 칸이 트는 곡과 파일 주소. 없으면 null (합성 악보로 튼다). */
export function musicFor(track: Track): { music: MusicFile; url: string } | null {
  const p = MUSIC_PRIVATE[track], pu = privateFiles['../../assets-private/music/' + p.file];
  if (pu) return { music: p, url: pu };
  const q = MUSIC[publicSlot(track)], qu = publicFiles['../../assets/music/' + q.file];
  return qu ? { music: q, url: qu } : null;
}
/** 그 곡의 파일 주소. 없으면 null. */
export function musicUrl(track: Track): string | null { const m = musicFor(track); return m ? m.url : null; }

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

interface Playing { track: Track; src: AudioBufferSourceNode | null; el: HTMLAudioElement | null; gain: GainNode }
/** 곡 파일마다 <audio> 요소 하나와 그 소스 노드 하나 (createMediaElementSource 는 요소마다 한 번만 부를 수 있다). */
const media: Partial<Record<Track, { el: HTMLAudioElement; node: MediaElementAudioSourceNode }>> = {};
function mediaOf(track: Track, url: string) {
  if (media[track] || !audio) return media[track] || null;
  const el = new Audio(); el.src = url; el.loop = true; el.preload = 'auto'; el.crossOrigin = 'anonymous';
  try { return (media[track] = { el, node: audio.ac.createMediaElementSource(el) }); } catch (e) { return null; }
}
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
  if (p.el) { // 곡 파일: 사라진 뒤 멈춘다(자리는 그대로라 다음에 이어 튼다). 그 사이 다시 틀었으면 멈추지 않는다
    const el = p.el, gain = p.gain;
    setTimeout(() => { if (!(now && now.el === el)) el.pause(); gain.disconnect(); fading--; }, (tune.bgmFade + 0.05) * 1000);
    return;
  }
  const src = p.src!;
  src.onended = () => { src.disconnect(); p.gain.disconnect(); fading--; };
  src.stop(t + tune.bgmFade + 0.05);
}
function fadeIn(gain: GainNode) {
  const t = audio!.ac.currentTime;
  gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + tune.bgmFade);
}
function switchTo(track: Track | null) {
  if (track === want) return;
  want = track;
  if (now) { fadeOut(now); now = null; }
  if (!track || !audio) return;
  const url = musicUrl(track), m = url ? mediaOf(track, url) : null;
  if (m) {
    const gain = audio.ac.createGain();
    m.node.disconnect(); m.node.connect(gain); gain.connect(audio.bgm); fadeIn(gain);
    now = { track, src: null, el: m.el, gain };
    m.el.play().catch(() => { /* 자동 재생이 막히면 다음 입력 뒤 syncBgm 이 다시 튼다 */ if (now && now.el === m.el) { now = null; want = null; } });
    return;
  }
  void bufferOf(track).then(buf => {
    if (!buf || !audio || want !== track || now) return; // 그리는 동안 장면이 또 바뀌었다
    const src = audio.ac.createBufferSource(), gain = audio.ac.createGain();
    src.buffer = buf; src.loop = true;
    fadeIn(gain);
    src.connect(gain); gain.connect(audio.bgm); src.start(audio.ac.currentTime);
    now = { track, src, el: null, gain };
  });
}
/** 지금 장면과 설정에 맞는 배경음으로 맞춘다. 주기적으로, 그리고 설정이 바뀔 때 부른다. */
export function syncBgm() {
  if (!audio) return;
  const s = getSettings(), on = s.bgm > 0 && !s.muted && tune.bgmLevel > 0;
  const d = G.state && G.state.d;
  const inShift = !!d && (G.scene === 'play' || G.scene === 'pause'), here = trackFor(G.scene, inShift && inPeak(d), inShift && !!(d.tutorial || d.practice));
  if (here !== undefined) sceneTrack = here; // 설정 화면에서는 들어오기 전 장면의 곡을 그대로 쓴다
  switchTo(on ? sceneTrack : null);
}
/** 배경음의 지금 상태 (점검용): 틀고 있는 곡, 사라지는 중인 소스 수, 곡 파일로 트는가. */
export function bgmState(): { track: Track | null; want: Track | null; fading: number; file: boolean } {
  return { track: now ? now.track : null, want, fading, file: !!(now && now.el) };
}

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && now && now.el) now.el.pause(); else if (now && now.el && now.el.paused) now.el.play().catch(() => {}); });
onAudioStart(() => {
  syncBgm();
  if (!timer) timer = setInterval(() => { if (document.visibilityState !== 'hidden') syncBgm(); }, 200); // 장면이 바뀌었는지는 여기서 본다: 장면 코드는 배경음을 모른다
});
onSettings(() => syncBgm());
