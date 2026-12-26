// 1.1.0 검수 보고서(2026-12-26)의 문제를 고정한다: 민준·대헌의 '대헌이 민준을 불렀다'가 새 게임에서 열리는가,
// 정산 뒤 이어하기에 회식이 남는가, 회식 옆자리가 친밀로 가는가, 마감 후 제안을 거절한 뒤 새로 고침해도 돌아오지 않는가.
import { expect, test, type Page } from '@playwright/test';
import { expectNoErrors, openGame, watchErrors, SEED } from './helpers';

const QUERY = `manual=1&seed=${SEED}&debug=1`;
const SLOT = 'golden-bun/slot/1';

/** 페이지 안의 도우미: 3주차 3일의 저장으로 하루를 돌린다. */
async function install(page: Page) {
  await page.evaluate(() => {
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const w = window as any, gb = w.__gb, G = gb.G, g = w.game;
    w.T = {
      mk() { gb.useSlot(1); const sv = gb.newSave('감자', 7); sv.week = 3; sv.day = 3; sv.flags.tut_done = true; G.state.save = sv; return sv; },
      shift(partner: string, incident: string | null) { gb.ensurePlan(); gb.forceIncident(incident); gb.startDay(partner); G.scene = 'play'; G.state.d.riderPts = 6; let k = 0; while (G.scene === 'play' && k++ < 60000) g.step(1, false); },
      toAfter() { let k = 0; while (G.scene === 'settle' && k++ < 60) { g.press('Enter'); g.step(60, false); } },
      resume() { g.press('KeyC'); g.step(4, true); }, // 시작 화면의 이어하기
      disk() { return JSON.parse(localStorage.getItem('golden-bun/slot/1')!).data; },
      axes(crew: string) { const b = G.state.save.bond[crew]; return { trust: b.trust, close: b.close, heart: b.heart }; },
    };
  });
}
async function reopen(page: Page) {
  await page.reload(); await page.waitForFunction(() => typeof window.game?.step === 'function'); await install(page);
}

test('민준·대헌: 둘 다 설렘이 쌓이고 아무와도 사귀지 않으면 \'대헌이 민준을 불렀다\'가 열린다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY); await install(page);
  const r = await page.evaluate(() => {
    const w = window as any, gb = w.__gb, sv = w.T.mk();
    const e = gb.STORY.ensemble.find((x: { id: string }) => x.id === 'ens_rivals_friends');
    const ok = () => gb.arc.sceneOk(e, null);
    const out: Record<string, boolean> = { cold: ok() };
    sv.bond.minjun.heart = 30; sv.bond.daeheon.heart = 30;
    out.fresh = ok(); // 새 게임: 둘 사이 경쟁 수치는 처음 값(0) 그대로
    gb.arc.setRoute('minjun', 'friend'); out.friend = ok(); gb.G.state.save.route.minjun = 'none';
    gb.arc.setRoute('minjun', 'dating'); out.dating = ok(); // 사귀기 시작한 뒤에는 이 장면의 때가 지났다
    return out;
  });
  expect(r).toEqual({ cold: false, fresh: true, friend: false, dating: false });
  expectNoErrors(errors);
});

test('정산 뒤 이어하기: 그날 회식이 남고, 끝내면 회식이 한 번 적히고 승진 회식 표시가 풀린다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY); await install(page);
  const before = await page.evaluate(() => {
    localStorage.clear();
    const w = window as any, { T } = w, G = w.__gb.G, sv = T.mk();
    sv.flags.promo_party = true; w.__gb.persist();
    T.shift('minjun', 'hoesik'); T.toAfter();
    return { scene: G.scene, hoesik: G.state.after.hoesik, present: G.state.after.present, grades: G.state.save.grades.length };
  });
  expect(before).toEqual({ scene: 'after', hoesik: 'hoesik', present: before.present, grades: 1 });
  await reopen(page);
  const resumed = await page.evaluate(() => {
    const w = window as any, G = w.__gb.G; w.T.resume();
    return { scene: G.scene, hoesik: G.state.after && G.state.after.hoesik, present: G.state.after && G.state.after.present };
  });
  expect(resumed).toEqual({ scene: 'after', hoesik: 'hoesik', present: before.present });
  const end = await page.evaluate(() => {
    const w = window as any, gb = w.__gb, G = gb.G, g = w.game;
    gb.scenes.after.act('hoesik'); let k = 0;
    while (G.scene === 'event' && k++ < 900) { const v = G.state.vn, n = v.nodes[v.i]; g.press(n && n.c ? 'Digit1' : 'Space'); g.step(8, false); }
    const d = w.T.disk();
    return { day: d.day, hoesik: d.inc.count.hoesik || 0, promo: !!d.flags.promo_party, grades: d.grades.length, today: d.today && d.today.day, closing: d.closing };
  });
  expect(end.day).toBe(4);
  expect(end.hoesik, '이어 한 회식도 한 번 적힌다').toBe(1);
  expect(end.promo, '승진 회식 표시는 회식을 하면 풀린다').toBe(false);
  expect(end.grades, '그날 평가는 한 번만 센다').toBe(1);
  expect(end.closing).toBeNull();
  expectNoErrors(errors);
});

