// 연애 길의 되풀이 장면: 보류한 고백에 다시 답하기, 기념일 회차, 사귀는 중의 고백 다시보기.
// 2026-12-13 외부 검수에서 나온 문제를 고정한다: "같은 대화 반복 금지"가 작성자가 일부러 다시 여는 장면(답·기념일)까지 막았다.
import { expect, test } from '@playwright/test';
import { expectNoErrors, openGame, watchErrors, SEED } from './helpers';

const QUERY = `manual=1&seed=${SEED}&debug=1`;
const CREW = 'seongdo';
/** 성도의 답 문을 넉넉히 넘는 축 (data/bonds.json gate.seongdo: trust>=26, close>=10, heart>=8, flag:sd_val). */
const AXES = { trust: 30, close: 30, heart: 30, strain: 0 };

type Sv = { week: number; day: number; aff: Record<string, number>; seen: Record<string, number>; seenAt: Record<string, number>; arcSeen: Record<string, number>; bond: Record<string, Record<string, number>>; flags: Record<string, unknown>; route: Record<string, string>; partner: string | null; partnerSince: number | null };
type Gb = { G: { scene: string; state: { save: Sv; vn: { nodes: { c?: unknown[] }[]; i: number } } }; CONFIG: { tune: Record<string, number> }; tune: Record<string, number>; newSave(n: string, s: number): Sv; arc: { pickArc(c: string, s: string): { id: string } | null; finishScene(id: string, kind: 'arc', keys: string[]): void; setRoute(c: string, to: string): unknown }; p5: { noteScene(id: string, o: string | null): void; memClear(): void; openMemories(f: string): void }; scenes: Record<string, { act(i: string): void }> };

test('보류한 고백은 holdDays 뒤에 다시 답할 수 있고, 기념일은 회차마다 돌아온다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  const r = await page.evaluate(({ crew, axes }) => {
    const gb = (window as unknown as { __gb: Gb }).__gb, t = gb.tune;
    const sv = gb.newSave('감자', 7);
    sv.week = 6; sv.day = 1; sv.flags.tut_done = true; sv.flags.sd_val = true; sv.aff[crew] = 300; // sd_val: 가치관 장면까지 본 사이
    gb.G.state.save = sv;
    const today = () => sv.week * t.weekDays + sv.day; // 날짜 차이만 쓴다 (기준점은 상관없다)
    const skip = (days: number) => { sv.week += Math.ceil(days / t.weekDays); };
    const idOf = (slot: string) => { const e = gb.arc.pickArc(crew, slot); return e ? e.id : null; };
    Object.assign(sv.bond[crew], axes);
    sv.seen[crew] = 9; sv.seenAt[crew + '9'] = -100;
    const out: Record<string, unknown> = { holdDays: t.holdDays, every: t.anniversaryEvery, d0: today() };
    out.first = idOf('card');
    // 답 장면을 한 번 보고 보류했다
    sv.arcSeen[crew + '_ans'] = 1; gb.arc.setRoute(crew, 'held');
    out.heldNow = idOf('card');
    skip(t.holdDays);
    out.heldLater = idOf('card');
    // 두 번째 답에서 사귀기로 했다
    sv.arcSeen[crew + '_ans'] = 2; gb.arc.setRoute(crew, 'dating');
    out.datingAns = idOf('card');
    out.annivEarly = idOf('after') === crew + '_anniv';
    const seenAnniv = () => gb.arc.finishScene(crew + '_anniv', 'arc', []); // 본 날까지 적힌다
    const anniv: boolean[] = [];
    for (let n = 0; n < 6; n++) { // 여섯 번의 기념일: 판 수(vary)를 넘겨도 회차마다 다시 온다
      skip(t.anniversaryEvery);
      let hit = false;
      for (let k = 0; k < 40 && !hit; k++) { const id = idOf('after'); if (!id) break; if (id === crew + '_anniv') hit = true; else sv.arcSeen[id] = (sv.arcSeen[id] || 0) + 1; }
      anniv.push(hit); seenAnniv();
      if (idOf('after') === crew + '_anniv') anniv.push(false); // 같은 회차에 두 번은 아니다
    }
    out.anniv = anniv;
    return out;
  }, { crew: CREW, axes: AXES });
  expect(r.first).toBe(CREW + '_ans');
  expect(r.heldNow, '보류 직후에는 답 장면이 닫힌다').not.toBe(CREW + '_ans');
  expect(r.heldLater, `보류 ${r.holdDays}일 뒤에는 다시 답할 수 있다`).toBe(CREW + '_ans');
  expect(r.datingAns, '사귀기 시작하면 답 장면은 닫힌다').not.toBe(CREW + '_ans');
  expect(r.annivEarly).toBe(false);
  expect(r.anniv).toEqual([true, true, true, true, true, true]);
  expectNoErrors(errors);
});

test('사귀는 중에 고백 장면을 다시 봐도 선택지가 그때처럼 다 나온다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  const count = async (dating: boolean) => page.evaluate(({ crew, axes, dating }) => {
    const gb = (window as unknown as { __gb: Gb }).__gb;
    gb.p5.memClear();
    const sv = gb.newSave('감자', 7);
    sv.week = 6; sv.flags.tut_done = true; sv.aff[crew] = 300; Object.assign(sv.bond[crew], axes);
    sv.seen[crew] = 9; sv.seenAt[crew + '9'] = -100;
    gb.G.state.save = sv; gb.G.scene = 'me';
    if (dating) gb.arc.setRoute(crew, 'dating');
    gb.p5.noteScene(crew + '_ans', crew);
    gb.p5.openMemories('me'); window.game!.step(30, true);
    gb.scenes.memories.act('m:' + crew + '_ans'); window.game!.step(4, true);
    let k = 0, max = 0;
    while (gb.G.scene === 'event' && k++ < 3000) {
      const v = gb.G.state.vn, n = v.nodes[v.i];
      if (n && n.c) { max = Math.max(max, n.c.length); window.game!.press('Digit1'); } else window.game!.press('Space');
      window.game!.step(10, false);
    }
    return { max, route: sv.route[crew], partner: sv.partner };
  }, { crew: CREW, axes: AXES, dating });
  const single = await count(false), dating = await count(true);
  expect(single.max).toBeGreaterThanOrEqual(3); // 사귄다, 보류, 친구
  expect(dating.max, '사귀는 중의 다시보기도 같은 선택지').toBe(single.max);
  expect(dating.route).toBe('dating'); // 다시보기는 저장을 건드리지 않는다
  expect(dating.partner).toBe(CREW);
  expectNoErrors(errors);
});
