import { STORY } from '../content/index';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { W } from '../core/env';
import { UI, clear, fillRect, text, uiCard, uiIcon, uiScrim } from '../render/art';
import { FIG_PEOPLE, drawBolt, drawBunny, drawCoin, drawCrewBust, drawCustomer, drawHeart, drawItem, drawStar } from '../render/figures';
import { muted, setMuted } from '../audio/sfx';
import { CREW_IDS } from '../relationship/rel';
import { ITEMS, ingName, itemName } from '../shop/day';
import { popEnd, popIn, stagger, uiBtn } from '../render/widgets';
import { scenes } from './registry';
import { openSettings } from './settings';
import { openMemories } from './memories';
import { drawPlay } from './play';
import { FS } from '../render/tokens';
// 장면: 그림 확인용, 일시정지
scenes.figures = {
  keys: {}, act() {},
  update(dt: number) { G.state.t += dt; },
  draw() {
    clear(UI.paper);
    const cap = (s: Loose, x: number, y: number) => text(s, x, y, FS.xs, UI.ink2, 'center', true), title = (s: Loose, y: number) => { text(s, 36, y, FS.lg, UI.ink, 'left', true); fillRect(36, y + 22, W - 72, 1.5, UI.line); };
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
  keys: { KeyP: 'resume', Escape: 'resume', Enter: 'resume', KeyO: 'settings', KeyG: 'memories' },
  act(id: string) { if (id === 'resume') G.scene = 'play'; else if (id === 'mute') setMuted(!muted); else if (id === 'settings') openSettings('pause'); else if (id === 'memories') openMemories('pause'); },
  update() {},
  draw() {
    drawPlay(); G.zones = []; G.zoneRects = {};
    uiScrim();
    popIn(stagger(0), W / 2, 640); // 팝업 뜸: 카드가 제자리에서 살짝 커지며 나타난다
    uiCard(110, 410, 500, 472);
    text('일시정지', 360, 492, FS.xl, UI.ink, 'center', true);
    uiBtn('resume', 150, 564, 420, 96, '계속하기', 'primary');
    uiBtn('mute', 150, 680, 202, 84, muted ? '소리 켜기' : '소리 끄기', 'ghost', { size: FS.md });
    uiBtn('settings', 368, 680, 202, 84, '설정', 'ghost', { size: FS.md });
    uiBtn('memories', 150, 780, 420, 84, STORY.p5Ui.pause.memories, 'ghost', { size: FS.md }); // 추억: 본 장면 다시보기 (영업 상태는 그대로)
    popEnd();
  },
};
