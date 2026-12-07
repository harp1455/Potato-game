// 장면: 설정. 시작 화면과 일시정지에서 들어오고, 온 곳으로 돌아간다.
// 여기의 상태는 보이는 것에만 쓴다(모듈 변수): G.state 는 건드리지 않는다. 일시정지에서 들어와도 영업 상태는 그대로다.
// 생김새는 저장 슬롯 화면(scenes/slots.ts)과 같은 규칙: 크림 바탕, 흰 카드, 왼쪽 위 '뒤로', 가운데 제목.
// 5단계: 줄이 늘어 목록이 세로로 넘친다 (끌기 · 휠 · 키보드 포커스로 넘긴다). 머리(뒤로 · 제목 · 기본값으로)와 아래 안내는 고정.
// 글자는 src/content/memories-ui.ts (STORY.p5Ui.settings).
import { STORY } from '../content/index';
import { tune } from '../config';
import { G } from '../core/globals';
import { TOUCH, W } from '../core/env';
import { ctx } from '../core/screen';
import { UI, clamp, clear, easeOut, fillRect, setFont, text, uiBar, uiCard, uiIcon, uiTag } from '../render/art';
import { down, pointer, zone } from '../input/input';
import { uiBtn } from '../render/widgets';
import { sfx } from '../audio/sfx';
import { haptic, hapticsSupported } from '../audio/haptic';
import { musicFor } from '../audio/bgm';
import { musicCredit } from '../audio/music';
import { vnPref } from '../narrative/vn';
import { AUTO_SPEEDS, TEXT_SIZES, TEXT_SPEEDS, VOLUME_STEP, getSettings, onSettings, resetSettings, saveSettings, setSettings, settingsPersist, stepIn, stepVolume, uiText } from '../settings/index';
import type { Settings } from '../settings/index';
import { scenes } from './registry';
import { FS, LW, MOTION, R } from '../render/tokens';
import { DIFFICULTY, GU } from '../shop/growth';
import { patchSave } from '../save/save';
import { makeScroller, scrollBar, scrollUpdate } from '../render/scroller';
import type { Loose } from '../core/types';

type SliderKey = 'master' | 'sfx' | 'bgm';
type ToggleKey = 'muted' | 'haptics' | 'calm' | 'auto' | 'contrast';
type SegKey = 'textSize' | 'textSpeed' | 'autoSpeed';
type Row = { kind: 'slider'; key: SliderKey; label: string } | { kind: 'toggle'; key: ToggleKey; label: string } | { kind: 'seg'; key: SegKey; label: string } | { kind: 'diff'; key: 'diff'; label: string };
interface Group { title: string; rows: Row[] }

const T = (): Loose => STORY.p5Ui.settings;
/** 고르는 줄의 값 목록과 이름표. */
const SEG_LIST: Record<SegKey, { list: readonly string[]; names: () => Record<string, string> }> = {
  textSize: { list: TEXT_SIZES, names: () => T().sizes },
  textSpeed: { list: TEXT_SPEEDS, names: () => T().speeds },
  autoSpeed: { list: AUTO_SPEEDS, names: () => T().autos },
};
// 자리: 카드는 양옆 32, 한 줄 96 (탭 영역이 한 줄 전체: 48dp). 슬라이더의 막대는 SL.x 에서 SL.w 만큼, 누르는 영역은 그보다 넉넉하게
const ROW_H = 96, CARD_X = 32, CARD_W = W - 64, SL = { x: 292, w: 284 }, SEG = { x: 268, x1: 664, gap: 8, h: 52 };
/** 목록이 보이는 칸 (머리 아래부터 아래 안내 위까지). */
const LIST = { top: 140, bottom: 1164 };
const scroller = makeScroller(LIST.top, LIST.bottom);

/** 설정 화면의 상태. from = 돌아갈 장면, focus = 키보드로 고른 줄, drag = 끌고 있는 슬라이더, contentH = 목록 전체 높이, rowY = 줄마다 목록 안의 위 끝. */
export const settingsUI: { from: string; focus: number; kbd: boolean; drag: SliderKey | null; t: number; hold: number; msg: string; msgT: number; knob: Record<string, number>; contentH: number; rowY: number[] } =
  { from: 'title', focus: 0, kbd: false, drag: null, t: 0, hold: 0, msg: '', msgT: 0, knob: {}, contentH: 0, rowY: [] };

