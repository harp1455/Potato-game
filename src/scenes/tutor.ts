import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { H, W, events } from '../core/env';
import { ctx } from '../core/screen';
import { UI, at, clamp, easeOut, ell, luma, rgbA, rr, setFont, text, uiCard, uiIcon, uiTag, wrap } from '../render/art';
import { press, zone } from '../input/input';
import { sfx } from '../audio/sfx';
import { burst } from '../render/fx';
import { persist } from '../save/save';
import { fill } from '../narrative/text';
import { recOf, startDay, updateDay } from '../shop/day';
import { goMorning, startVN } from '../narrative/vn';
import { drawPortrait, popScale, uiBtn } from '../render/widgets';
import { reset, scenes } from './registry';
import { drawPlay, drawToast, playFs } from './play';
import { FS, MOTION, R } from '../render/tokens';
// 장면: 성도의 연습 교실. 새 게임에서 파트너를 고르기 전에, 진짜 영업 화면(drawPlay) 위에서 한 단계씩 따라 해 본다.
// 문장은 전부 story/tutorial.js 에 있다. 여기는 단계마다 어디를 비추고 무엇을 하면 넘어가는지만 정한다.
// ---- 흐름: 인트로 → 성도의 제안 → 연습 → 마무리 대화 → 파트너 선택 ----------------------------
export function startIntro() { // 새 게임: 크루룸 인트로 끝에 성도의 제안을 이어 붙인다
  startVN({ ...STORY.intro, nodes: STORY.intro.nodes.concat(STORY.tutorial.offer) }, null, () => {
    const fl = G.state.save.flags;
    if (fl.tut_go) { delete fl.tut_go; startTutor('new'); } else tutLeave(false); // '바로 일할게요': 연습 없이 파트너 선택으로
  });
}
export function startTutor(mode: Loose) { // mode: 'new' 새 게임의 연습 / 'replay' 시작 화면의 '연습 다시 하기' (저장을 건드리지 않는다)
  const TU = STORY.tutorial;
  if (mode === 'replay') G.state.save.flags.tut_replay = true;
  startDay(TU.coach);
  const d = G.state.d;
  d.practice = { cone: false }; // 연습: 시간이 멈추고 손님은 단계가 부른다 (day.js). cone = 콘 기계를 미리 열었는가
  d.tutorial = d.guide = false; d.perks = {}; d.slow = 1; d.help = 0; d.bubble.t = 0; // 첫날 손 안내는 끄고, 성도는 대신 만들어 주지 않는다
  d.patty = Math.max(1, tune.pattyStart);
  G.state.tut = { mode, i: 0, age: 0, clock: 0, key: '', moveT: 0, spotFrom: null, spotNow: null, dimFrom: 0, dimNow: 0,
    panelFrom: TUT_SLOT.row, panelNow: TUT_SLOT.row, cheer: null, praiseN: 0, skipArm: 0, nudge: 0, coneFail: false };
  events.push('tutor:start'); G.scene = 'tutor';
  tutGo(0);
}
function tutFinish() { // 마지막 단계까지 했다: 마무리 대화. 다시 하기에서는 주인공이 없어 호감도가 오르지 않는다
  const TU = STORY.tutorial, replay = G.state.tut.mode === 'replay';
  events.push('tutor:done');
  startVN({ id: 'tut_outro', loc: TU.outroAt.loc, place: TU.outroAt.place, nodes: TU.outro }, replay ? null : TU.coach, () => tutLeave(true));
}
function tutLeave(played: Loose) { // 연습을 끝냈거나(played) 건너뛰었다: 표시를 남기고 파트너 선택으로. 다시 하기였으면 시작 화면으로
  const replay = !!(G.state.tut && G.state.tut.mode === 'replay');
  G.state.tut = null;
  if (replay) { reset(); G.scene = 'title'; return; }
  const fl = G.state.save.flags;
  fl.tut_done = true; if (played) fl.tut_played = true; // tut_played 가 있으면 첫날의 '여기!' 손 안내를 끈다 (day.js startDay)
  startDay(STORY.tutorial.coach); // 연습 상태를 지운다
  persist(); goMorning();
}

