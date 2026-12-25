// 3단계(성장·사건·매점·난이도)가 실제 게임에 이어져 있는가. 설계: design/gdd/growth-and-incidents.md
// 화면은 캔버스라 읽을 것이 없다: window.game 과 점검용 창구(?debug=1 의 window.__gb)로 상태를 읽는다.
import { expect, test, type Page } from '@playwright/test';
import { drive, expectNoErrors, openGame, press, sceneOf, watchErrors, SEED } from './helpers';
import { checksumOf, slotKey, SCHEMA_V } from '../../src/save/store';

const QUERY = `manual=1&seed=${SEED}&debug=1`;
const TUT = 'tut_go';  // 성도의 연습 제안을 받는 선택이 남기는 표시
const LIMIT = 30000;   // 하루를 넘기는 넉넉한 한도
const WEEK_LIMIT = 200000; // 한 주를 넘기는 넉넉한 한도
const NOTEBOOK = 'notebook'; // 매점 '내 물건'의 첫 물건 (data/shop.json)

type Loose = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Gb = { G: { scene: string; state: Loose }; scenes: Record<string, { act(id: string): void }>; forceIncident(id: string | null): Loose; ensurePlan(): Loose; TT(d: Loose): Record<string, number>; tune: Record<string, number> };
declare global { interface Window { __gb: Gb } }

const save = (page: Page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__gb.G.state.save)) as Loose);
const act = (page: Page, scene: string, id: string, steps = 6) => page.evaluate(([scene, id, steps]) => { window.__gb.scenes[scene as string].act(id as string); window.game!.step(steps as number, false); }, [scene, id, steps]);

/** 새 게임을 열고 난이도를 고른 뒤 첫 영업이 시작될 때까지 간다. */
async function startAt(page: Page, diffKey: string) {
  await openGame(page, QUERY);
  await press(page, 'Enter'); // 새 게임
  expect(await sceneOf(page)).toBe('diff'); // 난이도부터 묻는다
  await press(page, diffKey);
  await press(page, 'Enter');
  await drive(page, { until: 'play', maxSteps: LIMIT, avoidFlag: TUT });
  expect(await sceneOf(page)).toBe('play');
}

