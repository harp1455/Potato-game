// 사건 엔진(src/game/incidents.ts)과 오늘의 계획(src/game/growth.ts 의 planDay): 결정성, 하루 한 건, 쿨다운, 연속 방지와 보장, 조건, 이어짐, 선택지와 결과, 수정자, 기억
// (설계 3.5, 4.6, 4.9, 인수 기준 18~25). 1,000일 모의(tools/qa/growth-sim.ts)로 종류별 빈도를 본다.
import { describe, expect, it } from 'vitest';
import {
  LOG_MAX, SALT, adjustForPartner, affTargets, applyEffects, applyMods, castOf, daySeed, dueQueued, eligible, fillParam, incidentChance, modMul, modsFor, modsOf, openChoices, remember, rememberQuiet,
  repairSec, resolveAuto, resolveChoice, rollIncident, rollParam, rollShiftAt, shiftIncidentDue, weekModsFor, weightOf, whenOk,
} from '../../src/game/incidents';
import { planDay } from '../../src/game/growth';
import { applyDifficulty } from '../../src/game/difficulty';
import { emptyPay } from '../../src/game/economy';
import { createRng } from '../../src/game/rng';
import type { IncidentDef } from '../../src/game/growth-types';
import { simulate, weightedGrades } from '../../tools/qa/growth-sim';
import { ALL_OPEN, CREW, CREW_SKILLS, DIFFICULTY, GROWTH, INCIDENTS as I, PARTNERS, PROGRESSION, RIDERS, SEED, ctxAt, fresh, inc, mem, simOptions, tune } from './helpers/growth';

const DEFS = I.incidents, R = I.rules;
const SEEDS = Array.from({ length: 400 }, (_, i) => i * 104729 + 7);
const roll = (seed: number, ...a: Parameters<typeof ctxAt>) => rollIncident(DEFS, ctxAt(...a), R, createRng(seed));
const who = { partner: 'seongdo', rider: 'daeheon', cast: ['seongdo', 'daeheon', 'minjun', 'taebeom'], crew: CREW, staminaMin: 1, staminaMax: tune.staminaStart };
const state = (over = {}) => ({ wallet: 10000, pay: emptyPay(), stamina: 3, flags: {}, ...over });
const choiceState = (over = {}) => ({ rank: 0, wallet: 0, owned: {}, hasPartner: true, open: ALL_OPEN, ...over });
/** 테스트용 사건 하나 (조건만 바꿔 쓴다). */
const def = (over: Partial<IncidentDef>): IncidentDef => ({ id: 't', category: 'pace', timing: 'brief', weight: 1, cooldownDays: 0, when: {}, mods: [], choices: [], reactions: ['say'], ...over });

describe('따로 된 시드', () => {
  it('같은 입력이면 같은 값, 날짜나 소금이 다르면 다른 값', () => {
    expect(daySeed(SEED, 12, SALT.incident)).toBe(daySeed(SEED, 12, SALT.incident));
    const seeds = new Set<number>();
    for (let day = 1; day <= 200; day++) for (const salt of [SALT.incident, SALT.goals, SALT.param]) seeds.add(daySeed(SEED, day, salt));
    expect(seeds.size).toBe(600);
    expect(daySeed(SEED + 1, 12, SALT.incident)).not.toBe(daySeed(SEED, 12, SALT.incident));
  });
});

describe('오늘의 사건: 결정성', () => {
  it('같은 시드, 같은 날짜, 같은 기억이면 같은 사건', () => {
    for (const seed of SEEDS.slice(0, 100)) expect(roll(seed, 12)).toEqual(roll(seed, 12));
    expect(new Set(SEEDS.map(s => { const r = roll(s, 12); return r ? r.id : 'none'; })).size).toBeGreaterThan(5);
  });
  it('오늘의 계획은 몇 번을 세워도 같고, 이미 세운 것은 다시 굴리지 않는다', () => {
    const s = fresh({ inc: mem({ quiet: 3 }) }), c = { ...ctxAt(12), partners: PARTNERS, crew: CREW };
    const a = planDay(s, c, GROWTH), b = planDay(s, c, GROWTH);
    expect(a).toEqual(b);
    expect(a.incident).not.toBeNull();
    expect(planDay({ ...s, today: a, seedBase: s.seedBase + 99 }, c, GROWTH)).toBe(a); // 저장된 계획이 그대로 나온다
    expect(planDay({ ...s, today: { ...a, day: 11 } }, c, GROWTH)).toEqual(a);          // 다른 날의 계획은 버리고 다시 세운다
  });
  it('계획: 영업 중 사건이면 시각이 구간 안, 아니면 -1. 목표 후보는 사건과 따로 뽑힌다', () => {
    for (let k = 0; k < 300; k++) {
      const p = planDay(fresh({ seedBase: k * 31337, inc: mem({ quiet: 3 }) }), { ...ctxAt(12), partners: PARTNERS, crew: CREW }, GROWTH), d = p.incident ? inc(p.incident) : null;
      expect(p.goals.length).toBe(PROGRESSION.goals.offer);
      if (d && d.timing === 'shift') { expect(p.at).toBeGreaterThanOrEqual(d.shiftAt![0]); expect(p.at).toBeLessThanOrEqual(d.shiftAt![1]); } else expect(p.at).toBe(-1);
      expect(p.len).toBe('normal'); // 수습은 근무 길이를 고르지 못한다
    }
  });
  it('연습이나 저장하지 않는 판에서는 사건도 목표도 없다', () => {
    const p = planDay(fresh({ inc: mem({ quiet: 9 }) }), { ...ctxAt(12), partners: PARTNERS, crew: CREW, off: true }, GROWTH);
    expect([p.incident, p.goals]).toEqual([null, []]);
  });
});

