import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { events } from '../core/env';
import { rng } from '../core/rng';
import { UI, clamp } from '../render/art';
import { sfx } from '../audio/sfx';
import { banner, burst, flyTo, fxClock, sceneWipe } from '../render/fx';
import { persist } from '../save/save';
import { CREW_IDS, bm, byCloseness, relIdx, relStage } from '../relationship/rel';
import { seasonOf, totalDay } from '../shop/calendar';
import { fill } from './text';
import { vnChoiceY } from '../render/vn-layout';
import * as pick from '../game/story';
import { gradeAtLeast } from '../game/rating';
import { castOf, resolveAuto, resolveChoice } from '../game/incidents';
import { dateCost, giveGift } from '../game/economy';
import { shiftDef } from '../game/progression';
import { GU, PROGRESSION, SHOP, applyOutcome, ensurePlan, fmt, pp, shopText, incDef, incInfo, incSay, rankName, recordIncident, todayPlan } from '../shop/growth';
import { won } from '../render/art';
import * as A from './arc';
import * as BD from '../game/bond';
import { bondCfg, bsave, tense, today as bToday, when as bWhen } from '../relationship/bonds';
import { dailyLine, helloLines, workLines } from '../relationship/lines';
import { REPLAY, vnLog } from './vnlog';
import { noteScene } from '../save/memories';
// 이야기 장면의 진행과 하루의 흐름
// ---- 이야기 장면 (마감 후 이벤트) ----------------------------------------------------------
export const vnPref = { auto: false }; // '자동' 은 장면이 바뀌어도 켜 둔 대로 간다
export function startVN(ev: Loose, owner: Loose, after: Loose) {
  const fl = G.state.save.flags, varyKeys: string[] = [];
  // 4단계 키 (부록 A): when 이 거짓인 노드·선택지는 빠지고, alt 는 첫 맞는 갈래, vary 는 본 횟수의 판 (narrative/arc.ts prepNodes)
  const nodes = A.prepNodes(A.numbered(ev.nodes).filter((n: Loose) => (!n.if || fl[n.if]) && (!n.ifnot || !fl[n.ifnot])), owner || null, ev.id || '', '', varyKeys);
  const prev = G.scene === 'event' ? G.state.vn : null, aff = owner ? G.state.save.aff[owner] : 0;
  const done = ev.tail ? after : () => {
    A.finishScene(ev.id, A.kindOf(ev.id), varyKeys); for (const g of G.state.vn.goIds || []) A.finishScene(g, A.kindOf(g), []); // 장면이 끝나면 본 날·횟수·기억 날짜 (결과 줄 장면은 세지 않는다)
    if (!REPLAY.on) { noteScene(ev.id, owner || null); for (const g of G.state.vn.goIds || []) noteScene(g, owner || null); } // 추억: 기기 전체 해금 기록 (다시보기 중에는 남기지 않는다)
    after();
  };
  if (!ev.tail && ev.place) vnLog.push({ kind: 'scene', who: null, text: ev.place }); // 대화 기록: 장면 경계
  G.state.vn = { nodes, i: 0, chars: 0, loc: ev.loc, place: ev.place, owner, shown: null, face: 'neutral', after: done, id: ev.id, gain: 0, last: null, age: 0, choiceT: 0, varyKeys, cast: Array.isArray(ev.cast) ? ev.cast : null, goIds: [],
    // 아래는 보여 주는 데만 쓴다 (js/scenes-vn.js): 스탠딩 등장과 표정 바뀜, 감정 기호, 지문일 때 물러남, 고른 선택지, 넘기기 · 자동, 관계 표시가 보여 주는 호감도
    showT: 0, faceT: 9, seenWho: null, seenFace: null, emote: null, dim: 0, picked: null, skip: false, skipT: 0, autoT: 0,
    rel0: owner ? relIdx(aff, owner) : 0, affSeen: aff, affView: aff, relPop: -9, plus: null };
  if (prev && prev.loc !== ev.loc) sceneWipe('navy'); // 대화 중에 장소가 바뀌면 남색에서 밝아진다
  enterNode(); G.scene = 'event';
}
function vnHearts(v: Loose, gain: Loose, x0: number, y0: number, shown = gain) { // 하트가 관계 표시로 날아가고, 닿으면 표시가 튀며 막대가 차오른다 (보이기만 한다: 호감도는 이미 올랐다)
  const to = G.state.save.aff[v.owner], n = clamp(2 + gain, 3, 6), at = v.relAt || [600, 48];
  for (let i = 0; i < n; i++) flyTo('heart', x0 + (i - (n - 1) / 2) * 36, y0, at[0], at[1], { delay: 0.1 + i * 0.06, dur: 0.5, s: 1.1, done: () => {
    v.relPop = fxClock; v.affSeen = Math.max(v.affSeen, to);
    if (!i) v.plus = { n: shown, t0: fxClock };
  } });
}
function josa(word: Loose, a: Loose, b: Loose) { const c = word.charCodeAt(word.length - 1) - 0xAC00; return word + (c >= 0 && c < 11172 && c % 28 ? a : b); } // 받침이 있으면 a, 없으면 b 를 붙인다
function enterNode() {
  const v = G.state.vn, n = v.nodes[v.i];
  v.chars = 0; v.age = 0; v.choiceT = 0; v.autoT = 0;
  if (n && n.s) { v.face = n.f || 'neutral'; v.shown = n.s; }
  if (n && n.set) BD.setFlag(bsave(), n.set, bToday());
  if (n && n.card) { vnLog.push({ kind: 'narr', who: null, text: datingCard(v.owner).title }); sfx.love(); return; } // 사귀기로 한 순간의 멈춤 화면 (scenes/vn.ts 가 그린다)
  if (n && !n.c) { v.last = n; vnLog.push({ kind: n.s ? 'line' : 'narr', who: n.s || null, text: vnText(n) }); } // 대화 기록: 화면에 나오는 그대로 (이름 채움까지)
}
/** 사귀기로 한 순간의 멈춤 화면에 쓸 글자 (STORY.arcUi.datingCard). */
export function datingCard(owner: string): { title: string; sub: string } { const T = (STORY.arcUi && STORY.arcUi.datingCard) || {}, sv = G.state.save; return { title: T.title || '', sub: fmt(T.sub || '', { name: pp(STORY.crew[owner].name, '과', '와'), week: sv.week, day: sv.day }) }; }
export function vnText(n: Loose) { return fill((n.tb && bm(G.state.vn.owner) ? n.tb : n.t) || n.n || ''); }
export function optText(o: Loose) { return o.tb && bm(G.state.vn.owner) ? o.tb : o.t; }
export function vnNext() {
  const v = G.state.vn, n = v.nodes[v.i];
  if (!n || n.c) return;
  if (n.card && v.age < tune.vnCardHold) return; // 멈춤 화면('오늘부터 1일')은 잠깐 머문다: 대사를 빨리 넘기다 지나치지 않게
  const full = vnText(n).length;
  if (v.chars < full) { v.chars = full; return; }
  v.i++;
  if (v.i >= v.nodes.length) { const f = v.after; f(); return; }
  enterNode();
}
export function vnChoose(k: Loose) {
  const v = G.state.vn, n = v.nodes[v.i];
  if (!n || !n.c || !n.c[k]) return;
  const o = n.c[k], sv = G.state.save;
  v.picked = { opts: n.c.map((x: Loose) => fill(optText(x))), k, t: 0 }; v.skip = false; // 고른 선택지가 채워지는 모습을 잠깐 보여 준다
  vnLog.push({ kind: 'pick', who: null, text: v.picked.opts[k] }); // 대화 기록: 고른 선택지
  if (o.ax) { // 4단계: 축을 적은 선택지 (4.2). 호감도는 축의 양수 합 (aff 를 같이 적었으면 그 값)
    const g = A.applyChoice(o, v.owner);
    if (g > 0 && v.owner) { v.gain += g; vnHearts(v, g, 360, vnChoiceY(n.c.length, k) + 44); }
  } else {
    if (o.aff && v.owner) {
      sv.aff[v.owner] += o.aff; v.gain += o.aff;
      if (o.aff > 0) vnHearts(v, o.aff, 360, vnChoiceY(n.c.length, k) + 44); else v.affSeen = sv.aff[v.owner];
      BD.syncAff(bsave(), v.owner, 'talk', bondCfg()); // 옛 장면의 선택지: 크루별 기본 배분으로 축에 (3.3)
    }
    A.applyChoice(o, v.owner); // axTo, pairTo, promise, route (ax 없이도 쓸 수 있다)
  }
  if (o.sta) sv.stamina = Math.min(5, sv.stamina + o.sta);
  if (o.flag) BD.setFlag(bsave(), o.flag, bToday());
  if (o.affTo) for (const id of Object.keys(o.affTo)) if (sv.aff[id] !== undefined) { sv.aff[id] += o.affTo[id]; BD.syncAff(bsave(), id, 'talk', bondCfg()); } // 여러 크루의 호감도가 오르는 선택지 (회식)
  if (o.run) o.run(); // 엔진이 만든 선택지(사건)의 결과
  const then = A.prepNodes(o.then || [], v.owner || null, v.id || '', o._path || '', v.varyKeys || []);
  const go = o.go ? A.findScene(o.go) : null; // 이 선택 뒤 같은 자리에서 이어 볼 장면 (갈등 → 화해)
  if (go && A.written(go)) { then.push(...A.prepNodes(go.nodes, v.owner || null, go.id, '', v.varyKeys || [])); (v.goIds = v.goIds || []).push(go.id); }
  if (o.route === 'dating' && v.owner && sv.partner === v.owner) then.push({ card: 'dating' }); // 사귀기로 했다: 대답 뒤에 멈춤 화면 한 번
  v.nodes.splice(v.i, 1, ...then);
  sfx.choice(); events.push('choice');
  enterNode();
}
// 관계 단계에 맞는 장면 가운데 가장 덜 본 것. 같으면 더 깊은 단계의 것부터 (새로 열린 장면이 먼저 나온다)
export function pickScene(pool: Loose, id: string, seenMap: Loose, gapKind?: string) {
  const cfg = bondCfg(), sv = bsave(), gap = gapKind ? cfg.gap[gapKind] || 0 : 0;
  return pick.pickScene<Loose>(pool, relStage(id), seenMap, { seenAt: sv.seenAt || {}, today: bToday(), gap, once: true, limit: A.variants, test: (e: Loose) => !e.pending && (!tense(id) || A.forTense(e)) && bWhen(e.when, id) }); // 규칙은 game/story.ts (재등장 간격 4.7)
}
export function nextStory(id: string) { return pick.nextStory<Loose>(STORY.events[id], G.state.save.seen[id], relStage(id)); } // 지금 볼 수 있는 다음 긴 이야기
export function lockedStory(id: string) { return pick.lockedStory<Loose>(STORY.events[id], G.state.save.seen[id], relStage(id)); } // 다음 이야기가 있지만 관계가 모자라다
function sceneTail(id: string, before: Loose, ev: Loose, extra?: Loose, done = endDay) { // 장면이 끝난 뒤: 호감도와 속마음을 보여 주고 하루(또는 주말)를 닫는다
  const sv = G.state.save, v = G.state.vn, cr = STORY.crew[id], R = STORY.rel;
  // 사 둔 선물이 있으면 장면 끝에 건넨다 (설계 3.4): 호감도, 받은 선물의 기억, 가장 좋아하는 선물이면 표시
  const gift: Loose[] = [], g = giveGift(id, sv, SHOP.gifts);
  if (g) {
    const S = GU().shop, item = SHOP.gifts.items.find(x => x.id === g.itemId), re = STORY.growth && STORY.growth.gift && STORY.growth.gift[id] && STORY.growth.gift[id][g.kind];
    sv.gifts = g.gifts; sv.giftPending = g.giftPending; BD.gainAff(bsave(), id, g.aff, g.kind === 'favorite' ? 'giftFav' : 'gift', bondCfg()); v.gain += g.aff; if (g.flag) BD.setFlag(bsave(), g.flag, bToday());
    const give = STORY.growth && STORY.growth.gift && STORY.growth.gift.give; // 건네는 지문 (작성 담당), 없으면 화면 글자
    gift.push({ n: (typeof give === 'string' && give ? fmt(give, { item: item ? shopText(item).name : '선물' }) : fmt(S.gave, { name: pp(item ? shopText(item).name : '선물', '을', '를') })) + ' ' + (g.kind === 'favorite' ? S.gaveFav : g.kind === 'liked' ? S.gaveLiked : g.kind === 'again' ? S.gaveAgain : S.gavePlain) });
    if (Array.isArray(re)) for (const n of re) { if (n && typeof n === 'object') gift.push(n); else if (typeof n === 'string') { gift.push({ s: id, t: n, f: 'smile' }); break; } }
    else if (typeof re === 'string' && re) gift.push({ s: id, t: re, f: 'smile' });
  }
  const after = relStage(id);
  const change = after !== before ? `${R[before].label} → ${R[after].label}` : R[after].label;
  const b0 = G.state.axesBefore || null, ax = A.strainLine(b0, id, !!(b0 && b0.tense)) || A.axisLine(b0, id), notes: string[] = (G.state.bondNotes || []).splice(0); G.state.axesBefore = null; // 가장 많이 오른 축 한 줄, 지킨 약속
  const tail: Loose[] = [{ n: [v.gain > 0 ? `${cr.name} 호감도 +${v.gain}` : '', change, ax].filter(Boolean).join(' · ') }].concat(extra ? [{ n: extra }] : [], notes.map(x => ({ n: x })), gift, [{ n: `${cr.name}의 속마음: "${A.mindOf(id)}"` }]);
  const seen = v.owner === id ? v.affSeen : sv.aff[id]; // 방금 끝난 장면에서 관계 표시가 보여 주던 호감도
  startVN({ id: ev.id, loc: ev.loc, place: ev.place, nodes: tail, tail: true }, id, done);
  G.state.vn.shown = id; G.state.vn.face = after > before ? 'shy' : 'neutral';
  if (after > before) { // 관계 단계가 올랐다: 띠 알림과 색종이
    banner(change, `${josa(cr.name, '과', '와')} 한 걸음 더 가까워졌어요`, UI.pink, 1.6, 684, 148, 'heart'); // 얼굴 아래, 대사 창 위를 지나간다
    burst('confetti', 360, 640, 36); G.state.vn.relPop = fxClock + 0.15;
  } else if (sv.aff[id] > seen) { G.state.vn.affSeen = G.state.vn.affView = seen; vnHearts(G.state.vn, sv.aff[id] - seen, 360, 900, v.gain); } // 장면에서 오른 만큼 막대가 마저 차오른다
}
/**
 * 마감 후 그 크루를 고르면 열릴 장면: 긴 이야기 → 연애 길 장면(답, 진전 …) → 일상. 셋 다 null 이면 짧은 지문으로 퇴근한다.
 * 마감 카드의 표시(scenes/day.ts)와 실제로 여는 장면(startEvent)이 같은 판단을 쓴다.
 */