// ---- 단계 규칙 --------------------------------------------------------------------------------
// kind    'say' 설명: 아무 데나 터치하면 다음 / 'do' 해 보기: 목표를 실제로 눌러야 하고 done 이 참이 되면 다음
// enter   그 단계에 들어설 때 한 번
// state   단계 안에서 바뀌는 상황의 이름 (story/tutorial.js 의 alt 키). 기본은 ''
// target  비추고 누르게 할 구역 id (drawPlay 가 zone 으로 등록한 것) / spot 구역이 아닌 곳을 비출 때의 네모 [x, y, w, h]
// allow   눌러도 되는 구역 id 들 (기본은 target 하나) / at 말풍선 자리 (top, row, low) / ripple: false 면 터치 표시를 그리지 않는다
// fill    그 단계 동안 도움 게이지를 채워 준다 / tick 매 스텝 / cheer 특별한 칭찬의 키
const TUT_SLOT: Record<string, number> = { top: 172, row: 630, low: 768 }, TUT_PANEL_H = 118; // 말풍선 칸이 놓이는 세 자리 (y)
const TUT_FREE = ['ing_bun', 'ing_patty', 'ing_cheese', 'ing_pickle', 'ing_gold', 'ing_ketchup', 'ing_special', 'trash'];
const tutSlot = (d: Loose) => d.orders.findIndex((o: Loose) => o); // 연습 손님은 한 번에 한 명
const tutSlotRect = (d: Loose) => { const x = 96 + Math.max(0, tutSlot(d)) * 176; return [x - 86, 168, 172, 300]; }; // 주문표와 손님 (drawPlay 의 slot 구역)
const tutBarRect = (d: Loose) => { const x = 96 + Math.max(0, tutSlot(d)) * 176; return [x - 76, 250, 152, 28]; };    // 주문표의 인내심 막대
const tutGone = (d: Loose) => tutSlot(d) < 0;
const tutWrong = (d: Loose) => { const rec = recOf('burger'); return d.stack.some((s: Loose, j: Loose) => s.id !== rec[j]); };
function tutCall(d: Loose, items: Loose) { // 연습 손님 한 명을 부른다. 인내심은 줄지 않는다 (day.js updateDay)
  const i = d.orders.indexOf(null); if (i < 0) return;
  const pat = tune.patienceCalm;
  d.orders[i] = { items: items.map((id: Loose) => ({ id, done: false })), kind: 'normal', delivery: false, pat, patMax: pat, look: d.spawned, born: d.time, enter: 0, auto: 0, bit: null, say: null };
  d.spawned++;
}
function tutStock(d: Loose) { // 내보낼 메뉴가 선반에 모자라면 채워 둔다 (조정값이 바뀌어도 단계가 막히지 않게)
  const o = d.orders[tutSlot(d)]; if (!o) return;
  const need: Record<string, number> = {};
  for (const it of o.items) if (!it.done) need[it.id] = (need[it.id] || 0) + 1;
  for (const id in need) if (d.shelf[id] < need[id]) d.shelf[id] = need[id];
}
const TUT_SERVE = { kind: 'do', enter: tutStock, target: (d: Loose) => 'slot' + tutSlot(d), done: tutGone };
const TUT_RULES: Record<string, Loose> = {
  // 1. 주문표 읽기
  order: { kind: 'say', enter: (d: Loose) => tutCall(d, ['burger']), spot: tutSlotRect },
  patience: { kind: 'say', spot: tutBarRect },
  // 2. 버거 조립: 한 번에 하나씩 목표가 옮겨 간다
  open: { kind: 'do', target: () => 'open_burger', done: (d: Loose) => d.popup === 'burger' },
  recipe: { kind: 'say', spot: () => [250, 838, 446, 214] },
  bun1: { kind: 'do', target: () => 'ing_bun', done: (d: Loose) => d.stack.length >= 1 },
  patty: { kind: 'do', target: () => 'ing_patty', done: (d: Loose) => d.stack.length >= 2 },
  pickle: { kind: 'do', target: () => 'ing_pickle', done: (d: Loose) => d.stack.length >= 3 },
  gold: { kind: 'do', target: () => 'ing_gold', done: (d: Loose) => d.stack.length >= 4 },
  bun2: { kind: 'do', target: () => 'ing_bun', done: (d: Loose) => d.shelf.burger >= 1 },
  // 3. 제공
  serve: TUT_SERVE,
  served: { kind: 'say' },
  // 4. 세트: 프라이어 → 익는 동안 음료 → 딱 맞게 건지기 (타면 비우고 다시)
  set: { kind: 'say', enter: (d: Loose) => { d.popup = null; tutCall(d, ['burger', 'fries', 'drink']); }, spot: tutSlotRect },
  fry: { kind: 'do', target: () => 'fry', done: (d: Loose) => d.fry.s !== 'idle' || d.shelf.fries > 0 },
  drink: { kind: 'do', target: () => 'drink', done: (d: Loose) => d.drink > 0 || d.shelf.drink > 0,
    tick: (d?: Loose) => { const f = d.fry; if (f.s === 'cook') f.t = Math.max(f.t, Math.min(tune.tutFryHold, tune.fryTime) * d.slow); } }, // 말풍선을 읽는 동안 감자튀김이 먼저 익어 타지 않게, 음료를 누를 때까지는 덜 익은 채로 기다린다
  scoop: { kind: 'do', target: () => 'fry', done: (d: Loose) => d.shelf.fries > 0, cheer: (d: Loose) => (d.perfects > 0 ? 'perfect' : null),
    state: (d: Loose) => { const f = d.fry; return f.s === 'cook' ? '' : f.s === 'done' ? (tune.fryBurn - f.t <= tune.fryPerfect ? 'hot' : 'late') : f.s; } },
  // 5. 패티가 떨어졌을 때
  grill: { kind: 'do', enter: (d: Loose) => { d.popup = null; d.patty = 0; d.grill = 0; d.stack = []; }, target: () => 'grill', state: (d: Loose) => (d.grill > 0 ? 'busy' : ''), done: (d: Loose) => d.patty > 0 },
  // 6. 안내 없이 한 번 더: 틀리면 '되돌리기'(버리기도 된다), 패티가 또 떨어지면 그릴만 짚어 준다
  solo: { kind: 'do', done: (d: Loose) => d.shelf.burger >= 1,
    state: (d: Loose) => (d.popup !== 'burger' ? '' : tutWrong(d) ? 'wrong' : recOf('burger')[d.stack.length] === 'patty' && d.patty <= 0 ? (d.grill > 0 ? 'grilling' : 'nopatty') : 'open'),
    target: (d: Loose, T: Loose, s: Loose) => ({ '': 'open_burger', wrong: d.pk.undo > 0 ? 'undo' : 'trash', nopatty: 'grill' } as Record<string, string>)[s] || null,
    allow: (d: Loose, T: Loose, s: Loose) => ({ '': ['open_burger'], wrong: ['undo', 'trash'], nopatty: ['grill'], grilling: [] } as Record<string, string[]>)[s] || TUT_FREE },
  serve2: TUT_SERVE,
  // 7. 도움 게이지: 가득 채워 주고 직접 불러 본다
  help_intro: { kind: 'say', fill: true, enter: (d: Loose) => { d.popup = null; d.help = 0; d.helped = 0; for (const k in d.shelf) d.shelf[k] = 0; tutCall(d, ['burger', 'fries', 'drink']); } /* 선반을 비워 둔다: 다 준비돼 있으면 도울 것이 없어 단계가 막힌다 */, spot: () => [8, 646, 312, 102] },
  help: { kind: 'do', fill: true, target: () => 'help', spot: () => [8, 646, 312, 102], done: (d: Loose) => d.helped >= 1 },
  serve3: { ...TUT_SERVE, at: 'low' }, // 도우러 온 파트너의 상반신을 안내 창이 가리지 않게
  // 8. 콘: 내일부터 팔지만 미리 한 번만. 떨어뜨려도 다시
  cone_intro: { kind: 'say', enter: (d: Loose) => { d.popup = null; d.practice.cone = true; tutCall(d, ['cone']); }, spot: tutSlotRect },
  cone_open: { kind: 'do', target: () => 'open_cone', done: (d: Loose) => d.popup === 'cone' },
  cone: { kind: 'do', ripple: false, target: () => 'conedrop', done: (d: Loose) => d.shelf.cone >= 1, cheer: (d: Loose) => (d.cone.res === 'perfect' ? 'perfect' : null),
    tick: (d?: Loose, T?: Loose) => { if (d.cone.res === 'fail') T.coneFail = true; else if (d.cone.tier > 0) T.coneFail = false; },
    state: (d: Loose, T: Loose) => (d.cone.res === 'fail' || (T.coneFail && d.cone.tier === 0) ? 'fail' : d.cone.tier === 1 ? 't1' : d.cone.tier === 2 ? 't2' : '') },
  serve4: TUT_SERVE,
  // 9. 마무리 설명: 진짜 화면의 하루 막대와 평가를 짚는다
  peak: { kind: 'say', at: 'top', enter: (d: Loose) => { d.popup = null; }, spot: () => [158, 68, 554, 46] },
  grade: { kind: 'say', at: 'top', spot: () => [334, 4, 146, 62] },
};
const TUT_SAY = { kind: 'say' }; // 규칙이 없는 단계는 설명으로 본다
const TUT_VARS: Record<string, () => Loose> = { coneDay: () => tune.dayCone, grillBatch: () => tune.grillBatch };
function tutStep() { return STORY.tutorial.steps[G.state.tut.i]; }
function tutRule(st: Loose) { return TUT_RULES[st.id] || TUT_SAY; }
function tutState(r: Loose, d: Loose, T: Loose) { return r.state ? r.state(d, T) : ''; }
function tutText(st: Loose, s: Loose) { return fill(String((s && st.alt && st.alt[s]) || st.say).replace(/\{(\w+)\}/g, (m, k) => (TUT_VARS[k] ? TUT_VARS[k]() : m))); }
function tutGo(i: Loose) { // i 번째 단계로. 마지막을 넘으면 마무리 대화로 가고 false
  const T = G.state.tut, steps = STORY.tutorial.steps;
  if (i >= steps.length) { tutFinish(); return false; }
  T.i = i; T.age = 0;
  const r = tutRule(steps[i]);
  if (r.enter) r.enter(G.state.d, T);
  events.push('tutor:' + steps[i].id);
  return true;
}
function tutCheer(st: Loose, r: Loose, d: Loose, T: Loose) { // '해 보기'를 끝낼 때마다 칭찬 한마디가 바뀌어 나온다
  const P = STORY.tutorial.praise, k = r.cheer && r.cheer(d, T);
  T.cheer = { text: (k && st.cheers && st.cheers[k]) || st.cheer || P[T.praiseN++ % P.length], age: 0 };
}
function tutPanelSlot(r: Loose, goal: Loose) { // 말풍선 칸은 목표와 겹치지 않는 자리에
  if (r.at) return r.at;
  if (!goal) return 'row';
  return ['row', 'low', 'top'].find(k => goal[1] + goal[3] + 4 <= TUT_SLOT[k] || goal[1] >= TUT_SLOT[k] + TUT_PANEL_H + 4) || 'row';
}
function tutEnsure() { if (!G.state.tut || !G.state.d.practice) startTutor('replay'); } // ?scene=tutor 로 바로 연 경우