describe('언제 일어나나', () => {
  it('3일차까지는 없다 (보장이 걸려 있어도)', () => {
    for (const day of [1, 2, R.startDay - 1]) for (const seed of SEEDS) expect(roll(seed, day, { memory: mem({ quiet: 9 }) })).toBeNull();
    expect(incidentChance({ totalDay: R.startDay - 1, memory: mem({ quiet: 9 }) }, R)).toBe(0);
    expect(incidentChance({ totalDay: R.startDay, memory: mem() }, R)).toBe(R.baseChance);
  });
  it('이틀 연속 사건 뒤 사흘째는 없다: 하루 뒤에는 있을 수 있다', () => {
    for (const seed of SEEDS) expect(roll(seed, 12, { memory: mem({ streak: R.maxStreakDays }) })).toBeNull();
    expect(SEEDS.some(seed => roll(seed, 12, { memory: mem({ streak: R.maxStreakDays - 1 }) }))).toBe(true);
  });
  it('사흘 조용한 뒤 나흘째는 꼭 있다: 이틀 조용했을 때는 없는 날도 있다', () => {
    for (const seed of SEEDS) expect(roll(seed, 12, { memory: mem({ quiet: R.pityDays }) })).not.toBeNull();
    expect(SEEDS.some(seed => !roll(seed, 12, { memory: mem({ quiet: R.pityDays - 1 }) }))).toBe(true);
  });
  it('확률: 어제 조용했으면 50%, 사건이 있었으면 25% (4,000번)', () => {
    const rate = (streak: number) => { let n = 0; for (let k = 0; k < 4000; k++) if (roll(k * 2654435761, 12, { memory: mem({ streak }) })) n++; return n / 4000; };
    expect(Math.abs(rate(0) - R.baseChance)).toBeLessThan(0.03);
    expect(Math.abs(rate(1) - R.afterIncidentChance)).toBeLessThan(0.03);
  });
  it('후보가 하나도 없으면 보장이 걸려도 조용하다', () => {
    for (const seed of SEEDS.slice(0, 50)) expect(rollIncident([def({ when: { minDay: 99 } })], ctxAt(12, { memory: mem({ quiet: 9 }) }), R, createRng(seed))).toBeNull();
  });
  it('꺼 두면(off) 없다', () => {
    for (const seed of SEEDS.slice(0, 50)) expect(roll(seed, 12, { memory: mem({ quiet: 9 }), off: true })).toBeNull();
  });
});

