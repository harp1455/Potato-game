// 급여와 개인 소비: 일급·주급, 살 수 있는지의 판정, 선물의 호감도, 약속 비용 (설계 3.3, 3.4, 4.1, 4.8).
// 지갑은 가게 매출(sales, total)과 별개다. 여기 함수들은 받은 값을 고치지 않고 새 값을 돌려준다.
import { round100 } from './math';
import type { GearDef, GiftData, PayAcc, ProgressionData, ShiftLen, ShopData, SnackDef } from './growth-types';

/** 하루 급여에 넣는 것. tips 는 그날 받은 팁 전부, extra 는 사건 수당의 합. */
export interface DayPayInput { rank: number; len: ShiftLen; grade: string; tips: number; extra: number; wageMul: number; tipShareAdd: number }
/** 하루 급여의 명세. */
export interface DayPay { base: number; grade: number; tips: number; extra: number; total: number }

/** 하루의 급여 (설계 4.1). 기본급·평가 수당·팁 몫은 100원 단위. */
export function dayPay(i: DayPayInput, data: ProgressionData): DayPay {
  const rank = data.ranks[i.rank] || data.ranks[0], L = data.shift[i.len] || data.shift.normal;
  const base = round100(rank.wage * L.hours * i.wageMul);
  const grade = round100((data.pay.gradeBonus[i.grade] || 0) * L.lenMul * i.wageMul);
  const tips = round100(Math.max(0, i.tips) * (data.pay.tipShare + i.tipShareAdd));
  const extra = Math.max(0, i.extra);
  return { base, grade, tips, extra, total: base + grade + tips + extra };
}

/** 쌓인 급여에 하루를 더한다. */
export function addPay(pay: PayAcc, day: DayPay): PayAcc {
  return { base: pay.base + day.base, grade: pay.grade + day.grade, tips: pay.tips + day.tips, extra: pay.extra + day.extra, days: pay.days + 1 };
}

/** 주급: 쌓인 것 + 주간 목표 수당. */
export function weekPay(pay: PayAcc, targetPay: number): number {
  return pay.base + pay.grade + pay.tips + pay.extra + Math.max(0, targetPay);
}

/** 빈 급여 기록. */
export function emptyPay(): PayAcc { return { base: 0, grade: 0, tips: 0, extra: 0, days: 0 }; }

/** 못 사는 까닭: 돈, 이미 가짐, 직급, 횟수 제한, 체력이 가득, 건네지 않은 선물이 있음. */
export type BuyFail = 'money' | 'owned' | 'rank' | 'limit' | 'full' | 'pending' | 'honor';
/** 살 수 있는지의 판정. short 는 모자란 돈(돈 때문이 아니면 0). */
export type BuyCheck = { ok: true } | { ok: false; why: BuyFail; short: number };

/** 살 수 있는가. extra 는 먼저 걸리는 다른 까닭(횟수 제한 등). 그다음 직급, 그다음 돈을 본다. */
export function canBuy(item: { price: number; needRank?: number }, s: { wallet: number; rank: number }, extra?: BuyFail | null): BuyCheck {
  if (extra) return { ok: false, why: extra, short: 0 };
  if ((item.needRank || 0) > s.rank) return { ok: false, why: 'rank', short: 0 };
  if (item.price > s.wallet) return { ok: false, why: 'money', short: item.price - s.wallet };
  return { ok: true };
}

/** 돈을 쓴다. 지갑은 0 아래로 내려가지 않는다. */
export function spend(wallet: number, price: number): number {
  return Math.max(0, wallet - Math.max(0, price));
}

/** 간식을 살 때 보는 것. */
export interface SnackState { wallet: number; rank: number; stamina: number; week: number; bought: { snackDay: number; shareWeek: number; treatWeek: number } }

/** 간식을 지금 먹을 수 있는가: 하루 한 번, 체력이 가득이면 안 되고, 주 1회 품목은 그 주에 한 번. */
export function snackCheck(item: SnackDef, s: SnackState, totalDay: number, staminaMax: number): BuyCheck {
  const why: BuyFail | null = s.bought.snackDay === totalDay ? 'limit' : item.perWeek && s.bought.shareWeek === s.week ? 'limit' : s.stamina >= staminaMax ? 'full' : null;
  return canBuy(item, s, why);
}

/** 간식을 산다: 지갑, 체력(상한에서 자른다), 횟수 기록. 호감도를 받을 사람(aff.who)은 부른 쪽이 푼다. */
export function buySnack(item: SnackDef, s: SnackState, totalDay: number, staminaMax: number): { wallet: number; stamina: number; bought: SnackState['bought']; aff: SnackDef['aff'] | null } {
  return {
    wallet: spend(s.wallet, item.price), stamina: Math.min(staminaMax, s.stamina + item.stamina),
    bought: { ...s.bought, snackDay: totalDay, shareWeek: item.perWeek ? s.week : s.bought.shareWeek }, aff: item.aff || null,
  };
}

/** 야식 쏘기를 할 수 있는가: 한 주에 한 번 (간식의 하루 한 번과 따로). */
export function treatCheck(s: SnackState, data: ShopData['treat']): BuyCheck {
  return canBuy(data, s, s.bought.treatWeek === s.week ? 'limit' : null);
}

/** 선물을 살 때 보는 것. */
export interface GiftState { wallet: number; rank: number; week: number; giftWeek: Readonly<Record<string, number>>; giftPending: Readonly<Record<string, string>> }

