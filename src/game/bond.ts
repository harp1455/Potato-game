// 4단계 관계 엔진의 규칙 (design/gdd/relationships.md): 세 축(신뢰·친밀·설렘)과 서운함, 크루 사이 값, 연애 길과 한 번에 한 사람,
// 약속, 기억(표시의 날짜), 반복 노출 기록, 장면 고르기, 관계 이모지, 5 → 6 이관.
// 순수 함수: 브라우저 API·전역 상태를 읽지 않는다. 저장(BondSave)과 표 데이터(BondCfg, data/bonds.json + data/config.json)는 인자로 받는다.
// 난수를 쓰지 않는다 (재생 결정성, 설계 E-13).
import { evalCond, type CondCtx, type Route, type StatKey } from './cond';
import { relIdx, relCuts } from './relationship';

/** 축의 순서: carry 배열과 비율 배열이 이 순서다. */
export const AXES = ['trust', 'close', 'heart'] as const;
export type Axis = typeof AXES[number];
/** 세 축 비율 (10분율, 합 10). */
export type Ratio = [number, number, number];

/** 크루 한 명의 관계 축 (설계 3.1, 부록 B). */
export interface BondState {
  trust: number;
  close: number;
  heart: number;
  /** 서운함 0~strainMax. */
  strain: number;
  /** 축 나누기의 10분율 나머지 (4.1). */
  carry: [number, number, number];
  /** 축으로 나눠 준 호감도의 기준값: aff 가 이보다 커지면 그만큼을 나눈다 (엔진 바깥에서 오른 aff 도 놓치지 않게). */
  base: number;
  /** 서운함이 마지막으로 오른 날 (totalDay). 0 = 없음. */
  strainDay: number;
  /** 같이 근무한 날 수 (서운함이 줄어드는 간격을 센다). */
  together: number;
  /** 연인인데 그 크루가 근무한 날 마감 후에 다른 크루를 고른 횟수 (3.6). */
  missed: number;
}
/** 크루 둘 사이 (3.8). */
export interface PairState { bond: number; rival: number }
/** 열린 약속 (3.6). keep = 'pick:<c>' | 'after:<c>' | 'date:<c>[:<종류>]' | 'weekend:<c>'. */
export interface PromiseState { id: string; crew: string; keep: string; due: number; made: number; memo?: string }
/** 반응 조각 대기열 한 칸. on = 그 크루가 본 상황. */
export interface ReactItem { crew: string; on: string; about: string | null; day: number }

/** 저장에서 관계 엔진이 읽고 쓰는 부분 (v6 필드). */
export interface BondSave {
  aff: Record<string, number>;
  seen: Record<string, number>;
  flags: Record<string, unknown>;
  bond: Record<string, BondState>;
  pair: Record<string, PairState>;
  route: Record<string, Route>;
  routeAt: Record<string, number>;
  partner: string | null;
  partnerSince: number | null;
  flagAt: Record<string, number>;
  seenAt: Record<string, number>;
  arcSeen: Record<string, number>;
  ensSeen: Record<string, number>;
  lineSeen: Record<string, number>;
  promises: PromiseState[];
  reactQ: ReactItem[];
}

/** 관계 엔진의 조정값과 표. 게임은 data/bonds.json 과 data/config.json 에서 만든다 (bondCfgFrom). */
export interface BondCfg {
  crewIds: readonly string[];
  riders: readonly string[];
  rel1: number; rel2: number; rel3: number;
  /** 라이더의 문턱(rel1~3, relR)에 곱하는 배율: 하루걸러 만난다. */
  relRiderMul: number;
  /** 크루별 기본 배분 (3.3). */
  split: Record<string, Ratio>;
  /** 출처별 배분 (3.2). null 이면 크루 기본 배분. */
  sources: Record<string, Ratio | null>;
  /** 답 장면의 크루별 축 조건 (3.4, `when` 문법). */
  gate: Record<string, string>;
  /** 답을 누가 먼저 꺼내나: me 면 마감 후 카드, crew 면 그 크루를 고른 마감 후. */
  firstMover: Record<string, 'me' | 'crew'>;
  pairs: Record<string, [number, number]>;
  pairDefault: [number, number];
  migrateTrust: Record<string, string[]>;
  migrateTrustAny: string[];
  migrateHeart: Record<string, string[]>;
  gap: Record<string, number>;
  datingLocksOthers: string[];
  relR: number; ansDelay: number; holdDays: number; heartHigh: number; friendBest: number;
  strainMax: number; strainDecayEvery: number; strainEmoji: number; strainMind: number; missEvery: number;
  conflictAfter: number; conflictStrain: number; promiseKeepTrust: number; promiseMax: number;
  anniversaryEvery: number; dayScenesMax: number; ensembleEvery: number;
  pairBondMax: number; pairRivalMax: number;
}

