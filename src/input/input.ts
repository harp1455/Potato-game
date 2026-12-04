import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { canvas, nameInput, toStage } from '../core/screen';
import { startAudio } from '../audio/sfx';
// 입력, 소리, 화면 효과, 저장, 관계와 날짜
// ---- Input ------------------------------------------------------------------------------
export const down: Set<string> = new Set(), hit: Set<string> = new Set();
export const pressed = (code: Loose) => hit.has(code);
export const taps: { x: number; y: number }[] = []; export const press: Record<string, number> = {}; // 버튼이 눌린 직후의 눌림 애니메이션 (초)
/** 지금 포인터: 누르고 있는지와 화면 좌표(720x1280 기준). 끌어서 조작하는 위젯(설정 화면의 슬라이더)이 읽는다. 게임 규칙은 읽지 않는다. */
export const pointer = { down: false, x: 0, y: 0 };
function track(e: PointerEvent) { const q = toStage(e.clientX, e.clientY); pointer.x = q.x; pointer.y = q.y; } // 캔버스는 화면 전체를 덮는다: 무대 좌표는 core/screen.ts 의 toStage 가 낸다
// 탭 영역은 프레임마다 다시 등록된다: 객체와 자리 배열을 풀에서 꺼내 다시 쓴다 (프레임마다 새로 만들지 않는다)
const zonePool: { id: string; x: number; y: number; w: number; h: number; scene: string; rect: number[]; hold: boolean }[] = []; let zoneN = 0, zoneOff = false;
/** 지금 손가락이 누르고 있는 버튼(떼면 실행되는 것)의 id. 없으면 ''. 눌린 모습을 그리는 데만 쓴다. */
export const held = { id: '', x: 0, y: 0 };
/** 켜 두면 zone() 이 아무것도 등록하지 않는다: 닫히는 중인 팝업처럼 보이기만 하고 눌리면 안 되는 것을 그릴 때. 반드시 다시 끈다. */
export function zoneMute(on: boolean) { zoneOff = on; }
function zoneAt(x: number, y: number) { for (let i = G.zones.length - 1; i >= 0; i--) { const z = G.zones[i]; if (z.scene === G.scene && x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z; } return null; }
/** 한 프레임을 그리기 시작할 때: 지난 프레임의 탭 영역을 비운다. */
export function zonesBegin() { zoneN = 0; G.zones.length = 0; G.zoneRects = {}; }
/** 탭 영역을 등록한다. hold 가 true 면 누른 순간이 아니라 그 위에서 손을 뗄 때 실행된다 (메뉴 버튼). 영업 중 조작처럼 바로 반응해야 하는 것은 false. */
export function zone(id: string, x: number, y: number, w: number, h: number, hold = false) {
  if (zoneOff) return;
  const z = zonePool[zoneN] || (zonePool[zoneN] = { id, x, y, w, h, scene: '', rect: [0, 0, 0, 0], hold: false }); zoneN++;
  z.id = id; z.x = x; z.y = y; z.w = w; z.h = h; z.scene = G.scene; z.hold = hold;
  z.rect[0] = x; z.rect[1] = y; z.rect[2] = w; z.rect[3] = h;
  G.zones.push(z); G.zoneRects[id] = z.rect;
}
addEventListener('keydown', e => {
  startAudio();
  if (e.isComposing) return;
  if (e.target === nameInput && e.code !== 'Enter') return;
  if (!e.repeat) { down.add(e.code); hit.add(e.code); }
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => down.delete(e.code));
canvas.addEventListener('pointerdown', e => {
  startAudio();
  track(e); pointer.down = true;
  const q = toStage(e.clientX, e.clientY), z = zoneAt(q.x, q.y);
  if (z && z.hold) { held.id = z.id; held.x = q.x; held.y = q.y; } // 떼면 실행되는 버튼: 눌린 모습만 보이고, 손을 뗄 때 탭으로 넘긴다
  else { held.id = ''; taps.push(q); }
  e.preventDefault();
});
addEventListener('pointerdown', () => startAudio());
addEventListener('pointermove', e => { if (pointer.down) track(e); });
for (const up of ['pointerup', 'pointercancel'] as const) addEventListener(up, e => {
  if (pointer.down) track(e); pointer.down = false;
  if (held.id) { // 같은 버튼 위에서 뗐을 때만 실행한다 (밖으로 끌고 나가서 떼면 취소)
    const q = toStage(e.clientX, e.clientY), z = up === 'pointerup' ? zoneAt(q.x, q.y) : null;
    if (z && z.id === held.id) taps.push({ x: held.x, y: held.y });
    held.id = '';
  }
});
addEventListener('blur', () => { down.clear(); pointer.down = false; held.id = ''; });
// 마우스 휠: 목록 화면(추억, 대화 기록, 설정)이 읽는다. 장면이 바뀌면 쌓인 값을 버린다 (다른 화면에서 굴린 것이 넘어오지 않게)
const wheelAcc = { dy: 0, scene: '' };
canvas.addEventListener('wheel', e => {
  const k = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1; // 줄 · 쪽 단위로 오는 휠
  if (wheelAcc.scene !== G.scene) { wheelAcc.dy = 0; wheelAcc.scene = G.scene; }
  wheelAcc.dy += e.deltaY * k; e.preventDefault();
}, { passive: false });
/** 이 장면에서 쌓인 휠 이동을 꺼내고 비운다 (아래로 굴리면 양수, CSS px). 다른 장면에서 굴린 것은 0. */
export function takeWheel(): number {
  if (wheelAcc.scene !== G.scene) { wheelAcc.dy = 0; wheelAcc.scene = G.scene; return 0; }
  const d = wheelAcc.dy; wheelAcc.dy = 0; return d;
}
/** 지금 손가락이 누르고 있는 버튼의 탭을 취소한다 (목록을 끌기 시작했을 때: 손을 떼도 실행되지 않는다). */
export function cancelHeld() { held.id = ''; }
