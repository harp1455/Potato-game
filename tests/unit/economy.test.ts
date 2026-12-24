// 급여와 소비(src/game/economy.ts): 일급·주급, 구매 판정의 문턱, 선물, 약속 비용 (설계 3.3, 3.4, 4.1, 4.8, 인수 기준 13~17).
// 12주 경제 모의(tools/qa/growth-sim.ts)를 설계서 부록의 표와 맞춰 본다.
import { describe, expect, it } from 'vitest';
import { addPay, buyGift, buyOwned, buySnack, canBuy, dateCost, dayPay, emptyPay, gearEffect, giftAff, giftCheck, giveGift, honorOwned, ownCheck, snackCheck, spend, treatCheck, weekPay } from '../../src/game/economy';
import type { DayPayInput } from '../../src/game/economy';
import { masterySum } from '../../src/game/progression';
import { simulate } from '../../tools/qa/growth-sim';
import { DIFFICULTY, GROWTH, PROGRESSION as P, SHOP, simOptions, tune } from './helpers/growth';

const day = (over: Partial<DayPayInput>): DayPayInput => ({ rank: 0, len: 'normal', grade: 'C', tips: 0, extra: 0, wageMul: 1, tipShareAdd: 0, ...over });
const week = (inputs: DayPayInput[]) => inputs.reduce((acc, i) => addPay(acc, dayPay(i, P)), emptyPay());
const snack = (id: string) => SHOP.snacks.items.find(s => s.id === id)!;
const GIMBAP = snack('gimbap'), SHARE = snack('share'), MAX = tune.staminaStart;
const state = (over = {}) => ({ wallet: 100000, rank: 0, stamina: 3, week: 2, bought: { snackDay: 0, shareWeek: 0, treatWeek: 0 }, ...over });

describe('급여', () => {
  it('설계의 예: 크루, 보통 근무 5일, A·A·B·A·A, 하루 팁 9,000 → 315,500원', () => {
    const acc = week(['A', 'A', 'B', 'A', 'A'].map(grade => day({ rank: 1, grade, tips: 9000 })));
    expect(acc).toEqual({ base: 275000, grade: 18000, tips: 22500, extra: 0, days: 5 });
    expect(weekPay(acc, 0)).toBe(315500);
  });
  it('가장 낮은 주급: 수습, 짧은 근무 5일, 등급 C, 팁 0 → 157,500원', () => {
    expect(weekPay(week(Array.from({ length: 5 }, () => day({ len: 'short' }))), 0)).toBe(157500);
  });
  it('부점장, 아주 어려움(1.1배), S 다섯 번 → 기본급 440,000 + 평가 수당 33,000', () => {
    const acc = week(Array.from({ length: 5 }, () => day({ rank: 5, grade: 'S', wageMul: DIFFICULTY.levels.expert.wageMul })));
    expect([acc.base, acc.grade]).toEqual([440000, 33000]);
  });
  it('짧은 근무 하루의 기본급은 시급 × 3, 평가 수당은 0.6배', () => {
    const p = dayPay(day({ rank: 2, len: 'short', grade: 'S' }), P);
    expect([p.base, p.grade]).toEqual([P.ranks[2].wage * 3, 3600]);
  });
  it('평가 수당은 B 부터: C 와 D 는 0', () => {
    expect(['S', 'A', 'B', 'C', 'D', '?'].map(grade => dayPay(day({ grade }), P).grade)).toEqual([6000, 4000, 2000, 0, 0, 0]);
  });
  it('팁 몫은 절반, 매출 주간이면 75%, 100원 단위', () => {
    expect(dayPay(day({ tips: 9000 }), P).tips).toBe(4500);
    expect(dayPay(day({ tips: 9000, tipShareAdd: P.weekFocus.sales.tipShareAdd }), P).tips).toBe(6800); // 6,750 → 6,800
    expect(dayPay(day({ tips: 9049 }), P).tips).toBe(4500);
    expect(dayPay(day({ tips: -500 }), P).tips).toBe(0);
  });
  it('사건 수당과 주간 목표 수당이 더해진다', () => {
    const p = dayPay(day({ extra: 15000 }), P);
    expect(p.total).toBe(p.base + 15000);
    expect(weekPay(addPay(emptyPay(), p), 20000)).toBe(p.base + 35000);
  });
  it('직급이 오를수록 기본급이 는다', () => {
    const base = P.ranks.map((_, rank) => dayPay(day({ rank }), P).base);
    expect(base).toEqual([52500, 55000, 59000, 64000, 71000, 80000]);
  });
});

