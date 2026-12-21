// v0.5.0 공개 전 검수(2026-12-21)에서 나온 두 문제를 고정한다.
// 1. 광식의 택시비 장면(gwangsik_q)이 한 번뿐이라, 택시비를 받고 거절 기록이 없는 플레이어는 답 장면 문이 영영 안 열렸다.
// 2. 같은 슬롯을 두 탭에서 열면, 이전 탭의 자동 저장이 다른 탭의 새 진행을 본 판과 백업에서 모두 밀어냈다.
import { expect, test, type Page } from '@playwright/test';
import { expectNoErrors, openGame, watchErrors, SEED } from './helpers';

const QUERY = `manual=1&seed=${SEED}&debug=1`;
const GAP = 6; // gwangsik_q 의 gapDays (민준 minjun_q 와 같은 간격)
const REFUSALS = ['gs_refuse', 'gs_cant', 'gs_wait', 'gs_light', 'gs_refuse2']; // data/bonds.json gate.gwangsik 의 거절 기록

type Sv = { name: string; week: number; day: number; aff: Record<string, number>; seen: Record<string, number>; seenAt: Record<string, number>; arcSeen: Record<string, number>; bond: Record<string, Record<string, number>>; flags: Record<string, unknown> };
type Gb = {
  G: { state: { save: Sv } }; tune: Record<string, number>; newSave(n: string, s: number): Sv;
  arc: { sceneOk(e: unknown, owner: string): boolean }; STORY: { arc: Record<string, { id: string }[]> };
  persist(): { ok: boolean; reason?: string }; loadSave(slot?: number): Sv | null; useSlot(slot: number): void; wipeSave(slot?: number): unknown; saveStale(): boolean;
};

test('광식 택시비 장면: 받은 뒤에도 6근무일마다 다시 오고, 거절 기록이 생기면 멈춘다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  const r = await page.evaluate(({ gap, refusals }) => {
    const gb = (window as unknown as { __gb: Gb }).__gb, wd = gb.tune.weekDays;
    const q = gb.STORY.arc.gwangsik.find(e => e.id === 'gwangsik_q')!;
    const at = (sv: Sv, total: number) => { sv.week = Math.floor((total - 1) / wd) + 1; sv.day = ((total - 1) % wd) + 1; };
    // 검수 재현과 같은 축: 호감 261, 신뢰 115, 친밀 50. 이야기 9 는 오래전에 봤고, 거절 기록만 없다 (답 문 = 막힘)
    const fresh = (seenQ: number | null) => {
      const sv = gb.newSave('신입', 11);
      sv.flags.tut_done = true; sv.seen.gwangsik = 9; sv.seenAt.gwangsik9 = 1; sv.aff.gwangsik = 261;
      Object.assign(sv.bond.gwangsik, { trust: 115, close: 50, heart: 96, strain: 0 });
      if (seenQ !== null) { sv.seenAt.gwangsik_q = seenQ; sv.arcSeen.gwangsik_q = 1; } // 19일차에 택시비를 받은 저장
      gb.G.state.save = sv; return sv;
    };
    const ok = () => gb.arc.sceneOk(q, 'gwangsik');
    const out: Record<string, unknown> = {};
    at(fresh(null), 19); out.first = ok();
    const sv = fresh(19);
    at(sv, 19 + gap - 1); out.tooSoon = ok();
    at(sv, 19 + gap); out.again = ok();
    at(sv, 19 + gap * 10); out.later = ok();
    out.withFlag = refusals.map((f: string) => { const s = fresh(19); s.flags[f] = true; at(s, 19 + gap * 3); return ok(); });
    return out;
  }, { gap: GAP, refusals: REFUSALS });
  expect(r.first, '처음에는 나온다').toBe(true);
  expect(r.tooSoon, '본 날부터 간격 안에는 안 나온다').toBe(false);
  expect(r.again, `${GAP}근무일 뒤에 다시 나온다 (택시비를 받은 옛 저장)`).toBe(true);
  expect(r.later, '기록이 없으면 계속 기회가 있다').toBe(true);
  expect(r.withFlag, '거절 기록이 하나라도 있으면 다시 나오지 않는다').toEqual(REFUSALS.map(() => false));
  expectNoErrors(errors);
});

/** 그 탭에서 슬롯 1 을 이어 연다 (시작 화면의 이어하기와 같은 순서: 읽고 → 슬롯을 정하고 → 판을 바꾼다). */
function resume(page: Page) {
  return page.evaluate(() => { const gb = (window as unknown as { __gb: Gb }).__gb; const s = gb.loadSave(1)!; gb.useSlot(1); gb.G.state.save = s; return s.day; });
}
/** 그 탭의 판을 day 일로 옮겨 저장한다. */
function playTo(page: Page, day: number) {
  return page.evaluate(d => { const gb = (window as unknown as { __gb: Gb }).__gb; gb.G.state.save.day = d; return gb.persist(); }, day);
}
const diskDay = (page: Page) => page.evaluate(() => { const gb = (window as unknown as { __gb: Gb }).__gb; const r = JSON.parse(localStorage.getItem('golden-bun/slot/1')!); const b = JSON.parse(localStorage.getItem('golden-bun/slot/1.bak') || 'null'); void gb; return { main: r.data.day as number, bak: b ? (b.data.day as number) : null }; });

