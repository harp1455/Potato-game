// 시각 회귀: 공개 빌드의 핵심 화면을 기준 이미지와 비교한다 (npm run test:visual).
// 고정한 것: 시드(?seed=7), 움직임(?manual=1: 루프 없이 스텝으로만), 저장(빈 localStorage 에서 시작),
// 글꼴(document.fonts 를 기다린 뒤 그린다), 그림(불러오기가 끝난 뒤 다시 그린다),
// 시각(page.clock: Date 와 performance.now 를 멈춘 가짜 시계로 바꾼다. 슬롯의 저장 시각, 시작 화면의 크루,
//   그리고 늦게 온 그림이 나타나는 정도 imgFade(src/assets/images.ts, 벽시계 기준)가 흔들리지 않게. 찍기 전에 시계를 2초 넘겨 나타남을 끝낸다).
// 장면의 애니메이션 시간은 게임 상태의 스텝 수(sceneT)라서 같은 스텝을 돌리면 같은 그림이 된다.
// 게임 코드에 따로 시간 창구를 만들지 않았다: Playwright 의 시계가 디버그·배포 어느 빌드에도 손대지 않고 같은 일을 한다.
import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SCREENS } from './screens';

const URL_PUBLIC = new URL('../../dist-public-single/index.html', import.meta.url).href;
const FIXED_TIME = new Date('2026-12-01T10:30:00+09:00');
const DUMP = process.env.VISUAL_DUMP || '';

test('핵심 화면이 기준 이미지와 같다 (공개 빌드, 시드 7, 고정 시각)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.clock.install({ time: FIXED_TIME });
  await page.clock.pauseAt(new Date(FIXED_TIME.getTime() + 1000)); // 이 뒤로는 runFor 로만 흐른다
  await page.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* 막힌 저장소 */ } });
  await page.goto(URL_PUBLIC + '?manual=1&seed=7&debug=1');
  await page.waitForFunction(() => typeof window.game?.step === 'function' && 'game' in window && (window as unknown as { __gb?: unknown }).__gb);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  if (DUMP) mkdirSync(DUMP, { recursive: true });

  for (const s of SCREENS) {
    await test.step(s.name, async () => {
      if (s.js) await page.evaluate(s.js);
      // 그림은 처음 찾을 때 받는다: 한 번 그려 찾게 하고, 다 받은 뒤 같은 스텝 수를 더 돌려 그린다
      await page.evaluate(() => window.game!.step(1, true));
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await page.waitForFunction(() => { const st = (window as unknown as { __gb: { imageStats(): { slots: number; ready: number } } }).__gb.imageStats(); return st.ready === st.slots; }, null, { timeout: 15_000 });
      await page.clock.runFor(2000); // 늦게 온 그림의 나타남(tune.imgFadeIn)을 끝낸다
      await page.evaluate(() => { for (let k = 0; k < 24; k++) window.game!.step(1, k === 23); window.game!.step(1, true); });
      if (!s.snap) return;
      if (DUMP) writeFileSync(join(DUMP, s.name + '.png'), await page.screenshot());
      await expect.soft(page).toHaveScreenshot(s.name + '.png');
    });
  }
  expect(errors, errors.join('\n')).toEqual([]);
});
