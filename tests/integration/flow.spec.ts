// 처음부터 영업까지, 그리고 영업 하루의 끝까지
import { expect, test } from '@playwright/test';
import { drive, expectNoErrors, openGame, press, sceneOf, watchErrors } from './helpers';

type Save = { week: number; day: number; flags: Record<string, unknown> };
type State = { save: Save; d?: { time: number; len: number; partner: string; served: number; lost: number; orders: unknown[] }; sum?: { grade: string; score: number; total: number; partner: string } };
const state = (page: import('@playwright/test').Page) => page.evaluate(() => window.game!.state as unknown) as Promise<State>;
const TUT = 'tut_go'; // 성도의 연습 제안을 받는 선택이 남기는 표시
const LIMIT = 30000; // 넉넉한 한도 (하루는 만 스텝 안쪽)

test('새 게임 → 인트로 → 바로 일하기 → 파트너 선택 → 출근 전 → 영업 시작', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page);
  await press(page, 'Enter'); // 새 게임
  expect(await sceneOf(page)).toBe('diff'); // 난이도 고르기 (보통이 골라져 있다)
  const r = await drive(page, { until: 'play', maxSteps: LIMIT, avoidFlag: TUT }); // 성도의 연습 제안을 받지 않는다
  expect(r.scenes).toEqual(['diff', 'event', 'pick', 'event', 'play']); // 난이도 → 인트로 → 파트너 선택 → 출근 전 장면 → 영업
  const s = await state(page);
  expect(s.save.week).toBe(1);
  expect(s.save.day).toBe(1);
  expect(s.save.flags.tut_done).toBe(true);
  expect(s.save.flags.tut_played).toBeUndefined(); // 연습을 하지 않았다
  expect(s.d!.partner).toBeTruthy();
  expect(s.d!.time).toBeLessThan(1); // 막 시작했다
  expectNoErrors(errors);
});

test('새 게임 → 인트로 → 연습 → 건너뛰기 → 파트너 선택 → 영업 시작', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page);
  await press(page, 'Enter');
  const toTutor = await drive(page, { until: 'tutor', maxSteps: LIMIT, wantFlag: TUT }); // 성도의 제안을 받는다
  expect(toTutor.scenes).toEqual(['diff', 'event', 'tutor']);
  await press(page, 'Escape'); // 한 번 누르면 물어본다
  expect(await sceneOf(page)).toBe('tutor');
  await press(page, 'Escape'); // 다시 누르면 건너뛴다
  expect(await sceneOf(page)).toBe('pick');
  const r = await drive(page, { until: 'play', maxSteps: LIMIT });
  expect(r.scenes).toEqual(['pick', 'event', 'play']);
  const s = await state(page);
  expect(s.save.flags.tut_done).toBe(true);
  expect(s.d!.time).toBeLessThan(1); // 연습의 상태가 남지 않고 새 하루로 시작한다
  expectNoErrors(errors);
});

test('영업 하루를 끝까지 돌리면 정산에 닿는다', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page);
  await press(page, 'Enter');
  await drive(page, { until: 'play', maxSteps: LIMIT, avoidFlag: TUT });
  const len = (await state(page)).d!.len;
  const r = await drive(page, { until: 'settle', maxSteps: LIMIT });
  expect(await sceneOf(page)).toBe('settle');
  expect(r.scenes).toEqual(['play', 'settle']); // 게임오버 없이 마감까지 간다
  const s = await state(page);
  expect(s.d!.time).toBeGreaterThanOrEqual(len); // 영업 시간을 다 채웠다
  expect(s.d!.orders.every(o => o === null)).toBe(true); // 남은 손님이 없다
  expect(s.d!.served + s.d!.lost).toBeGreaterThan(0); // 손님이 왔다
  expect(['S', 'A', 'B', 'C', 'D']).toContain(s.sum!.grade);
  expect(s.sum!.score).toBeGreaterThanOrEqual(0);
  expect(s.sum!.score).toBeLessThanOrEqual(100);
  expect(s.sum!.partner).toBe(s.d!.partner);
  // 정산을 넘기면 마감 후 화면, 이야기를 보고 나면 다음 날 아침의 브리핑을 거쳐 파트너 선택
  const next = await drive(page, { until: 'pick', maxSteps: LIMIT });
  expect(next.scenes).toEqual(['settle', 'after', 'event', 'brief', 'pick']);
  const after = await state(page);
  expect(after.save.day).toBe(2);
  expectNoErrors(errors);
});