/** 그 크루에게 줄 선물을 살 수 있는가: 건네지 않은 선물이 없고, 그 크루에게 이번 주에 산 적이 없어야 한다. */
export function giftCheck(crew: string, itemId: string, s: GiftState, data: GiftData): BuyCheck {
  const item = data.items.find(g => g.id === itemId);
  if (!item) return { ok: false, why: 'limit', short: 0 };
  return canBuy(item, s, s.giftPending[crew] ? 'pending' : s.giftWeek[crew] === s.week ? 'limit' : null);
}

/** 선물을 산다: 지갑에서 빼고, 건넬 선물로 걸어 두고, 그 주를 적는다. giftCheck 를 통과한 뒤에 부른다. */
export function buyGift(crew: string, itemId: string, s: GiftState, data: GiftData): { wallet: number; giftPending: Record<string, string>; giftWeek: Record<string, number> } {
  const item = data.items.find(g => g.id === itemId);
  return { wallet: spend(s.wallet, item ? item.price : 0), giftPending: { ...s.giftPending, [crew]: itemId }, giftWeek: { ...s.giftWeek, [crew]: s.week } };
}

/** 선물 반응의 종류. */
export type GiftKind = 'favorite' | 'liked' | 'plain' | 'again';

/** 선물의 호감도 (설계 4.8). given 은 그 크루에게 준 선물 → 횟수. kind 는 반응 대사를 고르는 데 쓴다. */
export function giftAff(crew: string, itemId: string, given: Readonly<Record<string, number>>, data: GiftData): { aff: number; kind: GiftKind } {
  const taste = data.taste[crew], item = data.items.find(g => g.id === itemId), again = (given[itemId] || 0) > 0, a = data.aff;
  if (taste && taste.favorite === itemId) return { aff: again ? a.favoriteAgain : a.favorite, kind: 'favorite' };
  const liked = !!taste && !!item && item.tags.some(t => taste.likes.includes(t)), base = liked ? a.liked : a.plain;
  if (again) return { aff: Math.max(a.min, base - a.repeatPenalty), kind: 'again' };
  return { aff: base, kind: liked ? 'liked' : 'plain' };
}

/** 걸어 둔 선물을 건넨다: 호감도, 반응의 종류, 새 기억, 세울 표시(가장 좋아하는 선물을 처음 줬을 때). 걸어 둔 것이 없으면 null. */
export function giveGift(crew: string, s: { gifts: Readonly<Record<string, Readonly<Record<string, number>>>>; giftPending: Readonly<Record<string, string>> }, data: GiftData):
  { itemId: string; aff: number; kind: GiftKind; gifts: Record<string, Record<string, number>>; giftPending: Record<string, string>; flag: string | null } | null {
  const itemId = s.giftPending[crew];
  if (!itemId) return null;
  const given = s.gifts[crew] || {}, r = giftAff(crew, itemId, given, data);
  const gifts: Record<string, Record<string, number>> = {};
  for (const c of Object.keys(s.gifts)) gifts[c] = { ...s.gifts[c] };
  gifts[crew] = { ...given, [itemId]: (given[itemId] || 0) + 1 };
  const giftPending = { ...s.giftPending };
  delete giftPending[crew];
  return { itemId, ...r, gifts, giftPending, flag: r.kind === 'favorite' && !given[itemId] ? `gift_fav_${crew}` : null };
}

/** 표시(needFlag)로만 얻는 꾸미기 가운데 표시가 선 것들. 살 수는 없고, 어려운 난이도로 한 주를 잘 마치면 내 것이 된다. */
export function honorOwned(flags: Readonly<Record<string, unknown>>, cosmetics: Readonly<Record<string, readonly { id: string; needFlag?: string }[]>>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const list of Object.values(cosmetics)) for (const c of list) if (c.needFlag && flags[c.needFlag]) out[c.id] = 1;
  return out;
}

/** 장비·꾸미기·큰 목표처럼 한 번 사면 남는 것을 살 수 있는가. 표시로만 얻는 것(needFlag)은 표시가 서야 내 것이라, 그 전에는 살 수 없다. */
export function ownCheck(item: { id: string; price: number; needRank?: number; needFlag?: string }, s: { wallet: number; rank: number; owned: Readonly<Record<string, number>> }): BuyCheck {
  if (item.needFlag && !s.owned[item.id]) return { ok: false, why: 'honor', short: 0 };
  return canBuy(item, s, s.owned[item.id] || item.price === 0 ? 'owned' : null);
}

/** 한 번 사면 남는 것을 산다. repeat 면 횟수가 쌓인다(비상금 통장). */
export function buyOwned(item: { id: string; price: number }, s: { wallet: number; owned: Readonly<Record<string, number>> }): { wallet: number; owned: Record<string, number> } {
  return { wallet: spend(s.wallet, item.price), owned: { ...s.owned, [item.id]: (s.owned[item.id] || 0) + 1 } };
}

/** 가진 장비의 효과 값. 안 가졌거나 그런 효과가 없으면 null. */
export function gearEffect(owned: Readonly<Record<string, number>>, key: string, gear: readonly GearDef[]): number | boolean | null {
  for (const g of gear) if (owned[g.id] && key in g.effect) return g.effect[key];
  return null;
}

/**
 * 약속에 내는 돈: 내가 청했으면 전부, 크루가 청했으면 invitedShare 만큼. 지갑이 모자라면 있는 만큼만 내고 약속은 그대로 간다.
 * covered 가 true 면 모자란 몫을 크루가 대신 낸 것이다 (표시 treated_by_<크루>).
 */
export function dateCost(type: string, byMe: boolean, wallet: number, data: ShopData['dateCost']): { pay: number; covered: boolean } {
  const full = data[type] || 0, due = byMe ? full : round100(full * (data.invitedShare ?? 1)), pay = Math.min(Math.max(0, wallet), due);
  return { pay, covered: pay < due };
}