export function afterScene(id: string): { story: Loose | null; arc: Loose | null; daily: Loose | null } {
  const sv = G.state.save, story = nextStory(id), arc = story ? null : A.pickArc(id, 'after');
  const daily = story || arc ? null : pickScene((STORY.daily[id] || []).concat(((STORY.arc && STORY.arc[id]) || []).filter((e: Loose) => A.hasSlot(e, 'daily') && A.sceneOk(e, id))), id, { ...sv.daily, ...sv.arcSeen }, 'daily');
  return { story, arc, daily };
}
export function startEvent(id: string) { // 마감 후: 고른 크루와의 이야기. 긴 이야기 → 연애 길 장면(답, d1~d5 …) → 일상 (연애 길의 일상 조각도 같이 돈다)
  const sv = G.state.save, sum = G.state.sum;
  BD.pickedOther(bsave(), id, [sum.partner, sum.rider].filter(Boolean), bToday(), bondCfg()); // 연인이 근무한 날 다른 크루를 골랐다 (3.6)
  G.state.bondNotes = A.keepPromises('after', id); G.state.axesBefore = A.axesNow(id);
  const { story, arc, daily } = afterScene(id);
  const quiet = tense(id) ? GU().noRepeat.tense : GU().noRepeat.after, ev = story || arc || daily || { id: 'quiet_' + id, loc: 'counter', place: '마감 후', quiet: true, nodes: [{ n: fmt(quiet[totalDay(sv) % quiet.length], { name: pp(STORY.crew[id].name, '과', '와') }) }] }; // 볼 장면이 다 떨어지면 같은 대화를 다시 틀지 않고 짧은 지문
  const high = gradeAtLeast(sum.grade, 'A');
  const before = relStage(id);
  startVN({ ...ev, nodes: ev.nodes.concat(high && ev.bonus ? ev.bonus : []) }, id, () => {
    if (story) sv.seen[id]++;
    else if (!arc) { const g = tense(id) ? 0 : tune.affDaily; if (g) BD.gainAff(bsave(), id, g, 'daily', bondCfg()); G.state.vn.gain += g; if (!A.hasSlot(ev, 'daily') && !ev.quiet) sv.daily[ev.id] = (sv.daily[ev.id] || 0) + 1; }
    sceneTail(id, before, ev);
  });
}
/** 마감 후 카드 (내가 먼저 꺼내는 답, 다인 장면). 주인 크루가 있으면 결과 줄 뒤 하루를 닫고, 다인 장면은 바로 닫는다. */
export function startCard(cardId: string) {
  const sum = G.state.sum, c = A.afterCards([sum.partner, sum.rider].filter(Boolean)).find(x => x.id === cardId);
  if (!c) return;
  const sv = G.state.save, owner = c.owner, before = owner ? relStage(owner) : 0;
  if (owner) { G.state.bondNotes = A.keepPromises('after', owner); G.state.axesBefore = A.axesNow(owner); }
  startVN({ ...c.scene, cast: c.cast }, owner, () => { if (owner) sceneTail(owner, before, c.scene); else endDay(); });
}
export function startDate(id: string, type: Loose, byMe: Loose) { // 퇴근 후 약속: 크루가 청했거나(byMe 아님) 내가 청했다
  const sv = G.state.save, D = STORY.dates[id][type], cr = STORY.crew[id], key = id + ':' + type, first = !sv.dates[key];
  const NR = GU().noRepeat, dating = sv.partner === id, short: string = (dating && NR.typeDating[type]) || NR.typeName[type] || STORY.dateTypes.find((t: Loose) => t.id === type).name, before = relStage(id);
  const pre = byMe ? [{ s: id, t: cr.accept, tb: cr.acceptB, f: 'smile' }] : [];
  const covered = dateCost(type, !!byMe, sv.wallet, SHOP.dateCost).covered, tr = STORY.growth && STORY.growth.date && STORY.growth.date.treated && STORY.growth.date.treated[id];
  const arc = A.pickArc(id, 'date:' + type); // 사귀는 사이의 첫 약속 같은 연애 길 장면이 이 약속 자리에 있으면 그것
  const again: string[] = dating ? NR.dateDating : NR.date, body = first ? D.nodes : [{ n: fmt(BD.rotate<string>(again, (sv.dates[key] || 1) - 1 + totalDay(sv)) || '', { name: pp(cr.name, '과', '와'), type: short }) }]; // 같은 약속은 두 번째부터 대본을 다시 틀지 않는다
  BD.pickedOther(bsave(), id, [G.state.sum.partner, G.state.sum.rider].filter(Boolean), bToday(), bondCfg()); // 연인이 근무한 날 다른 크루와 약속을 갔다 (3.6)
  const ev = arc ? { ...arc, nodes: A.numbered(pre, 'p').concat(A.numbered(arc.nodes)) } : { id: 'date_' + id + '_' + type, loc: D.loc, place: D.place, nodes: pre.concat(body, covered && Array.isArray(tr) ? tr : []) }; // 내 지갑이 모자라 그 크루가 낸 날은 마지막에 그 한마디
  G.state.bondNotes = A.keepPromises('date', id, type); G.state.axesBefore = A.axesNow(id);
  startVN(ev, id, () => {
    const g = first ? tune.affDate : tune.affDateAgain, sta = type === 'meal' ? tune.dateStaMeal : type === 'drink' ? tune.dateStaDrink : 0;
    BD.gainAff(bsave(), id, g, 'date:' + type, bondCfg()); G.state.vn.gain += g; if (!arc) sv.dates[key] = (sv.dates[key] || 0) + 1; // 연애 길 장면이 대신 나온 날은 세지 않는다: 그 약속의 첫 장면은 다음에 볼 수 있다
    sv.stamina = clamp(sv.stamina + sta, 1, 5);
    const cost = dateCost(type, !!byMe, sv.wallet, SHOP.dateCost); // 약속 비용: 지갑이 모자라면 있는 만큼만 내고 약속은 그대로 간다
    sv.wallet -= cost.pay; if (cost.covered) sv.flags['treated_by_' + id] = true;
    const came = arc || first ? fmt(NR.went[dating ? 1 : 0], { type: short }) : ''; // 되풀이 날은 바로 앞 지문이 이미 다녀왔다고 말했다
    const line = [came, cost.pay > 0 ? fmt(GU().shop.datePaid, { won: won(cost.pay) }) : '', cost.covered ? fmt(GU().shop.dateCovered, { name: pp(cr.name, '이', '가') }) : '', sta > 0 ? NR.fed : sta < 0 ? NR.drunk : ''].filter(Boolean).join(' ');
    sceneTail(id, before, ev, line);
  });
}
export function startBefore(id: string) { // 출근 전: 파트너와의 짧은 장면. 며칠에 한 번은 오늘의 라이더와 마주친다. 끝나면 영업 시작
  if (!id) { G.scene = 'play'; return; } // 혼자 근무: 바로 영업
  const sv = G.state.save, rid = G.state.d.rider, rc = STORY.crew[rid];
  G.state.bondNotes = A.keepPromises('pick', id); // 파트너로 고르는 약속 (3.6)
  const reacts = A.takeReacts([id, rid].filter(Boolean)); // 다른 크루의 길이 바뀐 뒤 처음 만남: 반응 조각이 출근 전 장면 앞에 붙는다
  let who = id, ev = A.pickArc(id, 'before'); // 연애 길의 출근 전 장면 (거절 다음 날의 회복 조각, 숨기다 티 나는 날 …)
  if (!ev && rid && (ev = A.pickArc(rid, 'before'))) who = rid;
  if (!ev && totalDay(sv) % tune.beforeRiderEvery === 0) { ev = pickScene(STORY.before[rid], rid, sv.before, 'before'); if (ev) who = rid; }
  if (!ev) ev = pickScene(STORY.before[id], id, sv.before, 'before');
  if (!ev && reacts.length) ev = { id: 'react_' + id, loc: 'counter', place: '출근', nodes: [] };
  if (!ev) { G.scene = 'play'; return; }
  if (reacts.length) ev = { ...ev, nodes: A.numbered(reacts, 'r').concat(A.numbered(ev.nodes)) }; // 앞에 줄이 붙어도 장면 안의 줄 번호(vary 의 본 횟수)는 그대로
  const tr = sv.flags.treat_day === totalDay(sv) && STORY.growth && STORY.growth.treat && STORY.growth.treat[who]; // 야식을 쏜 날: 장면 앞에 그 크루의 인사
  if (Array.isArray(tr)) { delete sv.flags.treat_day; ev = { ...ev, nodes: A.numbered(tr, 't').concat(A.numbered(ev.nodes)) }; }
  const tail = who === id ? (rc.hello ? [{ s: rid, t: dailyLine(rid, 'hello', helloLines(rid)), f: 'work' }] : []) : [{ s: id, t: dailyLine(id, 'start', workLines(id, 'start')), f: 'work' }]; // 장면에 없던 쪽이 마지막에 한마디 (목록이면 날마다 돌림)
  startVN({ ...ev, nodes: ev.nodes.concat(tail) }, who, () => { if (!ev.slot) sv.before[ev.id] = (sv.before[ev.id] || 0) + 1; G.scene = 'play'; });
}
export function weekendCrew() { // 주말 약속을 잡을 수 있는 크루: 관계 단계에 맞는(장면의 rel) 볼 장면이 있고 다투지 않는 사람, 가까운 순서로 셋까지
  const sv = G.state.save;
  const lock = (id: string) => BD.dateLocked(bsave(), id, 'weekend', bondCfg()); // 사귀는 동안 다른 크루의 주말 약속은 잠긴다 (연애 길 장면은 예외: 친구 길의 주말)
  const can = CREW_IDS.filter(id => A.pickArc(id, 'weekend') || (!lock(id) && !tense(id) && pickScene(STORY.weekend[id], id, sv.weekend, 'weekend'))), arc = (id: string) => (A.pickArc(id, 'weekend') ? 0 : 1);
  return byCloseness(can).sort((a, b) => arc(a) - arc(b)).slice(0, 3); // 사귀는 사이의 주말처럼 이야기가 이어지는 약속이 먼저
}
/** 주말 첫머리의 다인 장면 (slot 'weekend', 예: 한강 공원 소풍). 있으면 틀고 끝나면 then, 없으면 false. */
export function startWeekendEns(then: () => void): boolean {
  const e = A.pickEns('weekend', []);
  if (!e) return false;
  startVN({ ...e, cast: A.castOfEns(e, []) }, null, then);
  return true;
}
export function startWeekend(id: string) { // 주말 약속: 호감 단계의 크루와 쉬는 날을 보낸다. 끝나면 다음 주로
  const sv = G.state.save, arc = A.pickArc(id, 'weekend'), ev = arc || pickScene(STORY.weekend[id], id, sv.weekend, 'weekend'), before = relStage(id);
  if (!ev) { nextWeek(); return; }
  G.state.bondNotes = A.keepPromises('weekend', id); G.state.axesBefore = A.axesNow(id);
  startVN(ev, id, () => {
    BD.gainAff(bsave(), id, tune.affWeekend, 'weekend', bondCfg()); G.state.vn.gain += tune.affWeekend; if (!arc) sv.weekend[ev.id] = (sv.weekend[ev.id] || 0) + 1;
    sceneTail(id, before, ev, '주말을 같이 보냈어요.', nextWeek);
  });
}
/** 그 크루와 볼 이야기나 연애 길 장면(답, 진전)이 마감 후에 기다리는가. */
function waiting(id: string): boolean { const s = afterScene(id); return !!(s.story || s.arc || A.pickArc(id, 'card')); }
export function openAfter() { // 정산 뒤: 누구와 시간을 보낼지 고른다. 오늘 같이 일한 파트너와 라이더가 있다
  const sv = G.state.save, sum = G.state.sum, present = [sum.partner, sum.rider].filter(Boolean), saved = sv.closing;
  let request = saved && saved.request !== undefined ? saved.request : null;
  if (!saved || saved.request === undefined) for (const id of present) { // 이어 하기로 돌아온 날은 그날 정해진 제안을 그대로 쓴다
    const k = relStage(id);
    if (tense(id) || waiting(id)) continue; // 다투는 동안과, 볼 이야기·할 말이 기다리는 날에는 약속을 청하지 않는다 (약속을 받을수록 이야기가 늦어지지 않게)
    if (k < 1 || !(!sv.flags['asked_' + id] || rng() < tune.dateChance)) continue;
    const types = STORY.dateTypes.filter((t: Loose) => k >= t.rel && STORY.dates[id][t.id] && !BD.dateLocked(bsave(), id, t.id, bondCfg())), fresh = types.filter((t: Loose) => !sv.dates[id + ':' + t.id]), pool = fresh.length ? fresh : types;
    if (!pool.length) continue;
    request = { id, type: pool[Math.floor(rng() * pool.length)].id }; sv.flags['asked_' + id] = true;
    break;
  }
  const hd = sum.plan ? incDef(sum.plan.incident) : null;
  G.state.after = { present, request, mode: 'main', who: null, said: null, hoesik: hd && hd.timing === 'after' ? hd.id : null };
  if (saved && saved.request === undefined) { saved.request = request; persist(); }
  G.scene = 'after';
}
/** 정산은 저장됐는데 마감 후를 끝내지 못한 날이면 그 화면으로 돌아간다 (이어 하기). 아니면 false. */
export function resumeClosing(): boolean {
  const sv = G.state.save, c = sv.closing;
  if (!c) return false;
  if (c.day !== totalDay(sv)) { sv.closing = null; return false; }
  G.state.sum = { partner: c.partner, rider: c.rider, grade: c.grade, len: c.len, week: sv.week, day: sv.day, plan: todayPlan() };
  openAfter();
  return true;
}
/** 오늘 마감 후에 내가 먼저 약속을 청할 수 있는 크루. 다투는 동안에는 청할 수 없다. */
export function canInvite(): string[] { return G.state.after.present.filter((id: string) => relStage(id) >= 1 && !tense(id)); }
export function afterActs(): Loose[] { // 지금 고를 수 있는 것들
  const a = G.state.after, sv = G.state.save, out = [], can = canInvite();
  if (a.mode === 'main') {
    if (a.hoesik) out.push({ id: 'hoesik', kind: 'hoesik' });
    for (const c of A.afterCards(a.present)) out.push({ id: c.id, kind: 'card', who: c.owner, cast: c.cast, label: (c.scene.card && c.scene.card.label) || '' }); // 내가 먼저 꺼내는 답, 다 같이 남은 장면
    a.present.forEach((id: Loose, i: Loose) => out.push({ id: 'ev' + i, kind: 'event', who: id }));
    if (a.request) out.push({ id: 'yes', kind: 'request', who: a.request.id });
    if (can.length) out.push({ id: 'invite', kind: 'invite' });
  } else if (a.mode === 'who') {
    can.forEach((id: Loose) => out.push({ id: 'w_' + id, kind: 'who', who: id })); out.push({ id: 'back', kind: 'back' });
  } else {
    STORY.dateTypes.filter((t: Loose) => STORY.dates[a.who][t.id]).forEach((t: Loose) => out.push({ id: 't_' + t.id, kind: 'type', type: t, who: a.who, locked: relStage(a.who) < t.rel || BD.dateLocked(bsave(), a.who, t.id, bondCfg()), byPartner: BD.dateLocked(bsave(), a.who, t.id, bondCfg()) })); out.push({ id: 'back', kind: 'back' });
  }
  return out;
}
function endDay() {
  const sv = G.state.save, sum = G.state.sum, hd = sum.plan ? incDef(sum.plan.incident) : null;
  if (hd && hd.timing === 'after' && sum.plan.choice === null) { recordIncident(hd, null, sum.plan.param); sum.plan.choice = '-'; sv.flags.hoesik_missed_day = totalDay(sv) + 1; } // 회식에 가지 않았다: 다음 근무에 파트너가 어제 얘기를 한다
  if (sum.partner) sv.count[sum.partner]++;
  A.closeDay(sum.partner || null, sum.rider || null); // 축 정리(근무·배달·사건에서 오른 몫), 같이 일한 크루의 서운함, 기한 지난 약속
  G.state.after = null;
  sv.stamina = clamp(sv.stamina - (tune.staminaDayCost + shiftDef(sum.len || 'normal', PROGRESSION).staminaCostAdd) + tune.staminaSleep, 1, 5); // 짧은 근무는 덜 지친다
  sv.day++; sv.closing = null; persist();
  if (sv.day > tune.weekDays) G.scene = 'results'; else goMorning();
}
/**
 * 하루의 시작 (설계 3.0): 오늘의 계획을 세우고, 장면으로 시작하는 사건(돌아온 날)이 있으면 그것부터, 2일차부터는 '오늘의 근무', 1일차는 바로 파트너 선택.
 */
