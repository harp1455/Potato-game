// 저장소: 슬롯, 봉투(버전·체크섬), 직전 판 백업과 복구, 옛 저장 이관, 내보내기·가져오기.
// 브라우저 API 를 직접 쓰지 않는다: 저장소는 StorageLike 로 받는다(게임은 localStorage, 테스트는 메모리).
// 게임 쪽 연결(G.state.save, 안내 띠)은 save.ts 가 한다.
import type { SaveData } from '../core/types';
import { DIFFICULTY_IDS, STATION_IDS } from '../game/growth-types';
import type { ProgressionData } from '../game/growth-types';
import { migrateGrowth } from '../game/progression';
import { OLD_CUTS, blankBondSave, cutsOf, growAxes, migrateBond, rescaleAff, validateBondSave } from '../game/bond';
import type { BondCfg, BondState } from '../game/bond';

/** 저장소 어댑터: localStorage 가 이 모양이다. 세 함수 모두 던질 수 있다(용량 초과, 접근 거부). */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** 저장소에 들어가는 봉투. data 가 state.save 그대로이고, 나머지는 저장소 안에서만 쓴다. */
export interface Envelope {
  /** data 의 스키마 버전. */
  v: number;
  slot: number;
  /** 저장한 시각 (ms). */
  savedAt: number;
  /** v, slot, savedAt, data 의 해시. */
  checksum: string;
  data: SaveData;
}

/** 지금의 스키마 버전. state.save.v 와 같다. */
export const SCHEMA_V = 7;
/** 슬롯 수. 슬롯 번호는 1 부터. */
export const SLOT_COUNT = 3;
/** 옛 저장(봉투 없는 한 칸)의 키와, 이관할 때 원본을 남기는 키. */
export const LEGACY_KEY = 'golden-bun-save-v3';
export const LEGACY_BACKUP_KEY = 'golden-bun-save-v3.migrated';
/** 버전 표시가 없는 옛 저장의 버전. */
export const LEGACY_V = 3;
const META_KEY = 'golden-bun/meta';
const EXPORT_PREFIX = 'GBSAVE1:';
const MAX_IMPORT = 2_000_000; // 가져오기 문자열의 상한 (글자 수)
const NESTED = ['xp', 'rideCount', 'pay', 'wear', 'bought', 'streak', 'review', 'inc', 'weekly', 'bond', 'route', 'pair']; // 안쪽 키까지 빈 저장의 값으로 채우는 칸
const SHIFTS = ['normal', 'short'];
/** 지갑의 상한(원). 24주에 500만 원 남짓이 쌓이므로 넉넉히 잡았다: 이보다 크면 변조된 저장으로 본다. */
export const WALLET_MAX = 1e9;
/** 구역 하나의 숙련 경험치 상한. 마지막 레벨(data/progression.json levelXp)의 백 배쯤. */
export const XP_MAX = 1e7;
const MAX_RANK = 5; // 직급 데이터를 받지 못했을 때의 상한 (data/progression.json 의 ranks 는 여섯)
const OLD_STORY_LEN = 4; // v4 부터 seen 은 긴 이야기만 센다. 그 전 저장은 일상 장면까지 세었다

/** 슬롯의 키. */
export function slotKey(slot: number): string { return `golden-bun/slot/${slot}`; }
/** 슬롯의 직전 판 백업 키. */
export function backupKey(slot: number): string { return `${slotKey(slot)}.bak`; }

/** 실패의 까닭. UI 가 문구를 고른다. */
export type FailReason =
  | 'unavailable' // 저장소가 없다 (사생활 보호 모드, 꺼진 저장소)
  | 'quota'       // 용량 초과
  | 'denied'      // 접근 거부
  | 'verify'      // 쓰고 다시 읽은 것이 다르다
  | 'invalid'     // 내용이 형식에 맞지 않는다
  | 'format'      // 봉투가 아니다 (JSON 이 아니거나 필드가 없다)
  | 'checksum'    // 체크섬이 다르다
  | 'newer'       // 이 판보다 새 버전의 저장이다
  | 'slot'        // 없는 슬롯 번호
  | 'empty'       // 내보낼 것이 없다
  | 'conflict'    // 슬롯을 연 뒤에 다른 탭(창)이 그 슬롯에 썼다: 덮어쓰지 않는다
  | 'unknown';

