// 통합 테스트가 같이 쓰는 것. 게임은 캔버스라서 화면에서 읽을 것이 없다: window.game 창구(src/hook.ts)로 장면과 상태를 읽고 입력을 넣는다.
// ?manual=1 이면 루프가 돌지 않고 step() 만 게임을 움직인다. 그래서 테스트는 시계와 무관하게 같은 결과를 낸다.
import { expect, type Page } from '@playwright/test';

/** 빌드된 한 파일 (npm run build:single). 서버 없이 디스크에서 연다. */
export const GAME_URL = new URL('../../dist-single/index.html', import.meta.url).href;
/** 테스트가 쓰는 시드 (예시 값: 같은 값으로 두 번 돌려 비교한다). */
export const SEED = 7;

/** 페이지에서 난 오류를 모은다 (예외와 console.error). */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push('pageerror: ' + String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  return errors;
}

/** 게임을 열고 창구가 준비될 때까지 기다린다. */
export async function openGame(page: Page, query = `manual=1&seed=${SEED}`): Promise<void> {
  await page.goto(GAME_URL + (query ? '?' + query : ''));
  await page.waitForFunction(() => typeof window.game?.step === 'function');
}

/** 지금 장면의 이름. */
export function sceneOf(page: Page): Promise<string> {
  return page.evaluate(() => window.game!.scene);
}

/** 키를 한 번 누르고 n 스텝 돌린다. */
export async function press(page: Page, code: string, steps = 6): Promise<void> {
  await page.evaluate(([code, steps]) => { window.game!.press(code as string); window.game!.step(steps as number, false); }, [code, steps]);
}

/**
 * 장면만 보고 정한 입력으로 게임을 돌린다 (같은 상태면 같은 입력: tools/qa/replay.mjs 와 같은 방식).
 * 대화는 넘기고, 선택지에서는 wantFlag 표시를 남기는 것(avoidFlag 면 그 표시를 남기지 않는 것, 둘 다 없으면 첫째)을 누른다. until 장면에 닿거나 maxSteps 가 지나면 멈춘다.
 * @returns 지나온 장면의 순서와 돌린 스텝 수
 */
export function drive(page: Page, opts: { until?: string; maxSteps: number; wantFlag?: string; avoidFlag?: string }): Promise<{ scenes: string[]; steps: number }> {
  return page.evaluate(({ until, maxSteps, wantFlag, avoidFlag }) => {
    type Vn = { nodes: { c?: { flag?: string }[] }[]; i: number };
    const game = window.game!, playKeys = ['KeyB', 'KeyQ', 'KeyW', 'KeyR', 'KeyT', 'KeyQ', 'Digit1', 'KeyA', 'KeyS', 'KeyD', 'KeyX', 'Digit2', 'KeyF', 'Space', 'Digit3', 'Digit4', 'KeyH', 'KeyG'];
    const scenes: string[] = [game.scene];
    let steps = 0, n = 0, tries = 0, since = 0;
    const limitOf = (sc: string) => (sc === 'play' ? 60000 : sc === 'event' ? 20000 : 4000); // 같은 장면에 이만큼 넘게 머물면 멈춘 것
    while (steps < maxSteps && game.scene !== until) {
      const sc = game.scene; n++;
      let key = 'Enter';
      if (sc === 'event') {
        const vn = (game.state as { vn: Vn }).vn, node = vn.nodes[vn.i];
        if (node && node.c) { const k = wantFlag ? node.c.findIndex(o => o.flag === wantFlag) : avoidFlag ? node.c.findIndex(o => o.flag !== avoidFlag) : -1; key = 'Digit' + ((k < 0 ? 0 : k) + 1); } else key = 'Space';
      } else if (sc === 'play') key = (game.state as { d: { modal?: unknown } }).d.modal ? 'Digit1' : playKeys[n % playKeys.length]; // 사건 창이 떠 있으면 첫째 선택지
      else if (sc === 'pick' || sc === 'after') key = 'Digit' + (1 + (tries++ % 4)); // 첫째부터, 안 눌리면(결근한 크루) 다음 번호
      else if (sc === 'tutor') key = 'Escape';
      game.press(key);
      for (let i = 0; i < 6 && game.scene !== until; i++) { game.step(1, false); steps++; since++; if (game.scene !== scenes[scenes.length - 1]) { scenes.push(game.scene); since = 0; tries = 0; } }
      if (since > limitOf(game.scene)) throw new Error(`멈춤: ${game.scene} 장면에 ${since}스텝 머묾`);
    }
    game.step(0, true); // 마지막 모습을 한 번 그려 본다 (그리다 나는 오류도 잡힌다)
    return { scenes, steps };
  }, opts);
}

/** 게임 상태의 사본 (비교용: 소수는 여섯 자리까지). */
export function snapshot(page: Page): Promise<string> {
  return page.evaluate(() => JSON.stringify(window.game!.state, (_, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v)));
}

/** 오류가 하나도 없어야 한다. */
export function expectNoErrors(errors: string[]): void {
  expect(errors, errors.join('\n')).toEqual([]);
}