/** data/bonds.json 의 모양. */
export type BondTables = Pick<BondCfg, 'split' | 'sources' | 'gate' | 'firstMover' | 'pairs' | 'pairDefault' | 'migrateTrust' | 'migrateTrustAny' | 'migrateHeart' | 'gap' | 'datingLocksOthers'>;
/** 스칼라 조정값 (data/config.json). */
export const BOND_TUNE_KEYS = ['rel1', 'rel2', 'rel3', 'relRiderMul', 'relR', 'ansDelay', 'holdDays', 'heartHigh', 'friendBest', 'strainMax', 'strainDecayEvery', 'strainEmoji', 'strainMind', 'missEvery',
  'conflictAfter', 'conflictStrain', 'promiseKeepTrust', 'promiseMax', 'anniversaryEvery', 'dayScenesMax', 'ensembleEvery', 'pairBondMax', 'pairRivalMax'] as const;

/** 표와 조정값을 합쳐 BondCfg 를 만든다. gapScale 은 재등장 간격에 곱한다(0 이면 끈다). */
export function bondCfgFrom(t: BondTables, tune: Record<string, number>, crewIds: readonly string[], riders: readonly string[]): BondCfg {
  const scale = tune.gapScale === undefined ? 1 : tune.gapScale;
  const gap: Record<string, number> = {};
  for (const k of Object.keys(t.gap)) gap[k] = t.gap[k] * scale;
  const out = { ...t, gap, crewIds, riders } as Record<string, unknown>;
  for (const k of BOND_TUNE_KEYS) out[k] = tune[k];
  return out as unknown as BondCfg;
}

const clampN = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

type RelCfg = Pick<BondCfg, 'rel1' | 'rel2' | 'rel3' | 'relRiderMul' | 'riders'>;
/** 그 크루의 관계 단계 (game/relationship.ts relIdx 와 같은 문턱, 라이더는 낮다). */
export function relOfAff(aff: number, crew: string, c: RelCfg): number { return relIdx(aff, c, c.riders.includes(crew)); }
/** 그 크루의 문턱: 단계 1~3 과 답 장면(relR). */
export function cutsOf(crew: string, c: RelCfg & Pick<BondCfg, 'relR'>): [number, number, number, number] {
  const rider = c.riders.includes(crew);
  return [...relCuts(c, rider), Math.round(c.relR * (rider ? c.relRiderMul : 1))];
}

/** 빈 축. base 는 이 축이 이미 나눠 받은 호감도. */
export function blankBond(base = 0): BondState {
  return { trust: 0, close: 0, heart: 0, strain: 0, carry: [0, 0, 0], base, strainDay: 0, together: 0, missed: 0 };
}

/** 크루 짝의 키: id 를 사전순으로 이은 'a|b'. */
export function pairKey(a: string, b: string): string { return a < b ? `${a}|${b}` : `${b}|${a}`; }

/** 처음 크루 사이 값 (3.8 표, 15쌍). */
export function initPairs(cfg: Pick<BondCfg, 'crewIds' | 'pairs' | 'pairDefault'>): Record<string, PairState> {
  const out: Record<string, PairState> = {}, ids = cfg.crewIds;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const k = pairKey(ids[i], ids[j]), v = cfg.pairs[k] || cfg.pairDefault;
    out[k] = { bond: v[0], rival: v[1] };
  }
  return out;
}

/**
 * 오른 호감도 g 를 세 축으로 나눈다 (4.1, 남은 몫 방식). 합은 언제나 g, 같은 입력이면 같은 출력.
 * @example splitGain([0,0,0], 3, [2,2,6])  // { give: [1,0,2], carry: [-4,6,-2] }
 */
export function splitGain(carry: readonly number[], g: number, w: Ratio): { give: [number, number, number]; carry: [number, number, number] } {
  const c: [number, number, number] = [carry[0] + g * w[0], carry[1] + g * w[1], carry[2] + g * w[2]];
  const give: [number, number, number] = [0, 0, 0];
  if (g <= 0) return { give, carry: [carry[0], carry[1], carry[2]] };
  for (let a = 0; a < 3; a++) { give[a] = Math.max(0, Math.floor(c[a] / 10)); c[a] -= give[a] * 10; }
  let sum = give[0] + give[1] + give[2];
  // 줄 것이 g 보다 많으면 (음수 carry 가 섞였을 때) carry 가 가장 작은 축부터 되돌린다
  while (sum > g) {
    let k = -1;
    for (let a = 0; a < 3; a++) if (give[a] > 0 && (k < 0 || c[a] < c[k])) k = a;
    give[k]--; c[k] += 10; sum--;
  }
  // 남은 몫: carry 가 큰 축부터 (같으면 trust, close, heart 순)
  while (sum < g) {
    let k = 0;
    for (let a = 1; a < 3; a++) if (c[a] > c[k]) k = a;
    give[k]++; c[k] -= 10; sum++;
  }
  return { give, carry: c };
}

/**
 * 크루·출처·관계 단계에 맞는 배분 (3.2, 3.3). 설렘 보정: 단계 0~1 은 설렘 몫이 친밀로, 단계 3 은 친밀에서 1 을 설렘으로.
 * @param k 오르기 전 관계 단계
 */