describe('후보', () => {
  it('쿨다운 12일: 일어난 뒤 11일째까지 후보에 없고 12일째에 돌아온다', () => {
    const g = inc('break_grill'), m = mem({ last: { break_grill: 10 }, lastCat: { equipment: 10 } });
    const has = (day: number) => eligible(DEFS, ctxAt(day, { memory: m }), R).some(d => d.id === 'break_grill');
    expect([has(10 + g.cooldownDays - 1), has(10 + g.cooldownDays), has(10 + g.cooldownDays + 1)]).toEqual([false, true, true]);
  });
  it('같은 범주는 사흘 안에 다시 안 나온다', () => {
    const m = mem({ last: { jinsang_choco: 20 }, lastCat: { customer: 20 } }), gap = R.sameCategoryGapDays;
    const customers = (day: number) => eligible(DEFS, ctxAt(day, { memory: m }), R).filter(d => d.category === 'customer').length;
    expect([customers(20 + gap - 1), customers(20 + gap)]).toEqual([0, 4]); // 초코는 자기 쿨다운이 남아 넷
    expect(eligible(DEFS, ctxAt(20 + gap - 1, { memory: m }), R).some(d => d.category === 'weather')).toBe(true);
  });
  it('가중치 0(이어짐 전용)은 뽑히지 않는다', () => {
    const ids = eligible(DEFS, ctxAt(40, { week: 8 }), R).map(d => d.id);
    expect(ids).not.toContain('equip_replace'); expect(ids).not.toContain('absent_return');
  });
  it('날짜 조건: 그 전날은 후보가 아니고 그날부터 후보다', () => {
    for (const id of ['rain', 'break_grill', 'group_order', 'break_cone', 'jinsang_refund', 'regular']) {
      const d = inc(id), day = d.when.minDay!;
      const has = (n: number) => eligible(DEFS, ctxAt(n, { week: 5, weekday: 2 }), R).some(x => x.id === id);
      expect([has(day - 1), has(day)], id).toEqual([false, true]);
    }
  });
  it('열린 메뉴, 라이더, 표시, 주, 요일, 시즌', () => {
    const ids = (over: Parameters<typeof ctxAt>[1]) => eligible(DEFS, ctxAt(13, over), R).map(d => d.id);
    expect(ids({ open: [] })).not.toContain('rain'); expect(ids({})).toContain('rain');
    expect(ids({ open: ['delivery'] })).not.toContain('break_cone'); expect(ids({ open: ['delivery'] })).not.toContain('jinsang_choco');
    expect([ids({ rider: 'daeheon' }).includes('jinsang_rider'), ids({ rider: 'taebeom' }).includes('jinsang_rider')]).toEqual([true, false]);
    expect([ids({}).includes('break_fry'), ids({ flags: { eq_new_fry: true } }).includes('break_fry')]).toEqual([true, false]);
    expect([ids({ week: 1 }).includes('hq_inspection'), ids({ week: 2 }).includes('hq_inspection')]).toEqual([false, true]);
    expect([2, 3, 4, 5].map(weekday => ids({ weekday }).includes('hoesik'))).toEqual([false, true, false, true]);
    expect([ids({ weekday: 1 }).includes('new_menu_week'), ids({ weekday: 1, season: false }).includes('new_menu_week'), ids({ weekday: 2 }).includes('new_menu_week')]).toEqual([true, false, false]);
  });
  it('그 밖의 조건: 직급, 지난 사건, 횟수', () => {
    const c = ctxAt(20, { rank: 2, memory: mem({ last: { rain: 17 }, count: { rain: 2 } }) });
    expect([whenOk({ minRank: 2 }, c), whenOk({ minRank: 3 }, c)]).toEqual([true, false]);
    expect([whenOk({ after: { id: 'rain', minDays: 3, maxDays: 3 } }, c), whenOk({ after: { id: 'rain', minDays: 4 } }, c), whenOk({ after: { id: 'rain', maxDays: 2 } }, c), whenOk({ after: { id: 'hoesik' } }, c)]).toEqual([true, false, false, false]);
    expect([whenOk({ count: { id: 'rain', max: 3 } }, c), whenOk({ count: { id: 'rain', max: 2 } }, c)]).toEqual([true, false]);
    expect([whenOk({ flags: ['a'] }, { ...c, flags: { a: true } }), whenOk({ flags: ['a', 'b'] }, { ...c, flags: { a: true } })]).toEqual([true, false]);
  });
  it('친목 주간에는 회식과 한가한 날의 가중치가 2배', () => {
    const mul = PROGRESSION.weekFocus.friendly.incidentWeightMul, c = ctxAt(13, { weightMul: mul });
    expect([weightOf(inc('hoesik'), c), weightOf(inc('slow_day'), c), weightOf(inc('rain'), c)]).toEqual([inc('hoesik').weight * 2, inc('slow_day').weight * 2, inc('rain').weight]);
  });
  it('가중 뽑기: 후보가 둘이고 가중치가 3:1 이면 그 비율로 나온다', () => {
    const two = [def({ id: 'a', weight: 3 }), def({ id: 'b', weight: 1, category: 'stock' })];
    let a = 0;
    for (let k = 0; k < 4000; k++) if (rollIncident(two, ctxAt(12, { memory: mem({ quiet: 3 }) }), R, createRng(k * 2654435761))!.id === 'a') a++;
    expect(Math.abs(a / 4000 - 0.75)).toBeLessThan(0.03);
  });
});

describe('예약과 강제', () => {
  it('예약이 오늘에 걸렸으면 그것이 오늘의 사건이다 (연속 제한보다 먼저)', () => {
    const m = mem({ streak: 2, queue: [{ id: 'absent_return', day: 12, param: { who: 'minjun' } }] });
    for (const seed of SEEDS.slice(0, 50)) expect(roll(seed, 12, { memory: m })).toEqual({ id: 'absent_return', param: { who: 'minjun' } });
    expect(roll(1, 11, { memory: mem({ streak: 2, queue: m.queue }) })).toBeNull(); // 아직 날짜가 안 됐다
    expect(dueQueued(m, 13)!.id).toBe('absent_return'); // 놓친 예약은 다음 날에라도 나온다
  });
  it('신메뉴 출시 주간은 2주차 월요일에 꼭 일어난다 (한 번만)', () => {
    const first = inc('new_menu_week').first!, day = (first.week - 1) * tune.weekDays + first.day;
    for (const seed of SEEDS.slice(0, 100)) expect(roll(seed, day)!.id).toBe('new_menu_week');
    expect(SEEDS.slice(0, 100).some(seed => { const r = roll(seed, day, { memory: mem({ count: { new_menu_week: 1 }, last: { new_menu_week: day }, lastCat: { promo: day } }) }); return r && r.id === 'new_menu_week'; })).toBe(false);
    expect(roll(1, day, { season: false, memory: mem({ streak: 2 }) })).toBeNull(); // 시즌 메뉴가 없는 주에는 강제도 없다
  });
  it('승진 뒤의 회식(promo_party)은 다음 수요일이나 금요일에 꼭 열린다', () => {
    const flags = { promo_party: true }, at = (weekday: number) => roll(3, 10 + weekday, { weekday, week: 3, flags, memory: mem({ streak: 2 }) });
    expect([at(1), at(2), at(3)!.id, at(5)!.id]).toEqual([null, null, 'hoesik', 'hoesik']);
  });
});

