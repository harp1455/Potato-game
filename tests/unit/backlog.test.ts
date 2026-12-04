// 대화 기록 버퍼(src/game/backlog.ts): 상한, 순서, 장면 경계 합치기, 비우기.
import { describe, expect, it } from 'vitest';
import { createBacklog } from '../../src/game/backlog';

const CAP = 5;
describe('대화 기록 버퍼', () => {
  it('넣은 순서대로 들고 있다', () => {
    const b = createBacklog(CAP);
    b.push({ kind: 'scene', who: null, text: '크루룸' }); b.push({ kind: 'line', who: 'seongdo', text: '안녕' }); b.push({ kind: 'pick', who: null, text: '응' });
    expect(b.lines().map(l => l.text)).toEqual(['크루룸', '안녕', '응']);
  });
  it('상한을 넘으면 가장 오래된 줄부터 버린다 (메모리 상한)', () => {
    const b = createBacklog(CAP);
    for (let i = 0; i < CAP * 3; i++) b.push({ kind: 'narr', who: null, text: 't' + i });
    expect(b.lines()).toHaveLength(CAP);
    expect(b.lines()[0].text).toBe('t' + (CAP * 2));
    expect(b.lines()[CAP - 1].text).toBe('t' + (CAP * 3 - 1));
  });
  it('기본 상한 200 줄짜리도 200 을 넘지 않는다', () => {
    const b = createBacklog(200);
    for (let i = 0; i < 1000; i++) b.push({ kind: 'line', who: 'minjun', text: String(i) });
    expect(b.lines()).toHaveLength(200);
  });
  it('장면 경계가 연달아 오면 마지막 것 하나만 남긴다', () => {
    const b = createBacklog(CAP);
    b.push({ kind: 'scene', who: null, text: '홀' }); b.push({ kind: 'scene', who: null, text: '골목' });
    expect(b.lines().map(l => l.text)).toEqual(['골목']);
  });
  it('빈 글은 넣지 않는다', () => {
    const b = createBacklog(CAP); b.push({ kind: 'line', who: 'a', text: '' });
    expect(b.lines()).toHaveLength(0);
  });
  it('바뀔 때만 버전이 오르고, 비우면 빈다', () => {
    const b = createBacklog(CAP), v0 = b.version();
    b.push({ kind: 'narr', who: null, text: 'x' }); expect(b.version()).toBe(v0 + 1);
    b.clear(); expect(b.lines()).toHaveLength(0); const v1 = b.version();
    b.clear(); expect(b.version()).toBe(v1);
  });
});