export function ratioFor(crew: string, source: string, k: number, cfg: Pick<BondCfg, 'split' | 'sources'>): Ratio {
  const src = cfg.sources[source], base = src || cfg.split[crew] || [3, 4, 3];
  let [t, c, h] = base;
  if (k <= 1) { c += h; h = 0; }
  else if (k >= 3 && !src) { if (c > 0) c--; else if (t > 0) t--; else return [t, c, h]; h++; }
  return [t, c, h];
}

function bondOf(sv: BondSave, crew: string): BondState {
  return sv.bond[crew] || (sv.bond[crew] = blankBond(sv.aff[crew] || 0));
}

/** 축에 나눠 준 결과 (가장 많이 오른 축은 마감 후 한 줄에 쓴다). */
export interface Gain { crew: string; give: [number, number, number] }

/** 이미 오른 호감도 g 를 출처에 맞게 축에 나눠 쌓는다. base 도 g 만큼 올린다. */
export function creditAxes(sv: BondSave, crew: string, g: number, source: string, cfg: BondCfg): Gain {
  const b = bondOf(sv, crew);
  g = Math.floor(g); // 소수 호감도(옛 저장)는 정수 몫만 나눈다: 나머지는 base 와 aff 의 차로 남아 다음에 나뉜다
  if (!(g > 0)) return { crew, give: [0, 0, 0] };
  const k = relOfAff(b.base, crew, cfg), r = splitGain(b.carry, g, ratioFor(crew, source, k, cfg));
  b.trust += r.give[0]; b.close += r.give[1]; b.heart += r.give[2]; b.carry = r.carry; b.base += g;
  return { crew, give: r.give };
}

/** 호감도를 올리고 축에 나눈다. 엔진이 출처를 아는 자리에서 쓴다. */
export function gainAff(sv: BondSave, crew: string, g: number, source: string, cfg: BondCfg): Gain {
  if (sv.aff[crew] === undefined) return { crew, give: [0, 0, 0] };
  syncAff(sv, crew, 'talk', cfg); // 앞서 다른 곳에서 오른 몫부터 정리한다
  sv.aff[crew] += g;
  if (g <= 0) { bondOf(sv, crew).base = sv.aff[crew]; return { crew, give: [0, 0, 0] }; }
  return creditAxes(sv, crew, g, source, cfg);
}

/** aff 가 축의 기준값보다 커졌으면 그만큼을 출처 source 로 나눈다. 줄었으면 기준만 내린다(축은 안 깎인다). */
export function syncAff(sv: BondSave, crew: string, source: string, cfg: BondCfg): Gain {
  const b = bondOf(sv, crew), a = sv.aff[crew] || 0, d = a - b.base;
  if (d >= 1) return creditAxes(sv, crew, d, source, cfg);
  if (d < 0) b.base = a;
  return { crew, give: [0, 0, 0] };
}

/** 모든 크루를 syncAff. 출처를 크루별로 고를 수 있다. */
export function syncAll(sv: BondSave, sourceOf: (crew: string) => string, cfg: BondCfg): Gain[] {
  return cfg.crewIds.map(c => syncAff(sv, c, sourceOf(c), cfg));
}

/** 선택지의 ax (4.2). 양수는 축과 호감도에, 음수는 그 축의 0 까지만 깎고, strain 은 서운함에. 돌려주는 것은 호감도 증가분. */
export function applyAx(sv: BondSave, crew: string, ax: Partial<Record<Axis | 'strain', number>>, today: number, cfg: BondCfg, affOverride?: number): number {
  if (sv.aff[crew] === undefined) return 0;
  syncAff(sv, crew, 'talk', cfg);
  const b = bondOf(sv, crew);
  let pos = 0;
  for (const a of AXES) {
    const v = ax[a] || 0;
    if (v > 0) { b[a] += v; pos += v; } else if (v < 0) b[a] = Math.max(0, b[a] + v);
  }
  const g = affOverride !== undefined ? affOverride : pos;
  sv.aff[crew] += g; b.base += g;
  if (ax.strain) addStrain(sv, crew, ax.strain, today, cfg);
  return g;
}

/** 서운함을 더한다 (0~strainMax). 음수면 줄인다. */
export function addStrain(sv: BondSave, crew: string, n: number, today: number, cfg: Pick<BondCfg, 'strainMax'>): void {
  const b = bondOf(sv, crew);
  b.strain = clampN(b.strain + n, 0, cfg.strainMax);
  if (n > 0) b.strainDay = today;
}

/** 그 크루와 같이 근무한 날 끝: 그날 오른 서운함이 없으면 strainDecayEvery 일에 1 씩 준다 (4.5). */
export function workedTogether(sv: BondSave, crew: string, today: number, cfg: Pick<BondCfg, 'strainDecayEvery'>): void {
  const b = bondOf(sv, crew);
  b.together++;
  if (b.strain > 0 && b.strainDay !== today && b.together % Math.max(1, cfg.strainDecayEvery) === 0) b.strain--;
}

