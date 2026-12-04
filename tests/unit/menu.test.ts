import { describe, expect, it } from 'vitest';
import { BURGERS, ITEMS, deliveryFee, orderPay, payBonus, priceOf, setCount } from '../../src/game/menu';
import { round100 } from '../../src/game/math';
import { STORY } from '../../src/content/index';
import { tune, tuneWith } from './helpers/tune';

describe('가격 (priceOf)', () => {
  it('메뉴마다 가격이 있다', () => {
    for (const id of ITEMS) { const p = priceOf(id, tune); expect(typeof p, id).toBe('number'); expect(p, id).toBeGreaterThan(0); }
  });
  it('가격표의 값을 그대로 쓴다', () => {
    expect(priceOf('burger', tune)).toBe(tune.priceBurger);
    expect(priceOf('double', tune)).toBe(tune.priceDouble);
    expect(priceOf('season', tune)).toBe(tune.priceSeason);
    expect(priceOf('fries', tune)).toBe(tune.priceFries);
    expect(priceOf('drink', tune)).toBe(tune.priceDrink);
    expect(priceOf('cone', tune)).toBe(tune.priceCone);
  });
  it('피클 빼기는 골든번버거와 같은 값', () => expect(priceOf('burger_np', tune)).toBe(tune.priceBurger));
  it('받은 가격표만 읽는다', () => expect(priceOf('fries', tuneWith({ priceFries: 100 }))).toBe(100));
  it('버거류에는 모두 레시피가 있다 (시즌 메뉴는 그 주의 것)', () => {
    for (const id of BURGERS) if (id !== 'season') expect(STORY.recipes[id], id).toBeTruthy();
  });
});

describe('세트 할인 (setCount, orderPay)', () => {
  it('버거, 감자튀김, 음료가 모이면 한 세트', () => expect(setCount(['burger', 'fries', 'drink'])).toBe(1));
  it('하나라도 빠지면 세트가 아니다', () => {
    expect(setCount(['burger', 'fries'])).toBe(0);
    expect(setCount(['burger', 'drink'])).toBe(0);
    expect(setCount(['fries', 'drink'])).toBe(0);
    expect(setCount([])).toBe(0);
  });
  it.each(BURGERS)('%s 도 세트의 버거 자리에 들어간다', id => expect(setCount([id, 'fries', 'drink'])).toBe(1));
  it('콘은 세트에 들지 않는다', () => expect(setCount(['cone', 'fries', 'drink'])).toBe(0));
  it('세트 수는 가장 모자란 쪽에 맞춘다', () => {
    expect(setCount(['burger', 'double', 'fries', 'drink'])).toBe(1);
    expect(setCount(['burger', 'fries', 'drink', 'double', 'fries', 'drink'])).toBe(2);
  });
  it('세트는 메뉴 값의 합에서 setDiscount 를 뺀 값', () => {
    const r = orderPay(['burger', 'fries', 'drink'], tune);
    expect(r.pay).toBe(tune.priceBurger + tune.priceFries + tune.priceDrink - tune.setDiscount);
    expect(r.discount).toBe(tune.setDiscount);
  });
  it('세트가 아니면 할인이 없다', () => {
    const r = orderPay(['burger', 'cone'], tune);
    expect(r.pay).toBe(tune.priceBurger + tune.priceCone);
    expect(r.discount).toBe(0);
  });
  it('배달 두 세트는 두 번 할인', () => {
    const r = orderPay(['burger', 'fries', 'drink', 'double', 'fries', 'drink'], tune);
    expect(r.discount).toBe(2 * tune.setDiscount);
    expect(r.pay).toBe(tune.priceBurger + tune.priceDouble + 2 * (tune.priceFries + tune.priceDrink) - 2 * tune.setDiscount);
  });
  it('세트로 사면 싸지만 공짜는 아니다 (data/config.json)', () => {
    expect(tune.setDiscount).toBeGreaterThan(0);
    expect(orderPay(['burger', 'fries', 'drink'], tune).pay).toBeGreaterThan(tune.priceBurger);
  });
});

describe('보너스와 배달료', () => {
  it('100원 단위로 반올림한다', () => {
    expect(round100(149)).toBe(100);
    expect(round100(150)).toBe(200);
    expect(round100(0)).toBe(0);
  });
  it('매출 보너스: payMul 이 1 이면 없다', () => expect(payBonus(tune.priceBurger, 1)).toBe(0));
  it('매출 보너스는 100원 단위', () => {
    const mul = 1.13; // 100원 단위가 아닌 값이 나오게 하는 배율
    const b = payBonus(tune.priceBurger, mul);
    expect(b % 100).toBe(0);
    expect(Math.abs(b - tune.priceBurger * (mul - 1))).toBeLessThanOrEqual(50);
  });
  it('크루의 payMul 특기는 실제로 보너스를 만든다 (대본)', () => {
    const muls = Object.values(STORY.crew as Record<string, { perks?: { payMul?: number } }>).map(c => c.perks?.payMul).filter((m): m is number => !!m);
    for (const m of muls) expect(payBonus(tune.priceBurger, m)).toBeGreaterThan(0);
  });
  it('배달료: 기본 값, 배달료를 더 받는 라이더는 riderPayMul 배', () => {
    expect(deliveryFee(false, tune)).toBe(round100(tune.deliveryFee));
    expect(deliveryFee(true, tune)).toBe(round100(tune.deliveryFee * tune.riderPayMul));
    expect(deliveryFee(true, tune)).toBeGreaterThanOrEqual(deliveryFee(false, tune));
  });
});
