// 무대 밖 띠의 바탕: 화면이 9:16 보다 길거나 넓을 때 720×1280 무대 밖에 남는 곳을 그 장면의 바탕으로 채운다.
// 장면은 그리는 동안 backdrop() 이나 backdropImage() 로 바탕을 알린다. clear(), drawLoc(), uiScrim() 은 알아서 알린다.
// 전부 보이는 것만 다룬다: 게임 상태(G.state)에는 닿지 않는다.
import { tune } from '../config';
import { H, W } from './env';
import { ctx, view } from './screen';

const NAVY = '#16202b'; // 아무 장면도 바탕을 알리지 않았을 때 (index.html 의 body 색)
const cur = { side: NAVY, top: NAVY, bottom: NAVY, img: null as HTMLImageElement | null, scrim: 0, on: false, paint: null as (() => void) | null, paintKey: '' };
let lastKey = '', stale = true;

/** 한 프레임을 그리기 시작할 때: 장면이 알린 바탕을 비운다. */
export function backdropBegin(): void { cur.img = null; cur.scrim = 0; cur.on = false; cur.paint = null; cur.paintKey = ''; }
/**
 * 무대 밖 띠를 채울 색. color 는 양옆, o.top · o.bottom 은 위아래 띠(없으면 color).
 * 예: backdrop(UI.brand, { bottom: UI.paper })  // 위는 브랜드색, 아래는 크림색 판이 이어진다
 */
export function backdrop(color: string, o: { top?: string; bottom?: string } = {}): void {
  cur.side = color; cur.top = o.top || color; cur.bottom = o.bottom || color; cur.img = null; cur.on = true;
}
/**
 * 배경 그림이 있는 장면: 그 그림을 화면 전체에 cover 로 넓혀 띠에 깔고 어둡게 한 겹 덮는다 (세기는 tune.bleedDim).
 * 예: backdropImage(getImg(ART.bg.street))
 */
export function backdropImage(im: HTMLImageElement | null): void { if (im) { cur.img = im; cur.on = true; } }
/**
 * 띠를 장면이 직접 그린다: 무대 안의 바탕과 무늬가 띠까지 끊기지 않고 이어져야 할 때 (줄무늬, 머리 색 띠, 아래 판).
 * paint 는 view 범위(view.x0~x1, view.y0~y1)를 무대 좌표로 칠한다. 띠 밖은 잘려 나간다. key 가 직전과 같으면 다시 칠하지 않는다.
 * 예: backdropPaint('title:' + t, () => drawTitleBack(t))
 */
export function backdropPaint(key: string, paint: () => void): void { cur.paint = paint; cur.paintKey = key; cur.on = true; }
/** 화면 가림(uiScrim)을 띠에도 같은 세기로 덮는다. a = 0~1. 예: backdropScrim(0.6) */
export function backdropScrim(a: number): void { cur.scrim = Math.max(cur.scrim, Math.min(1, a)); }
/** 띠에 그린 것이 낡았다 (번쩍·가림막이 띠 위를 지나갔거나 화면 크기가 바뀌었다): 다음 프레임에 다시 채운다. */
export function backdropStale(): void { stale = true; }

/**
 * 띠를 채운다. 장면을 그린 뒤, 무대 클립을 푼 상태에서 부른다. 바탕이 직전 프레임과 같으면 다시 칠하지 않는다.
 * scrimColor = 화면 가림의 색 (render/art.ts 의 UI.scrim).
 */
export function backdropDraw(scrimColor: string): void {
  if (!view.bleed) return;
  const key = cur.side + cur.top + cur.bottom + (cur.img ? cur.img.src.length + ':' + cur.img.src.slice(-24) : '') + '|' + cur.paintKey + '|' + cur.scrim + '|' + view.epoch + '|' + view.x0 + ',' + view.y0 + ',' + view.x1 + ',' + view.y1 + ',' + view.r;
  if (key === lastKey && !stale) return;
  lastKey = key; stale = false;
  const x0 = view.x0, y0 = view.y0, vw = view.x1 - x0, vh = view.y1 - y0;
  ctx.save();
  ctx.beginPath(); ctx.rect(x0, y0, vw, vh); ctx.rect(0, 0, W, view.hc); ctx.clip('evenodd'); // 무대 쪽 경계는 main.ts 의 무대 클립과 같은 픽셀 줄 (view.hc)
  ctx.globalAlpha = 1;
  if (cur.paint) cur.paint();
  else if (cur.img && cur.img.naturalWidth) {
    const im = cur.img, k = Math.max(vw / im.naturalWidth, vh / im.naturalHeight);
    ctx.drawImage(im, x0 + (vw - im.naturalWidth * k) / 2, y0 + (vh - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
    ctx.globalAlpha = tune.bleedDim; ctx.fillStyle = NAVY; ctx.fillRect(x0, y0, vw, vh); ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = cur.side; ctx.fillRect(x0, y0, vw, vh);
    if (cur.top !== cur.side && y0 < 0) { ctx.fillStyle = cur.top; ctx.fillRect(0, y0, W, -y0); } // 위아래 띠는 무대 폭만큼: 모서리는 양옆 색
    if (cur.bottom !== cur.side && view.y1 > H) { ctx.fillStyle = cur.bottom; ctx.fillRect(0, H, W, view.y1 - H); }
  }
  if (cur.scrim > 0) { ctx.globalAlpha = cur.scrim; ctx.fillStyle = scrimColor; ctx.fillRect(x0, y0, vw, vh); ctx.globalAlpha = 1; }
  ctx.restore();
}