export function goMorning() {
  const sv = G.state.save, plan = ensurePlan(), def = incDef(plan.incident);
  if (def && def.timing === 'scene' && plan.choice === null) { // 선택지 없는 사건: 짧은 장면과 자동 결과
    const who = plan.param.who || plan.param.absent || null, cr = who ? STORY.crew[who] : null, info = incInfo(def.id), fb = GU().incFallback[def.id] || {};
    const sc = STORY.incidents && STORY.incidents[def.id] && STORY.incidents[def.id].scene, lines = Array.isArray(sc) ? sc : sc && who ? sc[who] : null;
    const nodes: Loose[] = Array.isArray(lines) && lines.length ? lines : [{ n: fmt(fb.scene || info.notice, { name: cr ? pp(cr.name, '이', '가') : '', who: cr ? cr.name : '' }) }];
    plan.choice = '-';
    startVN({ id: 'inc_' + def.id, loc: 'crewroom', place: GU().payday.promoPlace, nodes }, who, () => {
      applyOutcome(resolveAuto(def, plan.param, sv.inc, sv.flags), null, plan.param.rider || null);
      recordIncident(def, null, plan.param);
      G.scene = totalDay(sv) >= 2 ? 'brief' : 'pick';
    });
    if (who) { G.state.vn.shown = who; G.state.vn.face = 'smile'; }
    return;
  }
  if (sv.flags.v5_migrated && !sv.flags.v5_hello && Array.isArray(STORY.growth && STORY.growth.v5hello)) { // 예전(v4) 저장을 처음 이어 할 때: 직급·급여 명세가 생긴 것을 알리는 짧은 장면, 한 번만
    sv.flags.v5_hello = true;
    startVN({ id: 'v5_hello', loc: 'crewroom', place: GU().payday.promoPlace, nodes: STORY.growth.v5hello }, 'seongdo', () => { G.scene = totalDay(sv) >= 2 ? 'brief' : 'pick'; });
    return;
  }
  if (sv.flags.v6_migrated && !sv.flags.v6_hello) { // v5 저장을 처음 이어 할 때: 관계가 입체가 된 것을 알리는 짧은 장면 (E-01), 한 번만. 작성 대기면 건너뛴다
    sv.flags.v6_hello = true;
    const hello = STORY.arcUi && STORY.arcUi.v6hello;
    if (Array.isArray(hello) && hello.length) { startVN({ id: 'v6_hello', loc: 'crewroom', place: GU().payday.promoPlace, nodes: hello }, 'seongdo', () => { G.scene = totalDay(sv) >= 2 ? 'brief' : 'pick'; }); return; }
  }
  const morning = A.pickEns('morning', []); // 크루끼리의 아침 장면 (사건 다음 날 등)
  if (morning) { startVN({ ...morning, cast: A.castOfEns(morning, []) }, null, () => { G.scene = totalDay(sv) >= 2 ? 'brief' : 'pick'; }); return; }
  G.scene = totalDay(sv) >= 2 ? 'brief' : 'pick';
}
const flt = (nodes: Loose): Loose[] => { const fl = G.state.save.flags; return (Array.isArray(nodes) ? nodes : []).filter((n: Loose) => (!n.if || fl[n.if]) && (!n.ifnot || !fl[n.ifnot])); };
/**
 * 회식 (마감 후, 여럿이 나오는 장면): 모이는 장면 → 옆자리 고르기 → 2차 고르기. 화자가 바뀔 때마다 스탠딩이 바뀐다. 끝나면 하루를 닫는다.
 * 문장은 STORY.incidents.hoesik (세 편을 겪은 횟수로 돌려 쓴다), 없으면 안내 요약으로 대신한다.
 */
