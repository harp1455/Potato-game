// 4단계 관계 엔진의 규칙 (src/game/bond.ts, design/gdd/relationships.md 3~4절, 부록 B): 축 나누기, 출처, 서운함, 연애 길과 한 번에 한 사람,
// 약속, 답·갈등·기념일 문, 이모지, 반복 줄이기, 이관, 저장 검증. 표 데이터는 data/bonds.json, 조정값은 data/config.json.
import { describe, expect, it } from 'vitest';
import * as B from '../../src/game/bond';
import { BONDS } from '../../src/game/data';
import { bsaveOf, cfgOf, CREW6 } from './helpers/bond';
import { tune } from './helpers/tune';
import { fillWith } from '../../src/game/fill';

const cfg = cfgOf();
/** 6 판까지의 문턱: 5 → 6 이관이 축을 나눌 때 쓴다 (store.ts). */
const OLD: B.BondCfg = { ...cfg, rel1: B.OLD_CUTS[0], rel2: B.OLD_CUTS[1], rel3: B.OLD_CUTS[2], relR: B.OLD_CUTS[3], relRiderMul: 1 };
const sum = (b: { trust: number; close: number; heart: number }) => b.trust + b.close + b.heart;
/** 그 크루의 답 장면 조건 평가 값. */
const ctxOf = (sv: B.BondSave, owner: string, today: number) => B.condCtx(sv, owner, { today, week: 3, day: 1, rank: 1, ranks: ['trainee', 'crew'] }, cfg);
/** 이야기 9 를 at 일에 본 저장. */
function ninth(crew: string, aff: number, at: number, axes: Partial<B.BondState> = {}) {
  const sv = bsaveOf({ [crew]: aff });
  sv.seen[crew] = 9; sv.seenAt[crew + '9'] = at;
  Object.assign(sv.bond[crew], axes);
  return sv;
}

describe('축 나누기 (4.1)', () => {
  it('설계 예: 민준 rel 3, aff 3 → 신뢰 1, 친밀 0, 설렘 2, 나머지 (−4, 6, −2)', () => {
    const w = B.ratioFor('minjun', 'talk', 3, cfg);
    expect(w).toEqual([2, 2, 6]);
    expect(B.splitGain([0, 0, 0], 3, w)).toEqual({ give: [1, 0, 2], carry: [-4, 6, -2] });
  });
  it('설계 예: 성도 rel 3, aff 3 → 셋 다 1', () => {
    const w = B.ratioFor('seongdo', 'talk', 3, cfg);
    expect(w).toEqual([5, 2, 3]);
    expect(B.splitGain([0, 0, 0], 3, w).give).toEqual([1, 1, 1]);
  });
  it('합은 언제나 오른 양과 같고 같은 입력이면 같은 출력 (표 기반 216건)', () => {
    const ratios: B.Ratio[] = [[5, 3, 2], [2, 3, 5], [10, 0, 0], [0, 7, 3], [3, 4, 3], [0, 0, 10]];
    const carries = [[0, 0, 0], [-4, 6, -2], [9, -9, 0], [25, 15, -40], [-10, -10, 20], [3, 3, -6]];
    let n = 0;
    for (const w of ratios) for (const c of carries) for (let g = 1; g <= 6; g++) {
      const a = B.splitGain(c, g, w), b = B.splitGain(c, g, w);
      expect(a).toEqual(b);
      expect(a.give[0] + a.give[1] + a.give[2]).toBe(g);
      expect(a.give.every(x => x >= 0)).toBe(true);
      n++;
    }
    expect(n).toBe(216);
  });
  it('0 이하는 아무것도 안 준다', () => expect(B.splitGain([1, 2, 3], 0, [5, 3, 2])).toEqual({ give: [0, 0, 0], carry: [1, 2, 3] }));
  it('설렘은 관계 단계 2 부터: 단계 0~1 은 설렘 몫이 친밀로', () => {
    expect(B.ratioFor('minjun', 'talk', 0, cfg)).toEqual([2, 8, 0]);
    expect(B.ratioFor('minjun', 'talk', 1, cfg)).toEqual([2, 8, 0]);
    expect(B.ratioFor('minjun', 'talk', 2, cfg)).toEqual([2, 3, 5]);
  });
  it('출처가 정해진 것은 그 비율 (사건은 신뢰, 일상은 친밀, 밤 약속은 설렘 쪽)', () => {
    expect(B.ratioFor('seongdo', 'incident', 3, cfg)).toEqual([10, 0, 0]);
    expect(B.ratioFor('seongdo', 'daily', 3, cfg)).toEqual([0, 10, 0]);
    expect(B.ratioFor('seongdo', 'date:night', 3, cfg)).toEqual(BONDS.sources['date:night']);
  });
  it('크루별 기본 배분은 합이 10 이다 (data/bonds.json)', () => {
    for (const c of CREW6) expect(BONDS.split[c].reduce((a, b) => a + b, 0), c).toBe(10);
  });
});

