// 설정 저장소: 저장 데이터(src/save/)와 다른 키에 따로 둔다. 버전, 검증, 기본값.
// 브라우저 API 를 직접 쓰지 않는다: 저장소는 StorageLike 로 받는다(게임은 localStorage, 테스트는 메모리).
// 저장소가 없거나 쓰기가 막혀도 값은 메모리에 남아 이번 실행 동안은 그대로 동작한다.
import type { StorageLike } from '../save/store';

/** 대사가 나오는 속도. */
export type TextSpeed = 'slow' | 'normal' | 'fast' | 'instant';
/** 고를 수 있는 대사 속도 (화면에 나오는 순서). */
export const TEXT_SPEEDS: readonly TextSpeed[] = ['slow', 'normal', 'fast', 'instant'];

/** 설정 한 벌. 게임 규칙에는 닿지 않는다: 소리, 진동, 연출, 대사 표시만 바꾼다. */
export interface Settings {
  /** 효과음 음량 0~100. */
  sfx: number;
  /** 배경음 음량 0~100. */
  bgm: number;
  /** 음소거: 켜면 전체 소리가 0. */
  muted: boolean;
  /** 진동 (지원하는 기기에서만 쓴다). */
  haptics: boolean;
  /** 화면 흔들림·번쩍임 줄이기. */
  calm: boolean;
  /** 대사 속도. */
  textSpeed: TextSpeed;
  /** 대사 자동 넘김. */
  auto: boolean;
  /** 대사 글자 크게. */
  bigText: boolean;
}

/** 설정이 들어가는 키. 저장 슬롯(golden-bun/slot/…)과 겹치지 않는다. */
export const SETTINGS_KEY = 'golden-bun/settings';
/** 지금의 설정 버전. */
export const SETTINGS_V = 1;
/** 음량 슬라이더의 한 칸. */
export const VOLUME_STEP = 5;

/** 기본 설정. calm 은 기기가 움직임 줄이기를 켜 둔 경우에만 켜진 채로 시작한다. */
export function defaultSettings(env: { reducedMotion?: boolean } = {}): Settings {
  return { sfx: 80, bgm: 40, muted: false, haptics: true, calm: !!env.reducedMotion, textSpeed: 'normal', auto: false, bigText: false };
}

function isObj(x: unknown): x is Record<string, unknown> { return typeof x === 'object' && x !== null && !Array.isArray(x); }

/** 음량 값을 0~100 의 정수로 맞춘다. 숫자가 아니면 fallback. */
export function clampVolume(x: unknown, fallback: number): number {
  if (typeof x !== 'number' || !Number.isFinite(x)) return fallback;
  return Math.max(0, Math.min(100, Math.round(x)));
}

/** 읽은 값을 설정으로 맞춘다: 항목마다 따로 검증하고, 틀린 항목만 기본값으로 둔다. 모르는 항목은 버린다. */
export function sanitize(raw: unknown, base: Settings): Settings {
  const r = isObj(raw) ? raw : {};
  const bool = (k: 'muted' | 'haptics' | 'calm' | 'auto' | 'bigText') => (typeof r[k] === 'boolean' ? (r[k] as boolean) : base[k]);
  return {
    sfx: clampVolume(r.sfx, base.sfx),
    bgm: clampVolume(r.bgm, base.bgm),
    muted: bool('muted'),
    haptics: bool('haptics'),
    calm: bool('calm'),
    textSpeed: TEXT_SPEEDS.includes(r.textSpeed as TextSpeed) ? (r.textSpeed as TextSpeed) : base.textSpeed,
    auto: bool('auto'),
    bigText: bool('bigText'),
  };
}

