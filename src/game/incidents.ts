// 사건 엔진: 오늘의 사건 뽑기(조건, 쿨다운, 연속 방지, 보장), 인자 굴리기, 선택지와 결과, 그날 한정 수정자, 기억 (설계 3.5, 4.6, 4.9).
// 하루에 한 건까지. 난수는 인자로 받은 rng 만 쓴다: 부르는 쪽이 daySeed 로 만든 따로 된 시드 난수를 넘긴다(영업 난수와 섞이지 않는다).
// 여기 함수들은 받은 값을 고치지 않고 새 값을 돌려준다. 영업 상태(고장 난 구역, 창이 뜬 동안 멈춘 시계)는 shop/day.ts 가 든다.
import { clamp } from './math';
import { pickWeighted } from './orders';
import { hasUnlock } from './progression';
import { mix32 } from './rng';
import type { Rng } from './rng';
import type {
  AutoEffectDef, CrewSkillData, Effect, EffectDef, IncidentChoice, IncidentDef, IncidentMemory, IncidentRules, IncidentWhen, Mod, PayAcc, ProgressionData, RepairBy, RepairData,
  ShiftLen, StationId, XpMap,
} from './growth-types';

/** 따로 된 시드의 소금: 사건 뽑기, 목표 뽑기, 사건의 인자(시각·결근자·회식 참석 순서). */
export const SALT = { incident: 1, goals: 2, param: 3 } as const;
/** 기억에 남기는 사건 기록의 최대 수. */
export const LOG_MAX = 60;

/** 따로 된 시드 (설계 4.9): 저장의 바탕 시드와 날짜, 소금으로 만든다. 같은 입력이면 늘 같은 값. */
export function daySeed(seedBase: number, totalDay: number, salt: number): number {
  return mix32(seedBase ^ Math.imul(totalDay, 0x9E3779B1) ^ Math.imul(salt, 0x85EBCA6B));
}

/** 빈 기억. */
export function emptyMemory(): IncidentMemory {
  return { log: [], last: {}, lastCat: {}, count: {}, streak: 0, quiet: 0, queue: [] };
}

/** 사건을 뽑을 때 보는 것. */
export interface IncidentContext {
  totalDay: number; week: number;
  /** 요일 (1 ~ weekDays). */
  weekday: number;
  rank: number;
  /** 열린 메뉴·규칙 (cone, double, custom, delivery). */
  open: readonly string[];
  /** 이번 주에 시즌 메뉴가 있는가. */
  season: boolean;
  /** 오늘의 라이더. */
  rider: string;
  flags: Readonly<Record<string, unknown>>;
  memory: IncidentMemory;
  /** 범주 → 가중치 배율 (주간 계획). */
  weightMul?: Readonly<Record<string, number>>;
  /** 연습이나 저장하지 않는 판이면 true: 사건 없음. */
  off?: boolean;
}

/** 조건(when)이 지금 맞는가. */
export function whenOk(w: IncidentWhen, ctx: IncidentContext): boolean {
  const m = ctx.memory;
  if (w.minDay !== undefined && ctx.totalDay < w.minDay) return false;
  if (w.minWeek !== undefined && ctx.week < w.minWeek) return false;
  if (w.weekdays && !w.weekdays.includes(ctx.weekday)) return false;
  if (w.minRank !== undefined && ctx.rank < w.minRank) return false;
  if (w.open && !w.open.every(o => ctx.open.includes(o))) return false;
  if (w.season !== undefined && w.season !== ctx.season) return false;
  if (w.rider && !w.rider.includes(ctx.rider)) return false;
  if (w.flags && !w.flags.every(f => !!ctx.flags[f])) return false;
  if (w.notFlags && w.notFlags.some(f => !!ctx.flags[f])) return false;
  if (w.after) {
    const last = m.last[w.after.id];
    if (last === undefined) return false;
    const gone = ctx.totalDay - last;
    if (gone < (w.after.minDays ?? 0) || gone > (w.after.maxDays ?? Infinity)) return false;
  }
  if (w.count && (m.count[w.count.id] || 0) >= w.count.max) return false;
  return true;
}

/** 그 사건의 지금 가중치 (주간 계획의 범주 배율을 입힌 것). */
export function weightOf(def: IncidentDef, ctx: IncidentContext): number {
  return def.weight * ((ctx.weightMul && ctx.weightMul[def.category]) ?? 1);
}

