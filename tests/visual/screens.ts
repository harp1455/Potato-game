// 시각 회귀가 찍는 화면의 차례. 위에서 아래로 이어서 돈다 (앞 화면의 상태를 이어받는다).
// 화면을 띄우는 코드는 tools/qa/shots.mjs 의 것과 같다: window.game(누르기, 스텝)과 window.__gb(?debug=1 점검 창구).
// snap 이 false 인 칸은 다음 화면으로 가는 길이라 찍지 않는다.
// 이 차례를 바꾸면 뒤 화면들이 달라질 수 있다: 기준을 다시 찍고(npm run test:visual -- --update-snapshots) 이유를 남긴다.

export interface Screen { name: string; js: string; snap: boolean }

const steps = (n: number) => `window.game.step(${n}, false);`;
const act = (id: string) => `__gb.scenes[__gb.G.scene].act(${JSON.stringify(id)});`;
const vnSkip = (max = 400) => `{ let k = 0; while (__gb.G.scene === 'event' && k++ < ${max}) { const v = __gb.G.state.vn, n = v.nodes[v.i]; if (n && n.c) window.game.press('Digit1'); else window.game.press('Space'); window.game.step(8, false); } }`;
const vnAdvance = (n: number) => `for (let k = 0; k < ${n}; k++) { window.game.press('Space'); window.game.step(8, false); window.game.press('Space'); window.game.step(30, false); }`;
const vnToChoice = `{ let k = 0; while (__gb.G.scene === 'event' && k++ < 300) { const v = __gb.G.state.vn, n = v.nodes[v.i]; if (n && n.c) break; window.game.press('Space'); window.game.step(8, false); } window.game.step(40, false); }`;
const P4 = (setup: string, scene: string, owner: string) => `{ const gb = __gb, G = gb.G, S = gb.STORY; const ENS = id => { const e = S.ensemble.find(x => x.id === id); return { ...e, cast: gb.arc.castOfEns(e, []) }; }; const sv = gb.newSave('감자', 7); sv.week = 6; sv.day = 2; for (const c of Object.keys(sv.aff)) sv.aff[c] = 50; sv.flags.tut_done = true; G.state.save = sv; G.state.sum = { partner: null, rider: null, grade: 'B', plan: null }; ${setup} gb.arc.startVN(${scene}, ${owner}, () => { G.scene = 'title'; }); } ${steps(40)}`;

const S = (name: string, js: string, snap = true): Screen => ({ name, js, snap });

