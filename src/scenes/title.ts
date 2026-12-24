import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { FONT_DISPLAY, FONT_NUM, TOUCH, W } from '../core/env';
import { backdropPaint } from '../core/backdrop';
import { ctx, nameInput, view } from '../core/screen';
import { ART } from '../assets/art';
import { UI, clamp, easeBack, easeOut, fillRect, text, uiBands, uiCard } from '../render/art';
import { drawBunny, drawCrewBust } from '../render/figures';
import { activeSlot, hasSave, loadSave, newSave, noSaves, slotList, useSlot, wipeSave } from '../save/save';
import { closeSlots, drawSlots, openSlots, progress, slotsAct, slotsUI } from './slots';
import type { SlotFlow } from './slots';
import { CREW_IDS } from '../relationship/rel';
import { seasonOf } from '../shop/calendar';
import { artKey, drawChar, drawChibiLive, enter, enterEnd, fitSize, menuText, stagger, uiBtn } from '../render/widgets';
import { reset, scenes } from './registry';
import { boot } from '../core/boot';
import { drawLoading } from '../render/loading';
import { startTutor } from './tutor';
import { openDiff } from './growth';
import { goMorning, resumeClosing } from '../narrative/vn';
import { seedGiven } from '../hook';
import { hash32 } from '../game/rng';
import { openSettings } from './settings';
import { openMemories } from './memories';
import { FS, R } from '../render/tokens';
import { uiText } from '../settings/index';
// 바탕과 아래 판은 화면 전체(view 범위)에 그린다: 무대 밖 띠에서도 줄무늬와 판이 끊기지 않는다
function titleBack(t: number) { // 브랜드색 한 가지 + 천천히 흐르는 옅은 띠
  fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0, UI.brand);
  ctx.globalAlpha = 0.38; uiBands(view.x0, view.y0, view.x1, 800, UI.brandL, t); ctx.globalAlpha = 1;
}
function titleSheet() { // 아래 크림색 판: 화면 아래 끝까지. 양옆에 띠가 있으면 화면 폭 전체로 (모서리를 둥글리지 않는다)
  const wide = view.x0 < -0.5 || view.x1 > W + 0.5;
  ctx.fillStyle = UI.paper; ctx.beginPath();
  if (wide) ctx.rect(view.x0, 760, view.x1 - view.x0, view.y1 - 760); else ctx.roundRect(0, 760, W, view.y1 - 760 + 40, 40);
  ctx.fill();
}
// 장면: 시작 화면
const TT = { // 시작 화면의 글자
  line: '이태원 버거집에서 일하고, 크루와 연애해요', name: '이름', nameNew: '새 게임에서 쓸 이름', start: '새 게임', go: '이어하기', how: '주문 보고, 만들어서, 손님한테 내면 돼요',
};
const FOOT = 846; // 키 비주얼 그림의 아래 끝 (판 뒤로 내려간다)
let titleCrew: Loose = null; // 시작 화면에 서는 크루 한 명. 열 때마다 달라진다 (보이는 것에만 쓰는 값이라 게임 난수와 무관)
// 새 게임과 이어하기: 시작 화면의 버튼과 저장 슬롯 화면(scenes/slots.ts)이 같이 쓴다
const flow: SlotFlow = {
  begin(slot: number) { // 그 슬롯을 비우고 새 게임
    useSlot(slot); wipeSave(slot); closeSlots(); reset();
    // 사건·목표 시드의 바탕: 새 게임마다 다르게 (같은 이름이어도 사건 순서가 달라진다). ?seed= 로 연 점검 실행만 이름에서 만들어 재생이 흔들리지 않게 한다.
    // 정한 값은 저장에 남으므로 이어 할 때는 같은 순서가 이어진다.
    const nm = (nameInput.value || '').trim().slice(0, 8), salt = seedGiven() ? null : (() => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { return Date.now(); } })();
    G.state.save = newSave(nm, salt === null ? undefined : hash32((nm || '신입') + ':new:' + salt));
    openDiff(); // 난이도 선택 → 인트로 → 성도의 연습 제안 → (연습) → 파트너 선택 (js/scenes-tutor.js)
  },
  resume(slot: number) {
    const s = loadSave(slot); if (!s) return false;
    useSlot(slot); closeSlots(); reset();
    G.state.save = s; G.curSeason = seasonOf(s); if (s.day > tune.weekDays) G.scene = 'results'; else if (!resumeClosing()) goMorning();
    return true;
  },
};
/** 이름 입력 칸을 보일 때인가: 시작 화면의 첫 화면에서만 (슬롯 화면에서는 숨긴다). */
export function titleShowsName() { return !slotsUI.open; }
scenes.title = {
  keys: { Enter: 'enter', KeyC: 'continue', Escape: 'back', KeyO: 'settings', KeyG: 'memories' },
  /** 뒤로 가기: 슬롯 화면이 열려 있으면 그것을 닫는다. 첫 화면에서는 갈 곳이 없다(false: 앱 껍데기가 앱을 뒤로 보낸다). */
  back() { if (!slotsUI.open) return false; slotsAct('back', flow); return true; },
  act(id: string) {
    if (slotsUI.open) { slotsAct(id === 'enter' ? 'start' : id, flow); return; }
    if (id === 'enter') id = hasSave() ? 'continue' : 'start'; // Enter 는 가장 큰 버튼: 이어 할 저장이 있으면 이어하기, 없으면 새 게임
    if (id === 'start') { // 저장이 하나도 없으면 묻지 않고 슬롯 1 에서 시작한다. 있으면 슬롯을 고르게 한다 (덮어쓸 때는 확인 창)
      if (noSaves()) flow.begin(1);
      else { const free = slotList().find(s => s.state === 'empty'); openSlots(free ? free.slot : activeSlot() || 1, '새 게임을 시작할 슬롯을 골라 주세요'); }
    } else if (id === 'slots') openSlots(activeSlot() || 1);
    else if (id === 'settings') openSettings('title');
    else if (id === 'memories') openMemories('title');
    else if (id === 'practice') { // 연습 다시 하기: 저장은 그대로 두고 연습만 하고 돌아온다
      const s = loadSave(); if (!s) return;
      useSlot(0); reset(); G.state.save.name = s.name; startTutor('replay');
    } else if (id === 'continue') { // 마지막으로 하던 슬롯을 이어서 한다. 불러올 수 없으면 슬롯 화면으로
      const slot = activeSlot();
      if (!slot || !flow.resume(slot)) { if (!noSaves()) openSlots(1); }
    }
  },
  update(dt: number) { G.state.t += dt; },
  draw() {
    if (slotsUI.open) { drawSlots(); return; }
    const t = G.state.t, T = G.state.sceneT, has = hasSave();
    titleBack(t); backdropPaint('title:' + t, () => { titleBack(t); titleSheet(); });
    // 키 비주얼: 크루 한 명이 크게 서고, 아래를 크림색 판이 덮는다. 그림이 없으면 버니를 크게
    if (artKey('seongdo', 'smile')) {
      if (!titleCrew) { const pool = CREW_IDS.filter(id => artKey(id, 'smile')); titleCrew = pool[Math.floor(Date.now() / 1000) % pool.length]; }
      const F = ART.face && ART.face[titleCrew] && ART.face[titleCrew][artKey(titleCrew, 'smile')], S = tune.titleCrewSize;
      const p = easeOut((T - 0.12) / tune.titleCrewIn), sway = Math.sin(t * 1.3) * 0.004;
      ctx.globalAlpha = p; ctx.save(); ctx.translate(360, FOOT); ctx.scale(1, 1 + sway); ctx.translate(-360, -FOOT);
      drawChar(titleCrew, 'smile', 360 - (F ? (F[0] - 0.5) * S : 0), FOOT + (1 - p) * 40, S); // 얼굴이 화면 가운데에 오게
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      const p = easeOut((T - 0.12) / tune.titleCrewIn);
      ctx.globalAlpha = p; drawBunny(360, 588 + (1 - p) * 36 + Math.sin(t * 1.6) * 5, 4.4); ctx.globalAlpha = 1;
    }
    // 함께 일하는 여섯 명: 판의 위 끝에서 작게 고개를 내민다 (판이 아래를 덮는다) (큰 한 명은 열 때마다 바뀐다)
    CREW_IDS.forEach((id, i) => { const p = easeOut((T - 0.3 - i * 0.05) / tune.titleCrewIn); if (p <= 0) return; const cx = 85 + i * 110, by = 776 + (1 - p) * 60; ctx.globalAlpha = p; if (ART.chibi && ART.chibi[id]) drawChibiLive(id, cx, by, 108, { phase: i * 1.1 }); else drawCrewBust(id, cx, by - 46, 0.3, 'smile'); ctx.globalAlpha = 1; });
    titleSheet();
    // 로고: 위에서 떨어져 앉는다. 외곽선 없이 아래 6px 단색 그림자 하나
    const lp = clamp(T / tune.titleLogoIn, 0, 1), ly = 132 - (1 - easeBack(lp)) * 150;
    ctx.globalAlpha = clamp(lp * 3, 0, 1);
    ctx.font = `150px ${FONT_DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = UI.navy; ctx.fillText('골든번', 360, ly + 6); ctx.fillStyle = UI.cherry; ctx.fillText('골든번', 360, ly);
    ctx.font = `40px ${FONT_NUM}`; ctx.fillStyle = UI.navy; ctx.fillText('GOLDEN BUN', 360, ly + 98);
    const lw = fitSize(TT.line, uiText(FS.md), 600, true), tw = ctx.measureText(TT.line).width + 48; // 어떤 게임인지 한 줄: 남색 띠에 흰 글자
    ctx.fillStyle = UI.navy; ctx.beginPath(); ctx.roundRect(360 - tw / 2, ly + 138, tw, 50, R.pill); ctx.fill(); text(TT.line, 360, ly + 164, lw, UI.white, 'center', true);
    ctx.globalAlpha = 1;
    // 아래 판: 이름, 버튼, 안내. 불러오는 동안에는 막대만 보인다
    if (!boot.done) drawLoading(360, 950, 360);
    else {
      enter(stagger(0));
      text(has ? TT.nameNew : TT.name, 360, 812, FS.xs, UI.ink2, 'center');
      uiCard(190, 832, 340, 72, { r: R.md, shadow: 0 }); // 이름 입력 칸의 자리: DOM 입력 칸이 정확히 이 위에 겹친다 (js/core.js 의 fit)
      enterEnd();
      enter(stagger(1)); // 가장 큰 버튼은 하나: 이어 할 저장이 있으면 이어하기, 없으면 새 게임
      if (has) {
        uiBtn('continue', 150, 924, 420, 100, TT.go, 'primary', { size: FS.xl });
        const s = slotList().find(x => x.slot === activeSlot()); if (s) menuText(`${s.name} · ${progress(s)}`, 360, 1050, FS.sm, UI.ink2, 'center', false, 620); // 어느 저장을 잇는지
      } else uiBtn('start', 150, 928, 420, 100, TT.start, 'primary', { size: FS.xl });
      enterEnd();
      enter(stagger(1)); uiBtn('slots', 556, 836, 140, 64, '저장 슬롯', 'ghost', { size: FS.sm }); uiBtn('settings', 24, 836, 140, 64, '설정', 'ghost', { size: FS.sm }); enterEnd(); // 양옆 버튼은 이름 칸과 가운데 줄이 같다 (y 868)
      enter(stagger(2));
      if (has) { // 새 게임 · 연습 다시 하기 · 추억 (추억은 저장이 없어도 이 기기에서 본 장면이 남아 있으면 볼 수 있다)
        uiBtn('start', 40, 1078, 204, 80, TT.start, 'ghost', { size: FS.sm });
        uiBtn('practice', 258, 1078, 204, 80, STORY.tutorial.ui.replay, 'ghost', { size: FS.sm });
        uiBtn('memories', 476, 1078, 204, 80, STORY.p5Ui.title.memories, 'ghost', { size: FS.sm });
      } else uiBtn('memories', 260, 1056, 200, 84, STORY.p5Ui.title.memories, 'ghost', { size: FS.sm });
      enterEnd();
    }
    const gy = 1192;
    menuText(TT.how, 360, gy, FS.xs, UI.ink2, 'center', false, 680);
    if (!TOUCH) text('PC: B 조립대 · Q~U 재료 · A S D 구역 · F 콘 · H 도움 · Z C 잡담 · 1~4 손님', 360, gy + 30, FS.xs, UI.ink2); // 키보드 안내는 키보드가 있을 때만
    text('v' + __GB_VERSION__, 360, 1254, FS.xs, UI.ink2); // 버전은 package.json 한 곳에서 (vite.config.ts 가 넣는다)
  },
};