scenes.tutor = {
  keys: { ...Object.fromEntries(Object.entries(scenes.play.keys).filter(([, id]) => !['pause', 'esc', 'conedrop'].includes(id as string))), Enter: 'tut_next', Space: 'tut_space', Escape: 'tut_skip' },
  act(id: string) {
    const T = G.state.tut, d = G.state.d; if (!T) return;
    if (id === 'tut_skip') { // 한 번 누르면 물어보고, 다시 누르면 건너뛴다
      if (T.skipArm > 0 || tune.tutSkipConfirm <= 0) { events.push('tutor:skip'); tutLeave(false); } else { T.skipArm = tune.tutSkipConfirm; sfx.tap(); }
      return;
    }
    const st = tutStep(), r = tutRule(st);
    if (r.kind === 'say') { // 설명: 아무 데나 터치하면 다음 (뜨자마자 눌린 터치는 넘기지 않는다)
      if ((id === 'tut_next' || id === 'tut_space') && T.age >= tune.tutSayLock) { sfx.tap(); tutGo(T.i + 1); }
      return;
    }
    if (id === 'tut_space') id = 'conedrop';
    if (r.done(d, T)) return; // 이미 해낸 단계: 같은 스텝에 겹쳐 들어온 터치가 다음 일을 벌이지 않게 (건진 프라이어를 다시 켜는 일 등)
    const s = tutState(r, d, T), ok = r.allow ? r.allow(d, T, s) : [r.target(d, T, s)];
    if (!ok.includes(id)) { press[id] = 0; T.nudge = 0.4; return; } // 해 보기: 목표가 아닌 곳은 반응하지 않고, 목표의 테두리만 한 번 번쩍인다
    scenes.play.act(id);
  },
  update(dt: number) {
    tutEnsure();
    const T = G.state.tut, d = G.state.d;
    updateDay(d, dt);
    T.clock += dt; T.age += dt;
    if (T.skipArm > 0) T.skipArm -= dt;
    if (T.nudge > 0) T.nudge -= dt;
    if (T.cheer && (T.cheer.age += dt) >= tune.tutCheer) T.cheer = null;
    let st = tutStep(), r = tutRule(st);
    if (r.tick) r.tick(d, T);
    if (r.kind === 'do' && r.done(d, T)) {
      tutCheer(st, r, d, T); burst('star', 600, T.panelNow, 5);
      if (!tutGo(T.i + 1)) return;
      st = tutStep(); r = tutRule(st);
    }
    if (r.fill && d.help < 1) d.help = Math.min(1, d.help + dt / tune.tutHelpFill);
    const key = st.id + '|' + tutState(r, d, T); // 단계나 상황이 바뀌면 스포트라이트와 말풍선이 지금 자리에서 새 자리로 옮겨 간다
    if (key !== T.key) { T.key = key; T.moveT = T.clock; T.spotFrom = T.spotNow; T.dimFrom = T.dimNow; T.panelFrom = T.panelNow; }
  },
  draw() {
    tutEnsure();
    const d = G.state.d, T = G.state.tut, U = STORY.tutorial.ui, t = G.state.t;
    zone('tut_bg', 0, 0, W, H); // 맨 아래에 깔아 목표 밖을 누른 터치를 받는다
    drawPlay();
    const st = tutStep(), r = tutRule(st), s = tutState(r, d, T), say = r.kind === 'say';
    const tg = r.target ? r.target(d, T, s) : null, goal = r.spot ? r.spot(d, T, s) : (tg && G.zoneRects[tg]) || null;
    const m = easeOut((T.clock - T.moveT) / tune.tutMove), from = T.spotFrom;
    // 스포트라이트: 화면 전체에 남색을 깔고 목표만 뚫는다
    const spot = !goal ? null : from ? goal.map((v: Loose, i: Loose) => from[i] + (v - from[i]) * m) : goal.map((v: Loose, i: Loose) => v + [-1, -1, 2, 2][i] * 36 * (1 - m));
    const dim = T.dimFrom + ((goal ? tune.tutDim : say ? tune.tutDimSay : 0) - T.dimFrom) * m;
    T.spotNow = spot; T.dimNow = dim;
    if (dim > 0.005) {
      ctx.fillStyle = rgbA('#101826', dim); ctx.beginPath(); ctx.rect(0, 0, W, H); // UI.scrim 과 같은 색, 진하기만 단계에 맞춘다
      if (spot) ctx.roundRect(spot[0] - 8, spot[1] - 8, spot[2] + 16, spot[3] + 16, R.lg);
      ctx.fill('evenodd');
    }
    if (spot) { // 목표 둘레의 테두리: 흰 선 하나가 천천히 숨쉰다. 다른 곳을 누르면 체리색으로 번쩍
      const k = 9 + 3 * Math.sin(t * 5), hot = T.nudge > 0;
      ctx.beginPath(); ctx.roundRect(spot[0] - k, spot[1] - k, spot[2] + k * 2, spot[3] + k * 2, R.lg);
      ctx.strokeStyle = hot ? UI.cherry : say ? UI.white : UI.brand; ctx.lineWidth = hot ? 6 : 4; ctx.stroke();
      if (!say && r.ripple !== false) { // 해 보기: 누를 곳에 번지는 터치 표시
        const zr = (r.spot && tg && G.zoneRects[tg]) || spot, cx = zr[0] + zr[2] / 2, cy = zr[1] + zr[3] / 2; // 비추는 네모와 누를 버튼이 다르면 버튼 쪽에
        for (let i = 0; i < 2; i++) { const p = (t * 1.1 + i * 0.5) % 1; ctx.globalAlpha = (1 - p) * 0.9; ell(cx, cy, 12 + 34 * p, 12 + 34 * p, null, UI.white, 7); ell(cx, cy, 12 + 34 * p, 12 + 34 * p, null, UI.brand, 3.5); }
        ctx.globalAlpha = 1;
      }
    }
    drawToast(d, 506); // 알림은 말풍선 칸에 가리지 않게 카운터 위에
    // 성도의 얼굴과 말풍선: 흰 카드 + 얼굴 칸 + 이름 태그
    const cr = STORY.crew[STORY.tutorial.coach], py = T.panelFrom + (TUT_SLOT[tutPanelSlot(r, goal)] - T.panelFrom) * m;
    T.panelNow = py;
    uiCard(8, py, 704, TUT_PANEL_H, { r: R.lg });
    drawPortrait(STORY.tutorial.coach, (s && st.altF && st.altF[s]) || st.f || 'smile', 18, py + 8, 124, 78, null, { shadow: 0, r: R.md, zoom: 1.0 });
    uiTag(80, py + 101, cr.name, cr.color, luma(cr.color) > 0.68 ? UI.ink : UI.white, { align: 'center', size: FS.xs, h: 26 }); // 이름표는 얼굴 칸 아래에: 입을 가리지 않는다
    const txt = tutText(st, s);
    let size = playFs(FS.md), lines = wrap(txt, 540, size, true); // 글자 크기 설정을 따르되, 진행 점 위의 자리(86)에 들어갈 때까지 줄인다
    while (size > FS.sm && (lines.length > 3 || lines.length * (size + 5) > 86)) lines = wrap(txt, 540, --size, true);
    const lh = lines.length > 2 ? size + 5 : size + 8, top = lines.length > 2 ? py + 21 : py + 44 - (lines.length - 1) * lh / 2;
    ctx.globalAlpha = clamp((T.clock - T.moveT) / MOTION.fast, 0.25, 1);
    lines.slice(0, 3).forEach((l, j) => text(l, 156, top + j * lh, size, UI.ink, 'left', true));
    ctx.globalAlpha = 1;
    const parts = STORY.tutorial.steps.reduce((a: Loose, x: Loose) => Math.max(a, x.p || 0), 0), cur = st.p || parts; // 진행 점: 지난 묶음은 브랜드색, 지금은 길쭉하게
    let dx = 698;
    for (let i = parts; i >= 1; i--) { const w = i === cur ? 18 : 8; dx -= w; rr(dx, py + 97, w, 8, R.pill, i < cur ? UI.brand : i === cur ? UI.ink : UI.line, null); dx -= 5; }
    if (say) {
      const on = T.age >= tune.tutSayLock, bx = dx - 10 + (on ? Math.sin(t * 6) * 3 : 0);
      ctx.globalAlpha = on ? 1 : 0.35; text(U.next, dx - 26, py + 101, FS.xs, UI.ink2, 'right', true); uiIcon('arrow', bx, py + 101, 18, UI.cherry); ctx.globalAlpha = 1;
    } else uiTag(dx - 6, py + 101, U.doIt, UI.mintL, UI.mintD, { align: 'right', size: FS.xs, h: 28 });
    if (T.cheer) { // 칭찬 한마디
      const c = T.cheer, k = popScale(c.age, MOTION.pop, 0.14) * easeOut(c.age / MOTION.fast), a = clamp((tune.tutCheer - c.age) / MOTION.base, 0, 1);
      setFont(FS.lg, true); const w = ctx.measureText(c.text).width + 48;
      ctx.globalAlpha = a; at(700 - w / 2, py - 20, k, () => { /* 두 줄짜리 말풍선의 첫 줄 끝을 가리지 않게 칸 위로 올려 띄운다 */ rr(-w / 2, -25, w, 50, R.pill, UI.brand, null); text(c.text, 0, 1, FS.lg, UI.ink, 'center', true); }, -0.04); ctx.globalAlpha = 1;
    }
    if (say) zone('tut_next', 0, 0, W, H); // 설명: 화면 어디를 눌러도 다음
    const armed = T.skipArm > 0; // 건너뛰기는 늘 맨 위에
    uiBtn('tut_skip', 500, 8, 208, 54, armed ? U.skipSure : U.skip, armed ? 'primary' : 'ghost', { size: FS.sm, icon: armed ? null : 'skip', lip: 4 });
  },
};