/** stamp 는 쓴 뒤 그 슬롯의 판 표시(stampOf). 다음 쓰기의 expect 로 넘긴다. */
export type WriteResult = { ok: true; savedAt: number; changed: boolean; stamp: string | null } | { ok: false; reason: FailReason; detail?: string };
export type ReadResult =
  | { status: 'empty' }
  /** recovered: 본 판이 깨져 직전 판 백업을 돌려준다. lost 는 본 판이 깨진 까닭. */
  | { status: 'ok' | 'recovered'; data: SaveData; savedAt: number; lost?: FailReason }
  | { status: 'corrupt'; reason: FailReason };
export type ParseResult = { ok: true; data: SaveData; savedAt: number; from: number } | { ok: false; reason: FailReason; detail?: string };
export type ExportResult = { ok: true; text: string } | { ok: false; reason: FailReason };
export type LegacyResult = { status: 'none' | 'invalid' | 'noslot' } | { status: 'migrated'; slot: number } | { status: 'failed'; reason: FailReason };

/** 슬롯 한 칸의 요약 (슬롯 화면의 카드). */
export interface SlotInfo {
  slot: number;
  state: 'empty' | 'ok' | 'recovered' | 'corrupt';
  reason?: FailReason;
  name?: string;
  week?: number;
  day?: number;
  aff?: Record<string, number>;
  savedAt?: number;
}

/** 버전 v 의 내용을 v + 1 로 바꾼다. */
export type Migration = (old: SaveData, ctx: MigrationContext) => SaveData;
/** 이관이 받는 것: 크루, 한 주의 영업일, 라이더, 직급·숙련 데이터(없으면 4 → 5 를 할 수 없다). */
export interface MigrationContext { crewIds: string[]; weekDays: number; riders: string[]; progression: ProgressionData | null; bonds?: BondCfg | null }

