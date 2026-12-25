// 3단계(성장·사건·크루 차별화·난이도)의 타입: data/*.json 의 모양과 저장 v5 에 더해지는 것.
// 규칙은 progression.ts · economy.ts · difficulty.ts · crewskills.ts · goals.ts · incidents.ts, 설계는 design/gdd/growth-and-incidents.md.

export type DifficultyId = 'normal' | 'hard' | 'expert';
export type StationId = 'assemble' | 'grill' | 'fry' | 'drink' | 'cone' | 'service' | 'delivery';
export type ShiftLen = 'normal' | 'short';
export type UnlockId = 'shiftLength' | 'promoMenu' | 'riderSay' | 'tasteSay' | 'repairSign' | 'weekFocus' | 'goalBoost';
export type FocusId = 'sales' | 'training' | 'friendly';
/** 구역 → 누적 경험치. */
export type XpMap = Record<StationId, number>;

/** 구역의 차례 (data/progression.json 의 stations 와 같다. 검사가 맞춰 본다). */
export const STATION_IDS: readonly StationId[] = ['assemble', 'grill', 'fry', 'drink', 'cone', 'service', 'delivery'];
/** 난이도의 차례. */
export const DIFFICULTY_IDS: readonly DifficultyId[] = ['normal', 'hard', 'expert'];
/** 재량의 목록. */
export const UNLOCK_IDS: readonly UnlockId[] = ['shiftLength', 'promoMenu', 'riderSay', 'tasteSay', 'repairSign', 'weekFocus', 'goalBoost'];

// ---- data/progression.json --------------------------------------------------------------
export interface RankDef { id: string; name: string; wage: number; need: { workPts: number; gradeAvg: number; mastery: number } | null; unlock: UnlockId[] }
export interface PerkDef { level: number; id: string; name: string; desc: string; uses?: number; queue?: number; [k: string]: unknown }
/** xpMul: 그 근무의 숙련 경험치 배율 (짧은 근무가 시간에 비례해 덜 받지 않게. 없으면 1). */
export interface ShiftDef { name: string; hours: number; lenMul: number; workPts: number; staminaCostAdd: number; xpMul?: number }
export interface GoalReward { wallet?: number; xp?: { station: StationId; n: number }; aff?: { who: 'partner'; n: number } }
export interface GoalDef {
  id: string; name: string; stat: string;
  n?: number; nShort?: number; max?: number; base?: number; perWeek?: number; cap?: number; shortMul?: number;
  when?: { open?: string; unlock?: UnlockId };
  reward: GoalReward;
}
export interface FocusDef { name: string; desc: string; tipShareAdd?: number; xpMul?: number; incidentWeightMul?: Record<string, number> }
export interface MasteryData {
  maxLevel: number; levelXp: number[];
  xp: Record<StationId, Record<string, number>>;
  watchRate: number; synergyMul: number; soloMul: number;
  perks: Record<StationId, PerkDef[]>;
}
export interface ProgressionData {
  stations: { id: StationId; name: string }[];
  ranks: RankDef[];
  unlocks: Record<UnlockId, { name: string; desc: string; perWeek?: number; mul?: number }>;
  gradePoints: Record<string, number>;
  /** 그날 평가에 따라 근무 점수에 곱하는 값 (잘한 날이 승진에 더 크게 남는다). 모르는 등급이면 1. */
  gradeWork: Record<string, number>;
  review: { reliefAfterFails: number; reliefStep: number; reliefMax: number };
  promotionBonus: number[];
  shift: Record<ShiftLen, ShiftDef>;
  pay: { gradeBonus: Record<string, number>; tipShare: number; levelUpBonus: number; overflowXpPer: number; overflowPay: number; startWallet: number };
  promo: { weightMul: number; tipPerItem: number; xpPerItem: number; items: string[] };
  weekFocus: Record<FocusId, FocusDef>;
  mastery: MasteryData;
  goals: { offer: number; fromDay: number; list: GoalDef[] };
  migrateV4: { xpPerDay: number; walletPerDay: number; walletCap: number };
}