/** 크루 사이 값을 바꾼다 (상한 안에서). */
export function addPair(sv: BondSave, a: string, b: string, d: Partial<PairState>, cfg: Pick<BondCfg, 'pairBondMax' | 'pairRivalMax'>): void {
  const k = pairKey(a, b), p = sv.pair[k] || (sv.pair[k] = { bond: 0, rival: 0 });
  if (d.bond) p.bond = clampN(p.bond + d.bond, 0, cfg.pairBondMax);
  if (d.rival) p.rival = clampN(p.rival + d.rival, 0, cfg.pairRivalMax);
}

/** 표시를 세운다. 처음 세우면 그날을 flagAt 에 적는다 (기억, 3.7). */
export function setFlag(sv: BondSave, name: string, today: number): void {
  if (!sv.flags[name]) sv.flagAt[name] = today;
  sv.flags[name] = true;
}

/** 장면을 봤다: 마지막으로 본 날과 (종류별) 본 횟수. */
export function markSeen(sv: BondSave, id: string, today: number, counter?: Record<string, number>): void {
  sv.seenAt[id] = today;
  if (counter) counter[id] = (counter[id] || 0) + 1;
}

// ---- 연애 길 ----------------------------------------------------------------------------------

/** 길을 바꾼 뒤 엔진이 할 일 (반응 조각 대기열은 이미 채웠다). */
export interface RouteResult { ok: boolean; why?: string; folded: string[]; jealous: string[] }

/**
 * 연애 길을 바꾼다 (3.5). 한 번에 한 사람: 이미 연인이 있으면 다른 크루는 dating 이 될 수 없다(friend 로 바뀐다).
 * 보류는 크루마다 한 번. 사귀기 시작하면 held 인 다른 크루는 마음 접기(반응 조각 뒤 friend), 설렘이 heartHigh 이상인 크루는 서운함 +2 와 rival +2.
 */
export function setRoute(sv: BondSave, crew: string, to: Route, today: number, cfg: BondCfg): RouteResult {
  const res: RouteResult = { ok: true, folded: [], jealous: [] };
  if (!cfg.crewIds.includes(crew)) return { ...res, ok: false, why: 'crew' };
  if (to === 'dating' && sv.partner && sv.partner !== crew) { to = 'friend'; res.ok = false; res.why = 'partner'; }
  if (to === 'held' && sv.flags[`route_${crew}_held`]) { to = 'friend'; res.ok = false; res.why = 'heldTwice'; }
  sv.route[crew] = to; sv.routeAt[crew] = today;
  setFlag(sv, `route_${crew}_${to}`, today);
  if (to === 'dating') {
    sv.partner = crew; sv.partnerSince = today;
    for (const y of cfg.crewIds) {
      if (y === crew) continue;
      const yb = bondOf(sv, y), high = sv.route[y] === 'held' || yb.heart >= cfg.heartHigh;
      if (sv.route[y] === 'held') res.folded.push(y);
      if (yb.heart >= cfg.heartHigh) { res.jealous.push(y); addStrain(sv, y, 2, today, cfg); addPair(sv, crew, y, { rival: 2 }, cfg); }
      sv.reactQ.push({ crew: y, on: high ? 'dating-hi' : 'dating-lo', about: crew, day: today });
    }
  }
  return res;
}

/** 반응 조각을 봤다: held 였던 크루는 friend 가 되고, 친구가 응원 조각을 보면 bond +1 (3.8). */
export function reactSeen(sv: BondSave, item: ReactItem, today: number, cfg: BondCfg): void {
  if (sv.route[item.crew] === 'held' && item.on === 'dating-hi') { sv.route[item.crew] = 'friend'; sv.routeAt[item.crew] = today; setFlag(sv, `route_${item.crew}_friend`, today); }
  if (item.on === 'dating-lo' && item.about && sv.route[item.crew] === 'friend') addPair(sv, item.crew, item.about, { bond: 1 }, cfg);
}

/** 사귀는 동안 다른 크루에게 잠긴 약속인가 (datingLocksOthers). */
export function dateLocked(sv: Pick<BondSave, 'partner'>, crew: string, type: string, cfg: Pick<BondCfg, 'datingLocksOthers'>): boolean {
  return !!sv.partner && sv.partner !== crew && cfg.datingLocksOthers.includes(type);
}

/** 연인이 근무한 날 마감 후에 다른 크루를 골랐다: missEvery 번마다 연인 서운함 +1 (3.6). */
export function pickedOther(sv: BondSave, picked: string, present: readonly string[], today: number, cfg: BondCfg): boolean {
  const p = sv.partner;
  if (!p || p === picked || !present.includes(p)) return false;
  const b = bondOf(sv, p);
  b.missed++;
  if (b.missed % Math.max(1, cfg.missEvery) === 0) { addStrain(sv, p, 1, today, cfg); return true; }
  return false;
}

// ---- 약속 -------------------------------------------------------------------------------------

