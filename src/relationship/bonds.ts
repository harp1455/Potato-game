// 4단계 관계 엔진의 게임 쪽 연결: 조정값(tune)과 표(data/bonds.json)를 합친 BondCfg, 오늘의 조건 평가 값.
// 규칙은 game/bond.ts, 조건식은 game/cond.ts (둘 다 순수 함수). 여기는 G.state.save 를 넘겨 준다.
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { BONDS, PROGRESSION } from '../game/data';
import { bondCfgFrom, condCtx, isTense, type BondCfg, type BondSave } from '../game/bond';
import { evalCond } from '../game/cond';
import { shiftOf, totalDay, weatherOf } from '../shop/calendar';
import { CREW_IDS, RIDERS } from './rel';

/** 지금 조정값으로 만든 관계 엔진 설정. 조정 패널이 값을 바꿀 수 있어 부를 때마다 만든다(가볍다). */
export function bondCfg(): BondCfg {
  return bondCfgFrom(BONDS, tune as Record<string, number>, CREW_IDS, RIDERS);
}
/** 지금 저장 (관계 엔진이 읽는 모양). */
export function bsave(): BondSave { return G.state.save as unknown as BondSave; }
/** 오늘 (totalDay). */
export function today(): number { return totalDay(G.state.save); }
/** 장면 주인 owner 로 조건을 평가할 값. */
export function ctxFor(owner: string | null) {
  const sv: Loose = G.state.save;
  return condCtx(bsave(), owner, { today: today(), week: sv.week, day: sv.day, rank: sv.rank || 0, ranks: PROGRESSION.ranks.map(r => r.id), incCount: (id: string) => (sv.inc && sv.inc.count && sv.inc.count[id]) || 0, shift: shiftOf(sv).id, season: weatherOf(sv), stamina: sv.stamina }, bondCfg());
}
/** 그 크루와 다투는 중인가 (갈등과 화해 사이, 또는 서운함이 크다). */
export function tense(crew: string | null | undefined): boolean { return !!crew && !!bsave().bond && isTense(bsave(), crew, bondCfg()); }
const warned = new Set<string>();
/** 조건 평가 (없으면 참). 읽을 수 없는 조건은 거짓 + 콘솔 경고 한 번. */
export function when(cond: string | undefined, owner: string | null): boolean {
  return evalCond(cond, ctxFor(owner), msg => { if (!warned.has(msg)) { warned.add(msg); console.warn('[when]', msg); } });
}
