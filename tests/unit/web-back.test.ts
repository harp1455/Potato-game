// 브라우저의 뒤로 가기 (src/platform/web-back.ts). 방문 기록과 창을 가짜로 넣어, 게임 안에서는 빠져나가지 않고 시작 화면에서는 나가는지 본다.
import { describe, expect, it } from 'vitest';
import { GUARD, startWebBack } from '../../src/platform/web-back';
import type { BackWindow } from '../../src/platform/web-back';
import type { BackAction, NativeHooks } from '../../src/platform/native';

/** 방문 기록 흉내: 스택과 지금 자리. 이전 페이지(-1)로 나가면 left 가 선다. */
function world(back: BackAction, pauseKey: string | null = null, first: unknown = null) {
  const on: Record<string, (() => void)[]> = {}, stack: unknown[] = [first], log: string[] = [], w = { at: 0, left: false, back, pauseKey };
  const fire = (t: string) => (on[t] || []).forEach(f => f());
  const win: BackWindow = {
    history: {
      get state() { return stack[w.at]; },
      pushState(d) { stack.length = w.at + 1; stack.push(d); w.at++; },
      back() { if (w.at === 0) { w.left = true; return; } w.at--; fire('popstate'); },
    },
    addEventListener(t, f) { (on[t] = on[t] || []).push(f); },
  };
  const h: NativeHooks = { back: () => w.back, press: c => log.push(c), flush: () => 0, pauseKey: () => w.pauseKey };
  return { w, win, h, log, stack, tap: () => fire('pointerup'), userBack: () => win.history.back() };
}

describe('웹 뒤로 가기', () => {
  it('게임 안에서는 페이지를 떠나지 않고 Escape 를 누른다', () => {
    const t = world('key'); expect(startWebBack(t.h, t.win, false)).toBe(true);
    t.tap(); t.userBack();
    expect(t.log).toEqual(['Escape']); expect(t.w.left).toBe(false);
    t.userBack(); // 손을 대지 않고 한 번 더
    expect(t.log).toEqual(['Escape', 'Escape']); expect(t.w.left).toBe(false);
  });
  it('영업 중이면 일시정지 키를 누른다', () => {
    const t = world('key', 'KeyP'); startWebBack(t.h, t.win, false);
    t.tap(); t.userBack(); expect(t.log).toEqual(['KeyP']);
  });
  it('시작 화면에서는 기록을 얹지 않고 그대로 나간다', () => {
    const t = world('leave'); startWebBack(t.h, t.win, false);
    t.tap(); expect(t.stack).toHaveLength(1);
    t.userBack(); expect(t.w.left).toBe(true); expect(t.log).toEqual([]);
  });
  it('게임을 하다 시작 화면으로 돌아왔으면 뒤로 한 번에 나간다', () => {
    const t = world('key'); startWebBack(t.h, t.win, false);
    t.tap(); t.w.back = 'leave'; t.userBack();
    expect(t.w.left).toBe(true); expect(t.log).toEqual([]);
  });
  it('여러 번 눌러도 문지기는 하나만 쌓인다', () => {
    const t = world('key'); startWebBack(t.h, t.win, false);
    t.tap(); t.tap(); t.tap(); expect(t.stack).toHaveLength(2);
  });
  it('시작 화면에서 한 번 눌러 들어온 화면에서도 빠져나가지 않는다', () => {
    const t = world('leave'), later: (() => void)[] = []; startWebBack(t.h, t.win, false, fn => later.push(fn));
    t.tap(); expect(t.stack).toHaveLength(1); // 누른 순간에는 아직 시작 화면이다
    t.w.back = 'key'; later.forEach(f => f()); // 화면이 바뀐 뒤에 한 번 더 본다
    t.userBack(); expect(t.w.left).toBe(false); expect(t.log).toEqual(['Escape']);
  });
  it('새로고침으로 문지기 위에서 다시 시작해도 또 쌓지 않는다', () => {
    const t = world('key', null, { [GUARD]: true }); startWebBack(t.h, t.win, false);
    t.tap(); expect(t.stack).toHaveLength(1);
  });
  it('Android 앱 안에서는 걸지 않는다', () => {
    const t = world('key'); expect(startWebBack(t.h, t.win, true)).toBe(false);
    t.tap(); expect(t.stack).toHaveLength(1);
  });
  it('기록을 못 쓰는 곳에서도 멈추지 않는다', () => {
    const t = world('key'); t.win.history.pushState = () => { throw new Error('denied'); };
    startWebBack(t.h, t.win, false); expect(() => t.tap()).not.toThrow();
  });
});