/** 약속을 만든다. 크루당 1개, 전체 promiseMax 개: 넘치면 가장 오래된 것이 조용히 사라진다(어긴 것으로 치지 않는다). */
export function makePromise(sv: BondSave, p: { id: string; crew: string; keep: string; days: number; memo?: string }, today: number, cfg: Pick<BondCfg, 'promiseMax'>): void {
  sv.promises = sv.promises.filter(x => x.crew !== p.crew && x.id !== p.id);
  sv.promises.push({ id: p.id, crew: p.crew, keep: p.keep, due: today + p.days, made: today, ...(p.memo ? { memo: p.memo } : {}) });
  while (sv.promises.length > cfg.promiseMax) sv.promises.shift();
}

/** 약속을 지키는 행동인가. kind 는 pick / after / date / weekend. 퇴근 후 약속(date)도 마감 후에 그 크루를 고른 것이라 after 를 지킨다 (3.6). */
export function keepMatches(keep: string, kind: string, crew: string, type?: string): boolean {
  const [k, c, t] = keep.split(':');
  return (k === kind || (k === 'after' && kind === 'date')) && c === crew && (!t || t === type);
}

/** 행동 하나로 지켜진 약속들. 지키면 신뢰 promiseKeepTrust (aff 도), 표시 <id>_kept. */
export function notePromise(sv: BondSave, kind: string, crew: string, today: number, cfg: BondCfg, type?: string): PromiseState[] {
  const kept = sv.promises.filter(p => keepMatches(p.keep, kind, crew, type));
  if (!kept.length) return kept;
  sv.promises = sv.promises.filter(p => !kept.includes(p));
  for (const p of kept) { setFlag(sv, `${p.id}_kept`, today); applyAx(sv, p.crew, { trust: cfg.promiseKeepTrust }, today, cfg); }
  return kept;
}

/** 기한이 지난 약속: 서운함 +1, 표시 <id>_broken. */
export function expirePromises(sv: BondSave, today: number, cfg: BondCfg): PromiseState[] {
  const broken = sv.promises.filter(p => today > p.due);
  if (!broken.length) return broken;
  sv.promises = sv.promises.filter(p => !broken.includes(p));
  for (const p of broken) { setFlag(sv, `${p.id}_broken`, today); addStrain(sv, p.crew, 1, today, cfg); }
  return broken;
}

// ---- 문 (답·갈등·기념일) ---------------------------------------------------------------------

/** 조건 평가에 쓸 값을 저장에서 만든다. */
export function condCtx(sv: BondSave, owner: string | null, env: { today: number; week: number; day: number; rank: number; ranks: readonly string[]; incCount?: (id: string) => number; shift?: string; season?: string; stamina?: number }, cfg: BondCfg): CondCtx {
  return {
    owner, crewIds: cfg.crewIds,
    stat: (c: string, k: StatKey) => {
      if (k === 'aff') return sv.aff[c] || 0;
      if (k === 'rel') return relOfAff(sv.aff[c] || 0, c, cfg);
      const b = sv.bond[c];
      return b ? b[k] : 0;
    },
    flag: f => !!sv.flags[f],
    flagAt: f => sv.flagAt[f] || 0,
    flagNames: () => Object.keys(sv.flags),
    seenAt: id => (sv.seenAt[id] === undefined ? (seenByCount(sv, id) ? 0 : null) : sv.seenAt[id]),
    route: c => sv.route[c] || 'none',
    partner: sv.partner, partnerSince: sv.partnerSince,
    today: env.today, week: env.week, day: env.day, rank: env.rank, ranks: env.ranks,
    pair: (a, b) => sv.pair[pairKey(a, b)] || { bond: 0, rival: 0 },
    incCount: env.incCount || (() => 0),
    shift: env.shift, season: env.season, stamina: env.stamina, tense: c => isTense(sv, c, cfg),
  };
}

/** seenAt 이 없는 옛 장면: 긴 이야기 <c><n> 은 seen 수로 본다 (이관 저장의 9편). */
function seenByCount(sv: BondSave, id: string): boolean {
  const m = id.match(/^([a-z]+)(\d+)$/);
  return !!m && sv.seen[m[1]] !== undefined && sv.seen[m[1]] >= Number(m[2]);
}

/** 이야기 9 를 본 날 (없으면 null). 이관 저장은 이관한 날이 seenAt 에 들어 있다. */
function ninthAt(sv: BondSave, crew: string): number | null {
  if ((sv.seen[crew] || 0) < 9) return null;
  const at = sv.seenAt[crew + '9'];
  return at === undefined ? 0 : at;
}

/**
 * 답 장면 문 (4.4). 오늘 근무는 엔진이 따로 본다(장면의 slot). 결과 'open' 이면 답 장면, 'held' 는 보류 뒤 다시 열린 답,
 * 'friend' 는 다른 크루와 사귀는 중의 친구판, 'blocked' 는 축이 모자라다(막힘 조각 _q 의 자리), null 은 아직 아니다.
 * 이야기 9 뒤에 다녀온 약속은 하루씩 기다린 것으로 친다: 상대가 청한 약속을 받아 준 날도 이야기 진도다 (적어도 하루는 기다린다).
 */