describe('살 수 있는가', () => {
  it('값의 바로 아래, 같음, 위', () => {
    expect(canBuy(GIMBAP, { wallet: GIMBAP.price - 1, rank: 0 })).toEqual({ ok: false, why: 'money', short: 1 });
    expect(canBuy(GIMBAP, { wallet: GIMBAP.price, rank: 0 })).toEqual({ ok: true });
    expect(canBuy(GIMBAP, { wallet: GIMBAP.price + 1, rank: 0 })).toEqual({ ok: true });
  });
  it('지갑 3,000원으로 삼각김밥(4,000)은 못 사고 1,000원 모자라다', () => {
    expect(snackCheck(GIMBAP, state({ wallet: 3000 }), 7, MAX)).toEqual({ ok: false, why: 'money', short: 1000 });
  });
  it('직급 제한: 바로 아래 직급은 못 사고 그 직급부터 산다', () => {
    const timer = SHOP.gear.find(g => g.id === 'timer')!;
    expect(ownCheck(timer, { wallet: 1e6, rank: timer.needRank - 1, owned: {} })).toEqual({ ok: false, why: 'rank', short: 0 });
    expect(ownCheck(timer, { wallet: 1e6, rank: timer.needRank, owned: {} })).toEqual({ ok: true });
  });
  it('지갑은 0 아래로 내려가지 않는다', () => {
    expect([spend(5000, 4000), spend(3000, 4000), spend(3000, -10)]).toEqual([1000, 0, 3000]);
  });
});

describe('간식', () => {
  it('하루에 한 번: 오늘 먹었으면 막히고 다음 날은 된다', () => {
    const s = state(), after = { ...s, ...buySnack(GIMBAP, s, 7, MAX) };
    expect(after.wallet).toBe(s.wallet - GIMBAP.price);
    expect(snackCheck(GIMBAP, after, 7, MAX)).toEqual({ ok: false, why: 'limit', short: 0 });
    expect(snackCheck(GIMBAP, after, 8, MAX)).toEqual({ ok: true });
  });
  it('체력은 5 를 넘지 않고, 가득이면 살 수 없다', () => {
    expect(buySnack(snack('lunchbox'), state({ stamina: 4 }), 7, MAX).stamina).toBe(MAX);
    expect(snackCheck(GIMBAP, state({ stamina: MAX }), 7, MAX)).toEqual({ ok: false, why: 'full', short: 0 });
    expect(snackCheck(GIMBAP, state({ stamina: MAX - 1 }), 7, MAX)).toEqual({ ok: true });
  });
  it('간식 돌리기는 한 주에 한 번이고 오늘 같이 일하는 크루의 호감도를 준다', () => {
    const s = state(), r = buySnack(SHARE, s, 7, MAX), after = { ...s, ...r };
    expect(r.aff).toEqual({ who: 'today', n: 1 });
    expect(snackCheck(SHARE, after, 8, MAX)).toEqual({ ok: false, why: 'limit', short: 0 });
    expect(snackCheck(SHARE, { ...after, week: s.week + 1 }, 11, MAX)).toEqual({ ok: true });
  });
  it('야식 쏘기는 간식과 따로 한 주에 한 번', () => {
    const s = state({ bought: { snackDay: 7, shareWeek: 2, treatWeek: 0 } });
    expect(treatCheck(s, SHOP.treat)).toEqual({ ok: true });
    expect(treatCheck({ ...s, bought: { ...s.bought, treatWeek: 2 } }, SHOP.treat)).toEqual({ ok: false, why: 'limit', short: 0 });
    expect(treatCheck({ ...s, wallet: SHOP.treat.price - 100 }, SHOP.treat)).toEqual({ ok: false, why: 'money', short: 100 });
  });
});

