// 설정: 화면에서 바꾼 값이 새로 고침 뒤에도 남는가, 음소거가 실제 게인 0 으로 이어지는가, 일시정지에서 다녀와도 영업 상태가 그대로인가.
// 점검용 창구(window.__gbAudio, ?debug=1)로 설정과 버스의 게인을 읽는다.
import { expect, test, type Page } from '@playwright/test';
import { expectNoErrors, openGame, press, sceneOf, snapshot, watchErrors, SEED } from './helpers';

const QUERY = `manual=1&seed=${SEED}&debug=1`;
const KEY = 'golden-bun/settings';
type Levels = { state: string; master: number; sfx: number; bgm: number } | null;
type AudioHook = { levels(): Levels; settings(): Record<string, unknown>; voices(): number };
const hook = (page: Page) => page.evaluate(() => (window as unknown as { __gbAudio: AudioHook }).__gbAudio.settings());
const levels = (page: Page) => page.evaluate(() => (window as unknown as { __gbAudio: AudioHook }).__gbAudio.levels());
const draw = (page: Page, steps = 2) => page.evaluate(n => window.game!.step(n, true), steps);
/** 무대 좌표(720x1280)를 화면 좌표로. 캔버스는 화면 전체를 덮고 무대는 그 안에 놓인다: 자리는 점검용 창구의 stageRect 가 알려 준다. */
async function at(page: Page, x: number, y: number): Promise<[number, number]> {
  const box = await page.evaluate(() => (window as unknown as { __gb: { stageRect(): { x: number; y: number; w: number; h: number } } }).__gb.stageRect());
  return [box.x + x / 720 * box.w, box.y + y / 1280 * box.h];
}
/** 그 이름의 탭 영역 한가운데 (마지막으로 그린 화면 기준). 화면의 자리를 테스트에 적지 않는다. */
async function zoneOf(page: Page, id: string): Promise<{ x: number; y: number; w: number; h: number }> {
  // 탭 영역은 창구에 없다: 설정 화면을 연 뒤 캔버스를 훑어 찾지 않고, 점검용 주소(?debug=1)의 __gb 로 읽는다
  const r = await page.evaluate(id => (window as unknown as { __gb: { G: { zoneRects: Record<string, number[]> } } }).__gb.G.zoneRects[id], id);
  expect(r, `탭 영역 ${id}`).toBeTruthy();
  return { x: r[0], y: r[1], w: r[2], h: r[3] };
}
async function tap(page: Page, id: string) {
  await reveal(page, id);
  const z = await zoneOf(page, id), [x, y] = await at(page, z.x + z.w / 2, z.y + z.h / 2);
  await page.mouse.click(x, y);
  await draw(page);
}
/** 설정 목록은 세로로 넘친다: 그 탭 영역이 보일 때까지 마우스 휠로 넘긴다 (위에 있으면 위로, 아니면 아래로). */
async function reveal(page: Page, id: string) {
  const has = () => page.evaluate(id => !!(window as unknown as { __gb: { G: { zoneRects: Record<string, number[]> } } }).__gb.G.zoneRects[id], id);
  if (await has()) return;
  const [cx, cy] = await at(page, 360, 640);
  await page.mouse.move(cx, cy);
  for (const dir of [-1, 1]) for (let k = 0; k < 12 && !(await has()); k++) { await page.mouse.wheel(0, dir * 300); await draw(page, 2); }
}

test('설정을 바꾸고 새로 고침해도 남는다 (키보드, 탭, 끌기)', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  const base = await hook(page);
  expect(base).toMatchObject({ muted: false, textSpeed: 'normal', auto: false, textSize: 'normal', contrast: false, master: 100 });
  expect(await page.evaluate(k => localStorage.getItem(k), KEY)).toBeNull(); // 바꾸기 전에는 아무것도 쓰지 않는다

  await press(page, 'KeyO'); await draw(page);
  expect(await sceneOf(page)).toBe('settings');
  // 키보드: 첫 줄(효과음)을 왼쪽으로 한 칸
  await press(page, 'ArrowLeft', 1); await press(page, 'ArrowLeft', 1); await draw(page);
  const sfx = (await hook(page)).sfx as number;
  expect(sfx).toBeLessThan(base.sfx as number);
  // 탭: 스위치와 대사 속도
  await tap(page, 'row_calm');
  await tap(page, 'row_contrast');
  await tap(page, 'seg_textSize_2');
  await tap(page, 'seg_textSpeed_2');
  await tap(page, 'seg_autoSpeed_0');
  expect(await hook(page)).toMatchObject({ calm: true, contrast: true, textSize: 'xlarge', textSpeed: 'fast', autoSpeed: 'slow' });
  // 끌기: 배경음 슬라이더를 왼쪽 끝에서 잡아 오른쪽 끝 너머까지
  await reveal(page, 'sl_bgm');
  const z = await zoneOf(page, 'sl_bgm'), [x0, y0] = await at(page, z.x + 2, z.y + z.h / 2), [x1] = await at(page, z.x + z.w + 40, 0);
  await page.mouse.move(x0, y0); await page.mouse.down(); await draw(page);
  expect((await hook(page)).bgm).toBe(0);
  await page.mouse.move((x0 + x1) / 2, y0, { steps: 4 }); await draw(page);
  const mid = (await hook(page)).bgm as number;
  expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(100);
  await page.mouse.move(x1, y0, { steps: 4 }); await draw(page);
  await page.mouse.up(); await draw(page);
  expect((await hook(page)).bgm).toBe(100);
  const want = await hook(page);

  await page.reload();
  await page.waitForFunction(() => typeof window.game?.step === 'function');
  expect(await hook(page)).toEqual(want);
  expect(JSON.parse((await page.evaluate(k => localStorage.getItem(k), KEY))!)).toMatchObject({ v: 2, sfx, bgm: 100, calm: true, textSize: 'xlarge' });
  // 뒤로: 온 곳(시작 화면)으로 돌아간다
  await press(page, 'KeyO'); await draw(page);
  await press(page, 'Escape');
  expect(await sceneOf(page)).toBe('title');
  expectNoErrors(errors);
});

