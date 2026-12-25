// 1.0.0 전체 검수(2026-12-22)에서 고친 것을 고정한다: 퇴근 후 약속이 '마감 후' 약속을 지키는가, 연인이 근무한 날 다른 크루와의 약속을 세는가,
// 정산 뒤에 앱을 닫아도 그날 근무가 남는가, 근무에서 오른 호감도가 저녁 선택과 상관없이 같은 축으로 가는가.
import { expect, test, type Page } from '@playwright/test';
import { expectNoErrors, openGame, watchErrors, SEED } from './helpers';

const QUERY = `manual=1&seed=${SEED}&debug=1`;

/** 페이지 안의 도우미: 3주차 2일의 저장으로 하루를 돌린다. */
async function install(page: Page) {
  await page.evaluate(() => {
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const w = window as any, gb = w.__gb, G = gb.G, g = w.game;
    w.T = {
      mk(slot = 0) { gb.useSlot(slot); const sv = gb.newSave('감자', 7); sv.week = 3; sv.day = 2; sv.flags.tut_done = true; G.state.save = sv; return sv; },
      shift(partner: string) { gb.ensurePlan(); gb.forceIncident(null); gb.startDay(partner); G.scene = 'play'; G.state.d.riderPts = 6; let k = 0; while (G.scene === 'play' && k++ < 60000) g.step(1, false); },
      toAfter() { let k = 0; while (G.scene === 'settle' && k++ < 60) { g.press('Enter'); g.step(60, false); } },
      talk(crew: string) { gb.scenes.after.act('ev' + G.state.after.present.indexOf(crew)); },
      date(crew: string, type: string) { G.state.after.who = crew; G.state.after.mode = 'type'; gb.scenes.after.act('t_' + type); },
      vn() { let k = 0; while (G.scene === 'event' && k++ < 900) { const v = G.state.vn, n = v.nodes[v.i]; g.press(n && n.c ? 'Digit1' : 'Space'); g.step(8, false); } },
      axes(crew: string) { const b = G.state.save.bond[crew]; return { trust: b.trust, close: b.close, heart: b.heart }; },
    };
  });
}

test('퇴근 후 약속: 마감 후 약속을 지키고, 연인이 근무한 날이면 다른 크루를 고른 것으로 센다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY); await install(page);
  const r = await page.evaluate(() => {
    const w = window as any, { T } = w, G = w.__gb.G, out: any = {};
    for (const how of ['talk', 'date']) {
      const sv = T.mk(); sv.aff.minjun = 30; T.shift('minjun'); T.toAfter(); // 30 = 커피 약속이 열리는 '친해지는 사이' (relationships.md 1절의 25 이상)
      sv.promises.push({ id: 'mj_rule', crew: 'minjun', keep: 'after:minjun', due: 99, made: 1 });
      if (how === 'talk') T.talk('minjun'); else T.date('minjun', 'coffee');
      T.vn(); out['promise_' + how] = { kept: !!sv.flags.mj_rule_kept, open: sv.promises.length, strain: sv.bond.minjun.strain };
    }
    for (const how of ['talk', 'date']) {
      const sv = T.mk(); sv.aff.minjun = 40; sv.aff.taebeom = 20; sv.aff.daeheon = 20; sv.route.minjun = 'dating'; sv.partner = 'minjun'; sv.partnerSince = 5;
      T.shift('minjun'); T.toAfter(); const rider = G.state.sum.rider;
      if (how === 'talk') T.talk(rider); else T.date(rider, 'coffee');
      T.vn(); out['missed_' + how] = sv.bond.minjun.missed;
    }
    return out;
  });
  expect(r.promise_talk).toEqual({ kept: true, open: 0, strain: 0 });
  expect(r.promise_date, '커피 약속으로 만나도 지킨 것이다').toEqual({ kept: true, open: 0, strain: 0 });
  expect([r.missed_talk, r.missed_date]).toEqual([1, 1]);
  expectNoErrors(errors);
});

