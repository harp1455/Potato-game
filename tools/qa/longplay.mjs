// 장기 플레이 봇 (5단계 QA): 실제 빌드를 ?manual=1&debug=1 로 열고 window.game 으로 키를 눌러 24주를 끝까지 돈다. 게임 코드는 건드리지 않는다.
// 3단계 봇(영업 손놀림, 매점)을 이어받고 5단계에서 더한 것:
//   - 연애 길 방침: FOCUS 크루의 고백 답에서 ROUTE(dating | friend | held: 보류했다가 다음에 받기)를 고른다. 다른 크루의 답은 friend.
//   - FOCUS 크루를 파트너로 고르고, 마감 후에는 그 크루의 카드·이야기·약속을 먼저 잡는다.
//   - 잰 것: 주마다 힙(CDP Runtime.getHeapUsage, GC 뒤), 그리기 한 번의 시간(DRAW_EVERY 스텝마다 drawFrame), 스텝 시간, 멈춤(한 장면에 너무 오래), 페이지 오류.
//   - 끝난 뒤의 저장에서: 본 장면(arcSeen, ensSeen, seen, daily/before/weekend), 길, 관계 단계에 닿은 날, 사건 횟수.
//
//   node tools/qa/longplay.mjs <주소> <out.json> [옵션 JSON]
//   옵션: { "steer": true (집중한 크루의 선택에서 모자란 신뢰를 고른다), "name": "감자" (주인공 이름: 사건 순서의 시드), "force": ["rain", ...] (브리핑마다 차례로 그 사건을 지정), "weeks": 24, "diff": 0, "seed": 7, "focus": "seongdo"|null, "route": "dating"|"friend"|"held", "drawEvery": 0, "label": "..." }
// 결과 JSON 하나를 쓴다. 여러 번 돌려 표로 묶는 것은 tools/qa/qa-long.mjs.
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';

const [url, out, optArg] = process.argv.slice(2);
if (!url || !out) { console.error('사용: node tools/qa/longplay.mjs <주소> <out.json> [옵션 JSON]'); process.exit(2); }
const O = { weeks: 24, diff: 0, seed: 7, focus: null, route: 'dating', drawEvery: 0, label: '', gap: 9, ...(optArg ? JSON.parse(optArg) : {}) };
const SHOP = JSON.parse(readFileSync(new URL('../../data/shop.json', import.meta.url), 'utf8'));

const b = await chromium.launch(process.env.PAGE_SHOT_BROWSER ? { executablePath: process.env.PAGE_SHOT_BROWSER, args: ['--enable-precise-memory-info'] } : { args: ['--enable-precise-memory-info'] });
const p = await b.newPage({ viewport: { width: 432, height: 960 } });
const cdp = await p.context().newCDPSession(p);
await cdp.send('HeapProfiler.enable');
const errs = [];
p.on('pageerror', e => errs.push(String(e).slice(0, 400)));
p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
await p.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* 막힌 저장소 */ } });
const t0 = Date.now();
await p.goto(url + (url.includes('?') ? '&' : '?') + `manual=1&debug=1&seed=${O.seed}`);
await p.waitForFunction(() => window.game && window.__gb, null, { timeout: 30000 });
await p.evaluate(() => document.fonts.ready.then(() => undefined));
const bootMs = Date.now() - t0;

