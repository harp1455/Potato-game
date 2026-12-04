// 크루 차별화: 호흡, 특기, 약점, 숙련 궁합, 라이더의 배달 방식 (설계 3.8, 4.7).
// 지금의 담당 효과(대본의 perks)는 건드리지 않는다. 여기는 그 위에 얹는 것만 판정하고, 상태를 바꾸는 일은 shop/day.ts 가 한다.
import type { CrewSkillData, RiderStyleDef, StationId, WeaknessDef } from './growth-types';

function countAtLeast(at: readonly number[], times: number): number {
  let n = 0;
  for (const need of at) if (times >= need) n++;
  return n;
}

/** 호흡 레벨 0~3. 파트너는 같이 근무한 횟수(count), 라이더는 같이 뛴 날 수(rideCount)를 넣는다. 모르는 크루면 0. */
export function teamworkLevel(id: string, times: number, data: CrewSkillData): number {
  const p = data.partners[id];
  if (p) return countAtLeast(p.weakness.teamworkAt || data.teamwork.partnerAt, times);
  return data.riders[id] ? countAtLeast(data.teamwork.riderAt, times) : 0;
}

/** 그 크루의 약점. 라이더나 모르는 크루면 null. */
export function weaknessOf(partner: string | null, data: CrewSkillData): WeaknessDef | null {
  return (partner && data.partners[partner] && data.partners[partner].weakness) || null;
}

/** 같은 파트너와 연속으로 근무한 날 수를 잇는다 (오늘을 넣은 값). 파트너가 바뀌었거나 혼자면 새로 센다. */
export function nextStreak(streak: { partner: string; n: number }, partner: string | null): { partner: string; n: number } {
  if (!partner) return { partner: '', n: 0 };
  return { partner, n: streak.partner === partner ? streak.n + 1 : 1 };
}

/** 특기 횟수를 정할 때 보는 것. streak 는 오늘을 넣은 연속 근무일. */
export interface SpecialtyState { totalDay: number; count: number; streak: number; practice: boolean }

/** 오늘 특기를 쓸 수 있는 횟수: 0, 1, 2 (설계 4.7). */
export function specialtyCharges(partner: string | null, s: SpecialtyState, data: CrewSkillData): number {
  const p = partner ? data.partners[partner] : undefined;
  if (!p || s.practice || s.totalDay < data.specialty.fromDay) return 0;
  if (p.weakness.streakLimit !== undefined && s.streak >= p.weakness.streakLimit) return 0;
  const lv = teamworkLevel(partner as string, s.count, data);
  let n = data.specialty.charges;
  for (const b of data.teamwork.partnerBonus) if (b.level <= lv && b.chargesAdd) n += b.chargesAdd;
  return n;
}

/** 특기의 효과. shop/day.ts 가 이 값으로 상태를 바꾼다. */
export interface SpecialtyEffect {
  id: string; name: string;
  /** 지속 시간(초). 한 번에 끝나는 특기는 0. */
  dur: number;
  cookMul?: number; coneSpeedMul?: number; fillPatty?: boolean; friesBatch?: number; drinks?: number; noBurn?: boolean; lockFast?: boolean; tipMul?: number; patienceAdd?: number; freeze?: number;
}

/** 특기의 효과 (호흡이 specialtyPlus 레벨이면 강화된 값). 파트너가 없거나 모르는 크루면 null. */
export function specialtyEffect(partner: string | null, teamwork: number, data: CrewSkillData): SpecialtyEffect | null {
  const p = partner ? data.partners[partner] : undefined;
  if (!p) return null;
  const s = p.specialty, plus = data.teamwork.partnerBonus.some(b => b.specialtyPlus && b.level <= teamwork);
  const e: SpecialtyEffect = { id: s.id, name: s.name, dur: (plus && s.durTeam3) || s.dur || 0 };
  if (s.cookMul !== undefined) e.cookMul = s.cookMul;
  if (s.coneSpeedMul !== undefined) e.coneSpeedMul = s.coneSpeedMul;
  if (s.fillPatty) e.fillPatty = true;
  if (s.friesBatch !== undefined) e.friesBatch = s.friesBatch;
  if (s.noBurn) e.noBurn = true;
  if (s.lockFast) e.lockFast = true;
  if (s.patienceAdd !== undefined) e.patienceAdd = s.patienceAdd;
  if (s.freeze !== undefined) e.freeze = (plus && s.freezeTeam3) || s.freeze;
  if (plus && s.drinkTeam3) e.drinks = s.drinkTeam3;
  if (plus && s.tipMulTeam3) e.tipMul = s.tipMulTeam3;
  return e;
}