describe('선물', () => {
  const G = SHOP.gifts;
  it('가장 좋아하는 선물: 처음 +3, 다음부터 +2', () => {
    expect(giftAff('seongdo', 'cookie', {}, G)).toEqual({ aff: 3, kind: 'favorite' });
    expect(giftAff('seongdo', 'cookie', { cookie: 1 }, G)).toEqual({ aff: 2, kind: 'favorite' });
    expect(giftAff('seongdo', 'cookie', { cookie: 5 }, G)).toEqual({ aff: 2, kind: 'favorite' });
  });
  it('좋아하는 성격 +2, 무난 +1, 같은 선물을 또 주면 1 깎이되 +1 아래로는 안 내려간다', () => {
    expect(giftAff('seongdo', 'towel', {}, G)).toEqual({ aff: 2, kind: 'liked' });
    expect(giftAff('seongdo', 'towel', { towel: 1 }, G)).toEqual({ aff: 1, kind: 'again' });
    expect(giftAff('seongdo', 'pen', {}, G)).toEqual({ aff: 1, kind: 'plain' });
    expect(giftAff('seongdo', 'pen', { pen: 3 }, G)).toEqual({ aff: 1, kind: 'again' });
  });
  it('크루마다 가장 좋아하는 선물이 다르고, 싫어하는 선물은 없다', () => {
    const favs = Object.entries(G.taste).map(([c, t]) => [c, t.favorite]);
    expect(new Set(favs.map(f => f[1])).size).toBe(favs.length);
    for (const c of Object.keys(G.taste)) for (const item of G.items) expect(giftAff(c, item.id, {}, G).aff, `${c}:${item.id}`).toBeGreaterThanOrEqual(1);
  });
  it('사 두고, 건네면 기억과 표시가 남는다. 표시는 가장 좋아하는 선물을 처음 줄 때만', () => {
    const s = { wallet: 50000, rank: 0, week: 2, giftWeek: {}, giftPending: {} };
    expect(giftCheck('seongdo', 'cookie', s, G)).toEqual({ ok: true });
    const bought = buyGift('seongdo', 'cookie', s, G);
    expect(bought).toEqual({ wallet: 34000, giftPending: { seongdo: 'cookie' }, giftWeek: { seongdo: 2 } });
    const first = giveGift('seongdo', { gifts: {}, giftPending: bought.giftPending }, G)!;
    expect([first.aff, first.kind, first.flag, first.gifts, first.giftPending]).toEqual([3, 'favorite', 'gift_fav_seongdo', { seongdo: { cookie: 1 } }, {}]);
    const second = giveGift('seongdo', { gifts: first.gifts, giftPending: { seongdo: 'cookie' } }, G)!;
    expect([second.aff, second.flag, second.gifts.seongdo.cookie]).toEqual([2, null, 2]);
    expect(giveGift('minjun', { gifts: {}, giftPending: {} }, G)).toBeNull();
  });
  it('같은 크루에게는 한 주에 한 번, 건네지 않은 선물이 있으면 더 못 산다', () => {
    const s = { wallet: 50000, rank: 0, week: 2, giftWeek: { seongdo: 2 }, giftPending: {} as Record<string, string> };
    expect(giftCheck('seongdo', 'cake', s, G)).toEqual({ ok: false, why: 'limit', short: 0 });
    expect(giftCheck('minjun', 'cake', s, G)).toEqual({ ok: true });
    expect(giftCheck('seongdo', 'cake', { ...s, week: 3 }, G)).toEqual({ ok: true });
    expect(giftCheck('seongdo', 'cake', { ...s, week: 3, giftPending: { seongdo: 'cookie' } }, G)).toEqual({ ok: false, why: 'pending', short: 0 });
    expect(giftCheck('minjun', 'pen', { ...s, wallet: 59900 }, G)).toEqual({ ok: false, why: 'money', short: 100 });
  });
});

