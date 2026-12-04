// 터치·화면비 (5단계 QA): 모바일 기기 흉내(Playwright devices, hasTouch)에서 손가락으로만 핵심 흐름을 지나고,
// 화면비가 다른 여러 화면에서 그려진 누름 영역의 가운데를 누르면 바로 그 영역이 눌리는지 본다.
// 누름은 page.touchscreen.tap(터치 → pointer 이벤트), 끌기·길게 누르기는 CDP Input.dispatchTouchEvent 로 넣는다. 게임은 ?manual=1 로 스텝만 돈다.
import { devices, expect, test, type CDPSession, type Page } from '@playwright/test';
import { GAME_URL, SEED, expectNoErrors, watchErrors } from './helpers';

type Rect = [number, number, number, number];
type Gb = { G: { scene: string; zones: { id: string; x: number; y: number; w: number; h: number; scene: string; hold: boolean }[]; zoneRects: Record<string, Rect>; state: Record<string, unknown> }; stageRect(): { x: number; y: number; w: number; h: number }; scenes: Record<string, { act(id: string): void }>; p5: { memUI: { scroll: number[]; tab: number } } };

const open = async (page: Page) => {
  await page.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* 막힌 저장소 */ } });
  await page.goto(GAME_URL + `?manual=1&seed=${SEED}&debug=1`);
  await page.waitForFunction(() => typeof window.game?.step === 'function' && 'game' in window);
  await page.evaluate(() => window.game!.step(1, true));
};
const scene = (page: Page) => page.evaluate(() => window.game!.scene);
const steps = (page: Page, n: number, draw = true) => page.evaluate(([n, d]) => window.game!.step(n as number, d as boolean), [n, draw] as const);
/** 지금 그려진 누름 영역 (무대 좌표 → 화면 좌표). */
async function zoneAt(page: Page, id: string): Promise<{ cx: number; cy: number; w: number; h: number } | null> {
  return page.evaluate(id => {
    const gb = (window as unknown as { __gb: Gb }).__gb, r = gb.G.zoneRects[id], st = gb.stageRect(), s = st.w / 720;
    if (!r) return null;
    const x0 = Math.max(0, r[0]), y0 = Math.max(0, r[1]), x1 = Math.min(720, r[0] + r[2]), y1 = Math.min(1280, r[1] + r[3]); // 무대 밖으로 넓힌 영역은 무대 안 몫의 가운데
    return { cx: st.x + ((x0 + x1) / 2) * s, cy: st.y + ((y0 + y1) / 2) * s, w: r[2] * s, h: r[3] * s };
  }, id);
}
/** 그 영역을 손가락으로 한 번 누른다. */
async function tap(page: Page, id: string, after = 6): Promise<void> {
  await steps(page, 1);
  const z = await zoneAt(page, id);
  expect(z, `누름 영역 ${id} 이(가) ${await scene(page)} 화면에 없다`).not.toBeNull();
  await page.touchscreen.tap(z!.cx, z!.cy);
  await steps(page, after);
}
/** 화면 좌표 (x, y0) 에서 (x, y1) 까지 손가락으로 끈다. 사이마다 게임 스텝을 돌려 끌기를 읽게 한다. */
async function swipe(page: Page, cdp: CDPSession, x: number, y0: number, y1: number, n = 12): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] }); await steps(page, 1);
  for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + ((y1 - y0) * i) / n }] }); await steps(page, 1); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await steps(page, 2);
}
/** (x, y) 를 ms 동안 누르고 있다가 뗀다 (길게 누르기). 누르는 동안 게임은 스텝마다 돈다. */
async function longPress(page: Page, cdp: CDPSession, x: number, y: number, ms: number): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await steps(page, Math.round((ms / 1000) * 60));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await steps(page, 4);
}
/** 대화 장면을 손가락으로 넘긴다: 선택지가 뜨면 pick 번째 선택지(없으면 마지막)를, 아니면 화면을 누른다. */
async function tapThroughDialogue(page: Page, pick = 1, max = 400): Promise<void> {
  for (let k = 0; k < max && (await scene(page)) === 'event'; k++) {
    const choices = await page.evaluate(() => (window as unknown as { __gb: Gb }).__gb.G.zones.filter(z => z.scene === 'event' && !['next', 'log', 'auto', 'skip'].includes(z.id)).map(z => z.id));
    await tap(page, choices.length ? choices[Math.min(pick, choices.length - 1)] : 'next', 8);
  }
}