/** 기본 마이그레이션 체인. migrations[v] 가 v → v + 1. */
export const MIGRATIONS: Record<number, Migration> = {
  // 3 → 4: seen 을 긴 이야기 수(4)로 자르고, 하던 사람은 연습을 다시 시키지 않는다
  3: (s, { crewIds }) => {
    const seen = isObj(s.seen) ? s.seen : (s.seen = {});
    for (const id of crewIds) seen[id] = Math.min(typeof seen[id] === 'number' ? seen[id] : 0, OLD_STORY_LEN);
    if (!isObj(s.flags)) s.flags = {};
    s.flags.tut_done = true;
    return s;
  },
  // 4 → 5: 성장 필드. 끝낸 근무일만큼 직급·경험치·지갑을 인정한다 (설계 4.10). 나머지 새 칸은 빈 저장의 값으로 채워진다.
  // 첫 브리핑 전의 안내(v5_hello)는 세우지 않은 채로 둔다: 그 장면이 한 번 나오고 세운다
  4: (s, ctx) => {
    if (!ctx.progression) throw new Error('progression');
    const int = (x: unknown) => (Number.isInteger(x) && (x as number) >= 1 ? (x as number) : 1);
    const g: Record<string, unknown> = migrateGrowth({ name: typeof s.name === 'string' ? s.name : '', week: int(s.week), day: int(s.day), total: fin(s.total) ? s.total : 0 }, ctx.weekDays, ctx.riders, ctx.progression);
    for (const k of Object.keys(g)) if (s[k] === undefined) s[k] = g[k];
    if (!isObj(s.flags)) s.flags = {};
    s.flags.v5_migrated = true; // 첫 브리핑 전에 v5hello 장면을 한 번 보여 준다 (narrative/vn.ts goMorning)
    return s;
  },
  // 5 → 6: 관계 축 (design/gdd/relationships.md 4.3, 부록 B). aff·seen·flags·daily·before·weekend·dates 는 읽기만 한다.
  // 축의 합 = aff (음수·소수는 정수 몫만), 기억 보정은 친밀에서 신뢰·설렘으로 옮기기만. 이미 있는 표시의 날짜는 0(오래전).
  // 이야기 9 를 본 크루는 이관한 날을 본 날로 친다: 답 장면까지 그날부터 ansDelay 근무일 (E-01).
  5: (s, ctx) => {
    const cfg = ctx.bonds;
    if (!cfg) throw new Error('bonds');
    const aff: Record<string, number> = isObj(s.aff) ? s.aff : {}, flags: Record<string, unknown> = isObj(s.flags) ? s.flags : (s.flags = {});
    const seen: Record<string, unknown> = isObj(s.seen) ? s.seen : {};
    const ids = ctx.crewIds, int = (x: unknown) => (Number.isInteger(x) && (x as number) >= 1 ? (x as number) : 1);
    const today = (int(s.week) - 1) * ctx.weekDays + int(s.day);
    const add = blankBondSave(aff, { ...cfg, crewIds: ids });
    const old = { ...cfg, rel1: OLD_CUTS[0], rel2: OLD_CUTS[1], rel3: OLD_CUTS[2], relR: OLD_CUTS[3], relRiderMul: 1 }; // 축은 그때의 문턱으로 나눈다 (새 문턱은 6 → 7 이 옮긴다)
    for (const c of ids) add.bond[c] = migrateBond(c, fin(aff[c]) ? aff[c] : 0, flags, old);
    for (const f of Object.keys(flags)) if (flags[f]) add.flagAt[f] = 0;
    for (const c of ids) if (typeof seen[c] === 'number' && (seen[c] as number) >= 9) add.seenAt[c + '9'] = today;
    for (const k of Object.keys(add) as (keyof typeof add)[]) if (s[k] === undefined) s[k] = add[k];
    flags.v6_migrated = true; // 첫 브리핑 전에 짧은 안내(STORY.arcUi.v6hello)를 한 번 (작성 대기면 건너뛴다)
    return s;
  },
  // 6 → 7: 관계 문턱이 올랐다 (8·20·36 → data/config.json). 단계와 답 장면의 자리가 내려가지 않게 호감도를 옮기고, 늘어난 몫은 지금 축(신뢰·친밀·설렘)의 비율대로 쌓는다. 길은 그대로.
  6: (s, ctx) => {
    const cfg = ctx.bonds;
    if (!cfg) throw new Error('bonds');
    const aff: Record<string, unknown> = isObj(s.aff) ? s.aff : {}, bond: Record<string, unknown> = isObj(s.bond) ? s.bond : {};
    for (const c of ctx.crewIds) {
      const a = aff[c], b = bond[c];
      if (!fin(a)) continue;
      const to = rescaleAff(a, cutsOf(c, cfg));
      aff[c] = to;
      if (isObj(b) && fin(b.base) && fin(b.trust) && fin(b.close) && fin(b.heart)) growAxes(b as unknown as BondState, to - a); // 아직 축에 안 나눈 몫(aff − base)은 그대로 남긴다
    }
    return s;
  },
};

export interface StoreOptions {
  /** null 이면 저장소 없음: 읽기는 빈 슬롯, 쓰기는 'unavailable'. */
  storage: StorageLike | null;
  crewIds: string[];
  /** 빈 저장을 만든다 (없는 필드를 채우는 기준). */
  blank(name: string): SaveData;
  now?: () => number;
  /** 하루 번호의 상한 (한 주의 영업일 + 1: 주간 평가를 기다리는 날). */
  maxDay?: number | (() => number);
  schemaV?: number;
  migrations?: Record<number, Migration>;
  /** 한 주의 영업일 (4 → 5 이관이 끝낸 근무일을 센다). */
  weekDays?: number | (() => number);
  /** 라이더의 id (4 → 5 이관이 같이 뛴 날 수를 나눈다). */
  riders?: string[];
  /** 직급·숙련 데이터 (data/progression.json). 저장소는 data/ 를 직접 읽지 않는다: 없으면 v4 이하의 저장은 'invalid' 다. */
  progression?: ProgressionData | null;
  /** 관계 엔진 설정 (game/bond.ts). 없으면 v5 이하의 저장은 'invalid' 이고 v6 필드 검증의 서운함 상한은 10. */
  bonds?: BondCfg | null | (() => BondCfg);
}

