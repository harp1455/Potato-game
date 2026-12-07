// 5단계: 추억(갤러리·다시보기), 대화 기록, 뒤로 가기, v6 안내 장면, 새 화면의 탭 영역 크기.
// 다시보기는 읽기 전용이어야 한다: 선택지를 골라 끝까지 봐도 저장 객체(같은 객체 그대로), 호감도·축·표시·기억, 저장소가 바뀌지 않는다.
// 점검용 창구(?debug=1 의 __gb)로 장면을 열고 상태를 읽는다. 시간은 step() 으로만 흐른다.
import { expect, test, type Page } from '@playwright/test';
import { expectNoErrors, openGame, press, sceneOf, watchErrors, SEED } from './helpers';

const QUERY = `manual=1&seed=${SEED}&debug=1`;
type Gb = { G: { scene: string; state: { save: Record<string, unknown>; vn: { nodes: { c?: unknown[] }[]; i: number; id: string } }; zoneRects: Record<string, number[]> }; [k: string]: unknown };
const draw = (page: Page, n = 2) => page.evaluate(n => window.game!.step(n, true), n);

/** 새 저장(4주차, 모두 호감 40)을 지금 판으로 놓고, 장면 keys 를 이 기기에서 본 것으로 남긴다. */
async function setup(page: Page, keys: string[]) {
  await page.evaluate(keys => {
    const gb = (window as unknown as { __gb: Gb & { newSave(n: string, s: number): Record<string, unknown>; p5: { noteScene(id: string, o: string | null): void; memClear(): void } } }).__gb;
    gb.p5.memClear();
    const sv = gb.newSave('감자', 7) as Record<string, unknown> & { aff: Record<string, number>; flags: Record<string, unknown>; week: number };
    sv.week = 4; for (const c of Object.keys(sv.aff)) sv.aff[c] = 40; sv.flags.tut_done = true;
    gb.G.state.save = sv; gb.G.scene = 'me';
    for (const k of keys) { const [id, owner] = k.split('@'); gb.p5.noteScene(id, owner || null); }
  }, keys);
}
/** 대화를 끝까지 넘긴다: 선택지면 pick 번째(없으면 첫째)를 고른다. 대화 장면을 벗어나면 멈춘다. */
async function playThrough(page: Page, pick = 0) {
  return page.evaluate(pick => {
    const gb = (window as unknown as { __gb: Gb }).__gb; let k = 0, choices = 0;
    while (gb.G.scene === 'event' && k++ < 3000) {
      const v = gb.G.state.vn, n = v.nodes[v.i];
      if (n && n.c) { window.game!.press('Digit' + (Math.min(pick, n.c.length - 1) + 1)); choices++; } else window.game!.press('Space');
      window.game!.step(10, false);
    }
    return choices;
  }, pick);
}