export function startHoesik() {
  const sv = G.state.save, sum = G.state.sum, plan = sum.plan, def = incDef(plan.incident)!, AU = GU().after, info = incInfo(def.id), W: Loose = (STORY.incidents && STORY.incidents[def.id]) || {};
  const base = castOf(def, plan.param, sum.partner, sum.rider), picks: string[] = [];
  const ens = A.pickEns('hoesik', base), talk: Loose[] = ens ? A.prepNodes(ens.nodes, null, ens.id, '', []) : []; // 크루끼리 회식 장면이 있으면 여는 장면 대신 (옆자리·2차 선택은 그대로)
  const cast = ens ? [...new Set<string>([...A.castOfEns(ens, base), ...talk.map(n => n.s).filter(Boolean), ...base])] : base; // 그 장면에서 말한 크루는 회식에 온 사람이다: 옆자리에도 앉을 수 있다
  const eds: Loose[] = Array.isArray(W.editions) && W.editions.length ? W.editions : [W], ed = (ens && eds.find(e => e.id === ens.edition)) || eds[(sv.inc.count[def.id] || 0) % eds.length] || {}; // 장면이 정한 가게가 있으면 그 편
  const of = (m: Loose, id: string): Loose[] => flt(m && m[id]);
  const pick = (cid: string, extra: Record<string, string>) => () => { picks.push(cid); applyOutcome(resolveChoice(def, cid, { ...plan.param, ...extra }, sv.flags), sum.partner, sum.rider, cast); };
  const open = def.choices.filter(c => !c.pick && (!c.need || c.need.wallet === undefined || sv.wallet >= c.need.wallet));
  const pairKey = ed.pair ? Object.keys(ed.pair).find(k => k.split('_').every(id => cast.includes(id))) : null;
  const seatOf = (id: string): Loose[] => { // 옆자리 장면: 관계 단계에 맞는 것 (그 단계 이하에서 가장 높은 것)
    const list: Loose[] = (W.seat && W.seat[id]) || [], k = relStage(id), ok = list.filter(x => (x.rel || 0) <= k).sort((a, b) => (b.rel || 0) - (a.rel || 0))[0];
    const nodes = flt(ok && ok.nodes);
    return nodes.length ? nodes : [{ s: id, t: STORY.crew[id].accept, tb: STORY.crew[id].acceptB, f: 'smile' }];
  };
  const after = (cid: string): Loose[] => { // 2차 선택의 뒤
    const r = info.choice(cid).result;
    if (cid === 'home') return flt(W.home && W.home.open).concat(cast.slice(0, 2).flatMap(id => of(W.home, id)), r ? [{ n: r }] : []);
    const m = cid === 'secondTreat' ? W.treat : (ens && ens.second) || ed.second, lines = cast.slice(0, 3).flatMap(id => of(m, id));
    return lines.length ? lines : [{ n: r || AU.hoesikEnd }];
  };
  if (ens) A.finishScene(ens.id, 'ens', []);
  const nodes: Loose[] = (ens ? talk : flt(ed.open).length ? flt(ed.open) : [{ n: (GU().incFallback[def.id] || {}).scene || info.notice }]).concat(
    ens ? [] : cast.flatMap(id => of(ed.arrive, id)), !ens && pairKey ? flt(ed.pair[pairKey]) : [], sv.flags.promo_party ? cast.slice(0, 2).flatMap(id => of(W.promo, id)) : [],
    ens && flt(W.seatAskEns).length ? flt(W.seatAskEns) : flt(W.seatAsk).length ? flt(W.seatAsk) : [{ n: AU.seatQ }],
    [{ c: cast.slice(0, 3).map(id => ({ t: fmt(AU.seat, { name: STORY.crew[id].name }), run: pick('seat', { pick: id }), then: seatOf(id) })) }],
    flt(W.secondAsk).length ? flt(W.secondAsk) : [{ n: AU.secondQ }],
    [{ c: open.slice(0, 3).map(c => ({ t: info.choice(c.id).label, run: pick(c.id, {}), then: after(c.id) })) }],
    [{ n: AU.hoesikEnd }]);
  startVN({ id: 'inc_' + def.id, loc: ed.loc || W.loc || 'bar', place: ed.place || W.place || AU.hoesikPlace, nodes }, null, () => { recordIncident(def, picks, plan.param); plan.choice = picks.join('+') || '-'; endDay(); });
}
/** 승진 장면 (급여와 심사 뒤): 점장의 말은 지문으로, 이어서 가까운 크루 셋이 한마디씩. 끝나면 done. */
export function startPromotion(rank: number, done: () => void) {
  const sv = G.state.save, T = GU().payday, id = PROGRESSION.ranks[rank].id, W = STORY.growth && STORY.growth.promote;
  const one = (x: Loose) => (Array.isArray(x) ? x[0] : x);
  const top = byCloseness(CREW_IDS).slice(0, 3);
  const boss = flt(W && W.boss && W.boss[id]);
  const nodes: Loose[] = boss.length ? boss.slice() : [{ n: fmt(T.promoBoss, { name: sv.name, rank: pp(rankName(rank), '이에요', '예요') }) }];
  for (const c of top) {
    const x = W && W.cheer && W.cheer[c] && W.cheer[c][id], lines = Array.isArray(x) ? flt(x.filter((n: Loose) => n && typeof n === 'object')) : [];
    if (lines.length) nodes.push(...lines); else nodes.push(typeof one(x) === 'string' && one(x) ? { s: c, t: one(x), f: 'smile' } : { n: fmt(T.promoCheer, { name: pp(STORY.crew[c].name, '이', '가') }) });
  }
  startVN({ id: 'promote_' + id, loc: 'crewroom', place: T.promoPlace, nodes }, null, done);
}
export function nextWeek() { // 주말을 쉬고 다음 주로
  const sv = G.state.save;
  sv.week++; sv.day = 1; sv.grades = []; sv.sales = 0; sv.stamina = tune.staminaStart; persist();
  G.curSeason = seasonOf(sv);
  goMorning();
}