test('(a) 난이도를 고르고 하루를 끝내면 정산에 경험치와 급여 내역이 있다', async ({ page }) => {
  const errors = watchErrors(page);
  await startAt(page, 'Digit2'); // 어려움
  expect((await save(page)).diff).toBe('hard');
  await drive(page, { until: 'settle', maxSteps: LIMIT });
  await press(page, 'Enter', 200); // 도장까지 넘긴다
  await press(page, 'Enter', 60);  // 2쪽 '오늘의 성장'
  await page.evaluate(() => window.game!.step(1, true)); // 그 쪽을 실제로 그려 본다
  const r = await page.evaluate(() => { const s = window.__gb.G.state.sum; return { scene: window.__gb.G.scene, page: s.page, pay: s.growth.pay, xp: s.growth.xp, wage: s.wage, hours: s.hours }; });
  expect(r.scene).toBe('settle');
  expect(r.page).toBe(1);
  expect(r.wage).toBeGreaterThan(0);
  expect(r.pay.base).toBeGreaterThan(0); // 기본급은 등급과 무관하게 나온다
  expect(Object.values(r.xp as Record<string, number>).reduce((a, b) => a + b, 0)).toBeGreaterThan(0); // 오늘 쌓은 경험치
  const s = await save(page);
  expect(s.pay.base).toBe(r.pay.base); // 주급에 쌓였다
  expect(Object.values(s.xp as Record<string, number>).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  expectNoErrors(errors);
});

test('(b) 한 주를 끝내면 주급이 지갑에 들어오고, 매점에서 사면 줄며, 새로 고침해도 남는다', async ({ page }) => {
  test.setTimeout(240000);
  const errors = watchErrors(page);
  await startAt(page, 'Digit1'); // 보통
  const r = await drive(page, { until: 'payday', maxSteps: WEEK_LIMIT });
  expect(await sceneOf(page)).toBe('payday');
  expect(r.scenes).not.toContain('title'); // 게임오버·처음으로 돌아가는 일 없이 한 주가 간다
  const pd = await page.evaluate(() => { const p = window.__gb.G.state.payday; return { total: p.total, before: p.before, after: p.after, bonus: p.review.bonus }; });
  expect(pd.total).toBeGreaterThan(0);
  const paid = await save(page);
  expect(paid.wallet).toBe(pd.before + pd.total + pd.bonus); // 주급(과 승진 축하금)이 지갑에
  expect(paid.pay.base).toBe(0); // 쌓아 둔 급여는 비웠다
  await drive(page, { until: 'brief', maxSteps: LIMIT }); // 주말을 지나 다음 주 아침
  const mon = await save(page);
  expect([mon.week, mon.day]).toEqual([2, 1]);
  expect(mon.wallet).toBe(paid.wallet);
  // 매점: 내 물건 → 메모 수첩 → 사기
  await press(page, 'KeyS');
  expect(await sceneOf(page)).toBe('shop');
  await press(page, 'Digit3');
  await act(page, 'shop', 'ge_' + NOTEBOOK);
  await press(page, 'Enter');
  const bought = await save(page);
  expect(bought.owned[NOTEBOOK]).toBe(1);
  expect(bought.wallet).toBeLessThan(mon.wallet);
  // 새로 고침 → 이어하기
  await openGame(page, QUERY);
  await press(page, 'KeyC');
  const back = await save(page);
  expect(back.wallet).toBe(bought.wallet);
  expect(back.owned[NOTEBOOK]).toBe(1);
  expect([back.week, back.day]).toEqual([2, 1]);
  expectNoErrors(errors);
});

test('(c) 사건을 지정하면 수정자가 적용된다: 프라이어가 고장 나면 수리가 끝날 때까지 못 튀긴다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  await press(page, 'Enter'); await press(page, 'Enter'); // 새 게임 → 보통
  await drive(page, { until: 'pick', maxSteps: LIMIT, avoidFlag: TUT });
  await page.evaluate(() => { const g = window.__gb, sv = g.G.state.save; sv.day = 3; sv.today = null; g.ensurePlan(); g.forceIncident('break_fry'); g.G.scene = 'brief'; });
  await press(page, 'Enter'); // 출근
  expect(await sceneOf(page)).toBe('pick');
  await press(page, 'Digit1'); // 성도: 프라이어를 맡지 않는다
  await drive(page, { until: 'play', maxSteps: LIMIT });
  const d = () => page.evaluate(() => { const d = window.__gb.G.state.d; return { modal: !!d.modal, down: d.down ? { ...d.down } : null, fry: d.fry.s, time: d.time, len: d.len, scene: window.__gb.G.scene }; });
  // 사건이 터질 때까지 손대지 않고 돌린다
  await page.evaluate(max => { let k = 0; while (window.__gb.G.scene === 'play' && !window.__gb.G.state.d.modal && k++ < max) window.game!.step(1, false); }, LIMIT);
  const hit = await d();
  expect(hit.modal).toBe(true); // 사건 창이 떴고, 그 동안 영업은 멈춘다
  await page.evaluate(() => window.game!.step(60, false));
  expect((await d()).time).toBe(hit.time);
  await press(page, 'Digit1'); // 첫째 대응
  const broken = await d();
  expect(broken.modal).toBe(false);
  expect(broken.down && broken.down.station).toBe('fry');
  expect(broken.down!.t).toBeGreaterThan(0);
  await press(page, 'KeyS'); // 프라이어를 눌러도
  expect((await d()).fry).toBe('idle'); // 튀겨지지 않는다
  // 수리가 끝나면 다시 쓸 수 있다 (게임오버도 잠금도 없다)
  await page.evaluate(max => { let k = 0; while (window.__gb.G.state.d.down && k++ < max) window.game!.step(1, false); }, LIMIT);
  const fixed = await d();
  expect(fixed.down).toBeNull();
  expect(fixed.scene).toBe('play');
  expect(fixed.time).toBeLessThan(fixed.len); // 영업 안에 고쳐진다
  await press(page, 'KeyS');
  expect((await d()).fry).not.toBe('idle');
  expectNoErrors(errors);
});

test('(d) 어려움에서는 손님 간격이 실제로 짧다', async ({ page }) => {
  const errors = watchErrors(page);
  /** 아무것도 하지 않고 손님 넷이 설 때까지 걸린 영업 시간과, 그날의 간격·인내 값. */
  const measure = async (key: string) => {
    await startAt(page, key);
    return page.evaluate(max => {
      const g = window.__gb, d = g.G.state.d; let k = 0;
      const at: number[] = []; let n = d.spawned;
      while (g.G.scene === 'play' && d.spawned < 4 && k++ < max) { window.game!.step(1, false); if (d.spawned > n) { n = d.spawned; at.push(d.time); } }
      const t = g.TT(d);
      return { at, calm: t.spawnCalm, peak: t.spawnPeak, patCalm: t.patienceCalm, patPeak: t.patiencePeak, base: { calm: g.tune.spawnCalm, peak: g.tune.spawnPeak, patCalm: g.tune.patienceCalm, patPeak: g.tune.patiencePeak }, diff: d.diff };
    }, LIMIT);
  };
  const normal = await measure('Digit1');
  await page.evaluate(() => localStorage.clear());
  const hard = await measure('Digit2');
  expect(normal.diff).toBe('normal'); expect(hard.diff).toBe('hard');
  // 보통은 data/config.json 의 값 그대로
  expect([normal.calm, normal.peak, normal.patCalm, normal.patPeak]).toEqual([normal.base.calm, normal.base.peak, normal.base.patCalm, normal.base.patPeak]);
  // 어려움은 간격도 인내도 짧다
  expect(hard.calm).toBeLessThan(normal.calm);
  expect(hard.peak).toBeLessThan(normal.peak);
  expect(hard.patCalm).toBeLessThan(normal.patCalm);
  // 실제로 선 시각: 넷째 손님이 더 일찍 온다
  expect(normal.at.length).toBe(4); expect(hard.at.length).toBe(4);
  expect(hard.at[3]).toBeLessThan(normal.at[3]);
  expectNoErrors(errors);
});

