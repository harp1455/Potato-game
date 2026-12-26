import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { events } from '../core/env';
import { rng } from '../core/rng';
import { C, UI, clamp, won } from '../render/art';
import { sfx } from '../audio/sfx';
import { burst, floatText } from '../render/fx';
import { relStage } from '../relationship/rel';
import { gradeOf, isOpen, rainToday, riderOf, seasonOf, totalDay } from './calendar';
import * as cal from '../game/calendar';
import * as menu from '../game/menu';
import * as ord from '../game/orders';
import * as rate from '../game/rating';
import * as sh from '../game/shift';
import type { Tune } from '../game/tune';
import { closeDay } from '../game/growth';
import { adjustForPartner, modsOf, openChoices, repairSec, resolveChoice, shiftIncidentDue } from '../game/incidents';
import { emptyTally, shiftDef } from '../game/progression';
import { riderStyle, specialtyCharges, specialtyEffect, teamworkBonus, teamworkLevel } from '../game/crewskills';
import { goalProgress } from '../game/goals';
import { rotate } from '../game/bond';
import { nextLine } from '../game/lines';
import { callLines, dailyLine, lineState, workLines } from '../relationship/lines';
import { syncDay } from '../narrative/arc';
import { persist } from '../save/save';
import { gearEffect } from '../game/economy';
import type { Mod, StationId } from '../game/growth-types';
import { CREW_SKILLS, DIFFICULTY, GROWTH, GU, INCIDENTS, PROGRESSION, SHOP, applyOutcome, dayOver, fmt, pp, incDef, incInfo, incSay, openList, perk, plainTune, recordIncident, riderLine, shiftOfDay, startMods, takeShiftExtra, todayPlan } from './growth';
// 숫자 규칙(가격, 세트 할인, 피크, 주문 뽑기, 인내, 평가)은 game/ 의 순수 함수에 있다. 여기는 하루 상태를 바꾸고 소리와 효과를 낸다.
// 그날의 조정값: 난이도·사건·숙련 편의가 바꾼 칸(d.over)이 있으면 그것을 덮어쓴 값, 없으면 data/config.json 그대로(tune).
const merged = new WeakMap<object, Loose>();
/** 그 근무의 조정값. 보통 난이도에 사건도 편의도 없으면 tune 그대로다. */
export function TT(d: Loose): Loose {
  const o = d && d.over;
  if (!o || !d.hasOver) return tune;
  let m = merged.get(o);
  if (!m) { m = { ...plainTune(), ...o }; merged.set(o, m); }
  return m;
}
const T = tune as Tune;
/** 고장 난 구역이 막는 메뉴 (그 메뉴가 든 주문은 수리가 끝날 때까지 인내가 줄지 않는다). */
const BLOCKS: Record<string, string[]> = { grill: ['burger', 'burger_np', 'double', 'season'], fry: ['fries'], drink: ['drink'], cone: ['cone'] };
const ITEM_XP: Record<string, [StationId, string]> = { burger: ['assemble', 'burger'], burger_np: ['assemble', 'burger'], double: ['assemble', 'burger'], season: ['assemble', 'burger'], fries: ['fry', 'basket'], drink: ['drink', 'cup'], cone: ['cone', 'done'] };
/** 숙련 경험치 집계에 행동 하나를 더한다. who: own(내가 함) · partner(파트너가 담당으로 함) · helped(도움으로 받음). */
function tl(d: Loose, who: 'own' | 'partner' | 'helped', st: StationId, action: string, n = 1) { const m = d.tally[who]; (m[st] || (m[st] = {}))[action] = ((m[st] || {})[action] || 0) + n; }
function setOver(d: Loose) { d.over = dayOver(d.mods, d.shift); d.hasOver = Object.keys(d.over).length > 0; }
// 하루 영업의 규칙
// ---- 하루 ---------------------------------------------------------------------------------
const ITEM_NAMES: Record<string, string> = { burger: '골든번버거', burger_np: '골든번(피클 빼기)', double: '더블치즈번', fries: '감자튀김', drink: '음료', cone: '아이스크림 콘' };
export const ITEMS = menu.ITEMS;
export const BURGERS = menu.BURGERS;
export function itemName(id: string) { return id === 'season' ? (G.curSeason ? G.curSeason.name : '시즌 메뉴') : ITEM_NAMES[id]; }
export function recOf(id: string) { return id === 'season' ? (G.curSeason ? G.curSeason.recipe : []) : STORY.recipes[id]; }
export function ingName(id: string) { return id === 'special' ? (G.curSeason ? G.curSeason.specialName : '시즌 재료') : STORY.ingredients[id]; }
export const JOB_NAMES: Record<string, string> = { patty: '패티', fries: '감자튀김', drink: '음료', cone: '콘' };
export function priceOf(id: string) { return menu.priceOf(id, T); }
export function itemOpen(id: string) { return id === 'season' ? isOpen('season') : id === 'cone' ? isOpen('cone') : id === 'double' ? isOpen('double') : id === 'burger_np' ? isOpen('custom') : true; }
/** 그 근무의 시각 sec 에 알림(toast, 담담한 안내는 info) 또는 파트너 말풍선(bubble)을 띄우도록 걸어 둔다. text 가 없으면 아무것도 안 한다. */
function later(d: Loose, sec: number, text: string | null, kind: 'toast' | 'bubble' | 'info' = 'toast') { if (text) d.later.push({ at: sec, text, kind }); }
/** 브리핑에서 정한 사건의 대사를 그 근무에 걸어 둔다: 라이더의 한마디, 점장의 말, 파트너의 말과 마무리. */
function briefLines(d: Loose, id: string, choice: string) {
  const r = d.rider, p = d.partner;
  if (id === 'rain') later(d, 3, riderLine(id, choice === 'towel' || choice === 'umbrella' ? choice : 'rider', r)); // 수건·우산을 받은 라이더, 아니면 비 오는 날의 라이더
  else later(d, 3, riderLine(id, 'riderSay', r));
  if (id === 'absent' && !p) later(d, 3, riderLine(id, 'solo', r)); // 혼자 근무를 고른 날
  if (id === 'equip_replace') later(d, 1.5, incSay(id, 'boss', choice === 'sign' ? 'done' : choice === 'ask' ? 'first' : null));
  if (!p) return;
  if (id === 'stock_short' && choice === 'errand') { const e = incSay(id, 'errand', p); if (e) d.bubble = { text: e, t: 4, age: 0 }; return; }
  if (id === 'group_order') return; // 단체 주문의 말은 표가 들어올 때와 다 나갈 때 (spawnBig, serve)
  if (id === 'hq_inspection') { later(d, d.len * 0.35, incSay(id, 'say', p), 'bubble'); later(d, Math.max(5, d.len - 6), incSay(id, 'done', p), 'bubble'); return; }
  later(d, 4.5, incSay(id, 'say', p), 'bubble');
}
/**
 * 하루 영업을 시작한다. partner 가 null 이면 혼자 근무.
 * @param preXp 브리핑 사건이 준 경험치 (구역 → 양)
 */