test('음소거는 마스터 게인 0 으로 이어지고, 풀면 돌아온다. 새로 고침 뒤에도 조용하다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  expect(await levels(page)).toBeNull(); // 첫 입력 전에는 오디오를 만들지 않는다
  await page.keyboard.press('KeyO'); await draw(page, 8); // 실제 키 입력: 오디오가 켜진다
  expect(await sceneOf(page)).toBe('settings');
  const on = (await levels(page))!;
  expect(on.master).toBeGreaterThan(0); expect(on.sfx).toBeGreaterThan(0); expect(on.bgm).toBeGreaterThan(0);
  expect(on.bgm).toBeLessThan(on.sfx); // 배경음은 효과음보다 작다

  await tap(page, 'row_muted');
  expect((await hook(page)).muted).toBe(true);
  expect((await levels(page))!.master).toBe(0);
  await tap(page, 'row_muted');
  expect((await levels(page))!.master).toBe(on.master);

  // 음량 슬라이더는 그 버스에만 닿는다
  await tap(page, 'row_muted');
  await page.reload();
  await page.waitForFunction(() => typeof window.game?.step === 'function');
  await page.keyboard.press('KeyO'); await draw(page, 8);
  expect((await levels(page))!.master).toBe(0); // 저장된 음소거로 시작한다
  await page.keyboard.press('KeyM'); await draw(page, 2); // M: 어느 장면에서나 음소거
  expect((await levels(page))!.master).toBe(on.master);
  await reveal(page, 'sl_sfx');
  const z = await zoneOf(page, 'sl_sfx'), [x, y] = await at(page, z.x + 2, z.y + z.h / 2);
  await page.mouse.click(x, y); await draw(page);
  const off = (await levels(page))!;
  expect(off.sfx).toBe(0); expect(off.bgm).toBe(on.bgm); expect(off.master).toBe(on.master);
  expectNoErrors(errors);
});

test('일시정지에서 설정에 다녀와도 영업 상태는 그대로다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY + '&scene=play');
  await draw(page, 120);
  await press(page, 'KeyP'); await draw(page);
  expect(await sceneOf(page)).toBe('pause');
  const before = JSON.parse(await snapshot(page));
  await tap(page, 'settings');
  expect(await sceneOf(page)).toBe('settings');
  await draw(page, 90);
  await tap(page, 'row_auto'); await tap(page, 'seg_textSpeed_3');
  await tap(page, 'back');
  expect(await sceneOf(page)).toBe('pause');
  const after = JSON.parse(await snapshot(page));
  delete before.sceneT; delete after.sceneT; // 장면에 들어온 뒤의 시간(등장 연출용)만 다르다: 영업으로 돌아가면 main.ts 가 되돌린다
  expect(after).toEqual(before);
  await press(page, 'KeyP');
  expect(await sceneOf(page)).toBe('play');
  expectNoErrors(errors);
});

test('효과음 노드는 끝나면 정리되고, 탭이 숨겨지면 오디오가 멈췄다가 돌아오면 이어진다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, QUERY);
  await page.keyboard.press('KeyO'); await draw(page, 8);
  const voices = () => page.evaluate(() => (window as unknown as { __gbAudio: AudioHook }).__gbAudio.voices());
  const state = async () => (await levels(page))!.state;
  await expect.poll(state).toBe('running');
  // 효과음 슬라이더를 한 스텝 간격으로 연달아 움직인다: 그때마다 확인음이 난다(간격 안의 것은 건너뛴다)
  for (let i = 0; i < 6; i++) { await page.keyboard.press(i % 2 ? 'ArrowRight' : 'ArrowLeft'); await draw(page, 1); }
  expect(await voices()).toBeLessThanOrEqual(6);
  await expect.poll(voices, { timeout: 5000 }).toBe(0); // 다 울리고 나면 남는 노드가 없다
  const show = (v: string) => page.evaluate(v => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await show('hidden');
  await expect.poll(state).toBe('suspended');
  await show('visible');
  await expect.poll(state).toBe('running');
  expectNoErrors(errors);
});
