// 장면: 설정. 시작 화면과 일시정지에서 들어오고, 온 곳으로 돌아간다.
// 여기의 상태는 보이는 것에만 쓴다(모듈 변수): G.state 는 건드리지 않는다. 일시정지에서 들어와도 영업 상태는 그대로다.
// 생김새는 저장 슬롯 화면(scenes/slots.ts)과 같은 규칙: 크림 바탕, 흰 카드, 왼쪽 위 '뒤로', 가운데 제목.
import { tune } from '../config';
import { G } from '../core/globals';
import { TOUCH, W } from '../core/env';
import { ctx } from '../core/screen';
import { UI, clamp, clear, easeOut, text, uiBar, uiCard, uiTag } from '../render/art';
import { down, pointer, zone } from '../input/input';
import { uiBtn } from '../render/widgets';
import { sfx } from '../audio/sfx';
import { haptic, hapticsSupported } from '../audio/haptic';
import { vnPref } from '../narrative/vn';
import { TEXT_SPEEDS, VOLUME_STEP, getSettings, onSettings, resetSettings, saveSettings, setSettings, settingsPersist, stepTextSpeed, stepVolume } from '../settings/index';
import type { Settings } from '../settings/index';
import { scenes } from './registry';
import { FS, LW, MOTION, R } from '../render/tokens';
import { DIFFICULTY, GU } from '../shop/growth';
import { patchSave } from '../save/save';

type SliderKey = 'sfx' | 'bgm';
type ToggleKey = 'muted' | 'haptics' | 'calm' | 'auto' | 'bigText';
type Row = { kind: 'slider'; key: SliderKey; label: string } | { kind: 'toggle'; key: ToggleKey; label: string } | { kind: 'speed'; key: 'textSpeed'; label: string } | { kind: 'diff'; key: 'diff'; label: string };
interface Group { title: string; rows: Row[] }

const SPEED_LABEL: Record<string, string> = { slow: '느림', normal: '보통', fast: '빠름', instant: '즉시' };
// 자리: 카드는 양옆 32, 한 줄 84. 슬라이더의 막대는 SL.x 에서 SL.w 만큼, 누르는 영역은 그보다 넉넉하게
const ROW_H = 84, CARD_X = 32, CARD_W = W - 64, SL = { x: 292, w: 284 }, SEG = { x: 268, w: 91, gap: 8, h: 52 };

/** 설정 화면의 상태. from = 돌아갈 장면, focus = 키보드로 고른 줄, drag = 끌고 있는 슬라이더. */
export const settingsUI: { from: string; focus: number; kbd: boolean; drag: SliderKey | null; t: number; hold: number; msg: string; msgT: number; knob: Record<string, number> } =
  { from: 'title', focus: 0, kbd: false, drag: null, t: 0, hold: 0, msg: '', msgT: 0, knob: {} };

/** 설정 화면을 연다. from = 닫을 때 돌아갈 장면 (시작 화면이면 'title', 일시정지면 'pause'). */
export function openSettings(from: string) {
  const ui = settingsUI;
  ui.from = from; ui.focus = 0; ui.kbd = false; ui.drag = null; ui.t = 0; ui.hold = 0; ui.msg = ''; ui.knob = {};
  ui.focus = Math.max(0, rowsOf().findIndex(r => r.kind === 'slider')); // 키보드의 첫 자리는 예전대로 효과음 줄
  sfx.tap();
  G.scene = 'settings';
}
function closeSettings() {
  saveSettings(); settingsUI.drag = null;
  sfx.cancel();
  G.scene = scenes[settingsUI.from] ? settingsUI.from : 'title';
}

