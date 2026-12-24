// 3단계의 게임 쪽 창구: 순수 규칙(game/growth.ts · incidents.ts · progression.ts …)에 지금 저장과 데이터를 넣어 부른다.
// 오늘의 계획, 사건의 문장 찾기, 결과를 저장에 입히기, 그날의 조정값(난이도 → 사건 수정자 → 숙련 편의) 계산이 여기 있다.
// 설계: design/gdd/growth-and-incidents.md 3.0, 3.5, 3.9.
import { STORY } from '../content/index';
import { CONFIG, tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { CREW_IDS, PARTNERS } from '../relationship/rel';
import { isOpen, riderOf, seasonOf, totalDay } from './calendar';
import { CREW_SKILLS, DIFFICULTY, GROWTH, INCIDENTS, PROGRESSION, SHOP } from '../game/data';
import { applyDifficulty, difficultyOf } from '../game/difficulty';
import { planDay } from '../game/growth';
import { SALT, applyEffects, applyMods, daySeed, modsFor, openChoices, remember, resolveChoice, rollParam, rollShiftAt, weekModsFor } from '../game/incidents';
import type { EffectOutcome } from '../game/incidents';
import { hasUnlock, perkOf, shiftDef, shiftLength, unlockRank } from '../game/progression';
import { gearEffect } from '../game/economy';
import { createRng } from '../game/rng';
import { syncAff, type BondSave } from '../game/bond';
import { bondCfg } from '../relationship/bonds';
import * as cal from '../game/calendar';
import type { Effect, IncidentChoice, IncidentDef, Mod, PerkDef, ShiftLen, StationId, TodayPlan } from '../game/growth-types';

/** 3단계 화면의 안내 문구 (src/content/growth-ui.ts). */
export function GU(): Loose { return STORY.growthUi; }
/** 글자 속의 {자리}를 채운다. */
export function fmt(s: string, v: Record<string, string | number>): string { return String(s).replace(/\{(\w+)\}/g, (m, k: string) => (v[k] !== undefined ? String(v[k]) : m)); }
/** 받침에 맞는 조사를 붙인다: pp('도시락', '을', '를') → '도시락을'. */
export function pp(word: string, a: string, b: string): string { const c = word.charCodeAt(word.length - 1) - 0xAC00; return word + (c >= 0 && c < 11172 && c % 28 ? a : b); }
/** '으로/로' 를 붙인다: 받침이 없거나 ㄹ 받침이면 '로' (대헌으로, 성도로, 그릴로). */
export function ppRo(word: string): string { return (word.charCodeAt(word.length - 1) - 0xAC00) % 28 === 8 ? word + '로' : pp(word, '으로', '로'); }
/** 매점 물건의 이름과 설명: 작성 담당의 글(STORY.growth.shop)이 먼저, 없으면 data/shop.json 의 것. */
export function shopText(it: { id: string; name: string; desc?: string; title?: string }): { name: string; desc: string; title: string } {
  const w = (STORY.growth && STORY.growth.shop && STORY.growth.shop[it.id]) || {};
  return { name: w.name || it.name, desc: w.desc || it.desc || '', title: w.title || it.title || '' };
}
/** 직급의 이름. */
export function rankName(rank: number): string { const r = PROGRESSION.ranks[Math.max(0, Math.min(PROGRESSION.ranks.length - 1, rank))]; return r.name; }
/** 구역의 이름. */
export function stationName(id: string): string { const s = PROGRESSION.stations.find(x => x.id === id); return s ? s.name : id; }
/** 지금 가진 그 편의의 정의. 아직이면 null. */
export function perk(station: StationId, id: string): PerkDef | null { return perkOf(G.state.save.xp, station, id, PROGRESSION.mastery); }
/** 그 재량이 열렸는가. */
export function unlocked(id: Parameters<typeof hasUnlock>[1]): boolean { return hasUnlock(G.state.save.rank, id, PROGRESSION); }
/** 지금 열린 메뉴·규칙의 목록. */
export function openList(): string[] { return ['cone', 'double', 'custom', 'delivery'].filter(k => isOpen(k)); }
/** 사건의 정의. 모르면 null. */
export function incDef(id: string | null | undefined): IncidentDef | null { return (id && INCIDENTS.incidents.find(d => d.id === id)) || null; }

// ---- 사건의 문장: STORY.incidents(작성 담당) 가 먼저, 없으면 안내 요약(growth-ui.ts 의 incFallback) ----
function oneOf(x: Loose, n: number): Loose { return Array.isArray(x) ? (x.length ? x[n % x.length] : undefined) : x; }
function asText(x: Loose): string { return Array.isArray(x) ? x.map(lineOf).filter(Boolean).join(' ') : lineOf(x); }
/** 문자열이거나 노드({ n } / { s, t })인 것에서 글자를 꺼낸다. */
function lineOf(x: Loose): string { return typeof x === 'string' ? x : x && typeof x === 'object' && !Array.isArray(x) ? String(x.t || x.n || '') : Array.isArray(x) ? lineOf(x[0]) : ''; }
/** 여러 벌(노드 배열의 배열)이면 겪은 횟수로 한 벌을 고른다. */
function edition(x: Loose, n: number): Loose { return Array.isArray(x) && x.length && Array.isArray(x[0]) ? x[n % x.length] : x; }
/** 사건의 제목·안내·영업 화면 태그와 선택지의 글자. 겪은 횟수로 여러 벌을 돌려 쓴다. */
export function incInfo(id: string): { title: string; notice: string; hud: string; choice(cid: string): { label: string; result: string } } {
  const w = (STORY.incidents && STORY.incidents[id]) || {}, f = GU().incFallback[id] || { title: id, notice: '', hud: '', choices: {} };
  const n = (G.state.save.inc.count[id] || 0);
  const param = (G.state.save.today && G.state.save.today.param) || {};
  const who = (STORY.crew[param.who] || STORY.crew[param.absent] || {}).name || '';
  const names: Record<string, string> = { who, station: GU().stationJosa[param.station] || stationName(param.station || ''), name: who || G.state.save.name }; // 상대가 정해진 사건의 {name} 은 그 크루, 아니면 주인공 (단골의 말)
  const put = (s: string) => fmt(s, names);
  return {
    title: put(asText(oneOf(w.title, n)) || f.title), hud: asText(w.hud) || f.hud,
    notice: put((w.friend && G.state.save.flags[`inc_${id}_treatCone`] ? asText(w.friend) : '') || asText(oneOf(w.notice, n)) || asText(oneOf(edition(w.customer, n), n)) || f.notice), // 콘을 사 준 단골이 다시 오면 그 손님의 말
    choice(cid: string) {
      const a = (w.choices && w.choices[cid]) || {}, b = (f.choices && f.choices[cid]) || {};
      return { label: asText(a.label) || b.label || cid, result: asText(oneOf(a.result, n)) || b.result || '' };
    },
  };
}
/** 사건 대사 한 줄 (kind: say, handoff, done, customer, rider, boss …). who 가 있으면 그 크루의 것. 없으면 null. */
export function incSay(id: string, kind: string, who?: string | null): string | null {
  const w = STORY.incidents && STORY.incidents[id], n = G.state.save.inc.count[id] || 0;
  let v = w && w[kind];
  if (v && who && typeof v === 'object' && !Array.isArray(v)) v = v[who];
  const e = edition(v, n);
  v = lineOf(Array.isArray(e) && e[0] && typeof e[0] === 'object' ? e[0] : oneOf(e, n));
  return v || null;
}

// ---- 오늘의 계획 ----------------------------------------------------------------------------
function planCtx() {
  const sv = G.state.save;
  return { totalDay: totalDay(sv), week: sv.week, weekday: sv.day, open: openList(), season: !!seasonOf(sv), rider: riderOf(sv), flags: sv.flags, partners: PARTNERS, crew: CREW_IDS };
}
/** 오늘의 계획을 세운다(이미 있으면 그대로). 사건과 목표는 저장의 바탕 시드와 날짜로만 뽑으므로 몇 번을 불러도 같다. */
export function ensurePlan(): TodayPlan {
  const sv = G.state.save;
  sv.today = planDay(sv, planCtx(), GROWTH);
  return sv.today;
}
/** 지금 유효한 오늘의 계획. 없으면 null (연습, 점검용으로 바로 연 영업). */
export function todayPlan(): TodayPlan | null { const sv = G.state.save; return sv.today && sv.today.day === totalDay(sv) ? sv.today : null; }
/** 점검용(?debug=1 의 window.__gb): 오늘의 사건을 지정한다. 인자와 시각은 그날 시드로 굴린다. */
export function forceIncident(id: string | null): TodayPlan {
  const sv = G.state.save, plan = ensurePlan(), def = incDef(id), prng = createRng(daySeed(sv.seedBase, totalDay(sv), SALT.param));
  plan.incident = def ? def.id : null; plan.choice = null;
  plan.param = def ? rollParam(def, planCtx(), prng, {}) : {};
  plan.at = def ? rollShiftAt(def, plan.len, INCIDENTS.rules, prng) : -1;
  return plan;
}
/** 오늘의 근무 길이를 바꾼다. 영업 중 사건의 시각은 길이에 맞는 범위에서 그날 시드로 다시 정한다. */
export function setLen(len: ShiftLen) {
  const sv = G.state.save, plan = todayPlan(); if (!plan || plan.len === len) return;
  const def = incDef(plan.incident);
  plan.len = len;
  if (def) plan.at = rollShiftAt(def, len, INCIDENTS.rules, createRng(daySeed(sv.seedBase, totalDay(sv), 5))); // 소금 5: 길이를 바꾼 날의 사건 시각
}
/** 브리핑에서 보는 선택지: 전부와, 지금 고를 수 있는지, 못 고르는 까닭. */
export function choiceList(def: IncidentDef, hasPartner = true): { c: IncidentChoice; ok: boolean; why: string }[] {
  const sv = G.state.save, open = openChoices(def, { rank: sv.rank, wallet: sv.wallet, owned: sv.owned, hasPartner, open: openList() }, PROGRESSION), T = GU().brief;
  return def.choices.filter(c => !(c.need && c.need.noUnlock && hasUnlock(sv.rank, c.need.noUnlock, PROGRESSION))).map(c => {
    const ok = open.includes(c), n = c.need || {};
    const why = ok ? '' : n.unlock ? fmt(T.needUnlock, { rank: rankName(unlockRank(n.unlock, PROGRESSION)) }) : n.gear ? fmt(T.needGear, { gear: (SHOP.gear.find(g => g.id === n.gear) || { name: '' }).name })
      : n.wallet !== undefined ? fmt(T.needWallet, { won: n.wallet.toLocaleString('en-US') + '원' }) : n.partner ? T.needPartner : '';
    return { c, ok, why };
  });
}
/** 고르지 않았을 때의 선택: 고를 수 있는 것 가운데 첫째. */
export function defaultChoice(def: IncidentDef, hasPartner = true): string | null { const c = choiceList(def, hasPartner).find(x => x.ok); return c ? c.c.id : null; }
/** 오늘의 사건이 브리핑에서 정하는 것(brief, week)이면 그 정의. */
export function briefIncident(): IncidentDef | null { const p = todayPlan(), d = p ? incDef(p.incident) : null; return d && (d.timing === 'brief' || d.timing === 'week') ? d : null; }
/** 오늘의 라이더: 브리핑에서 바꿨으면 그 라이더(재량 riderSay), 아니면 조 편성대로. */
export function todayRider(): string { const p = todayPlan(); return (p && p.rider) || riderOf(G.state.save); }
/** 오늘 결근한 크루 (없으면 null). */
export function absentToday(): string | null { const p = todayPlan(), d = briefIncident(); return p && d && d.mods.some(m => m.type === 'absent') ? p.param.absent || null : null; }
/** 오늘 혼자 근무하기로 했는가 (브리핑에서 고른 선택지에 noPartner 가 있다). */
export function soloToday(): boolean {
  const p = todayPlan(), d = briefIncident();
  if (!p || !d || !p.choice) return false;
  return resolveChoice(d, p.choice, p.param, G.state.save.flags).some(e => 'mod' in e && e.mod.type === 'noPartner');
}

// ---- 결과를 저장에 입히기 ---------------------------------------------------------------------
/** 사건·선택의 결과를 저장에 입힌다: 지갑, 이번 주 급여, 체력, 표시, 호감도. 경험치·수정자·수리는 돌려준 값으로 부른 쪽이 처리한다. */
export function applyOutcome(effects: readonly Effect[], partner: string | null, rider: string | null, cast: readonly string[] = []): EffectOutcome {
  const sv = G.state.save, extra0 = sv.pay.extra;
  const out = applyEffects({ wallet: sv.wallet, pay: sv.pay, stamina: sv.stamina, flags: sv.flags }, effects, { partner, rider, cast, crew: CREW_IDS, staminaMin: 1, staminaMax: tune.staminaStart });
  sv.wallet = out.wallet; sv.pay = out.pay; sv.stamina = out.stamina;
  shiftExtra += out.pay.extra - extra0; // 그날 정산 2쪽 '특근·사건 수당'에 같이 보이게 모은다
  for (const k of out.flagsSet) sv.flags[k] = out.flags[k];
  const today = totalDay(sv), plan = sv.today, src = plan && plan.incident === 'hoesik' ? 'hoesik' : 'incident'; // 사건의 호감도는 신뢰로, 회식 옆자리는 친밀로 (relationships.md 3.2)
  for (const k of out.flagsSet) if (out.flags[k] && sv.flagAt && sv.flagAt[k] === undefined) sv.flagAt[k] = today; // 사건 기억의 날짜 (mem: 조건)
  for (const id of Object.keys(out.aff)) if (sv.aff[id] !== undefined) {
    if (sv.bond) syncAff(sv as unknown as BondSave, id, 'talk', bondCfg()); // 그 전에 오른 몫은 대화로 정리해 두고
    sv.aff[id] += out.aff[id];
    if (sv.bond) syncAff(sv as unknown as BondSave, id, src, bondCfg());
  }
  return out;
}
/** 오늘 사건의 선택으로 이번 주 급여에 더해진 수당 (영업이 시작할 때 0 으로 돌린다: takeShiftExtra). */
let shiftExtra = 0;
/** 영업 전(브리핑 사건)에 더해진 수당을 꺼내고 0 으로 돌린다. 영업이 그날 보고에 더한다. */
export function takeShiftExtra(): number { const n = shiftExtra; shiftExtra = 0; return n; }
/** 사건의 대사·지문 한 줄을 그 근무 중 알림으로 쓸 모양: 크루의 말이면 '이름: 말', 지문이면 그대로. */
export function riderLine(id: string, kind: string, rider: string | null): string | null {
  const line = rider ? incSay(id, kind, rider) : null;
  return line && rider ? `${STORY.crew[rider].name}: ${line}` : null;
}
/** 사건을 기억에 적는다 (log, 쿨다운, 이어질 사건, 표시 inc_<id> · inc_<id>_<선택>). */
export function recordIncident(def: IncidentDef, choice: string | readonly string[] | null, param: Readonly<Record<string, string>>) {
  const sv = G.state.save, td = totalDay(sv);
  const r = remember(sv.inc, def, td, choice, param, createRng(daySeed(sv.seedBase, td, 4))); // 소금 4: 이어질 사건의 날짜
  sv.inc = r.memory;
  for (const f of r.flags) sv.flags[f] = true;
  for (const f of r.clear) delete sv.flags[f];
}
/** 이번 주 내내 가는 수정자 (신메뉴 주간). */
export function weekMods(): Mod[] { const sv = G.state.save; return weekModsFor(INCIDENTS.incidents, sv.inc, (sv.week - 1) * tune.weekDays + 1); }
/** 오늘 영업이 시작할 때 걸려 있는 수정자: 주간 + 브리핑 사건(과 고른 선택지) + 영업 중 사건의 fromStart. */
export function startMods(plan: TodayPlan | null): Mod[] {
  const wm = weekMods(), def = plan ? incDef(plan.incident) : null;
  if (!plan || !def) return wm;
  if (def.timing === 'brief' || def.timing === 'week') return modsFor(def, plan.choice, wm, plan.param);
  if (def.timing === 'shift') return [...wm, ...(def.fromStart || [])];
  return wm;
}
/**
 * 출근: 브리핑 사건의 결과를 입히고 기억에 적는다. 파트너를 정한 뒤, startDay 앞에서 한 번 부른다.
 * @returns 영업이 시작할 때 더할 경험치 (구역 → 양)
 */
export function beginShift(partner: string | null): Partial<Record<StationId, number>> {
  const sv = G.state.save, plan = todayPlan(), def = briefIncident();
  if (!plan || !def) return {};
  const choice = plan.choice || defaultChoice(def, !!partner);
  plan.choice = choice;
  const effects = choice ? resolveChoice(def, choice, plan.param, sv.flags).filter(e => !('mod' in e)) : [];
  const out = applyOutcome(effects, partner, todayRider());
  recordIncident(def, choice, plan.param);
  return out.xp;
}

// ---- 그날의 조정값 ----------------------------------------------------------------------------
/** data/config.json 의 지금 값 가운데 숫자인 것 전부. */
export function plainTune(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of Object.keys(CONFIG)) { const v = CONFIG[k] && CONFIG[k].value; if (typeof v === 'number') out[k] = v; }
  return out;
}
/** 근무 길이를 입힌 영업 시간과 둘째 피크가 있는지. */
export function shiftOfDay(len: ShiftLen): { len: number; peak2: boolean } {
  const sv = G.state.save, T = tune as Loose;
  return shiftLength(cal.dayLength(sv.day, T), cal.peakLength(sv.day, T), tune.peak2Start, shiftDef(len, PROGRESSION));
}
/**
 * 그날 조정값이 data/config.json 과 달라지는 칸만 모은다: 난이도 → 수정자 → 숙련 편의·개인 장비 → 짧은 근무.
 * 보통 난이도에 사건도 편의도 없으면 빈 객체다 (영업은 config.json 의 값을 그대로 읽는다).
 */