test('다시보기는 읽기 전용이다: 선택지를 골라 끝까지 봐도 저장·호감·축·표시·기억·저장소가 그대로', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  await setup(page, ['seongdo_ans@seongdo', 'seongdo1@seongdo']);
  for (const [key, pick] of [['seongdo_ans', 0], ['seongdo_ans', 2], ['seongdo1', 1]] as [string, number][]) {
    const before = await page.evaluate(() => { const gb = (window as unknown as { __gb: Gb & { keep?: unknown } }).__gb; gb.keep = gb.G.state.save; return { save: JSON.stringify(gb.G.state.save), store: JSON.stringify(Object.entries(localStorage).filter(([k]) => k !== 'golden-bun/memories').sort()) }; });
    await page.evaluate(() => (window as unknown as { __gb: { p5: { openMemories(f: string): void } } }).__gb.p5.openMemories('me'));
    await draw(page, 30);
    expect(await sceneOf(page)).toBe('memories');
    const id = 'm:' + key;
    if (key === 'seongdo1') expect(await page.evaluate(id => !!(window as unknown as { __gb: Gb }).__gb.G.zoneRects[id], id), `열린 칸 ${id}`).toBe(true); // 목록 맨 위 칸 (연애 길 칸은 넘겨야 보인다: act 로 바로 누른다)
    await page.evaluate(id => (window as unknown as { __gb: Gb & { scenes: Record<string, { act(i: string): void }> } }).__gb.scenes.memories.act(id), id);
    await draw(page, 4);
    expect(await sceneOf(page)).toBe('event');
    expect(await page.evaluate(() => (window as unknown as { __gb: { p5: { REPLAY: { on: boolean } } } }).__gb.p5.REPLAY.on)).toBe(true);
    const chosen = await playThrough(page, pick);
    expect(chosen, `${key}: 선택지를 실제로 골랐다`).toBeGreaterThan(0);
    expect(await sceneOf(page)).toBe('memories'); // 끝나면 추억으로 돌아온다
    const after = await page.evaluate(() => { const gb = (window as unknown as { __gb: Gb & { keep?: unknown } }).__gb; return { same: gb.keep === gb.G.state.save, save: JSON.stringify(gb.G.state.save), store: JSON.stringify(Object.entries(localStorage).filter(([k]) => k !== 'golden-bun/memories').sort()), on: (gb as unknown as { p5: { REPLAY: { on: boolean } } }).p5.REPLAY.on }; });
    expect(after.same).toBe(true);
    expect(after.save).toBe(before.save);
    expect(after.store).toBe(before.store);
    expect(after.on).toBe(false);
    await press(page, 'Escape');
    expect(await sceneOf(page)).toBe('me');
  }
  expectNoErrors(errors);
});

test('안 본 장면은 잠긴 칸이라 눌리지 않고, 다시보기 중에도 해금 기록은 늘지 않는다. 나가기로 바로 끝낼 수 있다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  await setup(page, ['seongdo1@seongdo']);
  await page.evaluate(() => (window as unknown as { __gb: { p5: { memSetReview(on: boolean): void } } }).__gb.p5.memSetReview(false)); // 출시 전 검수 모드를 끄고 잠긴 칸을 본다
  await page.evaluate(() => (window as unknown as { __gb: { p5: { openMemories(f: string): void } } }).__gb.p5.openMemories('me'));
  await draw(page, 30);
  const z = await page.evaluate(() => (window as unknown as { __gb: Gb }).__gb.G.zoneRects);
  expect(z['m:seongdo1']).toBeTruthy();
  expect(z['m:seongdo2']).toBeUndefined();
  const size0 = await page.evaluate(() => (window as unknown as { __gb: { p5: { memSize(): number } } }).__gb.p5.memSize());
  await page.evaluate(() => (window as unknown as { __gb: Gb & { scenes: Record<string, { act(i: string): void }> } }).__gb.scenes.memories.act('m:seongdo1'));
  await draw(page, 30);
  expect(await sceneOf(page)).toBe('event');
  await press(page, 'Escape'); // 뒤로 가기 = 나가기
  expect(await sceneOf(page)).toBe('memories');
  expect(await page.evaluate(() => (window as unknown as { __gb: { p5: { memSize(): number } } }).__gb.p5.memSize())).toBe(size0);
  // 탭: 다른 크루, 함께
  await press(page, 'ArrowRight'); await draw(page, 10);
  expect(await page.evaluate(() => (window as unknown as { __gb: { p5: { memUI: { tab: number } } } }).__gb.p5.memUI.tab)).toBe(1);
  await press(page, 'Digit7'); await draw(page, 10);
  expect(await page.evaluate(() => (window as unknown as { __gb: { p5: { memUI: { tab: number } } } }).__gb.p5.memUI.tab)).toBe(6);
  expectNoErrors(errors);
});

test('보통으로 본 장면은 이 기기의 추억에 남는다 (슬롯과 따로)', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  await setup(page, []);
  await page.evaluate(() => { const gb = (window as unknown as { __gb: Gb & { STORY: { events: Record<string, unknown[]> }; arc: { startVN(e: unknown, o: string, d: () => void): void } } }).__gb; gb.arc.startVN(gb.STORY.events.minjun[0], 'minjun', () => { gb.G.scene = 'me'; }); });
  await playThrough(page);
  expect(await page.evaluate(() => (window as unknown as { __gb: { p5: { memHas(k: string): boolean } } }).__gb.p5.memHas('minjun1'))).toBe(true);
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem('golden-bun/memories')))!).seen).toContain('minjun1');
  expectNoErrors(errors);
});

