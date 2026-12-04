// 화면 전부를 한 번에 찍는다 (UI 점검용). 받은 그림이 있는 빌드와 없는 빌드(build:public) 어느 쪽 주소든 된다.
//   node tools/qa/shots.mjs <주소> <출력 폴더> [화면 이름 일부...]
//   예: npm run build:public && npx vite preview --outDir dist-public --port 4321 &
//       node tools/qa/shots.mjs http://127.0.0.1:4321/index.html production/qa/evidence/ui-phase2
// 주의: 받은 그림이 있는 빌드로 찍은 것은 저장소에 남기지 않는다 (production/qa/evidence 에는 공개 빌드로 찍은 것만).
// 장면은 window.game(누르기, 스텝)과 window.__gb(?debug=1: 상태, 장면 목록)로 띄운다. 게임 코드는 건드리지 않는다.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const [url, out, ...only] = process.argv.slice(2);
if (!url || !out) { console.error('사용: node tools/qa/shots.mjs <주소> <출력 폴더> [화면 이름 일부...]'); process.exit(2); }
mkdirSync(out, { recursive: true });
const SIZES = [['540x960', 540, 960], ['432x960', 432, 960]]; // 9:16 과 9:20
const b = await chromium.launch(process.env.PAGE_SHOT_BROWSER ? { executablePath: process.env.PAGE_SHOT_BROWSER } : {});
const report = {};

