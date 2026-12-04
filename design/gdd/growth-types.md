# 3단계 타입 초안: 저장 v5 와 순수 함수

구현 담당이 그대로 옮길 수 있게 적은 초안입니다. 규칙의 뜻은 `growth-and-incidents.md`, 값은 `data/*.json`.
전부 `src/game/` 의 순수 함수입니다: 브라우저 API, `G`, `tune`, `STORY`, `rng()` 를 읽지 않고 인자로만 받습니다. 인자를 고치지 않고 새 값을 돌려줍니다.

## 1. 공통 타입 (`src/game/growth-types.ts` 로 두거나 각 파일에 나눠도 됨)

```ts
export type DifficultyId = 'normal' | 'hard' | 'expert';
export type StationId = 'assemble' | 'grill' | 'fry' | 'drink' | 'cone' | 'service' | 'delivery';
export type ShiftLen = 'normal' | 'short';
export type UnlockId = 'shiftLength' | 'promoMenu' | 'riderSay' | 'tasteSay' | 'repairSign' | 'weekFocus';
export type FocusId = 'sales' | 'training' | 'friendly';
export type XpMap = Record<StationId, number>;

/** data/progression.json */
export interface RankDef { id: string; name: string; wage: number; need: { workPts: number; gradeAvg: number; mastery: number } | null; unlock: UnlockId[] }
export interface PerkDef { level: number; id: string; name: string; desc: string; uses?: number; queue?: number; [k: string]: unknown }
export interface ShiftDef { name: string; hours: number; lenMul: number; workPts: number; staminaCostAdd: number }
export interface ProgressionData {
  stations: { id: StationId; name: string }[];
  ranks: RankDef[];
  gradePoints: Record<string, number>;
  review: { reliefAfterFails: number; reliefStep: number; reliefMax: number };
  promotionBonus: number[];
  shift: Record<ShiftLen, ShiftDef>;
  pay: { gradeBonus: Record<string, number>; tipShare: number; levelUpBonus: number; overflowXpPer: number; overflowPay: number; startWallet: number };
  promo: { weightMul: number; tipPerItem: number; xpPerItem: number; items: string[] };
  weekFocus: Record<FocusId, { name: string; desc: string; tipShareAdd?: number; xpMul?: number; incidentWeightMul?: Record<string, number> }>;
  mastery: { maxLevel: number; levelXp: number[]; xp: Record<StationId, Record<string, number>>; watchRate: number; synergyMul: number; soloMul: number; perks: Record<StationId, PerkDef[]> };
  goals: { offer: number; fromDay: number; list: GoalDef[] };
  migrateV4: { xpPerDay: number; walletPerDay: number; walletCap: number };
}

/** data/difficulty.json 의 한 단계 */
export interface DifficultyDef { name: string; desc: string; spawnMul: number; patienceMul: number; complexMul: number; deliveryMul: number; customMul: number; coneSpeedMul: number; gradeShift: number; wageMul: number; xpMul: number }
export interface DifficultyData { default: DifficultyId; order: DifficultyId[]; levels: Record<DifficultyId, DifficultyDef>; complexKeys: string[]; gradeCap: Record<string, number>; chanceCap: Record<string, number> }

/** 그날 한정 수정자 (data/incidents.json 의 mods, 선택지의 mod) */
export type Mod =
  | { type: 'stationDown'; station: 'grill' | 'fry' | 'drink' | 'cone'; until: 'repair' }
  | { type: 'spawnMul' | 'deliveryRateMul' | 'xpMul'; mul: number }
  | { type: 'orderWeight'; keys: string[]; mul: number }
  | { type: 'tipPerItem'; item: string; add: number }
  | { type: 'deliveryTip'; add: number }
  | { type: 'helpStart'; value: number }
  | { type: 'wasteForgive'; n: number }
  | { type: 'chatExtra'; n: number }
  | { type: 'absent'; who: string }            // 굴린 뒤에는 크루 id
  | { type: 'noPartner' }
  | { type: 'partnerAway'; sec: number }
  | { type: 'forceCustom'; untilSec?: number }
  | { type: 'bigOrder'; tickets: number; itemsEach: number; patienceMul: number; at: 'afterPeak1'; tipEach: number; noClaim: boolean }
  | { type: 'inspection'; passGrade: string; pay: number; flagPass: string }
  | { type: 'weeklyTarget'; item: string; n: number; pay: number };

/** 선택지나 사건이 남기는 결과. shop/day.ts · narrative/vn.ts 가 받아서 상태에 적용한다 */
export type Effect =
  | { aff: { who: string; n: number } }        // who: 'partner' | 'rider' | 'cast' | 'all' | 크루 id
  | { xp: { station: StationId; n: number } }
  | { wallet: number } | { walletTip: number } | { payExtra: number } | { stamina: number }
  | { flag: string } | { flagCount: string }
  | { repair: 'self' | 'partner' | 'tech' } | { partnerBusy: true }
  | { mod: Mod } | { fillShelves: true } | { chatNow: true };

export interface IncidentWhen { minDay?: number; minWeek?: number; weekdays?: number[]; minRank?: number; open?: string[]; season?: boolean; rider?: string[]; flags?: string[]; notFlags?: string[]; after?: { id: string; minDays?: number; maxDays?: number }; count?: { id: string; max: number } }
export interface IncidentChoice { id: string; need?: { partner?: boolean; unlock?: UnlockId; noUnlock?: UnlockId; gear?: string; wallet?: number; open?: string }; pick?: 'cast'; effects: unknown[] }
export interface IncidentDef {
  id: string; category: string; timing: 'brief' | 'week' | 'shift' | 'after' | 'scene';
  weight: number; cooldownDays: number; when: IncidentWhen; announce?: boolean;
  shiftAt?: [number, number]; fromStart?: Mod[]; mods: Mod[]; choices: IncidentChoice[];
  chain?: { id: string; inDays: [number, number]; ifCountAtLeast?: number; param?: Record<string, string> }[];
  first?: { week: number; day: number }; forceIfFlag?: string; clearFlag?: string;
  cast?: { fixed: string[]; extra: number }; auto?: unknown[]; reactions: string[];
}
export interface IncidentRules { startDay: number; baseChance: number; afterIncidentChance: number; maxStreakDays: number; pityDays: number; sameCategoryGapDays: number; shiftCalmOnly: boolean; shortShiftAt: [number, number] }

export interface GoalDef { id: string; name: string; stat: string; n?: number; nShort?: number; max?: number; base?: number; perWeek?: number; cap?: number; shortMul?: number; when?: { open?: string; unlock?: UnlockId }; reward: { wallet?: number; xp?: { station: StationId; n: number }; aff?: { who: 'partner'; n: number } } }
```

