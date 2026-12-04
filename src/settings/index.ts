// 설정: 게임 쪽 창구. 검증과 저장은 store.ts 가 하고, 여기는 localStorage 와 잇고 다른 모듈이 읽을 값을 내준다.
// 설정은 G.state 에 넣지 않는다(모듈 변수): 같은 시드 재생의 지문은 설정과 무관해야 한다.
import { tune } from '../config';
import type { StorageLike } from '../save/store';
import { createSettingsStore, defaultSettings } from './store';
import type { Settings } from './store';

export type { Settings, TextSpeed } from './store';
export { TEXT_SPEEDS, VOLUME_STEP, stepTextSpeed, stepVolume } from './store';

/** localStorage 를 꺼낸다. 막힌 곳에서는 꺼내는 것부터 던진다: 그때는 null. */
function browserStorage(): StorageLike | null {
  try { const s = window.localStorage; s.getItem('golden-bun/settings'); return s; } catch (e) { return null; }
}
function prefersReducedMotion(): boolean {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}

const store = createSettingsStore({ storage: browserStorage(), defaults: defaultSettings({ reducedMotion: prefersReducedMotion() }) });
store.load();

/** 지금 설정. 돌려준 객체는 고치지 않는다(바꿀 때는 setSettings). */
export function getSettings(): Settings { return store.get(); }
/** 설정의 일부를 바꾼다. save 가 false 면 저장소에는 아직 쓰지 않는다(슬라이더를 끄는 동안: 놓을 때 saveSettings). */
export function setSettings(patch: Partial<Settings>, save = true): Settings { return store.set(patch, save); }
/** 아직 못 쓴 설정을 저장소에 쓴다. */
export function saveSettings(): boolean { return store.flush(); }
/** 설정을 전부 기본값으로 되돌린다. */
export function resetSettings(): Settings { return store.reset(); }
/** 설정이 바뀔 때마다 fn 을 부른다. 끊는 함수를 돌려준다. */
export function onSettings(fn: (s: Settings) => void): () => void { return store.subscribe(fn); }
/** 설정이 이 기기에 남는가 (저장소가 막혀 있으면 false: 이번 실행 동안만 유지된다). */
export function settingsPersist(): boolean { return store.persistent(); }

/** 대사 속도의 배율: 보통이 1 (tune.typeSpeed 그대로). 즉시는 한 스텝에 다 나오는 큰 값. */
export function textSpeedMul(): number {
  const s = store.get().textSpeed;
  return s === 'slow' ? tune.textSlow : s === 'fast' ? tune.textFast : s === 'instant' ? 1e6 : 1;
}
/** 화면 흔들림·번쩍임을 줄일 때인가. */
export function calmFx(): boolean { return store.get().calm; }
/** 대사 글자를 크게 볼 때인가. */
export function bigText(): boolean { return store.get().bigText; }

addEventListener('storage', e => { if (e.key === null || e.key === 'golden-bun/settings') store.load(); }); // 다른 탭이 설정을 바꿨다
addEventListener('pagehide', () => { store.flush(); });