/**
 * 지금 후보가 될 수 있는 사건. 빠지는 것: 가중치 0(이어짐 전용), 조건이 안 맞는 것,
 * 자기 쿨다운이 안 지난 것(일어난 날부터 cooldownDays 일째에 다시 후보), 같은 범주가 sameCategoryGapDays 일 안에 있었던 것.
 */
export function eligible(defs: readonly IncidentDef[], ctx: IncidentContext, rules: IncidentRules): IncidentDef[] {
  const m = ctx.memory;
  return defs.filter(d => {
    if (weightOf(d, ctx) <= 0 || !whenOk(d.when, ctx)) return false;
    const last = m.last[d.id], lastCat = m.lastCat[d.category];
    if (last !== undefined && ctx.totalDay - last < d.cooldownDays) return false;
    if (lastCat !== undefined && ctx.totalDay - lastCat < rules.sameCategoryGapDays) return false;
    return true;
  });
}

/** 오늘 날짜에 걸린 예약(가장 먼저 걸린 것). 없으면 null. */
export function dueQueued(m: IncidentMemory, totalDay: number): IncidentMemory['queue'][number] | null {
  let best: IncidentMemory['queue'][number] | null = null;
  for (const q of m.queue) if (q.day <= totalDay && (!best || q.day < best.day)) best = q;
  return best;
}

/** 오늘 사건이 일어날 확률 (설계 4.6). 예약과 강제는 따로 본다. */
export function incidentChance(ctx: Pick<IncidentContext, 'totalDay' | 'memory' | 'off'>, rules: IncidentRules): number {
  if (ctx.off || ctx.totalDay < rules.startDay) return 0;
  if (ctx.memory.streak >= rules.maxStreakDays) return 0;
  if (ctx.memory.quiet >= rules.pityDays) return 1;
  return ctx.memory.streak > 0 ? rules.afterIncidentChance : rules.baseChance;
}

/**
 * 오늘의 사건. 없으면 null. 순서: 예약 → 강제(first, forceIfFlag) → 연속 제한 → 확률(또는 보장) → 가중 뽑기.
 * 후보가 하나도 없으면 조용한 날이다. param 은 예약이 들고 온 인자뿐이고, 나머지는 rollParam 이 굴린다.
 */
export function rollIncident(defs: readonly IncidentDef[], ctx: IncidentContext, rules: IncidentRules, rng: Rng): { id: string; param: Record<string, string> } | null {
  if (ctx.off || ctx.totalDay < rules.startDay) return null;
  const m = ctx.memory, due = dueQueued(m, ctx.totalDay);
  if (due && defs.some(d => d.id === due.id)) return { id: due.id, param: { ...(due.param || {}) } };
  const forced = defs.find(d => whenOk(d.when, ctx) && ((d.first && d.first.week === ctx.week && d.first.day === ctx.weekday && !m.count[d.id]) || (!!d.forceIfFlag && !!ctx.flags[d.forceIfFlag])));
  if (forced) return { id: forced.id, param: {} };
  const p = incidentChance(ctx, rules), r = rng.next();
  if (r >= p) return null;
  const pool = eligible(defs, ctx, rules);
  if (!pool.length) return null;
  return { id: pickWeighted(pool.map(d => [d.id, weightOf(d, ctx)] as const), rng.next()), param: {} };
}

/** 인자를 굴릴 때 더 보는 것: 파트너로 고를 수 있는 크루, 크루 전부. */
export interface ParamContext { rider: string; partners: readonly string[]; crew: readonly string[] }

/**
 * 사건의 인자를 굴린다: 결근자(absent, who), 고장 난 구역(station), 회식의 자리 순서(order: 크루 id 를 쉼표로), 오늘의 라이더(rider).
 * base(예약이 들고 온 인자)에 있는 것은 그대로 둔다.
 */
