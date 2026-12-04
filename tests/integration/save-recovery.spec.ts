// 저장 복구 (5단계 QA): 깨진 저장, 직전 판 백업(.bak)으로 복구, 내보내기 → 가져오기 왕복, 저장 도중 끊김, 저장소 꽉 참.
// 실제 게임(dist-single)을 열고 실제 흐름으로 저장을 만든 뒤 localStorage 를 손대서 다시 연다. 게임 코드는 건드리지 않는다.
// 캔버스라 화면 글자를 읽을 수 없어서, 그린 글자(fillText)를 모아 안내가 실제로 그려졌는지 본다.
import { expect, test, type Page } from '@playwright/test';
import { GAME_URL, SEED, expectNoErrors, sceneOf, watchErrors } from './helpers';

const SLOT1 = 'golden-bun/slot/1', BAK1 = 'golden-bun/slot/1.bak', SLOT2 = 'golden-bun/slot/2';
type Env = { v: number; slot: number; savedAt: number; checksum: string; data: { week: number; day: number; name: string; aff: Record<string, number>; wallet: number } };

/** 그린 글자를 모으고, 클립보드를 메모리로 바꾸고, 저장소 꽉 참을 켤 수 있게 하는 시험 준비 (페이지가 열리기 전에). */
async function instrument(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __texts: string[]; __clip: string; __quota: boolean };
    w.__texts = []; w.__clip = ''; w.__quota = false;
    const fill = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t: string, x: number, y: number, m?: number) {
      if (w.__texts.length > 4000) w.__texts.splice(0, 2000);
      w.__texts.push(String(t));
      return m === undefined ? fill.call(this, t, x, y) : fill.call(this, t, x, y, m);
    };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s: string) => { w.__clip = s; }, readText: async () => w.__clip } });
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      if (w.__quota && k.startsWith('golden-bun/slot/')) throw new DOMException('꽉 참 (시험)', 'QuotaExceededError');
      return set.call(this, k, v);
    };
  });
}
const open = async (page: Page) => { await page.goto(GAME_URL + `?manual=1&seed=${SEED}`); await page.waitForFunction(() => typeof window.game?.step === 'function'); };
const texts = (page: Page) => page.evaluate(() => (window as unknown as { __texts: string[] }).__texts.join('\n'));
const clearTexts = (page: Page) => page.evaluate(() => { (window as unknown as { __texts: string[] }).__texts.length = 0; });
const draw = (page: Page, n = 30) => page.evaluate(n => { for (let i = 0; i < n; i++) window.game!.step(1, true); }, n);
const press = (page: Page, code: string, n = 6) => page.evaluate(([c, n]) => { window.game!.press(c as string); window.game!.step(n as number, true); }, [code, n] as const);
const ls = (page: Page, k: string) => page.evaluate(k => localStorage.getItem(k), k);
const lsSet = (page: Page, k: string, v: string | null) => page.evaluate(([k, v]) => { if (v === null) localStorage.removeItem(k as string); else localStorage.setItem(k as string, v as string); }, [k, v] as const);
const save = (page: Page) => page.evaluate(() => (window.game!.state as { save: Env['data'] }).save);

/** 장면만 보고 키를 눌러 until 장면까지 (대화는 넘기고 선택지는 둘째: 연습은 받지 않는다). */
function playUntil(page: Page, until: string, max = 60000): Promise<string> {
  return page.evaluate(([until, max]) => {
    const g = window.game!; let k = 0;
    while (g.scene !== until && k++ < (max as number)) {
      const sc = g.scene; let key = 'Enter';
      if (sc === 'event') { const v = (g.state as { vn: { nodes: { c?: unknown[] }[]; i: number } }).vn, n = v.nodes[v.i]; key = n && n.c ? 'Digit2' : 'Space'; }
      else if (sc === 'play') key = (g.state as { d: { modal?: unknown } }).d.modal ? 'Digit1' : 'KeyQ';
      else if (sc === 'pick') key = 'Digit' + (1 + (k % 4));
      else if (sc === 'tutor') key = 'Escape';
      else if (sc === 'after') key = k % 2 ? 'KeyN' : 'Digit1';
      g.press(key); g.step(6, false);
    }
    return g.scene;
  }, [until, max] as const);
}
/** 새 게임으로 첫날을 끝내 2일째 아침에 닿는다: 슬롯 1 에 2일째 저장, .bak 에 1일째 저장이 남는다. */
async function playToDay2(page: Page): Promise<void> {
  await press(page, 'Enter');
  await playUntil(page, 'settle');
  await page.evaluate(() => { const g = window.game!; let k = 0; while ((g.state as { save: { day: number } }).save.day < 2 && k++ < 30000) { const sc = g.scene; let key = sc === 'after' ? (k % 2 ? 'KeyN' : 'Digit1') : 'Enter'; if (sc === 'event') { const v = (g.state as { vn: { nodes: { c?: unknown[] }[]; i: number } }).vn, n = v.nodes[v.i]; key = n && n.c ? 'Digit1' : 'Space'; } g.press(key); g.step(6, false); } });
  expect(JSON.parse((await ls(page, SLOT1))!).data.day).toBe(2);
  expect(JSON.parse((await ls(page, BAK1))!).data.day).toBe(1);
}
/** 시작 화면에서 이어하기 (C). */
async function continueGame(page: Page): Promise<void> {
  await draw(page, 5);
  await press(page, 'KeyC', 10);
  await draw(page, 40);
}