describe('호감도와 축의 불변식 (3.1)', () => {
  it('gainAff: 축의 합 = 오른 호감도, aff 도 그만큼', () => {
    const sv = bsaveOf();
    for (let i = 0; i < 40; i++) B.gainAff(sv, 'daeheon', 1 + (i % 4), ['talk', 'daily', 'ride', 'weekend'][i % 4], cfg);
    expect(sum(sv.bond.daeheon)).toBe(sv.aff.daeheon);
    expect(sv.bond.daeheon.base).toBe(sv.aff.daeheon);
  });
  it('syncAff: 엔진 바깥에서 오른 aff 도 출처로 나눠 받는다, 줄면 축은 그대로', () => {
    const sv = bsaveOf();
    sv.aff.minjun += 5; B.syncAff(sv, 'minjun', 'work', cfg);
    expect(sv.bond.minjun).toMatchObject({ trust: 0, close: 5, heart: 0, base: 5 });
    sv.aff.minjun -= 3; B.syncAff(sv, 'minjun', 'work', cfg);
    expect([sum(sv.bond.minjun), sv.bond.minjun.base]).toEqual([5, 2]);
  });
  it('소수 호감도는 정수 몫만 나누고 나머지는 남겨 둔다', () => {
    const sv = bsaveOf({ seongdo: 0 });
    sv.aff.seongdo = 2.5; B.syncAff(sv, 'seongdo', 'talk', cfg);
    expect([sum(sv.bond.seongdo), sv.bond.seongdo.base]).toEqual([2, 2]);
    sv.aff.seongdo = 3.5; B.syncAff(sv, 'seongdo', 'talk', cfg);
    expect(sum(sv.bond.seongdo)).toBe(3);
  });
  it('applyAx: 양수는 축과 호감도에, 음수는 그 축의 0 까지만, strain 은 서운함에', () => {
    const sv = bsaveOf();
    sv.bond.seongdo.close = 1;
    const g = B.applyAx(sv, 'seongdo', { trust: 2, heart: 1, close: -3, strain: 2 }, 5, cfg);
    expect(g).toBe(3);
    expect(sv.aff.seongdo).toBe(3);
    expect(sv.bond.seongdo).toMatchObject({ trust: 2, heart: 1, close: 0, strain: 2, strainDay: 5 });
  });
  it('applyAx: aff 를 같이 적으면 호감도는 그 값', () => {
    const sv = bsaveOf();
    expect(B.applyAx(sv, 'seongdo', { trust: 1 }, 1, cfg, 0)).toBe(0);
    expect(sv.aff.seongdo).toBe(0);
  });
  it('모르는 크루는 아무것도 바꾸지 않는다', () => {
    const sv = bsaveOf();
    expect(B.gainAff(sv, 'ghost', 3, 'talk', cfg).give).toEqual([0, 0, 0]);
    expect(sv.aff.ghost).toBeUndefined();
  });
});

describe('서운함 (3.6, 4.5)', () => {
  it('0~strainMax 안에서만', () => {
    const sv = bsaveOf();
    B.addStrain(sv, 'minjun', 99, 1, cfg); expect(sv.bond.minjun.strain).toBe(tune.strainMax);
    B.addStrain(sv, 'minjun', -99, 1, cfg); expect(sv.bond.minjun.strain).toBe(0);
  });
  it('같이 근무한 날 strainDecayEvery 번에 1 씩 준다. 그날 오른 날은 안 준다', () => {
    const sv = bsaveOf(), every = cfg.strainDecayEvery;
    B.addStrain(sv, 'minjun', 3, 1, cfg);
    for (let d = 2; d < 2 + every; d++) B.workedTogether(sv, 'minjun', d, cfg);
    expect(sv.bond.minjun.strain).toBe(2);
    B.addStrain(sv, 'minjun', 1, 10, cfg);
    sv.bond.minjun.together = every - 1;
    B.workedTogether(sv, 'minjun', 10, cfg); // 그날 올랐다
    expect(sv.bond.minjun.strain).toBe(3);
  });
  it('연인이 근무한 날 다른 크루를 missEvery 번째 고를 때 +1', () => {
    const sv = bsaveOf();
    B.setRoute(sv, 'seongdo', 'dating', 1, cfg);
    const s0 = sv.bond.seongdo.strain;
    for (let i = 1; i < cfg.missEvery; i++) expect(B.pickedOther(sv, 'minjun', ['seongdo', 'daeheon'], 2, cfg)).toBe(false);
    expect(B.pickedOther(sv, 'minjun', ['seongdo', 'daeheon'], 2, cfg)).toBe(true);
    expect(sv.bond.seongdo.strain).toBe(s0 + 1);
    expect(B.pickedOther(sv, 'minjun', ['minjun', 'daeheon'], 3, cfg)).toBe(false); // 연인이 근무하지 않은 날은 세지 않는다
  });
});