export const SCREENS: Screen[] = [
  S('01-title', ''),
  S('02-slots-empty', act('slots') + steps(30)),
  S('03-settings', act('back') + steps(40) + act('settings') + steps(40)),
  S('04-difficulty', `window.game.press('Escape'); ${steps(40)} if (__gb.G.scene !== 'title') { __gb.G.scene = 'title'; ${steps(40)} } ${act('start')} ${steps(50)}`),
  S('05-intro', `window.game.press('Enter'); ${steps(50)} ${vnAdvance(2)}`),
  S('tutor', `${vnSkip()} ${steps(30)} if (__gb.G.scene === 'tutor') { ${steps(120)} }`, false),
  S('06-pick', `{ let k = 0; while (__gb.G.scene !== 'pick' && k++ < 200) { window.game.press(__gb.G.scene === 'tutor' ? 'Escape' : 'Space'); window.game.step(10, false); if (__gb.G.scene === 'tutor') { window.game.press('Enter'); window.game.step(10, false); } } } ${steps(60)}`),
  S('07-before', act('p1') + steps(50) + vnAdvance(1)),
  S('08-play-open', `${vnSkip()} ${steps(60 * 30)}`),
  S('09-play-burger', `window.game.press('KeyB'); ${steps(8)} window.game.press('KeyQ'); ${steps(8)} window.game.press('KeyW'); ${steps(40)}`),
  S('play-cone', `window.game.press('KeyX'); ${steps(8)} { const G = __gb.G; G.state.save.day = 3; __gb.startDay('minjun'); G.scene = 'play'; } ${steps(60 * 20)} window.game.press('KeyF'); ${steps(30)} window.game.press('Space'); ${steps(30)}`, false),
  S('10-play-peak', `window.game.press('KeyX'); ${steps(8)} { let k = 0; const d = __gb.G.state.d; while (d.time < __gb.tune.peak1Start + 3 && k++ < 9000) window.game.step(1, false); } ${steps(20)}`),
  S('11-pause', `window.game.press('KeyP'); ${steps(30)}`),
  S('12-settle', `window.game.press('KeyP'); ${steps(4)} { let k = 0; while (__gb.G.scene === 'play' && k++ < 30000) window.game.step(1, false); } ${steps(200)}`),
  S('13-settle-growth', `window.game.press('Enter'); ${steps(8)} if (!__gb.G.state.sum.page) { window.game.press('Enter'); } ${steps(150)}`),
  S('14-after', `{ const sv = __gb.G.state.save; for (const id in sv.aff) sv.aff[id] = Math.max(sv.aff[id], 12); } window.game.press('Enter'); ${steps(60)}`),
  S('15-results', `{ const G = __gb.G; ${vnSkip()} const sv = G.state.save; sv.grades = ['A', 'B', 'S', 'A', 'B']; sv.sales = 312000; sv.total = 312000; sv.count.minjun = 3; sv.count.seongdo = 2; sv.day = __gb.tune.weekDays + 1; for (const id of ['minjun', 'gwancheol']) sv.aff[id] = 40; G.state.after = null; G.scene = 'results'; } ${steps(140)}`),
  S('16-payday', `window.game.press('Enter'); ${steps(200)}`),
  S('17-weekend', `window.game.press('Enter'); ${steps(30)} if (__gb.G.scene === 'event') { ${vnSkip()} } ${steps(60)}`),
  S('18-brief', `{ const G = __gb.G; if (G.scene === 'event') { ${vnSkip()} } const sv = G.state.save; sv.week = 2; sv.day = 3; sv.rank = 2; sv.wallet = 86000; sv.stamina = 3; sv.today = null; sv.workPts = 120; sv.workDays = 12;
     sv.xp = { assemble: 420, grill: 180, fry: 320, drink: 90, cone: 130, service: 700, delivery: 60 }; sv.count.seongdo = 9; sv.count.minjun = 4; sv.rideCount.daeheon = 6; sv.pay = { base: 110000, grade: 24000, tips: 9600, extra: 0, days: 2 };
     __gb.ensurePlan(); __gb.forceIncident(null); G.scene = 'brief'; } ${steps(80)}`),
  S('19-brief-incident', `{ __gb.forceIncident('rain'); } ${steps(40)}`),
  S('20-me', `window.game.press('Escape'); ${steps(10)} ${act('me')} ${steps(80)}`),
  S('21-me-crew', `${act('tab2')} ${steps(80)}`),
  S('22-shop', `window.game.press('Escape'); ${steps(10)} ${act('shop')} ${steps(80)}`),
  S('23-play-incident', `window.game.press('Escape'); ${steps(10)} { const G = __gb.G; G.scene = 'brief'; __gb.forceIncident('break_fry'); G.state.save.today.goal = G.state.save.today.goals[0] || null; } ${steps(6)} ${act('go')} ${steps(20)} ${act('p0')} ${steps(30)} ${vnSkip()} { let k = 0; while (__gb.G.scene === 'play' && !__gb.G.state.d.modal && k++ < 20000) window.game.step(1, false); } ${steps(40)}`),
  S('24-vn-dialogue', P4('', 'S.events.seongdo[1]', '"seongdo"') + vnAdvance(2)),
  S('25-vn-choice-ensemble', P4('', 'ENS("ens_kube_night")', 'null') + vnToChoice),
  S('26-vn-ensemble-dad', P4('', 'ENS("ens_dad_rider")', 'null') + vnAdvance(11)),
  S('27-memories-crew', `{ const gb = __gb, G = gb.G; G.state.vn = null; gb.p5.memClear(); gb.p5.memSetReview(false); const sv = gb.newSave('감자', 7); sv.week = 6; sv.day = 2; for (const c of Object.keys(sv.aff)) sv.aff[c] = 50; sv.flags.tut_done = true; sv.bond.seongdo.trust = 34; sv.bond.seongdo.close = 22; sv.bond.seongdo.heart = 12; G.state.save = sv; G.scene = 'me';
     const c = gb.p5.memCatalog(); for (const id of Object.keys(c.crew)) c.crew[id].forEach(sec => sec.entries.forEach((e, i) => { if (i % 2 === 0 || id === 'seongdo' && i < 4) gb.p5.noteScene(e.key, null); })); c.together.forEach(sec => sec.entries.forEach((e, i) => { if (i % 3 === 0) gb.p5.noteScene(e.key, null); }));
     gb.p5.openMemories('me'); } ${steps(40)}`),
  S('28-memories-together', `${act('tab6')} ${steps(40)}`),
  S('29-replay', `${act('tab0')} ${steps(10)} ${act('m:seongdo1')} ${steps(40)} ${vnAdvance(2)}`),
  S('30-backlog', `${vnAdvance(3)} __gb.p5.openBacklog(); ${steps(40)}`),
  S('31-settings-xlarge-contrast', `window.game.press('Escape'); ${steps(20)} window.game.press('Escape'); ${steps(20)} { const G = __gb.G; G.state.vn = null; G.scene = 'title'; } ${steps(10)} ${act('settings')} ${steps(10)} ${act('seg_textSize_2')} ${act('row_contrast')} ${steps(60)}`),
  S('32-settings-reset', `${act('reset')} ${steps(40)}`),
  S('33-slots-filled', `window.game.press('Escape'); ${steps(30)} { const G = __gb.G; G.state.vn = null; G.scene = 'title'; } ${steps(20)} ${act('slots')} ${steps(40)}`),
];