// ---- data/difficulty.json ---------------------------------------------------------------
export interface DifficultyDef { name: string; desc: string; spawnMul: number; patienceMul: number; complexMul: number; deliveryMul: number; customMul: number; coneSpeedMul: number; gradeShift: number; wageMul: number; xpMul: number }
export interface DifficultyData { default: DifficultyId; order: DifficultyId[]; levels: Record<DifficultyId, DifficultyDef>; complexKeys: string[]; gradeCap: Record<string, number>; chanceCap: Record<string, number>;
  /** 어려운 난이도로 한 주를 잘 마친 주의 칭호: 그 난이도(이상)로 days 일을 채우고 주간 평가가 gradeAvg 이상이면 flags 의 표시가 선다 (난이도 id → 표시). */
  weekHonor: { days: number; gradeAvg: number; flags: Partial<Record<DifficultyId, string>> } }

// ---- data/crew-skills.json --------------------------------------------------------------
export interface SpecialtyDef {
  id: string; name: string; desc: string; dur?: number;
  cookMul?: number; coneSpeedMul?: number; fillPatty?: boolean; friesBatch?: number; noBurn?: boolean; lockFast?: boolean; patienceAdd?: number; freeze?: number;
  /** 호흡 Lv3 에서 바뀌는 값. */
  durTeam3?: number; drinkTeam3?: number; tipMulTeam3?: number; freezeTeam3?: number;
}
export interface WeaknessDef { id: string; name: string; desc: string; repairSec?: number; handoffNoReward?: boolean; teamworkAt?: number[]; streakLimit?: number }
export interface PartnerSkill { specialty: SpecialtyDef; weakness: WeaknessDef; synergy: StationId[]; repairByTech?: { sec: number } }
export interface RiderStyleDef {
  id: 'single' | 'bundle'; name: string; desc: string;
  maxPending?: number; expressFrac?: number; expressTip?: number; expressTipTeam2?: number;
  pairChance?: number; bundleWait?: number; bundleTip?: number; bundleMax?: number; bundleMaxTeam2?: number;
  /** 주문 흐름을 바꾸는 칸(maxPending, pairChance, bundleMax)이 켜지는 호흡 레벨. 그 아래에서는 손님 흐름이 3단계 전과 같고 팁만 붙는다. */
  flowFromLevel?: number;
}
export interface RiderSkill { style: RiderStyleDef; synergy: StationId[] }
export interface CrewSkillData {
  specialty: { charges: number; fromDay: number };
  partners: Record<string, PartnerSkill>;
  riders: Record<string, RiderSkill>;
  teamwork: {
    partnerAt: number[]; riderAt: number[];
    partnerBonus: { level: number; desc: string; helpStart?: number; chargesAdd?: number; specialtyPlus?: boolean }[];
    riderBonus: { level: number; desc: string; deliveryXpMul?: number; stylePlus?: boolean; deliveryPatienceMul?: number }[];
  };
}

// ---- data/shop.json ---------------------------------------------------------------------
export interface AffGift { who: string; n: number }
export interface SnackDef { id: string; name: string; price: number; stamina: number; desc: string; aff?: AffGift; perWeek?: number }
export interface GiftDef { id: string; name: string; price: number; tags: string[] }
export interface GearDef { id: string; name: string; price: number; needRank: number; effect: Record<string, number | boolean>; desc: string }
/** needFlag: 돈으로 사지 않고 그 표시(어려운 난이도의 주간 칭호)가 서면 열리는 것. desc: 여는 방법. */
export interface CosmeticDef { id: string; name: string; price: number; color?: string; icon?: string | null; needFlag?: string; desc?: string }
export interface SavingDef { id: string; name: string; price: number; title: string; flag: string; desc: string }
export interface GiftData {
  perCrewPerWeek: number;
  aff: { plain: number; liked: number; favorite: number; favoriteAgain: number; repeatPenalty: number; min: number };
  items: GiftDef[];
  taste: Record<string, { likes: string[]; favorite: string }>;
}
export interface ShopData {
  snacks: { perDay: number; items: SnackDef[] };
  treat: { id: string; name: string; price: number; aff: AffGift; perWeek: number; flag: string; desc: string };
  gifts: GiftData;
  dateCost: Record<string, number>;
  gear: GearDef[];
  cosmetics: Record<'tag' | 'phrase' | 'magnet', CosmeticDef[]>;
  savings: SavingDef[];
  nestEgg: { id: string; name: string; price: number; repeat: boolean; flagCount: string; desc: string };
}