## 2. SaveData v5 에 더하는 필드 (`src/core/types.ts`)

기존 필드는 이름도 뜻도 그대로 둡니다. `week` 는 이미 숫자라서 주간 상태는 `weekly` 입니다.

```ts
export interface SaveData {
  // … v4 의 필드 전부 …
  /** 난이도. 설정에서 바꾸면 바로 바뀌고, 영업은 startDay 때 읽은 값(d.diff)으로 간다. */
  diff: DifficultyId;
  /** 사건·목표용 시드의 바탕 (32비트 정수). 새 게임 때 한 번 정한다. */
  seedBase: number;
  /** 직급 0~5 (data/progression.json 의 ranks 순서). */
  rank: number;
  /** 누적 근무 점수 (보통 10, 짧게 6). */
  workPts: number;
  /** 누적 근무일 (표시용, 길이와 무관하게 하루에 1). */
  workDays: number;
  /** 구역 → 누적 경험치. */
  xp: XpMap;
  /** 지갑 (원, 0 이상의 정수). 가게 매출(sales, total)과 별개. */
  wallet: number;
  /** 이번 주에 쌓인 급여. 주간 평가 때 지갑으로 옮기고 비운다. */
  pay: { base: number; grade: number; tips: number; extra: number; days: number };
  /** 지금까지 받은 주급의 합 (표시용). */
  earned: number;
  /** 산 것: 장비·꾸미기·큰 목표 id → 1, 비상금 통장은 횟수. */
  owned: Record<string, number>;
  /** 달고 있는 꾸미기 (data/shop.json 의 id). */
  wear: { tag: string; phrase: string; magnet: string };
  /** 받은 선물의 기억: 크루 → 선물 id → 횟수. (4단계 서사가 읽는다) */
  gifts: Record<string, Record<string, number>>;
  /** 사 두고 아직 못 건넨 선물: 크루 → 선물 id. */
  giftPending: Record<string, string>;
  /** 크루 → 마지막으로 선물을 산 주. */
  giftWeek: Record<string, number>;
  /** 횟수 제한: 마지막으로 간식을 먹은 날(totalDay), 간식 돌리기·야식 쏘기를 한 주. */
  bought: { snackDay: number; shareWeek: number; treatWeek: number };
  /** 라이더 → 같이 뛴 날 수 (호흡). 파트너는 기존 count. */
  rideCount: Record<string, number>;
  /** 연속으로 같은 파트너와 근무한 날 수. */
  streak: { partner: string; n: number };
  /** 승진 심사에서 평가만 모자라 연속으로 떨어진 횟수. */
  review: { fails: number };
  /** 사건의 기억. */
  inc: IncidentMemory;
  /** 오늘의 계획. 브리핑에 처음 들어올 때 정하고 하루가 끝나면 null. */
  today: TodayPlan | null;
  /** 이번 주의 상태. nextWeek 에서 새로 만든다. */
  weekly: { focus: FocusId | null; launch: boolean; targetSold: number; riderSwaps: number };
  /** 목표 id → 달성한 횟수. lastGoal 은 어제 고른 목표(오늘 후보에서 뺀다). */
  goalsDone: Record<string, number>;
  lastGoal: string | null;
  /** 어제 고른 근무 길이 (브리핑의 기본값). */
  lastLen: ShiftLen;
}

export interface IncidentMemory {
  /** 최근 60건. day 는 totalDay. */
  log: { id: string; day: number; choice: string | null }[];
  /** 사건 id → 마지막으로 일어난 totalDay. */
  last: Record<string, number>;
  /** 범주 → 마지막으로 일어난 totalDay. */
  lastCat: Record<string, number>;
  /** 사건 id → 일어난 횟수. */
  count: Record<string, number>;
  /** 연속으로 사건이 있었던 날 수, 연속으로 조용했던 날 수. */
  streak: number;
  quiet: number;
  /** 이어질 사건: day(totalDay) 에 걸린다. */
  queue: { id: string; day: number; param?: Record<string, string> }[];
}

export interface TodayPlan {
  /** 이 계획을 세운 날 (totalDay). 다른 날이면 버리고 다시 세운다. */
  day: number;
  incident: string | null;
  /** 사건의 인자 (결근한 크루, 고장 난 구역, 회식 참석자 …). */
  param: Record<string, string>;
  /** 브리핑·사건 창에서 고른 선택지. 아직이면 null. */
  choice: string | null;
  /** 영업 중 사건이 뜰 시각의 비율 (0~1). 영업 중 사건이 아니면 -1. */
  at: number;
  /** 오늘의 목표 후보와 고른 것. */
  goals: string[];
  goal: string | null;
  len: ShiftLen;
  promo: string | null;
  /** 라이더를 바꿨으면 그 라이더. */
  rider: string | null;
}
```

