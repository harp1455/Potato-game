// 시작 화면의 저장 슬롯 화면: 슬롯 3개 카드, 이어하기·새 게임·내보내기·가져오기·삭제, 확인 창.
// 장면은 title 그대로이고(scenes/title.ts 가 이 화면을 연다), 여기의 상태는 보이는 것에만 쓴다(게임 상태·난수와 무관).
import { STORY } from '../content/index';
import { tune } from '../config';
import { G } from '../core/globals';
import { H, W } from '../core/env';
import { ctx } from '../core/screen';
import { UI, clamp, clear, easeOut, text, uiCard, uiIcon, uiTag, wrap } from '../render/art';
import { zone } from '../input/input';
import { menuText, uiBtn, uiDialog } from '../render/widgets';
import { Capacitor } from '@capacitor/core';
import { checkImport, exportSave, failText, importSave, slotList, storageReady, wasRecovered, wipeSave } from '../save/save';
import type { SlotInfo } from '../save/save';
import { CREW_IDS, byCloseness } from '../relationship/rel';
import { FS, MOTION } from '../render/tokens';

type DlgKind = 'new' | 'delete' | 'importOver' | 'export' | 'import';
interface Dlg { kind: DlgKind; slot: number; text?: string; at: number }

/** 슬롯 화면의 상태. open 이면 시작 화면 대신 이 화면을 그린다. */
export const slotsUI: { open: boolean; sel: number; dlg: Dlg | null; msg: string; bad: boolean; msgAt: number; at: number } =
  { open: false, sel: 1, dlg: null, msg: '', bad: false, msgAt: 0, at: 0 };

/** 슬롯 화면이 시작 화면에 시키는 일. */
export interface SlotFlow {
  /** 그 슬롯에서 새 게임을 시작한다 (슬롯에 있던 저장은 지운다). */
  begin(slot: number): void;
  /** 그 슬롯을 불러와 이어서 한다. 불러오지 못하면 false. */
  resume(slot: number): boolean;
}

const filled = (s: SlotInfo) => s.state === 'ok' || s.state === 'recovered';
const infoOf = (slot: number) => slotList()[slot - 1];
function say(msg: string, bad = false) { slotsUI.msg = msg; slotsUI.bad = bad; slotsUI.msgAt = G.state.t; }

/** 슬롯 화면을 연다. sel = 처음에 고른 슬롯, msg = 아래에 띄울 안내. */
export function openSlots(sel: number, msg = '') {
  slotsUI.open = true; slotsUI.sel = clamp(sel || 1, 1, slotList().length); slotsUI.dlg = null; slotsUI.at = G.state.t;
  say(msg);
}
/** 슬롯 화면을 닫는다. */
export function closeSlots() { slotsUI.open = false; slotsUI.dlg = null; slotsUI.msg = ''; }