// 화면마다: 이름과 그 화면을 띄우는 브라우저 안 코드. 위에서 아래로 이어서 돈다 (앞 화면의 상태를 이어받는다).
const steps = (n) => `window.game.step(${n}, false);`;
const act = (id) => `__gb.scenes[__gb.G.scene].act(${JSON.stringify(id)});`;
const vnSkip = (max = 400) => `{ let k = 0; while (__gb.G.scene === 'event' && k++ < ${max}) { const v = __gb.G.state.vn, n = v.nodes[v.i]; if (n && n.c) window.game.press('Digit1'); else window.game.press('Space'); window.game.step(8, false); } }`;
const vnAdvance = (n) => `for (let k = 0; k < ${n}; k++) { window.game.press('Space'); window.game.step(8, false); window.game.press('Space'); window.game.step(30, false); }`;
const vnToChoice = `{ let k = 0; while (__gb.G.scene === 'event' && k++ < 300) { const v = __gb.G.state.vn, n = v.nodes[v.i]; if (n && n.c) break; window.game.press('Space'); window.game.step(8, false); } window.game.step(40, false); }`;
// 4단계 장면: 새 저장(6주차, 모두 호감 50)을 맞추고 setup 을 돈 뒤 장면을 실제 엔진(startVN)으로 연다. 다인 장면은 그날의 등장(castOfEns)을 붙인다.
const P4 = (setup, scene, owner) => `{ const gb = __gb, G = gb.G, S = gb.STORY; const ENS = id => { const e = S.ensemble.find(x => x.id === id); return { ...e, cast: gb.arc.castOfEns(e, []) }; }; const sv = gb.newSave('감자', 7); sv.week = 6; sv.day = 2; for (const c of Object.keys(sv.aff)) sv.aff[c] = 50; sv.flags.tut_done = true; G.state.save = sv; G.state.sum = { partner: null, rider: null, grade: 'B', plan: null }; ${setup} gb.arc.startVN(${scene}, ${owner}, () => { G.scene = 'title'; }); } ${steps(40)}`;
const SHOTS = [
  ['title', ''],
  ['slots', act('slots') + steps(30)],
  ['settings', act('back') + steps(40) + act('settings') + steps(40)],
  ['diff', `window.game.press('Escape'); ${steps(40)} if (__gb.G.scene !== 'title') { __gb.G.scene = 'title'; ${steps(40)} } ${act('start')} ${steps(50)}`], // 3단계: 새 게임의 난이도 선택
  ['intro', `window.game.press('Enter'); ${steps(50)} ${vnAdvance(2)}`],
  ['tutor', `${vnSkip()} ${steps(30)} if (__gb.G.scene === 'tutor') { ${steps(120)} }`],
  ['pick', `{ let k = 0; while (__gb.G.scene !== 'pick' && k++ < 200) { window.game.press(__gb.G.scene === 'tutor' ? 'Escape' : 'Space'); window.game.step(10, false); if (__gb.G.scene === 'tutor') { window.game.press('Enter'); window.game.step(10, false); } } } ${steps(60)}`],
  ['before', act('p1') + steps(50) + vnAdvance(1)],
  ['play', `${vnSkip()} ${steps(60 * 30)}`],
  ['play-burger', `window.game.press('KeyB'); ${steps(8)} window.game.press('KeyQ'); ${steps(8)} window.game.press('KeyW'); ${steps(40)}`],
  ['play-cone', `window.game.press('KeyX'); ${steps(8)} { const G = __gb.G; G.state.save.day = 3; __gb.startDay('minjun'); G.scene = 'play'; } ${steps(60 * 20)} window.game.press('KeyF'); ${steps(30)} window.game.press('Space'); ${steps(30)}`],
  ['play-peak', `window.game.press('KeyX'); ${steps(8)} { let k = 0; const d = __gb.G.state.d; while (d.time < __gb.tune.peak1Start + 3 && k++ < 9000) window.game.step(1, false); } ${steps(20)}`],
  ['pause', `window.game.press('KeyP'); ${steps(30)}`],
  ['settings-game', `${act('settings')} ${steps(40)}`], // 게임 중에 연 설정: 난이도 줄이 켜져 있다
  ['settle', `window.game.press('Escape'); ${steps(30)} window.game.press('KeyP'); ${steps(4)} { let k = 0; while (__gb.G.scene === 'play' && k++ < 30000) window.game.step(1, false); } ${steps(200)}`],
  ['settle-growth', `window.game.press('Enter'); ${steps(8)} if (!__gb.G.state.sum.page) { window.game.press('Enter'); } ${steps(150)}`], // 정산 2쪽 '오늘의 성장'
  ['after', `{ const sv = __gb.G.state.save; for (const id in sv.aff) sv.aff[id] = Math.max(sv.aff[id], 12); } window.game.press('Enter'); ${steps(60)}`],
  ['after-invite', `if (__gb.G.state.after && __gb.G.state.after.request) { ${act('no')} } ${act('invite')} ${steps(40)} { const a = __gb.G.state.after; if (a.mode === 'who') __gb.scenes.after.act('w_' + a.present[0]); } ${steps(40)}`],
  ['date', `{ const a = __gb.G.state.after; __gb.scenes.after.act('k1'); } ${steps(50)} if (__gb.G.scene === 'event') { ${vnAdvance(2)} }`],
  ['event', `if (__gb.G.scene === 'event') { ${vnSkip()} } ${steps(30)} { const G = __gb.G; let k = 0; while (G.scene !== 'after' && k++ < 60000) { const sc = G.scene; window.game.press(sc === 'event' ? (k % 2 ? 'Space' : 'Digit1') : sc === 'pick' ? 'Digit1' : sc === 'play' ? 'KeyQ' : 'Enter'); window.game.step(sc === 'play' ? 60 : 8, false); } G.state.after.mode = 'main'; const i = __gb.G.state.after.present ? 0 : 0; __gb.scenes.after.act('ev' + i); } ${steps(50)} ${vnAdvance(2)}`],
  ['choice', vnToChoice],
  ['results', `{ const G = __gb.G; ${vnSkip()} const sv = G.state.save; sv.grades = ['A', 'B', 'S', 'A', 'B']; sv.sales = 312000; sv.total = 312000; sv.count.minjun = 3; sv.count.seongdo = 2; sv.day = __gb.tune.weekDays + 1; for (const id of ['minjun', 'gwancheol']) sv.aff[id] = 40; G.scene = 'results'; } ${steps(140)}`],
  ['payday', `window.game.press('Enter'); ${steps(200)}`], // 급여와 심사
  ['weekend', `window.game.press('Enter'); ${steps(30)} if (__gb.G.scene === 'event') { ${vnSkip()} } ${steps(60)}`],
  ['weekend-date', `if (__gb.G.scene === 'weekend') { window.game.press('Digit1'); ${steps(50)} ${vnAdvance(2)} }`],
  // ---- 3단계: 성장·사건·매점 (design/gdd/growth-screens.md). 저장을 손으로 맞춰 놓고 그 화면을 띄운다 ----
  ['brief', `{ const G = __gb.G; if (G.scene === 'event') { ${vnSkip()} } const sv = G.state.save; sv.week = 2; sv.day = 3; sv.rank = 2; sv.wallet = 86000; sv.stamina = 3; sv.today = null; sv.workPts = 120; sv.workDays = 12;
     sv.xp = { assemble: 420, grill: 180, fry: 320, drink: 90, cone: 130, service: 700, delivery: 60 }; sv.count.seongdo = 9; sv.count.minjun = 4; sv.rideCount.daeheon = 6; sv.pay = { base: 110000, grade: 24000, tips: 9600, extra: 0, days: 2 };
     __gb.ensurePlan(); __gb.forceIncident(null); G.scene = 'brief'; } ${steps(80)}`],
  ['brief-incident', `{ __gb.forceIncident('rain'); } ${steps(40)}`],
  ['brief-choice', `${act('inc')} ${steps(40)}`],
  ['me', `window.game.press('Escape'); ${steps(10)} ${act('me')} ${steps(80)}`],
  ['me-mastery', `${act('tab1')} ${steps(80)}`],
  ['me-perk', `${act('st0')} ${steps(40)}`],
  ['me-crew', `window.game.press('Escape'); ${steps(6)} ${act('tab2')} ${steps(80)}`],
  ['shop-snack', `${act('shop')} ${steps(80)}`],
  ['shop-confirm', `${act('sn_lunchbox')} ${steps(40)}`],
  ['shop-bought', `${act('buy')} ${steps(30)}`],
  ['shop-gift', `${act('tab1')} ${steps(80)}`],
  ['shop-gear', `${act('tab2')} ${steps(80)}`],
  ['shop-deco', `${act('next')} ${steps(60)}`],
  ['shop-goal', `${act('tab3')} ${steps(80)}`],
  ['pick-absent', `{ const G = __gb.G; G.scene = 'brief'; __gb.forceIncident('absent'); } ${steps(10)} ${act('go')} ${steps(80)}`],
  ['play-incident', `{ const G = __gb.G; G.scene = 'brief'; __gb.forceIncident('break_fry'); G.state.save.today.goal = G.state.save.today.goals[0] || null; } ${steps(6)} ${act('go')} ${steps(20)} ${act('p0')} ${steps(30)} ${vnSkip()} { let k = 0; while (__gb.G.scene === 'play' && !__gb.G.state.d.modal && k++ < 20000) window.game.step(1, false); } ${steps(40)}`],
  ['play-repair', `window.game.press('Digit1'); ${steps(90)}`],
  ['play-specialty', `window.game.press('KeyJ'); ${steps(40)}`],
  ['play-group', `{ const G = __gb.G; const sv = G.state.save; sv.day = 4; sv.today = null; __gb.ensurePlan(); __gb.forceIncident('group_order'); sv.today.choice = 'accept'; const xp = __gb.beginShift('gwangsik'); __gb.startDay('gwangsik', xp); G.scene = 'play'; let k = 0; while (!G.state.d.orders.some(o => o && o.big) && k++ < 20000) window.game.step(1, false); } ${steps(60)}`],
  ['play-solo', `{ const G = __gb.G; const sv = G.state.save; sv.today = null; __gb.ensurePlan(); __gb.forceIncident('absent'); sv.today.choice = 'solo'; const xp = __gb.beginShift(null); __gb.startDay(null, xp); G.scene = 'play'; } ${steps(60 * 25)}`],
  ['after-hoesik', `{ const G = __gb.G; const sv = G.state.save; sv.today = null; __gb.ensurePlan(); __gb.forceIncident('hoesik'); const xp = __gb.beginShift('seongdo'); __gb.startDay('seongdo', xp); G.scene = 'play'; let k = 0; while (G.scene === 'play' && k++ < 40000) { if (G.state.d.modal) window.game.press('Digit1'); window.game.step(1, false); } } ${steps(200)} window.game.press('Enter'); ${steps(100)} window.game.press('Enter'); ${steps(60)} if (__gb.G.state.after && __gb.G.state.after.request) { ${act('no')} } ${steps(20)}`],
  ['hoesik', `${act('hoesik')} ${steps(50)} ${vnAdvance(3)}`],
  ['hoesik-seat', vnToChoice],
  ['payday-promo', `{ const G = __gb.G; ${vnSkip(900)} const sv = G.state.save; sv.rank = 0; sv.workPts = 60; sv.grades = ['A', 'B', 'A', 'S', 'B']; sv.sales = 402000; sv.pay = { base: 262500, grade: 46000, tips: 21400, extra: 15000, days: 5 }; sv.day = __gb.tune.weekDays + 1; G.state.payday = null; G.scene = 'results'; } ${steps(60)} window.game.press('Enter'); ${steps(220)}`],
  ['promotion', `window.game.press('Enter'); ${steps(50)} ${vnAdvance(1)}`],
  // ---- 3단계 검증 뒤: 매장 재량 창, 회식 안내 카드, 메모 수첩·손목 타이머 표시, 본사 점검 결과가 있는 정산 2쪽 ----
  ['brief-plan', `{ const G = __gb.G; if (G.scene === 'event') { ${vnSkip(900)} } const sv = G.state.save; sv.rank = 5; sv.day = 2; sv.today = null; __gb.ensurePlan(); __gb.forceIncident(null); G.scene = 'brief'; } ${steps(20)} ${act('plan')} ${steps(60)}`],
  ['brief-hoesik', `window.game.press('Escape'); ${steps(10)} { __gb.forceIncident('hoesik'); } ${steps(60)}`],
  ['play-notebook', `{ const G = __gb.G; const sv = G.state.save; sv.owned.notebook = 1; sv.owned.timer = 1; sv.today = null; __gb.ensurePlan(); __gb.forceIncident(null); const xp = __gb.beginShift('seongdo'); __gb.startDay('seongdo', xp); G.scene = 'play'; } ${steps(60 * 8)} window.game.press('KeyB'); ${steps(8)} window.game.press('KeyQ'); ${steps(8)} window.game.press('KeyX'); ${steps(30)}`],
  ['play-timer', `window.game.press('KeyB'); ${steps(8)} window.game.press('KeyW'); ${steps(60 * 3)} { const d = __gb.G.state.d; d.grill = 0.05; d.drink = 0.05; } ${steps(20)}`], // 그릴·음료가 방금 다 된 순간
  ['settle-inspect', `window.game.press('KeyX'); ${steps(6)} { const G = __gb.G; const sv = G.state.save; sv.today = null; __gb.ensurePlan(); __gb.forceIncident('hq_inspection'); const xp = __gb.beginShift('seongdo'); __gb.startDay('seongdo', xp); G.scene = 'play'; let k = 0; while (G.scene === 'play' && k++ < 40000) window.game.step(1, false); } ${steps(200)} window.game.press('Enter'); ${steps(8)} if (!__gb.G.state.sum.page) { window.game.press('Enter'); } ${steps(150)}`],
  // ---- 4단계: 연애 길·다인 장면 (design/gdd/romance-branches.md, crew-ensemble.md). 새 저장을 맞춰 놓고 __gb.arc.startVN 으로 실제 장면을 연다 ----
  ...[
    ['p4-ans-daeheon', P4('', 'S.arc.daeheon.find(e => e.id === "daeheon_ans")', '"daeheon"') + vnAdvance(2)],
    ['p4-ans-route', P4('', 'S.arc.daeheon.find(e => e.id === "daeheon_ans")', '"daeheon"') + `{ let k = 0, seen = 0; while (__gb.G.scene === 'event' && k++ < 300) { const v = __gb.G.state.vn, n = v.nodes[v.i]; if (n && n.c) { if (n.c.some(o => o.route)) break; window.game.press('Digit1'); } else window.game.press('Space'); window.game.step(8, false); } window.game.step(40, false); }`],
    ['p4-ans-friendver', P4('gb.arc.setRoute("seongdo", "dating");', 'S.arc.taebeom.find(e => e.id === "taebeom_ans")', '"taebeom"') + vnAdvance(1)],
    ['p4-rd2-onshift', P4('gb.arc.setRoute("gwangsik", "dating");', 'S.arc.gwangsik.find(e => e.id === "gwangsik_rd2")', '"gwangsik"') + vnToChoice],
    ['p4-rd5-seongdo', P4('gb.arc.setRoute("seongdo", "dating");', 'S.arc.seongdo.find(e => e.id === "seongdo_rd5")', '"seongdo"') + vnAdvance(4)],
    ['p4-f1-friend', P4('gb.arc.setRoute("daeheon", "friend");', 'S.arc.daeheon.find(e => e.id === "daeheon_f1")', '"daeheon"') + vnAdvance(2)],
    ['p4-ens-rider', P4('', 'ENS("ens_rider_bet")', 'null') + vnAdvance(4)],
    ['p4-ens-dad', P4('', 'ENS("ens_dad_rider")', 'null') + vnAdvance(11)],
    ['p4-ens-kube-choice', P4('', 'ENS("ens_kube_night")', 'null') + vnToChoice],
    ['p4-ens-picnic', `{ const gb = __gb, G = gb.G; const sv = gb.newSave('감자', 7); sv.week = 6; sv.day = 5; for (const c of Object.keys(sv.aff)) sv.aff[c] = 50; sv.flags.tut_done = true; G.state.save = sv; gb.arc.startWeekendEns(() => { G.scene = 'title'; }); } ${steps(40)} ${vnAdvance(2)}`],
  ],
  // ---- 5단계: 추억(갤러리·다시보기), 대화 기록, 설정(글자 크기·대비), v6 안내 (design/ui/memories.md). 설정은 마지막에 처음값으로 되돌린다 ----
  ...[
    ['p5-title', `{ const G = __gb.G; G.state.vn = null; G.scene = 'title'; } ${steps(40)}`], // 시작 화면의 '추억' 버튼
    ['p5-mem-crew', `{ const gb = __gb, G = gb.G; gb.p5.memClear(); const sv = gb.newSave('감자', 7); sv.week = 6; sv.day = 2; for (const c of Object.keys(sv.aff)) sv.aff[c] = 50; sv.flags.tut_done = true; sv.bond.seongdo.trust = 34; sv.bond.seongdo.close = 22; sv.bond.seongdo.heart = 12; G.state.save = sv; G.scene = 'me';
       const c = gb.p5.memCatalog(); for (const id of Object.keys(c.crew)) c.crew[id].forEach(sec => sec.entries.forEach((e, i) => { if (i % 2 === 0 || id === 'seongdo' && i < 4) gb.p5.noteScene(e.key, null); })); c.together.forEach(sec => sec.entries.forEach((e, i) => { if (i % 3 === 0) gb.p5.noteScene(e.key, null); }));
       gb.p5.openMemories('me'); } ${steps(40)}`],
    ['p5-mem-scroll', `${act('k_pgdn')} ${steps(40)}`],
    ['p5-mem-together', `${act('tab6')} ${steps(40)}`],
    ['p5-replay', `${act('tab0')} ${steps(10)} ${act('m:seongdo1')} ${steps(40)} ${vnAdvance(2)}`], // 다시보기 중: '다시보기' 표시와 나가기
    ['p5-backlog', `${vnAdvance(3)} __gb.p5.openBacklog(); ${steps(40)}`],
    ['p5-backlog-top', `window.game.press('Home'); ${steps(40)}`],
    ['p5-settings', `window.game.press('Escape'); ${steps(20)} window.game.press('Escape'); ${steps(20)} { const G = __gb.G; G.state.vn = null; G.scene = 'title'; } ${steps(10)} ${act('settings')} ${steps(40)}`],
    ['p5-settings-big', `${act('seg_textSize_2')} ${act('row_contrast')} ${steps(10)} ${'__gb.scenes.settings.act("k_down");'.repeat(13)} ${steps(60)}`], // 아주 크게 + 높은 대비, 아래로 넘긴 목록
    ['p5-vn-xlarge', P4('', 'S.events.seongdo[1]', '"seongdo"') + vnAdvance(2)], // 아주 크게: 대화 상자가 위로 늘어난다
    ['p5-kube-choice-xlarge', P4('', 'ENS("ens_kube_night")', 'null') + vnToChoice], // 선택지가 떠도 옆 크루의 몸이 상자 위에서 잘리지 않는다
    ['p5-settings-reset', `{ const G = __gb.G; G.state.vn = null; G.scene = 'title'; } ${steps(10)} ${act('settings')} ${steps(10)} ${act('reset')} ${steps(40)}`],
    ['p5-kube-choice', P4('', 'ENS("ens_kube_night")', 'null') + vnToChoice],
    ['p5-v6hello', `{ const gb = __gb, G = gb.G; const sv = gb.newSave('감자', 7); sv.week = 4; sv.day = 2; sv.flags.tut_done = true; sv.flags.v5_hello = true; sv.flags.v6_migrated = true; G.state.save = sv; gb.goMorning(); } ${steps(40)} ${vnAdvance(2)}`],
  ],
];