export function startDay(partner: Loose, preXp: Loose = {}) {
  const sv = G.state.save, first = totalDay(sv) === 1, perks0 = (partner && STORY.crew[partner].perks) || {}, perks = { ...perks0, runs: sh.partnerJobs(perks0.runs || [], first) }; // 첫날 감자튀김은 플레이어 몫
  const between = partner ? lineState(partner) : { stage: 0, dating: false, tense: false }, tired = sh.isTired(sv.stamina, T), tiredPool = partner && tired && !between.tense ? workLines(partner, 'tired') : []; // 다투는 날의 첫마디는 서먹한 인사가 먼저
  const plan = todayPlan(), def = plan ? incDef(plan.incident) : null, shift = plan ? plan.len : 'normal', mods: Mod[] = startMods(plan), SL = shiftOfDay(shift);
  const rider = (plan && plan.rider) || riderOf(sv), pLv = partner ? teamworkLevel(partner, sv.count[partner] || 0, CREW_SKILLS) : 0, rLv = teamworkLevel(rider, sv.rideCount[rider] || 0, CREW_SKILLS), tb = teamworkBonus(pLv, rLv, CREW_SKILLS);
  const uses = (st: StationId, id: string) => { const p = perk(st, id); return p ? (typeof p.uses === 'number' ? p.uses : 1) : 0; };
  const gq = perk('grill', 'queue2') || perk('grill', 'queue1'), dq = perk('drink', 'queue1'), two = perk('drink', 'twoCups'), big = modsOf(mods, 'bigOrder')[0], fc = modsOf(mods, 'forceCustom')[0];
  const charges = specialtyCharges(partner, { totalDay: totalDay(sv), count: partner ? sv.count[partner] || 0 : 0, streak: partner && sv.streak.partner === partner ? sv.streak.n + 1 : 1, practice: false }, CREW_SKILLS);
  const zero = () => Object.fromEntries(ITEMS.map(k => [k, 0]));
  G.curSeason = seasonOf(sv);
  G.state.d = {
    partner, perks, rider, riderPts: 0, chat: null, chatDone: false, time: 0, len: SL.len, peakLen: cal.peakLength(sv.day, T),
    orders: [null, null, null, null], ghosts: [], spawnT: 1.5, spawned: 0, served: 0, lost: 0, qsum: 0, n: 0, wastes: 0,
    sold: zero(), income: 0, tips: 0, discount: 0, fee: 0, bonus: 0, shown: 0,
    shelf: zero(), pop: {}, patty: tune.pattyStart, stack: [],
    grill: 0, fry: { s: 'idle', t: 0 }, drink: 0, cone: { tier: 0, phase: rng(), tiers: [], res: null, resT: 0 },
    popup: null, popT: 0, peek: 0, ptask: null, bubble: { text: partner ? (tiredPool.length ? dailyLine(partner, 'tired', tiredPool) : dailyLine(partner, 'start', workLines(partner, 'start'))) : '', t: partner ? 4 : 0, age: 0 }, toast: { text: '', t: 0, kind: 'info', age: 0 }, toastWait: null, // toastWait: 나쁜 알림 뒤에서 기다리는 알림
    wasPeak: false, banner: 0, tutorial: first && !sv.flags.tut_played, // 연습을 안 한 사람: 첫 주문부터 다음 칸을 늘 짚어 준다
    guide: first, idle: 0, // 첫날은 누구나: 재료를 틀렸거나 손이 멈췄을 때만 짚어 준다 (idle = 마지막으로 누른 뒤 지난 시간)
    shake: 0, help: 0, helpTold: false, helped: 0, perfects: 0, reply: null,
    slow: 1, tired, between, wet: rainToday(), // between: 오늘 그 파트너와의 사이 (사귀는 중, 다투는 중). wet: 비 오는 날의 창밖
    wrongTold: false, plate: 0, pperfects: 0, pmade: 0, full: {}, coopTold: false, eyeN: 0, eyeT: 0, lateT: 0, // 잘못 쌓은 접시, 파트너의 완벽, 구역마다 지금 조리의 전체 시간, 같이 하기, 눈 맞춤, 늦게 오는 도움
    // 3단계: 난이도, 근무 길이, 그날의 수정자, 숙련 집계, 특기, 사건, 숙련 편의
    diff: sv.diff, shift, mods, over: {}, hasOver: false, tally: emptyTally(), fastN: 0, promoSold: 0, promo: plan ? plan.promo : null, goal: plan ? plan.goal : null,
    spec: { left: charges, t: 0, max: 0, used: false }, pLv, rLv, freeze: 0, lastDel: -99, pair: false,
    inc: def && def.timing === 'shift' ? { id: def.id, at: plan!.at, state: 'wait' } : null, incHud: def && def.timing !== 'shift' && def.timing !== 'scene' && def.announce ? incInfo(def.id).hud : '',
    modal: null, down: null, away: partner ? modsOf(mods, 'partnerAway').reduce((a, m) => a + m.sec, 0) : 0, forgive: modsOf(mods, 'wasteForgive').reduce((a, m) => a + m.n, 0),
    big: big ? { n0: big.tickets, left: big.tickets, each: big.itemsEach, pat: big.patienceMul, tip: big.tipEach, noClaim: big.noClaim } : null, forceCustom: fc ? (fc.untilSec === undefined ? 1e9 : fc.untilSec) : 0,
    pk: { undo: sh.undoCount(tune.undoBase, uses('assemble', 'undo')), recheck: uses('assemble', 'recheck'), again: uses('assemble', 'again'), catch: uses('cone', 'catch'), gq: gq && typeof gq.queue === 'number' ? gq.queue : 0, dq: dq && typeof dq.queue === 'number' ? dq.queue : 0,
      cups: two && typeof two.cups === 'number' ? two.cups : 1, serveAll: !!perk('service', 'serveAll'), quick: !!perk('delivery', 'quickPick'), burnWarn: (() => { const p = perk('fry', 'burnWarn'); return p && typeof p.warnSec === 'number' ? p.warnSec : 0; })() },
    queue: { grill: 0, drink: 0 }, lastBurger: null, burnTold: false, doneT: { grill: -99, drink: -99 },
    said: {}, // 이번 근무에 한 한마디 (줄 -> 횟수): 같은 줄은 lineCap 번까지
    later: [], extraIn: takeShiftExtra(), // later: 정해진 시각에 띄울 알림·말풍선 (사건 대사). extraIn: 브리핑 사건이 이번 주 급여에 더한 수당
  };
  const d = G.state.d;
  setOver(d);
  if (def && plan && (def.timing === 'brief' || def.timing === 'week') && plan.choice) briefLines(d, def.id, plan.choice);
  if (partner && sv.flags.hoesik_missed_day === totalDay(sv)) { delete sv.flags.hoesik_missed_day; const l = incSay('hoesik', 'skipped', partner); if (l) d.bubble = { text: l, t: 4, age: 0 }; } // 어제 회식에 안 온 날
  else if (partner && charges === 0 && totalDay(sv) >= CREW_SKILLS.specialty.fromDay) { const r = STORY.growth && STORY.growth.specialty && STORY.growth.specialty.rest && STORY.growth.specialty.rest[partner]; if (r) d.bubble = { text: r, t: 4, age: 0 }; } // 특기를 못 쓰는 날(관철의 사흘째)
  for (const k of Object.keys(preXp)) d.tally.flat[k] = (d.tally.flat[k] || 0) + preXp[k];
  const P = GU().play;
  [first && perks0.runs && perks.runs.length < perks0.runs.length ? P.firstFry : null, between.tense ? fmt(P.tense, { name: pp(STORY.crew[partner!].name, '이랑', '랑') }) : null, tired ? P.tired : null]
    .filter(x => x).forEach((x, i) => later(d, 0.6 + i * 3.2, x as string, 'info')); // 오늘 달라진 것 안내: 하나씩 차례로
  d.slow = (tired ? TT(d).tiredSlow : 1) * (perks.stationMul || 1);
  d.help = Math.max(tb.helpStart, modsOf(mods, 'helpStart').reduce((a, m) => Math.max(a, m.value), 0));
  if (!partner) d.help = 0;
}
/** 그날의 평가 등급 (난이도가 문턱을 올렸으면 그 문턱으로). */
export function gradeOfDay(d: Loose, score: number) { return rate.gradeOf(score, TT(d)); }
/** 오늘 고른 목표의 지금 진행. 목표가 없으면 null. */
export function goalNow(d: Loose): { def: Loose; now: number; need: number; done: boolean } | null {
  const def = d.goal ? PROGRESSION.goals.list.find(g => g.id === d.goal) : null;
  if (!def) return null;
  return { def, ...goalProgress(def, goalTally(d, gradeOfDay(d, rating(d))), { week: G.state.save.week, len: d.shift }, PROGRESSION.gradePoints.A) };
}
function goalTally(d: Loose, grade: string) {
  return { fast: d.fastN, lost: d.lost, wastes: d.wastes, perfects: d.perfects, gradeIdx: rate.GRADES.indexOf(grade as rate.Grade), total: d.income + d.tips - d.wastes * tune.wasteCost, helped: d.helped, riderPts: d.riderPts, sold: d.sold, promoSold: d.promoSold, specialUsed: d.spec.used };
}
export function inPeak(d: Loose) {
  return ord.inPeak(d.time, d.peakLen, TT(d));
}
export function runs(d: Loose, what: Loose) { return (d.perks.runs || []).includes(what); } // 파트너가 맡은 일인가
/** 지금 파트너와 같이 쓰는 구역인가: 파트너가 맡은 일이고, 파트너가 자리에 있다. 플레이어가 눌러 거들 수 있다. */
export function together(d: Loose, job: string): boolean { return !!d.partner && runs(d, job) && !(d.away > 0); }
/** 이번 근무에서 덜 쓴 한마디 하나. 목록의 줄을 모두 lineCap 번씩 했으면 빈 글자 (그때는 말하지 않는다). 시작 자리는 날마다 다르고, 난수는 쓰지 않는다. */
function lineOf(d: Loose, pool: readonly string[], start = totalDay(G.state.save)) { return nextLine(pool, (d.said = d.said || {}), start, tune.lineCap) || ''; }
function say(d: Loose, key: Loose) { if (d.partner) sayText(d, lineOf(d, workLines(d.partner, key))); }
function sayText(d: Loose, text: Loose) { if (d.partner && text) d.bubble = { text, t: 4, age: 0 }; }
function note(d: Loose, s: Loose, kind = 'info') { const r = sh.pushToast(d.toast, d.toastWait, { text: String(s), t: Math.max(2.4, String(s).length / 11), kind, age: 0 }, tune.fxToastHold); d.toast = r.cur; d.toastWait = r.wait; } // 긴 지문은 읽을 만큼 오래. 나쁜 알림은 잠깐 지킨다
export function rating(d: Loose) { return rate.rating(d, TT(d)); } // 완벽한 감자튀김과 콘은 가산점 (하루 상한까지)
function waste(d: Loose, why: Loose) {
  if (d.practice) { d.shake = 0.3; note(d, STORY.tutorial.ui.waste); sfx.tap(); return; } // 연습: 폐기도 감점도 없다
  if (d.forgive > 0) { d.forgive--; d.shake = 0.3; note(d, GU().play.forgive); sfx.tap(); return; } // 본사 점검 날 '한 번 더 점검': 폐기 한 번은 넘어간다
  d.wastes++; d.shake = 0.3; note(d, why, 'bad'); sfx.bad();
}
export function demand(d: Loose, id: string) { return d.orders.reduce((a: Loose, o: Loose) => a + (o ? o.items.filter((it: Loose) => it.id === id && !it.done).length : 0), 0); }
export function ready(d: Loose, o: Loose) { // 남은 메뉴가 전부 선반에 있는가
  const need: Record<string, number> = {};
  for (const it of o.items) if (!it.done) need[it.id] = (need[it.id] || 0) + 1;
  return Object.keys(need).every(id => d.shelf[id] >= need[id]);
}
function addShelf(d: Loose, id: string, n = 1) { d.shelf[id] += n; d.pop[id] = 0.3; }
function genOrder(d: Loose) {
  const sv = G.state.save; let items, delivery = false;
  const teach = d.tutorial && d.spawned < tune.tutorialOrders;
  if (teach && d.spawned === 0) items = ['burger'];
  else if (teach && d.spawned === 1) items = ['burger', 'fries', 'drink'];
  else {
    let pool = ord.orderPool({ cone: isOpen('cone'), double: isOpen('double'), season: isOpen('season') }, TT(d));
    if (d.promo) pool = pool.map(([items, w]) => [items, items.includes(d.promo) ? w * PROGRESSION.promo.weightMul : w] as const); // 오늘의 프로모션: 그 메뉴가 든 주문이 는다
    const pick = () => ord.pickWeighted(pool, rng());
    const style = riderStyle(d.rider, d.rLv, CREW_SKILLS), pending = d.orders.filter((o: Loose) => o && o.delivery).length;
    const cap = style ? (style.maxPending !== undefined ? style.maxPending : style.bundleMax !== undefined ? style.bundleMax : 99) : 99; // 라이더의 방식: 한 건씩(대헌) · 묶음(태범)
    let want = false;
    if (isOpen('delivery')) { if (d.pair) { want = true; d.pair = false; } else want = rng() < TT(d).deliveryRate; }
    if (want && pending < cap) {
      delivery = true; items = pick().concat(pick()).slice(0, ord.DELIVERY_MAX_ITEMS);
      if (style && style.pairChance && pending + 1 < cap && rng() < style.pairChance) d.pair = true; // 묶음 배달: 다음 손님도 배달로 붙어서 온다
    } else items = pick().slice();
    const force = d.forceCustom > 0 && d.time < d.forceCustom; // 재고 부족: 피클 빼기로만 받는다
    if (isOpen('custom')) items = items.map((id: Loose) => (id === 'burger' && (rng() < TT(d).customChance || force) ? 'burger_np' : id));
  }
  let kind = 'normal', bit = null;
  if (!delivery && items.length === 1 && items[0] === 'cone' && rng() < tune.gagChance) kind = 'choco';
  else if (!delivery && !teach && rng() < tune.bitChance) { kind = 'bit'; bit = STORY.bits[Math.floor(rng() * STORY.bits.length)]; } // 손님의 한마디
  const pat = ord.patienceOf({ peak: inPeak(d), day: sv.day, week: sv.week, patienceMul: d.perks.patienceMul, delivery, riderBoost: d.rider === 'taebeom', teach }, TT(d)) * (delivery ? teamworkBonus(0, d.rLv, CREW_SKILLS).deliveryPatienceMul : 1);
  return { items: items.map((id: Loose) => ({ id, done: false })), kind, delivery, pat, patMax: pat, look: Math.floor(rng() * 10), born: d.time, enter: 0, auto: 0, bit, say: null as Loose };
}
function spawn(d: Loose) {
  const i = d.orders.indexOf(null);
  if (i < 0) return false;
  const o = genOrder(d); d.orders[i] = o; d.spawned++;
  if (o.kind === 'choco') { o.say = { text: STORY.customerLines.choco, t: 4 }; d.reply = { t: 1.3, text: d.partner ? lineOf(d, workLines(d.partner, 'choco'), d.n || 0) : '' }; }
  if (o.kind === 'bit') { o.say = { text: o.bit.say, t: 4.5 }; d.reply = { t: 1.5, text: d.partner ? o.bit.re[d.partner] : '' }; }
  if (o.delivery && d.pair) d.spawnT = Math.min(d.spawnT, 1.5);
  if (o.delivery) { const rc = STORY.crew[d.rider]; const l = callLines(d.rider), k = Math.floor(rng() * l.length); note(d, `${rc.name}: ${nextLine(l, (d.said = d.said || {}), k, 99) || ''}`, 'good'); } // 덜 쓴 콜부터
  if (d.tutorial && d.spawned === 2 && d.partner) { if (!runs(d, 'drink')) d.ptask = { id: 'drink', t: 1.5, max: 1.5 }; say(d, 'assist'); } // 첫날 세트의 음료는 파트너가 내 준다
  return true;
}
function spawnBig(d: Loose) { // 단체 주문: 첫 피크가 지난 뒤 빈 자리에 한 건씩. 오래 기다려 주고, 놓쳐도 클레임이 아니다
  const i = d.orders.indexOf(null);
  if (i < 0) return;
  const pool = ord.orderPool({ cone: isOpen('cone'), double: isOpen('double'), season: isOpen('season') }, TT(d));
  let items: string[] = [];
  while (items.length < d.big.each) items = items.concat(ord.pickWeighted(pool, rng()));
  items = items.slice(0, d.big.each);
  const pat = ord.patienceOf({ peak: false, day: G.state.save.day, week: G.state.save.week, patienceMul: d.perks.patienceMul }, TT(d)) * d.big.pat;
  d.orders[i] = { items: items.map(id => ({ id, done: false })), kind: 'normal', delivery: false, pat, patMax: pat, look: Math.floor(rng() * 10), born: d.time, enter: 0, auto: 0, bit: null, say: null, big: true };
  if (d.big.left === d.big.n0) sayText(d, incSay('group_order', 'say', d.partner)); // 첫 장이 들어올 때 파트너가 한마디
  d.spawned++; d.big.left--; note(d, GU().play.groupIn, 'good');
}
export function serve(d: Loose, i: Loose, byPartner?: Loose) {
  const o = d.orders[i]; if (!o) return;
  let gave = false;
  for (const it of o.items) if (!it.done && d.shelf[it.id] > 0) { d.shelf[it.id]--; it.done = true; gave = true; }
  if (!gave) { note(d, '준비된 메뉴가 없어요'); return; }
  sfx.tap();
  if (!o.items.every((it: Loose) => it.done)) return;
  const ids = o.items.map((it: Loose) => it.id), x = 96 + i * 176;
  const bill = menu.orderPay(ids, T);
  let pay = bill.pay; d.discount += bill.discount;
  ids.forEach((id: Loose) => d.sold[id]++);
  if (d.perks.payMul) { const b = menu.payBonus(pay, d.perks.payMul); d.bonus += b; pay += b; }
  if (o.delivery) { const f = menu.deliveryFee(d.rider === 'daeheon', T); d.fee += f; pay += f; d.riderPts++; }
  const fast = o.lockFast || ord.servedFast(o.pat, o.patMax, tune.fastFrac);
  // 3단계: 숙련 집계, 사건·프로모션·라이더 방식의 팁
  tl(d, byPartner && !o.delivery ? 'partner' : 'own', 'service', 'serve'); if (fast) { d.fastN++; tl(d, byPartner && !o.delivery ? 'partner' : 'own', 'service', 'fast'); }
  let extraTip = 0;
  for (const m of modsOf(d.mods as Mod[], 'tipPerItem')) extraTip += ids.filter((id: Loose) => id === m.item).length * m.add;
  if (d.promo) { const n = ids.filter((id: Loose) => id === d.promo).length; d.promoSold += n; extraTip += n * PROGRESSION.promo.tipPerItem; }
  if (o.big) { extraTip += d.big ? d.big.tip : 0; if (d.big && d.big.left <= 0 && !d.orders.some((x: Loose, j: number) => x && x.big && j !== i)) later(d, d.time + 1.2, incSay('group_order', 'done', d.partner), 'bubble'); } // 단체 주문이 다 나갔다
  if (o.kind === 'bit') { const b = gearEffect(G.state.save.owned, 'bitTip', SHOP.gear); if (typeof b === 'number') extraTip += b; }
  if (o.delivery) {
    tl(d, 'own', 'delivery', 'serve');
    for (const m of modsOf(d.mods as Mod[], 'deliveryTip')) extraTip += m.add;
    const style = riderStyle(d.rider, d.rLv, CREW_SKILLS);
    if (style && style.expressTip && o.pat / o.patMax >= (style.expressFrac || 0)) { extraTip += style.expressTip; floatText(fmt(GU().play.express, { won: won(style.expressTip) }), x, 326, C.mint); }
    if (style && style.bundleTip && d.time - d.lastDel <= (style.bundleWait || 0)) { extraTip += style.bundleTip; floatText(fmt(GU().play.bundle, { won: won(style.bundleTip) }), x, 326, C.mint); d.lastDel = -99; } else d.lastDel = d.time;
  }
  d.tips += extraTip;
  d.income += pay; d.qsum += fast ? 1 : tune.slowQuality; d.n++; d.served++;
  floatText('+' + won(pay), x, 420, C.sun); burst('coin', x, 440, 6);
  if (fast) {
    const tip = tune.tipFast * (d.perks.tipMul || 1) * (o.tipMul || 1); d.tips += tip;
    floatText('팁 +' + won(tip), x, 376, C.mint); burst('star', x, 400, 3);
    if (rng() < 0.25 || byPartner) say(d, 'good');
  }
  const word = !o.delivery && rng() < tune.thanksChance ? (fast ? STORY.thanks : STORY.grumble)[Math.floor(rng() * (fast ? STORY.thanks : STORY.grumble).length)] : null;
  d.ghosts.push({ look: o.look, delivery: o.delivery, x, t: 0, word });
  d.orders[i] = null; sfx.serve(); events.push('serve');
}
export function tapIngredient(d: Loose, what: Loose) {
  const st = d.stack;
  if (what === 'trash') { if (st.length) { clearStack(d); note(d, '만들던 버거를 버렸어요'); sfx.tap(); } return; }
  if (what === 'undo') { // 되돌리기: 맨 위 재료를 다시 뺀다. 누구나 undoBase 번, 조립 Lv2 부터 더 많이
    if (!st.length) return;
    if (d.pk.undo <= 0) { note(d, GU().play.undoNone); return; }
    const top = st.pop(); if (top.id === 'patty') d.patty++;
    if (!st.length) d.wrongTold = false;
    if (!d.practice) d.pk.undo--; note(d, GU().play.undo); sfx.tap(); return;
  }
  if (what === 'again') { // 조립 Lv6 '한 번 더': 방금 만든 버거를 다시 쌓는다 (마지막 번은 직접 덮는다)
    const rec = d.lastBurger && itemOpen(d.lastBurger) ? recOf(d.lastBurger) : null, need = rec ? rec.filter((x: Loose) => x === 'patty').length : 0;
    if (!rec || st.length || d.pk.again <= 0 || d.patty < need) { note(d, GU().play.againNone); return; }
    d.patty -= need; d.stack = rec.slice(0, -1).map((id: Loose) => ({ id, age: 0 })); d.pk.again--; sfx.drop(2); return;
  }
  if (what === 'bun') {
    if (!st.length) { st.push({ id: 'bun', age: 0 }); sfx.drop(0); return; }
    const key = st.map((s: Loose) => s.id).concat('bun').join(',');
    const made = BURGERS.find(id => itemOpen(id) && recOf(id).join(',') === key);
    if (made) { addShelf(d, made); tl(d, 'own', 'assemble', 'burger'); d.lastBurger = made; sfx.ready(); burst('star', 174, 930, 6); note(d, itemName(made) + ' 완성!', 'good'); }
    else if (d.pk.recheck > 0 && !d.practice) { d.pk.recheck--; note(d, GU().play.recheck); sfx.tap(); return; } // 조립 Lv4 '한 번 더 확인': 한 번은 폐기하지 않고 알려 준다
    else waste(d, '레시피와 달라요. 폐기했어요');
    clearStack(d); return;
  }
  if (!st.length) { note(d, '먼저 번을 깔아 주세요'); return; }
  if (st.length >= tune.stackMax) { note(d, '더 못 쌓아요. 번으로 덮어 주세요'); return; }
  if (what === 'patty') {
    if (d.patty <= 0) { note(d, runs(d, 'patty') ? '패티 굽는 중이에요. 조금만요!' : '패티가 없어요. 그릴에서 구워 주세요', 'bad'); return; }
    d.patty--;
  } else if (what === 'special' && !G.curSeason) { note(d, `시즌 재료는 ${tune.seasonWeek}주차에 열려요`); return;
  } else if ((what === 'cheese' || what === 'ketchup') && !isOpen('double')) { note(d, `${STORY.ingredients[what]}: ${tune.dayDouble}일차에 열려요`); return; }
  st.push({ id: what, age: 0 }); sfx.drop(st.length);
  if (stackWrong(d)) wrongIngredient(d);
}
function clearStack(d: Loose) { d.stack = []; d.wrongTold = false; }
/** 지금 만들 수 있는 버거의 레시피: 주문이 남은 것부터. */
function openRecipes(d: Loose): string[][] { const need = (id: string) => (demand(d, id) > d.shelf[id] ? 0 : 1); return BURGERS.filter(itemOpen).sort((a, b) => need(a) - need(b)).map(recOf); }
/** 쌓던 버거가 열려 있는 어느 레시피와도 맞지 않는가 (피클 빼기도 레시피 하나다). 화면이 접시와 되돌리기·버리기를 붉게 짚는다. */
export function stackWrong(d: Loose): boolean { return !sh.stackOk(d.stack.map((x: Loose) => x.id), openRecipes(d)); }
/** 틀린 접시에서 지금 누를 버튼: 되돌리기 한 번이면 되면 되돌리기, 아니면 버리기. */
export function fixButton(d: Loose): 'undo' | 'trash' { return d.pk.undo > 0 && sh.wrongDepth(d.stack.map((x: Loose) => x.id), openRecipes(d)) <= d.pk.undo ? 'undo' : 'trash'; }
function wrongIngredient(d: Loose) { // 틀린 재료를 올린 순간: 접시는 늘 흔들리고, 알림과 파트너의 한마디는 버거 하나에 한 번
  d.plate = tune.fxPlate;
  if (d.wrongTold || d.practice) return; // 연습에서는 성도의 말풍선이 알려 준다
  d.wrongTold = true;
  const P = GU().play, want = sh.expectedNext(d.stack.map((x: Loose) => x.id), openRecipes(d));
  note(d, `${want === 'bun' ? P.wrongTop : want ? fmt(P.wrong, { name: ingName(want) }) : P.wrongAny} ${fixButton(d) === 'undo' ? P.fixUndo : P.fixTrash}`, 'bad'); sfx.bad(); say(d, 'wrong');
}
const JOB_OF: Record<string, string> = { grill: 'patty', fry: 'fries', drink: 'drink', cone: 'cone' };
/** 그 구역에서 내 조리를 시작한다. 전체 시간은 d.full 에 적어 진행 막대가 읽는다. 파트너 담당 구역이면 같이 해서 빨라진다. */
function cookStart(d: Loose, st: 'grill' | 'fry' | 'drink'): number {
  const co = together(d, JOB_OF[st]), t = (st === 'grill' ? tune.grillTime : st === 'fry' ? tune.fryTime : tune.drinkTime) * sh.cookMul(d.slow, co, T);
  if (co && !d.coopTold) { d.coopTold = true; note(d, fmt(GU().play.coop, { name: pp(STORY.crew[d.partner].name, '이랑', '랑') }), 'good'); }
  return (d.full[st] = t);
}
/** 파트너가 그 구역에서 하고 있는 일에 손을 보탠다: 한 번에 한 번, 남은 시간이 줄고 숙련 경험치는 내 것으로 쌓인다. 거들었으면 참. */
function lendHand(d: Loose, st: string): boolean {
  const k = d.ptask;
  if (!k || k.id !== JOB_OF[st] || k.hand || !together(d, k.id)) return false;
  k.hand = true; k.t *= tune.coopRush; note(d, fmt(GU().play.coopHand, { name: pp(STORY.crew[d.partner].name, '이랑', '랑') }), 'good'); sfx.tap();
  return true;
}
export function tapStation(d: Loose, what: Loose) {
  if (d.down && d.down.station === what) return note(d, fmt(GU().play.down, { station: pp(GU().stationJosa[what], '은', '는') }), 'bad'); // 고장 난 구역은 수리가 끝날 때까지 못 쓴다
  if (what === 'grill') {
    if (d.grill > 0) { if (d.queue.grill < d.pk.gq) { d.queue.grill++; note(d, GU().play.queued); sfx.tap(); } return; } // 그릴 Lv2 '패티 미리 올리기'
    if (lendHand(d, what)) return;
    if (d.patty > tune.pattyMax - tune.grillBatch) return note(d, '패티는 충분해요');
    d.grill = cookStart(d, 'grill'); sfx.tap();
  } else if (what === 'fry') {
    const f = d.fry;
    if (f.s === 'idle') { if (lendHand(d, what)) return; if (d.shelf.fries >= tune.friesMax) return note(d, '감자튀김은 충분해요'); f.s = 'cook'; f.t = cookStart(d, 'fry'); sfx.tap(); }
    else if (f.s === 'cook') note(d, '아직 덜 익었어요');
    else if (f.s === 'done') {
      addShelf(d, 'fries', Math.min(tune.fryBatch, tune.friesMax - d.shelf.fries)); f.s = 'idle'; tl(d, 'own', 'fry', 'basket');
      if (tune.fryBurn - f.t <= TT(d).fryPerfect) { gotPerfect(d, 'fry', tune.tipFries, '완벽한 타이밍!'); burst('star', 130, 1130, 8); }
      else sfx.ready();
    }
    else { f.s = 'idle'; sfx.tap(); }
  } else if (what === 'drink') {
    if (d.drink > 0) { if (d.queue.drink < d.pk.dq) { d.queue.drink++; note(d, GU().play.queued); sfx.tap(); } return; } // 음료 Lv2 '한 잔 더 예약'
    if (lendHand(d, what)) return;
    if (d.shelf.drink >= tune.drinkMax) return note(d, '음료는 충분해요');
    d.drink = cookStart(d, 'drink'); sfx.tap();
  }
}
function gotPerfect(d: Loose, st: StationId, tip: number, word: string) { // 완벽한 감자튀김과 콘: 가산점(하루 상한까지)과 팁
  const b0 = rate.perfectBonus(d, T); d.perfects++; tl(d, 'own', st, 'perfect'); d.tips += tip;
  const got = Math.round((rate.perfectBonus(d, T) - b0) * 10) / 10;
  note(d, `${word} ${got > 0 ? `가산점 +${got} · ` : ''}팁 +${won(tip)}`, 'good'); sfx.serve();
}
export function openPopup(d: Loose, which: Loose) {
  if (which === 'cone') {
    if (!isOpen('cone')) return note(d, `콘 기계는 ${tune.dayCone}일차에 열려요`);
    if (d.down && d.down.station === 'cone') return note(d, fmt(GU().play.down, { station: pp(GU().stationJosa.cone, '은', '는') }), 'bad');
  }
  if (d.popup === which) { d.popup = null; return; }
  d.popup = which; d.popT = 0; sfx.tap();
}
function coneSpeed(d: Loose) {
  const sv = G.state.save;
  const e = specNow(d);
  return Math.min(TT(d).coneSpeedCap, TT(d).coneSpeed * (1 + tune.coneTierUp * d.cone.tier) * (1 + tune.coneWeekUp * (sv.week - 1))) * (e && e.coneSpeedMul ? e.coneSpeedMul : 1) * (together(d, 'cone') ? tune.coopCone : 1); // 콘 담당 파트너가 옆에서 잡아 주면 조금 느려진다
}
export function conePos(d: Loose) { const u = ((d.cone.phase % 1) + 1) % 1; return (u < 0.5 ? -1 + 4 * u : 3 - 4 * u) * tune.coneAmp; }
export function coneDrop(d: Loose) { // 노즐 위치에서 한 단 떨어뜨린다
  const c = d.cone;
  if (c.res) return;
  if (c.tier === 0 && d.shelf.cone >= tune.coneMax) return note(d, '콘은 충분해요. 먼저 내보내 주세요');
  const off = conePos(d);
  if (Math.abs(off) > tune.coneOk) {
    if (d.pk.catch > 0 && !d.practice) { d.pk.catch--; note(d, GU().play.caught, 'good'); sfx.tap(); return; } // 콘 Lv6 '다시 잡기'
    c.tiers.push({ off, age: 0, fail: true }); c.res = 'fail'; c.resT = 0.9; waste(d, '아이스크림이 떨어졌어요. 폐기!');
    return;
  }
  c.tiers.push({ off, age: 0 }); c.tier++; sfx.drop(c.tier * 2);
  if (c.tier === 3) {
    const perfect = c.tiers.every((t: Loose) => Math.abs(t.off) <= TT(d).conePerfect);
    c.res = perfect ? 'perfect' : 'ok'; c.resT = 0.8; addShelf(d, 'cone'); tl(d, 'own', 'cone', 'done');
    if (perfect) { gotPerfect(d, 'cone', tune.tipCone, '완벽한 콘!'); burst('star', 360, 1060, 8); }
    else { note(d, '콘 완성!', 'good'); sfx.ready(); }
  }
}
function partnerMade(d: Loose, id: string) { // 파트너의 감자튀김과 콘도 몇 번에 한 번은 완벽하다: 가산점은 절반
  d.pmade++; if (!sh.partnerPerfect(d.pmade, tune.partnerPerfectEvery)) return;
  d.pperfects++; floatText(fmt(GU().play.partnerPerfect, { name: STORY.crew[d.partner].name }), id === 'cone' ? 590 : 130, 1090, C.sun);
}
function partnerWork(d: Loose, dt: number) { // 파트너가 맡은 구역을 알아서 채운다
  if (!d.partner) return;
  if (d.away > 0) { // 수리하러 갔거나 심부름 중
    d.away -= dt;
    if (d.away <= 0) { const p = todayPlan(), back = p && p.incident === 'stock_short' && p.choice === 'errand' ? incSay('stock_short', 'errandBack', d.partner) : null; note(d, fmt(GU().play.back, { name: pp(STORY.crew[d.partner].name, '이', '가') }), 'good'); if (back) sayText(d, back); }
    return;
  }
  const jobDown = (job: string) => !!d.down && JOB_OF[d.down.station] === job;
  if (d.ptask) {
    d.ptask.t -= dt;
    if (d.ptask.t <= 0) {
      const id = d.ptask.id, who = d.ptask.hand ? 'own' : 'partner'; // 거든 일은 내 숙련으로 쌓인다
      if (id === 'patty') { d.patty = Math.min(tune.pattyMax, d.patty + tune.grillBatch); tl(d, who, 'grill', 'batch'); }
      else if (id === 'fries') { addShelf(d, 'fries', Math.min(tune.fryBatch, tune.friesMax - d.shelf.fries)); tl(d, who, 'fry', 'basket'); }
      else { addShelf(d, id); tl(d, who, id === 'drink' ? 'drink' : 'cone', id === 'drink' ? 'cup' : 'done'); }
      if (id === 'fries' || id === 'cone') partnerMade(d, id);
      d.ptask = null;
    }
    return;
  }
  let id = null;
  if (runs(d, 'patty') && d.patty < 3) id = 'patty';
  else if (runs(d, 'fries') && d.shelf.fries < Math.max(1, demand(d, 'fries'))) id = 'fries';
  else if (runs(d, 'drink') && d.shelf.drink < Math.min(tune.drinkMax, Math.max(1, demand(d, 'drink')))) id = 'drink';
  else if (runs(d, 'cone') && isOpen('cone') && d.popup !== 'cone' /* 내가 콘 기계 앞에 있으면 맡겨 둔다 */ && d.shelf.cone < Math.min(tune.coneMax, Math.max(1, demand(d, 'cone')))) id = 'cone';
  if (id && !jobDown(id)) d.ptask = { id, t: tune.partnerTask, max: tune.partnerTask };
}
export function doHelp(d: Loose, auto: Loose) { // 파트너가 가장 급한 주문의 메뉴를 만들어 준다
  if (!d.partner || d.away > 0) return;
  const cr = STORY.crew[d.partner];
  if (d.help < 1) { if (!auto) note(d, '게이지가 차면 파트너가 도와줘요'); return; }
  let bi = -1, bf = 2;
  d.orders.forEach((o: Loose, i: Loose) => { if (o && !ready(d, o) && o.pat / o.patMax < bf) { bf = o.pat / o.patMax; bi = i; } });
  if (bi < 0) { if (!auto) note(d, '지금은 도울 주문이 없어요'); return; }
  const o = d.orders[bi], lim = tune.helpItems + (relStage(d.partner) >= 2 ? 1 : 0), have = { ...d.shelf };
  let n = 0;
  for (const it of o.items) {
    if (it.done) continue;
    if (have[it.id] > 0) { have[it.id]--; continue; }
    if (n >= lim) break;
    addShelf(d, it.id); n++; const x = ITEM_XP[it.id]; if (x) tl(d, 'helped', x[0], x[1]);
  }
  o.pat = Math.min(o.patMax, o.pat + tune.helpPatience);
  d.help = 0; d.lateT = 0; d.helped++; say(d, 'help'); sfx.serve(); events.push('help');
  note(d, `${cr.name}의 도움! 메뉴 ${n}개가 준비됐어요`, 'good');
  burst('star', 62, 696, 8); burst('heart', 96 + bi * 176, 330, 4, { g: -120, up: 120 });
}
/**
 * 첫날 손 안내: 다음에 누를 구역의 id, 없으면 null.
 * 연습을 건너뛴 사람(d.tutorial)은 첫 주문들 동안 늘, 그 밖에는 첫날이면 누구나(d.guide) 재료를 틀렸거나 손이 guideIdle 초 멈췄을 때만.
 */