test('정산 뒤 이어하기: 회식에 가지 않고 하루를 끝내도 불참이 한 번 적힌다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY); await install(page);
  await page.evaluate(() => { localStorage.clear(); const w = window as any, { T } = w; T.mk(); w.__gb.persist(); T.shift('minjun', 'hoesik'); T.toAfter(); });
  await reopen(page);
  const end = await page.evaluate(() => {
    const w = window as any, gb = w.__gb, G = gb.G, g = w.game; w.T.resume();
    const hoesik = G.state.after && G.state.after.hoesik;
    gb.scenes.after.act('ev' + G.state.after.present.indexOf('minjun')); let k = 0; // 회식 대신 민준과 이야기
    while (G.scene === 'event' && k++ < 900) { const v = G.state.vn, n = v.nodes[v.i]; g.press(n && n.c ? 'Digit1' : 'Space'); g.step(8, false); }
    const d = w.T.disk();
    return { hoesik, day: d.day, count: d.inc.count.hoesik || 0, missed: d.flags.hoesik_missed_day };
  });
  expect(end).toEqual({ hoesik: 'hoesik', day: 4, count: 1, missed: expect.any(Number) }); // 다음 근무에 파트너가 어제 회식 얘기를 한다
  expectNoErrors(errors);
});

test('회식 옆자리: 고른 크루와는 신뢰가 아니라 친밀이 오른다 (data/bonds.json split.hoesik)', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY); await install(page);
  const r = await page.evaluate(() => {
    localStorage.clear();
    const w = window as any, { T } = w, gb = w.__gb, G = gb.G, g = w.game;
    T.mk(); T.shift('minjun', 'hoesik'); T.toAfter();
    gb.scenes.after.act('hoesik');
    let k = 0, a0: any = null, a1: any = null;
    while (G.scene === 'event' && k++ < 900) {
      const v = G.state.vn, n = v.nodes[v.i];
      if (n && n.c) {
        const i = n.c.findIndex((o: { t: string }) => o.t.includes('민준'));
        if (!a0 && i >= 0) { a0 = T.axes('minjun'); g.press('Digit' + (i + 1)); g.step(8, false); a1 = T.axes('minjun'); continue; }
        g.press('Digit1');
      } else g.press('Space');
      g.step(8, false);
    }
    return { a0, a1 };
  });
  expect(r.a0, '옆자리 선택지에 민준이 있다').not.toBeNull();
  expect(r.a1.trust - r.a0.trust).toBe(0);
  expect(r.a1.close - r.a0.close).toBeGreaterThan(0);
  expect(r.a1.heart - r.a0.heart).toBe(0);
  expectNoErrors(errors);
});

test('마감 후 제안: \'다음에\'로 거절하면 새로 고침해도 같은 제안이 돌아오지 않는다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY); await install(page);
  const before = await page.evaluate(() => {
    localStorage.clear();
    const w = window as any, { T } = w, gb = w.__gb, G = gb.G, sv = T.mk();
    sv.aff.minjun = 80; sv.bond.minjun.base = 80; gb.persist();
    T.shift('minjun', null); T.toAfter();
    const req = { id: 'minjun', type: 'coffee' }; // 민준이 커피를 청한 날 (청하는 날은 그날 시드로 정해진다)
    G.state.after.request = req; G.state.save.closing.request = req; gb.persist();
    gb.scenes.after.act('no');
    return { asked: !!G.state.after.request, disk: T.disk().closing.request };
  });
  expect(before).toEqual({ asked: false, disk: null });
  await reopen(page);
  const after = await page.evaluate(() => { const w = window as any, G = w.__gb.G; w.T.resume(); return { scene: G.scene, request: G.state.after && G.state.after.request }; });
  expect(after).toEqual({ scene: 'after', request: null });
  expectNoErrors(errors);
});