describe('연애 길과 한 번에 한 사람 (3.5)', () => {
  it('사귀기: partner, partnerSince, 표시 route_<크루>_dating', () => {
    const sv = bsaveOf();
    expect(B.setRoute(sv, 'daeheon', 'dating', 12, cfg).ok).toBe(true);
    expect([sv.partner, sv.partnerSince, sv.route.daeheon, sv.flags.route_daeheon_dating, sv.flagAt.route_daeheon_dating]).toEqual(['daeheon', 12, 'dating', true, 12]);
  });
  it('연인이 있으면 다른 크루는 dating 이 될 수 없고 friend 가 된다', () => {
    const sv = bsaveOf();
    B.setRoute(sv, 'daeheon', 'dating', 12, cfg);
    const r = B.setRoute(sv, 'minjun', 'dating', 13, cfg);
    expect([r.ok, r.why, sv.route.minjun, sv.partner]).toEqual([false, 'partner', 'friend', 'daeheon']);
    expect(Object.values(sv.route).filter(x => x === 'dating')).toHaveLength(1);
  });
  it('보류는 크루마다 한 번 (E-06): 두 번째는 friend', () => {
    const sv = bsaveOf();
    B.setRoute(sv, 'minjun', 'held', 3, cfg);
    B.setRoute(sv, 'minjun', 'none', 4, cfg);
    expect(B.setRoute(sv, 'minjun', 'held', 9, cfg).why).toBe('heldTwice');
    expect(sv.route.minjun).toBe('friend');
  });
  it('사귀기 시작하면 다른 크루마다 반응 조각, 설렘 높은 크루는 서운함 +2·rival +2, 보류 크루는 마음 접기', () => {
    const sv = bsaveOf();
    sv.bond.minjun.heart = cfg.heartHigh; sv.bond.seongdo.heart = cfg.heartHigh - 1;
    B.setRoute(sv, 'gwancheol', 'held', 2, cfg);
    const r = B.setRoute(sv, 'daeheon', 'dating', 5, cfg);
    expect(r.jealous).toEqual(['minjun']);
    expect(r.folded).toEqual(['gwancheol']);
    expect(sv.bond.minjun.strain).toBe(2);
    expect(sv.bond.seongdo.strain).toBe(0);
    expect(sv.pair[B.pairKey('daeheon', 'minjun')].rival).toBe(BONDS.pairs['daeheon|minjun'][1] + 2);
    expect(sv.reactQ.map(x => `${x.crew}:${x.on}`)).toEqual(CREW6.filter(c => c !== 'daeheon').map(c => `${c}:${c === 'minjun' || c === 'gwancheol' ? 'dating-hi' : 'dating-lo'}`));
    B.reactSeen(sv, sv.reactQ.find(x => x.crew === 'gwancheol')!, 6, cfg);
    expect(sv.route.gwancheol).toBe('friend');
  });
  it('친구가 응원 조각을 보면 둘 사이 bond +1', () => {
    const sv = bsaveOf();
    B.setRoute(sv, 'minjun', 'friend', 1, cfg);
    B.setRoute(sv, 'daeheon', 'dating', 2, cfg);
    const b0 = sv.pair[B.pairKey('daeheon', 'minjun')].bond;
    B.reactSeen(sv, sv.reactQ.find(x => x.crew === 'minjun')!, 3, cfg);
    expect(sv.pair[B.pairKey('daeheon', 'minjun')].bond).toBe(b0 + 1);
  });
  it('사귀는 동안 다른 크루의 밤 약속·주말은 잠기고 친구끼리 약속은 열린다', () => {
    const sv = bsaveOf();
    expect(B.dateLocked(sv, 'minjun', 'night', cfg)).toBe(false);
    B.setRoute(sv, 'daeheon', 'dating', 2, cfg);
    for (const t of cfg.datingLocksOthers) expect(B.dateLocked(sv, 'minjun', t, cfg), t).toBe(true);
    expect(B.dateLocked(sv, 'minjun', 'coffee', cfg)).toBe(false);
    expect(B.dateLocked(sv, 'daeheon', 'night', cfg)).toBe(false);
  });
});