for (const name of ['Pixel 7', 'iPhone 14'] as const) {
  test.describe(name, () => {
    const { defaultBrowserType: _ignored, ...dev } = devices[name]; void _ignored; // 브라우저는 크로미움 하나: 화면 크기·배율·터치·모바일만 가져온다
    test.use(dev);

    test(`손가락으로만: 새 게임 → 영업 하루 → 대화 → 추억(끌어서 넘기기) → 대화 기록(끌기·길게 누르기) [${name}]`, async ({ page }) => {
      const errors = watchErrors(page);
      await open(page);
      const cdp = await page.context().newCDPSession(page);
      expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true); // 터치 기기로 보인다 (키 안내를 숨기는 조건)
      await tap(page, 'start', 30); expect(await scene(page)).toBe('diff');
      await tap(page, 'go', 40); expect(await scene(page)).toBe('event');
      await tapThroughDialogue(page, 1); // 둘째 선택지: 연습을 받지 않는다
      if ((await scene(page)) === 'tutor') { await page.evaluate(() => { window.game!.press('Escape'); window.game!.step(6, true); window.game!.press('Escape'); window.game!.step(6, true); }); }
      expect(await scene(page)).toBe('pick');
      await tap(page, 'p0', 40);
      await tapThroughDialogue(page, 0);
      expect(await scene(page)).toBe('play');
      // 영업: 그릴을 손가락으로 켜면 굽기 시작하고, 버거 판을 열고 닫을 수 있다 (음료·튀김은 파트너 담당일 수 있어 보지 않는다)
      await steps(page, 60 * 3);
      const d = () => page.evaluate(() => { const d = (window.game!.state as { d: { grill: number; popup: string | null } }).d; return { grill: d.grill, popup: d.popup || null }; });
      const g0 = (await d()).grill;
      await tap(page, 'grill', 2);
      expect((await d()).grill).toBeGreaterThan(g0);
      await tap(page, 'open_burger', 4);
      expect((await d()).popup).toBe('burger');
      await tap(page, 'close', 4);
      expect((await d()).popup).toBeNull();
      // 일시정지 → 추억 (영업 상태는 그대로) → 목록을 위로 끌어 넘긴다 → 뒤로
      await tap(page, 'pause', 20); expect(await scene(page)).toBe('pause');
      await tap(page, 'memories', 30); expect(await scene(page)).toBe('memories');
      const st = await page.evaluate(() => (window as unknown as { __gb: Gb }).__gb.stageRect());
      const s = st.w / 720, midX = st.x + 360 * s;
      await swipe(page, cdp, midX, st.y + 1000 * s, st.y + 500 * s);
      await steps(page, 60); // 관성
      await page.evaluate(() => { window.game!.press('Escape'); window.game!.step(10, true); });
      expect(await scene(page)).toBe('pause');
      expect(await page.evaluate(() => (window as unknown as { __gb: Gb }).__gb.p5.memUI.scroll[0] || 0)).toBeGreaterThan(50); // 끌어서 실제로 넘어갔다
      await tap(page, 'resume', 20); expect(await scene(page)).toBe('play');
      // 하루를 끝까지 (손님 응대는 시간으로) → 정산
      await page.evaluate(() => { const g = window.game!; let k = 0; while (g.scene === 'play' && k++ < 40000) { if ((g.state as { d: { modal?: unknown } }).d.modal) g.press('Digit1'); g.step(1, false); } g.step(1, true); });
      expect(await scene(page)).toBe('settle');
      // 대화 기록: 이야기 하나를 열고, 몇 줄 넘긴 뒤 '기록' 버튼을 길게 눌렀다 뗀다 (메뉴 버튼은 뗄 때 실행)
      await page.evaluate(() => { const gb = (window as unknown as { __gb: Gb & { arc: { startVN(e: unknown, o: string, done: () => void): void }; STORY: { events: Record<string, unknown[]> } } }).__gb; gb.arc.startVN(gb.STORY.events.seongdo[0], 'seongdo', () => { gb.G.scene = 'title'; }); window.game!.step(40, true); });
      for (let i = 0; i < 6; i++) await tap(page, 'next', 30);
      await steps(page, 1);
      const log = (await zoneAt(page, 'log'))!;
      // 눌렀다가 버튼 밖으로 끌어내 떼면 취소된다
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: log.cx, y: log.cy }] }); await steps(page, 3);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: log.cx, y: log.cy - 200 * s }] }); await steps(page, 3);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await steps(page, 4);
      expect(await scene(page)).toBe('event');
      await longPress(page, cdp, log.cx, log.cy, 800);
      expect(await scene(page)).toBe('backlog');
      const shot = () => page.evaluate(() => (document.querySelector('canvas') as HTMLCanvasElement).toDataURL().length + ':' + (document.querySelector('canvas') as HTMLCanvasElement).toDataURL().slice(-400));
      const before = await shot();
      await swipe(page, cdp, midX, st.y + 400 * s, st.y + 900 * s); // 아래로 끌기 = 지난 대사 쪽으로
      await steps(page, 60);
      expect(await shot()).not.toBe(before);
      expect(await scene(page)).toBe('backlog'); // 끌기는 누름이 아니다: 닫히지 않았다
      await page.evaluate(() => { window.game!.press('Escape'); window.game!.step(10, true); });
      expect(await scene(page)).toBe('event'); // 닫으면 대화로
      expectNoErrors(errors);
    });
  });
}