export function ansGate(sv: BondSave, crew: string, ctx: CondCtx, cfg: BondCfg): 'open' | 'held' | 'friend' | 'blocked' | null {
  const at = ninthAt(sv, crew), r = sv.route[crew] || 'none';
  if (at === null || ctx.today - at < ansWait(sv, crew, at, cfg) || (sv.aff[crew] || 0) < cutsOf(crew, cfg)[3]) return null;
  if (r === 'dating' || r === 'friend') return null;
  if (r === 'held' && ctx.today - (sv.routeAt[crew] || 0) < cfg.holdDays) return null;
  if (sv.partner && sv.partner !== crew) return 'friend';
  if (!evalCond(cfg.gate[crew] || '', ctx)) return 'blocked';
  return r === 'held' ? 'held' : 'open';
}

/** 이야기 9(본 날 at) 뒤 답 장면까지 기다리는 근무일: ansDelay 에서 그 뒤에 다녀온 약속의 종류 수만큼 줄고, 하루는 남는다. */
export function ansWait(sv: Pick<BondSave, 'seenAt'>, crew: string, at: number, cfg: Pick<BondCfg, 'ansDelay'>): number {
  const pre = `date_${crew}_`, dates = Object.keys(sv.seenAt).filter(k => k.startsWith(pre) && sv.seenAt[k] > at).length;
  return Math.max(Math.min(1, cfg.ansDelay), cfg.ansDelay - dates);
}

/**
 * 그 크루와 다투는 중인가 (22번, 39번): 연인의 갈등(rd3)을 보고 화해(rd4) 전이거나, 서운함이 conflictStrain 이상.
 * 이 동안에는 약속을 청하지 않고, 근무 중 말수와 도움이 줄고, 결과 줄과 속마음이 달라진다.
 */
export function isTense(sv: BondSave, crew: string, cfg: Pick<BondCfg, 'conflictStrain'>): boolean {
  const b = sv.bond[crew];
  if (b && b.strain >= cfg.conflictStrain) return true;
  return sv.route[crew] === 'dating' && sv.seenAt[crew + '_rd3'] !== undefined && sv.seenAt[crew + '_rd4'] === undefined;
}

/** 갈등 문 (4.5): 연인 c 와 사귄 지 conflictAfter 일 이상이고 d2 를 봤거나, 서운함이 conflictStrain 이상. */
export function conflictGate(sv: BondSave, crew: string, today: number, cfg: BondCfg): boolean {
  if (sv.partner !== crew || sv.partnerSince === null) return false;
  const b = sv.bond[crew];
  return (today - sv.partnerSince >= cfg.conflictAfter && sv.seenAt[crew + '_rd2'] !== undefined) || (!!b && b.strain >= cfg.conflictStrain);
}

/** 기념일 문: 사귄 날부터 anniversaryEvery 일마다 한 회차. 마지막으로 본 회차보다 뒤면 연다: 못 보고 지나간 회차는 한 번으로 합쳐진다. */
export function annivGate(sv: BondSave, crew: string, today: number, cfg: BondCfg): boolean {
  if (sv.partner !== crew || sv.partnerSince === null || cfg.anniversaryEvery <= 0) return false;
  const since = sv.partnerSince, round = (day: number) => Math.floor((day - since) / cfg.anniversaryEvery), at = sv.seenAt[crew + '_anniv'], n = round(today);
  return n >= 1 && (at === undefined ? 0 : round(at)) < n;
}

/** 관계 이모지 (4.6). 단계 이모지(relEmoji[k])는 받는다. */
export function bondEmoji(sv: BondSave, crew: string, stageEmoji: readonly string[], cfg: BondCfg): string {
  const b = sv.bond[crew], r = sv.route[crew] || 'none';
  if (b && b.strain >= cfg.strainEmoji) return '🤨';
  if (r === 'dating') return '💞';
  if (r === 'friend') return b && b.close >= bestAt(crew, cfg) ? '🤝' : '🙌';
  return stageEmoji[relOfAff(sv.aff[crew] || 0, crew, cfg)] || '';
}

/** 속마음 판: 서운함 ≥ strainMind 이거나 다투는 중이면 strain, 아니면 길(held/dating/friend). 없으면 null (단계 속마음). */
export function mindKey(sv: BondSave, crew: string, cfg: BondCfg): 'strain' | 'held' | 'dating' | 'friend' | null {
  const b = sv.bond[crew], r = sv.route[crew] || 'none';
  if ((b && b.strain >= cfg.strainMind) || isTense(sv, crew, cfg)) return 'strain';
  return r === 'none' ? null : r;
}

/** 특별한 날의 속마음 칸 (crew.<크루>.mindDay). */
export const MIND_DAYS = ['first', 'hold', 'no', 'fight', 'makeup', 'touch', 'ninth'] as const;
export type MindDay = typeof MIND_DAYS[number];
/**
 * 오늘이 그 크루와 특별한 날이면 그 칸: 사귀기로 한 날(first), 대답을 미룬 날(hold), 친구로 정한 날(no), 다툰 밤(fight), 화해한 날(makeup), 처음 안거나 입 맞춘 날(touch), 이야기 9 를 본 날(ninth).
 * 아니면 null (길·서운함 판이나 단계 속마음으로 간다).
 */