test('대화 기록: 기록 버튼·L 키·휠로 열고, 대사·장면 경계·고른 답이 쌓이며, 닫으면 대화 진행(줄·글자·선택·호감)이 그대로다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  await setup(page, []);
  await page.evaluate(() => { const gb = (window as unknown as { __gb: Gb & { STORY: { events: Record<string, unknown[]> }; arc: { startVN(e: unknown, o: string, d: () => void): void } } }).__gb; gb.arc.startVN(gb.STORY.events.seongdo[0], 'seongdo', () => { gb.G.scene = 'me'; }); });
  await draw(page, 30);
  // 첫 선택지까지 넘기고 하나 고른다
  await page.evaluate(() => { const gb = (window as unknown as { __gb: Gb }).__gb; let k = 0; while (k++ < 400) { const v = gb.G.state.vn, n = v.nodes[v.i]; if (n && n.c) { window.game!.press('Digit1'); window.game!.step(60, false); break; } window.game!.press('Space'); window.game!.step(8, false); } });
  await draw(page, 4);
  const kinds = await page.evaluate(() => (window as unknown as { __gb: { p5: { vnLog: { lines(): { kind: string }[] } } } }).__gb.p5.vnLog.lines().map(l => l.kind));
  expect(kinds).toContain('scene'); expect(kinds).toContain('line'); expect(kinds).toContain('pick');
  const before = await page.evaluate(() => JSON.stringify(((v: Record<string, unknown>) => ({ i: v.i, chars: v.chars, id: v.id, gain: v.gain, nodes: v.nodes, skip: v.skip, shown: v.shown, face: v.face }))((window as unknown as { __gb: { G: { state: { vn: Record<string, unknown> } } } }).__gb.G.state.vn)));
  await press(page, 'KeyL'); await draw(page, 10);
  expect(await sceneOf(page)).toBe('backlog');
  await press(page, 'ArrowUp'); await draw(page, 10);
  await press(page, 'Escape'); await draw(page, 4);
  expect(await sceneOf(page)).toBe('event');
  const after = await page.evaluate(() => JSON.stringify(((v: Record<string, unknown>) => ({ i: v.i, chars: v.chars, id: v.id, gain: v.gain, nodes: v.nodes, skip: v.skip, shown: v.shown, face: v.face }))((window as unknown as { __gb: { G: { state: { vn: Record<string, unknown> } } } }).__gb.G.state.vn)));
  expect(after).toBe(before);
  // 기록 버튼 (탭)
  const r = await page.evaluate(() => (window as unknown as { __gb: Gb }).__gb.G.zoneRects.log);
  expect(r).toBeTruthy();
  expect(Math.min(r[2], r[3])).toBeGreaterThanOrEqual(84);
  await page.evaluate(() => (window as unknown as { __gb: Gb & { scenes: Record<string, { act(i: string): void }> } }).__gb.scenes.event.act('log'));
  await draw(page, 4);
  expect(await sceneOf(page)).toBe('backlog');
  await press(page, 'Escape'); await draw(page, 4);
  // 휠을 위로
  const box = await page.evaluate(() => (window as unknown as { __gb: { stageRect(): { x: number; y: number; w: number; h: number } } }).__gb.stageRect());
  await page.mouse.move(box.x + box.w / 2, box.y + box.h / 2);
  await page.mouse.wheel(0, -200); await draw(page, 2);
  expect(await sceneOf(page)).toBe('backlog');
  expectNoErrors(errors);
});