/** 설정 화면을 연다. from = 닫을 때 돌아갈 장면 (시작 화면이면 'title', 일시정지면 'pause'). */
export function openSettings(from: string) {
  const ui = settingsUI;
  ui.from = from; ui.focus = 0; ui.kbd = false; ui.drag = null; ui.t = 0; ui.hold = 0; ui.msg = ''; ui.knob = {};
  ui.focus = Math.max(0, rowsOf().findIndex(r => r.kind === 'slider' && r.key === 'sfx')); // 키보드의 첫 자리는 예전대로 효과음 줄
  scroller.s.y = 0; scroller.s.v = 0;
  sfx.tap();
  G.scene = 'settings';
}
/** 설정 화면을 닫고 온 곳으로 돌아간다 (뒤로 버튼, Escape, Android 뒤로 가기). */
export function closeSettings() {
  saveSettings(); settingsUI.drag = null;
  sfx.cancel();
  G.scene = scenes[settingsUI.from] ? settingsUI.from : 'title';
}

/** 화면에 나오는 묶음과 줄. 진동은 기기가 지원할 때만 보인다. */
export function settingsGroups(): Group[] {
  const L = T();
  const screen: Row[] = [{ kind: 'toggle', key: 'calm', label: L.calm }, { kind: 'toggle', key: 'contrast', label: L.contrast }];
  if (hapticsSupported()) screen.push({ kind: 'toggle', key: 'haptics', label: L.haptics });
  return [
    { title: GU().settings.group, rows: [{ kind: 'diff', key: 'diff', label: GU().settings.diff }] },
    { title: L.sound, rows: [{ kind: 'slider', key: 'master', label: L.master }, { kind: 'slider', key: 'sfx', label: L.sfx }, { kind: 'slider', key: 'bgm', label: L.bgm }, { kind: 'toggle', key: 'muted', label: L.muted }] },
    { title: L.talk, rows: [{ kind: 'seg', key: 'textSize', label: L.textSize }, { kind: 'seg', key: 'textSpeed', label: L.textSpeed }, { kind: 'toggle', key: 'auto', label: L.auto }, { kind: 'seg', key: 'autoSpeed', label: L.autoSpeed }] },
    { title: hapticsSupported() ? L.screenHaptic : L.screen, rows: screen },
  ];
}
const rowsOf = () => settingsGroups().flatMap(g => g.rows);

/** 난이도를 바꿀 수 있는가: 게임을 하고 있을 때만 (시작 화면에서 연 설정에서는 꺼져 있다). */
function diffOn() { return settingsUI.from !== 'title'; }
/** 난이도를 바꾼다: 설정 저장소가 아니라 그 저장 슬롯(save.diff)에 적고 바로 저장한다. 다음 근무부터 적용된다. */
function setDiff(k: number) {
  const id = DIFFICULTY.order[k]; if (!id || !diffOn() || G.state.save.diff === id) return;
  G.state.save.diff = id; patchSave(sv => { sv.diff = id; });
  sfx.tap(); say(GU().settings.note);
}
function say(msg: string) { settingsUI.msg = msg; settingsUI.msgT = settingsUI.t; }
function setVolume(key: SliderKey, v: number, save: boolean) {
  const before = getSettings()[key];
  setSettings({ [key]: v } as Partial<Settings>, save);
  if (getSettings()[key] !== before && key !== 'bgm') sfx.slide(); // 효과음·전체는 바뀐 크기를 바로 들려준다 (배경음은 틀고 있는 곡이 따라 바뀐다)
}
function toggle(key: ToggleKey, to?: boolean) {
  const v = to === undefined ? !getSettings()[key] : to;
  if (v === getSettings()[key]) return;
  setSettings({ [key]: v } as Partial<Settings>);
  sfx.tap();
  if (key === 'haptics' && v) haptic('ok'); // 켰을 때 한 번 울려 준다
}
function setSeg(key: SegKey, to: string | undefined) {
  if (!to || to === getSettings()[key]) return;
  setSettings({ [key]: to } as Partial<Settings>); sfx.tap();
}
function fromPointer(): number { return Math.round(clamp((pointer.x - SL.x) / SL.w, 0, 1) * 100 / VOLUME_STEP) * VOLUME_STEP; }
/** 키보드로 고른 줄의 값을 dir(-1, +1) 만큼 옮긴다. */
function nudge(row: Row, dir: number) {
  if (row.kind === 'slider') setVolume(row.key, stepVolume(getSettings()[row.key], dir), true);
  else if (row.kind === 'toggle') toggle(row.key, dir > 0);
  else if (row.kind === 'diff') setDiff(clamp(DIFFICULTY.order.indexOf(G.state.save.diff) + dir, 0, DIFFICULTY.order.length - 1));
  else setSeg(row.key, stepIn(SEG_LIST[row.key].list, getSettings()[row.key], dir));
}
/** 키보드로 고른 줄이 목록 칸 안에 보이게 넘긴다. */
function showFocus() {
  const y = settingsUI.rowY[settingsUI.focus];
  if (y === undefined) return;
  const s = scroller.s, vh = LIST.bottom - LIST.top;
  if (y - 48 < s.y) s.y = Math.max(0, y - 48);
  else if (y + ROW_H + 24 > s.y + vh) s.y = y + ROW_H + 24 - vh;
  s.v = 0;
}
/** 목록 칸 안에 보이는 부분만 탭 영역으로 둔다 (머리 · 아래 안내에 가려진 줄은 눌리지 않게). hold = 손을 뗄 때 실행 (끌기로 넘기다 실수로 누르지 않게). */
function zoneIn(id: string, x: number, y: number, w: number, h: number, hold: boolean) {
  const y0 = Math.max(y, LIST.top), y1 = Math.min(y + h, LIST.bottom);
  if (y1 - y0 > 8) zone(id, x, y0, w, y1 - y0, hold);
}