export function rollParam(def: IncidentDef, ctx: ParamContext, rng: Rng, base: Readonly<Record<string, string>> = {}): Record<string, string> {
  const out: Record<string, string> = { rider: ctx.rider };
  for (const mod of [...def.mods, ...(def.fromStart || [])]) {
    if (mod.type === 'absent' && ctx.partners.length) {
      const who = mod.who === 'rollPartner' ? ctx.partners[Math.floor(rng.next() * ctx.partners.length)] : mod.who;
      out.absent = who; out.who = who;
    }
    if (mod.type === 'stationDown') out.station = mod.station;
  }
  if (def.cast) {
    const rest = [...ctx.crew], order: string[] = [];
    while (rest.length) order.push(rest.splice(Math.floor(rng.next() * rest.length), 1)[0]);
    out.order = order.join(',');
  }
  return { ...out, ...base };
}

/** 참석자: 정해진 사람(그날의 파트너, 라이더)에 자리 순서의 앞에서부터 extra 명을 더한다. 혼자 근무한 날은 파트너 자리가 빈다. */
export function castOf(def: IncidentDef, param: Readonly<Record<string, string>>, partner: string | null, rider: string | null): string[] {
  if (!def.cast) return [];
  const out: string[] = [];
  for (const f of def.cast.fixed) { const id = f === 'partner' ? partner : f === 'rider' ? rider : f; if (id && !out.includes(id)) out.push(id); }
  let extra = def.cast.extra;
  for (const id of (param.order || '').split(',')) if (id && extra > 0 && !out.includes(id)) { out.push(id); extra--; }
  return out;
}

/** 영업 중 사건이 뜰 시각의 비율 (0~1). 영업 중 사건이 아니면 -1. 짧은 근무는 shortShiftAt 구간으로 당긴다. */
export function rollShiftAt(def: IncidentDef, len: ShiftLen, rules: IncidentRules, rng: Rng): number {
  if (def.timing !== 'shift' || !def.shiftAt) return -1;
  const [lo, hi] = len === 'short' ? rules.shortShiftAt : def.shiftAt;
  return lo + rng.next() * (hi - lo);
}

/** 영업 중 사건을 지금 띄울 때인가: 정한 시각이 지났고, 피크가 아니다 (피크 도중에는 뜨지 않는다). */
export function shiftIncidentDue(at: number, time: number, len: number, peak: boolean, rules: IncidentRules): boolean {
  return at >= 0 && len > 0 && time / len >= at && !(rules.shiftCalmOnly && peak);
}

/** 선택지를 열 때 보는 것. */
export interface ChoiceState { rank: number; wallet: number; owned: Readonly<Record<string, number>>; hasPartner: boolean; open: readonly string[] }

/** 지금 고를 수 있는 선택지 (need 를 본다). 못 고르는 선택지는 보여 주지 않는다. */
export function openChoices(def: IncidentDef, s: ChoiceState, data: ProgressionData): IncidentChoice[] {
  return def.choices.filter(c => {
    const n = c.need;
    if (!n) return true;
    if (n.partner && !s.hasPartner) return false;
    if (n.unlock && !hasUnlock(s.rank, n.unlock, data)) return false;
    if (n.noUnlock && hasUnlock(s.rank, n.noUnlock, data)) return false;
    if (n.gear && !s.owned[n.gear]) return false;
    if (n.wallet !== undefined && s.wallet < n.wallet) return false;
    if (n.open && !s.open.includes(n.open)) return false;
    return true;
  });
}

/** 글자 속의 {자리}를 인자로 채운다. 인자에 없는 자리는 그대로 둔다. */
export function fillParam(s: string, param: Readonly<Record<string, string>>): string {
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (param[k] !== undefined ? param[k] : m));
}

function fillMod(mod: Mod, param: Readonly<Record<string, string>>): Mod {
  return mod.type === 'absent' ? { ...mod, who: param.absent || fillParam(mod.who, param) } : mod;
}

function resolveEffect(e: EffectDef, param: Readonly<Record<string, string>>, flags: Readonly<Record<string, unknown>>): Effect {
  if ('flagParam' in e) return { flag: fillParam(e.flagParam, param) };
  if ('flagStep' in e) { const first = fillParam(e.flagStep.first, param); return { flag: flags[first] ? fillParam(e.flagStep.then, param) : first }; }
  if ('aff' in e) return { aff: { who: fillParam(e.aff.who, param), n: e.aff.n } };
  if ('flag' in e) return { flag: fillParam(e.flag, param) };
  if ('mod' in e) return { mod: fillMod(e.mod, param) };
  return e;
}

