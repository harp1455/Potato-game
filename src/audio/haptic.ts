// 진동 피드백: 한 곳에서만 낸다. 설정이 켜져 있고 기기가 지원할 때만.
import { tune } from '../config';
import { clock } from '../hook';
import { getSettings } from '../settings/index';

/** 진동의 종류: 확인(짧게), 성공(조금 길게), 실패(두 번). */
export type HapticKind = 'tap' | 'ok' | 'bad';

/** 이 기기가 진동을 낼 수 있는가 (설정 화면이 항목을 보일지 정한다). */
export function hapticsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}
/** 종류에 맞는 진동 패턴 (ms). 길이가 0 이면 내지 않는다. */
export function hapticPattern(kind: HapticKind, t: { hapticTap: number; hapticOk: number; hapticBad: number }): number[] {
  if (kind === 'bad') return t.hapticBad > 0 ? [t.hapticBad, 40, t.hapticBad] : [];
  const ms = kind === 'ok' ? t.hapticOk : t.hapticTap;
  return ms > 0 ? [ms] : [];
}

let lastAt = -1;
/** 짧게 진동한다. 설정이 꺼져 있거나 지원하지 않으면 아무 일도 없다. 너무 잦으면(tune.hapticGap) 건너뛴다. */
export function haptic(kind: HapticKind) {
  if (!getSettings().haptics || !hapticsSupported() || document.visibilityState === 'hidden') return;
  const now = clock.now();
  if (lastAt >= 0 && now >= lastAt && now - lastAt < tune.hapticGap) return;
  const p = hapticPattern(kind, tune as unknown as { hapticTap: number; hapticOk: number; hapticBad: number });
  if (!p.length) return;
  lastAt = now;
  try { navigator.vibrate(p); } catch (e) { /* 막힌 곳: 조용히 넘어간다 */ }
}
