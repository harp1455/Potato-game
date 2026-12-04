// 같은 시드, 같은 입력이면 같은 상태: 고정 스텝 루프와 시드 난수가 지켜지는가
import { expect, test } from '@playwright/test';
import { SEED, drive, expectNoErrors, openGame, snapshot, watchErrors } from './helpers';

const STEPS = 3000; // 인트로, 파트너 선택, 출근 전 장면을 지나 영업 중간까지

test('같은 시드로 두 번 돌리면 상태가 같다', async ({ browser }) => {
  const runs: string[] = [];
  for (let i = 0; i < 2; i++) {
    const context = await browser.newContext(), page = await context.newPage(), errors = watchErrors(page);
    await openGame(page, `manual=1&seed=${SEED}`);
    const r = await drive(page, { maxSteps: STEPS });
    expect(r.steps).toBe(STEPS);
    expect(r.scenes).toContain('play'); // 무작위가 쓰이는 영업까지 갔다
    runs.push(await snapshot(page));
    expectNoErrors(errors);
    await context.close();
  }
  expect(runs[0].length).toBeGreaterThan(100);
  expect(runs[1]).toBe(runs[0]);
});

test('다른 시드는 다른 영업이 된다 (시드가 실제로 쓰인다)', async ({ browser }) => {
  const runs: string[] = [];
  for (const seed of [SEED, SEED + 1]) {
    const context = await browser.newContext(), page = await context.newPage();
    await openGame(page, `manual=1&seed=${seed}`);
    await drive(page, { maxSteps: STEPS });
    runs.push(await snapshot(page));
    await context.close();
  }
  expect(runs[1]).not.toBe(runs[0]);
});