await p.evaluate(({ O, SHOP }) => {
  let bs = 12345; const brng = () => { bs = (bs * 1103515245 + 12345) % 2147483648; return bs / 2147483648; };
  const gb = window.__gb, g = window.game;
  const B = window.__bot = { steps: 0, lastScene: '', sceneSteps: 0, cool: 0, weekShop: -1, briefDone: -1, n: 0, pickTry: 0, stalls: [], draws: [], stepMs: [], held: {}, relDay: {}, routeDay: {}, days: [], answered: [], forced: [] };
  const ING = { bun: 'KeyQ', patty: 'KeyW', cheese: 'KeyE', pickle: 'KeyR', gold: 'KeyT', ketchup: 'KeyY', special: 'KeyU' };
  const runs = (d, w) => (d.perks.runs || []).includes(w);
  const demand = (d, id) => d.orders.reduce((a, o) => a + (o ? o.items.filter(it => it.id === id && !it.done).length : 0), 0);
  const ready = (d, o) => { const need = {}; for (const it of o.items) if (!it.done) need[it.id] = (need[it.id] || 0) + 1; return Object.keys(need).every(id => d.shelf[id] >= need[id]); };
  const recOf = id => id === 'season' ? (gb.G.curSeason ? gb.G.curSeason.recipe : null) : gb.STORY.recipes[id];
  const BURG = ['burger', 'burger_np', 'double', 'season'];
  const down = (d, st) => d.down && d.down.station === st;
  const tot = sv => (sv.week - 1) * 5 + sv.day;
  const CREW = Object.keys(gb.STORY.crew), PARTNERS = CREW.filter(id => !gb.STORY.crew[id].rider);
  const LIMIT = { play: 60000, event: 20000, backlog: 4000 };
  function playKey(d) { // 3단계 봇의 손놀림 그대로 (사람 손: 0.15초에 한 번)
    const T = gb.tune, TT = gb.TT(d);
    if (d.modal) { const k = d.modal.choices.length ? (B.n++ % d.modal.choices.length) : 0; return 'Digit' + (k + 1); }
    if (B.cool > 0) { B.cool--; return null; }
    const c = d.cone;
    if (d.popup === 'cone' && !c.res && demand(d, 'cone') > d.shelf.cone && c.tier < 3) {
      const u = ((c.phase % 1) + 1) % 1, pos = (u < 0.5 ? -1 + 4 * u : 3 - 4 * u) * T.coneAmp;
      if (B.coneWin === undefined) B.coneWin = TT.conePerfect * 0.8;
      if (Math.abs(pos) <= B.coneWin) { B.cool = 3; B.coneWin = undefined; return 'Space'; }
      return null;
    }
    if (d.popup === 'cone' && c.res) return null;
    B.cool = O.gap;
    for (let i = 0; i < 4; i++) { const o = d.orders[i]; if (o && !o.delivery && ready(d, o)) return 'Digit' + (i + 1); }
    if (!runs(d, 'fries') && !down(d, 'fry') && (d.fry.s === 'done' || d.fry.s === 'burnt')) return 'KeyS';
    const pattyNeed = BURG.reduce((a, id) => a + Math.max(0, demand(d, id) - d.shelf[id]) * ((recOf(id) || []).filter(x => x === 'patty').length), 0);
    if (!runs(d, 'patty') && !down(d, 'grill') && d.grill <= 0 && d.patty <= T.pattyMax - T.grillBatch && (d.patty < Math.max(2, pattyNeed))) return 'KeyA';
    if (d.help >= 1 && d.orders.some(o => o && !ready(d, o) && o.pat / o.patMax < 0.5)) return 'KeyH';
    if (d.chat) return 'KeyZ';
    if (d.spec && d.spec.left > 0 && !(d.spec.t > 0) && !(d.away > 0) && d.orders.filter(Boolean).length >= 3) return 'KeyJ';
    const st = d.stack.map(s => s.id);
    const target = B.target && demand(d, B.target) > d.shelf[B.target] ? B.target : null;
    if (st.length && target) {
      const r = recOf(target);
      if (r && r.slice(0, st.length).join() === st.join()) { const nx = r[st.length]; if (!(nx === 'patty' && d.patty <= 0)) return ING[nx]; }
      else return 'KeyG';
    } else if (st.length && !target) return 'KeyG';
    if (!runs(d, 'drink') && !down(d, 'drink') && d.drink <= 0 && d.shelf.drink < Math.min(T.drinkMax, demand(d, 'drink'))) return 'KeyD';
    if (!runs(d, 'fries') && !down(d, 'fry') && d.fry.s === 'idle' && d.shelf.fries < demand(d, 'fries')) return 'KeyS';
    if (!st.length) for (const id of BURG) { const r = recOf(id); if (!r) continue; if (demand(d, id) > d.shelf[id] && d.patty >= r.filter(x => x === 'patty').length) { B.target = id; return ING[r[0]]; } }
    if (!runs(d, 'cone') && !down(d, 'cone') && demand(d, 'cone') > d.shelf.cone && d.popup !== 'cone' && !st.length) { B.cool = 2; return 'KeyF'; }
    if (d.popup === 'cone' && demand(d, 'cone') <= d.shelf.cone) return 'KeyX';
    if (!runs(d, 'drink') && !down(d, 'drink') && d.drink <= 0 && d.shelf.drink < 1) return 'KeyD';
    if (!runs(d, 'patty') && !down(d, 'grill') && d.grill <= 0 && d.patty < 2) return 'KeyA';
    B.cool = 0; return null;
  }
  // 대화의 선택: 연애 길을 정하는 선택(route)은 방침대로, 나머지는 번갈아
  function eventKey(st) {
    const v = st.vn, node = v && v.nodes[v.i];
    if (!node || !node.c) return 'Space';
    const owner = v.owner || null, opts = node.c;
    const ri = opts.findIndex(o => o.route);
    if (ri >= 0) {
      let want = 'friend';
      if (owner && owner === O.focus) { want = O.route === 'held' ? (B.held[owner] ? 'dating' : 'held') : O.route; }
      let k = opts.findIndex(o => o.route === want);
      if (k < 0) k = opts.findIndex(o => o.route === 'friend');
      if (k < 0) k = ri;
      if (opts[k].route === 'held' && owner) B.held[owner] = true;
      B.answered.push({ day: tot(st.save), owner, picked: opts[k].route, offered: opts.map(o => o.route || '-') });
      return 'Digit' + (k + 1);
    }
    // steer: 집중한 크루의 장면에서는 신뢰가 설렘+6 보다 낮으면 신뢰(ax.trust)가 가장 많이 오르는 선택을 고른다 (민준의 답 문 diff(trust,heart)>=-6 시험용)
    if (O.steer && owner && owner === O.focus && opts.some(o => o.ax)) {
      const b = st.save.bond && st.save.bond[owner], want = b && b.trust < b.heart + 6 ? 'trust' : null;
      let k = 0, best = -1e9;
      opts.forEach((o, i) => { const ax = o.ax || {}, sc = want ? (ax.trust || 0) * 10 - (ax.heart || 0) : (ax.trust || 0) + (ax.close || 0) + (ax.heart || 0); if (sc > best) { best = sc; k = i; } });
      return 'Digit' + (k + 1);
    }
    return 'Digit' + (1 + (B.n++ % opts.length));
  }
  function afterAct(st) { // 마감 후: FOCUS 의 카드 → FOCUS 의 요청 받기 → FOCUS 의 이야기 → 나머지는 번갈아
    const a = st.after, sc = gb.scenes.after, before = g.scene;
    if (!a || a.mode !== 'main') return null;
    const tryAct = id => { sc.act(id); return g.scene !== before || a.mode !== 'main'; };
    if (O.focus) {
      for (const e of (gb.STORY.arc[O.focus] || [])) if (tryAct('card_' + e.id)) return 'acted';
      if (a.request && a.request.id === O.focus && tryAct('yes')) return 'acted';
      const i = (a.present || []).indexOf(O.focus); if (i >= 0 && tryAct('ev' + i)) return 'acted';
    }
    for (const e of (gb.STORY.ensemble || [])) if (tryAct('card_' + e.id)) return 'acted';
    if (a.hoesik && (B.hoes = !B.hoes)) { sc.act('hoesik'); if (g.scene !== before) return 'acted'; } // 회식 날은 한 번 걸러 한 번 회식에 간다 (회식 다인 장면)
    return null;
  }
  B.tick = function (drawEvery) {
    const sc = g.scene, st = g.state;
    if (sc !== B.lastScene) {
      if (sc === 'settle' && st.sum) B.days.push({ week: st.save.week, day: st.save.day, grade: st.sum.grade, partner: st.sum.partner, incident: st.sum.plan && st.sum.plan.incident });
      B.lastScene = sc; B.sceneSteps = 0; B.pickTry = 0;
    }
    B.sceneSteps++;
    if (B.sceneSteps > (LIMIT[sc] || 6000)) { B.stalls.push({ scene: sc, step: B.steps, week: st.save && st.save.week, day: st.save && st.save.day }); B.sceneSteps = 0; g.press('Escape'); }
    let key = null;
    if (sc === 'play') key = playKey(st.d);
    else if (B.sceneSteps % 4 === 0) {
      const n = B.sceneSteps / 4;
      if (sc === 'title') { if (O.name) { const el = document.querySelector('input'); if (el) el.value = O.name; } key = 'Enter'; } // 이름이 사건·목표 시드의 바탕이 된다 (?seed 로 연 판)
      else if (sc === 'diff') key = n < 3 ? 'Digit' + (O.diff + 1) : 'Enter';
      else if (sc === 'event') key = n % 2 ? 'Space' : eventKey(st);
      else if (sc === 'tutor') key = 'Escape';
      else if (sc === 'brief') {
        const sv = st.save, plan = sv.today, td = tot(sv);
        if (B.briefDone !== td) { B.briefDone = td; B.bs = 0; if (O.force && O.force.length) { const id = O.force[B.fi = (B.fi || 0)] ; B.fi++; if (id) { gb.forceIncident(id); B.forced.push({ id, day: td }); } } }
        B.bs++;
        if (B.bs === 1 && plan && plan.goals && plan.goals.length) key = 'Digit' + (1 + (td % plan.goals.length));
        else if (B.bs === 3 && B.weekShop !== sv.week) { B.weekShop = sv.week; B.shopNow = true; key = 'KeyS'; }
        else if (B.bs >= 4) key = 'Enter';
      }
      else if (sc === 'shop') { if (B.shopNow) { B.shopNow = false; B.buy(); } key = 'Escape'; }
      else if (sc === 'pick') {
        const sv = st.save, fi = O.focus ? PARTNERS.indexOf(O.focus) : -1;
        key = 'Digit' + (1 + ((fi >= 0 ? fi : tot(sv)) + B.pickTry++) % 4);
      }
      else if (sc === 'after') { if (afterAct(st) === 'acted') key = null; else key = n % 3 === 2 ? 'KeyN' : 'Digit' + (1 + (n % 4)); }
      else if (sc === 'weekend') key = st.save.week % 2 ? 'Enter' : 'Digit1';
      else if (sc === 'me' || sc === 'settings' || sc === 'memories' || sc === 'backlog') key = 'Escape';
      else if (sc === 'pause') key = 'Enter';
      else key = n % 5 === 4 ? 'Space' : n % 7 === 6 ? 'Digit1' : 'Enter';
    }
    if (key) g.press(key);
    const draw = drawEvery > 0 && B.steps % drawEvery === 0;
    if (draw) { g.step(1, false); const a = performance.now(); gb.drawFrame(); B.draws.push(performance.now() - a); }
    else g.step(1, false);
    B.steps++;
    const sv = g.state.save;
    if (sv && sv.aff) {
      const day = tot(sv);
      for (const c of CREW) { if (sv.seen && sv.seen[c] >= 9 && B.relDay[c + ':story9'] === undefined) B.relDay[c + ':story9'] = day; const r = gb.relIdx(sv.aff[c], c); for (let k = 0; k <= r; k++) if (B.relDay[c + ':' + k] === undefined) B.relDay[c + ':' + k] = day; const ro = sv.route && sv.route[c]; if (ro && ro !== 'none' && B.routeDay[c + ':' + ro] === undefined) B.routeDay[c + ':' + ro] = day; }
    }
  };
  B.buy = function () {
    const sv = g.state.save, act = id => gb.scenes.shop.act(id);
    const list = [...SHOP.gear.map(x => ['ge_' + x.id, x]), ...SHOP.savings.map(x => ['sv_' + x.id, x])].filter(([, x]) => !sv.owned[x.id]).sort((a, b) => a[1].price - b[1].price);
    for (const [id, x] of list) { if (sv.wallet - x.price < 30000) break; act(id); act('buy'); }
  };
}, { O, SHOP });

