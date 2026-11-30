// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 장면: 그림 확인용, 일시정지
'use strict';
scenes.figures = {
  keys: {}, act() {},
  update(dt) { state.t += dt; },
  draw() {
    checker(0, 0, W, H, 60, C.paper, '#e3f7f1');
    text('손님', W / 2, 40, 28, C.ink, 'center', true);
    CUSTOMER_NAMES.forEach((n, i) => { drawCustomer(i, 76 + i * 118, 270, ['happy', 'ok', 'angry', 'ok', 'happy'][i], 0.8); text(n, 76 + i * 118, 296, 20, C.ink); });
    drawItem('bag', 664, 220, 0.9); text('배달', 664, 296, 20, C.ink);
    text('크루 (임시 스탠딩)', W / 2, 344, 28, C.ink, 'center', true);
    CREW_IDS.forEach((id, i) => {
      const x = 130 + (i % 3) * 230, y = 500 + Math.floor(i / 3) * 250;
      drawCrewBust(id, x, y, 0.62, ['smile', 'neutral', 'neutral', 'smile', 'smile', 'smile'][i]); text(STORY.crew[id].name, x, y + 112, 22, C.ink, 'center', true);
    });
    text('메뉴와 재료', W / 2, 900, 28, C.ink, 'center', true);
    ITEMS.forEach((id, i) => { drawItem(id, 56 + i * 101, 980, 0.9); text(itemName(id).replace('골든번(피클 빼기)', '피클 빼기').replace('아이스크림 콘', '콘'), 56 + i * 101, 1044, 20, C.ink); });
    Object.keys(STORY.ingredients).forEach((id, i) => { drawItem(id, 66 + i * 118, 1120, 0.8); text(STORY.ingredients[id], 66 + i * 118, 1172, 20, C.ink); });
    drawBunny(360, 1226, 0.9);
  },
};

scenes.pause = {
  keys: { KeyP: 'resume', Escape: 'resume', Enter: 'resume' },
  act(id) { if (id === 'resume') scene = 'play'; else if (id === 'mute') setMuted(!muted); },
  update() {},
  draw() {
    drawPlay(); zones = []; zoneRects = {};
    ctx.fillStyle = 'rgba(26,38,52,0.78)'; ctx.fillRect(0, 0, W, H);
    textO('일시정지', 360, 470, 60, C.white, C.ink, 10);
    labelBtn('resume', 150, 570, 420, 104, '계속하기', C.sun, C.sunD, 36);
    labelBtn('mute', 150, 704, 420, 90, muted ? '소리 켜기' : '소리 끄기', C.white, C.steel, 30, false);
  },
};