test('두 탭: 이전 탭의 자동 저장이 다른 탭의 새 진행을 덮지 않는다', async ({ browser }) => {
  const ctx = await browser.newContext(), a = await ctx.newPage(), b = await ctx.newPage(), errA = watchErrors(a), errB = watchErrors(b);
  await openGame(a, QUERY);
  await a.evaluate(() => { localStorage.clear(); const gb = (window as unknown as { __gb: Gb }).__gb; gb.useSlot(1); gb.wipeSave(1); const sv = gb.newSave('신입', 11); sv.flags.tut_done = true; gb.G.state.save = sv; return gb.persist(); });
  await openGame(b, QUERY);
  expect(await resume(a)).toBe(1);
  expect(await resume(b)).toBe(1); // 1일차 저장을 두 탭에서 연다

  expect((await playTo(a, 4)).ok).toBe(true); // A 가 4일차까지
  await b.waitForFunction(() => (window as unknown as { __gb: Gb }).__gb.saveStale()); // B 는 다른 탭의 저장 알림으로 바로 멈춘다
  const w1 = await playTo(b, 2), w2 = await playTo(b, 3); // B 가 첫날·둘째 날을 마쳐 저장을 시도한다
  expect(w1).toMatchObject({ ok: false, reason: 'conflict' });
  expect(w2).toMatchObject({ ok: false, reason: 'conflict' });
  expect(await diskDay(a)).toEqual({ main: 4, bak: 1 }); // 본 판은 A 의 4일차, 백업도 밀리지 않았다

  const c = await ctx.newPage();
  await openGame(c, QUERY);
  expect(await c.evaluate(() => (window as unknown as { __gb: Gb }).__gb.loadSave()!.day), '새 탭의 이어하기는 최신 진행').toBe(4);

  // B 를 다시 열면(이어하기·새로고침) 최신 판에서 이어 저장할 수 있다
  expect(await resume(b)).toBe(4);
  expect((await playTo(b, 5)).ok).toBe(true);
  expect(await diskDay(b)).toEqual({ main: 5, bak: 4 });
  // 이번엔 A 가 이전 탭이다: 알림을 못 받았어도(이벤트 없이) 쓰기 직전 대조에서 멈춘다
  expect(await a.evaluate(() => { const gb = (window as unknown as { __gb: Gb }).__gb; gb.G.state.save.day = 6; return gb.persist(); })).toMatchObject({ ok: false, reason: 'conflict' });
  expect((await diskDay(a)).main).toBe(5);
  expectNoErrors(errA); expectNoErrors(errB);
  await ctx.close();
});

test('한 탭: 새 게임과 이어 저장은 그대로 된다 (부딪힘으로 잘못 멈추지 않는다)', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  const r = await page.evaluate(() => {
    localStorage.clear();
    const gb = (window as unknown as { __gb: Gb }).__gb, out: unknown[] = [];
    // 새 게임: 슬롯을 정하고 비운 뒤 첫 저장
    gb.useSlot(1); gb.wipeSave(1); gb.G.state.save = gb.newSave('신입', 11); gb.G.state.save.flags.tut_done = true;
    for (let d = 1; d <= 4; d++) { gb.G.state.save.day = d; out.push(gb.persist().ok); }
    // 이미 저장이 있는 슬롯에 새 게임 (덮어쓰기 확인을 거친 뒤)
    gb.useSlot(1); gb.wipeSave(1); gb.G.state.save = gb.newSave('둘째', 12); gb.G.state.save.flags.tut_done = true;
    out.push(gb.persist().ok);
    return { out, stale: gb.saveStale() };
  });
  expect(r.out).toEqual([true, true, true, true, true]);
  expect(r.stale).toBe(false);
  expectNoErrors(errors);
});

test('PC 단축키: M 은 음소거로만 쓰고, 파트너 선택의 내 정보는 E 로 열린다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  const r = await page.evaluate(() => {
    const gb = (window as unknown as { __gb: Gb & { G: { scene: string } } }).__gb;
    const sv = gb.newSave('신입', 11); sv.flags.tut_done = true; gb.G.state.save = sv; gb.G.scene = 'pick';
    window.game!.step(4, true);
    window.game!.press('KeyM'); window.game!.step(4, true);
    const afterM = gb.G.scene;
    window.game!.press('KeyE'); window.game!.step(4, true);
    return { afterM, afterE: gb.G.scene };
  });
  expect(r.afterM, 'M 은 장면을 바꾸지 않는다 (음소거)').toBe('pick');
  expect(r.afterE).toBe('me');
  expectNoErrors(errors);
});
