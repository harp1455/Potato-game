// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 이야기 장면의 진행과 하루의 흐름
'use strict';
// ---- 이야기 장면 (마감 후 이벤트) ----------------------------------------------------------
function startVN(ev, owner, after) {
  const fl = state.save.flags, nodes = ev.nodes.filter(n => (!n.if || fl[n.if]) && (!n.ifnot || !fl[n.ifnot])).map(n => ({ ...n }));
  state.vn = { nodes, i: 0, chars: 0, loc: ev.loc, place: ev.place, owner, shown: null, face: 'neutral', after, id: ev.id, gain: 0, last: null, age: 0, choiceT: 0 };
  enterNode(); scene = 'event';
}
function enterNode() {
  const v = state.vn, n = v.nodes[v.i];
  v.chars = 0; v.age = 0; v.choiceT = 0;
  if (n && n.s) { v.face = n.f || 'neutral'; v.shown = n.s; }
  if (n && n.set) state.save.flags[n.set] = true;
  if (n && !n.c) v.last = n;
}
function vnText(n) { return fill((n.tb && bm(state.vn.owner) ? n.tb : n.t) || n.n || ''); }
function optText(o) { return o.tb && bm(state.vn.owner) ? o.tb : o.t; }
function vnNext() {
  const v = state.vn, n = v.nodes[v.i];
  if (!n || n.c) return;
  const full = vnText(n).length;
  if (v.chars < full) { v.chars = full; return; }
  v.i++;
  if (v.i >= v.nodes.length) { const f = v.after; f(); return; }
  enterNode();
}
function vnChoose(k) {
  const v = state.vn, n = v.nodes[v.i];
  if (!n || !n.c || !n.c[k]) return;
  const o = n.c[k], sv = state.save;
  if (o.aff && v.owner) { sv.aff[v.owner] += o.aff; v.gain += o.aff; burst('heart', 360, 520, 4 + o.aff * 2, { g: -120, up: 160, sp: 420 }); floatText(`호감도 +${o.aff}`, 360, 560, C.pink); }
  if (o.sta) sv.stamina = Math.min(5, sv.stamina + o.sta);
  if (o.flag) sv.flags[o.flag] = true;
  v.nodes.splice(v.i, 1, ...o.then.map(x => ({ ...x })));
  sfx.choice(); events.push('choice');
  enterNode();
}
// 관계 단계에 맞는 장면 가운데 가장 덜 본 것. 같으면 더 깊은 단계의 것부터 (새로 열린 장면이 먼저 나온다)
function pickScene(pool, id, seenMap) {
  const k = relIdx(state.save.aff[id]);
  const ok = (pool || []).filter(e => k >= (e.rel || 0) && (e.max === undefined || k <= e.max));
  if (!ok.length) return null;
  return ok.reduce((best, e) => { const a = seenMap[e.id] || 0, b = seenMap[best.id] || 0; return a < b || (a === b && (e.rel || 0) > (best.rel || 0)) ? e : best; });
}
function nextStory(id) { const ev = STORY.events[id][state.save.seen[id]]; return ev && relIdx(state.save.aff[id]) >= (ev.rel || 0) ? ev : null; } // 지금 볼 수 있는 다음 긴 이야기
function lockedStory(id) { const ev = STORY.events[id][state.save.seen[id]]; return ev && !nextStory(id) ? ev : null; } // 다음 이야기가 있지만 관계가 모자라다
function sceneTail(id, before, ev, extra, done = endDay) { // 장면이 끝난 뒤: 호감도와 속마음을 보여 주고 하루(또는 주말)를 닫는다
  const sv = state.save, v = state.vn, cr = STORY.crew[id], R = STORY.rel, after = relIdx(sv.aff[id]);
  const change = after !== before ? `${R[before].e} ${R[before].label} → ${R[after].e} ${R[after].label}` : `${R[after].e} ${R[after].label}`;
  const tail = [{ n: `${cr.name} 호감도 +${v.gain} · ${change}` }].concat(extra ? [{ n: extra }] : [], [{ n: `${cr.name}의 속마음: "${cr.mind[after]}"` }]);
  startVN({ id: ev.id, loc: ev.loc, place: ev.place, nodes: tail }, id, done);
  state.vn.shown = id; state.vn.face = after > before ? 'shy' : 'neutral';
  if (after > before) burst('heart', 360, 340, 14, { g: -100, up: 200, sp: 520 });
}
function startEvent(id) { // 마감 후: 고른 크루와의 이야기. 볼 수 있는 긴 이야기가 없으면 일상 장면
  const sv = state.save, sum = state.sum;
  const story = nextStory(id), ev = story || pickScene(STORY.daily[id], id, sv.daily);
  const high = GRADES.indexOf(sum.grade) >= GRADES.indexOf('A');
  const before = relIdx(sv.aff[id]);
  startVN({ ...ev, nodes: ev.nodes.concat(high && ev.bonus ? ev.bonus : []) }, id, () => {
    if (story) sv.seen[id]++;
    else { sv.aff[id] += tune.affDaily; state.vn.gain += tune.affDaily; sv.daily[ev.id] = (sv.daily[ev.id] || 0) + 1; }
    sceneTail(id, before, ev);
  });
}
function startDate(id, type, byMe) { // 퇴근 후 약속: 크루가 청했거나(byMe 아님) 내가 청했다
  const sv = state.save, D = STORY.dates[id][type], cr = STORY.crew[id], key = id + ':' + type, first = !sv.dates[key];
  const tname = STORY.dateTypes.find(t => t.id === type).name, before = relIdx(sv.aff[id]);
  const pre = byMe ? [{ s: id, t: cr.accept, tb: cr.acceptB, f: 'smile' }] : [];
  const ev = { id: 'date_' + id + '_' + type, loc: D.loc, place: D.place, nodes: pre.concat(D.nodes) };
  startVN(ev, id, () => {
    const g = first ? tune.affDate : tune.affDateAgain, sta = type === 'meal' ? tune.dateStaMeal : type === 'drink' ? tune.dateStaDrink : 0;
    sv.aff[id] += g; state.vn.gain += g; sv.dates[key] = (sv.dates[key] || 0) + 1;
    sv.stamina = clamp(sv.stamina + sta, 1, 5);
    sceneTail(id, before, ev, `${tname} 약속을 다녀왔어요.` + (sta > 0 ? ' 든든하게 먹어서 체력 +1' : sta < 0 ? ' 내일은 조금 피곤할 거예요. 체력 -1' : ''));
  });
}
function startBefore(id) { // 출근 전: 파트너와의 짧은 장면. 며칠에 한 번은 오늘의 라이더와 마주친다. 끝나면 영업 시작
  const sv = state.save, rid = state.d.rider, rc = STORY.crew[rid];
  let who = id, ev = null;
  if (totalDay(sv) % tune.beforeRiderEvery === 0) { ev = pickScene(STORY.before[rid], rid, sv.before); if (ev) who = rid; }
  if (!ev) ev = pickScene(STORY.before[id], id, sv.before);
  if (!ev) { scene = 'play'; return; }
  const tail = who === id ? (rc.hello ? [{ s: rid, t: rc.hello[Math.min(2, relIdx(sv.aff[rid]))], f: 'work' }] : []) : [{ s: id, t: STORY.crew[id].work.start, f: 'work' }]; // 장면에 없던 쪽이 마지막에 한마디
  startVN({ ...ev, nodes: ev.nodes.concat(tail) }, who, () => { sv.before[ev.id] = (sv.before[ev.id] || 0) + 1; scene = 'play'; });
}
function weekendCrew() { // 주말 약속을 잡을 수 있는 크루: 호감 단계이고 볼 장면이 있는 사람, 가까운 순서로 셋까지
  const sv = state.save;
  return CREW_IDS.filter(id => relIdx(sv.aff[id]) >= 3 && pickScene(STORY.weekend[id], id, sv.weekend)).sort((a, b) => sv.aff[b] - sv.aff[a]).slice(0, 3);
}
function startWeekend(id) { // 주말 약속: 호감 단계의 크루와 쉬는 날을 보낸다. 끝나면 다음 주로
  const sv = state.save, ev = pickScene(STORY.weekend[id], id, sv.weekend), before = relIdx(sv.aff[id]);
  if (!ev) { nextWeek(); return; }
  startVN(ev, id, () => {
    sv.aff[id] += tune.affWeekend; state.vn.gain += tune.affWeekend; sv.weekend[ev.id] = (sv.weekend[ev.id] || 0) + 1;
    sceneTail(id, before, ev, '주말을 같이 보냈어요.', nextWeek);
  });
}
function openAfter() { // 정산 뒤: 누구와 시간을 보낼지 고른다. 오늘 같이 일한 파트너와 라이더가 있다
  const sv = state.save, sum = state.sum, present = [sum.partner, sum.rider];
  let request = null;
  for (const id of present) {
    const k = relIdx(sv.aff[id]);
    if (k < 1 || !(!sv.flags['asked_' + id] || rng() < tune.dateChance)) continue;
    const types = STORY.dateTypes.filter(t => k >= t.rel && STORY.dates[id][t.id]), fresh = types.filter(t => !sv.dates[id + ':' + t.id]), pool = fresh.length ? fresh : types;
    if (!pool.length) continue;
    request = { id, type: pool[Math.floor(rng() * pool.length)].id }; sv.flags['asked_' + id] = true;
    break;
  }
  state.after = { present, request, mode: 'main', who: null, said: null };
  scene = 'after';
}
function afterActs() { // 지금 고를 수 있는 것들
  const a = state.after, sv = state.save, out = [], can = a.present.filter(id => relIdx(sv.aff[id]) >= 1);
  if (a.mode === 'main') {
    a.present.forEach((id, i) => out.push({ id: 'ev' + i, kind: 'event', who: id }));
    if (a.request) out.push({ id: 'yes', kind: 'request', who: a.request.id });
    if (can.length) out.push({ id: 'invite', kind: 'invite' });
  } else if (a.mode === 'who') {
    can.forEach(id => out.push({ id: 'w_' + id, kind: 'who', who: id })); out.push({ id: 'back', kind: 'back' });
  } else {
    STORY.dateTypes.filter(t => STORY.dates[a.who][t.id]).forEach(t => out.push({ id: 't_' + t.id, kind: 'type', type: t, who: a.who, locked: relIdx(sv.aff[a.who]) < t.rel })); out.push({ id: 'back', kind: 'back' });
  }
  return out;
}
function endDay() {
  const sv = state.save;
  sv.count[state.sum.partner]++;
  state.after = null;
  sv.stamina = clamp(sv.stamina - tune.staminaDayCost + tune.staminaSleep, 1, 5);
  sv.day++; persist();
  scene = sv.day > tune.weekDays ? 'results' : 'pick';
}
function nextWeek() { // 주말을 쉬고 다음 주로
  const sv = state.save;
  sv.week++; sv.day = 1; sv.grades = []; sv.sales = 0; sv.stamina = tune.staminaStart; persist();
  curSeason = seasonOf(sv);
  scene = 'pick';
}