describe('약속 (3.6)', () => {
  it('지키면 신뢰 promiseKeepTrust, 표시 <id>_kept', () => {
    const sv = bsaveOf();
    B.makePromise(sv, { id: 'mj_reply', crew: 'minjun', keep: 'pick:minjun', days: 5 }, 10, cfg);
    expect(B.notePromise(sv, 'after', 'minjun', 11, cfg)).toEqual([]);
    expect(B.notePromise(sv, 'pick', 'minjun', 12, cfg).map(p => p.id)).toEqual(['mj_reply']);
    expect([sv.bond.minjun.trust, sv.aff.minjun, sv.flags.mj_reply_kept, sv.promises.length]).toEqual([tune.promiseKeepTrust, tune.promiseKeepTrust, true, 0]);
  });
  it('date:<크루>:<종류> 는 그 종류만', () => {
    expect(B.keepMatches('date:seongdo:walk', 'date', 'seongdo', 'walk')).toBe(true);
    expect(B.keepMatches('date:seongdo:walk', 'date', 'seongdo', 'meal')).toBe(false);
    expect(B.keepMatches('date:seongdo', 'date', 'seongdo', 'meal')).toBe(true);
    expect(B.keepMatches('after:seongdo', 'date', 'seongdo', 'coffee')).toBe(true); // 퇴근 후 약속도 마감 후에 고른 것
    expect(B.keepMatches('after:seongdo', 'date', 'minjun', 'coffee')).toBe(false);
    expect(B.keepMatches('after:seongdo', 'weekend', 'seongdo')).toBe(false);
    expect(B.keepMatches('date:seongdo', 'after', 'seongdo')).toBe(false);
  });
  it('기한 당일은 아직, 다음 날 어긴 것: 서운함 +1, 표시 <id>_broken, 호감도는 안 깎인다', () => {
    const sv = bsaveOf({ seongdo: 30 });
    B.makePromise(sv, { id: 'sd_plan', crew: 'seongdo', keep: 'weekend:seongdo', days: 10 }, 5, cfg);
    expect(B.expirePromises(sv, 15, cfg)).toEqual([]);
    expect(B.expirePromises(sv, 16, cfg).map(p => p.id)).toEqual(['sd_plan']);
    expect([sv.bond.seongdo.strain, sv.flags.sd_plan_broken, sv.aff.seongdo]).toEqual([1, true, 30]);
  });
  it('크루당 하나, 전체 promiseMax 개: 넘치면 가장 오래된 것이 조용히 사라진다', () => {
    const sv = bsaveOf();
    B.makePromise(sv, { id: 'a', crew: 'minjun', keep: 'pick:minjun', days: 5 }, 1, cfg);
    B.makePromise(sv, { id: 'b', crew: 'minjun', keep: 'pick:minjun', days: 5 }, 2, cfg);
    expect(sv.promises.map(p => p.id)).toEqual(['b']);
    ['seongdo', 'gwangsik', 'gwancheol', 'daeheon'].forEach((c, i) => B.makePromise(sv, { id: 'p' + i, crew: c, keep: 'after:' + c, days: 5 }, 3, cfg));
    expect(sv.promises).toHaveLength(cfg.promiseMax);
    expect(Object.keys(sv.flags).some(f => f.endsWith('_broken'))).toBe(false);
  });
});