export function mindDayKey(sv: BondSave, crew: string, today: number): MindDay | null {
  const r = sv.route[crew] || 'none', saw = (id: string) => sv.seenAt[`${crew}${id}`] === today;
  if (r !== 'none' && sv.routeAt[crew] === today) return r === 'dating' ? 'first' : r === 'held' ? 'hold' : 'no';
  if (saw('_rd4')) return 'makeup';
  if (saw('_rd3')) return 'fight';
  if (saw('_rd6')) return 'touch';
  return saw('9') ? 'ninth' : null;
}

/** 주간 평가 판 (E-14): 서운함 ≥ strainEmoji 이면 strain, 사귀는 중·친구면 그 길. 그 밖에는 null (단계 한 줄). */
export function weeklyKey(sv: BondSave, crew: string, cfg: BondCfg): 'strain' | 'dating' | 'friend' | null {
  const b = sv.bond[crew], r = sv.route[crew] || 'none';
  if (b && b.strain >= cfg.strainEmoji) return 'strain';
  return r === 'dating' || r === 'friend' ? r : null;
}

/** 가장 많이 오른 축 (마감 후 한 줄). 아무것도 안 올랐으면 null. */
export function topAxis(give: readonly number[]): Axis | null {
  let k = -1;
  for (let a = 0; a < 3; a++) if (give[a] > 0 && (k < 0 || give[a] > give[k])) k = a;
  return k < 0 ? null : AXES[k];
}

// ---- 반복 줄이기 --------------------------------------------------------------------------------

/** 한 장면 안의 반복 변주 (A.2 vary): 본 횟수로 판을 고른다. 0 이면 원래 줄. */
export function varyIndex(seen: number, count: number): number {
  return count > 0 ? seen % (count + 1) : 0;
}

/** 목록을 돌려 쓴다 (근무 중 한마디·인사·콜). 문자열 하나면 그대로. */
export function rotate<T>(x: T | readonly T[] | null | undefined, n: number): T | null {
  if (x === null || x === undefined) return null;
  if (!Array.isArray(x)) return x as T;
  return x.length ? x[((n % x.length) + x.length) % x.length] : null;
}

/** 줄 갈래 (A.2 alt): 위에서부터 조건이 맞는 첫 갈래. 없으면 null. */
export function pickAlt<T extends { when?: string }>(alts: readonly T[] | undefined, test: (when: string | undefined) => boolean): T | null {
  if (!Array.isArray(alts)) return null;
  for (const a of alts) if (test(a.when)) return a;
  return null;
}

/** 5 → 6 이관이 쓰는 처음 축 (4.3). aff 는 바꾸지 않는다. 합 = max(0, aff). */
export function migrateBond(crew: string, aff: number, flags: Record<string, unknown>, cfg: BondCfg): BondState {
  const b = blankBond(0), A = Math.floor(Math.max(0, aff));
  const [, r2, r3] = cutsOf(crew, cfg), seg = [[0, Math.min(A, r2), 1], [r2, Math.min(A, r3), 2], [r3, A, 3]];
  let carry: [number, number, number] = [0, 0, 0];
  for (const [lo, hi, k] of seg) {
    const g = hi - lo;
    if (g <= 0) continue;
    const r = splitGain(carry, g, ratioFor(crew, 'talk', k, cfg));
    b.trust += r.give[0]; b.close += r.give[1]; b.heart += r.give[2]; carry = r.carry;
  }
  // 기억 보정: 합은 그대로, 친밀에서 옮기기만 (있는 만큼)
  const toTrust = [...(cfg.migrateTrust[crew] || []), ...cfg.migrateTrustAny].filter(f => flags[f]).length;
  for (let i = 0; i < toTrust && b.close > 0; i++) { b.close--; b.trust++; }
  if (relOfAff(A, crew, cfg) >= 2) {
    const toHeart = (cfg.migrateHeart[crew] || []).filter(f => flags[f]).length + (flags['gift_fav_' + crew] ? 1 : 0);
    for (let i = 0; i < toHeart && b.close > 0; i++) { b.close--; b.heart++; }
  }
  b.carry = [0, 0, 0]; b.base = aff;
  return b;
}

/** 6 판까지의 관계 문턱 (rel1, rel2, rel3, relR). 라이더도 같았다. */
export const OLD_CUTS: readonly [number, number, number, number] = [8, 20, 36, 44];
/**
 * 6 → 7 이관: 문턱이 바뀌어도 관계 단계가 내려가지 않게 호감도를 옛 문턱 사이의 자리 그대로 새 문턱 사이로 옮긴다. relR 을 넘은 몫은 그대로 더한다.
 * @example rescaleAff(20, [25, 60, 140, 160])  // 60
 */
export function rescaleAff(aff: number, cuts: readonly [number, number, number, number], old: readonly [number, number, number, number] = OLD_CUTS): number {
  if (!(aff > 0)) return aff;
  let lo = 0, to = 0;
  for (let i = 0; i < 4; i++) {
    if (aff < old[i]) return Math.floor(to + (aff - lo) * (cuts[i] - to) / (old[i] - lo));
    lo = old[i]; to = cuts[i];
  }
  return to + (aff - lo);
}