describe('기억', () => {
  const rng = () => createRng(5);
  it('일어난 사건과 선택이 기록되고 표시가 선다', () => {
    const r = remember(mem({ quiet: 2 }), inc('jinsang_rider'), 14, 'stepIn', {}, rng());
    expect(r.memory.log).toEqual([{ id: 'jinsang_rider', day: 14, choice: 'stepIn' }]);
    expect(r.flags).toEqual(['inc_jinsang_rider', 'inc_jinsang_rider_stepIn']);
    expect([r.memory.last.jinsang_rider, r.memory.lastCat.customer, r.memory.count.jinsang_rider, r.memory.streak, r.memory.quiet]).toEqual([14, 14, 1, 1, 0]);
  });
  it('받은 기억은 고치지 않는다', () => {
    const m = mem({ quiet: 2 }), before = JSON.stringify(m);
    remember(m, inc('rain'), 14, 'towel', {}, rng()); rememberQuiet(m);
    expect(JSON.stringify(m)).toBe(before);
  });
  it('조용한 하루: quiet +1, 연속 0', () => {
    expect(rememberQuiet(mem({ streak: 2, quiet: 0 }))).toMatchObject({ streak: 0, quiet: 1 });
  });
  it('기록은 최근 60건만 남고 횟수는 계속 센다', () => {
    let m = mem();
    for (let day = 1; day <= LOG_MAX + 5; day++) m = remember(m, inc('rain'), day, null, {}, rng()).memory;
    expect([m.log.length, m.log[0].day, m.log[LOG_MAX - 1].day, m.count.rain]).toEqual([LOG_MAX, 6, LOG_MAX + 5, LOG_MAX + 5]);
  });
  it('그릴 고장 한 번은 그냥 지나가고, 두 번이면 1~3일 안에 교체 건의가 걸린다', () => {
    const once = remember(mem(), inc('break_grill'), 10, 'self', { station: 'grill' }, rng());
    expect(once.memory.queue).toEqual([]);
    for (let k = 0; k < 50; k++) {
      const twice = remember(once.memory, inc('break_grill'), 25, 'self', { station: 'grill' }, createRng(k)), q = twice.memory.queue[0];
      expect(twice.memory.queue.length).toBe(1);
      expect([q.id, q.param]).toEqual(['equip_replace', { station: 'grill' }]);
      expect(q.day).toBeGreaterThanOrEqual(26); expect(q.day).toBeLessThanOrEqual(28);
    }
  });
  it('교체한 뒤에는 그 구역의 고장이 후보에 없다', () => {
    const fx = resolveChoice(inc('equip_replace'), 'sign', { station: 'grill' }), flags = applyEffects(state(), fx, who).flags;
    expect(flags).toEqual({ eq_new_grill: true });
    const ids = eligible(DEFS, ctxAt(40, { week: 8, flags }), R).map(d => d.id);
    expect([ids.includes('break_grill'), ids.includes('break_fry')]).toEqual([false, true]);
  });
  it('결근하면 1~2일 뒤에 돌아온 날이 걸리고, 그날이 지나면 예약이 지워진다', () => {
    const a = remember(mem(), inc('absent'), 10, 'solo', { absent: 'minjun', who: 'minjun' }, rng()), q = a.memory.queue[0];
    expect([q.id, q.param]).toEqual(['absent_return', { who: 'minjun' }]);
    expect(q.day === 11 || q.day === 12).toBe(true);
    const b = remember(a.memory, inc('absent_return'), q.day, null, q.param!, rng());
    expect(b.memory.queue).toEqual([]);
    expect(b.flags).toEqual(['inc_absent_return']);
  });
  it('회식: 여러 번 고른 것을 다 남기고, 승진 표시를 내린다. 안 가면 건너뛴 표시', () => {
    const went = remember(mem(), inc('hoesik'), 13, ['seat', 'second'], {}, rng());
    expect([went.memory.log[0].choice, went.flags, went.clear]).toEqual(['seat+second', ['inc_hoesik', 'inc_hoesik_seat', 'inc_hoesik_second'], ['promo_party']]);
    expect(remember(mem(), inc('hoesik'), 13, null, {}, rng()).flags).toEqual(['inc_hoesik', 'hoesik_skipped']);
  });
});