// ---- data/incidents.json ----------------------------------------------------------------
/** 고장 날 수 있는 구역. */
export type BreakStation = 'grill' | 'fry' | 'drink' | 'cone';
/** 그날 한정 수정자 (사건의 mods, fromStart, 선택지의 mod). */
export type Mod =
  | { type: 'stationDown'; station: BreakStation; until: 'repair' }
  | { type: 'spawnMul' | 'deliveryRateMul' | 'xpMul'; mul: number }
  | { type: 'orderWeight'; keys: string[]; mul: number }
  | { type: 'tipPerItem'; item: string; add: number }
  | { type: 'deliveryTip'; add: number }
  | { type: 'helpStart'; value: number }
  | { type: 'wasteForgive'; n: number }
  | { type: 'chatExtra'; n: number }
  | { type: 'absent'; who: string }
  | { type: 'noPartner' }
  | { type: 'partnerAway'; sec: number }
  | { type: 'forceCustom'; untilSec?: number }
  | { type: 'bigOrder'; tickets: number; itemsEach: number; patienceMul: number; at: 'afterPeak1'; tipEach: number; noClaim: boolean }
  | { type: 'inspection'; passGrade: string; pay: number; flagPass: string }
  | { type: 'weeklyTarget'; item: string; n: number; pay: number };
export type ModType = Mod['type'];
/** 수정자의 종류와 그 종류가 가질 수 있는 키 (검사가 쓴다). */
export const MOD_KEYS: Record<ModType, readonly string[]> = {
  stationDown: ['station', 'until'], spawnMul: ['mul'], deliveryRateMul: ['mul'], xpMul: ['mul'], orderWeight: ['keys', 'mul'], tipPerItem: ['item', 'add'], deliveryTip: ['add'],
  helpStart: ['value'], wasteForgive: ['n'], chatExtra: ['n'], absent: ['who'], noPartner: [], partnerAway: ['sec'], forceCustom: ['untilSec'],
  bigOrder: ['tickets', 'itemsEach', 'patienceMul', 'at', 'tipEach', 'noClaim'], inspection: ['passGrade', 'pay', 'flagPass'], weeklyTarget: ['item', 'n', 'pay'],
};

/** 누가 고치는가. */
export type RepairBy = 'self' | 'partner' | 'tech';
/**
 * 선택지나 사건이 남기는 결과. 한 객체에 키 하나.
 * aff.who: 'partner' | 'rider' | 'cast' | 'all' | 'today' | 크루 id.
 */
export type Effect =
  | { aff: AffGift }
  | { xp: { station: StationId; n: number } }
  | { wallet: number } | { walletTip: number } | { payExtra: number } | { stamina: number }
  | { flag: string } | { flagCount: string }
  | { repair: RepairBy } | { partnerBusy: true }
  | { mod: Mod } | { fillShelves: true } | { chatNow: true };
/** 데이터에 적힌 결과: 자리({pick}, {station} …)가 남아 있을 수 있고, 표시를 만드는 두 가지 꼴이 더 있다. */
export type EffectDef =
  | Effect
  | { flagParam: string }
  | { flagStep: { first: string; then: string } };