// 화면비: 세로 9:20(좁고 긴 폰), 9:16, 3:4(태블릿), 가로 폰, 접는 폰 펼침. 장면마다 그려진 모든 누름 영역의 가운데를 손가락으로 눌러
// 그 자리의 맨 위 영역(게임과 같은 규칙: 나중에 그린 것이 위)이 눌리는지 본다. 가운데와 네 귀퉁이 안쪽을 누른다. 영역을 실행하지는 않는다 (act 를 잠시 기록으로 바꾼다).
const ASPECTS: [string, number, number][] = [['9x20', 360, 800], ['9x16', 405, 720], ['3x4', 768, 1024], ['landscape', 915, 412], ['fold', 673, 841]];
for (const [tag, w, h] of ASPECTS) {
  test(`화면비 ${tag} (${w}x${h}): 누름 영역의 가운데·귀퉁이를 누르면 그 영역이 눌린다`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < h, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await open(page);
    // 여러 장면: 시작, 슬롯, 설정, 난이도, 파트너 선택, 영업, 일시정지
    const setups: [string, string][] = [
      ['title', ''],
      ['slots', `__gb.scenes.title.act('slots');`],
      ['settings', `__gb.scenes.title.act('back'); __gb.scenes.title.act('settings');`],
      ['diff', `window.game.press('Escape'); window.game.step(20, false); __gb.G.scene = 'title'; __gb.scenes.title.act('start');`],
      ['pick', `{ const g = window.game; let k = 0; g.press('Enter'); g.step(30, false); while (g.scene !== 'pick' && k++ < 500) { const v = g.state.vn, n = v && v.nodes[v.i]; g.press(g.scene === 'event' ? (n && n.c ? 'Digit2' : 'Space') : g.scene === 'tutor' ? 'Escape' : 'Enter'); g.step(8, false); } }`],
      ['play', `{ const g = window.game; g.press('Digit1'); g.step(40, false); let k = 0; while (g.scene === 'event' && k++ < 400) { const v = g.state.vn, n = v.nodes[v.i]; g.press(n && n.c ? 'Digit1' : 'Space'); g.step(8, false); } g.step(60 * 4, false); }`],
      ['pause', `window.game.press('KeyP'); window.game.step(30, false);`],
    ];
    let checked = 0;
    for (const [want, js] of setups) {
      if (js) await page.evaluate(js);
      await steps(page, 30);
      expect(await scene(page)).toBe(want === 'slots' || want === 'settings' ? (want === 'settings' ? 'settings' : 'title') : want);
      const zones = await page.evaluate(() => { const gb = (window as unknown as { __gb: Gb }).__gb; return gb.G.zones.filter(z => z.scene === gb.G.scene).map(z => ({ id: z.id, x: z.x, y: z.y, w: z.w, h: z.h })); });
      expect(zones.length).toBeGreaterThan(0);
      for (const z of zones) {
        // 무대 안에 보이는 몫의 가운데. 그 점에서 맨 위에 있는 영역이 기대값이다
        const x0 = Math.max(0, z.x), x1 = Math.min(720, z.x + z.w), y0 = Math.max(0, z.y), y1 = Math.min(1280, z.y + z.h);
        if (x1 - x0 < 2 || y1 - y0 < 2) continue;
        // 가운데와 네 귀퉁이 안쪽(무대 6px): 좌표가 조금만 어긋나도 귀퉁이에서 다른 영역이나 빈 곳이 눌린다
        const I = Math.min(6, (x1 - x0) / 4, (y1 - y0) / 4);
        for (const [px, py] of [[(x0 + x1) / 2, (y0 + y1) / 2], [x0 + I, y0 + I], [x1 - I, y0 + I], [x0 + I, y1 - I], [x1 - I, y1 - I]]) {
          const r = await page.evaluate(([px, py]) => {
            const gb = (window as unknown as { __gb: Gb }).__gb, st = gb.stageRect(), s = st.w / 720, sc = gb.scenes[gb.G.scene], got: string[] = [];
            let top = ''; for (let i = gb.G.zones.length - 1; i >= 0; i--) { const q = gb.G.zones[i]; if (q.scene === gb.G.scene && px >= q.x && px <= q.x + q.w && py >= q.y && py <= q.y + q.h) { top = q.id; break; } }
            const orig = sc.act; (window as unknown as { __rec: { orig: (id: string) => void; got: string[] } }).__rec = { orig, got };
            sc.act = (id: string) => { got.push(id); };
            return { cx: st.x + px * s, cy: st.y + py * s, top };
          }, [px, py]);
          await page.touchscreen.tap(r.cx, r.cy);
          const got = await page.evaluate(() => { window.game!.step(1, false); const rec = (window as unknown as { __rec: { orig: (id: string) => void; got: string[] } }).__rec, gb = (window as unknown as { __gb: Gb }).__gb; gb.scenes[gb.G.scene].act = rec.orig; window.game!.step(0, true); return rec.got; });
          expect(got, `${tag} ${want}: ${z.id} 의 (${Math.round(px)},${Math.round(py)})를 눌렀다`).toEqual(r.top ? [r.top] : []);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(150);
    expectNoErrors(errors);
    await ctx.close();
  });
}
