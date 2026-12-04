// 메뉴: 가격, 세트 할인, 보너스와 배달료
import { round100 } from './math';

/** 메뉴 전부 (선반과 판매 집계의 키). */
export const ITEMS = ['burger', 'burger_np', 'double', 'season', 'fries', 'drink', 'cone'];
/** 버거류: 세트 할인의 버거 자리에 들어간다. */
export const BURGERS = ['burger', 'burger_np', 'double', 'season'];

/** 가격표. */
export interface PriceTune { priceBurger: number; priceDouble: number; priceSeason: number; priceFries: number; priceDrink: number; priceCone: number }

/** 메뉴의 가격. 피클 빼기(burger_np)는 골든번버거와 같은 값이다. */
export function priceOf(id: string, t: PriceTune): number {
  if (id === 'burger_np') return t.priceBurger;
  if (id === 'season') return t.priceSeason;
  return (t as unknown as Record<string, number>)['price' + id[0].toUpperCase() + id.slice(1)];
}

/** 주문 안의 세트 수: 버거류, 감자튀김, 음료가 하나씩 모여야 한 세트. */
export function setCount(ids: readonly string[]): number {
  return Math.min(ids.filter(id => BURGERS.includes(id)).length, ids.filter(id => id === 'fries').length, ids.filter(id => id === 'drink').length);
}

/** 주문 한 건의 값. */
export interface OrderPay {
  /** 세트 할인을 뺀 값. */
  pay: number;
  /** 세트 할인으로 빠진 값. */
  discount: number;
  sets: number;
}

/** 주문 한 건의 값: 메뉴 값의 합에서 세트마다 setDiscount 를 뺀다. */
export function orderPay(ids: readonly string[], t: PriceTune & { setDiscount: number }): OrderPay {
  const sets = setCount(ids), discount = sets * t.setDiscount;
  return { pay: ids.reduce((a, id) => a + priceOf(id, t), 0) - discount, discount, sets };
}

/** 파트너의 매출 보너스(payMul 배): 100원 단위. */
export function payBonus(pay: number, payMul: number): number {
  return round100(pay * (payMul - 1));
}

/** 배달료: 배달료를 더 받는 라이더면 riderPayMul 배, 100원 단위. */
export function deliveryFee(boosted: boolean, t: { deliveryFee: number; riderPayMul: number }): number {
  return round100(t.deliveryFee * (boosted ? t.riderPayMul : 1));
}
