// 세로 목록의 스크롤 움직임 (순수 함수). 손가락으로 끄는 동안은 손을 따라가고, 놓으면 속도가 일정 비율로 줄며 미끄러진다(단순 관성).
// 끝을 넘으면 바로 끝에 붙인다 (튕김 없음: 단순하게). 시간은 dt 로만 받는다: 주사율과 무관하다.

/** 스크롤 상태. y = 위로 올라간 거리(0 이 맨 위), v = 미끄러지는 속도(px/초). */
export interface ScrollState { y: number; v: number; dragging: boolean; lastPy: number; moved: number }

/** 한 스텝의 입력. down = 지금 누르고 있는가, py = 포인터 y (무대 좌표), wheel = 이번 스텝의 휠 이동(px, 아래로 굴리면 양수). */
export interface ScrollInput { down: boolean; py: number; wheel: number; enabled: boolean }

/** 움직임 값. friction = 1초 뒤 남는 속도의 비율(0~1), minV = 이보다 느리면 멈춘다, tapSlop = 이만큼 넘게 끌면 탭이 아니라 끌기. */
export interface ScrollCfg { friction: number; minV: number; tapSlop: number }
/** 기본 움직임 값. */
export const SCROLL_CFG: ScrollCfg = { friction: 0.04, minV: 20, tapSlop: 14 };

/** 새 스크롤 상태 (맨 위). */
export function newScroll(): ScrollState { return { y: 0, v: 0, dragging: false, lastPy: 0, moved: 0 }; }

/** 끝에 붙인다: 0 ~ max. */
export function clampScroll(y: number, max: number): number { return Math.max(0, Math.min(Math.max(0, max), y)); }

/**
 * 한 스텝 움직인다. max = 내용 높이 - 보이는 높이 (0 이하면 움직이지 않는다).
 * 돌려주는 값: 이번 스텝에 끌기가 탭 허용 거리(tapSlop)를 처음 넘었는가 (그때 누르고 있던 버튼의 탭을 취소한다).
 * 예: 손가락을 20px 위로 올리면 y 가 20 늘고, 놓은 뒤에는 v 가 friction 비율로 줄며 계속 간다.
 */
export function stepScroll(s: ScrollState, inp: ScrollInput, max: number, dt: number, cfg: ScrollCfg = SCROLL_CFG): boolean {
  let crossed = false;
  if (!inp.enabled) { s.dragging = false; s.v = 0; s.y = clampScroll(s.y, max); return false; }
  if (inp.down) {
    if (!s.dragging) { s.dragging = true; s.lastPy = inp.py; s.moved = 0; s.v = 0; }
    else {
      const d = s.lastPy - inp.py; s.lastPy = inp.py;
      const before = s.moved; s.moved += Math.abs(d);
      if (before <= cfg.tapSlop && s.moved > cfg.tapSlop) crossed = true;
      if (s.moved > cfg.tapSlop) { s.y += d; if (dt > 0) s.v = s.v * 0.5 + (d / dt) * 0.5; }
    }
  } else {
    if (s.dragging) { s.dragging = false; if (s.moved <= cfg.tapSlop) s.v = 0; }
    if (inp.wheel) { s.y += inp.wheel; s.v = 0; }
    if (s.v) {
      s.y += s.v * dt;
      s.v *= Math.pow(cfg.friction, dt);
      if (Math.abs(s.v) < cfg.minV) s.v = 0;
    }
  }
  const c = clampScroll(s.y, max);
  if (c !== s.y) { s.y = c; if (!inp.down) s.v = 0; }
  return crossed;
}