/** 자동 결과(선택지 없는 사건): ifChoice 가 있으면 그 사건에서 그 선택을 했을 때만. */
export type AutoEffectDef = EffectDef & { ifChoice?: Record<string, string> };
/** 결과의 키 목록 (검사가 쓴다). */
export const EFFECT_KEYS = ['aff', 'xp', 'wallet', 'walletTip', 'payExtra', 'stamina', 'flag', 'flagCount', 'flagParam', 'flagStep', 'repair', 'partnerBusy', 'mod', 'fillShelves', 'chatNow'] as const;

export interface IncidentWhen {
  minDay?: number; minWeek?: number; weekdays?: number[]; minRank?: number; open?: string[]; season?: boolean; rider?: string[];
  flags?: string[]; notFlags?: string[];
  after?: { id: string; minDays?: number; maxDays?: number };
  count?: { id: string; max: number };
}
/** 조건으로 쓸 수 있는 키 (검사가 쓴다). */
export const WHEN_KEYS = ['minDay', 'minWeek', 'weekdays', 'minRank', 'open', 'season', 'rider', 'flags', 'notFlags', 'after', 'count'] as const;
export interface ChoiceNeed { partner?: boolean; unlock?: UnlockId; noUnlock?: UnlockId; gear?: string; wallet?: number; open?: string }
export const NEED_KEYS = ['partner', 'unlock', 'noUnlock', 'gear', 'wallet', 'open'] as const;
export interface IncidentChoice { id: string; need?: ChoiceNeed; pick?: 'cast'; effects: EffectDef[] }
export type IncidentTiming = 'brief' | 'week' | 'shift' | 'after' | 'scene';
export const TIMINGS: readonly IncidentTiming[] = ['brief', 'week', 'shift', 'after', 'scene'];
export interface IncidentChain { id: string; inDays: [number, number]; ifCountAtLeast?: number; param?: Record<string, string> }
export interface IncidentDef {
  id: string; category: string; timing: IncidentTiming;
  weight: number; cooldownDays: number; when: IncidentWhen; announce?: boolean;
  shiftAt?: [number, number]; fromStart?: Mod[]; mods: Mod[]; choices: IncidentChoice[];
  chain?: IncidentChain[];
  /** 그 주 그 요일에 처음 한 번은 꼭 일어난다. */
  first?: { week: number; day: number };
  /** 이 표시가 서 있으면 조건이 맞는 날 꼭 일어난다. clearFlag 는 일어난 뒤에 내릴 표시. */
  forceIfFlag?: string; clearFlag?: string;
  /** 참석자: fixed 는 'partner' | 'rider', extra 는 더 뽑을 사람 수. */
  cast?: { fixed: string[]; extra: number };
  /** 선택지 없이 저절로 생기는 결과. */
  auto?: AutoEffectDef[];
  /** 아무것도 고르지 않고 지나쳤을 때 세울 표시. */
  skip?: { flag: string };
  /** 이 표시가 서 있으면 더 받는 현금 팁. */
  bonusIfFlag?: { flag: string; walletTip: number };
  /** 대사가 나오는 자리 (src/content/incidents.ts 의 키). */
  reactions: string[];
}
/** 사건 정의의 키 (검사가 쓴다). */
export const INCIDENT_KEYS = ['id', 'category', 'timing', 'weight', 'cooldownDays', 'when', 'announce', 'shiftAt', 'fromStart', 'mods', 'choices', 'chain', 'first', 'forceIfFlag', 'clearFlag', 'cast', 'auto', 'skip', 'bonusIfFlag', 'reactions'] as const;
export interface IncidentRules { startDay: number; baseChance: number; afterIncidentChance: number; maxStreakDays: number; pityDays: number; sameCategoryGapDays: number; shiftCalmOnly: boolean; shortShiftAt: [number, number] }
export interface RepairData { selfSec: number; partnerSec: number; techSec: number; selfXp: number }
export interface IncidentData { rules: IncidentRules; categories: Record<string, string>; repair: RepairData; incidents: IncidentDef[] }