test('(e) v4 저장을 넣고 열면 v5, v6 을 거쳐 지금 판으로 이어진다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  // v4 가 쓰던 모양: 성장 필드가 없다
  const zero = { seongdo: 0, minjun: 0, gwangsik: 0, gwancheol: 0, daeheon: 0, taebeom: 0 };
  const old = { v: 4, name: '감자', week: 3, day: 2, aff: { ...zero, seongdo: 42.5 }, count: { ...zero, seongdo: 7 }, seen: { ...zero, seongdo: 3 }, dates: {}, flags: { tut_done: true }, grades: ['A', 'S'], sales: 123400, total: 987600, stamina: 3, daily: {}, before: {}, weekend: {} };
  const ids = await page.evaluate(() => Object.keys(window.__gb.G.state.save?.aff || {}));
  if (ids.length) expect(Object.keys(zero).sort()).toEqual([...ids].sort()); // 크루 이름이 바뀌면 여기서 알려 준다
  const savedAt = 1700000000000;
  const env = JSON.stringify({ v: 4, slot: 1, savedAt, checksum: checksumOf(4, 1, savedAt, old), data: old });
  await page.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v); }, [slotKey(1), env]);
  await openGame(page, QUERY);
  await press(page, 'KeyC'); // 이어하기
  const s = await save(page);
  expect(s.v).toBe(SCHEMA_V);
  expect(SCHEMA_V).toBe(7);
  // v7: 옛 문턱(8·20·36, 답 44)의 42.5 는 호감(36)과 답(44) 사이의 6.5/8 자리 → 새 문턱(140, 160)의 같은 자리 156 (정수로 내린다). 축의 합도 같다, 연인 없음 (relationships.md 4.3)
  const b = s.bond.seongdo;
  expect(s.aff.seongdo).toBe(156);
  expect(b.trust + b.close + b.heart).toBe(156);
  expect([s.partner, s.route.seongdo, s.flags.v6_migrated]).toEqual([null, 'none', true]);
  expect([s.name, s.week, s.day, s.sales, s.total, s.stamina]).toEqual(['감자', 3, 2, 123400, 987600, 3]); // 기존 값은 그대로
  expect(s.diff).toBe('normal'); // 기존 저장은 보통으로 이어진다
  expect(s.wallet).toBeGreaterThan(0); // 지금까지 일한 만큼의 지갑
  expect(s.rank).toBeGreaterThanOrEqual(1);
  // 멈추지 않고 그날 영업까지 간다
  const r = await drive(page, { until: 'play', maxSteps: LIMIT });
  expect(await sceneOf(page)).toBe('play');
  expect(r.scenes).toContain('brief');
  expectNoErrors(errors);
});

test('(f) 마감 후 회식을 고르면 회식 장면이 열리고, 끝까지 가면 하루가 닫힌다 (4단계 회귀: 지역 변수가 arc 모듈을 가리던 오류)', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  await press(page, 'Enter'); await press(page, 'Enter'); // 새 게임 → 보통
  await drive(page, { until: 'pick', maxSteps: LIMIT, avoidFlag: TUT });
  await page.evaluate(() => { const g = window.__gb, sv = g.G.state.save; sv.week = 2; sv.day = 3; sv.today = null; g.ensurePlan(); g.forceIncident('hoesik'); g.G.scene = 'brief'; });
  await press(page, 'Enter'); // 출근
  await drive(page, { until: 'after', maxSteps: LIMIT * 2 });
  expect(await sceneOf(page)).toBe('after');
  expect(await page.evaluate(() => window.__gb.G.state.after.hoesik)).toBe('hoesik'); // 회식 칸이 있다
  await press(page, 'Digit1'); // 회식
  expect(await sceneOf(page)).toBe('event');
  expect(await page.evaluate(() => window.__gb.G.state.vn.id)).toBe('inc_hoesik');
  expectNoErrors(errors);
  const end = await page.evaluate(max => { // 회식 장면을 끝까지 넘긴다 (선택지는 첫째)
    const g = window.game!, G = window.__gb.G; let k = 0;
    while (g.scene === 'event' && k++ < max) { const vn = G.state.vn, node = vn.nodes[vn.i]; g.press(node && node.c ? 'Digit1' : 'Space'); g.step(6, false); }
    return g.scene;
  }, LIMIT);
  expect(end).not.toBe('event'); // 하루가 닫히고 다음 화면으로 갔다
  expect((await save(page)).inc.count.hoesik).toBe(1);
  expectNoErrors(errors);
});
