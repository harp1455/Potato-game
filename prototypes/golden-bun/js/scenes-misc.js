// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 장면: 그림 확인용, 일시정지
'use strict';
scenes.figures = {
  keys: {}, act() {},
  update(dt) { state.t += dt; },
  draw() {
    clear(UI.paper);
    const cap = (s, x, y) => text(s, x, y, 20, UI.ink2, 'center', true), title = (s, y) => { text(s, 36, y, 26, UI.ink, 'left', true); fillRect(36, y + 22, W - 72, 1.5, UI.line); };
    title('손님 10종 · 기분 3가지', 30);
    FIG_PEOPLE.forEach((K, i) => { // art-figures.js 의 손님 열 명: 줄마다 다섯, 기분을 돌려 가며
      const x = 84 + (i % 5) * 138, y = 180 + Math.floor(i / 5) * 170;
      drawCustomer(i, x, y, ['happy', 'ok', 'angry'][(i + Math.floor(i / 5)) % 3], 0.74); cap(K.name, x, y + 36);
    });
    title('크루 (스탠딩이 없을 때의 흉상)', 428);
    CREW_IDS.forEach((id, i) => {
      const x = 84 + i * 110;
      drawCrewBust(id, x, 540, 0.36, ['smile', 'neutral', 'neutral', 'smile', 'smile', 'smile'][i % 6]); cap(STORY.crew[id].name, x, 612);
    });
    title('메뉴', 650);
    ITEMS.concat('bag').forEach((id, i) => { drawItem(id, 62 + i * 85, 730, 0.86); cap(id === 'bag' ? '배달' : itemName(id).replace('골든번(피클 빼기)', '피클 빼기').replace('아이스크림 콘', '콘').replace('골든번버거', '골든번'), 62 + i * 85, 792); });
    title('재료', 836);
    Object.keys(STORY.ingredients).concat('special', 'trash').forEach((id, i) => { drawItem(id, 62 + i * 85, 912, 0.8); cap(id === 'trash' ? '버리기' : ingName(id), 62 + i * 85, 966); });
    title('아이콘', 1010);
    drawBunny(80, 1100, 0.9); drawStar(200, 1096, 34, UI.brand, -0.15); drawCoin(300, 1096, 28); drawHeart(400, 1096, 1.6); drawBolt(490, 1096, 1.5, true); drawBolt(560, 1096, 1.5, false);
    ['pin', 'heart', 'bolt', 'clock', 'coin', 'star', 'check', 'lock', 'skip', 'auto', 'log', 'pause', 'close', 'arrow'].forEach((n, i) => uiIcon(n, 60 + i * 46, 1200, 26, UI.ink));
  },
};

scenes.pause = {
  keys: { KeyP: 'resume', Escape: 'resume', Enter: 'resume' },
  act(id) { if (id === 'resume') scene = 'play'; else if (id === 'mute') setMuted(!muted); },
  update() {},
  draw() {
    drawPlay(); zones = []; zoneRects = {};
    uiScrim();
    const p = stagger(0);
    enter(p);
    uiCard(110, 430, 500, 372);
    uiIcon('pause', 360, 482, 30, UI.ink3); text('일시정지', 360, 530, 36, UI.ink, 'center', true);
    uiBtn('resume', 150, 584, 420, 96, '계속하기', 'primary');
    uiBtn('mute', 150, 700, 420, 76, muted ? '소리 켜기' : '소리 끄기', 'ghost', { size: 26 });
    enterEnd();
  },
};