describe('인자', () => {
  const pc = { rider: 'daeheon', partners: PARTNERS, crew: CREW };
  it('결근자는 파트너 넷 가운데서, 같은 시드면 같은 사람', () => {
    const seen = new Set<string>();
    for (let k = 0; k < 200; k++) { const p = rollParam(inc('absent'), pc, createRng(k * 7919)); expect(p.absent).toBe(p.who); expect(PARTNERS).toContain(p.absent); seen.add(p.absent); }
    expect(seen.size).toBe(PARTNERS.length);
    expect(rollParam(inc('absent'), pc, createRng(3))).toEqual(rollParam(inc('absent'), pc, createRng(3)));
  });
  it('고장 난 구역과 오늘의 라이더가 들어가고, 예약이 들고 온 인자는 그대로다', () => {
    expect(rollParam(inc('break_fry'), pc, createRng(1))).toEqual({ rider: 'daeheon', station: 'fry' });
    expect(rollParam(inc('equip_replace'), pc, createRng(1), { station: 'cone' })).toEqual({ rider: 'daeheon', station: 'cone' });
  });
  it('회식 참석자: 그날의 파트너와 라이더에 두 명 더, 넷이 서로 다르다', () => {
    for (let k = 0; k < 100; k++) {
      const p = rollParam(inc('hoesik'), pc, createRng(k * 31)), cast = castOf(inc('hoesik'), p, 'minjun', 'daeheon');
      expect(p.order.split(',').sort()).toEqual([...CREW].sort());
      expect(cast.slice(0, 2)).toEqual(['minjun', 'daeheon']);
      expect([cast.length, new Set(cast).size]).toEqual([4, 4]);
    }
    const p = rollParam(inc('hoesik'), pc, createRng(1));
    expect(castOf(inc('hoesik'), p, null, 'daeheon').length).toBe(3); // 혼자 근무한 날
    expect(castOf(inc('rain'), p, 'minjun', 'daeheon')).toEqual([]);
  });
  it('영업 중 사건의 시각: 정해진 구간 안, 짧은 근무는 20~45%, 영업 중 사건이 아니면 -1', () => {
    for (let k = 0; k < 200; k++) {
      const n = rollShiftAt(inc('slow_day'), 'normal', R, createRng(k)), s = rollShiftAt(inc('slow_day'), 'short', R, createRng(k));
      expect(n).toBeGreaterThanOrEqual(0.5); expect(n).toBeLessThanOrEqual(0.62);
      expect(s).toBeGreaterThanOrEqual(R.shortShiftAt[0]); expect(s).toBeLessThanOrEqual(R.shortShiftAt[1]);
    }
    expect(rollShiftAt(inc('rain'), 'normal', R, createRng(1))).toBe(-1);
  });
  it('사건 창은 정한 시각이 지난 뒤, 피크가 아닐 때만 뜬다', () => {
    expect([shiftIncidentDue(0.3, 44, 150, false, R), shiftIncidentDue(0.3, 45, 150, false, R), shiftIncidentDue(0.3, 60, 150, true, R), shiftIncidentDue(0.3, 75, 150, false, R), shiftIncidentDue(-1, 149, 150, false, R)]).toEqual([false, true, false, true, false]);
  });
});

describe('선택지', () => {
  const ids = (id: string, over = {}) => openChoices(inc(id), choiceState(over), PROGRESSION).map(c => c.id);
  it('수리 기사는 스윙매니저부터, 파트너에게 부탁은 파트너가 있을 때만', () => {
    expect(ids('break_grill', { rank: 3 })).toEqual(['self', 'partner']);
    expect(ids('break_grill', { rank: 4 })).toEqual(['self', 'partner', 'tech']);
    expect(ids('break_grill', { rank: 4, hasPartner: false })).toEqual(['self', 'tech']);
  });
  it('교체 건의: 스윙매니저는 결재, 그 전에는 건의', () => {
    expect(ids('equip_replace', { rank: 3 })).toEqual(['ask', 'later']);
    expect(ids('equip_replace', { rank: 4 })).toEqual(['sign', 'later']);
  });
  it('우산은 가졌을 때만, 시식 의견은 트레이너부터', () => {
    expect(ids('rain')).toEqual(['towel', 'none']);
    expect(ids('rain', { owned: { umbrella: 1 } })).toEqual(['towel', 'umbrella', 'none']);
    expect([ids('new_menu_week', { rank: 2 }).includes('taste'), ids('new_menu_week', { rank: 3 }).includes('taste')]).toEqual([false, true]);
  });
  it('2차를 쏘는 선택지는 돈이 있을 때만: 39,900원은 안 나오고 40,000원은 나온다', () => {
    expect([ids('hoesik', { wallet: 39900 }).includes('secondTreat'), ids('hoesik', { wallet: 40000 }).includes('secondTreat')]).toEqual([false, true]);
  });
  it('어느 사건이든 고를 수 있는 선택지가 하나는 남는다 (돈도 직급도 파트너도 없을 때)', () => {
    for (const d of DEFS.filter(x => x.choices.length)) expect(openChoices(d, choiceState({ hasPartner: false, open: [] }), PROGRESSION).length, d.id).toBeGreaterThan(0);
  });
});