/**
 * 선택의 결과를 펼친다: {pick}, {rider}, {station} 같은 자리를 인자로 채운 결과 목록.
 * flagStep(처음엔 first, first 가 서 있으면 then)과 bonusIfFlag(표시가 서 있으면 현금 팁 추가)는 지금의 표시(flags)를 보고 정한다.
 * 모르는 선택지면 빈 목록.
 */
export function resolveChoice(def: IncidentDef, choiceId: string, param: Readonly<Record<string, string>>, flags: Readonly<Record<string, unknown>> = {}): Effect[] {
  const c = def.choices.find(x => x.id === choiceId);
  if (!c) return [];
  const out = c.effects.map(e => resolveEffect(e, param, flags));
  if (def.bonusIfFlag && flags[def.bonusIfFlag.flag]) out.push({ walletTip: def.bonusIfFlag.walletTip });
  return out;
}

/** 선택지 없는 사건의 자동 결과. ifChoice 가 붙은 것은 그 사건의 가장 최근 기록에서 그 선택을 했을 때만. */
export function resolveAuto(def: IncidentDef, param: Readonly<Record<string, string>>, memory: IncidentMemory, flags: Readonly<Record<string, unknown>> = {}): Effect[] {
  const lastChoice = (id: string) => { for (let i = memory.log.length - 1; i >= 0; i--) if (memory.log[i].id === id) return memory.log[i].choice; return null; };
  const out: Effect[] = [];
  for (const a of (def.auto || []) as AutoEffectDef[]) {
    const { ifChoice, ...rest } = a;
    if (ifChoice && !Object.keys(ifChoice).every(id => (lastChoice(id) || '').split('+').includes(ifChoice[id]))) continue;
    out.push(resolveEffect(rest as EffectDef, param, flags));
  }
  return out;
}

/**
 * 파트너의 약점을 결과에 입힌다 (설계 3.8).
 * 넘겨도 보상이 없는 크루(handoffNoReward)에게 넘기면 현금 팁과 응대 경험치가 빠지고,
 * 직접 못 고치고 기사를 부르는 크루(repairByTech)에게 수리를 맡기면 호감도 변화가 없다.
 */
export function adjustForPartner(choiceId: string, effects: readonly Effect[], partner: string | null, crew: CrewSkillData): Effect[] {
  const p = partner ? crew.partners[partner] : undefined;
  if (!p) return [...effects];
  const repairing = effects.some(e => 'repair' in e && e.repair === 'partner');
  return effects.filter(e => {
    if (choiceId === 'handoff' && p.weakness.handoffNoReward && ('walletTip' in e || ('xp' in e && e.xp.station === 'service'))) return false;
    if (repairing && p.repairByTech && 'aff' in e && e.aff.who === 'partner') return false;
    return true;
  });
}

/** 결과를 받을 상태: 지갑, 이번 주 급여, 체력, 표시. */
export interface EffectState { wallet: number; pay: PayAcc; stamina: number; flags: Readonly<Record<string, unknown>> }
/** 결과가 가리키는 사람들과 체력의 범위. */
export interface EffectWho { partner: string | null; rider: string | null; cast: readonly string[]; crew: readonly string[]; staminaMin: number; staminaMax: number }
/** 결과를 입힌 것. aff 와 xp 는 더할 양이고(호감도 규칙과 경험치 집계는 부른 쪽이 한다), 나머지 영업 상태도 부른 쪽 몫이다. */
export interface EffectOutcome {
  wallet: number; pay: PayAcc; stamina: number; flags: Record<string, unknown>;
  /** 크루 id → 더할 호감도. */
  aff: Record<string, number>;
  /** 구역 → 더할 경험치 (배율을 받지 않는다: XpTally.flat 에 넣는다). */
  xp: Partial<XpMap>;
  /** 오늘 영업에 더 걸리는 수정자. */
  mods: Mod[];
  repair: RepairBy | null;
  partnerBusy: boolean; fillShelves: boolean; chatNow: boolean;
  /** 새로 세운 표시. */
  flagsSet: string[];
}

/** aff.who 를 크루 id 목록으로 푼다: partner, rider, cast, all, today(파트너와 라이더), 그 밖에는 크루 id. */
export function affTargets(who: string, w: EffectWho): string[] {
  const list = who === 'partner' ? [w.partner] : who === 'rider' ? [w.rider] : who === 'cast' ? [...w.cast] : who === 'all' ? [...w.crew] : who === 'today' ? [w.partner, w.rider] : [w.crew.includes(who) ? who : null];
  return list.filter((x): x is string => !!x);
}