describe('답 장면 문 (4.4, 크루별 3.4)', () => {
  const T9 = 10;
  it('이야기 9 전, 9 뒤 ansDelay 미만, relR 미만이면 아직 아니다', () => {
    const sv = ninth('daeheon', B.cutsOf('daeheon', cfg)[3], T9, { close: 12, heart: 10, trust: 12 }); sv.flags.dh_val = true;
    expect(B.ansGate(sv, 'daeheon', ctxOf(sv, 'daeheon', T9 + cfg.ansDelay - 1), cfg)).toBeNull();
    expect(B.ansGate(sv, 'daeheon', ctxOf(sv, 'daeheon', T9 + cfg.ansDelay), cfg)).toBe('open');
    sv.aff.daeheon = B.cutsOf('daeheon', cfg)[3] - 1;
    expect(B.ansGate(sv, 'daeheon', ctxOf(sv, 'daeheon', T9 + cfg.ansDelay), cfg)).toBeNull();
  });
  it('이야기 9 뒤의 데이트는 답을 늦추지 않고 앞당긴다: 종류마다 하루, 적어도 하루는 남는다', () => {
    const sv = ninth('minjun', cfg.relR, T9, { trust: 12, heart: 24 }); sv.flags.mj_reply_kept = true;
    sv.seenAt.date_minjun_meal = T9 - 2; // 이야기 9 전의 데이트는 세지 않는다
    expect(B.ansWait(sv, 'minjun', T9, cfg)).toBe(cfg.ansDelay);
    sv.seenAt.date_minjun_cafe = T9 + 1;
    expect(B.ansWait(sv, 'minjun', T9, cfg)).toBe(cfg.ansDelay - 1);
    expect(B.ansGate(sv, 'minjun', ctxOf(sv, 'minjun', T9 + cfg.ansDelay - 1), cfg)).toBe('open');
    for (const t of ['walk', 'movie', 'drink']) sv.seenAt['date_minjun_' + t] = T9 + 1;
    expect(B.ansWait(sv, 'minjun', T9, cfg)).toBe(1);
  });
  it('축이 모자라면 blocked (막힘 조각의 자리)', () => {
    const sv = ninth('daeheon', cfg.relR, T9, { close: 12, heart: 10, trust: 11 }); sv.flags.dh_val = true;
    expect(B.ansGate(sv, 'daeheon', ctxOf(sv, 'daeheon', 20), cfg)).toBe('blocked');
  });
  it('성도: 신뢰 26·친밀 10·설렘 8 과 이야기 9 의 답(sd_val), 서운함 4 면 막힌다', () => {
    const sv = ninth('seongdo', cfg.relR, T9, { trust: 26, close: 10, heart: 8 });
    expect(B.ansGate(sv, 'seongdo', ctxOf(sv, 'seongdo', 20), cfg)).toBe('blocked');
    sv.flags.sd_val = true;
    expect(B.ansGate(sv, 'seongdo', ctxOf(sv, 'seongdo', 20), cfg)).toBe('open');
    sv.bond.seongdo.strain = 4;
    expect(B.ansGate(sv, 'seongdo', ctxOf(sv, 'seongdo', 20), cfg)).toBe('blocked');
  });
  it('민준: 신뢰 12, 설렘 24 와 지킨 약속이 있어야. 설렘이 신뢰보다 훨씬 높아도 열린다', () => {
    const sv = ninth('minjun', cfg.relR, T9, { trust: 12, close: 0, heart: 24 });
    sv.flags.mj_reply_kept = true;
    expect(B.ansGate(sv, 'minjun', ctxOf(sv, 'minjun', 20), cfg)).toBe('open');
    sv.bond.minjun.heart = 240; // 민준은 설렘이 빨리 오른다: 차이가 커도 막지 않는다 (2026-12-13)
    expect(B.ansGate(sv, 'minjun', ctxOf(sv, 'minjun', 20), cfg)).toBe('open');
    sv.bond.minjun.trust = 11;
    expect(B.ansGate(sv, 'minjun', ctxOf(sv, 'minjun', 20), cfg)).toBe('blocked');
    sv.bond.minjun.trust = 12; delete sv.flags.mj_reply_kept;
    expect(B.ansGate(sv, 'minjun', ctxOf(sv, 'minjun', 20), cfg)).toBe('blocked');
  });
  it('태범: 밤일을 캐물은 기억이 있으면 신뢰 22', () => {
    const sv = ninth('taebeom', cfg.relR, T9, { trust: 16, close: 14, heart: 8 }); sv.flags.tb_val = true;
    expect(B.ansGate(sv, 'taebeom', ctxOf(sv, 'taebeom', 20), cfg)).toBe('open');
    sv.flags.tb_pried = true;
    expect(B.ansGate(sv, 'taebeom', ctxOf(sv, 'taebeom', 20), cfg)).toBe('blocked');
    sv.bond.taebeom.trust = 22;
    expect(B.ansGate(sv, 'taebeom', ctxOf(sv, 'taebeom', 20), cfg)).toBe('open');
  });
  it('관철: 아들에게 말한 조각(gwancheol_pre)을 본 뒤', () => {
    const sv = ninth('gwancheol', cfg.relR, T9, { trust: 16, close: 40, heart: 10 }); sv.flags.gc_val = true;
    expect(B.ansGate(sv, 'gwancheol', ctxOf(sv, 'gwancheol', 20), cfg)).toBe('blocked');
    sv.seenAt.gwancheol_pre = 15;
    expect(B.ansGate(sv, 'gwancheol', ctxOf(sv, 'gwancheol', 20), cfg)).toBe('open');
  });
  it('다른 크루와 사귀는 중이면 친구판, 보류 뒤 holdDays 가 지나야 다시', () => {
    const sv = ninth('daeheon', cfg.relR, T9, { close: 12, heart: 10, trust: 12 }); sv.flags.dh_val = true;
    B.setRoute(sv, 'daeheon', 'held', 14, cfg);
    expect(B.ansGate(sv, 'daeheon', ctxOf(sv, 'daeheon', 14 + cfg.holdDays - 1), cfg)).toBeNull();
    expect(B.ansGate(sv, 'daeheon', ctxOf(sv, 'daeheon', 14 + cfg.holdDays), cfg)).toBe('held');
    B.setRoute(sv, 'minjun', 'dating', 20, cfg);
    expect(B.ansGate(sv, 'daeheon', ctxOf(sv, 'daeheon', 21), cfg)).toBe('friend');
  });
  it('이관 저장(seenAt 없이 seen 9)은 날짜 0 으로 친다', () => {
    const sv = bsaveOf({ daeheon: cfg.relR }); sv.seen.daeheon = 9; Object.assign(sv.bond.daeheon, { close: 12, heart: 10, trust: 12 }); sv.flags.dh_val = true;
    expect(B.ansGate(sv, 'daeheon', ctxOf(sv, 'daeheon', cfg.ansDelay), cfg)).toBe('open');
  });
});

