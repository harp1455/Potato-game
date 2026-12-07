// 배경음: 곡 파일이 들어간 빌드에서 장면과 피크타임에 맞는 곡으로 바뀌는가 (src/audio/bgm.ts, music.ts 의 trackFor).
// 헤드리스에서는 들을 수 없어서 점검용 창구(window.__gbAudio.bgm, ?debug=1)로 지금 트는 곡을 읽는다.
import { expect, test, type Page } from '@playwright/test';
import { drive, expectNoErrors, openGame, press, watchErrors, SEED } from './helpers';

type Bgm = { track: string | null; want: string | null; fading: number; file: boolean };
const bgm = (page: Page) => page.evaluate(() => (window as unknown as { __gbAudio: { bgm(): Bgm } }).__gbAudio.bgm());
const LIMIT = 30000;
/** syncBgm 은 200ms 마다 장면을 본다: 그 곡이 될 때까지 기다린다. */
async function expectTrack(page: Page, track: string) {
  await expect.poll(async () => (await bgm(page)).track, { timeout: 5000 }).toBe(track);
  expect((await bgm(page)).file, `${track} 은 곡 파일로 튼다`).toBe(true);
}

test('시작 화면 → 대화 → 첫날 영업(튜토리얼) → 피크타임 → 다시 튜토리얼 → 가르치기가 끝나면 평소 곡', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, `manual=1&seed=${SEED}&debug=1`);
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowUp'); // 실제 키 입력에서 오디오가 켜진다 (window.game.press 는 브라우저 입력이 아니다)
  await expectTrack(page, 'title');
  await press(page, 'Enter'); // 새 게임
  await drive(page, { until: 'event', maxSteps: LIMIT });
  await expectTrack(page, 'talk');
  await drive(page, { until: 'play', maxSteps: LIMIT, avoidFlag: 'tut_go' });
  await expectTrack(page, 'tutor'); // 첫날은 가르치는 영업
  // 피크타임 시작 직전까지 시계를 돌린 뒤 한 스텝씩 넘긴다 (손님 응대는 하지 않는다: 곡만 본다)
  const p1 = await page.evaluate(() => (window as unknown as { __gb: { tune: { peak1Start: number } } }).__gb.tune.peak1Start);
  await page.evaluate(t => { const d = (window.game!.state as { d: { time: number } }).d; d.time = t - 0.05; }, p1);
  await page.evaluate(() => window.game!.step(10, false));
  await expectTrack(page, 'peak');
  const len = await page.evaluate(() => (window.game!.state as { d: { peakLen: number } }).d.peakLen);
  await page.evaluate(t => { const d = (window.game!.state as { d: { time: number } }).d; d.time = t; }, p1 + len + 0.01);
  await page.evaluate(() => window.game!.step(1, false));
  await expectTrack(page, 'tutor');
  await page.evaluate(() => { (window.game!.state as { d: { tutorial: boolean } }).d.tutorial = false; });
  await page.evaluate(() => window.game!.step(1, false));
  await expectTrack(page, 'shop');
  expectNoErrors(errors);
});
