// 크루 차별화(src/game/crewskills.ts): 호흡의 문턱, 특기 횟수와 강화, 약점, 궁합, 라이더의 배달 방식 (설계 3.8, 4.7, 인수 기준 27~29).
import { describe, expect, it } from 'vitest';
import { nextStreak, riderStyle, specialtyCharges, specialtyEffect, synergyStations, teamworkBonus, teamworkLevel, weaknessOf } from '../../src/game/crewskills';
import { STATION_IDS } from '../../src/game/growth-types';
import { CREW_SKILLS as C, PARTNERS, RIDERS } from './helpers/growth';

const AT = C.teamwork.partnerAt, SLOW = C.partners.gwangsik.weakness.teamworkAt!;
const day = (over = {}) => ({ totalDay: 10, count: 0, streak: 1, practice: false, ...over });

describe('호흡', () => {
  it('문턱의 아래, 같음, 위: 5 · 12 · 25회', () => {
    expect([AT[0] - 1, AT[0], AT[0] + 1, AT[1] - 1, AT[1], AT[2] - 1, AT[2], 999].map(n => teamworkLevel('seongdo', n, C))).toEqual([0, 1, 1, 1, 2, 2, 3, 3]);
  });
  it('광식만 늦게 맞는다: 7 · 15 · 30회', () => {
    expect(SLOW).toEqual([7, 15, 30]);
    expect([AT[0], SLOW[0] - 1, SLOW[0], SLOW[1] - 1, SLOW[1], SLOW[2] - 1, SLOW[2]].map(n => teamworkLevel('gwangsik', n, C))).toEqual([0, 0, 1, 1, 2, 2, 3]);
    for (const p of PARTNERS.filter(x => x !== 'gwangsik')) expect(teamworkLevel(p, AT[0], C), p).toBe(1);
  });
  it('라이더는 같이 뛴 날 수로, 모르는 크루는 0', () => {
    const R = C.teamwork.riderAt;
    for (const r of RIDERS) expect([R[0] - 1, R[0], R[1], R[2]].map(n => teamworkLevel(r, n, C)), r).toEqual([0, 1, 2, 3]);
    expect(teamworkLevel('nobody', 99, C)).toBe(0);
  });
  it('호흡이 주는 것: Lv1 도움 게이지 절반, 라이더 Lv1 경험치 1.2배, Lv3 인내 1.1배', () => {
    expect(teamworkBonus(0, 0, C)).toEqual({ helpStart: 0, deliveryXpMul: 1, deliveryPatienceMul: 1 });
    expect(teamworkBonus(1, 1, C)).toEqual({ helpStart: 0.5, deliveryXpMul: 1.2, deliveryPatienceMul: 1 });
    expect(teamworkBonus(3, 2, C)).toEqual({ helpStart: 0.5, deliveryXpMul: 1.2, deliveryPatienceMul: 1 });
    expect(teamworkBonus(0, 3, C)).toEqual({ helpStart: 0, deliveryXpMul: 1.2, deliveryPatienceMul: 1.1 });
  });
});

describe('특기 횟수', () => {
  it('1일차와 연습에서는 없고 2일차부터 한 번', () => {
    expect([1, 2, 3].map(totalDay => specialtyCharges('seongdo', day({ totalDay }), C))).toEqual([0, 1, 1]);
    expect(specialtyCharges('seongdo', day({ practice: true }), C)).toBe(0);
  });
  it('같이 근무 12회면 두 번 (광식은 15회)', () => {
    expect([AT[1] - 1, AT[1]].map(count => specialtyCharges('minjun', day({ count }), C))).toEqual([1, 2]);
    expect([AT[1], SLOW[1] - 1, SLOW[1]].map(count => specialtyCharges('gwangsik', day({ count }), C))).toEqual([1, 1, 2]);
    expect(specialtyCharges('minjun', day({ count: 999 }), C)).toBe(2);
  });
  it('관철과 사흘 연속이면 그날은 0번: 이틀째까지는 쓴다. 호흡이 높아도 같다', () => {
    const limit = C.partners.gwancheol.weakness.streakLimit!;
    expect([limit - 1, limit, limit + 1].map(streak => specialtyCharges('gwancheol', day({ streak }), C))).toEqual([1, 0, 0]);
    expect(specialtyCharges('gwancheol', day({ streak: limit, count: AT[1] }), C)).toBe(0);
    expect(specialtyCharges('gwancheol', day({ streak: limit - 1, count: AT[1] }), C)).toBe(2);
  });
  it('다른 크루는 며칠을 연속으로 해도 쓴다', () => {
    for (const p of PARTNERS.filter(x => x !== 'gwancheol')) expect(specialtyCharges(p, day({ streak: 9 }), C), p).toBe(1);
  });
  it('혼자 근무하거나 라이더·모르는 크루면 없다', () => {
    expect([specialtyCharges(null, day(), C), specialtyCharges(RIDERS[0], day(), C), specialtyCharges('nobody', day(), C)]).toEqual([0, 0, 0]);
  });
  it('연속 근무일: 같은 파트너면 잇고, 바뀌면 1, 혼자면 0', () => {
    expect(nextStreak({ partner: '', n: 0 }, 'gwancheol')).toEqual({ partner: 'gwancheol', n: 1 });
    expect(nextStreak({ partner: 'gwancheol', n: 2 }, 'gwancheol')).toEqual({ partner: 'gwancheol', n: 3 });
    expect(nextStreak({ partner: 'gwancheol', n: 2 }, 'minjun')).toEqual({ partner: 'minjun', n: 1 });
    expect(nextStreak({ partner: 'gwancheol', n: 2 }, null)).toEqual({ partner: '', n: 0 });
  });
});

