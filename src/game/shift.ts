// 근무 중의 작은 규칙: 잘못 쌓은 버거 알아채기, 파트너와 같이 하기, 지친 날, 눈 맞춤과 서먹한 날의 도움 게이지, 알림의 우선순위.
// 순수 함수: 상태와 조정값은 인자로 받는다. 상태를 바꾸고 소리와 말을 내는 쪽은 shop/day.ts.

// ---- 버거 조립: 틀린 재료를 올린 순간 알아챈다 -------------------------------------------------
/** 버거의 레시피: 아래에서 위로 쌓는 재료의 id. */
export type Recipe = readonly string[];

/** 쌓은 것이 이 레시피의 앞부분과 같은가. 다 쌓고도 남으면(레시피보다 길면) 아니다. */
export function fitsRecipe(stack: readonly string[], rec: Recipe): boolean {
  return stack.length <= rec.length && stack.every((id, i) => id === rec[i]);
}
/** 아직 어떤 버거라도 될 수 있는가: 열려 있는 레시피(피클 빼기 같은 변형도 레시피 하나다) 가운데 하나라도 앞부분이 맞으면 참. 빈 접시는 참. */
export function stackOk(stack: readonly string[], recs: readonly Recipe[]): boolean {
  return !stack.length || recs.some(r => fitsRecipe(stack, r));
}
/** 위에서 몇 장을 빼야 다시 맞는가. 맞는 접시면 0. */
export function wrongDepth(stack: readonly string[], recs: readonly Recipe[]): number {
  let n = 0;
  while (n < stack.length && !stackOk(stack.slice(0, stack.length - n), recs)) n++;
  return n;
}
/**
 * 틀리기 직전에 올렸어야 할 재료. recs 는 먼저 만들 것부터(주문이 남은 버거가 앞) 넣는다. 맞는 접시거나 알 수 없으면 null.
 * @example expectedNext(['bun', 'pickle'], [['bun', 'patty', 'pickle', 'gold', 'bun']])  // 'patty'
 */
export function expectedNext(stack: readonly string[], recs: readonly Recipe[]): string | null {
  const n = wrongDepth(stack, recs);
  if (!n) return null;
  const good = stack.slice(0, stack.length - n), rec = recs.find(r => fitsRecipe(good, r) && r.length > good.length);
  return rec ? rec[good.length] : null;
}
/** 이번 근무의 되돌리기 횟수: 누구나 base 번, 조립 숙련의 편의가 있으면 extra 번 더. */
export function undoCount(base: number, extra: number): number { return Math.max(0, base) + Math.max(0, extra); }

// ---- 파트너와 같이 하기 -------------------------------------------------------------------------
/** 첫날에는 플레이어가 맡는 일: 때맞춰 건지는 감자튀김은 직접 해 본다. */
export const FIRST_DAY_OWN: readonly string[] = ['fries'];
/** 그날 파트너가 맡는 일. 첫날에는 FIRST_DAY_OWN 을 뺀다. */
export function partnerJobs(runs: readonly string[], firstDay: boolean): string[] {
  return runs.filter(j => !firstDay || !FIRST_DAY_OWN.includes(j));
}
/** 파트너가 오늘 n 번째(1부터)로 만든 감자튀김·콘이 완벽한가: every 번에 한 번. 난수를 쓰지 않는다. */
export function partnerPerfect(n: number, every: number): boolean { return every > 0 && n > 0 && n % every === 0; }

/** 조리 시간의 조정값. coopCook 은 파트너 담당 구역에서 같이 할 때의 배율. */
export interface CookTune { coopCook: number }
/** 조리 시간에 곱하는 수: 그날 손의 빠르기(slow: 지친 날은 1보다 크다) × 같이 하는 구역이면 coopCook. */
export function cookMul(slow: number, together: boolean, t: CookTune): number { return slow * (together ? t.coopCook : 1); }

// ---- 지친 날 · 눈 맞춤 · 서먹한 날: 도움 게이지 ---------------------------------------------------
/** 그날의 몸과 마음의 조정값: 지친 날의 체력 문턱, 피크 몇 초 전부터 눈이 마주치는가. */
export interface ShiftTune { staminaLow: number; eyeBefore: number }
/** 지친 날인가: 체력이 문턱 이하. */
export function isTired(stamina: number, t: Pick<ShiftTune, 'staminaLow'>): boolean { return stamina <= t.staminaLow; }

/** 도움 게이지의 조정값. */
export interface HelpTune { helpCharge: number; helpRelBonus: number; helpPeakMul: number; tiredHelpMul: number; tenseHelpMul: number; tenseHelpLate: number }
/** 도움 게이지가 차는 데 영향을 주는 것. stage = 관계 단계 0~3. */
export interface HelpState { stage: number; peak: boolean; tired: boolean; tense: boolean }
/** 도움 게이지가 1초에 차는 양 (다 차면 1). 가까울수록, 피크일수록 빠르고, 지친 날과 서먹한 날에는 느리다. */
export function helpRate(s: HelpState, t: HelpTune): number {
  return (1 + t.helpRelBonus * s.stage) * (s.peak ? t.helpPeakMul : 1) * (s.tired ? t.tiredHelpMul : 1) * (s.tense ? t.tenseHelpMul : 1) / t.helpCharge;
}
/** 급한 주문이 생긴 뒤 파트너가 알아서 도우러 오기까지 (초). 평소에는 바로, 서먹한 날에는 한 박자 늦는다. */
export function helpDelay(tense: boolean, t: { tenseHelpLate: number }): number { return tense ? t.tenseHelpLate : 0; }

/**
 * 피크 직전의 눈 맞춤: 지금이 그 순간이면 몇 번째 피크인지(0부터), 아니면 -1. 피크마다 한 번.
 * @param peaks 피크가 시작하는 시각들 (빠른 것부터)
 * @param done 오늘 이미 눈이 마주친 피크의 수 (앞에서부터 센 다음 번호)
 */
export function eyeContact(time: number, peaks: readonly number[], done: number, t: Pick<ShiftTune, 'eyeBefore'>): number {
  for (let i = done; i < peaks.length; i++) if (time >= peaks[i] - t.eyeBefore && time < peaks[i]) return i;
  return -1;
}

// ---- 알림: 나쁜 알림이 좋은 알림에 덮이지 않게 ---------------------------------------------------
/** 카운터 위에 뜨는 알림 한 줄. t = 남은 시간, age = 뜬 뒤 지난 시간 (초). */
export interface Toast { text: string; t: number; kind: string; age: number }
/** 지금 알림을 그대로 두어야 하는가: 나쁜 알림(폐기, 떠난 손님)은 뜬 뒤 hold 초 동안 지킨다. */
export function toastHeld(cur: Toast, hold: number): boolean { return cur.kind === 'bad' && cur.t > 0 && cur.age < hold; }
/** 새 알림을 띄운다. 나쁜 알림이 막 떠 있으면 새 알림은 뒤에서 기다린다 (맨 나중 것 하나만). 새 알림도 나쁜 것이면 바로 바꾼다. */
export function pushToast(cur: Toast, wait: Toast | null, next: Toast, hold: number): { cur: Toast; wait: Toast | null } {
  if (toastHeld(cur, hold) && next.kind !== 'bad') return { cur, wait: next };
  return { cur: next, wait: next.kind === 'bad' ? wait : null };
}
/** 기다리던 알림의 차례인가 보고, 차례면 꺼낸다. */
export function pullToast(cur: Toast, wait: Toast | null, hold: number): { cur: Toast; wait: Toast | null } {
  return wait && !toastHeld(cur, hold) ? { cur: wait, wait: null } : { cur, wait };
}