test('사귀는 중에도 다른 크루의 집·야경·심야 영화·주말 약속과 장면을 막지 않는다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY); await install(page);
  const r = await page.evaluate(() => {
    const w = window as any, { T } = w, gb = w.__gb, G = gb.G, FULL = 300, out: any = { types: {}, said: [], weekend: [] }; // FULL: 모든 단계가 열린 호감도 (예시 값)
    const dating = () => { const sv = T.mk(); sv.aff.minjun = sv.aff.seongdo = FULL; sv.route.minjun = 'dating'; sv.partner = 'minjun'; sv.partnerSince = 5; return sv; };
    for (const t of gb.STORY.dateTypes) {
      const sv = dating(); G.state.sum = { partner: 'seongdo', rider: 'daeheon', grade: 'A', len: 'normal', week: sv.week, day: sv.day, plan: gb.ensurePlan() };
      G.state.after = { present: ['seongdo', 'daeheon'], request: null, mode: 'main', who: null, said: null, hoesik: null }; G.scene = 'after';
      T.date('seongdo', t.id); out.types[t.id] = G.scene; if (G.state.after && G.state.after.said) out.said.push(G.state.after.said.text);
    }
    for (let i = 0; i < 3; i++) { dating(); G.state.vn = null; G.scene = 'weekend'; gb.scenes.weekend.act('w' + i); if (G.scene === 'event') out.weekend.push(G.state.vn.owner); }
    const sv = dating(), ok = (e: unknown, crew: string | null) => gb.arc.sceneOk(e, crew); // 장면도 연인이 있다고 닫히지 않는다: 회식 옆자리 다툼, 성도의 리본 이야기
    sv.bond.minjun.heart = sv.bond.seongdo.heart = 20; out.seat = ok(gb.STORY.ensemble.find((e: any) => e.id === 'ens_seat_war'), null);
    sv.route.minjun = 'none'; sv.route.gwancheol = 'dating'; sv.partner = 'gwancheol'; out.ribbon = ok(gb.STORY.daily.seongdo.find((e: any) => e.id === 'seongdo_d6'), 'seongdo');
    return out;
  });
  expect([r.seat, r.ribbon]).toEqual([true, true]);
  expect(new Set(Object.values(r.types)), JSON.stringify(r.types)).toEqual(new Set(['event']));
  expect(r.said).toEqual([]);
  expect(r.weekend).toContain('seongdo');
  expectNoErrors(errors);
});

test('근무에서 오른 호감도: 저녁에 누구를 고르든 라이더는 신뢰, 파트너는 친밀로 간다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY); await install(page);
  const r = await page.evaluate(() => {
    const w = window as any, { T } = w, G = w.__gb.G;
    const sv = T.mk(); sv.aff.minjun = 20; sv.aff.taebeom = 20; sv.aff.daeheon = 20;
    for (const c of ['minjun', 'taebeom', 'daeheon']) sv.bond[c].base = 20;
    T.shift('minjun'); const { rider, riderGain, gain } = G.state.sum;
    const atSettle = { rider: T.axes(rider), partner: T.axes('minjun') };
    return { riderGain, gain, atSettle, unsynced: [sv.aff[rider] - sv.bond[rider].base, sv.aff.minjun - sv.bond.minjun.base] };
  });
  expect(r.riderGain).toBeGreaterThan(0);
  expect(r.atSettle.rider).toEqual({ trust: r.riderGain, close: 0, heart: 0 });
  expect(r.atSettle.partner).toEqual({ trust: 0, close: r.gain, heart: 0 });
  expect(r.unsynced, '저녁에 다시 나눌 몫이 남지 않는다').toEqual([0, 0]);
  expectNoErrors(errors);
});

test('정산 뒤에 닫아도 그날 근무가 남고, 마감 후 화면에서 이어진다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY); await install(page);
  const before = await page.evaluate(() => {
    localStorage.clear();
    const w = window as any, { T } = w, G = w.__gb.G, sv = T.mk(1);
    sv.aff.minjun = 20; sv.bond.minjun.base = 20; w.__gb.persist(); T.shift('minjun'); T.toAfter();
    const a = G.state.after; T.talk('minjun'); w.game.step(30, false); // 퇴근 후 장면 도중에 닫는다
    return { scene: G.scene, aff: a && G.state.save.closing ? JSON.parse(localStorage.getItem('golden-bun/slot/1')!).data.aff.minjun : null, present: a.present, request: a.request, grade: G.state.sum.grade };
  });
  expect(before.scene).toBe('event');
  await page.reload(); await page.waitForFunction(() => typeof window.game?.step === 'function'); await install(page);
  const after = await page.evaluate(() => {
    const w = window as any, G = w.__gb.G;
    w.game.press('KeyC'); w.game.step(4, true); // 시작 화면의 이어하기
    const sv = G.state.save;
    return { scene: G.scene, week: sv.week, day: sv.day, grades: sv.grades, aff: sv.aff.minjun, present: G.state.after?.present, request: G.state.after?.request };
  });
  expect(after).toEqual({ scene: 'after', week: 3, day: 2, grades: [before.grade], aff: before.aff, present: before.present, request: before.request });
  expect(after.aff).toBeGreaterThan(20);
  // 이어서 하루를 마치면 다음 날로 가고, 마감 표시는 지워진다. 평가는 한 번만 센다
  const end = await page.evaluate(() => {
    const w = window as any, { T } = w, G = w.__gb.G; T.talk('minjun'); T.vn();
    const disk = JSON.parse(localStorage.getItem('golden-bun/slot/1')!).data;
    return { day: G.state.save.day, closing: disk.closing, diskDay: disk.day, grades: disk.grades.length };
  });
  expect(end).toEqual({ day: 3, closing: null, diskDay: 3, grades: 1 });
  expectNoErrors(errors);
});
