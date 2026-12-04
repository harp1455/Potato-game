// 효과음: 장면 코드가 부르는 창구. 소리의 내용은 sounds.ts, 버스와 재생은 engine.ts, 진동은 haptic.ts.
import { tune } from '../config';
import { getSettings, setSettings, onSettings } from '../settings/index';
import { audio, canPlay, startAudio, voice } from './engine';
import { haptic } from './haptic';
import { SOUNDS, allowAt, blipNotes, dropNotes } from './sounds';
import type { Note, SoundName } from './sounds';
import './bgm';
import './debug';

export { audio, startAudio };

/** 음소거 상태 (설정의 muted 와 같다). */
export let muted = getSettings().muted;
onSettings(s => { muted = s.muted; });
/** 음소거를 켜고 끈다. 설정에 남는다. */
export function setMuted(m: boolean) { setSettings({ muted: !!m }); }

const lastAt: Record<string, number> = {};
// 같은 소리는 gap 초 안에 한 번만: 한 프레임에 여러 번 불려도 겹쳐 터지지 않는다
function play(key: string, notes: Note[], gap = tune.sfxGap) {
  if (!audio || !canPlay()) return;
  const now = audio.ac.currentTime;
  if (!allowAt(lastAt[key], now, gap)) return;
  lastAt[key] = now;
  voice(notes);
}
const named = (name: SoundName) => play(name, SOUNDS[name]);

/** 효과음. 이름은 쓰이는 곳의 뜻이다: 소리를 바꿀 때는 sounds.ts 만 고친다. */
export const sfx = {
  /** 탭: 버튼, 기계 조작. */
  tap: () => named('tap'),
  /** 재료를 쌓는다 (k = 쌓인 수: 높을수록 높은 소리). */
  drop: (k: number) => play('drop', dropNotes(k)),
  /** 조리 완료. */
  ready: () => named('ready'),
  /** 제공 성공. */
  serve: () => { named('serve'); haptic('ok'); },
  /** 제공 실패, 폐기, 손님이 떠남. */
  bad: () => { named('bad'); haptic('bad'); },
  /** 피크 시작. */
  peak: () => named('peak'),
  /** 대사 글자가 나올 때: 아주 작게 (tune.blipVol 이 0 이면 없음). */
  blip: (who: string) => play('blip', blipNotes(who, tune.blipVol), tune.blipGap),
  /** 고르기 (선택지, 파트너, 다음으로). */
  choice: () => { named('confirm'); haptic('tap'); },
  /** 확인: choice 와 같은 소리. */
  confirm: () => { named('confirm'); haptic('tap'); },
  /** 취소: 뒤로, 닫기. */
  cancel: () => named('cancel'),
  /** 호감도 오름. */
  love: () => named('love'),
  /** 정산 도장. */
  stamp: () => { named('stamp'); haptic('ok'); },
  /** 슬라이더를 움직였다. */
  slide: () => play('slide', SOUNDS.slide, tune.setRepeatGap),
};
