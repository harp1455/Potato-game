// 웹에서의 뒤로 가기: 브라우저의 뒤로 버튼과 뒤로 쓸기를 게임 안의 뒤로(이전 화면, 영업 중이면 일시정지)로 바꾼다.
// 방법: 게임 안에 있는 동안 방문 기록에 빈 항목(문지기)을 하나 얹어 둔다. 뒤로를 누르면 그 항목만 빠지고(popstate), 게임이 대신 뒤로 간 다음 다시 얹는다.
// 시작 화면의 첫 화면에서는 막지 않는다: 남아 있던 문지기까지 지나 이전 페이지로 나간다.
// Android 앱(Capacitor)에서는 걸지 않는다: 거기서는 platform/native.ts 의 뒤로 버튼이 맡는다.
import { Capacitor } from '@capacitor/core';
import type { NativeHooks } from './native';

/** 문지기 항목의 표시. 새로고침 뒤에도 남으므로 이것으로 알아본다. */
export const GUARD = 'gb-back';

/** 이 파일이 쓰는 창의 일부 (시험에서 가짜를 넣는다). */
export interface BackWindow {
  history: { state: unknown; pushState(data: unknown, title: string): void; back(): void };
  addEventListener(type: string, fn: () => void, opt?: { capture?: boolean; passive?: boolean }): void;
}
/** 누른 것이 화면에 반영될 때까지: 느린 기기에서도 잡히게 몇 번 나누어 본다 (밀리초). */
const LATER_MS = [60, 250, 800];
const afterScene = (fn: () => void) => { for (const ms of LATER_MS) setTimeout(fn, ms); };
const isGuard = (s: unknown) => !!s && typeof s === 'object' && (s as { [k: string]: unknown })[GUARD] === true;

/**
 * 뒤로 가기를 건다. 앱 안이거나 방문 기록을 쓸 수 없으면 false.
 * 문지기는 누르거나 키를 친 뒤에만 얹는다: 브라우저는 사람이 아무것도 안 한 페이지가 얹은 항목을 건너뛴다.
 */
export function startWebBack(h: NativeHooks, win: BackWindow = window as unknown as BackWindow, native = Capacitor.isNativePlatform(), later: (fn: () => void) => void = afterScene): boolean {
  if (native) return false;
  let armed: boolean;
  try { armed = isGuard(win.history.state); } catch { return false; } // 기록이 막힌 곳(샌드박스 iframe)
  const arm = () => { if (armed || h.back() !== 'key') return; try { win.history.pushState({ [GUARD]: true }, ''); armed = true; } catch { /* 기록을 못 쓰면 브라우저의 뒤로 그대로 둔다 */ } };
  win.addEventListener('popstate', () => {
    if (!armed) return; // 우리가 얹은 것이 아니다
    armed = isGuard(win.history.state); if (armed) return; // 앞으로 가기로 문지기에 돌아왔다
    h.flush();
    if (h.back() === 'leave') { win.history.back(); return; }
    h.press(h.pauseKey?.() || 'Escape'); arm();
  });
  const armSoon = () => { arm(); if (!armed) later(arm); }; // 시작 화면에서 누른 순간에는 아직 시작 화면이다: 화면이 바뀐 뒤에 다시 본다
  for (const type of ['pointerup', 'keydown']) win.addEventListener(type, armSoon, { capture: true, passive: true });
  return true;
}