/** 저장소의 문자열을 설정으로 읽는다. JSON 이 아니거나 버전 표시가 없으면 기본값. 더 새 버전이면 아는 항목만 읽는다. */
export function parseSettings(text: string | null, base: Settings): Settings {
  if (text === null) return { ...base };
  let env: unknown;
  try { env = JSON.parse(text); } catch (e) { return { ...base }; }
  if (!isObj(env) || !Number.isInteger(env.v) || (env.v as number) < 1) return { ...base };
  return sanitize(env, base);
}

/** 설정을 저장소에 넣을 문자열로. */
export function serializeSettings(s: Settings): string {
  return JSON.stringify({ v: SETTINGS_V, ...s });
}

/** 음량을 한 칸(VOLUME_STEP) 단위로 dir(-1, +1) 만큼 옮긴 값. */
export function stepVolume(v: number, dir: number): number {
  return clampVolume(Math.round(v / VOLUME_STEP) * VOLUME_STEP + dir * VOLUME_STEP, v);
}

/** 대사 속도를 dir(-1, +1) 만큼 옮긴 값. 끝에서는 멈춘다. */
export function stepTextSpeed(s: TextSpeed, dir: number): TextSpeed {
  const i = TEXT_SPEEDS.indexOf(s);
  return TEXT_SPEEDS[Math.max(0, Math.min(TEXT_SPEEDS.length - 1, i + dir))];
}

export interface SettingsStoreOptions {
  /** null 이면 저장소 없음: 메모리에만 둔다. */
  storage: StorageLike | null;
  defaults: Settings;
  key?: string;
}

/** 설정 창구를 만든다. */
export function createSettingsStore(opt: SettingsStoreOptions) {
  const st = opt.storage, key = opt.key || SETTINGS_KEY;
  const subs = new Set<(s: Settings) => void>();
  let cur: Settings = { ...opt.defaults }, dirty = false, lastWriteOk = true;

  const read = (): string | null => { if (!st) return null; try { return st.getItem(key); } catch (e) { return null; } };
  const emit = () => { for (const fn of subs) fn(cur); };

  /** 저장소에서 다시 읽는다 (시작할 때, 다른 탭이 바꿨을 때). */
  function load(): Settings {
    cur = parseSettings(read(), opt.defaults); dirty = false;
    emit();
    return cur;
  }
  /** 지금 설정. 돌려준 객체는 고치지 않는다. */
  function get(): Settings { return cur; }
  /** 못 쓴 변경이 있으면 저장소에 쓴다. 쓰지 못해도 던지지 않는다: 성공 여부를 돌려준다. */
  function flush(): boolean {
    if (!dirty) return lastWriteOk;
    if (!st) { lastWriteOk = false; return false; }
    try { st.setItem(key, serializeSettings(cur)); dirty = false; lastWriteOk = true; } catch (e) { lastWriteOk = false; }
    return lastWriteOk;
  }
  /** 일부 항목을 바꾼다. 값은 검증을 거친다. save 가 false 면 저장소에는 아직 쓰지 않는다(슬라이더를 끄는 동안). */
  function set(patch: Partial<Settings>, save = true): Settings {
    const next = sanitize({ ...cur, ...patch }, cur);
    const changed = (Object.keys(next) as (keyof Settings)[]).some(k => next[k] !== cur[k]);
    if (changed) { cur = next; dirty = true; emit(); }
    if (save) flush();
    return cur;
  }
  /** 전부 기본값으로 되돌린다. */
  function reset(): Settings { return set({ ...opt.defaults }); }
  /** 설정이 바뀔 때마다 부른다. 끊는 함수를 돌려준다. */
  function subscribe(fn: (s: Settings) => void): () => void { subs.add(fn); return () => { subs.delete(fn); }; }
  /** 저장소에 남길 수 있는가 (저장소가 있고 마지막 쓰기가 실패하지 않았다). */
  function persistent(): boolean { return !!st && lastWriteOk; }

  return { load, get, set, flush, reset, subscribe, persistent };
}

/** createSettingsStore 가 만드는 창구. */
export type SettingsStore = ReturnType<typeof createSettingsStore>;