scenes.settings = {
  keys: { Escape: 'back', ArrowUp: 'k_up', ArrowDown: 'k_down', ArrowLeft: 'k_left', ArrowRight: 'k_right', Enter: 'k_ok', Space: 'k_ok' },
  back() { closeSettings(); return true; },
  act(id: string) {
    const ui = settingsUI, rows = rowsOf(), cur = rows[clamp(ui.focus, 0, rows.length - 1)];
    if (id === 'back') { closeSettings(); return; }
    if (id[0] === 'k' && id[1] === '_') { // 키보드: 위아래로 줄을 고르고 좌우로 값을 바꾼다
      if (!ui.kbd) { ui.kbd = true; showFocus(); if (id === 'k_up' || id === 'k_down') return; } // 처음 누르면 고른 줄만 보여 준다
      if (id === 'k_up') ui.focus = (ui.focus + rows.length - 1) % rows.length;
      else if (id === 'k_down') ui.focus = (ui.focus + 1) % rows.length;
      else if (id === 'k_left' || id === 'k_right') { nudge(cur, id === 'k_left' ? -1 : 1); ui.hold = 0; }
      else if (cur.kind === 'toggle') toggle(cur.key);
      else if (cur.kind === 'diff') setDiff((DIFFICULTY.order.indexOf(G.state.save.diff) + 1) % DIFFICULTY.order.length);
      else if (cur.kind === 'seg') { const L = SEG_LIST[cur.key].list, s = getSettings()[cur.key]; setSeg(cur.key, L[(L.indexOf(s) + 1) % L.length]); }
      showFocus();
      return;
    }
    ui.kbd = false;
    if (id === 'reset') { resetSettings(); sfx.confirm(); say(T().resetDone); }
    else if (id.startsWith('sl_')) { const key = id.slice(3) as SliderKey; ui.drag = key; ui.focus = rows.findIndex(r => r.key === key); setVolume(key, fromPointer(), false); }
    else if (id.startsWith('row_')) { const key = id.slice(4) as ToggleKey; ui.focus = rows.findIndex(r => r.key === key); toggle(key); }
    else if (id.startsWith('dif_')) { setDiff(Number(id.slice(4))); ui.focus = rows.findIndex(r => r.kind === 'diff'); }
    else if (id.startsWith('seg_')) { const [, key, k] = id.split('_') as [string, SegKey, string]; if (SEG_LIST[key]) { setSeg(key, SEG_LIST[key].list[Number(k)]); ui.focus = rows.findIndex(r => r.key === key); } }
  },
  update(dt: number) {
    const ui = settingsUI, s = getSettings();
    ui.t += dt;
    if (ui.drag) { // 끄는 동안에는 값만 바꾸고, 손을 떼면 저장한다
      if (pointer.down) setVolume(ui.drag, fromPointer(), false);
      else { saveSettings(); ui.drag = null; }
    }
    scrollUpdate(scroller, ui.contentH, dt, !ui.drag); // 슬라이더를 끄는 동안에는 목록이 움직이지 않는다
    // 좌우 키를 누르고 있으면 슬라이더가 이어서 움직인다
    const dir = (down.has('ArrowRight') ? 1 : 0) - (down.has('ArrowLeft') ? 1 : 0), rows = rowsOf(), cur = rows[clamp(ui.focus, 0, rows.length - 1)];
    if (dir && ui.kbd && cur.kind === 'slider') {
      ui.hold += dt;
      if (ui.hold >= tune.setRepeatWait + tune.setRepeatGap) { ui.hold -= tune.setRepeatGap; nudge(cur, dir); }
    } else ui.hold = 0;
    for (const r of rows) if (r.kind === 'toggle') { const to = s[r.key] ? 1 : 0, k = ui.knob[r.key]; ui.knob[r.key] = k === undefined ? to : k + (to - k) * Math.min(1, dt * 18); }
  },
  draw() {
    const ui = settingsUI, s = getSettings(), p = easeOut(ui.t / MOTION.base), groups = settingsGroups(), L = T(), off = scroller.s.y;
    clear(UI.paper);
    ctx.save(); ctx.translate(0, (1 - p) * 16); ctx.globalAlpha *= clamp(p, 0, 1);
    // 목록: 칸 안에서만 보이고, 위로 넘어간 만큼 올라간다
    ctx.save(); ctx.beginPath(); ctx.rect(0, LIST.top, W, LIST.bottom - LIST.top); ctx.clip();
    let y = LIST.top + 10, n = 0;
    ui.rowY.length = 0;
    for (const g of groups) {
      text(g.title, CARD_X + 12, y + 14 - off, uiText(FS.sm), UI.ink2, 'left', true);
      y += 32;
      uiCard(CARD_X, y - off, CARD_W, g.rows.length * ROW_H + 16);
      g.rows.forEach((r, i) => {
        const ry = y + 8 + i * ROW_H, sy = ry - off, cy = sy + ROW_H / 2, on = ui.kbd && n === ui.focus;
        ui.rowY.push(ry - LIST.top);
        if (on) { ctx.fillStyle = UI.paper2; ctx.beginPath(); ctx.roundRect(CARD_X + 8, sy + 4, CARD_W - 16, ROW_H - 8, R.md); ctx.fill(); ctx.strokeStyle = UI.brandD; ctx.lineWidth = LW.bold; ctx.stroke(); }
        text(r.label, CARD_X + 28, cy + 1, labelSize(r.label, r.kind === 'toggle' ? CARD_W - 28 - 84 - 56 : (r.kind === 'slider' ? SL.x - 28 : SEG.x) - CARD_X - 28 - 12), UI.ink, 'left', true);
        if (r.kind === 'slider') drawSlider(r.key, cy, s[r.key], ui.drag === r.key);
        else if (r.kind === 'toggle') { drawSwitch(CARD_X + CARD_W - 28 - 84, cy, ui.knob[r.key] === undefined ? (s[r.key] ? 1 : 0) : ui.knob[r.key]); zoneIn('row_' + r.key, CARD_X, sy, CARD_W, ROW_H, true); }
        else if (r.kind === 'diff') {
          if (!diffOn()) text(GU().settings.none, CARD_X + CARD_W - 28, cy + 1, FS.xs, UI.ink3, 'right');
          else DIFFICULTY.order.forEach((id, k) => {
            const w = 124, x = SEG.x + k * (w + SEG.gap), sel = id === G.state.save.diff;
            ctx.fillStyle = sel ? UI.navy : UI.paper2; ctx.beginPath(); ctx.roundRect(x, cy - SEG.h / 2, w, SEG.h, SEG.h / 2); ctx.fill();
            text(DIFFICULTY.levels[id].name, x + w / 2, cy + 1, FS.xs, sel ? UI.white : UI.ink2, 'center', true);
            zoneIn('dif_' + k, x - SEG.gap / 2, sy, w + SEG.gap, ROW_H, true);
          });
        } else {
          const { list, names } = SEG_LIST[r.key], nm = names(), cnt = list.length, w = (SEG.x1 - SEG.x - SEG.gap * (cnt - 1)) / cnt;
          list.forEach((v, k) => {
            const x = SEG.x + k * (w + SEG.gap), sel = v === s[r.key];
            ctx.fillStyle = sel ? UI.navy : UI.paper2; ctx.beginPath(); ctx.roundRect(x, cy - SEG.h / 2, w, SEG.h, SEG.h / 2); ctx.fill();
            text(nm[v], x + w / 2, cy + 1, cnt > 3 ? FS.sm : FS.xs, sel ? UI.white : UI.ink2, 'center', true);
            zoneIn(`seg_${r.key}_${k}`, x - SEG.gap / 2, sy, w + SEG.gap, ROW_H, true);
          });
        }
        n++;
      });
      y += g.rows.length * ROW_H + 16 + 12;
    }
    // 음악 출처와 이용약관(OpenTracks 곡의 추출 금지): 곡 파일이 들어간 빌드에서만 보인다
    const credit = musicCredit(t => { const m = musicFor(t); return m ? m.music : null; });
    if (credit.length) {
      text(L.music, CARD_X + 12, y + 14 - off, uiText(FS.sm), UI.ink2, 'left', true);
      y += 36;
      for (const line of credit) { text(line, CARD_X + 12, y + 12 - off, FS.xs, UI.ink3, 'left'); y += 30; }
      y += 12;
    }
    ui.contentH = y - LIST.top + 12;
    ctx.restore();
    scrollBar(scroller, ui.contentH, W - 12);
    // 머리: 목록 위에 고정
    fillRect(0, 0, W, LIST.top, UI.paper);
    uiBtn('back', 32, 52, 132, 64, L.back, 'ghost', { size: FS.md });
    text(L.title, 360, 86, FS.xl, UI.ink, 'center', true);
    uiBtn('reset', 536, 52, 152, 64, L.reset, 'ghost', { size: FS.xs });
    if (off > 2) fillRect(0, LIST.top - 1.5, W, LW.hair, UI.line); // 넘긴 뒤에는 머리 아래에 가는 선
    // 아래 안내
    if (ui.msg && ui.t - ui.msgT < 2.4) uiTag(360, 1196, ui.msg, UI.mintL, UI.mintD, { size: FS.xs, h: 44, align: 'center' }); // 안내가 떠 있는 동안에는 아래 한 줄 자리를 쓴다
    else if (!settingsPersist()) text(L.notSaved, 360, 1196, FS.xs, UI.cherryD);
    else text(L.saved, 360, 1196, FS.xs, UI.ink2);
    if (!TOUCH) text(L.keys, 360, 1228, FS.xs, UI.ink3);
    ctx.restore();
  },
};