describe('갈등·기념일 문, 이모지, 속마음', () => {
  it('갈등: 사귄 지 conflictAfter 일 + rd2 를 봤거나, 서운함 conflictStrain', () => {
    const sv = bsaveOf();
    B.setRoute(sv, 'seongdo', 'dating', 10, cfg);
    expect(B.conflictGate(sv, 'seongdo', 10 + cfg.conflictAfter, cfg)).toBe(false);
    sv.seenAt.seongdo_rd2 = 12;
    expect(B.conflictGate(sv, 'seongdo', 10 + cfg.conflictAfter - 1, cfg)).toBe(false);
    expect(B.conflictGate(sv, 'seongdo', 10 + cfg.conflictAfter, cfg)).toBe(true);
    delete sv.seenAt.seongdo_rd2; sv.bond.seongdo.strain = cfg.conflictStrain;
    expect(B.conflictGate(sv, 'seongdo', 11, cfg)).toBe(true);
    expect(B.conflictGate(sv, 'minjun', 99, cfg)).toBe(false);
  });
  it('기념일: anniversaryEvery 일마다 한 번', () => {
    const sv = bsaveOf(), e = cfg.anniversaryEvery;
    B.setRoute(sv, 'seongdo', 'dating', 31, cfg);
    expect(B.annivGate(sv, 'seongdo', 31 + e - 1, cfg)).toBe(false);
    expect(B.annivGate(sv, 'seongdo', 31 + e, cfg)).toBe(true);
    sv.arcSeen.seongdo_anniv = 1; sv.seenAt.seongdo_anniv = 31 + e;
    expect(B.annivGate(sv, 'seongdo', 31 + 2 * e - 1, cfg)).toBe(false);
    expect(B.annivGate(sv, 'seongdo', 31 + 2 * e, cfg)).toBe(true);
  });
  it('기념일: 못 보고 지나간 회차는 한 번으로 합쳐진다', () => {
    const sv = bsaveOf(), e = cfg.anniversaryEvery, late = 31 + 3 * e + 2;
    B.setRoute(sv, 'seongdo', 'dating', 31, cfg);
    expect(B.annivGate(sv, 'seongdo', late, cfg)).toBe(true);
    B.markSeen(sv, 'seongdo_anniv', late, sv.arcSeen);
    expect(B.annivGate(sv, 'seongdo', late + 1, cfg)).toBe(false);
    expect(B.annivGate(sv, 'seongdo', 31 + 4 * e, cfg)).toBe(true);
  });
  it('답 장면의 문: 여섯 명 모두 서먹한 동안(tenseAt)에는 열리지 않는다', () => {
    for (const c of cfg.crewIds) { const m = /(?:^|,)strain<(\d+)/.exec(String(cfg.gate[c])); expect(m && +m[1], c).toBeLessThanOrEqual(cfg.conflictStrain); expect(m, c).toBeTruthy(); }
  });
  it('이모지 (4.6): 서운함 → 사귐 → 친구/절친 → 단계', () => {
    const sv = bsaveOf({ minjun: 0 }), st = ['a', 'b', 'c', 'd'];
    expect(B.bondEmoji(sv, 'minjun', st, cfg)).toBe('a');
    B.setRoute(sv, 'minjun', 'friend', 1, cfg); expect(B.bondEmoji(sv, 'minjun', st, cfg)).toBe('🙌');
    sv.bond.minjun.close = cfg.friendBest; expect(B.bondEmoji(sv, 'minjun', st, cfg)).toBe('🤝');
    sv.route.minjun = 'dating'; expect(B.bondEmoji(sv, 'minjun', st, cfg)).toBe('💞');
    sv.bond.minjun.strain = cfg.strainEmoji; expect(B.bondEmoji(sv, 'minjun', st, cfg)).toBe('🤨');
  });
  it('속마음 판: 서운함 strainMind 부터 strain, 아니면 길', () => {
    const sv = bsaveOf();
    expect(B.mindKey(sv, 'minjun', cfg)).toBeNull();
    sv.route.minjun = 'held'; expect(B.mindKey(sv, 'minjun', cfg)).toBe('held');
    sv.bond.minjun.strain = cfg.strainMind; expect(B.mindKey(sv, 'minjun', cfg)).toBe('strain');
  });
  it('주간 평가 판 (E-14): 서운함 strainEmoji 부터 strain, 사귐·친구는 길, 그 밖에는 단계', () => {
    const sv = bsaveOf();
    expect(B.weeklyKey(sv, 'minjun', cfg)).toBeNull();
    sv.route.minjun = 'held'; expect(B.weeklyKey(sv, 'minjun', cfg)).toBeNull();
    sv.route.minjun = 'friend'; expect(B.weeklyKey(sv, 'minjun', cfg)).toBe('friend');
    sv.route.minjun = 'dating'; expect(B.weeklyKey(sv, 'minjun', cfg)).toBe('dating');
    sv.bond.minjun.strain = cfg.strainEmoji - 1; expect(B.weeklyKey(sv, 'minjun', cfg)).toBe('dating');
    sv.bond.minjun.strain = cfg.strainEmoji; expect(B.weeklyKey(sv, 'minjun', cfg)).toBe('strain');
  });
  it('가장 많이 오른 축 (같으면 앞의 축)', () => {
    expect(B.topAxis([1, 2, 0])).toBe('close');
    expect(B.topAxis([2, 2, 2])).toBe('trust');
    expect(B.topAxis([0, 0, 0])).toBeNull();
  });
});

describe('반복 줄이기 (3.9)', () => {
  it('vary: 본 횟수로 판을 돌린다, 0 은 원래 줄', () => expect([0, 1, 2, 3, 4].map(n => B.varyIndex(n, 2))).toEqual([0, 1, 2, 0, 1]));
  it('rotate: 목록은 돌리고 문자열은 그대로', () => {
    expect(B.rotate(['a', 'b', 'c'], 4)).toBe('b');
    expect(B.rotate(['a', 'b'], -1)).toBe('b');
    expect(B.rotate('x', 9)).toBe('x');
    expect(B.rotate([], 1)).toBeNull();
  });
  it('alt: 위에서부터 첫 맞는 갈래', () => {
    const alts = [{ when: 'a', t: '1' }, { when: 'b', t: '2' }, { when: 'b', t: '3' }];
    expect(B.pickAlt(alts, w => w === 'b')!.t).toBe('2');
    expect(B.pickAlt(alts, () => false)).toBeNull();
  });
});

