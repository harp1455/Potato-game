// 시각 회귀 (npm run test:visual). 공개 빌드 한 파일(dist-public-single/index.html)을 디스크에서 열고
// 핵심 화면을 고정 시드·고정 시각·?manual=1(스텝으로만 움직임)로 찍어 tests/visual/__screenshots__/ 의 기준과 비교한다.
// 브라우저는 playwright.config.ts 와 같은 것을 쓴다 (PAGE_SHOT_BROWSER, CI 에서는 Playwright 가 받은 크로미움).
import { defineConfig } from '@playwright/test';
import base from './playwright.config';

export default defineConfig({
  testDir: 'tests/visual',
  // 플랫폼마다 글꼴 대체가 달라서 기준을 따로 둔다 (지금 있는 것은 linux).
  // CI(GitHub 러너, Playwright 가 받은 크로미움)는 개발 컨테이너의 크로미움과 판이 달라 글자 안티에일리어싱이
  // 화면당 화소 약 1% 씩 다르다(2026-12-04, CI 156.0.8078.4 / 컨테이너 158.0.8127.36, 26/33장 실패, diff 는 글자 가장자리뿐).
  // 오차를 넓히면 색 바뀜을 못 잡으므로, CI 는 CI 에서 찍은 기준(linux-ci/)과 비교한다.
  snapshotPathTemplate: '{testDir}/__screenshots__/{platform}' + (process.env.CI ? '-ci' : '') + '/{arg}{ext}',
  forbidOnly: !!process.env.CI,
  workers: 1,
  timeout: 240_000,
  expect: {
    toHaveScreenshot: {
      // 허용 오차: 화소 하나의 색 차이 문턱 0.02(YIQ). 0.1 로는 브랜드색을 #ffc62e → #ffb62e 로 바꾼 것을 한 장도 못 잡았고, 0.02 에서는 잡았다, 화면당 다른 화소 0.2% 까지.
      // 같은 컨테이너에서는 두 번 찍은 PNG 가 바이트까지 같았다(production/qa/evidence/qa-phase5/visual.md).
      // 여유는 크로미움 판이 다른 CI 의 안티에일리어싱 차이 몫이다.
      threshold: 0.02,
      maxDiffPixelRatio: 0.002,
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
    },
  },
  use: {
    ...base.use,
    viewport: { width: 540, height: 960 },
    deviceScaleFactor: 1,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
  },
});