describe('장비, 꾸미기, 큰 목표', () => {
  it('한 번 산 것은 다시 못 사고, 기본 꾸미기는 이미 가진 것이다', () => {
    const note = SHOP.gear[0], s = { wallet: 20000, rank: 0, owned: {} }, after = { ...s, ...buyOwned(note, s) };
    expect(after).toEqual({ wallet: 20000 - note.price, rank: 0, owned: { [note.id]: 1 } });
    expect(ownCheck(note, after)).toEqual({ ok: false, why: 'owned', short: 0 });
    expect(ownCheck(SHOP.cosmetics.tag[0], s)).toEqual({ ok: false, why: 'owned', short: 0 });
  });
  it('비상금 통장은 넣을 때마다 횟수가 쌓인다', () => {
    let s = { wallet: 2500000, owned: {} as Record<string, number> };
    s = buyOwned(SHOP.nestEgg, s); s = buyOwned(SHOP.nestEgg, s);
    expect(s).toEqual({ wallet: 500000, owned: { nest: 2 } });
    expect(canBuy(SHOP.nestEgg, { wallet: s.wallet, rank: 5 })).toEqual({ ok: false, why: 'money', short: 500000 });
  });
  it('가진 장비의 효과만 읽힌다', () => {
    expect(gearEffect({}, 'tiredSlow', SHOP.gear)).toBeNull();
    expect(gearEffect({ insole: 1 }, 'tiredSlow', SHOP.gear)).toBe(1.08);
    expect(gearEffect({ insole: 1 }, 'chatTimeAdd', SHOP.gear)).toBeNull();
    expect(gearEffect({ battery: 1 }, 'chatTimeAdd', SHOP.gear)).toBe(6);
  });
  it('쿠션 깔창은 지금의 느려짐(1.15배)보다 덜 느리게 한다', () => {
    expect(gearEffect({ insole: 1 }, 'tiredSlow', SHOP.gear)).toBeLessThan(tune.tiredSlow);
  });
});

describe('약속 비용', () => {
  const C = SHOP.dateCost;
  it('내가 청하면 전부, 크루가 청하면 절반', () => {
    expect(dateCost('meal', true, 100000, C)).toEqual({ pay: 24000, covered: false });
    expect(dateCost('meal', false, 100000, C)).toEqual({ pay: 12000, covered: false });
    expect(dateCost('walk', true, 0, C)).toEqual({ pay: 0, covered: false });
  });
  it('지갑이 모자라면 있는 만큼만 내고 약속은 간다: 3,000원으로 밥(24,000)', () => {
    expect(dateCost('meal', true, 3000, C)).toEqual({ pay: 3000, covered: true });
    expect(dateCost('meal', true, 23999, C)).toEqual({ pay: 23999, covered: true });
    expect(dateCost('meal', true, 24000, C)).toEqual({ pay: 24000, covered: false });
    expect(dateCost('drink', true, 0, C)).toEqual({ pay: 0, covered: true });
  });
  it('모르는 약속은 돈이 들지 않는다', () => {
    expect(dateCost('picnic', true, 5000, C)).toEqual({ pay: 0, covered: false });
  });
});

describe('표시로만 얻는 꾸미기 (37번의 칭호)', () => {
  const list = SHOP.cosmetics.phrase.filter(c => c.needFlag);
  it('표시가 서기 전에는 잠겨 있고 살 수 없다. 서면 바로 내 것이다', () => {
    expect(list.length).toBeGreaterThan(0);
    for (const c of list) {
      const s = { wallet: 1e7, rank: 5, owned: {} as Record<string, number> };
      expect(ownCheck(c, s), c.id).toEqual({ ok: false, why: 'honor', short: 0 });
      s.owned = honorOwned({ [c.needFlag!]: true }, SHOP.cosmetics);
      expect(s.owned[c.id]).toBe(1);
      expect(ownCheck(c, s)).toMatchObject({ ok: false, why: 'owned' });
    }
    expect(honorOwned({}, SHOP.cosmetics)).toEqual({});
  });
});