**검증에 더할 것** (`store.ts` 의 `validate`): `diff` ∈ 세 값 · `seedBase` 정수 · `rank` 0~5 정수 · `workPts` `workDays` `wallet` `earned` 0 이상의 유한수 ·
`xp` 의 일곱 키가 0 이상의 유한수 · `pay` 의 다섯 값이 유한수 · `owned` `giftWeek` `rideCount` `goalsDone` 의 값이 유한수 · `gifts` 는 객체의 객체 ·
`inc.log` 는 배열(길이 60 이하), `inc.last` `lastCat` `count` 는 숫자 맵, `inc.queue` 는 배열 · `today` 는 null 이거나 객체(`day` 정수, `goals` 문자열 배열) · `weekly` 객체.

**빈 칸 채우기** (`fill`): 지금은 맨 위 키만 채웁니다. `xp`(일곱 구역), `rideCount`(라이더 둘), `pay`, `wear`, `bought`, `inc`, `weekly` 는 안쪽 키도 채워야 합니다.
크루 목록처럼 구역 목록과 라이더 목록을 `StoreOptions` 로 받으세요(저장소가 `data/` 를 직접 읽지 않게).

**이관 4 → 5** (`MIGRATIONS[4]`): 공식은 설계서 4.10. 순수 함수 `migrateGrowth` 를 부르고, `flags.v5_hello` 는 세우지 않은 채로 둡니다(첫 브리핑 전에 안내 장면이 한 번 나오고 그때 세움).
`ctx` 에 `weekDays`, `progression` 이 필요하므로 `Migration` 의 둘째 인자를 `{ crewIds, weekDays, progression, riders }` 로 넓혀야 합니다.

