// @boot: 빌드가 열리고 돌아가는가 (npm run smoke 가 이것만 돌린다)
import { expect, test } from '@playwright/test';
import { expectNoErrors, openGame, sceneOf, watchErrors } from './helpers';

test('@boot 첫 장면이 시작 화면이고, 창구가 있고, 오류가 없다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page);
  expect(await sceneOf(page)).toBe('title');
  expect(await page.evaluate(() => typeof window.game!.step)).toBe('function');
  expect(await page.evaluate(() => typeof window.game!.press)).toBe('function');
  await page.evaluate(() => window.game!.step(120, true)); // 2초를 돌리고 그려 본다
  expect(await sceneOf(page)).toBe('title');
  expectNoErrors(errors);
});

test('@boot 실제 루프로도 열린다 (manual 아님): 화면에 무언가 그려진다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, '');
  await page.waitForFunction(() => (window.game!.state as { t: number }).t > 0.2); // 루프가 스스로 돈다
  expect(await sceneOf(page)).toBe('title');
  const colors = await page.evaluate(() => {
    const c = document.querySelector('canvas')!, d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, seen = new Set<number>();
    for (let i = 0; i < d.length; i += 4 * 997) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    return seen.size;
  });
  expect(colors).toBeGreaterThan(1); // 한 가지 색으로 비어 있지 않다
  expectNoErrors(errors);
});

test('@boot 배포 빌드에는 개발용 창구(__gb)가 없다', async ({ page }) => {
  await openGame(page);
  expect(await page.evaluate(() => '__gb' in window)).toBe(false);
});