export function hintFor(d: Loose) {
  const wrong = d.popup === 'burger' && stackWrong(d);
  if (d.modal || !((d.tutorial && d.n < tune.tutorialOrders) || (d.guide && (wrong || d.idle >= tune.guideIdle)))) return null;
  if (wrong) return fixButton(d);
  let oi = -1;
  d.orders.forEach((o: Loose, i: Loose) => { if (o && (oi < 0 || o.born < d.orders[oi].born)) oi = i; });
  if (oi < 0) return null;
  const o = d.orders[oi];
  for (const it of o.items) if (!it.done && d.shelf[it.id] > 0) return 'slot' + oi;
  for (const it of o.items) {
    if (it.done) continue;
    if (it.id === 'burger') {
      if (d.popup !== 'burger') return 'open_burger';
      const rec = STORY.recipes.burger, k = d.stack.length;
      if (rec[k] === 'patty' && d.patty <= 0) return runs(d, 'patty') ? null : 'grill';
      return 'ing_' + rec[k];
    }
    if (it.id === 'fries' && !runs(d, 'fries') && d.fry.s !== 'cook') return 'fry';
    if (it.id === 'drink' && !runs(d, 'drink') && d.drink <= 0 && !d.ptask) return 'drink';
  }
  return null;
}
/** 플레이어가 무언가 눌렀다: 첫날의 손 안내가 다시 기다린다. */
export function touched(d: Loose) { d.idle = 0; }
function asLine(x: Loose): string | null { const v = Array.isArray(x) ? x[0] : x; return typeof v === 'string' && v ? v : null; }
/** 지금 걸려 있는 특기의 효과 (지속 시간이 남았을 때만). */
function specNow(d: Loose): Loose { return d.spec && d.spec.t > 0 ? d.spec.eff : null; }
/** 파트너의 특기를 쓴다 (설계 3.8). 근무마다 정해진 횟수만. */
export function useSpecialty(d: Loose) {
  if (!d.partner || d.practice || d.modal) return;
  const P = GU().play;
  if (d.spec.left <= 0) { note(d, d.spec.used ? P.specNone : P.specOff); return; }
  if (d.away > 0 || d.spec.t > 0) { note(d, P.specOff); return; }
  const e = specialtyEffect(d.partner, d.pLv, CREW_SKILLS); if (!e) return;
  d.spec.left--; d.spec.used = true; d.spec.eff = e; d.spec.t = d.spec.max = e.dur;
  if (e.fillPatty) d.patty = tune.pattyMax;
  if (e.friesBatch) addShelf(d, 'fries', Math.max(0, Math.min(tune.fryBatch * e.friesBatch, tune.friesMax - d.shelf.fries)));
  if (e.drinks) addShelf(d, 'drink', Math.max(0, Math.min(e.drinks, tune.drinkMax - d.shelf.drink)));
  for (const o of d.orders) {
    if (!o) continue;
    if (e.patienceAdd) o.pat = Math.min(o.patMax, o.pat + e.patienceAdd);
    if (e.lockFast) { o.lockFast = true; if (e.tipMul) o.tipMul = e.tipMul; }
  }
  if (e.freeze) d.freeze = e.freeze;
  sayText(d, asLine(STORY.growth && STORY.growth.specialty && STORY.growth.specialty[d.partner]));
  floatText(e.name, 600, 440, C.sun); burst('star', 664, 500, 8); sfx.serve(); events.push('specialty');
}
/** 서비스 Lv6 '한 번에 내기': 준비된 매장 주문을 모두 낸다. */
export function serveAll(d: Loose) { if (!d.pk.serveAll) return; d.orders.forEach((o: Loose, i: number) => { if (o && !o.delivery && ready(d, o)) serve(d, i); }); }
function startChat(d: Loose, only?: Loose[] | null) {
  const sv = G.state.save, chats = ((only && only.length ? only : d.partner && STORY.chats[d.partner]) || []).filter((c: Loose) => d.between.stage >= (c.rel || 0));
  if (!chats.length) return;
  d.chat = { ...chats[sv.count[d.partner] % chats.length], t: TT(d).chatTime, age: 0 }; d.chatDone = true; sfx.choice();
}
// ---- 영업 중 사건 (설계 3.5): 창이 뜬 동안 영업이 멈춘다. 피크 도중에는 뜨지 않는다 -------------------
function openIncident(d: Loose) {
  const sv = G.state.save, def = incDef(d.inc.id);
  if (!def) { d.inc.state = 'none'; return; }
  for (const m of def.mods) {
    if (m.type === 'stationDown') { // 그 구역이 멈춘다: 하던 일은 사라지지 않고 수리 뒤에 다시 하면 된다
      d.down = { station: m.station, t: -1, max: 0, by: 'self' };
      if (m.station === 'grill') { d.grill = 0; d.queue.grill = 0; } else if (m.station === 'fry') d.fry = { s: 'idle', t: 0 }; else if (m.station === 'drink') { d.drink = 0; d.queue.drink = 0; }
      if (d.ptask && ({ patty: 'grill', fries: 'fry', drink: 'drink', cone: 'cone' } as Record<string, string>)[d.ptask.id] === m.station) d.ptask = null;
    } else d.mods.push(m);
  }
  const choices = openChoices(def, { rank: sv.rank, wallet: sv.wallet, owned: sv.owned, hasPartner: !!d.partner && d.away <= 0, open: openList() }, PROGRESSION).map(c => c.id).slice(0, 3);
  d.popup = null; d.modal = { id: def.id, choices, age: 0 }; d.inc.state = 'open';
  sayText(d, incSay(def.id, 'say', d.partner));
  sfx.choice(); events.push('incident:' + def.id);
  if (!choices.length) chooseIncident(d, -1);
}
/** 사건 창에서 k 번째 선택지를 고른다: 결과를 입히고, 기억에 적고, 창을 닫는다. */
export function chooseIncident(d: Loose, k: number) {
  const m = d.modal; if (!m) return;
  const cid: string | undefined = m.choices[k];
  if (cid === undefined && m.choices.length) return;
  const sv = G.state.save, def = incDef(m.id)!, plan = todayPlan(), param = plan ? plan.param : {};
  const effects = cid ? adjustForPartner(cid, resolveChoice(def, cid, param, sv.flags), d.partner, CREW_SKILLS) : [];
  const out = applyOutcome(effects, d.partner, d.rider);
  for (const st of Object.keys(out.xp)) d.tally.flat[st] = (d.tally.flat[st] || 0) + (out.xp as Loose)[st];
  if (out.mods.length) {
    d.mods.push(...out.mods);
    for (const x of out.mods) { if (x.type === 'partnerAway' && d.partner) d.away = Math.max(d.away, x.sec); if (x.type === 'forceCustom') d.forceCustom = x.untilSec === undefined ? 1e9 : d.time + x.untilSec; }
    setOver(d);
  }
  if (d.down && d.down.t < 0) { // 고장: 누가 고치느냐에 따라 걸리는 시간이 다르다
    const r = repairSec(out.repair || 'self', d.partner, INCIDENTS.repair, CREW_SKILLS);
    d.down.t = d.down.max = r.sec; d.down.by = r.by;
    if (out.partnerBusy && r.by === 'partner' && d.partner) d.away = Math.max(d.away, r.sec);
  }
  if (out.fillShelves) { d.patty = tune.pattyMax; addShelf(d, 'fries', Math.max(0, tune.friesMax - d.shelf.fries)); addShelf(d, 'drink', Math.max(0, tune.drinkMax - d.shelf.drink)); }
  if (out.chatNow) { const w = STORY.incidents && STORY.incidents[def.id]; startChat(d, w && w.chat && d.partner ? w.chat[d.partner] : null); } // 한가한 날의 수다는 그날 전용 잡담 (없으면 평소 잡담)
  const tip = effects.reduce((a, e) => a + ('walletTip' in e ? e.walletTip : 0), 0);
  if (tip > 0) floatText(fmt(GU().play.incTip, { won: won(tip) }), 360, 420, C.mint);
  recordIncident(def, cid || null, param);
  if (plan) plan.choice = cid || '-';
  d.inc.state = 'done'; d.modal = null;
  const info = incInfo(def.id);
  note(d, (cid && info.choice(cid).result) || info.title, 'good');
  if (cid === 'handoff' || cid === 'partner') sayText(d, incSay(def.id, 'handoff', d.partner));
  if (cid === 'firm' || cid === 'manual') { const n = incSay(def.id, cid, null); if (n) note(d, n, 'good'); } // 선을 그은 뒤 손님 · 매뉴얼대로 한 뒤 (지문)
  if (cid === 'errand') sayText(d, incSay(def.id, 'errand', d.partner));
  if (def.id === 'jinsang_rider') { const r = incSay(def.id, 'rider', cid === 'stepIn' ? 'thanks' : d.rider); later(d, d.time + 2.5, r ? `${STORY.crew[d.rider].name}: ${r}` : null); } // 내가 나서 준 뒤의 고마움, 아니면 꾹 참고 받는 말
  else later(d, d.time + 2.5, riderLine(def.id, 'riderSay', d.rider)); // 라이더의 한마디 (고장, 한가한 날)
  sfx.choice(); events.push('incident:choice');
}
export function updateDay(d: Loose, dt: number) {
  const sv = G.state.save;
  if (d.modal) { d.modal.age += dt; G.state.t += dt; return; } // 사건 창이 떠 있는 동안: 시계도 손님도 멈춘다
  if (!d.practice) d.time += dt; // 연습(성도의 연습 교실, js/scenes-tutor.js): 하루 시간이 흐르지 않아 피크도 마감도 없다
  G.state.t += dt;
  if (d.orders.some((o: Loose) => o)) d.idle += dt;
  const peak = inPeak(d);
  if (peak && !d.wasPeak) { say(d, 'peak'); sfx.peak(); d.banner = 1.6; events.push('peak'); }
  if (!peak && d.wasPeak) say(d, 'calm');
  d.wasPeak = peak;
  if (d.inc && d.inc.state === 'wait' && !d.practice && d.time < d.len && !(d.tutorial && d.n < tune.tutorialOrders) && shiftIncidentDue(d.inc.at, d.time, d.len, peak, INCIDENTS.rules)) { openIncident(d); return; }
  if (d.big && d.big.left > 0 && !peak && d.time >= tune.peak1Start + d.peakLen && d.time < d.len) spawnBig(d);
  if (d.spec.t > 0) d.spec.t -= dt;
  if (d.freeze > 0) d.freeze -= dt;
  if (d.down && d.down.t > 0) { d.down.t -= dt; if (d.down.t <= 0) { const st = d.down.station, self = d.down.by === 'self'; d.down = null; note(d, (self && d.inc && incSay(d.inc.id, 'selfDone', null)) || fmt(GU().play.repaired, { station: pp(GU().stationJosa[st], '을', '를') }), 'good'); if (d.inc) sayText(d, incSay(d.inc.id, 'done', d.partner)); sfx.ready(); } } // 직접 고쳤으면 그 지문
  const block: string[] | null = d.down ? BLOCKS[d.down.station] : null, sp = specNow(d), sdt = dt / (sp && sp.cookMul ? sp.cookMul : 1);
  // 손님
  if (d.time < d.len && !d.practice) { // 연습 손님은 단계가 부른다
    d.spawnT -= dt;
    const teach = d.tutorial && d.n < tune.tutorialOrders && d.time < tune.peak1Start; // 안내 주문은 한 명씩, 놓치거나 피크가 오면 넘어간다
    if (teach) { if (d.spawned <= d.n && d.spawnT <= 0) { spawn(d); d.spawnT = 1.5; } }
    else if (d.spawnT <= 0) {
      const gap = ord.spawnGap(peak, sv.week, TT(d));
      d.spawnT = spawn(d) ? gap : 0.5;
    }
  }
  d.orders.forEach((o: Loose, i: Loose) => {
    if (!o) return;
    o.enter = Math.min(1, o.enter + dt / 0.35);
    if (o.say && (o.say.t -= dt) <= 0) o.say = null;
    if (!d.practice && d.freeze <= 0 && !(block && o.items.some((it: Loose) => !it.done && block.includes(it.id)))) o.pat -= dt; // 연습 손님은 기다려 준다 (막대는 그대로 보인다). 고장 난 구역의 메뉴를 기다리는 손님, 관철의 특기 동안에도
    if (o.pat <= 0 && o.big && d.big && d.big.noClaim) { d.orders[i] = null; note(d, GU().play.groupLeft); return; } // 단체 주문은 놓쳐도 클레임이 아니다
    if (o.pat <= 0) {
      d.orders[i] = null; d.lost++; d.n++; d.shake = 0.3;
      note(d, o.delivery ? '배달이 취소됐어요. 클레임 +1' : '손님이 떠났어요. 클레임 +1', 'bad'); say(d, 'lost'); sfx.bad(); events.push('lost');
      return;
    }
    const auto = o.delivery ? true : d.perks.autoServe; // 준비된 배달은 라이더가 가져가고, 응대 담당은 매장 주문을 대신 내준다
    if (auto && ready(d, o)) { o.auto += dt; if (o.auto >= (o.delivery && d.pk.quick ? 0 : tune.autoDelay)) serve(d, i, true); } else o.auto = 0;
  });
  d.ghosts = d.ghosts.filter((g: Loose) => (g.t += dt) < (g.word ? 1.6 : 0.45));
  if (d.reply) { d.reply.t -= dt; if (d.reply.t <= 0) { if (d.reply.text) d.bubble = { text: d.reply.text, t: 4, age: 0 }; d.reply = null; } } // 손님 말에 파트너가 한 박자 뒤에 대답한다
  // 구역
  if (d.grill > 0) { d.grill -= sdt; if (d.grill <= 0) { d.patty = Math.min(tune.pattyMax, d.patty + tune.grillBatch); tl(d, 'own', 'grill', 'batch'); d.doneT.grill = d.time; sfx.ready(); if (d.queue.grill > 0 && d.patty <= tune.pattyMax - tune.grillBatch) { d.queue.grill--; d.grill = cookStart(d, 'grill'); } else d.queue.grill = 0; } }
  if (d.fry.s === 'cook') { d.fry.t -= sdt; if (d.fry.t <= 0) { d.fry.s = 'done'; d.fry.t = tune.fryBurn; d.burnTold = false; sfx.ready(); note(d, '감자튀김이 다 됐어요. 건져 주세요!', 'good'); } }
  else if (d.fry.s === 'done') {
    if (!(sp && sp.noBurn)) d.fry.t -= dt; // 민준의 특기 동안에는 타지 않는다
    if (d.pk.burnWarn && !d.burnTold && d.fry.t <= d.pk.burnWarn) { d.burnTold = true; note(d, GU().play.burnSoon, 'bad'); }
    if (d.fry.t <= 0 && together(d, 'fries')) { // 프라이어 담당이 옆에 있으면 타기 전에 대신 건진다
      d.fry.s = 'idle'; addShelf(d, 'fries', Math.min(tune.fryBatch, tune.friesMax - d.shelf.fries)); tl(d, 'partner', 'fry', 'basket'); note(d, fmt(GU().play.rescue, { name: pp(STORY.crew[d.partner].name, '이', '가') }), 'good'); sfx.ready();
    } else if (d.fry.t <= 0) { d.fry.s = d.pk.burnWarn ? 'idle' : 'burnt'; waste(d, '감자튀김이 타 버렸어요. 폐기!'); }
  }
  if (d.drink > 0) { d.drink -= sdt; if (d.drink <= 0) { const n = d.pk.cups > 1 ? Math.max(1, Math.min(d.pk.cups, tune.drinkMax - d.shelf.drink)) : 1; addShelf(d, 'drink', n); tl(d, 'own', 'drink', 'cup', n); d.doneT.drink = d.time; sfx.ready(); if (d.queue.drink > 0 && d.shelf.drink < tune.drinkMax) { d.queue.drink--; d.drink = cookStart(d, 'drink'); } else d.queue.drink = 0; } }
  // 콘 팝업
  const c = d.cone;
  for (const t of c.tiers) t.age += dt;
  if (c.res) { c.resT -= dt; if (c.resT <= 0) { c.res = null; c.tier = 0; c.tiers = []; c.phase = rng(); } }
  else if (d.popup === 'cone') c.phase += coneSpeed(d) * dt;
  partnerWork(d, dt);
  // 근무 중 잡담: 한산할 때 파트너가 한 번 말을 건다
  const chats = ((d.partner && STORY.chats[d.partner]) || []).filter((c: Loose) => d.between.stage >= (c.rel || 0)); // rel 이 붙은 잡담은 그 관계 단계부터 (친구로 정한 크루는 친근함까지)
  if (!d.chatDone && !d.between.tense && chats.length && d.time >= tune.chatAt && !peak && d.time < d.len && !(d.tutorial && d.n < tune.tutorialOrders)) {
    startChat(d);
  }
  if (d.chat) { d.chat.t -= dt; d.chat.age += dt; if (d.chat.t <= 0) d.chat = null; }
  // 도움 게이지 (연습에서는 단계가 채워 준다)
  if (d.practice || !d.partner || d.away > 0) { /* 그대로 둔다 (연습, 혼자 근무, 파트너가 자리를 비운 동안) */ }
  else if (d.help < 1) {
    d.help = Math.min(1, d.help + dt * sh.helpRate({ stage: relStage(d.partner), peak, tired: d.tired, tense: d.between.tense }, T));
    if (d.help >= 1 && !d.helpTold) { d.helpTold = true; note(d, '도움 게이지가 찼어요. 파트너를 터치해 보세요!', 'good'); }
  } else if (d.orders.some((o: Loose) => o && !ready(d, o) && o.pat / o.patMax < tune.helpAuto)) { if (d.lateT >= sh.helpDelay(d.between.tense, T)) doHelp(d, true); else d.lateT += dt; } // 서먹한 날에는 한 박자 늦게 온다
  else d.lateT = 0;
  // 사귀는 크루와 일하는 날: 피크 직전에 눈이 마주치면 도움 게이지가 조금 찬다 (피크마다 한 번)
  const eye = d.between.dating && !d.between.tense && !d.practice && !(d.away > 0) ? sh.eyeContact(d.time, [tune.peak1Start, TT(d).peak2Start], d.eyeN, T) : -1;
  if (eye >= 0) { d.eyeN = eye + 1; d.eyeT = 4; d.help = Math.min(1, d.help + tune.eyeHelp); say(d, 'eye'); floatText(GU().play.eye, 200, 640, UI.pink); burst('heart', 74, 690, 4, { g: -120, up: 140 }); sfx.love(); events.push('eye'); }
  // 화면 타이머
  for (const s of d.stack) s.age += dt;
  for (const id in d.pop) if (d.pop[id] > 0) d.pop[id] -= dt;
  if (d.popup) d.popT = Math.min(1, d.popT + dt / 0.28);
  if (d.peek > 0) d.peek -= dt;
  if (d.later && d.later.length) { // 걸어 둔 사건 대사: 시각이 되면 띄운다 (정한 순서대로)
    const due = d.later.filter((x: Loose) => x.at <= d.time);
    if (due.length) { d.later = d.later.filter((x: Loose) => x.at > d.time); for (const x of due) { if (x.kind === 'bubble') sayText(d, x.text); else note(d, x.text, x.kind === 'info' ? 'info' : 'good'); } }
  }
  if (d.bubble.t > 0) { d.bubble.t -= dt; d.bubble.age += dt; }
  if (d.toast.t > 0) { d.toast.t -= dt; d.toast.age += dt; }
  if (d.toastWait) { const r = sh.pullToast(d.toast, d.toastWait, tune.fxToastHold); d.toast = r.cur; d.toastWait = r.wait; }
  if (d.plate > 0) d.plate -= dt;
  if (d.eyeT > 0) d.eyeT -= dt;
  if (d.banner > 0) d.banner -= dt;
  if (d.shake > 0) d.shake -= dt;
  d.shown += (d.income + d.tips - d.shown) * Math.min(1, dt * 8);
  if (d.time >= d.len && d.orders.every((o: Loose) => !o)) finishDay(d);
}
function finishDay(d: Loose) {
  const sv = G.state.save, score = rating(d), grade = gradeOfDay(d, score), plan = todayPlan(), def = plan ? incDef(plan.incident) : null;
  const wasteCost = d.wastes * tune.wasteCost, total = d.income + d.tips - wasteCost;
  const bonus = rate.gradeAffBonus(grade, T);
  const before = d.partner ? relStage(d.partner) : 0;
  if (d.partner) sv.aff[d.partner] += tune.affWork + bonus;
  sv.grades.push(grade); sv.sales += total; sv.total += total;
  const riderGain = rate.riderAffGain(d.riderPts, T); // 배달을 같이 뛴 라이더와도 조금 가까워진다
  sv.aff[d.rider] += riderGain;
  G.state.sum = { rider: d.rider, riderGain, riderPts: d.riderPts, score, grade, wasteCost, total, gain: tune.affWork + bonus, before, after: d.partner ? relStage(d.partner) : 0, week: sv.week, day: sv.day, partner: d.partner, t: 0, stamped: false, page: 0 };
  // 3단계: 숙련 경험치, 일급(주급에 쌓인다), 오늘의 목표, 근무 점수 (설계 3.0). 가게 매출 숫자(total)는 건드리지 않는다
  const happened = !!def && !!plan && (plan.choice !== null || def.timing === 'after');
  const xp0 = { ...sv.xp }; // 라이더와 뛴 날 수(호흡)는 배달을 한 건이라도 같이 보낸 날만 센다
  const r = closeDay(sv, { totalDay: totalDay(sv), week: sv.week, len: d.shift, diff: d.diff, grade, tips: d.tips, partner: d.partner, rider: d.riderPts > 0 ? d.rider : null, tally: d.tally, goalTally: goalTally(d, grade), goal: d.goal, mods: d.mods, incidentHappened: happened },
    d.partner ? sv.count[d.partner] || 0 : 0, GROWTH);
  Object.assign(sv, r.save);
  if (plan && def && def.timing === 'after') sv.today = plan; // 마감 후 사건(회식)은 그날 계획이 끝까지 있어야 한다: 이어하기가 회식을 되찾고, 옆자리 보상이 회식 몫(친밀)으로 간다. 하루를 닫을 때 지운다 (vn.ts endDay)
  if (d.extraIn) { r.report.pay = { ...r.report.pay, extra: r.report.pay.extra + d.extraIn, total: r.report.pay.total + d.extraIn }; } // 출근 때 이미 주급에 들어간 사건 수당도 그날 정산에 보인다 (지갑·주급에는 다시 더하지 않는다)
  const insp = modsOf(d.mods as Mod[], 'inspection')[0], inspect = insp ? incSay('hq_inspection', r.report.flags.includes(insp.flagPass) ? 'pass' : 'fail', null) : null;
  for (const id of Object.keys(r.report.aff)) if (sv.aff[id] !== undefined) sv.aff[id] += r.report.aff[id];
  for (const f of r.report.flags) sv.flags[f] = true;
  Object.assign(G.state.sum, { growth: r.report, xp0, plan, len: d.shift, wage: PROGRESSION.ranks[sv.rank].wage, hours: shiftDef(d.shift, PROGRESSION).hours, incident: def && happened && def.timing !== 'after' ? def.id : null, inspect, after: d.partner ? relStage(d.partner) : 0 });
  void DIFFICULTY;
  syncDay(d.partner || null, d.rider || null); // 근무에서 오른 호감도는 여기서 축에 나눈다: 저녁에 누구를 고르든 같은 축으로 간다 (relationships.md 3.2)
  // 정산까지의 하루를 바로 저장한다. 퇴근 후 장면을 끝내기 전에 앱을 닫으면 마감 후 화면에서 이어진다 (vn.ts resumeClosing)
  sv.closing = { day: totalDay(sv), partner: d.partner || null, rider: d.rider || null, grade, len: d.shift };
  persist();
  events.push('dayend:' + grade);
  G.scene = 'settle';
}
