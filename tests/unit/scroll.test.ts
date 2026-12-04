// 목록 스크롤 움직임(src/game/scroll.ts): 끌기, 탭 허용 거리, 관성, 휠, 끝에 붙기. 시간은 고정 스텝.
import { describe, expect, it } from 'vitest';
import { SCROLL_CFG, clampScroll, newScroll, stepScroll } from '../../src/game/scroll';

const DT = 1 / 60, MAX = 1000;
const at = (down: boolean, py: number, wheel = 0) => ({ down, py, wheel, enabled: true });

describe('스크롤', () => {
  it('손가락을 위로 올리면 올린 만큼 내려가고(내용이 올라간다), 탭 허용 거리를 넘는 순간을 한 번 알린다', () => {
    const s = newScroll(), crossed: boolean[] = [];
    crossed.push(stepScroll(s, at(true, 600), MAX, DT));
    for (let y = 590; y >= 500; y -= 10) crossed.push(stepScroll(s, at(true, y), MAX, DT));
    expect(crossed.filter(Boolean)).toHaveLength(1);
    expect(s.y).toBeGreaterThan(0); expect(s.y).toBeLessThanOrEqual(100);
  });
  it('탭 허용 거리 안에서 조금 흔들린 것은 움직이지 않는다', () => {
    const s = newScroll();
    stepScroll(s, at(true, 600), MAX, DT); stepScroll(s, at(true, 600 - SCROLL_CFG.tapSlop + 2), MAX, DT); stepScroll(s, at(false, 0), MAX, DT);
    expect(s.y).toBe(0); expect(s.v).toBe(0);
  });
  it('놓으면 관성으로 더 가다가 멈춘다', () => {
    const s = newScroll();
    stepScroll(s, at(true, 800), MAX, DT);
    for (let k = 1; k <= 10; k++) stepScroll(s, at(true, 800 - k * 20), MAX, DT);
    const let_go = s.y;
    let n = 0; while (s.v !== 0 && n++ < 600) stepScroll(s, at(false, 0), MAX, DT);
    expect(s.y).toBeGreaterThan(let_go); expect(s.v).toBe(0); expect(n).toBeLessThan(600);
  });
  it('휠은 바로 옮기고 끝에 붙는다', () => {
    const s = newScroll();
    stepScroll(s, at(false, 0, 120), MAX, DT); expect(s.y).toBe(120);
    stepScroll(s, at(false, 0, -500), MAX, DT); expect(s.y).toBe(0);
    stepScroll(s, at(false, 0, 5000), MAX, DT); expect(s.y).toBe(MAX);
  });
  it('내용이 칸보다 작으면 움직이지 않고, 꺼져 있으면 멈춘다', () => {
    const s = newScroll();
    stepScroll(s, at(false, 0, 300), -50, DT); expect(s.y).toBe(0);
    s.y = 300; s.v = 900; stepScroll(s, { down: false, py: 0, wheel: 0, enabled: false }, MAX, DT); expect(s.v).toBe(0); expect(s.y).toBe(300);
    expect(clampScroll(-5, 10)).toBe(0); expect(clampScroll(50, 10)).toBe(10);
  });
  it('같은 입력이면 같은 결과 (결정적)', () => {
    const run = () => { const s = newScroll(); stepScroll(s, at(true, 700), MAX, DT); for (let k = 1; k < 8; k++) stepScroll(s, at(true, 700 - k * 30), MAX, DT); for (let k = 0; k < 90; k++) stepScroll(s, at(false, 0), MAX, DT); return s.y; };
    expect(run()).toBe(run());
  });
});