const weekly = [];
let lastWeek = 0, done = false;
const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage'); return Math.round(h.usedSize / 1024 / 1024 * 10) / 10; };
const pct = (a, q) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor(q * s.length))] * 100) / 100; };
let wStart = Date.now(), wSteps = 0;
weekly.push({ week: 0, heapMB: await heap(), note: '부팅 직후' });
while (!done) {
  const r = await p.evaluate((de) => {
    const B = window.__bot, a = performance.now(), s0 = B.steps;
    for (let i = 0; i < 6000; i++) B.tick(de);
    const ms = performance.now() - a;
    const sv = window.game.state.save, draws = B.draws.splice(0);
    const gb = window.__gb, im = gb.imageStats();
    return { week: sv ? sv.week : 0, scene: window.game.scene, steps: B.steps, n: B.steps - s0, ms, draws, img: im, zones: gb.G.zones.length, events: window.game.events.length, vnlog: gb.p5.vnLog && gb.p5.vnLog.lines ? gb.p5.vnLog.lines().length : null };
  }, O.drawEvery);
  wSteps += r.n;
  const cur = weekly[weekly.length - 1];
  cur.draws = (cur.draws || []).concat(r.draws); cur.batchMs = (cur.batchMs || 0) + r.ms; cur.batchSteps = (cur.batchSteps || 0) + r.n;
  if (r.week !== lastWeek) {
    const prev = weekly[weekly.length - 1];
    prev.steps = wSteps; prev.wallMs = Date.now() - wStart; prev.drawP50 = pct(prev.draws, 0.5); prev.drawP95 = pct(prev.draws, 0.95); prev.drawP99 = pct(prev.draws, 0.99); prev.drawMax = pct(prev.draws, 1); prev.drawN = prev.draws.length; prev.stepUs = prev.batchSteps ? Math.round((prev.batchMs * 1000) / prev.batchSteps) : null; delete prev.draws;
    lastWeek = r.week; wStart = Date.now(); wSteps = 0;
    weekly.push({ week: r.week, heapMB: await heap(), imgMB: r.img.decodedMB, imgSlots: r.img.slots, zones: r.zones, events: r.events, vnlog: r.vnlog });
    console.log(`[${O.label}] ${r.week}주 시작: 스텝 ${r.steps}, 힙 ${weekly[weekly.length - 1].heapMB}MB, ${Math.round((Date.now() - t0) / 1000)}초`);
  }
  if (r.week > O.weeks) done = true;
  if (Date.now() - t0 > 60 * 60 * 1000) { console.log('시간 한도 (60분)'); done = true; }
}
const fin = await p.evaluate(() => {
  const gb = window.__gb, g = window.game, sv = g.state.save, B = window.__bot;
  const arcAll = {}; for (const c of Object.keys(gb.STORY.arc || {})) arcAll[c] = (gb.STORY.arc[c] || []).filter(e => !e.pending && Array.isArray(e.nodes) && e.nodes.length).map(e => e.id);
  const evAll = {}; for (const c of Object.keys(gb.STORY.events || {})) evAll[c] = (gb.STORY.events[c] || []).length;
  return {
    scene: g.scene, steps: B.steps, stalls: B.stalls, forced: B.forced, relDay: B.relDay, routeDay: B.routeDay, answered: B.answered, days: B.days,
    save: { week: sv.week, day: sv.day, rank: sv.rank, wallet: sv.wallet, aff: sv.aff, seen: sv.seen, route: sv.route, bond: sv.bond, arcSeen: sv.arcSeen, ensSeen: sv.ensSeen, daily: sv.daily, before: sv.before, weekend: sv.weekend, dates: sv.dates, inc: sv.inc && { count: sv.inc.count }, flags: Object.keys(sv.flags).length },
    rel: Object.fromEntries(Object.keys(sv.aff).map(c => [c, gb.relIdx(sv.aff[c], c)])),
    arcAll, evAll, ensAll: (gb.STORY.ensemble || []).filter(e => !e.pending && Array.isArray(e.nodes) && e.nodes.length).map(e => e.id),
  };
});
// 그림 풀어 주기는 벽시계 기준(tune.imgIdleSec)이라 봇처럼 빨리 돌면 일어날 틈이 없다: 끝에서 실제로 기다렸다가 다시 그려 본다
const imgBefore = await p.evaluate(() => window.__gb.imageStats());
const idleSec = await p.evaluate(() => window.__gb.tune.imgIdleSec);
if (O.drawEvery > 0) { // 장기 판에서만 (커버리지 판은 그리지 않는다)
  await p.waitForTimeout((idleSec + 3) * 1000);
  await p.evaluate(() => { window.game.step(1, true); });
  await p.waitForTimeout(2500);
}
await p.evaluate(() => { window.game.step(1, true); });
const imgAfter = await p.evaluate(() => window.__gb.imageStats());
const imgBudgetMB = await p.evaluate(() => window.__gb.tune.imgBudgetMB);
const last = weekly[weekly.length - 1];
last.steps = wSteps; last.wallMs = Date.now() - wStart; last.drawP50 = pct(last.draws || [], 0.5); last.drawP95 = pct(last.draws || [], 0.95); last.drawP99 = pct(last.draws || [], 0.99); last.drawMax = pct(last.draws || [], 1); last.drawN = (last.draws || []).length; delete last.draws;
const res = { opts: O, bootMs, img: { before: imgBefore, after: imgAfter, idleSec, budgetMB: imgBudgetMB }, wallSec: Math.round((Date.now() - t0) / 1000), errors: errs, weekly, ...fin };
writeFileSync(out, JSON.stringify(res, null, 1) + '\n');
console.log(`[${O.label}] 끝: ${res.wallSec}초, 오류 ${errs.length}, 멈춤 ${fin.stalls.length}, 마지막 ${fin.save.week}주 ${fin.save.day}일`);
await b.close();