/** 6 → 7 이관: 호감도를 옮기며 늘어난 몫 g 를 지금 축의 비율대로 나눠 쌓는다 (답 장면의 축 문턱도 같이 올라서). 축이 비었으면 친밀에. base 도 g 만큼 오른다. */
export function growAxes(b: BondState, g: number): void {
  const n = Math.floor(b.base + g) - Math.floor(b.base), s = b.trust + b.close + b.heart;
  b.base += g;
  if (!(n > 0)) return;
  if (!(s > 0)) { b.close += n; return; }
  const add = AXES.map(k => Math.floor(n * b[k] / s)), rest = n - add[0] - add[1] - add[2], big = AXES.reduce((m, k, i) => (b[k] > b[AXES[m]] ? i : m), 0);
  AXES.forEach((k, i) => { b[k] += add[i] + (i === big ? rest : 0); });
}
/** 친구 길에서 '절친'이 되는 친밀: 라이더는 문턱처럼 relRiderMul 배. */
export function bestAt(crew: string, cfg: Pick<BondCfg, 'friendBest' | 'relRiderMul' | 'riders'>): number { return Math.ceil(cfg.friendBest * (cfg.riders.includes(crew) ? cfg.relRiderMul : 1)); }

/** v6 의 새 필드 (빈 저장, 이관 둘 다). */
export function blankBondSave(aff: Record<string, number>, cfg: BondCfg): Omit<BondSave, 'aff' | 'seen' | 'flags'> {
  const bond: Record<string, BondState> = {}, route: Record<string, Route> = {};
  for (const c of cfg.crewIds) { bond[c] = blankBond(aff[c] || 0); route[c] = 'none'; }
  return { bond, pair: initPairs(cfg), route, routeAt: {}, partner: null, partnerSince: null, flagAt: {}, seenAt: {}, arcSeen: {}, ensSeen: {}, lineSeen: {}, promises: [], reactQ: [] };
}

/** 저장의 v6 필드가 맞는가 (부록 B 검증). 틀린 곳의 이름, 맞으면 null. */
export function validateBondSave(s: Record<string, unknown>, crewIds: readonly string[], strainMax: number, promiseMax = 3): string | null {
  const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
  const int0 = (x: unknown) => Number.isInteger(x) && (x as number) >= 0;
  const numMap = (m: unknown) => isObj(m) && Object.values(m).every(v => typeof v === 'number' && Number.isFinite(v));
  if (!isObj(s.bond)) return 'bond';
  for (const c of crewIds) {
    const b = s.bond[c];
    if (!isObj(b)) return `bond.${c}`;
    for (const k of ['trust', 'close', 'heart', 'together', 'missed', 'strainDay']) if (!int0(b[k])) return `bond.${c}.${k}`;
    if (!int0(b.strain) || (b.strain as number) > strainMax) return `bond.${c}.strain`;
    if (!Array.isArray(b.carry) || b.carry.length !== 3 || !b.carry.every(x => Number.isFinite(x))) return `bond.${c}.carry`;
    if (typeof b.base !== 'number' || !Number.isFinite(b.base)) return `bond.${c}.base`;
  }
  if (!isObj(s.pair)) return 'pair';
  for (const [k, p] of Object.entries(s.pair)) {
    const [a, b] = k.split('|');
    if (!crewIds.includes(a) || !crewIds.includes(b) || a >= b || !isObj(p) || !int0(p.bond) || !int0(p.rival)) return `pair.${k}`;
  }
  if (!isObj(s.route)) return 'route';
  let dating = 0;
  for (const c of crewIds) { const r = s.route[c]; if (!['none', 'held', 'dating', 'friend'].includes(r as string)) return `route.${c}`; if (r === 'dating') dating++; }
  if (dating > 1) return 'route.dating';
  if (s.partner !== null && !(typeof s.partner === 'string' && crewIds.includes(s.partner) && s.route[s.partner] === 'dating')) return 'partner';
  if (s.partner === null && dating) return 'partner';
  if (s.partnerSince !== null && !int0(s.partnerSince)) return 'partnerSince';
  if ((s.partner === null) !== (s.partnerSince === null)) return 'partnerSince';
  for (const k of ['routeAt', 'flagAt', 'seenAt', 'arcSeen', 'ensSeen', 'lineSeen']) if (!numMap(s[k])) return k;
  if (!Array.isArray(s.promises) || s.promises.length > promiseMax || !s.promises.every(p => isObj(p) && typeof p.id === 'string' && typeof p.crew === 'string' && typeof p.keep === 'string' && Number.isFinite(p.due) && Number.isFinite(p.made))) return 'promises';
  if (!Array.isArray(s.reactQ) || s.reactQ.length > 60 || !s.reactQ.every(p => isObj(p) && typeof p.crew === 'string' && typeof p.on === 'string')) return 'reactQ';
  return null;
}
