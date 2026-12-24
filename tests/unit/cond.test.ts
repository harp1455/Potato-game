// 조건식 when (src/game/cond.ts, design/gdd/relationships.md 부록 A.1): 파서와 평가, 경계값.
import { describe, expect, it } from 'vitest';
import { evalCond, flagMatch, parseCond, splitTop, type CondCtx, type Route, type StatKey } from '../../src/game/cond';

const CREW = ['seongdo', 'minjun', 'daeheon'];
/** 손으로 만든 평가 값. 바꿀 칸만 over 로. */
function ctx(over: Partial<CondCtx> & { stats?: Record<string, Partial<Record<StatKey, number>>>; flags?: Record<string, number>; seen?: Record<string, number>; routes?: Record<string, Route> } = {}): CondCtx {
  const stats = over.stats || {}, flags = over.flags || {}, seen = over.seen || {}, routes = over.routes || {};
  return {
    owner: 'seongdo', crewIds: CREW, stat: (c, k) => (stats[c] && stats[c][k]) || 0,
    flag: f => f in flags, flagAt: f => flags[f] || 0, flagNames: () => Object.keys(flags),
    seenAt: id => (id in seen ? seen[id] : null), route: c => routes[c] || 'none',
    partner: null, partnerSince: null, today: 20, week: 4, day: 5, rank: 2, ranks: ['trainee', 'crew', 'senior', 'trainer'],
    pair: () => ({ bond: 12, rival: 2 }), incCount: id => (id === 'hoesik' ? 2 : 0),
    ...over,
  };
}

describe('조건 읽기 (parseCond)', () => {
  it('빈 조건은 항 없이 참', () => { expect(parseCond('')).toEqual({ ok: true, terms: [] }); expect(evalCond('', ctx())).toBe(true); expect(evalCond(undefined, ctx())).toBe(true); });
  it('공백을 무시하고 쉼표로 나눈다', () => {
    const p = parseCond(' trust >= 18 , flag:a ');
    expect(p.ok && p.terms.map(t => t.k)).toEqual(['stat', 'flag']);
  });
  it('괄호 안의 쉼표는 나누지 않는다', () => expect(splitTop('any(a,b),diff(x,y)>=1')).toEqual(['any(a,b)', 'diff(x,y)>=1']));
  it('괄호가 안 맞으면 null / 오류', () => { expect(splitTop('any(a')).toBeNull(); expect(parseCond('any(flag:a').ok).toBe(false); });
  const bad = ['love>=3', 'trust>=abc', 'route=married', 'partner>me', 'any()', 'any(any(flag:a))', 'flag:', 'diff(trust)>=1', 'bond(a,a)>=1', 'rank>=boss', 'trust@nobody>=1'];
  for (const b of bad) it(`읽을 수 없음: ${b}`, () => expect(parseCond(b, { crew: CREW, ranks: ['crew', 'senior'] }).ok).toBe(false));
  const good = ['trust>=18', 'close<10', 'heart@daeheon>=14', 'diff(trust,heart)>=-6', 'flag:dh_rest', '!flag:tb_pried', 'mem:dh_defended<=14', 'seen:daeheon9', '!seen:x', 'ago:daeheon9>=3',
    'route=dating', 'route!=friend', 'route@minjun=held', 'partner=me', 'partner=other', 'partner=none', 'partner!=none', 'partner=minjun', 'since>=10', 'week>=2', 'day>=3', 'total>=20',
    'rank>=senior', 'bond(daeheon,minjun)>=12', 'rival(daeheon,minjun)>=2', 'kept:mj_reply', 'broken:sd_plan', 'any(flag:a,flag:b)', 'flag:mj_*_kept', 'top2(heart)>=12', 'avg(aff)>=20', 'inc:hoesik>=2', 'strain<=4', 'aff>=44', 'rel>=3'];
  for (const g of good) it(`읽는다: ${g}`, () => expect(parseCond(g, { crew: CREW, ranks: ['crew', 'senior'] }).ok).toBe(true));
});

