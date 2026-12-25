// 사이에 따라 달라지는 짧은 말의 게임 쪽 연결: 지금 저장의 관계 단계·연애 길·다툼으로 줄의 판을 고른다. 규칙은 game/lines.ts.
import { STORY } from '../content/index';
import type { Loose } from '../core/types';
import { linePool, lineStage, type LineState } from '../game/lines';
import { rotate } from '../game/bond';
import { bsave, tense } from './bonds';
import { relStage } from './rel';

/** 지금 그 크루와의 사이. 친구로 정했으면 단계가 r2 에서 멈춘다 (r3 은 설레는 줄). */
export function lineState(crew: string): LineState { const r = (bsave().route || {})[crew] || 'none'; return { stage: lineStage(relStage(crew), r), dating: r === 'dating', tense: tense(crew) }; }
/** 근무 중 한마디 crew.<크루>.work.<key> 의 지금 판. */
export function workLines(crew: string, key: string): readonly string[] { const w: Loose = STORY.crew[crew].work; return linePool(w && w[key], lineState(crew)); }
/** 라이더의 콜 crew.<크루>.call 의 지금 판. */
export function callLines(crew: string): readonly string[] { return linePool(STORY.crew[crew].call, lineState(crew)); }
/** 라이더의 인사: 다투거나 사귀는 중이면 crew.<크루>.helloR, 아니면 관계 단계별 hello. */
export function helloLines(crew: string): readonly string[] {
  const cr: Loose = STORY.crew[crew], st = lineState(crew), R = cr.helloR || {};
  const own = st.tense ? R.tense : st.dating ? R.dating : null;
  return linePool(own || (cr.hello && cr.hello[Math.min(cr.hello.length - 1, st.stage)]), st);
}
/**
 * 그날의 첫마디 한 줄 (출근 인사). 날짜가 아니라 그 판을 쓴 횟수로 돌린다: 하루 걸러 만나는 크루도 모든 줄을 차례로 말한다. 없으면 빈 글자.
 * 횟수는 lineSeen 의 <kind>:<크루>:<판> 에 센다.
 */
export function dailyLine(crew: string, kind: 'start' | 'tired' | 'hello', pool: readonly string[]): string {
  if (!pool.length) return '';
  const st = lineState(crew), seen = bsave().lineSeen, key = `${kind}:${crew}:${st.tense ? 'tense' : st.dating ? 'dating' : st.stage}`, n = seen[key] || 0;
  seen[key] = n + 1;
  return rotate(pool, n) || '';
}
