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
import { CREW_IDS, bm, relIdx } from '../relationship/rel';
import { seasonOf, totalDay } from '../shop/calendar';
import { fill } from './text';
import { vnChoiceY } from '../render/vn-layout';
import * as pick from '../game/story';
import { gradeAtLeast } from '../game/rating';
// 이야기 장면의 진행과 하루의 흐름
// ---- 이야기 장면 (마감 후 이벤트) ----------------------------------------------------------
export const vnPref = { auto: false }; // '자동' 은 장면이 바뀌어도 켜 둔 대로 간다
export function startVN(ev: Loose, owner: Loose, after: Loose) {
  const fl = G.state.save.flags, nodes = ev.nodes.filter((n: Loose) => (!n.if || fl[n.if]) && (!n.ifnot || !fl[n.ifnot])).map((n: Loose) => ({ ...n }));
  const prev = G.scene === 'event' ? G.state.vn : null, aff = owner ? G.state.save.aff[owner] : 0;
  G.state.vn = { nodes, i: 0, chars: 0, loc: ev.loc, place: ev.place, owner, shown: null, face: 'neutral', after, id: ev.id, gain: 0, last: null, age: 0, choiceT: 0,
    // 아래는 보여 주는 데만 쓴다 (js/scenes-vn.js): 스탠딩 등장과 표정 바뀜, 감정 기호, 지문일 때 물러남, 고른 선택지, 넘기기 · 자동, 관계 표시가 보여 주는 호감도
    showT: 0, faceT: 9, seenWho: null, seenFace: null, emote: null, dim: 0, picked: null, skip: false, skipT: 0, autoT: 0,
    rel0: relIdx(aff), affSeen: aff, affView: aff, relPop: -9, plus: null };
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
  if (n && n.set) G.state.save.flags[n.set] = true;
  if (n && !n.c) v.last = n;
}
export function vnText(n: Loose) { return fill((n.tb && bm(G.state.vn.owner) ? n.tb : n.t) || n.n || ''); }
export function optText(o: Loose) { return o.tb && bm(G.state.vn.owner) ? o.tb : o.t; }
export function vnNext() {
  const v = G.state.vn, n = v.nodes[v.i];
  if (!n || n.c) return;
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
  if (o.aff && v.owner) {
    sv.aff[v.owner] += o.aff; v.gain += o.aff;
    if (o.aff > 0) vnHearts(v, o.aff, 360, vnChoiceY(n.c.length, k) + 44); else v.affSeen = sv.aff[v.owner];
  }
  if (o.sta) sv.stamina = Math.min(5, sv.stamina + o.sta);
  if (o.flag) sv.flags[o.flag] = true;
  v.nodes.splice(v.i, 1, ...o.then.map((x: Loose) => ({ ...x })));
  sfx.choice(); events.push('choice');
  enterNode();
}
// 관계 단계에 맞는 장면 가운데 가장 덜 본 것. 같으면 더 깊은 단계의 것부터 (새로 열린 장면이 먼저 나온다)
export function pickScene(pool: Loose, id: string, seenMap: Loose) {
  return pick.pickScene<Loose>(pool, relIdx(G.state.save.aff[id]), seenMap); // 규칙은 game/story.ts
}
export function nextStory(id: string) { return pick.nextStory<Loose>(STORY.events[id], G.state.save.seen[id], relIdx(G.state.save.aff[id])); } // 지금 볼 수 있는 다음 긴 이야기
export function lockedStory(id: string) { return pick.lockedStory<Loose>(STORY.events[id], G.state.save.seen[id], relIdx(G.state.save.aff[id])); } // 다음 이야기가 있지만 관계가 모자라다
function sceneTail(id: string, before: Loose, ev: Loose, extra?: Loose, done = endDay) { // 장면이 끝난 뒤: 호감도와 속마음을 보여 주고 하루(또는 주말)를 닫는다
  const sv = G.state.save, v = G.state.vn, cr = STORY.crew[id], R = STORY.rel, after = relIdx(sv.aff[id]);
  const change = after !== before ? `${R[before].e} ${R[before].label} → ${R[after].e} ${R[after].label}` : `${R[after].e} ${R[after].label}`;
  const tail = [{ n: `${cr.name} 호감도 +${v.gain} · ${change}` }].concat(extra ? [{ n: extra }] : [], [{ n: `${cr.name}의 속마음: "${cr.mind[after]}"` }]);
  const seen = v.owner === id ? v.affSeen : sv.aff[id]; // 방금 끝난 장면에서 관계 표시가 보여 주던 호감도
  startVN({ id: ev.id, loc: ev.loc, place: ev.place, nodes: tail }, id, done);
  G.state.vn.shown = id; G.state.vn.face = after > before ? 'shy' : 'neutral';
  if (after > before) { // 관계 단계가 올랐다: 띠 알림과 색종이
    banner(change, `${josa(cr.name, '과', '와')} 한 걸음 더 가까워졌어요`, UI.pink, 1.6, 684); // 얼굴 아래, 대사 창 위를 지나간다
    burst('confetti', 360, 640, 36); G.state.vn.relPop = fxClock + 0.15;
  } else if (sv.aff[id] > seen) { G.state.vn.affSeen = G.state.vn.affView = seen; vnHearts(G.state.vn, sv.aff[id] - seen, 360, 900, v.gain); } // 장면에서 오른 만큼 막대가 마저 차오른다
}
export function startEvent(id: string) { // 마감 후: 고른 크루와의 이야기. 볼 수 있는 긴 이야기가 없으면 일상 장면
  const sv = G.state.save, sum = G.state.sum;
  const story = nextStory(id), ev = story || pickScene(STORY.daily[id], id, sv.daily);
  const high = gradeAtLeast(sum.grade, 'A');
  const before = relIdx(sv.aff[id]);
  startVN({ ...ev, nodes: ev.nodes.concat(high && ev.bonus ? ev.bonus : []) }, id, () => {
    if (story) sv.seen[id]++;
    else { sv.aff[id] += tune.affDaily; G.state.vn.gain += tune.affDaily; sv.daily[ev.id] = (sv.daily[ev.id] || 0) + 1; }
    sceneTail(id, before, ev);
  });
}
export function startDate(id: string, type: Loose, byMe: Loose) { // 퇴근 후 약속: 크루가 청했거나(byMe 아님) 내가 청했다
  const sv = G.state.save, D = STORY.dates[id][type], cr = STORY.crew[id], key = id + ':' + type, first = !sv.dates[key];
  const tname = STORY.dateTypes.find((t: Loose) => t.id === type).name, before = relIdx(sv.aff[id]);
  const pre = byMe ? [{ s: id, t: cr.accept, tb: cr.acceptB, f: 'smile' }] : [];
  const ev = { id: 'date_' + id + '_' + type, loc: D.loc, place: D.place, nodes: pre.concat(D.nodes) };
  startVN(ev, id, () => {
    const g = first ? tune.affDate : tune.affDateAgain, sta = type === 'meal' ? tune.dateStaMeal : type === 'drink' ? tune.dateStaDrink : 0;
    sv.aff[id] += g; G.state.vn.gain += g; sv.dates[key] = (sv.dates[key] || 0) + 1;
    sv.stamina = clamp(sv.stamina + sta, 1, 5);
    sceneTail(id, before, ev, `${tname} 약속을 다녀왔어요.` + (sta > 0 ? ' 든든하게 먹어서 체력 +1' : sta < 0 ? ' 내일은 조금 피곤할 거예요. 체력 -1' : ''));
  });
}
export function startBefore(id: string) { // 출근 전: 파트너와의 짧은 장면. 며칠에 한 번은 오늘의 라이더와 마주친다. 끝나면 영업 시작
  const sv = G.state.save, rid = G.state.d.rider, rc = STORY.crew[rid];
  let who = id, ev = null;
  if (totalDay(sv) % tune.beforeRiderEvery === 0) { ev = pickScene(STORY.before[rid], rid, sv.before); if (ev) who = rid; }
  if (!ev) ev = pickScene(STORY.before[id], id, sv.before);
  if (!ev) { G.scene = 'play'; return; }
  const tail = who === id ? (rc.hello ? [{ s: rid, t: rc.hello[Math.min(2, relIdx(sv.aff[rid]))], f: 'work' }] : []) : [{ s: id, t: STORY.crew[id].work.start, f: 'work' }]; // 장면에 없던 쪽이 마지막에 한마디
  startVN({ ...ev, nodes: ev.nodes.concat(tail) }, who, () => { sv.before[ev.id] = (sv.before[ev.id] || 0) + 1; G.scene = 'play'; });
}
export function weekendCrew() { // 주말 약속을 잡을 수 있는 크루: 호감 단계이고 볼 장면이 있는 사람, 가까운 순서로 셋까지
  const sv = G.state.save;
  return CREW_IDS.filter(id => relIdx(sv.aff[id]) >= 3 && pickScene(STORY.weekend[id], id, sv.weekend)).sort((a, b) => sv.aff[b] - sv.aff[a]).slice(0, 3);
}
export function startWeekend(id: string) { // 주말 약속: 호감 단계의 크루와 쉬는 날을 보낸다. 끝나면 다음 주로
  const sv = G.state.save, ev = pickScene(STORY.weekend[id], id, sv.weekend), before = relIdx(sv.aff[id]);
  if (!ev) { nextWeek(); return; }
  startVN(ev, id, () => {
    sv.aff[id] += tune.affWeekend; G.state.vn.gain += tune.affWeekend; sv.weekend[ev.id] = (sv.weekend[ev.id] || 0) + 1;
    sceneTail(id, before, ev, '주말을 같이 보냈어요.', nextWeek);
  });
}
export function openAfter() { // 정산 뒤: 누구와 시간을 보낼지 고른다. 오늘 같이 일한 파트너와 라이더가 있다
  const sv = G.state.save, sum = G.state.sum, present = [sum.partner, sum.rider];
  let request = null;
  for (const id of present) {
    const k = relIdx(sv.aff[id]);
    if (k < 1 || !(!sv.flags['asked_' + id] || rng() < tune.dateChance)) continue;
    const types = STORY.dateTypes.filter((t: Loose) => k >= t.rel && STORY.dates[id][t.id]), fresh = types.filter((t: Loose) => !sv.dates[id + ':' + t.id]), pool = fresh.length ? fresh : types;
    if (!pool.length) continue;
    request = { id, type: pool[Math.floor(rng() * pool.length)].id }; sv.flags['asked_' + id] = true;
    break;
  }
  G.state.after = { present, request, mode: 'main', who: null, said: null };
  G.scene = 'after';
}
export function afterActs(): Loose[] { // 지금 고를 수 있는 것들
  const a = G.state.after, sv = G.state.save, out = [], can = a.present.filter((id: Loose) => relIdx(sv.aff[id]) >= 1);
  if (a.mode === 'main') {
    a.present.forEach((id: Loose, i: Loose) => out.push({ id: 'ev' + i, kind: 'event', who: id }));
    if (a.request) out.push({ id: 'yes', kind: 'request', who: a.request.id });
    if (can.length) out.push({ id: 'invite', kind: 'invite' });
  } else if (a.mode === 'who') {
    can.forEach((id: Loose) => out.push({ id: 'w_' + id, kind: 'who', who: id })); out.push({ id: 'back', kind: 'back' });
  } else {
    STORY.dateTypes.filter((t: Loose) => STORY.dates[a.who][t.id]).forEach((t: Loose) => out.push({ id: 't_' + t.id, kind: 'type', type: t, who: a.who, locked: relIdx(sv.aff[a.who]) < t.rel })); out.push({ id: 'back', kind: 'back' });
  }
  return out;
}
function endDay() {
  const sv = G.state.save;
  sv.count[G.state.sum.partner]++;
  G.state.after = null;
  sv.stamina = clamp(sv.stamina - tune.staminaDayCost + tune.staminaSleep, 1, 5);
  sv.day++; persist();
  G.scene = sv.day > tune.weekDays ? 'results' : 'pick';
}
export function nextWeek() { // 주말을 쉬고 다음 주로
  const sv = G.state.save;
  sv.week++; sv.day = 1; sv.grades = []; sv.sales = 0; sv.stamina = tune.staminaStart; persist();
  G.curSeason = seasonOf(sv);
  G.scene = 'pick';
}