## 3. 함수 시그니처

### `src/game/difficulty.ts`

```ts
/** 난이도 정의를 찾는다. 모르는 id 면 기본 난이도. */
export function difficultyOf(id: string, data: DifficultyData): DifficultyDef;
/** 난이도를 입힌 조정값. 보통이면 받은 것과 값이 전부 같다. 받은 객체는 고치지 않는다. */
export function applyDifficulty<T extends Record<string, number>>(tune: T, d: DifficultyDef, data: DifficultyData): T;
```
`tune` 은 `data/config.json` 의 지금 값을 평평하게 편 객체입니다. `tune` 이 Proxy 라서 펼칠 수 없으니 `CONFIG` 의 키로 한 번 복사해 넘기세요.

### `src/game/progression.ts`

```ts
/** 경험치에 맞는 레벨 (0 ~ maxLevel). */
export function levelOf(xp: number, levelXp: readonly number[]): number;
/** 다음 레벨까지: 지금 레벨, 이 레벨에서 쌓은 양, 이 레벨의 폭. 최고 레벨이면 need 0. */
export function levelProgress(xp: number, levelXp: readonly number[]): { level: number; into: number; need: number };
/** 일곱 구역 레벨의 합. */
export function masterySum(xp: XpMap, levelXp: readonly number[]): number;
/** 지금 쓸 수 있는 편의: 구역 → 편의 id 의 목록. */
export function perksOf(xp: XpMap, data: ProgressionData['mastery']): Record<StationId, string[]>;
/** 그 편의를 가졌는가. */
export function hasPerk(xp: XpMap, station: StationId, perkId: string, data: ProgressionData['mastery']): boolean;

/** 하루의 행동 집계. shop/day.ts 가 영업 중에 센다. */
export interface XpTally {
  /** 내가 한 행동: 구역 → 행동 → 횟수 (예: fry: { basket: 4, perfect: 2 }). */
  own: Partial<Record<StationId, Record<string, number>>>;
  /** 파트너가 담당 작업으로 만든 것. */
  partner: Partial<Record<StationId, Record<string, number>>>;
  /** 도움 게이지로 받은 것. */
  helped: Partial<Record<StationId, Record<string, number>>>;
  /** 사건·목표가 준 경험치 (배율을 받지 않는다). */
  flat: Partial<XpMap>;
}
export interface XpContext { synergy: StationId[]; xpMul: number }   // 궁합 구역(파트너+라이더), 난이도×주간 계획×수정자
/** 오늘 번 경험치: 구역 → 정수. */
export function dayXp(t: XpTally, ctx: XpContext, data: ProgressionData['mastery']): XpMap;
/** 경험치를 더한다. 오른 레벨과 축하금, 넘친 경험치의 수당을 같이 돌려준다. */
export function addXp(xp: XpMap, gain: XpMap, data: ProgressionData): { xp: XpMap; levelUps: { station: StationId; level: number; perk: PerkDef | null }[]; bonus: number };

/** 이번 주 등급의 평균 (D0 ~ S4). 등급이 없으면 0. */
export function gradeAvg(grades: readonly string[], points: Record<string, number>): number;
export interface ReviewInput { rank: number; workPts: number; xp: XpMap; grades: readonly string[]; fails: number }
export interface ReviewResult {
  /** 심사할 다음 직급. 최고 직급이면 null. */
  next: RankDef | null;
  promoted: boolean;
  /** 조건마다: 지금 값, 기준, 통과 여부. */
  checks: { workPts: { now: number; need: number; ok: boolean }; gradeAvg: { now: number; need: number; ok: boolean; relief: number }; mastery: { now: number; need: number; ok: boolean } };
  /** 심사 뒤의 연속 탈락 횟수. */
  fails: number;
  /** 승진했으면 축하금, 새로 열린 재량. */
  bonus: number;
  unlocks: UnlockId[];
}
/** 주간 승진 심사. 한 번에 한 단계. */
export function reviewPromotion(i: ReviewInput, data: ProgressionData): ReviewResult;
/** 그 재량이 열렸는가. */
export function hasUnlock(rank: number, id: UnlockId, data: ProgressionData): boolean;
/** 근무 점수만으로 정하는 직급 (이관용). */
export function rankByWork(workPts: number, data: ProgressionData): number;
/** v4 저장에서 v5 의 성장 필드를 만든다 (설계서 4.10). */
export function migrateGrowth(old: { name: string; week: number; day: number; total: number }, weekDays: number, riders: readonly string[], data: ProgressionData): Pick<SaveData, 'diff' | 'seedBase' | 'rank' | 'workPts' | 'workDays' | 'xp' | 'wallet' | 'rideCount'>;

/** 근무 길이를 입힌 하루: 영업 시간, 둘째 피크가 있는가. */
export function shiftLength(dayLen: number, peakLen: number, peak2Start: number, def: ShiftDef): { len: number; peak2: boolean };
```

