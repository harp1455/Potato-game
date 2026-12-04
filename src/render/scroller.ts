// 세로 목록 스크롤의 입력 쪽: 손가락 끌기 · 마우스 휠을 game/scroll.ts 의 순수 움직임에 넘긴다.
// 목록 칸 밖(머리의 뒤로 버튼 등)에서 누른 것은 끌기로 치지 않는다. 끌기가 탭 허용 거리를 넘으면 누르고 있던 버튼의 탭을 취소한다.
import { pointer, cancelHeld, takeWheel } from '../input/input';
import { newScroll, stepScroll } from '../game/scroll';
import type { ScrollState } from '../game/scroll';
import { ctx } from '../core/screen';
import { UI } from './art';
import { R } from './tokens';

/** 화면 하나의 스크롤. top · bottom = 목록이 보이는 칸(무대 y). */
export interface Scroller { s: ScrollState; top: number; bottom: number; outside: boolean; was: boolean }
/** 새 스크롤 (맨 위). 예: const sc = makeScroller(160, 1160). */
export function makeScroller(top: number, bottom: number): Scroller { return { s: newScroll(), top, bottom, outside: false, was: false }; }
/** 한 스텝: contentH = 목록 전체 높이. enabled 가 false 면(슬라이더를 끄는 중) 움직이지 않는다. 휠은 이 장면에서 굴린 것만. */
export function scrollUpdate(sc: Scroller, contentH: number, dt: number, enabled = true): void {
  if (pointer.down && !sc.was) sc.outside = pointer.y < sc.top || pointer.y > sc.bottom; // 누른 순간에 칸 밖이었으면 이번 누름은 끌기가 아니다
  sc.was = pointer.down;
  const max = contentH - (sc.bottom - sc.top), wheel = takeWheel();
  if (stepScroll(sc.s, { down: pointer.down && !sc.outside, py: pointer.y, wheel, enabled }, max, dt)) cancelHeld();
}
/** 맨 아래로 (대화 기록을 열 때). */
export function scrollToEnd(sc: Scroller, contentH: number): void { sc.s.y = Math.max(0, contentH - (sc.bottom - sc.top)); sc.s.v = 0; }
/** 키보드로 옮긴다 (dy 만큼, 끝에서 멈춘다). */
export function scrollBy(sc: Scroller, dy: number, contentH: number): void { sc.s.y = Math.max(0, Math.min(Math.max(0, contentH - (sc.bottom - sc.top)), sc.s.y + dy)); sc.s.v = 0; }
/** 오른쪽 가장자리의 가는 위치 막대 (내용이 넘칠 때만). x = 막대의 가운데. */
export function scrollBar(sc: Scroller, contentH: number, x: number): void {
  const vh = sc.bottom - sc.top;
  if (contentH <= vh + 1) return;
  const h = Math.max(48, vh * vh / contentH), y = sc.top + (vh - h) * (sc.s.y / (contentH - vh));
  ctx.fillStyle = UI.ink3; ctx.beginPath(); ctx.roundRect(x - 3, y, 6, h, R.pill); ctx.fill();
}