describe('12주 경제 모의 (설계 부록의 표와 대조)', () => {
  const r = simulate(simOptions(), GROWTH), w = (n: number) => r.weeks[n - 1];
  it('같은 인자면 같은 결과다', () => {
    expect(simulate(simOptions(), GROWTH)).toEqual(r);
    expect(simulate(simOptions({ seed: 8 }), GROWTH).log).not.toEqual(r.log);
  });
  it('승진 시점: 크루 2주, 시니어 크루 5주, 트레이너 9주 (스윙매니저 13주, 부점장은 S 가 많으면 15주, A 위주 17~20주는 sim.mjs 로 본다)', () => {
    expect(r.weeks.filter(x => x.promoted).map(x => [x.week, x.rankName])).toEqual([[2, '크루'], [5, '시니어 크루'], [9, '트레이너']]);
  });
  it('주마다의 기본급과 평가 수당이 표와 같다', () => {
    expect(r.weeks.map(x => x.pay.base)).toEqual([262500, 262500, 275000, 275000, 275000, 295000, 295000, 295000, 295000, 320000, 320000, 320000]);
    expect(r.weeks.map(x => x.pay.grade)).toEqual([14000, 14000, ...Array.from({ length: 10 }, () => 18000)]);
  });
  it('팁 몫이 표의 값에서 10% 안쪽이다', () => {
    const table = [24700, 26200, 27600, 29000, 30100, 31000, 31600, 32000, 32100, 32100, 32100, 32100];
    r.weeks.forEach((x, i) => { expect(Math.abs(x.pay.tips - table[i]) / table[i], `${x.week}주 ${x.pay.tips}`).toBeLessThan(0.1); });
  });
  it('승진하는 주의 숙련 합이 요구치를 넘고, 12주 뒤에는 30~36', () => {
    for (const x of r.weeks.filter(y => y.promoted)) expect(x.mastery, `${x.week}주`).toBeGreaterThanOrEqual(P.ranks[x.rank].need!.mastery);
    expect(w(12).mastery).toBeGreaterThanOrEqual(30); expect(w(12).mastery).toBeLessThanOrEqual(36);
    expect(masterySum(r.save.xp, P.mastery.levelXp)).toBe(w(12).mastery);
  });
  it('안 쓰면 지갑은 주마다 늘고, 주급은 가장 낮은 주급(157,500)보다 많다', () => {
    r.weeks.forEach((x, i) => { expect(x.wallet).toBeGreaterThan(i ? r.weeks[i - 1].wallet : P.pay.startWallet); expect(x.pay.total).toBeGreaterThan(157500); });
  });
  it('설계의 고정 지출을 해도 지갑이 바닥나지 않고, 큰 목표를 차례로 산다', () => {
    const s = simulate(simOptions({ spend: 'design' }), GROWTH);
    for (const x of s.weeks) expect(x.wallet, `${x.week}주`).toBeGreaterThanOrEqual(0);
    const when = (name: string) => (s.weeks.find(x => x.bought.includes(name)) || { week: 0 }).week;
    expect(when('새 매트리스')).toBe(2);
    expect(when('손목 타이머')).toBe(5); // 시니어 크루가 된 주
    expect(when('크루 엠티 경비')).toBe(8);
  });
  it('어려움에서는 기본급과 평가 수당이 1.05배다', () => {
    const h = simulate(simOptions({ diff: 'hard', weeks: 1 }), GROWTH).weeks[0];
    expect([h.pay.base, h.pay.grade]).toEqual([275500, 14700]); // 하루 52,500 × 1.05 = 55,125 → 55,100, 닷새. 평가 수당 2,100 + 4,200 + 2,100 + 4,200 + 2,100
  });
});