### `src/game/economy.ts`

```ts
export interface DayPayInput { rank: number; len: ShiftLen; grade: string; tips: number; extra: number; wageMul: number; tipShareAdd: number }
/** 하루의 급여 (설계서 4.1). 전부 100원 단위. */
export function dayPay(i: DayPayInput, data: ProgressionData): { base: number; grade: number; tips: number; extra: number; total: number };
/** 쌓인 급여에 하루를 더한다. */
export function addPay(pay: SaveData['pay'], day: ReturnType<typeof dayPay>): SaveData['pay'];
/** 주급: 쌓인 것 + 주간 목표 수당. */
export function weekPay(pay: SaveData['pay'], targetPay: number): number;

/** data/shop.json */
export interface ShopData { /* snacks, treat, gifts, dateCost, gear, cosmetics, savings, nestEgg: 파일의 모양 그대로 */ }
export type BuyFail = 'money' | 'owned' | 'rank' | 'limit' | 'full' | 'pending';
/** 살 수 있는가. 못 사면 까닭과 모자란 돈. */
export function canBuy(item: { price: number; needRank?: number }, s: { wallet: number; rank: number }, extra?: BuyFail | null): { ok: true } | { ok: false; why: BuyFail; short: number };
/** 간식을 지금 먹을 수 있는가 (하루 한 번, 체력 5 미만, 주 1회 품목). */
export function snackCheck(item: ShopData['snacks']['items'][number], s: Pick<SaveData, 'wallet' | 'stamina' | 'bought' | 'week'>, totalDay: number): { ok: true } | { ok: false; why: BuyFail; short: number };
/** 선물의 호감도 (설계서 4.8). kind 는 반응 대사를 고르는 데 쓴다. */
export function giftAff(crew: string, itemId: string, given: Readonly<Record<string, number>>, data: ShopData['gifts']): { aff: number; kind: 'favorite' | 'liked' | 'plain' | 'again' };
/** 약속에 내는 돈: 내가 청했으면 전부, 아니면 절반. 지갑이 모자라면 있는 만큼. */
export function dateCost(type: string, byMe: boolean, wallet: number, data: ShopData['dateCost']): { pay: number; covered: boolean };
```