// ---- 저장 v5 에 더해지는 것 -------------------------------------------------------------
/** 이번 주에 쌓인 급여. */
export interface PayAcc { base: number; grade: number; tips: number; extra: number; days: number }
/** 사건의 기억. */
export interface IncidentMemory {
  /** 최근 60건. day 는 totalDay. 여러 번 고르는 사건(회식)의 choice 는 '+' 로 이은 것. */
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
/** 오늘의 계획. */
export interface TodayPlan {
  /** 이 계획을 세운 날 (totalDay). 다른 날이면 버리고 다시 세운다. */
  day: number;
  incident: string | null;
  /** 사건의 인자 (결근한 크루, 고장 난 구역, 회식 참석 순서 …). */
  param: Record<string, string>;
  /** 브리핑·사건 창에서 고른 선택지. 아직이면 null. */
  choice: string | null;
  /** 영업 중 사건이 뜰 시각의 비율 (0~1). 영업 중 사건이 아니면 -1. */
  at: number;
  goals: string[];
  goal: string | null;
  len: ShiftLen;
  promo: string | null;
  /** 라이더를 바꿨으면 그 라이더. */
  rider: string | null;
}
/** 이번 주의 상태. */
/** diffDays: 이번 주에 그 난이도로 마친 근무일 (난이도 id → 날 수). 옛 저장에는 없을 수 있다. */
export interface WeeklyState { focus: FocusId | null; launch: boolean; targetSold: number; riderSwaps: number; diffDays?: Partial<Record<DifficultyId, number>> }
/** 저장 v5 에서 더해진 필드 전부 (core/types.ts 의 SaveData 가 이것을 품는다). */
export interface GrowthSave {
  /** 난이도. 설정에서 바꾸면 바로 바뀌고, 영업은 startDay 때 읽은 값으로 간다. */
  diff: DifficultyId;
  /** 사건·목표용 시드의 바탕 (32비트 정수). 새 게임 때 한 번 정한다. */
  seedBase: number;
  /** 직급 0~5 (data/progression.json 의 ranks 순서). */
  rank: number;
  /** 누적 근무 점수 (보통 10, 짧게 6). */
  workPts: number;
  /** 누적 근무일 (표시용, 길이와 무관하게 하루에 1). */
  workDays: number;
  xp: XpMap;
  /** 지갑 (원, 0 이상의 정수). 가게 매출(sales, total)과 별개. */
  wallet: number;
  pay: PayAcc;
  /** 지금까지 받은 주급의 합 (표시용). */
  earned: number;
  /** 산 것: 장비·꾸미기·큰 목표 id → 1, 비상금 통장은 횟수. */
  owned: Record<string, number>;
  /** 달고 있는 꾸미기 (data/shop.json 의 id). */
  wear: { tag: string; phrase: string; magnet: string };
  /** 받은 선물의 기억: 크루 → 선물 id → 횟수. */
  gifts: Record<string, Record<string, number>>;
  /** 사 두고 아직 못 건넨 선물: 크루 → 선물 id. */
  giftPending: Record<string, string>;
  /** 크루 → 마지막으로 선물을 산 주. */
  giftWeek: Record<string, number>;
  /** 마지막으로 간식을 먹은 날(totalDay), 간식 돌리기·야식 쏘기를 한 주. */
  bought: { snackDay: number; shareWeek: number; treatWeek: number };
  /** 라이더 → 같이 뛴 날 수. */
  rideCount: Record<string, number>;
  /** 연속으로 같은 파트너와 근무한 날 수. */
  streak: { partner: string; n: number };
  /** 승진 심사에서 평가만 모자라 연속으로 떨어진 횟수. */
  review: { fails: number };
  inc: IncidentMemory;
  /** 오늘의 계획. 브리핑에 처음 들어올 때 정하고 하루가 끝나면 null. */
  today: TodayPlan | null;
  weekly: WeeklyState;
  /** 목표 id → 달성한 횟수. */
  goalsDone: Record<string, number>;
  /** 어제 고른 목표 (오늘 후보에서 뺀다). */
  lastGoal: string | null;
  /** 어제 고른 근무 길이 (브리핑의 기본값). */
  lastLen: ShiftLen;
}