test('새 화면의 누름 영역은 손가락 크기(84 이상)이고, 뒤로 가기는 한곳(goBack)에서 처리된다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  await setup(page, ['seongdo1@seongdo', 'seongdo_d1@seongdo', 'ens_kube_night']);
  const small = async (where: string, top: number, bottom: number) => {
    const z = await page.evaluate(() => (window as unknown as { __gb: Gb }).__gb.G.zoneRects);
    const bad = Object.entries(z).filter(([, r]) => r[1] > top + 1 && r[1] + r[3] < bottom - 1 && Math.min(r[2], r[3]) < 84).map(([k, r]) => `${k} ${r.map(Math.round).join(',')}`);
    expect(bad, where).toEqual([]);
  };
  await page.evaluate(() => (window as unknown as { __gb: { p5: { openMemories(f: string): void } } }).__gb.p5.openMemories('me'));
  await draw(page, 30);
  await small('추억', 400, 1168);
  await page.evaluate(() => { const gb = (window as unknown as { __gb: Gb & { STORY: { events: Record<string, unknown[]> }; arc: { startVN(e: unknown, o: string, d: () => void): void } } }).__gb; gb.arc.startVN(gb.STORY.events.seongdo[0], 'seongdo', () => { gb.G.scene = 'me'; }); });
  await draw(page, 30); await press(page, 'KeyL'); await draw(page, 20);
  await small('대화 기록', 176, 1060);
  await press(page, 'Escape');
  await page.evaluate(() => { (window as unknown as { __gb: Gb }).__gb.G.scene = 'title'; });
  await press(page, 'KeyO'); await draw(page, 30);
  await small('설정', 140, 1164);
  expect(await page.evaluate(() => (window as unknown as { __gb: Gb & { goBack(): boolean } }).__gb.goBack())).toBe(true);
  await draw(page, 2);
  expect(await sceneOf(page)).toBe('title');
  expect(await page.evaluate(() => (window as unknown as { __gb: Gb & { goBack(): boolean } }).__gb.goBack())).toBe(false); // 시작 화면 첫 화면: 갈 곳이 없다
  expectNoErrors(errors);
});

test('v5 저장을 처음 이어 하면 새 관계 표시를 안내하는 짧은 장면이 한 번 나온다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  await setup(page, []);
  await page.evaluate(() => { const gb = (window as unknown as { __gb: Gb & { goMorning(): void } }).__gb; const f = gb.G.state.save.flags as Record<string, unknown>; f.v6_migrated = true; f.v5_hello = true; (gb.G.state.save as Record<string, unknown>).day = 2; gb.goMorning(); });
  await draw(page, 10);
  expect(await sceneOf(page)).toBe('event');
  expect(await page.evaluate(() => (window as unknown as { __gb: Gb }).__gb.G.state.vn.id)).toBe('v6_hello');
  await playThrough(page);
  expect(await page.evaluate(() => ((window as unknown as { __gb: Gb }).__gb.G.state.save.flags as Record<string, unknown>).v6_hello)).toBe(true);
  expectNoErrors(errors);
});

test('출시 전 검수 모드: 안 본 장면도 열려 있고 다시 볼 수 있다. 본 수는 늘지 않는다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  await setup(page, ['seongdo1@seongdo']);
  await page.evaluate(() => (window as unknown as { __gb: { p5: { memSetReview(on: boolean): void; openMemories(f: string): void } } }).__gb.p5.memSetReview(true));
  await page.evaluate(() => (window as unknown as { __gb: { p5: { openMemories(f: string): void } } }).__gb.p5.openMemories('me'));
  await draw(page, 30);
  const z = await page.evaluate(() => (window as unknown as { __gb: Gb }).__gb.G.zoneRects);
  expect(z['m:seongdo2']).toBeTruthy();
  const size0 = await page.evaluate(() => (window as unknown as { __gb: { p5: { memSize(): number } } }).__gb.p5.memSize());
  await page.evaluate(() => (window as unknown as { __gb: Gb & { scenes: Record<string, { act(i: string): void }> } }).__gb.scenes.memories.act('m:seongdo2'));
  await draw(page, 30);
  expect(await sceneOf(page)).toBe('event');
  await press(page, 'Escape');
  expect(await sceneOf(page)).toBe('memories');
  expect(await page.evaluate(() => (window as unknown as { __gb: { p5: { memSize(): number } } }).__gb.p5.memSize())).toBe(size0);
  expectNoErrors(errors);
});