### `src/game/incidents.ts`

```ts
/** 따로 된 시드 (설계서 4.9). */
export function daySeed(seedBase: number, totalDay: number, salt: number): number;

export interface IncidentContext {
  totalDay: number; week: number; weekday: number; rank: number;
  /** 열린 메뉴·규칙 (cone, double, custom, delivery). */
  open: readonly string[];
  season: boolean; rider: string;
  flags: Readonly<Record<string, unknown>>;
  memory: IncidentMemory;
  /** 범주 → 가중치 배율 (주간 계획). */
  weightMul?: Readonly<Record<string, number>>;
  /** 연습이나 저장하지 않는 판이면 true: 사건 없음. */
  off?: boolean;
}
/** 지금 후보가 될 수 있는 사건. */
export function eligible(defs: readonly IncidentDef[], ctx: IncidentContext, rules: IncidentRules): IncidentDef[];
/** 오늘의 사건 id. 없으면 null. 예약 → 강제(first, forceIfFlag) → 확률 → 가중 뽑기 순서. */
export function rollIncident(defs: readonly IncidentDef[], ctx: IncidentContext, rules: IncidentRules, rng: Rng): { id: string; param: Record<string, string> } | null;
/** 사건의 인자를 굴린다 (결근자, 회식 참석자 …). */
export function rollParam(def: IncidentDef, ctx: IncidentContext & { partners: readonly string[]; crew: readonly string[] }, rng: Rng): Record<string, string>;
/** 영업 중 사건이 뜰 시각의 비율. */
export function rollShiftAt(def: IncidentDef, len: ShiftLen, rules: IncidentRules, rng: Rng): number;
/** 지금 고를 수 있는 선택지 (need 를 본다). */
export function openChoices(def: IncidentDef, s: { rank: number; wallet: number; owned: Readonly<Record<string, number>>; hasPartner: boolean; open: readonly string[] }, data: ProgressionData): IncidentChoice[];
/** 선택의 결과를 펼친다: {pick}, {rider}, {station} 같은 자리를 채운 Effect 목록. */
export function resolveChoice(def: IncidentDef, choiceId: string, param: Readonly<Record<string, string>>): Effect[];
/** 오늘 영업에 걸리는 수정자: 사건의 mods + fromStart + 고른 선택지의 mod + 주간 수정자. */
export function modsFor(def: IncidentDef | null, choiceId: string | null, weekMods: readonly Mod[]): Mod[];
/** 수정자를 조정값에 입힌다 (배율·가중치만. 구역 고장 같은 상태는 shop/day.ts 가 든다). */
export function applyMods<T extends Record<string, number>>(tune: T, mods: readonly Mod[]): T;
/** 고치는 데 걸리는 시간(초): 누가 고치는가, 파트너가 누구인가. */
export function repairSec(by: 'self' | 'partner' | 'tech', partner: string | null, repair: { selfSec: number; partnerSec: number; techSec: number }, crew: CrewSkillData): { sec: number; by: 'self' | 'partner' | 'tech' };
/** 사건을 기억에 적는다: log, last, lastCat, count, streak, quiet, queue(이어짐). 세울 표시도 돌려준다. */
export function remember(m: IncidentMemory, def: IncidentDef, totalDay: number, choiceId: string | null, param: Readonly<Record<string, string>>, rng: Rng): { memory: IncidentMemory; flags: string[] };
/** 사건이 없던 하루를 적는다 (quiet +1, streak 0). */
export function rememberQuiet(m: IncidentMemory): IncidentMemory;
```

### `src/game/crewskills.ts`