/** 오늘의 궁합 구역 (파트너 + 라이더, 겹치면 한 번만). */
export function synergyStations(partner: string | null, rider: string | null, data: CrewSkillData): StationId[] {
  const out: StationId[] = [];
  const add = (list?: readonly StationId[]) => { for (const s of list || []) if (!out.includes(s)) out.push(s); };
  if (partner) add(data.partners[partner] && data.partners[partner].synergy);
  if (rider) add(data.riders[rider] && data.riders[rider].synergy);
  return out;
}

/** 라이더의 배달 방식에서 영업이 읽는 값. */
export interface RiderStyle { id: RiderStyleDef['id']; name: string; maxPending?: number; expressFrac?: number; expressTip?: number; pairChance?: number; bundleWait?: number; bundleTip?: number; bundleMax?: number }

/** 라이더의 배달 방식 (호흡이 stylePlus 레벨이면 강화된 값). 주문 흐름을 바꾸는 칸은 호흡 flowFromLevel 부터. 모르는 라이더면 null. */
export function riderStyle(rider: string | null, teamwork: number, data: CrewSkillData): RiderStyle | null {
  const r = rider ? data.riders[rider] : undefined;
  if (!r) return null;
  const s = r.style, plus = data.teamwork.riderBonus.some(b => b.stylePlus && b.level <= teamwork);
  const out: RiderStyle = { id: s.id, name: s.name }, flow = teamwork >= (s.flowFromLevel || 0); // 호흡이 낮으면 주문 흐름은 그대로 (보통 난이도의 영업이 3단계 전과 같게)
  if (flow && s.maxPending !== undefined) out.maxPending = s.maxPending;
  if (s.expressFrac !== undefined) out.expressFrac = s.expressFrac;
  if (s.expressTip !== undefined) out.expressTip = (plus && s.expressTipTeam2) || s.expressTip;
  if (flow && s.pairChance !== undefined) out.pairChance = s.pairChance;
  if (s.bundleWait !== undefined) out.bundleWait = s.bundleWait;
  if (s.bundleTip !== undefined) out.bundleTip = s.bundleTip;
  if (flow && s.bundleMax !== undefined) out.bundleMax = (plus && s.bundleMaxTeam2) || s.bundleMax;
  return out;
}

/** 호흡이 주는 것: 도움 게이지 시작값(0~1), 배달 지원 경험치 배율, 배달 손님 인내 배율. */
export function teamworkBonus(partnerLevel: number, riderLevel: number, data: CrewSkillData): { helpStart: number; deliveryXpMul: number; deliveryPatienceMul: number } {
  let helpStart = 0, deliveryXpMul = 1, deliveryPatienceMul = 1;
  for (const b of data.teamwork.partnerBonus) if (b.level <= partnerLevel && b.helpStart !== undefined) helpStart = Math.max(helpStart, b.helpStart);
  for (const b of data.teamwork.riderBonus) {
    if (b.level > riderLevel) continue;
    if (b.deliveryXpMul !== undefined) deliveryXpMul *= b.deliveryXpMul;
    if (b.deliveryPatienceMul !== undefined) deliveryPatienceMul *= b.deliveryPatienceMul;
  }
  return { helpStart, deliveryXpMul, deliveryPatienceMul };
}
