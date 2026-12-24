// 사이에 따라 달라지는 짧은 말의 게임 쪽 연결: 지금 저장의 관계 단계·연애 길·다툼으로 줄의 판을 고른다. 규칙은 game/lines.ts.
import { STORY } from '../content/index';
import type { Loose } from '../core/types';
import { linePool, type LineState } from '../game/lines';
import { rotate } from '../game/bond';
import { bsave, tense } from './bonds';
import { relStage } from './rel';

/** 지금 그 크루와의 사이. */
export function lineState(crew: string): LineState { const sv = bsave(); return { stage: relStage(crew), dating: !!sv.route && sv.route[crew] === 'dating', tense: tense(crew) }; }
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
/** 날마다 돌아가는 한 줄 (출근 인사). 없으면 빈 글자. */
export function dailyLine(pool: readonly string[], day: number): string { return rotate(pool, day) || ''; }