/** 줄 이름의 글자 크기: 글자 크기 설정을 따르되(uiText) 옆 조작부와 겹치면 FS.lg 까지 줄인다. */
function labelSize(label: string, maxW: number): number {
  let size = uiText(FS.lg);
  while (size > FS.lg) { setFont(size, true); if (ctx.measureText(label).width <= maxW) break; size--; }
  return size;
}
// 슬라이더: 막대 + 손잡이 + 오른쪽에 값. 막대보다 넉넉한 영역을 누르거나 끌 수 있다 (누른 순간 잡힌다: 끄는 동안 목록은 서 있다)
function drawSlider(key: SliderKey, cy: number, v: number, held: boolean) {
  const f = clamp(v / 100, 0, 1), kx = SL.x + SL.w * f;
  uiBar(SL.x - 6, cy - 6, SL.w + 12, 12, 0);
  if (f > 0) { ctx.fillStyle = UI.brand; ctx.beginPath(); ctx.roundRect(SL.x - 6, cy - 6, kx - SL.x + 6, 12, R.pill); ctx.fill(); }
  ctx.fillStyle = UI.white; ctx.beginPath(); ctx.arc(kx, cy, held ? 19 : 16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = UI.brandD; ctx.lineWidth = LW.bold; ctx.stroke();
  text(String(v), CARD_X + CARD_W - 28, cy + 1, FS.md, v ? UI.ink : UI.ink3, 'right', true);
  zoneIn('sl_' + key, SL.x - 28, cy - ROW_H / 2, SL.w + 56, ROW_H, false);
}
// 스위치: 켜지면 민트 바탕(성공·완료 색)에 손잡이가 오른쪽이고 손잡이 안에 체크. 꺼지면 회색 바탕에 빈 손잡이가 왼쪽.
// 색만으로 가르지 않게 모양(체크)도 다르다. k = 0(꺼짐)~1(켜짐)
function drawSwitch(x: number, cy: number, k: number) {
  const on = k > 0.5, kx = x + 22 + 40 * clamp(k, 0, 1);
  ctx.fillStyle = on ? UI.mintD : UI.ink3; ctx.beginPath(); ctx.roundRect(x, cy - 22, 84, 44, R.pill); ctx.fill();
  ctx.fillStyle = UI.white; ctx.beginPath(); ctx.arc(kx, cy, 17, 0, Math.PI * 2); ctx.fill();
  if (on) uiIcon('check', kx, cy, 20, UI.mintD);
}

// 대화 화면의 '자동' 은 설정의 자동 넘김과 같은 값이다: 시작할 때와 바뀔 때 맞춘다
vnPref.auto = getSettings().auto;
onSettings(s => { vnPref.auto = s.auto; });