test.beforeEach(async ({ page }) => { await instrument(page); });

test('체크섬이 틀린 저장은 직전 판(.bak)으로 되돌리고 "저장을 복구했어요" 를 띄운다', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page); await playToDay2(page);
  const env = JSON.parse((await ls(page, SLOT1))!) as Env;
  env.data.wallet += 999999; // 내용만 고치고 체크섬은 그대로
  await lsSet(page, SLOT1, JSON.stringify(env));
  await open(page); await clearTexts(page);
  await continueGame(page);
  const s = await save(page);
  expect(await sceneOf(page)).not.toBe('title'); // 이어 하기가 됐다
  expect({ ...s, today: null }).toEqual({ ...JSON.parse((await ls(page, BAK1))!).data, today: null }); // 백업(1일째)의 판 그대로 (today 는 아침 화면이 채운다)
  expect(await texts(page)).toContain('저장을 복구했어요');
  expect(JSON.parse((await ls(page, SLOT1))!).data.day).toBe(1); // 본 판이 백업으로 되돌려졌다
  expectNoErrors(errors);
});

test('잘린 JSON(저장 쓰기 도중 끊긴 모양)도 백업으로 되돌린다', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page); await playToDay2(page);
  const raw = (await ls(page, SLOT1))!;
  await lsSet(page, SLOT1, raw.slice(0, Math.floor(raw.length * 0.6)));
  await open(page); await clearTexts(page);
  await continueGame(page);
  expect(await sceneOf(page)).not.toBe('title');
  expect({ ...(await save(page)), today: null }).toEqual({ ...JSON.parse((await ls(page, BAK1))!).data, today: null });
  expect(await texts(page)).toContain('저장을 복구했어요');
  expectNoErrors(errors);
});

test('범위를 벗어난 값(체크섬은 다시 맞춘 변조)도 받지 않는다: 백업이 있으면 백업으로, 없으면 손상 안내', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page); await playToDay2(page);
  const { checksumOf } = await import('../../src/save/store');
  const env = JSON.parse((await ls(page, SLOT1))!) as Env;
  env.data.week = -5; env.data.day = 99;
  env.checksum = checksumOf(env.v, env.slot, env.savedAt, env.data);
  const bak = JSON.parse((await ls(page, BAK1))!) as Env;
  await lsSet(page, SLOT1, JSON.stringify(env));
  await open(page);
  await continueGame(page);
  expect(await sceneOf(page)).not.toBe('title'); // 이어 하기가 됐다
  expect({ ...(await save(page)), today: null }).toEqual({ ...bak.data, today: null }); // 백업의 판 그대로 (today 는 아침 화면이 그날 계획으로 채운다)
  // 백업까지 없으면: 이어하기가 슬롯 화면을 열고 손상 안내를 그린다. 게임은 멈추지 않는다
  await lsSet(page, SLOT1, JSON.stringify(env)); await lsSet(page, BAK1, null);
  await open(page); await clearTexts(page);
  await continueGame(page);
  expect(await sceneOf(page)).toBe('title');
  const t = await texts(page);
  expect(t).toContain('불러올 수 없는 저장이에요');
  expect(t).toContain('저장 슬롯');
  // 새 게임은 그 슬롯에서 시작할 수 있다 (덮어쓰기 확인 창 → 확인)
  await press(page, 'Enter', 10); // 슬롯 화면의 Enter = 새 게임: 손상된 슬롯이라 덮어쓰기 확인 창이 뜬다
  await draw(page, 20);
  expect(await texts(page)).toMatch(/새 게임/);
  expectNoErrors(errors);
});