function isObj(x: unknown): x is Record<string, unknown> { return typeof x === 'object' && x !== null && !Array.isArray(x); }
function fin(x: unknown): x is number { return typeof x === 'number' && Number.isFinite(x); }

/** 키 순서와 무관한 JSON: 체크섬의 입력. */
export function stable(x: unknown): string {
  if (Array.isArray(x)) return '[' + x.map(v => stable(v === undefined ? null : v)).join(',') + ']';
  if (isObj(x)) return '{' + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(x[k])).join(',') + '}';
  return JSON.stringify(x === undefined ? null : x);
}

/** 문자열의 53비트 해시(cyrb53)를 16진수로. 깨짐을 잡는 용도이고, 조작을 막지는 못한다. */
export function hash(s: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

/** 슬롯 본 판의 판 표시: 저장된 문자열의 해시. 비었으면 null. 다른 탭이 그 사이에 썼는지 가리는 데 쓴다. */
export function stampOf(raw: string | null): string | null { return raw === null ? null : hash(raw); }

/** 봉투의 체크섬. */
export function checksumOf(v: number, slot: number, savedAt: number, data: unknown): string {
  return hash(stable({ v, slot, savedAt, data }));
}

function toBase64(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function fromBase64(b: string): string {
  const bin = atob(b);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

function failOf(e: unknown): FailReason {
  const x = e as { name?: string; code?: number } | null;
  const name = (x && x.name) || '', code = x && x.code;
  if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || code === 22 || code === 1014) return 'quota';
  if (name === 'SecurityError' || name === 'NotAllowedError' || code === 18) return 'denied';
  return 'unknown';
}

/** 저장소 하나를 다루는 창구를 만든다. */
export function createSaveStore(opt: StoreOptions) {
  const st = opt.storage, crewIds = opt.crewIds, now = opt.now || (() => Date.now());
  const schemaV = opt.schemaV ?? SCHEMA_V, migrations = opt.migrations || MIGRATIONS;
  const maxDay = () => (typeof opt.maxDay === 'function' ? opt.maxDay() : opt.maxDay ?? 6);
  const weekDays = () => (typeof opt.weekDays === 'function' ? opt.weekDays() : opt.weekDays ?? maxDay() - 1);
  const maxRank = opt.progression ? opt.progression.ranks.length - 1 : MAX_RANK;
  const bonds = (): BondCfg | null => (typeof opt.bonds === 'function' ? opt.bonds() : opt.bonds || null);
  const okSlot = (slot: number) => Number.isInteger(slot) && slot >= 1 && slot <= SLOT_COUNT;

  const get = (key: string): string | null => { if (!st) return null; try { return st.getItem(key); } catch (e) { return null; } };
  const put = (key: string, value: string): FailReason | null => {
    if (!st) return 'unavailable';
    try { st.setItem(key, value); return null; } catch (e) { return failOf(e); }
  };
  const del = (key: string): FailReason | null => {
    if (!st) return 'unavailable';
    try { st.removeItem(key); return null; } catch (e) { return failOf(e); }
  };

  /** 없는 필드를 기본값으로 채운다. lenient(옛 저장)면 숫자가 아닌 크루 값을 0 으로 바꾼다: 옛 불러오기가 그랬다. */
  function fill(s: SaveData, lenient: boolean): SaveData {
    const base = opt.blank(typeof s.name === 'string' ? s.name : '');
    for (const k in base) if (s[k] === undefined) s[k] = base[k];
    for (const k of ['aff', 'count', 'seen']) {
      if (!isObj(s[k])) continue;
      for (const id of crewIds) if (s[k][id] === undefined || (lenient && typeof s[k][id] !== 'number')) s[k][id] = 0;
    }
    // 안쪽 키까지 채우는 칸 (v5 의 성장 필드: 나중에 구역이나 라이더가 늘어도 옛 저장이 읽힌다)
    for (const k of NESTED) {
      const b = base[k], m = s[k];
      if (!isObj(b) || !isObj(m)) continue;
      for (const id in b) if (m[id] === undefined) m[id] = b[id];
    }
    return s;
  }

  /** v5 의 성장 필드 검증 (설계 5절: 범위를 벗어난 저장은 거른다). */
  function validateGrowth(s: Record<string, unknown>): string | null {
    const num0 = (x: unknown) => fin(x) && x >= 0;
    const numMap = (m: unknown) => isObj(m) && Object.values(m).every(fin);
    const strMap = (m: unknown) => isObj(m) && Object.values(m).every(v => typeof v === 'string');
    if (!DIFFICULTY_IDS.includes(s.diff as never)) return 'diff';
    if (!Number.isInteger(s.seedBase)) return 'seedBase';
    if (!Number.isInteger(s.rank) || (s.rank as number) < 0 || (s.rank as number) > maxRank) return 'rank';
    for (const k of ['workPts', 'workDays', 'wallet', 'earned']) if (!num0(s[k])) return k;
    if (!Number.isInteger(s.wallet) || (s.wallet as number) > WALLET_MAX) return 'wallet'; // 지갑은 원 단위 정수
    if (!isObj(s.xp)) return 'xp';
    for (const st of STATION_IDS) if (!num0(s.xp[st]) || (s.xp[st] as number) > XP_MAX) return `xp.${st}`;
    if (!isObj(s.pay)) return 'pay';
    for (const k of ['base', 'grade', 'tips', 'extra', 'days']) if (!fin(s.pay[k])) return `pay.${k}`;
    for (const k of ['owned', 'giftWeek', 'rideCount', 'goalsDone']) if (!numMap(s[k])) return k;
    if (!isObj(s.gifts) || !Object.values(s.gifts).every(numMap)) return 'gifts';
    if (!strMap(s.giftPending)) return 'giftPending';
    if (!isObj(s.wear) || !['tag', 'phrase', 'magnet'].every(k => typeof (s.wear as Record<string, unknown>)[k] === 'string')) return 'wear';
    if (!isObj(s.bought) || !['snackDay', 'shareWeek', 'treatWeek'].every(k => fin((s.bought as Record<string, unknown>)[k]))) return 'bought';
    if (!isObj(s.streak) || typeof s.streak.partner !== 'string' || !num0(s.streak.n)) return 'streak';
    if (!isObj(s.review) || !num0(s.review.fails)) return 'review';
    const inc = s.inc;
    if (!isObj(inc)) return 'inc';
    if (!Array.isArray(inc.log) || inc.log.length > 60 || !inc.log.every(e => isObj(e) && typeof e.id === 'string' && fin(e.day) && (e.choice === null || typeof e.choice === 'string'))) return 'inc.log';
    for (const k of ['last', 'lastCat', 'count']) if (!numMap(inc[k])) return `inc.${k}`;
    if (!num0(inc.streak) || !num0(inc.quiet)) return 'inc.streak';
    if (!Array.isArray(inc.queue) || !inc.queue.every(e => isObj(e) && typeof e.id === 'string' && fin(e.day) && (e.param === undefined || strMap(e.param)))) return 'inc.queue';
    const t = s.today;
    if (t !== null) {
      if (!isObj(t) || !Number.isInteger(t.day)) return 'today';
      if (!Array.isArray(t.goals) || t.goals.some(g => typeof g !== 'string')) return 'today.goals';
      if (!strMap(t.param) || !fin(t.at) || !SHIFTS.includes(t.len as string)) return 'today';
      for (const k of ['incident', 'choice', 'goal', 'promo', 'rider']) if (t[k] !== null && typeof t[k] !== 'string') return `today.${k}`;
      if (t.rider !== null && opt.riders && opt.riders.length && !opt.riders.includes(t.rider as string)) return 'today.rider'; // 없는 라이더면 파트너를 고를 때 멈춘다
    }
    const w = s.weekly;
    if (!isObj(w) || !(w.focus === null || typeof w.focus === 'string') || typeof w.launch !== 'boolean' || !num0(w.targetSold) || !num0(w.riderSwaps) || (w.diffDays !== undefined && !(isObj(w.diffDays) && Object.values(w.diffDays).every(num0)))) return 'weekly';
    if (s.lastGoal !== null && typeof s.lastGoal !== 'string') return 'lastGoal';
    if (!SHIFTS.includes(s.lastLen as string)) return 'lastLen';
    const b = bonds();
    return validateBondSave(s, crewIds, b ? b.strainMax : 10, b ? b.promiseMax : 3); // v6 관계 필드 (부록 B)
  }

  /** 형식 검증: 틀린 곳의 이름을 돌려준다. 맞으면 null. */
  function validate(s: unknown): string | null {
    if (!isObj(s)) return 'data';
    if (s.v !== schemaV) return 'v';
    if (typeof s.name !== 'string' || s.name.length > 32) return 'name';
    if (!Number.isInteger(s.week) || (s.week as number) < 1) return 'week';
    if (!Number.isInteger(s.day) || (s.day as number) < 1 || (s.day as number) > maxDay()) return 'day';
    for (const k of ['aff', 'count', 'seen']) {
      const m = s[k];
      if (!isObj(m)) return k;
      for (const id of crewIds) if (!fin(m[id])) return `${k}.${id}`;
      if (k !== 'aff') for (const id of crewIds) if ((m[id] as number) < 0) return `${k}.${id}`;
    }
    for (const k of ['dates', 'flags']) if (!isObj(s[k])) return k;
    for (const k of ['daily', 'before', 'weekend']) {
      const m = s[k];
      if (!isObj(m)) return k;
      for (const id in m) if (!fin(m[id])) return `${k}.${id}`;
    }
    if (!Array.isArray(s.grades) || s.grades.some(g => typeof g !== 'string')) return 'grades';
    const c = s.closing, crew = (x: unknown) => x === null || crewIds.includes(x as string); // 정산은 끝났고 퇴근 후가 남은 날
    if (c !== null && c !== undefined) {
      if (!isObj(c) || !Number.isInteger(c.day) || typeof c.grade !== 'string' || !SHIFTS.includes(c.len as string) || !crew(c.partner) || !crew(c.rider)) return 'closing';
      const q = c.request;
      if (q !== undefined && q !== null && !(isObj(q) && crewIds.includes(q.id as string) && typeof q.type === 'string')) return 'closing.request';
    }
    for (const k of ['sales', 'total', 'stamina']) if (!fin(s[k])) return k;
    return validateGrowth(s);
  }

  /** from 버전의 내용을 지금 버전으로 올리고, 빈 칸을 채우고, 검증한다. */
  function upgrade(raw: unknown, from: number, lenient: boolean): { ok: true; data: SaveData } | { ok: false; reason: FailReason; detail?: string } {
    if (!isObj(raw)) return { ok: false, reason: 'invalid', detail: 'data' };
    if (!Number.isInteger(from)) return { ok: false, reason: 'format', detail: 'v' };
    if (from > schemaV) return { ok: false, reason: 'newer' };
    let s = raw as SaveData;
    try {
      for (let v = from; v < schemaV; v++) {
        const m = migrations[v];
        if (!m) return { ok: false, reason: 'invalid', detail: `migration ${v}` };
        s = m(s, { crewIds, weekDays: weekDays(), riders: opt.riders || [], progression: opt.progression || null, bonds: bonds() });
        if (!isObj(s)) return { ok: false, reason: 'invalid', detail: `migration ${v}` };
      }
      s.v = schemaV;
      s = fill(s, lenient);
    } catch (e) { return { ok: false, reason: 'invalid', detail: String(e) }; }
    const bad = validate(s);
    return bad ? { ok: false, reason: 'invalid', detail: bad } : { ok: true, data: s };
  }

  /** 봉투 문자열을 읽는다: 형식, 체크섬, 버전 올리기, 검증. */
  function parse(raw: string): ParseResult {
    let env: unknown;
    try { env = JSON.parse(raw); } catch (e) { return { ok: false, reason: 'format' }; }
    if (!isObj(env) || !Number.isInteger(env.v) || !fin(env.slot) || !fin(env.savedAt) || typeof env.checksum !== 'string' || !isObj(env.data)) return { ok: false, reason: 'format' };
    if (checksumOf(env.v as number, env.slot, env.savedAt, env.data) !== env.checksum) return { ok: false, reason: 'checksum' };
    const up = upgrade(env.data, env.v as number, false);
    return up.ok ? { ok: true, data: up.data, savedAt: env.savedAt, from: env.v as number } : up;
  }

  function seal(slot: number, data: SaveData, savedAt: number): string {
    const env: Envelope = { v: schemaV, slot, savedAt, checksum: checksumOf(schemaV, slot, savedAt, data), data };
    return JSON.stringify(env);
  }

  /** 슬롯을 읽는다. 본 판이 깨졌으면 직전 판 백업으로 되돌리고 'recovered' 를 돌려준다. */
  function read(slot: number): ReadResult {
    if (!okSlot(slot)) return { status: 'corrupt', reason: 'slot' };
    const raw = get(slotKey(slot)), bak = get(backupKey(slot));
    const main = raw === null ? null : parse(raw);
    if (main && main.ok) return { status: 'ok', data: main.data, savedAt: main.savedAt };
    // 새 버전의 저장은 깨진 것이 아니다: 백업으로 덮지 않는다
    if (main && main.reason === 'newer') return { status: 'corrupt', reason: 'newer' };
    const back = bak === null ? null : parse(bak);
    if (back && back.ok) {
      put(slotKey(slot), bak as string); // 본 판을 되돌려 놓는다. 못 써도 읽은 것은 돌려준다
      return { status: 'recovered', data: back.data, savedAt: back.savedAt, lost: main ? main.reason : 'empty' };
    }
    if (!main) return back ? { status: 'corrupt', reason: back.reason } : { status: 'empty' };
    return { status: 'corrupt', reason: main.reason };
  }

  /** 슬롯 본 판의 판 표시 (stampOf). 읽을 수 없으면 null. */
  function stamp(slot: number): string | null { return okSlot(slot) ? stampOf(get(slotKey(slot))) : null; }

  /**
   * 슬롯에 쓴다: 지금 것을 백업으로 옮기고, 새 것을 쓰고, 다시 읽어 확인한다. 실패하면 지금 것을 되돌린다.
   * expect 를 주면 본 판의 판 표시가 그것과 같을 때만 쓴다. 다르면 다른 탭이 그 사이에 쓴 것이라 'conflict' 로 멈춘다(본 판·백업 모두 그대로).
   */
  function write(slot: number, data: SaveData, expect?: string | null): WriteResult {
    if (!okSlot(slot)) return { ok: false, reason: 'slot' };
    if (!st) return { ok: false, reason: 'unavailable' };
    let copy: SaveData;
    try { copy = JSON.parse(JSON.stringify(data)); } catch (e) { return { ok: false, reason: 'invalid', detail: String(e) }; }
    const bad = validate(copy);
    if (bad) return { ok: false, reason: 'invalid', detail: bad };
    const key = slotKey(slot);
    let cur: string | null;
    try { cur = st.getItem(key); } catch (e) { return { ok: false, reason: failOf(e) === 'unknown' ? 'unavailable' : failOf(e) }; }
    if (expect !== undefined && stampOf(cur) !== expect) return { ok: false, reason: 'conflict' };
    const curOk = cur === null ? null : parse(cur);
    // 내용이 그대로면 쓰지 않는다: 같은 것을 두 번 써서 직전 판 백업을 밀어내지 않게
    if (curOk && curOk.ok && curOk.from === schemaV && stable(curOk.data) === stable(copy)) return { ok: true, savedAt: curOk.savedAt, changed: false, stamp: stampOf(cur) };
    if (cur !== null && curOk && curOk.ok) put(backupKey(slot), cur); // 깨진 본 판으로 좋은 백업을 덮지 않는다. 백업을 못 써도 본 판은 쓴다
    const savedAt = now(), raw = seal(slot, copy, savedAt);
    const err = put(key, raw);
    const back = get(key);
    if (err || back !== raw) {
      if (cur !== null && back !== cur) put(key, cur); // 되돌리기
      return { ok: false, reason: err || 'verify' };
    }
    return { ok: true, savedAt, changed: true, stamp: stampOf(raw) };
  }

  /** 슬롯을 비운다 (본 판과 백업 모두). */
  function remove(slot: number): WriteResult {
    if (!okSlot(slot)) return { ok: false, reason: 'slot' };
    const err = del(slotKey(slot)) || del(backupKey(slot));
    return err ? { ok: false, reason: err } : { ok: true, savedAt: now(), changed: true, stamp: null };
  }

  /** 세 슬롯의 요약. */
  function list(): SlotInfo[] {
    const out: SlotInfo[] = [];
    for (let slot = 1; slot <= SLOT_COUNT; slot++) {
      const r = read(slot);
      if (r.status === 'empty') out.push({ slot, state: 'empty' });
      else if (r.status === 'corrupt') out.push({ slot, state: 'corrupt', reason: r.reason });
      else out.push({ slot, state: r.status, name: r.data.name, week: r.data.week, day: r.data.day, aff: { ...r.data.aff }, savedAt: r.savedAt });
    }
    return out;
  }

  /** 슬롯을 문자열로 내보낸다 (봉투 JSON 의 base64). */
  function exportSlot(slot: number): ExportResult {
    const r = read(slot);
    if (r.status === 'empty') return { ok: false, reason: 'empty' };
    if (r.status === 'corrupt') return { ok: false, reason: r.reason };
    return { ok: true, text: EXPORT_PREFIX + toBase64(seal(slot, r.data, r.savedAt)) };
  }

  /** 내보낸 문자열을 읽어 본다 (쓰지 않는다). 저장소에서 읽을 때와 같은 검증과 버전 올리기를 거친다. */
  function importText(text: string): ParseResult {
    if (typeof text !== 'string' || text.length > MAX_IMPORT) return { ok: false, reason: 'format' };
    let t = text.replace(/\s+/g, '');
    if (!t) return { ok: false, reason: 'format' };
    if (t.startsWith(EXPORT_PREFIX)) t = t.slice(EXPORT_PREFIX.length);
    let json: string;
    try { json = fromBase64(t); } catch (e) { return { ok: false, reason: 'format' }; }
    return parse(json);
  }

  /** 내보낸 문자열을 슬롯에 넣는다. 그 슬롯에 있던 것은 직전 판 백업으로 남는다. */
  function importSlot(slot: number, text: string): WriteResult {
    const r = importText(text);
    return r.ok ? write(slot, r.data) : { ok: false, reason: r.reason, detail: r.detail };
  }

  /** 옛 저장(봉투 없는 한 칸)을 빈 슬롯으로 옮긴다(슬롯 1 부터). 원본은 백업 키에 남긴다. */
  function migrateLegacy(): LegacyResult {
    const raw = get(LEGACY_KEY);
    if (raw === null) return { status: 'none' };
    if (get(LEGACY_BACKUP_KEY) !== raw) { // 원본부터 남긴다. 못 남기면 옮기지 않는다
      const err = put(LEGACY_BACKUP_KEY, raw);
      if (err) return { status: 'failed', reason: err };
    }
    let old: unknown = null;
    try { old = JSON.parse(raw); } catch (e) { /* 아래에서 거른다 */ }
    const up = isObj(old) && old.week ? upgrade(old, typeof old.v === 'number' && old.v > LEGACY_V ? old.v : LEGACY_V, true) : null;
    if (!up || !up.ok) { del(LEGACY_KEY); return { status: 'invalid' }; } // 읽을 수 없는 옛 저장: 원본은 백업 키에 있다
    let slot = 0;
    for (let i = 1; i <= SLOT_COUNT && !slot; i++) if (read(i).status === 'empty') slot = i;
    if (!slot) return { status: 'noslot' };
    const w = write(slot, up.data);
    if (!w.ok) return { status: 'failed', reason: w.reason };
    del(LEGACY_KEY);
    setActive(slot);
    return { status: 'migrated', slot };
  }

  /** 마지막으로 쓴 슬롯 (이어하기의 기본). 기록이 없으면 0. */
  function getActive(): number {
    try { const m = JSON.parse(get(META_KEY) || 'null'); return isObj(m) && okSlot(m.active as number) ? (m.active as number) : 0; } catch (e) { return 0; }
  }
  function setActive(slot: number): void { if (okSlot(slot)) put(META_KEY, JSON.stringify({ active: slot })); }

  return { read, write, stamp, remove, list, exportSlot, importText, importSlot, migrateLegacy, getActive, setActive, validate, parse };
}

/** createSaveStore 가 만드는 창구. */
export type SaveStore = ReturnType<typeof createSaveStore>;