describe('특기의 효과', () => {
  it('성도: 15초 동안 조리 0.6배·콘 노즐 0.7배, 호흡 Lv3 이면 20초', () => {
    expect(specialtyEffect('seongdo', 0, C)).toEqual({ id: 'one_more', name: '하나만 더!', dur: 15, cookMul: 0.6, coneSpeedMul: 0.7 });
    expect([specialtyEffect('seongdo', 2, C)!.dur, specialtyEffect('seongdo', 3, C)!.dur]).toEqual([15, 20]);
  });
  it('민준: 패티 가득, 감자튀김 한 바구니, 20초 안 탐. Lv3 이면 음료 한 잔도', () => {
    const e = specialtyEffect('minjun', 2, C)!, plus = specialtyEffect('minjun', 3, C)!;
    expect([e.fillPatty, e.friesBatch, e.noBurn, e.dur, e.drinks]).toEqual([true, 1, true, 20, undefined]);
    expect(plus.drinks).toBe(1);
  });
  it('광식: 줄 선 손님의 팁 확정, Lv3 이면 그 팁이 2배', () => {
    expect(specialtyEffect('gwangsik', 2, C)).toEqual({ id: 'upsell', name: '단골 만들기', dur: 0, lockFast: true });
    expect(specialtyEffect('gwangsik', 3, C)!.tipMul).toBe(2);
  });
  it('관철: 인내 +12초, 10초 멈춤. Lv3 이면 15초', () => {
    const e = specialtyEffect('gwancheol', 0, C)!;
    expect([e.patienceAdd, e.freeze, specialtyEffect('gwancheol', 3, C)!.freeze, specialtyEffect('gwancheol', 3, C)!.patienceAdd]).toEqual([12, 10, 15, 12]);
  });
  it('파트너 넷의 특기가 서로 다르고, 파트너가 없으면 null', () => {
    expect(new Set(PARTNERS.map(p => specialtyEffect(p, 0, C)!.id)).size).toBe(PARTNERS.length);
    expect([specialtyEffect(null, 3, C), specialtyEffect(RIDERS[0], 3, C)]).toEqual([null, null]);
  });
});

describe('약점과 궁합', () => {
  it('약점은 새 시스템 안의 값만 가진다 (기존 담당 효과를 깎는 키가 없다)', () => {
    const allowed = ['id', 'name', 'desc', 'repairSec', 'handoffNoReward', 'teamworkAt', 'streakLimit'];
    for (const p of PARTNERS) { const w = weaknessOf(p, C)!; for (const k of Object.keys(w)) expect(allowed, `${p}.${k}`).toContain(k); }
    expect([weaknessOf(null, C), weaknessOf(RIDERS[0], C)]).toEqual([null, null]);
  });
  it('궁합 구역: 파트너와 라이더의 것을 겹치지 않게 모은다', () => {
    expect(synergyStations('seongdo', 'daeheon', C)).toEqual(['drink', 'cone', 'delivery']);
    expect(synergyStations('gwangsik', 'taebeom', C)).toEqual(['service', 'delivery']);
    expect(synergyStations(null, 'daeheon', C)).toEqual(['delivery']);
    expect(synergyStations(null, null, C)).toEqual([]);
  });
  it('일곱 구역 모두 누군가의 궁합이다', () => {
    const all = new Set([...PARTNERS.flatMap(p => synergyStations(p, null, C)), ...RIDERS.flatMap(r => synergyStations(null, r, C))]);
    expect([...all].sort()).toEqual([...STATION_IDS].sort());
  });
});

describe('라이더의 배달 방식', () => {
  it('대헌: 대기 한 건, 60% 넘게 남았을 때 급행 팁 500원. 호흡 Lv2 부터 700원', () => {
    expect(riderStyle('daeheon', 1, C)).toEqual({ id: 'single', name: '한 건씩 빠르게', maxPending: 1, expressFrac: 0.6, expressTip: 500 });
    expect([riderStyle('daeheon', 2, C)!.expressTip, riderStyle('daeheon', 3, C)!.expressTip]).toEqual([700, 700]);
  });
  it('태범: 50% 로 붙어 오고 6초 기다려 묶음 팁 800원. 호흡 Lv2 부터 3건까지', () => {
    const s = riderStyle('taebeom', 1, C)!;
    expect([s.id, s.pairChance, s.bundleWait, s.bundleTip, s.bundleMax]).toEqual(['bundle', 0.5, 6, 800, 2]);
    expect(riderStyle('taebeom', 2, C)!.bundleMax).toBe(3);
  });
  it('호흡 0: 주문 흐름을 바꾸는 칸(대기 한도·붙어 오기)은 없고 팁만 붙는다 (보통 영업이 3단계 전과 같게)', () => {
    expect(riderStyle('daeheon', 0, C)).toEqual({ id: 'single', name: '한 건씩 빠르게', expressFrac: 0.6, expressTip: 500 });
    const t = riderStyle('taebeom', 0, C)!;
    expect([t.pairChance, t.bundleMax, t.bundleWait, t.bundleTip]).toEqual([undefined, undefined, 6, 800]);
  });
  it('모르는 라이더와 파트너는 null', () => {
    expect([riderStyle('seongdo', 3, C), riderStyle(null, 3, C)]).toEqual([null, null]);
  });
});