test('내보내기 문자열 → 다른 슬롯에 가져오기 → 이어 하면 같은 판이다 (잘못된 문자열은 거부 안내)', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page); await playToDay2(page);
  // 슬롯 화면의 버튼은 누름 영역과 같은 id 로 시작 화면의 act 를 부른다 (?debug=1 의 __gb.scenes)
  await page.goto(GAME_URL + `?manual=1&seed=${SEED}&debug=1`); await page.waitForFunction(() => typeof window.game?.step === 'function');
  const A = (id: string) => page.evaluate(id => { (window as unknown as { __gb: { scenes: Record<string, { act(id: string): void }>; G: { scene: string } } }).__gb.scenes.title.act(id); window.game!.step(4, true); }, id);
  await A('slots'); await A('slot_1'); await A('s_export'); await A('dlg_a'); // 복사
  await page.waitForFunction(() => (window as unknown as { __clip: string }).__clip.length > 0);
  const code = await page.evaluate(() => (window as unknown as { __clip: string }).__clip);
  expect(code.startsWith('GBSAVE1:')).toBe(true);
  // 망가진 코드: 거부하고 안내한다, 슬롯 2 는 그대로 비어 있다
  await page.evaluate(c => { (window as unknown as { __clip: string }).__clip = c.slice(0, c.length - 9) + 'AAAAAAAAA'; }, code);
  await clearTexts(page);
  await A('slot_2'); await A('s_import'); await A('dlg_a');
  await page.waitForTimeout(100); await draw(page, 10);
  expect(await ls(page, SLOT2)).toBeNull();
  expect(await texts(page)).toMatch(/저장 코드가 (손상됐어요|올바르지 않아요)/);
  // 제대로 된 코드: 슬롯 2 에 들어간다
  await page.evaluate(c => { (window as unknown as { __clip: string }).__clip = c; }, code);
  await A('s_import'); await A('dlg_a');
  await page.waitForFunction(k => localStorage.getItem(k) !== null, SLOT2);
  const a = JSON.parse((await ls(page, SLOT1))!) as Env, b = JSON.parse((await ls(page, SLOT2))!) as Env;
  expect(b.slot).toBe(2);
  expect(b.data).toEqual(a.data); // 판의 내용은 한 글자도 다르지 않다
  await A('s_continue');
  expect(await sceneOf(page)).not.toBe('title');
  expect((await save(page)).day).toBe(2);
  expectNoErrors(errors);
});

test('영업 도중 페이지가 닫혀도 그날 아침 저장으로 이어진다 (영업 중 상태는 저장에 섞이지 않는다)', async ({ page, context }) => {
  const errors = watchErrors(page);
  await open(page); await playToDay2(page);
  const before = (await ls(page, SLOT1))!;
  await playUntil(page, 'play');
  await page.evaluate(() => window.game!.step(60 * 20, false)); // 영업 20초
  expect(await ls(page, SLOT1)).toBe(before); // 영업 중에는 쓰지 않는다
  await page.close({ runBeforeUnload: true }); // 닫힘: pagehide → flushSave (못 쓴 저장이 없으니 쓰지 않는다)
  const p2 = await context.newPage();
  const errors2 = watchErrors(p2);
  await open(p2);
  expect(await ls(p2, SLOT1)).toBe(before);
  await continueGame(p2);
  const s = await save(p2);
  expect([s.week, s.day]).toEqual([1, 2]);
  expect(await sceneOf(p2)).not.toBe('play'); // 영업 한가운데가 아니라 그날 아침부터
  expectNoErrors(errors); expectNoErrors(errors2);
});

test('저장소가 꽉 차면 "저장하지 못했어요 · 기기 저장 공간이 부족해요" 를 띄우고 게임은 이어지며, 풀린 뒤 백그라운드 전환 때 다시 쓴다', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page);
  await press(page, 'Enter');
  await playUntil(page, 'settle');
  const day1 = (await ls(page, SLOT1))!;
  await page.evaluate(() => { (window as unknown as { __quota: boolean }).__quota = true; });
  await clearTexts(page);
  await page.evaluate(() => { const g = window.game!; let k = 0; while ((g.state as { save: { day: number } }).save.day < 2 && k++ < 30000) { const sc = g.scene; let key = sc === 'after' ? (k % 2 ? 'KeyN' : 'Digit1') : 'Enter'; if (sc === 'event') { const v = (g.state as { vn: { nodes: { c?: unknown[] }[]; i: number } }).vn, n = v.nodes[v.i]; key = n && n.c ? 'Digit1' : 'Space'; } g.press(key); g.step(6, true); } });
  await draw(page, 20);
  const t = await texts(page);
  expect(t).toContain('저장하지 못했어요');
  expect(t).toContain('기기 저장 공간이 부족해요. 게임은 계속돼요');
  expect(await ls(page, SLOT1)).toBe(day1); // 있던 저장은 그대로
  expect((await save(page)).day).toBe(2); // 게임은 이어진다
  // 공간이 풀리고 탭이 숨겨지면(visibilitychange) 못 쓴 저장을 다시 쓴다
  await page.evaluate(() => { (window as unknown as { __quota: boolean }).__quota = false; Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  expect(JSON.parse((await ls(page, SLOT1))!).data.day).toBe(2);
  expectNoErrors(errors);
});