for (const [tag, vw, vh] of SIZES) {
  const p = await b.newPage({ viewport: { width: vw, height: vh } });
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* 무시 */ } });
  await p.goto(url + (url.includes('?') ? '&' : '?') + 'manual=1&seed=7&debug=1');
  await p.waitForFunction(() => window.game && typeof window.game.step === 'function' && window.__gb, null, { timeout: 20000 });
  await p.waitForTimeout(2000);
  const seen = [];
  let i = 0;
  for (const [name, js] of SHOTS) {
    i++;
    try { if (js) await p.evaluate(js); } catch (e) { errs.push(name + ': ' + String(e).slice(0, 300)); }
    // 그림은 처음 찾을 때 받는다: 한 번 그려 찾게 하고, 도착을 기다렸다가 다시 그린다 (페이드가 끝나도록 몇 스텝 더)
    await p.evaluate(() => window.game.step(1, true)); await p.waitForTimeout(900);
    await p.evaluate(() => { for (let k = 0; k < 24; k++) window.game.step(1, k === 23); }); await p.waitForTimeout(250);
    await p.evaluate(() => window.game.step(1, true));
    const scene = await p.evaluate(() => window.game.scene);
    seen.push(name + ':' + scene);
    if (only.length && !only.some(o => name.includes(o))) continue;
    await p.screenshot({ path: `${out}/${tag}_${String(i).padStart(2, '0')}_${name}.png` });
  }
  report[tag] = { seen, errs: errs.slice(0, 8) };
  await p.close();
}
await b.close();
writeFileSync(`${out}/shots.json`, JSON.stringify(report, null, 1) + '\n');
console.log(JSON.stringify(report));