/** 결과를 상태에 입힌다. 지갑은 0 아래로, 체력은 범위 밖으로 나가지 않는다. 받은 상태는 고치지 않는다. */
export function applyEffects(s: EffectState, effects: readonly Effect[], who: EffectWho): EffectOutcome {
  const out: EffectOutcome = { wallet: s.wallet, pay: { ...s.pay }, stamina: s.stamina, flags: { ...s.flags }, aff: {}, xp: {}, mods: [], repair: null, partnerBusy: false, fillShelves: false, chatNow: false, flagsSet: [] };
  for (const e of effects) {
    if ('aff' in e) for (const id of affTargets(e.aff.who, who)) out.aff[id] = (out.aff[id] || 0) + e.aff.n;
    else if ('xp' in e) { const st: StationId = e.xp.station; out.xp[st] = (out.xp[st] || 0) + e.xp.n; }
    else if ('wallet' in e) out.wallet = Math.max(0, out.wallet + e.wallet);
    else if ('walletTip' in e) out.wallet = Math.max(0, out.wallet + e.walletTip);
    else if ('payExtra' in e) out.pay.extra += e.payExtra;
    else if ('stamina' in e) out.stamina = clamp(out.stamina + e.stamina, who.staminaMin, who.staminaMax);
    else if ('flag' in e) { out.flags[e.flag] = true; out.flagsSet.push(e.flag); }
    else if ('flagCount' in e) { const n = out.flags[e.flagCount]; out.flags[e.flagCount] = (typeof n === 'number' ? n : 0) + 1; out.flagsSet.push(e.flagCount); }
    else if ('repair' in e) out.repair = e.repair;
    else if ('partnerBusy' in e) out.partnerBusy = true;
    else if ('mod' in e) out.mods.push(e.mod);
    else if ('fillShelves' in e) out.fillShelves = true;
    else if ('chatNow' in e) out.chatNow = true;
  }
  return out;
}

const same = (a: Mod, b: Mod) => JSON.stringify(a) === JSON.stringify(b);

/** 이번 주 내내 가는 수정자: 이번 주에 일어난 주간 사건(timing 'week')의 mods. weekStart 는 이번 주 첫날의 totalDay. */
export function weekModsFor(defs: readonly IncidentDef[], memory: IncidentMemory, weekStart: number): Mod[] {
  return defs.filter(d => d.timing === 'week' && memory.last[d.id] !== undefined && memory.last[d.id] >= weekStart).flatMap(d => d.mods);
}

/**
 * 오늘 영업에 걸리는 수정자: 주간 수정자 + 사건의 mods 와 fromStart + 고른 선택지의 mod.
 * 주간 사건이 일어난 날에는 그 mods 가 주간 수정자와 겹치지 않게 한 번만 들어간다.
 */
export function modsFor(def: IncidentDef | null, choiceId: string | null, weekMods: readonly Mod[], param: Readonly<Record<string, string>> = {}): Mod[] {
  const out: Mod[] = [...weekMods];
  if (!def) return out;
  for (const m of [...def.mods, ...(def.fromStart || [])]) { const f = fillMod(m, param); if (!(def.timing === 'week' && out.some(x => same(x, f)))) out.push(f); }
  if (choiceId) for (const e of resolveChoice(def, choiceId, param)) if ('mod' in e) out.push(e.mod);
  return out;
}

/** 그 종류의 수정자만. */
export function modsOf<K extends Mod['type']>(mods: readonly Mod[], type: K): Extract<Mod, { type: K }>[] {
  return mods.filter((m): m is Extract<Mod, { type: K }> => m.type === type);
}

/** 배율 수정자(spawnMul, deliveryRateMul, xpMul)의 곱. 없으면 1. */
export function modMul(mods: readonly Mod[], type: 'spawnMul' | 'deliveryRateMul' | 'xpMul'): number {
  return modsOf(mods, type).reduce((a, m) => a * m.mul, 1);
}