describe('결과', () => {
  it('자리를 인자로 채운다', () => {
    expect(fillParam('lent_umbrella_{rider}', { rider: 'taebeom' })).toBe('lent_umbrella_taebeom');
    expect(fillParam('eq_new_{station}', {})).toBe('eq_new_{station}');
    expect(resolveChoice(inc('rain'), 'umbrella', { rider: 'taebeom' })).toEqual([{ aff: { who: 'rider', n: 2 } }, { flag: 'lent_umbrella_taebeom' }]);
    expect(resolveChoice(inc('hoesik'), 'seat', { pick: 'minjun' })).toEqual([{ aff: { who: 'minjun', n: 2 } }, { flag: 'hoesik_sat_minjun' }]);
    expect(resolveChoice(inc('rain'), 'nope', {})).toEqual([]);
  });
  it('교체 건의: 첫 건의는 표시만, 두 번째 건의에 교체', () => {
    const d = inc('equip_replace'), p = { station: 'fry' };
    expect(resolveChoice(d, 'ask', p, {})).toEqual([{ flag: 'eq_ask_fry' }]);
    expect(resolveChoice(d, 'ask', p, { eq_ask_fry: true })).toEqual([{ flag: 'eq_new_fry' }]);
    expect(resolveChoice(d, 'ask', p, { eq_ask_grill: true })).toEqual([{ flag: 'eq_ask_fry' }]);
  });
  it('단골: 콘을 준 적이 있으면 다음부터 현금 팁이 3,000원 더 붙는다', () => {
    const d = inc('regular'), tip = (flags = {}) => applyEffects(state(), resolveChoice(d, 'greet', {}, flags), who).wallet - 10000;
    expect([tip(), tip({ regular_friend: true })]).toEqual([2000, 5000]);
  });
  it('돌아온 날: 그 크루 호감 +1, 혼자 버텼을 때만 체력 +1', () => {
    const d = inc('absent_return'), p = { who: 'minjun' };
    const solo = mem({ log: [{ id: 'absent', day: 10, choice: 'solo' }] }), sub = mem({ log: [{ id: 'absent', day: 3, choice: 'solo' }, { id: 'absent', day: 10, choice: 'sub' }] });
    expect(resolveAuto(d, p, solo)).toEqual([{ aff: { who: 'minjun', n: 1 } }, { stamina: 1 }]);
    expect(resolveAuto(d, p, sub)).toEqual([{ aff: { who: 'minjun', n: 1 } }]);
    expect(applyEffects(state(), resolveAuto(d, p, solo), who)).toMatchObject({ aff: { minjun: 1 }, stamina: 4 });
  });
  it('민준에게 진상 손님을 넘기면 현금 팁과 응대 경험치가 없다. 다른 크루는 그대로', () => {
    const fx = resolveChoice(inc('jinsang_banmal'), 'handoff', {});
    expect(adjustForPartner('handoff', fx, 'minjun', CREW_SKILLS)).toEqual([{ aff: { who: 'partner', n: 1 } }]);
    expect(adjustForPartner('handoff', fx, 'seongdo', CREW_SKILLS)).toEqual(fx);
    expect(adjustForPartner('polite', resolveChoice(inc('jinsang_banmal'), 'polite', {}), 'minjun', CREW_SKILLS)).toEqual([{ xp: { station: 'service', n: 12 } }]);
  });
  it('광식에게 수리를 맡기면 기사를 불러서 호감도 변화가 없다', () => {
    const fx = resolveChoice(inc('break_fry'), 'partner', {});
    expect(adjustForPartner('partner', fx, 'gwangsik', CREW_SKILLS)).toEqual([{ repair: 'partner' }, { partnerBusy: true }]);
    expect(adjustForPartner('partner', fx, 'gwancheol', CREW_SKILLS)).toEqual(fx);
  });
  it('입히기: 지갑은 0 아래로, 체력은 1~5 밖으로 나가지 않는다', () => {
    expect(applyEffects(state({ wallet: 500 }), [{ wallet: -1000 }], who).wallet).toBe(0);
    expect(applyEffects(state({ wallet: 40000 }), resolveChoice(inc('hoesik'), 'secondTreat', {}), who)).toMatchObject({ wallet: 0, stamina: 2, flags: { hoesik_treated: true }, aff: { seongdo: 2, daeheon: 2, minjun: 2, taebeom: 2 } });
    expect([applyEffects(state({ stamina: 1 }), [{ stamina: -1 }], who).stamina, applyEffects(state({ stamina: 5 }), [{ stamina: 1 }], who).stamina]).toEqual([1, 5]);
  });
  it('입히기: 수당은 급여에, 현금 팁은 지갑에, 경험치는 따로, 횟수 표시는 센다', () => {
    const r = applyEffects(state({ flags: { regular_seen: 2 } }), [{ payExtra: 15000 }, { walletTip: 1000 }, { xp: { station: 'service', n: 6 } }, { xp: { station: 'service', n: 6 } }, { flagCount: 'regular_seen' }, { flagCount: 'life_nest' }], who);
    expect([r.pay.extra, r.wallet, r.xp, r.flags]).toEqual([15000, 11000, { service: 12 }, { regular_seen: 3, life_nest: 1 }]);
  });
  it('입히기: 누구에게 가는가', () => {
    expect(affTargets('partner', who)).toEqual(['seongdo']); expect(affTargets('today', who)).toEqual(['seongdo', 'daeheon']);
    expect(affTargets('all', who)).toEqual(CREW); expect(affTargets('cast', who)).toEqual(who.cast);
    expect(affTargets('partner', { ...who, partner: null })).toEqual([]); expect(affTargets('nobody', who)).toEqual([]);
  });
  it('입히기: 영업이 받을 것(수리, 파트너 자리 비움, 선반 채우기, 잡담, 수정자)을 따로 돌려주고, 받은 상태는 고치지 않는다', () => {
    const s = state(), before = JSON.stringify(s);
    const r = applyEffects(s, [...resolveChoice(inc('break_grill'), 'partner', {}), ...resolveChoice(inc('slow_day'), 'stock', {}), ...resolveChoice(inc('slow_day'), 'chat', {}), ...resolveChoice(inc('absent'), 'solo', { absent: 'minjun' })], who);
    expect([r.repair, r.partnerBusy, r.fillShelves, r.chatNow, r.mods.map(m => m.type), r.flagsSet]).toEqual(['partner', true, true, true, ['noPartner', 'spawnMul', 'xpMul'], ['worked_solo']]);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('벌칙이 붙은 선택지가 없다: 호감도가 깎이는 결과는 없고, 지갑이 줄 때는 받는 것이 있다', () => {
    for (const d of DEFS) for (const c of d.choices) {
      const fx = resolveChoice(d, c.id, { pick: 'minjun', rider: 'daeheon', station: 'grill', absent: 'minjun' });
      for (const e of fx) if ('aff' in e) expect(e.aff.n, `${d.id}.${c.id}`).toBeGreaterThan(0);
      if (fx.some(e => 'wallet' in e && e.wallet < 0)) expect(fx.length, `${d.id}.${c.id}`).toBeGreaterThan(1);
    }
  });
});

describe('그날 한정 수정자', () => {
  const normal = applyDifficulty(tune, DIFFICULTY.levels.normal, DIFFICULTY);
  it('보통 난이도에 사건이 없으면 그날의 조정값은 data/config.json 과 완전히 같다', () => {
    const T = applyMods(normal, modsFor(null, null, []), DIFFICULTY.chanceCap);
    expect(T).toEqual(tune);
    for (const k of Object.keys(tune)) expect(Object.is(T[k], tune[k]), k).toBe(true);
  });
  it('비: 배달 비율 2.5배, 손님 간격 1.15배. data/config.json 은 그대로', () => {
    const before = JSON.stringify(tune), T = applyMods(tune, modsFor(inc('rain'), 'towel', []), DIFFICULTY.chanceCap);
    expect(T.deliveryRate).toBeCloseTo(tune.deliveryRate * 2.5, 10);
    expect([T.spawnCalm, T.spawnPeak]).toEqual([tune.spawnCalm * 1.15, tune.spawnPeak * 1.15]);
    expect(JSON.stringify(tune)).toBe(before);
    expect(modsOf(modsFor(inc('rain'), null, []), 'deliveryTip')).toEqual([{ type: 'deliveryTip', add: 300 }]);
  });
  it('아주 어려움에 비가 겹쳐도 배달 비율은 상한(0.5)을 넘지 않는다', () => {
    const T = applyMods(applyDifficulty(tune, DIFFICULTY.levels.expert, DIFFICULTY), modsFor(inc('rain'), null, []), DIFFICULTY.chanceCap);
    expect(T.deliveryRate).toBeCloseTo(tune.deliveryRate * 1.4 * 2.5, 10);
    expect(applyMods({ ...tune, deliveryRate: 0.3 }, modsFor(inc('rain'), null, []), DIFFICULTY.chanceCap).deliveryRate).toBe(DIFFICULTY.chanceCap.deliveryRate);
  });
  it('혼자 근무: 손님 간격 1.25배(덜 옴), 경험치 1.5배, 결근자가 수정자에 들어간다', () => {
    const mods = modsFor(inc('absent'), 'solo', [], { absent: 'gwangsik' });
    expect([modMul(mods, 'spawnMul'), modMul(mods, 'xpMul'), modsOf(mods, 'noPartner').length, modsOf(mods, 'absent')]).toEqual([1.25, 1.5, 1, [{ type: 'absent', who: 'gwangsik' }]]);
    expect(modsOf(modsFor(inc('absent'), 'sub', [], { absent: 'gwangsik' }), 'noPartner')).toEqual([]);
  });
  it('신메뉴 주간: 그 주 내내 시즌 메뉴 가중치 2배. 일어난 월요일에 두 번 걸리지 않는다', () => {
    const d = inc('new_menu_week'), week = weekModsFor(DEFS, mem({ last: { new_menu_week: 6 } }), 6);
    expect(week).toEqual(d.mods);
    expect(weekModsFor(DEFS, mem({ last: { new_menu_week: 6 } }), 11)).toEqual([]); // 다음 주
    for (const mods of [modsFor(null, null, week), modsFor(d, 'basic', week), modsFor(d, 'basic', [])]) {
      const T = applyMods(tune, mods);
      expect([T.wSeason, T.wSeasonSet, T.wBurger]).toEqual([tune.wSeason * 2, tune.wSeasonSet * 2, tune.wBurger]);
    }
  });
  it('한가한 날은 아침부터 손님 간격이 1.4배고, 선택지의 수정자가 더해진다', () => {
    expect(modMul(modsFor(inc('slow_day'), null, []), 'spawnMul')).toBe(1.4);
    expect(modsOf(modsFor(inc('hq_inspection'), 'check', []), 'wasteForgive')).toEqual([{ type: 'wasteForgive', n: 1 }]);
    expect(modsOf(modsFor(inc('group_order'), 'accept', []), 'bigOrder')[0]).toMatchObject({ tickets: 3, itemsEach: 4, noClaim: true });
    expect(modsFor(inc('group_order'), 'decline', [])).toEqual([]);
  });
  it('고치는 시간: 내가 20초, 파트너 12초(성도는 20초, 광식은 기사를 불러 8초), 수리 기사 6초', () => {
    const t = (by: 'self' | 'partner' | 'tech', p: string | null) => repairSec(by, p, I.repair, CREW_SKILLS);
    expect([t('self', 'minjun'), t('partner', 'minjun'), t('partner', 'gwancheol'), t('partner', 'seongdo'), t('partner', 'gwangsik'), t('tech', 'seongdo'), t('partner', null)])
      .toEqual([{ sec: 20, by: 'self' }, { sec: 12, by: 'partner' }, { sec: 12, by: 'partner' }, { sec: 20, by: 'partner' }, { sec: 8, by: 'tech' }, { sec: 6, by: 'tech' }, { sec: 20, by: 'self' }]);
  });
});

describe('1,000일 모의: 종류별 빈도', () => {
  const r = simulate(simOptions({ weeks: 200, choice: 'random', grade: weightedGrades('S:1,A:5,B:3,C:1') }), GROWTH);
  const chained = new Set(['equip_replace', 'absent_return']), forcedOk = new Set(['new_menu_week', 'hoesik', ...chained]);
  it('하루에 한 건까지, 5일차 전에는 없다', () => {
    expect(r.days).toBe(1000);
    expect(new Set(r.log.map(l => l.day)).size).toBe(r.log.length);
    expect(Math.min(...r.log.map(l => l.day))).toBeGreaterThanOrEqual(5); // 4일차부터지만 가장 이른 사건(비)의 조건이 5일차
  });
  it('한 주에 2건 안팎 (1.8~2.4건)', () => {
    const perWeek = r.incidentDays / 200;
    expect(perWeek).toBeGreaterThanOrEqual(1.8); expect(perWeek).toBeLessThanOrEqual(2.4);
  });
  it('사흘 연속은 이어진 사건이나 꼭 일어나는 사건(예약, 신메뉴 주간, 승진 회식)이 낄 때뿐이고, 나흘 연속은 없다', () => {
    const days = new Map(r.log.map(l => [l.day, l.id]));
    for (const l of r.log) {
      if (days.has(l.day - 1) && days.has(l.day - 2)) expect(forcedOk.has(l.id), `${l.day}일 ${l.id}`).toBe(true);
      expect(days.has(l.day - 1) && days.has(l.day - 2) && days.has(l.day - 3), `${l.day}일`).toBe(false);
    }
    expect(r.maxStreak).toBeLessThanOrEqual(R.maxStreakDays + 1);
  });
  it('조용한 날은 나흘을 넘지 않는다 (후보가 없던 초반을 빼면 사흘)', () => {
    expect(r.maxQuiet).toBeLessThanOrEqual(R.pityDays + 1);
    const days = r.log.map(l => l.day);
    for (let i = 1; i < days.length; i++) expect(days[i] - days[i - 1], `${days[i]}일`).toBeLessThanOrEqual(R.pityDays + 1);
  });
  it('뽑히는 사건은 자기 쿨다운을 지킨다', () => {
    const last: Record<string, number> = {};
    for (const l of r.log) {
      const d = inc(l.id);
      if (d.weight > 0 && !d.forceIfFlag && last[l.id] !== undefined) expect(l.day - last[l.id], `${l.id} ${l.day}일`).toBeGreaterThanOrEqual(d.cooldownDays);
      last[l.id] = l.day;
    }
  });
  it('열아홉 가지가 모두 한 번은 나오고, 어느 것도 쿨다운이 허락하는 것보다 자주 나오지 않는다', () => {
    for (const d of DEFS) {
      const n = r.byIncident[d.id] || 0;
      expect(n, d.id).toBeGreaterThanOrEqual(1);
      if (d.weight > 0 && d.cooldownDays > 0) expect(n, d.id).toBeLessThanOrEqual(Math.ceil(1000 / d.cooldownDays));
    }
  });
  it('자주 오는 것과 드문 것: 비·한가한 날·단체 주문이 진상 손님 한 종류보다 잦다', () => {
    const n = (id: string) => r.byIncident[id] || 0;
    for (const often of ['rain', 'slow_day', 'group_order']) for (const rare of ['jinsang_choco', 'jinsang_banmal', 'jinsang_refund', 'jinsang_rider']) expect(n(often), `${often} > ${rare}`).toBeGreaterThan(n(rare));
    for (const id of ['rain', 'slow_day', 'group_order', 'absent']) { expect(n(id), id).toBeGreaterThanOrEqual(25); expect(n(id), id).toBeLessThanOrEqual(70); }
    for (const id of ['jinsang_choco', 'jinsang_banmal', 'jinsang_refund']) { expect(n(id), id).toBeGreaterThanOrEqual(8); expect(n(id), id).toBeLessThanOrEqual(35); }
  });
  it('돌아온 날은 결근마다 한 번, 교체 건의는 같은 구역이 두 번 고장 난 뒤에만', () => {
    const n = (id: string) => r.byIncident[id] || 0;
    expect(Math.abs(n('absent') - n('absent_return'))).toBeLessThanOrEqual(1);
    const breaks = ['break_grill', 'break_fry', 'break_drink', 'break_cone'].reduce((a, id) => a + Math.max(0, n(id) - 1), 0);
    expect(n('equip_replace')).toBeLessThanOrEqual(breaks);
  });
  it('같은 인자로 다시 돌리면 사건의 순서가 같다', () => {
    const again = simulate(simOptions({ weeks: 200, choice: 'random', grade: weightedGrades('S:1,A:5,B:3,C:1') }), GROWTH);
    expect(again.log).toEqual(r.log);
    expect(again.save).toEqual(r.save);
  });
});