// ---- 내보내기·가져오기: 클립보드와 파일 ------------------------------------------------------
function copyText(s: string): Promise<void> {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(s);
  return new Promise((ok, no) => { // 클립보드 API 가 없는 곳(보안 연결이 아닌 주소): 임시 입력 칸으로 복사한다
    const ta = document.createElement('textarea');
    ta.value = s; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    let done = false;
    try { done = document.execCommand('copy'); } catch (e) { done = false; }
    ta.remove(); if (done) ok(); else no(new Error('copy'));
  });
}
function saveFile(name: string, s: string) {
  const url = URL.createObjectURL(new Blob([s], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
/** 그 슬롯의 저장을 파일로 내려받는다. 저장이 없거나 브라우저가 막으면 false. */
export function downloadSave(slot: number): boolean {
  const r = exportSave(slot); if (!r.ok) return false;
  try { saveFile(fileName(slot), r.text); return true; } catch (e) { return false; }
}
/** 저장이 브라우저에 있는가: 오래 열지 않으면 브라우저가 지울 수 있다. 앱에서는 아니다. */
export function browserStorage(): boolean { return !Capacitor.isNativePlatform(); }
function pickFile(got: (s: string) => void, fail: () => void) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.txt,.gbsave,text/plain';
  inp.onchange = () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    if (f.size > 4_000_000) { fail(); return; }
    f.text().then(got, fail);
  };
  inp.click();
}
function stamp(ms: number) { const d = new Date(ms), p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`; }

const fileName = (slot: number) => `golden-bun-slot${slot}-${stamp(Date.now())}.gbsave.txt`;

/** 가져올 문자열을 받았다: 검증하고, 슬롯이 차 있으면 확인을 받고, 넣는다. */
function gotImport(slot: number, s: string) {
  const r = checkImport(s);
  slotsUI.dlg = null;
  if (!r.ok) { say(failText(r.reason) + (r.reason === 'newer' ? '. 게임을 업데이트해 주세요' : '. 다시 확인해 주세요'), true); return; }
  if (infoOf(slot).state !== 'empty') slotsUI.dlg = { kind: 'importOver', slot, text: s, at: G.state.t };
  else doImport(slot, s);
}
function doImport(slot: number, s: string) {
  const r = importSave(slot, s);
  if (r.ok) say(`슬롯 ${slot}에 저장을 가져왔어요`); else say('가져오지 못했어요. ' + failText(r.reason), true);
}

/** 슬롯 화면의 입력. */
export function slotsAct(id: string, flow: SlotFlow) {
  const ui = slotsUI, d = ui.dlg, sel = ui.sel, cur = infoOf(sel);
  if (d) { // 확인 창이 떠 있으면 그 안의 버튼만 듣는다. Enter 로는 지우지 않는다
    if (id === 'dlg_cancel' || id === 'back') ui.dlg = null;
    else if (id === 'dlg_ok') {
      ui.dlg = null;
      if (d.kind === 'new') flow.begin(d.slot);
      else if (d.kind === 'delete') { const r = wipeSave(d.slot); if (r && r.ok) say(`슬롯 ${d.slot}의 저장을 지웠어요`); else say('지우지 못했어요. ' + failText(r && !r.ok ? r.reason : 'unavailable'), true); }
      else if (d.kind === 'importOver' && d.text) doImport(d.slot, d.text);
    } else if (id === 'dlg_a' && d.kind === 'export' && d.text) {
      copyText(d.text).then(() => say('저장 코드를 복사했어요. 메모장에 붙여 넣어 보관해 주세요'), () => say('복사하지 못했어요. 파일로 저장해 주세요', true));
      ui.dlg = null;
    } else if (id === 'dlg_b' && d.kind === 'export' && d.text) {
      try { saveFile(fileName(d.slot), d.text); say('저장 파일을 내려받았어요'); } catch (e) { say('파일로 저장하지 못했어요. 코드를 복사해 주세요', true); }
      ui.dlg = null;
    } else if (id === 'dlg_a' && d.kind === 'import') {
      const slot = d.slot, ask = () => { const s = window.prompt('내보낸 저장 코드를 붙여 넣어 주세요'); if (s) gotImport(slot, s); else ui.dlg = null; };
      if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(s => { if (s && s.trim()) gotImport(slot, s); else ask(); }, ask);
      else ask();
    } else if (id === 'dlg_b' && d.kind === 'import') {
      const slot = d.slot;
      pickFile(s => gotImport(slot, s), () => { ui.dlg = null; say('파일을 읽지 못했어요. 다시 확인해 주세요', true); });
    }
    return;
  }
  if (id === 'back') closeSlots();
  else if (id.startsWith('slot_')) { ui.sel = Number(id.slice(5)); ui.msg = ''; }
  else if (id === 's_continue' || id === 'continue') { if (filled(cur) && !flow.resume(sel)) say('이 저장을 불러오지 못했어요', true); }
  else if (id === 's_new' || id === 'start') { if (cur.state === 'empty') flow.begin(sel); else ui.dlg = { kind: 'new', slot: sel, at: G.state.t }; }
  else if (id === 's_delete') { if (cur.state !== 'empty') ui.dlg = { kind: 'delete', slot: sel, at: G.state.t }; }
  else if (id === 's_export') {
    const r = exportSave(sel);
    if (r.ok) ui.dlg = { kind: 'export', slot: sel, text: r.text, at: G.state.t }; else say('내보낼 저장이 없어요', true);
  } else if (id === 's_import') ui.dlg = { kind: 'import', slot: sel, at: G.state.t };
}

// ---- 그리기 -----------------------------------------------------------------------------
function when(ms: number) { const d = new Date(ms), p = (n: number) => String(n).padStart(2, '0'); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${p(d.getHours())}:${p(d.getMinutes())}`; }
/** 저장이 어디까지 왔는지 한마디. 예: '8주차 3일째' (시작 화면의 이어하기도 쓴다) */
export function progress(s: SlotInfo) { return (s.day || 1) > tune.weekDays ? `${s.week}주차 마감` : `${s.week}주차 ${s.day}일째`; }
function closest(s: SlotInfo): string { // 가장 가까운 크루의 이름. 아직 아무와도 가까워지지 않았으면 ''
  const aff = s.aff || {}, best = byCloseness(CREW_IDS, aff)[0];
  return best && aff[best] > 0 ? STORY.crew[best].name : '';
}
function drawSlot(s: SlotInfo, y: number, on: boolean) {
  const x = 32, w = W - 64, h = 190;
  uiCard(x, y, w, h, on ? { stroke: UI.brandD, lw: 4 } : {});
  uiTag(x + 24, y + 38, `슬롯 ${s.slot}`, on ? UI.navy : UI.paper2, on ? UI.white : UI.ink2, { size: FS.xs, h: 36 });
  if (filled(s)) {
    text(when(s.savedAt || 0) + ' 저장', x + w - 28, y + 38, FS.xs, UI.ink2, 'right');
    text(s.name, x + 28, y + 96, FS.xl, UI.ink, 'left', true);
    text(progress(s), x + w - 28, y + 98, FS.lg, UI.ink, 'right', true);
    const who = closest(s);
    if (who) uiTag(x + 24, y + 150, `가장 가까운 크루 ${who}`, UI.pinkL, UI.ink, { size: FS.xs, h: 36, icon: 'heart' });
    else text('아직 가까워진 크루가 없어요', x + 28, y + 150, FS.xs, UI.ink2, 'left');
    if (wasRecovered(s.slot)) uiTag(x + w - 24, y + 150, '직전 저장으로 복구됨', UI.cherryL, UI.cherryD, { size: FS.xs, h: 34, align: 'right' });
  } else if (s.state === 'corrupt') {
    text('불러올 수 없는 저장이에요', x + w / 2, y + 100, FS.lg, UI.cherryD, 'center', true);
    text(s.reason === 'newer' ? '더 새로운 버전에서 만든 저장이에요. 게임을 업데이트해 주세요' : '저장이 손상됐어요. 새 게임을 시작하거나 저장을 가져올 수 있어요', x + w / 2, y + 146, FS.xs, UI.ink2);
  } else {
    text('비어 있음', x + w / 2, y + 100, FS.xl, UI.ink2, 'center', true);
    text('새 게임을 시작하거나 저장을 가져올 수 있어요', x + w / 2, y + 146, FS.xs, UI.ink2);
  }
  if (on) { ctx.fillStyle = UI.brand; ctx.beginPath(); ctx.arc(x + w - 4, y + 4, 18, 0, Math.PI * 2); ctx.fill(); uiIcon('check', x + w - 4, y + 4, 22, UI.ink); }
  zone('slot_' + s.slot, x, y, w, h);
}
const DLG: Record<DlgKind, { title: string; body: string; a?: string; b?: string; ok?: string }> = {
  new: { title: '새 게임', body: '이 슬롯의 저장이 지워져요. 계속할까요?', ok: '지우고 시작' },
  delete: { title: '저장 삭제', body: '이 슬롯의 저장이 지워져요. 계속할까요?', ok: '삭제' },
  importOver: { title: '저장 가져오기', body: '이 슬롯의 저장이 지워져요. 계속할까요?', ok: '가져오기' },
  export: { title: '저장 내보내기', body: '저장 코드를 복사하거나 파일로 보관해 두세요. 다른 기기에서도 가져오기로 이어서 할 수 있어요.', a: '코드 복사', b: '파일로 저장' },
  import: { title: '저장 가져오기', body: '복사해 둔 저장 코드를 붙여 넣거나 저장 파일을 골라 주세요.', a: '붙여넣기', b: '파일 선택' },
};
function drawDlg(d: Dlg) {
  const K = DLG[d.kind], s = infoOf(d.slot), p = easeOut((G.state.t - d.at) / MOTION.base), two = !!K.ok, w = 600, h = two ? 400 : 490;
  uiDialog(p, w, h, K.title, (x, y) => {
    uiTag(360, y + 116, filled(s) ? `슬롯 ${d.slot} · ${s.name} · ${progress(s)}` : `슬롯 ${d.slot}`, UI.paper2, UI.ink2, { size: FS.xs, h: 38, align: 'center' });
    const lines = wrap(K.body, w - 96, FS.md);
    lines.forEach((l: string, i: number) => text(l, 360, y + 186 + i * 38 - (lines.length - 1) * 19 + (two ? 0 : 19), FS.md, UI.ink));
    if (two) { // 지우는 일은 위험 버튼으로
      uiBtn('dlg_cancel', x + 30, y + h - 122, 260, 88, '취소', 'ghost');
      uiBtn('dlg_ok', x + 310, y + h - 122, 260, 88, K.ok!, 'danger');
    } else {
      uiBtn('dlg_a', x + 30, y + h - 214, 260, 88, K.a!, 'primary');
      uiBtn('dlg_b', x + 310, y + h - 214, 260, 88, K.b!, 'ghost');
      uiBtn('dlg_cancel', x + 30, y + h - 108, 540, 76, '닫기', 'ghost');
    }
  });
}

/** 슬롯 화면을 그린다. */
export function drawSlots() {
  const ui = slotsUI, list = slotList(), cur = list[ui.sel - 1], p = easeOut((G.state.t - ui.at) / MOTION.base);
  clear(UI.paper);
  ctx.save(); ctx.translate(0, (1 - p) * 16); ctx.globalAlpha *= clamp(p, 0, 1);
  uiBtn('back', 32, 52, 132, 64, '뒤로', 'ghost', { size: FS.md });
  text('저장 슬롯', 360, 86, FS.xl, UI.ink, 'center', true);
  list.forEach((s, i) => drawSlot(s, 160 + i * 214, s.slot === ui.sel));
  const has = filled(cur), any = cur.state !== 'empty', y0 = 820;
  uiBtn('s_continue', 32, y0, 400, 100, '이어하기', 'primary', { size: FS.xl, disabled: !has });
  uiBtn('s_new', 448, y0, 240, 100, '새 게임', has ? 'ghost' : 'primary', { size: FS.lg }); // 주 버튼은 하나: 이어 할 저장이 있으면 이어하기, 없으면 새 게임
  uiBtn('s_export', 32, y0 + 128, 208, 80, '내보내기', 'ghost', { size: FS.md, disabled: !has });
  uiBtn('s_import', 256, y0 + 128, 208, 80, '가져오기', 'ghost', { size: FS.md });
  uiBtn('s_delete', 480, y0 + 128, 208, 80, '삭제', 'ghost', { size: FS.md, disabled: !any });
  if (ui.msg) uiTag(360, 1072, ui.msg, ui.bad ? UI.cherryL : UI.mintL, ui.bad ? UI.cherryD : UI.ink, { size: FS.xs, h: 44, align: 'center' });
  if (!storageReady()) menuText('이 브라우저에서는 저장이 꺼져 있어요. 사생활 보호 모드를 끄고 다시 열어 주세요', 360, 1144, FS.xs, UI.cherryD, 'center', true, 680);
  else { // 저장이 어디에 남고 언제 사라질 수 있는지
    const web = browserStorage(), notes = ['하루 영업을 마칠 때마다 자동으로 저장돼요', web ? '저장은 이 브라우저에만 남아요. 오래 안 열면 지워질 수 있어요' : '저장은 이 기기에만 남아요', "'내보내기'로 파일을 받아 두면 잃어버려도 다시 이어서 할 수 있어요"];
    uiCard(32, 1112, 656, 140, { fill: UI.paper2, shadow: false });
    notes.forEach((l, i) => menuText(l, 360, 1144 + i * 38, FS.xs, i === 1 && web ? UI.ink : UI.ink2, 'center', i === 1 && web, 620));
  }
  ctx.restore();
  if (ui.dlg) drawDlg(ui.dlg);
}