describe('조건 평가 (evalCond)', () => {
  it('문턱 바로 아래는 거짓, 문턱부터 참 (>=)', () => {
    expect(evalCond('trust>=18', ctx({ stats: { seongdo: { trust: 17 } } }))).toBe(false);
    expect(evalCond('trust>=18', ctx({ stats: { seongdo: { trust: 18 } } }))).toBe(true);
  });
  it('< 는 문턱에서 거짓', () => {
    expect(evalCond('strain<4', ctx({ stats: { seongdo: { strain: 3 } } }))).toBe(true);
    expect(evalCond('strain<4', ctx({ stats: { seongdo: { strain: 4 } } }))).toBe(false);
  });
  it('@크루 는 그 크루의 값, 없으면 장면 주인', () => {
    const c = ctx({ stats: { seongdo: { heart: 1 }, daeheon: { heart: 14 } } });
    expect(evalCond('heart@daeheon>=14', c)).toBe(true);
    expect(evalCond('heart>=14', c)).toBe(false);
  });
  it('주인이 없으면 주인 값 항은 거짓', () => expect(evalCond('trust>=0', ctx({ owner: null }))).toBe(false));
  it('diff: 신뢰 − 설렘 (민준 −6 경계)', () => {
    expect(evalCond('diff(trust,heart)>=-6', ctx({ stats: { seongdo: { trust: 4, heart: 10 } } }))).toBe(true);
    expect(evalCond('diff(trust,heart)>=-6', ctx({ stats: { seongdo: { trust: 3, heart: 10 } } }))).toBe(false);
  });
  it('그리고: 하나라도 거짓이면 거짓, any 는 하나라도 참이면 참', () => {
    const c = ctx({ flags: { a: 1 } });
    expect(evalCond('flag:a,flag:b', c)).toBe(false);
    expect(evalCond('any(flag:b,flag:a)', c)).toBe(true);
    expect(evalCond('any(flag:b,flag:c)', c)).toBe(false);
  });
  it('! 는 없을 때 참', () => { expect(evalCond('!flag:a', ctx())).toBe(true); expect(evalCond('!flag:a', ctx({ flags: { a: 1 } }))).toBe(false); });
  it('* 무늬 표시', () => {
    expect(flagMatch('mj_*_kept', 'mj_reply_kept')).toBe(true);
    expect(flagMatch('mj_*_kept', 'mj_reply_broken')).toBe(false);
    expect(evalCond('flag:mj_*_kept', ctx({ flags: { mj_open_kept: 3 } }))).toBe(true);
    expect(evalCond('flag:mj_*_kept', ctx({ flags: { sd_open_kept: 3 } }))).toBe(false);
  });
  it('kept:/broken: 은 <id>_kept / <id>_broken 표시', () => {
    expect(evalCond('kept:mj_reply', ctx({ flags: { mj_reply_kept: 3 } }))).toBe(true);
    expect(evalCond('broken:mj_reply', ctx({ flags: { mj_reply_kept: 3 } }))).toBe(false);
  });
  it('mem: 세운 지 N 일 이내. 날짜 0(이관 전)은 오래전이라 거짓 (E-10)', () => {
    expect(evalCond('mem:x<=14', ctx({ flags: { x: 6 } }))).toBe(true); // 20 − 6 = 14
    expect(evalCond('mem:x<=14', ctx({ flags: { x: 5 } }))).toBe(false); // 15
    expect(evalCond('mem:x<=14', ctx({ flags: { x: 0 } }))).toBe(false);
    expect(evalCond('mem:x>=14', ctx({ flags: { x: 0 } }))).toBe(true); // 이관 전 표시 = 오래전
    expect(evalCond('flag:x', ctx({ flags: { x: 0 } }))).toBe(true);
  });
  it('seen / ago', () => {
    const c = ctx({ seen: { daeheon9: 17 } });
    expect(evalCond('seen:daeheon9', c)).toBe(true);
    expect(evalCond('ago:daeheon9>=3', c)).toBe(true);
    expect(evalCond('ago:daeheon9>=4', c)).toBe(false);
    expect(evalCond('ago:never>=0', c)).toBe(false);
  });
  it('route 와 partner', () => {
    const c = ctx({ routes: { seongdo: 'dating', minjun: 'friend' }, partner: 'seongdo', partnerSince: 10 });
    expect(evalCond('route=dating,partner=me', c)).toBe(true);
    expect(evalCond('route@minjun=friend', c)).toBe(true);
    expect(evalCond('partner=other', c)).toBe(false);
    expect(evalCond('partner=other', { ...c, owner: 'minjun' })).toBe(true);
    expect(evalCond('partner!=none', c)).toBe(true);
    expect(evalCond('since>=10', c)).toBe(true);
    expect(evalCond('since>=11', c)).toBe(false);
  });
  it('사귀는 사람이 없으면 since 는 거짓, partner=none 은 참', () => {
    expect(evalCond('since>=0', ctx())).toBe(false);
    expect(evalCond('partner=none', ctx())).toBe(true);
  });
  it('직급은 ranks 순서로 비교한다', () => {
    expect(evalCond('rank>=senior', ctx())).toBe(true);
    expect(evalCond('rank>=trainer', ctx())).toBe(false);
    expect(evalCond('rank<=senior', ctx())).toBe(true);
  });
  it('크루 사이 값, 두 번째로 큰 값, 평균, 사건 횟수', () => {
    const c = ctx({ stats: { seongdo: { heart: 20, aff: 30 }, minjun: { heart: 12, aff: 30 }, daeheon: { heart: 3, aff: 0 } } });
    expect(evalCond('bond(daeheon,minjun)>=12,rival(daeheon,minjun)<3', c)).toBe(true);
    expect(evalCond('top2(heart)>=12', c)).toBe(true);
    expect(evalCond('top2(heart)>=13', c)).toBe(false);
    expect(evalCond('avg(aff)>=20', c)).toBe(true);
    expect(evalCond('inc:hoesik>=2', c)).toBe(true);
  });
  it('근무조와 계절: 같을 때만 참, != 는 반대. 값을 모르면 둘 다 거짓 (2번)', () => {
    const c = ctx({ shift: 'night', season: 'winter' });
    expect([evalCond('shift=night', c), evalCond('shift=open', c), evalCond('shift!=open', c), evalCond('season=winter,shift=night', c), evalCond('season=summer', c)]).toEqual([true, false, true, true, false]);
    expect([evalCond('shift=night', ctx()), evalCond('season=winter', ctx())]).toEqual([false, false]);
    expect([parseCond('shift=dawn').ok, parseCond('season=fall').ok]).toEqual([false, false]);
  });
  it('체력과 다툼', () => {
    expect([evalCond('stamina<=2', ctx({ stamina: 2 })), evalCond('stamina<=2', ctx({ stamina: 3 })), evalCond('stamina<=2', ctx())]).toEqual([true, false, false]);
    const c = ctx({ tense: id => id === 'seongdo' });
    expect([evalCond('tense', c), evalCond('!tense', c), evalCond('tense', ctx()), evalCond('!tense', ctx())]).toEqual([true, false, false, true]);
  });
  it('읽을 수 없는 조건은 거짓이고 알린다', () => {
    const msgs: string[] = [];
    expect(evalCond('love>=1', ctx(), m => msgs.push(m))).toBe(false);
    expect(msgs).toHaveLength(1);
  });
});