/**
 * 수정자를 조정값에 입힌다: 손님 간격, 배달 비율(caps 의 상한까지), 주문 가중치.
 * 수정자가 없으면 받은 것과 값이 전부 같다. 구역 고장 같은 상태는 shop/day.ts 가 든다.
 */
export function applyMods<T extends Record<string, number>>(tune: T, mods: readonly Mod[], caps: Readonly<Record<string, number>> = {}): T {
  const out: Record<string, number> = { ...tune };
  for (const m of mods) {
    if (m.type === 'spawnMul') { for (const k of ['spawnCalm', 'spawnPeak']) if (k in out) out[k] *= m.mul; }
    else if (m.type === 'deliveryRateMul') { if ('deliveryRate' in out) out.deliveryRate = Math.min(caps.deliveryRate ?? 1, out.deliveryRate * m.mul); }
    else if (m.type === 'orderWeight') { for (const k of m.keys) if (k in out) out[k] *= m.mul; }
  }
  return out as T;
}

/** 고치는 데 걸리는 시간(초)과 실제로 고치는 쪽. 파트너가 없으면 내가 고치고, 기사를 부르는 파트너면 기사가 고친다. */
export function repairSec(by: RepairBy, partner: string | null, repair: RepairData, crew: CrewSkillData): { sec: number; by: RepairBy } {
  if (by === 'tech') return { sec: repair.techSec, by };
  const p = partner ? crew.partners[partner] : undefined;
  if (by === 'self' || !p) return { sec: repair.selfSec, by: 'self' };
  if (p.repairByTech) return { sec: p.repairByTech.sec, by: 'tech' };
  return { sec: p.weakness.repairSec ?? repair.partnerSec, by };
}

/** 기억에 적은 것: 새 기억, 세울 표시, 내릴 표시. */
export interface Remembered { memory: IncidentMemory; flags: string[]; clear: string[] }

/**
 * 사건을 기억에 적는다: log(최근 60건), last, lastCat, count, streak, quiet, queue(걸려 있던 예약을 지우고 이어질 사건을 건다).
 * 세울 표시(inc_<id>, inc_<id>_<선택>, 지나쳤으면 skip 의 표시)와 내릴 표시(clearFlag)도 돌려준다.
 * @param choice 고른 선택지. 여러 번 고르는 사건이면 목록. 고르지 않았으면 null.
 */
export function remember(m: IncidentMemory, def: IncidentDef, totalDay: number, choice: string | readonly string[] | null, param: Readonly<Record<string, string>>, rng: Rng): Remembered {
  const picks = choice === null ? [] : typeof choice === 'string' ? [choice] : [...choice];
  const count = { ...m.count, [def.id]: (m.count[def.id] || 0) + 1 };
  let dropped = false;
  const queue = m.queue.filter(q => { if (!dropped && q.id === def.id && q.day <= totalDay) { dropped = true; return false; } return true; });
  for (const c of def.chain || []) {
    if (c.ifCountAtLeast !== undefined && count[def.id] < c.ifCountAtLeast) continue;
    if (queue.some(q => q.id === c.id)) continue;
    const [lo, hi] = c.inDays, day = totalDay + lo + Math.floor(rng.next() * (hi - lo + 1));
    const p: Record<string, string> = {};
    for (const k of Object.keys(c.param || {})) p[k] = fillParam((c.param as Record<string, string>)[k], param);
    queue.push(c.param ? { id: c.id, day, param: p } : { id: c.id, day });
  }
  const log = [...m.log, { id: def.id, day: totalDay, choice: picks.length ? picks.join('+') : null }].slice(-LOG_MAX);
  const flags = [`inc_${def.id}`, ...picks.map(c => `inc_${def.id}_${c}`)];
  if (!picks.length && def.choices.length && def.skip) flags.push(def.skip.flag);
  return {
    memory: { log, last: { ...m.last, [def.id]: totalDay }, lastCat: { ...m.lastCat, [def.category]: totalDay }, count, streak: m.streak + 1, quiet: 0, queue },
    flags, clear: def.clearFlag ? [def.clearFlag] : [],
  };
}

/** 사건이 없던 하루를 적는다 (quiet +1, streak 0). 영업 중 사건이 끝내 못 뜬 날도 이것이다. */
export function rememberQuiet(m: IncidentMemory): IncidentMemory {
  return { ...m, streak: 0, quiet: m.quiet + 1 };
}