export function dayOver(mods: readonly Mod[], len: ShiftLen): Record<string, number> {
  const sv = G.state.save, base = plainTune();
  const e: Record<string, number> = applyMods(applyDifficulty(base, difficultyOf(sv.diff, DIFFICULTY), DIFFICULTY), mods, DIFFICULTY.chanceCap);
  const fw = perk('fry', 'perfectWide'), cw = perk('cone', 'perfectWide');
  if (fw && typeof fw.fryPerfectAdd === 'number') e.fryPerfect += fw.fryPerfectAdd;
  if (cw && typeof cw.conePerfectAdd === 'number') e.conePerfect += cw.conePerfectAdd;
  const insole = gearEffect(sv.owned, 'tiredSlow', SHOP.gear), battery = gearEffect(sv.owned, 'chatTimeAdd', SHOP.gear);
  if (typeof insole === 'number') e.tiredSlow = Math.min(e.tiredSlow, insole);
  if (typeof battery === 'number') e.chatTime += battery;
  if (!shiftOfDay(len).peak2) e.peak2Start = 1e9; // 짧은 근무: 피크는 한 번
  const over: Record<string, number> = {};
  for (const k of Object.keys(e)) if (e[k] !== base[k]) over[k] = e[k];
  return over;
}
export { CREW_SKILLS, DIFFICULTY, GROWTH, INCIDENTS, PROGRESSION, SHOP };