/** 화면에 나오는 묶음과 줄. 진동은 기기가 지원할 때만 보인다. */
export function settingsGroups(): Group[] {
  const screen: Row[] = [{ kind: 'toggle', key: 'calm', label: '흔들림·번쩍임 줄이기' }];
  if (hapticsSupported()) screen.push({ kind: 'toggle', key: 'haptics', label: '진동' });
  return [
    { title: GU().settings.group, rows: [{ kind: 'diff', key: 'diff', label: GU().settings.diff }] },
    { title: '소리', rows: [{ kind: 'slider', key: 'sfx', label: '효과음' }, { kind: 'slider', key: 'bgm', label: '배경음' }, { kind: 'toggle', key: 'muted', label: '음소거' }] },
    { title: '대화', rows: [{ kind: 'speed', key: 'textSpeed', label: '대사 속도' }, { kind: 'toggle', key: 'auto', label: '대사 자동 넘김' }, { kind: 'toggle', key: 'bigText', label: '대사 글자 크게' }] },
    { title: hapticsSupported() ? '화면과 진동' : '화면', rows: screen },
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
  if (getSettings()[key] !== before && key === 'sfx') sfx.slide(); // 효과음은 바뀐 크기를 바로 들려준다 (배경음은 틀고 있는 곡이 따라 바뀐다)
}
function toggle(key: ToggleKey, to?: boolean) {
  const v = to === undefined ? !getSettings()[key] : to;
  if (v === getSettings()[key]) return;
  setSettings({ [key]: v } as Partial<Settings>);
  sfx.tap();
  if (key === 'haptics' && v) haptic('ok'); // 켰을 때 한 번 울려 준다
}
function fromPointer(): number { return Math.round(clamp((pointer.x - SL.x) / SL.w, 0, 1) * 100 / VOLUME_STEP) * VOLUME_STEP; }
/** 키보드로 고른 줄의 값을 dir(-1, +1) 만큼 옮긴다. */
function nudge(row: Row, dir: number) {
  if (row.kind === 'slider') setVolume(row.key, stepVolume(getSettings()[row.key], dir), true);
  else if (row.kind === 'toggle') toggle(row.key, dir > 0);
  else if (row.kind === 'diff') setDiff(clamp(DIFFICULTY.order.indexOf(G.state.save.diff) + dir, 0, DIFFICULTY.order.length - 1));
  else { const to = stepTextSpeed(getSettings().textSpeed, dir); if (to !== getSettings().textSpeed) { setSettings({ textSpeed: to }); sfx.tap(); } }
}

scenes.settings = {
  keys: { Escape: 'back', ArrowUp: 'k_up', ArrowDown: 'k_down', ArrowLeft: 'k_left', ArrowRight: 'k_right', Enter: 'k_ok', Space: 'k_ok' },
  act(id: string) {
    const ui = settingsUI, rows = rowsOf(), cur = rows[clamp(ui.focus, 0, rows.length - 1)];
    if (id === 'back') { closeSettings(); return; }
    if (id[0] === 'k' && id[1] === '_') { // 키보드: 위아래로 줄을 고르고 좌우로 값을 바꾼다
      if (!ui.kbd) { ui.kbd = true; if (id === 'k_up' || id === 'k_down') return; } // 처음 누르면 고른 줄만 보여 준다
      if (id === 'k_up') ui.focus = (ui.focus + rows.length - 1) % rows.length;
      else if (id === 'k_down') ui.focus = (ui.focus + 1) % rows.length;
      else if (id === 'k_left' || id === 'k_right') { nudge(cur, id === 'k_left' ? -1 : 1); ui.hold = 0; }
      else if (cur.kind === 'toggle') toggle(cur.key);
      else if (cur.kind === 'diff') setDiff((DIFFICULTY.order.indexOf(G.state.save.diff) + 1) % DIFFICULTY.order.length);
      else if (cur.kind === 'speed') { const s = getSettings().textSpeed; setSettings({ textSpeed: TEXT_SPEEDS[(TEXT_SPEEDS.indexOf(s) + 1) % TEXT_SPEEDS.length] }); sfx.tap(); }
      return;
    }
    ui.kbd = false;
    if (id === 'reset') { resetSettings(); sfx.confirm(); say('기본값으로 되돌렸어요'); }
    else if (id.startsWith('sl_')) { const key = id.slice(3) as SliderKey; ui.drag = key; ui.focus = rows.findIndex(r => r.key === key); setVolume(key, fromPointer(), false); }
    else if (id.startsWith('row_')) { const key = id.slice(4) as ToggleKey; ui.focus = rows.findIndex(r => r.key === key); toggle(key); }
    else if (id.startsWith('dif_')) { setDiff(Number(id.slice(4))); ui.focus = rows.findIndex(r => r.kind === 'diff'); }
    else if (id.startsWith('seg_')) { const to = TEXT_SPEEDS[Number(id.slice(4))]; if (to && to !== getSettings().textSpeed) { setSettings({ textSpeed: to }); sfx.tap(); } ui.focus = rows.findIndex(r => r.kind === 'speed'); }
  },
  update(dt: number) {
    const ui = settingsUI, s = getSettings();
    ui.t += dt;
    if (ui.drag) { // 끄는 동안에는 값만 바꾸고, 손을 떼면 저장한다
      if (pointer.down) setVolume(ui.drag, fromPointer(), false);
      else { saveSettings(); ui.drag = null; }
    }
    // 좌우 키를 누르고 있으면 슬라이더가 이어서 움직인다
    const dir = (down.has('ArrowRight') ? 1 : 0) - (down.has('ArrowLeft') ? 1 : 0), rows = rowsOf(), cur = rows[clamp(ui.focus, 0, rows.length - 1)];
    if (dir && ui.kbd && cur.kind === 'slider') {
      ui.hold += dt;
      if (ui.hold >= tune.setRepeatWait + tune.setRepeatGap) { ui.hold -= tune.setRepeatGap; nudge(cur, dir); }
    } else ui.hold = 0;
    for (const r of rows) if (r.kind === 'toggle') { const to = s[r.key] ? 1 : 0, k = ui.knob[r.key]; ui.knob[r.key] = k === undefined ? to : k + (to - k) * Math.min(1, dt * 18); }
  },
  draw() {
    const ui = settingsUI, s = getSettings(), p = easeOut(ui.t / MOTION.base), groups = settingsGroups();
    clear(UI.paper);
    ctx.save(); ctx.translate(0, (1 - p) * 16); ctx.globalAlpha *= clamp(p, 0, 1);
    uiBtn('back', 32, 52, 132, 64, '뒤로', 'ghost', { size: FS.md });
    text('설정', 360, 86, FS.xl, UI.ink, 'center', true);
    let y = 150, n = 0;
    for (const g of groups) {
      text(g.title, CARD_X + 12, y + 14, FS.sm, UI.ink2, 'left', true);
      y += 32;
      uiCard(CARD_X, y, CARD_W, g.rows.length * ROW_H + 16);
      g.rows.forEach((r, i) => {
        const ry = y + 8 + i * ROW_H, cy = ry + ROW_H / 2, on = ui.kbd && n === ui.focus;
        if (on) { ctx.fillStyle = UI.paper2; ctx.beginPath(); ctx.roundRect(CARD_X + 8, ry + 4, CARD_W - 16, ROW_H - 8, R.md); ctx.fill(); ctx.strokeStyle = UI.brandD; ctx.lineWidth = LW.bold; ctx.stroke(); }
        text(r.label, CARD_X + 28, cy + 1, FS.lg, UI.ink, 'left', true);
        if (r.kind === 'slider') drawSlider(r.key, cy, s[r.key], ui.drag === r.key);
        else if (r.kind === 'toggle') { drawSwitch(CARD_X + CARD_W - 28 - 84, cy, ui.knob[r.key] === undefined ? (s[r.key] ? 1 : 0) : ui.knob[r.key]); zone('row_' + r.key, CARD_X, ry, CARD_W, ROW_H); }
        else if (r.kind === 'diff') {
          if (!diffOn()) text(GU().settings.none, CARD_X + CARD_W - 28, cy + 1, FS.xs, UI.ink3, 'right');
          else DIFFICULTY.order.forEach((id, k) => {
            const w = 124, x = SEG.x + k * (w + SEG.gap), sel = id === G.state.save.diff;
            ctx.fillStyle = sel ? UI.navy : UI.paper2; ctx.beginPath(); ctx.roundRect(x, cy - SEG.h / 2, w, SEG.h, SEG.h / 2); ctx.fill();
            text(DIFFICULTY.levels[id].name, x + w / 2, cy + 1, FS.xs, sel ? UI.white : UI.ink2, 'center', true);
            zone('dif_' + k, x - SEG.gap / 2, ry + 4, w + SEG.gap, ROW_H - 8);
          });
        } else TEXT_SPEEDS.forEach((sp, k) => {
          const x = SEG.x + k * (SEG.w + SEG.gap), sel = sp === s.textSpeed;
          ctx.fillStyle = sel ? UI.navy : UI.paper2; ctx.beginPath(); ctx.roundRect(x, cy - SEG.h / 2, SEG.w, SEG.h, SEG.h / 2); ctx.fill();
          text(SPEED_LABEL[sp], x + SEG.w / 2, cy + 1, FS.sm, sel ? UI.white : UI.ink2, 'center', true);
          zone('seg_' + k, x - SEG.gap / 2, ry + 4, SEG.w + SEG.gap, ROW_H - 8);
        });
        n++;
      });
      y += g.rows.length * ROW_H + 16 + 12;
    }
    if (y + 72 > 1170) uiBtn('reset', 536, 52, 152, 64, '기본값으로', 'ghost', { size: FS.xs }); // 줄이 많아 아래에 자리가 없으면(진동이 있는 기기) 머리 오른쪽에
    else uiBtn('reset', 240, y + 4, 240, 68, '기본값으로', 'ghost', { size: FS.md });
    if (ui.msg && ui.t - ui.msgT < 2.4) uiTag(360, 1192, ui.msg, UI.mintL, UI.mintD, { size: FS.xs, h: 44, align: 'center' }); // 안내가 떠 있는 동안에는 아래 한 줄 자리를 쓴다
    else if (!settingsPersist()) text('이 브라우저에서는 설정이 저장되지 않아요. 켜 둔 동안에만 유지돼요', 360, 1196, FS.xs, UI.cherryD);
    else text('설정은 이 기기에 남아요', 360, 1196, FS.xs, UI.ink2);
    if (!TOUCH) text('PC: ↑↓ 고르기 · ←→ 바꾸기 · Esc 뒤로 · M 음소거', 360, 1228, FS.xs, UI.ink3);
    ctx.restore();
  },
};

// 슬라이더: 막대 + 손잡이 + 오른쪽에 값. 막대보다 넉넉한 영역을 누르거나 끌 수 있다
function drawSlider(key: SliderKey, cy: number, v: number, held: boolean) {
  const f = clamp(v / 100, 0, 1), kx = SL.x + SL.w * f;
  uiBar(SL.x - 6, cy - 6, SL.w + 12, 12, 0);
  if (f > 0) { ctx.fillStyle = UI.brand; ctx.beginPath(); ctx.roundRect(SL.x - 6, cy - 6, kx - SL.x + 6, 12, R.pill); ctx.fill(); }
  ctx.fillStyle = UI.white; ctx.beginPath(); ctx.arc(kx, cy, held ? 19 : 16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = UI.brandD; ctx.lineWidth = LW.bold; ctx.stroke();
  text(String(v), CARD_X + CARD_W - 28, cy + 1, FS.md, v ? UI.ink : UI.ink3, 'right', true);
  zone('sl_' + key, SL.x - 28, cy - ROW_H / 2 + 4, SL.w + 56, ROW_H - 8);
}
// 스위치: 켜지면 남색 바탕(대사 속도의 '선택됨'과 같은 색)에 손잡이가 오른쪽. k = 0(꺼짐)~1(켜짐)
function drawSwitch(x: number, cy: number, k: number) {
  ctx.fillStyle = k > 0.5 ? UI.navy : UI.ink3; ctx.beginPath(); ctx.roundRect(x, cy - 22, 84, 44, R.pill); ctx.fill();
  ctx.fillStyle = UI.white; ctx.beginPath(); ctx.arc(x + 22 + 40 * clamp(k, 0, 1), cy, 17, 0, Math.PI * 2); ctx.fill();
}

// 대화 화면의 '자동' 은 설정의 자동 넘김과 같은 값이다: 시작할 때와 바뀔 때 맞춘다
vnPref.auto = getSettings().auto;
onSettings(s => { vnPref.auto = s.auto; });
