// 점검용 창구(window.__gbAudio): 개발 서버이거나 주소에 ?debug=1 이 있을 때만. 헤드리스에서는 들을 수 없어서 숫자로 본다.
import { params } from '../hook';
import { getSettings, setSettings } from '../settings/index';
import type { Settings } from '../settings/index';
import { bgmState, renderLoop } from './bgm';
import { audio, busLevels, makeBuses, playNotes, voiceCount } from './engine';
import { LOOPS } from './music';
import type { Track } from './music';
import { SOUNDS, dropNotes, notesEnd } from './sounds';
import type { Note, SoundName } from './sounds';

/** 효과음 몇 개를 같은 순간에 낸 것을 버스까지 거쳐 그린다 (설정 s 의 음량으로). */
async function renderSfx(names: (SoundName | 'drop')[], s: Settings, sampleRate = 44100): Promise<Float32Array> {
  const notes: Note[] = names.flatMap(n => (n === 'drop' ? dropNotes(8) : SOUNDS[n]));
  const off = new OfflineAudioContext(1, Math.ceil((notesEnd(notes) + 0.1) * sampleRate), sampleRate), bus = makeBuses(off, s);
  playNotes(off, bus.sfx, notes, 0.01);
  return (await off.startRendering()).getChannelData(0);
}
/** 배경음 루프를 버스까지 거친 세기로 돌려준다 (설정 s 의 음량으로). */
async function renderBgm(track: Track, s: Settings): Promise<{ sampleRate: number; data: Float32Array } | null> {
  const buf = await renderLoop(LOOPS[track]);
  if (!buf) return null;
  const L = busLevels(s), k = L.bgm * L.master;
  return { sampleRate: buf.sampleRate, data: buf.getChannelData(0).map(x => x * k) };
}

if (!__GB_RELEASE__ && (import.meta.env.DEV || params.get('debug') === '1')) {
  (window as unknown as { __gbAudio: unknown }).__gbAudio = {
    /** 지금 버스의 게인 값과 컨텍스트 상태. 오디오가 아직 안 켜졌으면 null. */
    levels: () => (audio ? { state: audio.ac.state, master: audio.master.gain.value, sfx: audio.sfx.gain.value, bgm: audio.bgm.gain.value } : null),
    voices: voiceCount, bgm: bgmState, settings: getSettings, set: setSettings,
    sounds: Object.keys(SOUNDS), tracks: Object.keys(LOOPS), renderSfx, renderBgm,
  };
}