describe('5 → 6 이관의 처음 축 (4.3)', () => {
  const cfg = OLD; // 이관은 그때의 문턱으로 나눈다 (store.ts 의 5 → 6)
  it('축의 합 = aff (정수 몫), aff 0 이면 0', () => {
    for (const c of CREW6) for (const a of [0, 7, cfg.rel2, cfg.rel3, 60, 61.5]) expect(sum(B.migrateBond(c, a, {}, cfg)), `${c} ${a}`).toBe(Math.floor(a));
  });
  it('단계 2 전의 몫에는 설렘이 없다', () => expect(B.migrateBond('minjun', cfg.rel2 - 1, {}, cfg).heart).toBe(0));
  it('기억 보정은 친밀에서 옮기기만 한다', () => {
    const base = B.migrateBond('daeheon', 50, {}, cfg), moved = B.migrateBond('daeheon', 50, { dh_rest: true, dh_side: true, dh_candle: true, gift_fav_daeheon: true }, cfg);
    expect(sum(moved)).toBe(sum(base));
    expect(moved.trust - base.trust).toBe(2);
    expect(moved.heart - base.heart).toBe(2);
    expect(base.close - moved.close).toBe(4);
  });
  it('단계 2 미만이면 설렘 보정은 안 한다', () => {
    const m = B.migrateBond('daeheon', cfg.rel2 - 1, { dh_candle: true }, cfg);
    expect(m.heart).toBe(0);
  });
  it('음수 aff 는 축 0, base 는 aff', () => expect(B.migrateBond('seongdo', -3, {}, cfg)).toMatchObject({ trust: 0, close: 0, heart: 0, base: -3 }));
});

describe('크루 사이 값과 저장 검증 (3.8, 부록 B)', () => {
  it('처음 값: 15쌍, 사전순 키, 표에 없는 쌍은 기본값', () => {
    const p = B.initPairs(cfg);
    expect(Object.keys(p)).toHaveLength(15);
    expect(p['daeheon|minjun']).toEqual({ bond: 12, rival: 0 });
    expect(p[B.pairKey('taebeom', 'seongdo')]).toEqual({ bond: BONDS.pairDefault[0], rival: BONDS.pairDefault[1] });
    expect(B.pairKey('minjun', 'daeheon')).toBe('daeheon|minjun');
  });
  it('addPair 는 0~상한', () => {
    const sv = bsaveOf();
    B.addPair(sv, 'minjun', 'daeheon', { bond: 99, rival: -99 }, cfg);
    expect(sv.pair['daeheon|minjun']).toEqual({ bond: cfg.pairBondMax, rival: 0 });
  });
  it('빈 저장은 통과', () => expect(B.validateBondSave(bsaveOf() as unknown as Record<string, unknown>, CREW6, cfg.strainMax)).toBeNull());
  const bad: [string, (s: B.BondSave) => void][] = [
    ['축이 음수', s => { s.bond.minjun.trust = -1; }],
    ['축이 소수', s => { s.bond.minjun.close = 1.5; }],
    ['서운함 상한 초과', s => { s.bond.minjun.strain = cfg.strainMax + 1; }],
    ['모르는 길', s => { (s.route as Record<string, string>).minjun = 'married'; }],
    ['사귀는 사람 둘', s => { s.route.minjun = 'dating'; s.route.daeheon = 'dating'; s.partner = 'minjun'; s.partnerSince = 1; }],
    ['partner 의 길이 dating 아님', s => { s.partner = 'minjun'; s.partnerSince = 1; }],
    ['dating 인데 partner 없음', s => { s.route.minjun = 'dating'; }],
    ['쌍 키가 사전순 아님', s => { s.pair['minjun|daeheon'] = { bond: 1, rival: 0 }; }],
    ['약속이 넘침', s => { s.promises = [1, 2, 3, 4].map(i => ({ id: 'p' + i, crew: 'minjun', keep: 'pick:minjun', due: 9, made: 1 })); }],
    ['seenAt 이 글자', s => { (s.seenAt as Record<string, unknown>).x = 'today'; }],
  ];
  for (const [name, f] of bad) it(`거부: ${name}`, () => { const s = bsaveOf(); f(s); expect(B.validateBondSave(s as unknown as Record<string, unknown>, CREW6, cfg.strainMax)).not.toBeNull(); });
});

describe('대사 치환 {partner}·{weeks} (부록 C)', () => {
  it('받침에 맞는 조사', () => {
    expect(fillWith('{partner이} 웃었다', '감자', '성도', 1)).toBe('성도가 웃었다');
    expect(fillWith('{partner이} 웃었다', '감자', '민준', 1)).toBe('민준이 웃었다');
    expect(fillWith('{partner와} {name}', '감자', '대헌', 1)).toBe('대헌과 감자');
    expect(fillWith('{partner를}', '감자', '태범', 1)).toBe('태범을');
  });
  it('{name을}·{name이} 처럼 붙여 쓰면 이름 받침에 맞는 조사', () => {
    expect(fillWith('{name을} 본다, {name이} 웃는다', '테스트', null, 1)).toBe('테스트를 본다, 테스트가 웃는다');
    expect(fillWith('{name과} {name은}', '감자탕', null, 1)).toBe('감자탕과 감자탕은');
    expect(fillWith('{name}', '테스트', null, 1)).toBe('테스트');
  });
  it('{weeks} 와 연인이 없을 때', () => {
    expect(fillWith('{weeks}주째', '감자', null, 3)).toBe('3주째');
    expect(fillWith('{partner}', '감자', null, 1)).toBe('그 사람');
  });
});