```ts
/** data/crew-skills.json */
export interface CrewSkillData { /* specialty, partners, riders, teamwork: 파일의 모양 그대로 */ }
/** 호흡 레벨 0~3. 파트너는 count, 라이더는 rideCount 를 넣는다. */
export function teamworkLevel(id: string, times: number, data: CrewSkillData): number;
/** 오늘 특기를 쓸 수 있는 횟수: 0, 1, 2. */
export function specialtyCharges(partner: string, s: { totalDay: number; count: number; streak: number; practice: boolean }, data: CrewSkillData): number;
/** 특기의 효과 (호흡 Lv3 이면 강화된 값). shop/day.ts 가 이 값으로 상태를 바꾼다. */
export function specialtyEffect(partner: string, teamwork: number, data: CrewSkillData): { id: string; dur: number; cookMul?: number; coneSpeedMul?: number; fillPatty?: boolean; friesBatch?: number; drinks?: number; noBurn?: boolean; lockFast?: boolean; tipMul?: number; patienceAdd?: number; freeze?: number };
/** 오늘의 궁합 구역 (파트너 + 라이더). */
export function synergyStations(partner: string | null, rider: string, data: CrewSkillData): StationId[];
/** 라이더의 배달 방식 (호흡 Lv2 면 강화된 값). */
export function riderStyle(rider: string, teamwork: number, data: CrewSkillData): { id: 'single' | 'bundle'; maxPending?: number; expressFrac?: number; expressTip?: number; pairChance?: number; bundleWait?: number; bundleTip?: number; bundleMax?: number };
/** 호흡이 주는 것: 도움 게이지 시작값, 배달 경험치 배율, 배달 인내 배율. */
export function teamworkBonus(partnerLevel: number, riderLevel: number, data: CrewSkillData): { helpStart: number; deliveryXpMul: number; deliveryPatienceMul: number };
```

### `src/game/goals.ts`

```ts
export interface GoalContext { totalDay: number; week: number; len: ShiftLen; rank: number; open: readonly string[]; lastGoal: string | null }
/** 오늘의 목표 후보 (최대 offer 개, 보상 종류가 둘 이상 섞이게). */
export function rollGoals(data: ProgressionData['goals'], ctx: GoalContext, prog: ProgressionData, rng: Rng): string[];
/** 그 목표의 오늘 기준값 (건수나 금액). 'max' 형(클레임 0)이면 0. */
export function goalTarget(g: GoalDef, ctx: GoalContext): number;
/** 하루 집계에서 읽는 값들. */
export interface GoalTally { fast: number; lost: number; wastes: number; perfects: number; gradeIdx: number; total: number; helped: number; riderPts: number; sold: Readonly<Record<string, number>>; promoSold: number; specialUsed: boolean }
/** 진행: 지금 값, 기준, 달성 여부. */
export function goalProgress(g: GoalDef, t: GoalTally, ctx: GoalContext): { now: number; need: number; done: boolean };
```

## 4. 하루 상태(`G.state.d`)에 더해지는 것 (참고)

재생 지문이 `G.state` 전체의 JSON 이므로, 아래는 전부 지문에 들어갑니다. 연출용 값(반짝임, 튐)은 지금처럼 `G.state` 밖에 둡니다.

| 필드 | 뜻 |
|---|---|
| `d.T` | 그날의 조정값 (난이도 + 수정자). 영업 규칙은 `tune` 대신 이것을 읽는다 |
| `d.diff`, `d.lenKind` | 그날의 난이도, 근무 길이 |
| `d.mods` | 그날의 수정자 목록 |
| `d.inc` | `{ id, at, state: 'wait' \| 'open' \| 'done', choice, down: { station, left } \| null }` |
| `d.modal` | 사건 창이 떠 있으면 true: `updateDay` 가 시간을 안 흘린다 |
| `d.spec` | `{ charges, active: { id, left } \| null, used }` |
| `d.tally` | `XpTally` 와 `fast`, `promoSold` 같은 목표용 집계 |
| `d.perk` | 숙련 편의의 남은 횟수와 예약: `{ undo, recheck, again, catch, grillQ, drinkQ }` |
| `d.goal` | 고른 목표 id |