describe('다투는 동안 (22번, 39번)', () => {
  it('연인의 갈등(rd3)을 보고 화해(rd4) 전이면 다투는 중이다. 화해하면 끝난다', () => {
    const sv = bsaveOf();
    B.setRoute(sv, 'seongdo', 'dating', 10, cfg);
    expect(B.isTense(sv, 'seongdo', cfg)).toBe(false);
    sv.seenAt.seongdo_rd3 = 20;
    expect(B.isTense(sv, 'seongdo', cfg)).toBe(true);
    expect(B.mindKey(sv, 'seongdo', cfg)).toBe('strain');
    sv.seenAt.seongdo_rd4 = 26;
    expect(B.isTense(sv, 'seongdo', cfg)).toBe(false);
    expect(B.mindKey(sv, 'seongdo', cfg)).toBe('dating');
  });
  it('사귀지 않아도 서운함이 conflictStrain 이상이면 다투는 중이다', () => {
    const sv = bsaveOf();
    sv.bond.taebeom.strain = cfg.conflictStrain - 1; expect(B.isTense(sv, 'taebeom', cfg)).toBe(false);
    sv.bond.taebeom.strain = cfg.conflictStrain; expect(B.isTense(sv, 'taebeom', cfg)).toBe(true);
  });
});

describe('특별한 날의 속마음 칸 (28번)', () => {
  it('길이 정해진 날이 먼저, 그다음 화해·다툼·첫 입맞춤·이야기 9. 다음 날이면 없다', () => {
    const sv = bsaveOf(), day = (t: number) => B.mindDayKey(sv, 'minjun', t);
    expect(day(5)).toBeNull();
    sv.seenAt.minjun9 = 10; expect([day(10), day(11)]).toEqual(['ninth', null]);
    B.setRoute(sv, 'minjun', 'held', 13, cfg); expect(day(13)).toBe('hold');
    B.setRoute(sv, 'minjun', 'dating', 17, cfg); expect([day(17), day(18)]).toEqual(['first', null]);
    sv.seenAt.minjun_rd6 = 19; expect(day(19)).toBe('touch');
    sv.seenAt.minjun_rd3 = 25; expect(day(25)).toBe('fight');
    sv.seenAt.minjun_rd4 = 31; expect(day(31)).toBe('makeup');
    B.setRoute(sv, 'daeheon', 'friend', 31, cfg); expect(B.mindDayKey(sv, 'daeheon', 31)).toBe('no');
  });
});

describe('6 → 7 이관: 문턱이 올라도 자리는 그대로 (10번)', () => {
  const NEW = B.cutsOf('seongdo', cfg), RID = B.cutsOf('taebeom', cfg);
  it('라이더의 문턱은 relRiderMul 배다', () => expect(RID).toEqual(NEW.map(n => Math.round(n * cfg.relRiderMul))));
  it('옛 문턱에 딱 있던 값은 새 문턱에, 그 바로 아래는 새 문턱 아래에 놓인다', () => {
    for (const cuts of [NEW, RID]) B.OLD_CUTS.forEach((o, i) => {
      expect(B.rescaleAff(o, cuts), `문턱 ${i}`).toBe(cuts[i]);
      expect(B.rescaleAff(o - 1, cuts), `문턱 ${i} 아래`).toBeLessThan(cuts[i]);
    });
  });
  it('커지는 값이고, 0 과 음수는 그대로, relR 을 넘은 몫은 그대로 더한다', () => {
    let last = -1;
    for (let a = 0; a <= 80; a++) { const n = B.rescaleAff(a, NEW); expect(n).toBeGreaterThanOrEqual(last); last = n; }
    expect([B.rescaleAff(0, NEW), B.rescaleAff(-4, NEW), B.rescaleAff(B.OLD_CUTS[3] + 7, NEW)]).toEqual([0, -4, NEW[3] + 7]);
  });
  it('늘어난 몫은 축의 비율대로 쌓이고 합이 맞는다. 빈 축이면 친밀로', () => {
    const b = { ...B.blankBond(40), trust: 10, close: 20, heart: 10 };
    B.growAxes(b, 41);
    expect([b.trust + b.close + b.heart, b.base]).toEqual([81, 81]);
    expect([b.trust, b.heart]).toEqual([20, 20]); expect(b.close).toBe(41);
    const e = B.blankBond(0); B.growAxes(e, 5); expect([e.trust, e.close, e.heart]).toEqual([0, 5, 0]);
  });
  it('절친 문턱도 라이더는 relRiderMul 배', () => expect([B.bestAt('minjun', cfg), B.bestAt('daeheon', cfg)]).toEqual([cfg.friendBest, Math.ceil(cfg.friendBest * cfg.relRiderMul)]));
});
