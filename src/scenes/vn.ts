import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { H, TOUCH, W } from '../core/env';
import { ctx, fontEpoch, view } from '../core/screen';
import { ART } from '../assets/art';
import { getImg } from '../assets/images';
import { onColor } from '../render/contrast';
import { UI, clamp, darkA, drawLoc, easeBack, easeOut, fillRect, lerp, poly, rgbA, setFont, text, uiBar, uiIcon, wrap } from '../render/art';
import { takeWheel, zone } from '../input/input';
import { sfx } from '../audio/sfx';
import { burst, fxClock } from '../render/fx';
import { fill } from '../narrative/text';
import { vnChoiceY } from '../render/vn-layout';
import { datingCard, optText, vnChoose, vnNext, vnPref, vnText } from '../narrative/vn';
import { artKey, btn, drawChar, drawCharShadow, drawPortrait, enter, enterEnd, motionK, popScale, pressOf, relMark, uiPill } from '../render/widgets';
import { scenes } from './registry';
import { autoWait, setSettings, talkSize, textSpeedMul } from '../settings/index';
import { openBacklog } from './backlog';
import { relCuts } from '../relationship/rel';
import { REPLAY } from '../narrative/vnlog';
import { endReplay } from '../narrative/replay';
import { STORY as P5 } from '../content/index';
import { FS, LW, MOTION, R, TAP_LOW } from '../render/tokens';
// 장면: 이야기(대화) 화면
// 배치: 스탠딩은 가운데에 서고 아래 끝을 대사 창이 덮는다. 배경은 화면 전체에 한 번만 깔고 어둠막은 얹지 않는다 (글자는 대사 창과 알약의 바탕이 받친다).
// 대사 창은 세 줄 높이. 이름표와 자동 · 넘기기는 창의 위 가장자리에 걸친다. 선택지가 뜨면 창은 그 위로 올라가 질문만 보여 준다.
const VN = { boxX: 20, boxY: 960, boxW: 680, boxH: 236, textX: 50, textW: 620, lineTop: 50, lineH: 46, charDrop: 28 };
const VN_EMOTE: Record<string, string> = { surprised: 'bang', flustered: 'sweat', shy: 'blush', annoyed: 'anger', angry: 'anger', happy: 'spark', tears: 'tear' }; // 표정이 바뀌는 순간 머리 옆에 잠깐 뜨는 기호
const VN_TINT: Record<string, string> = { alley: 'rgba(20,40,90,0.14)', hall: 'rgba(20,40,90,0.12)', eaves: 'rgba(20,50,100,0.16)', street: 'rgba(20,40,90,0.14)', bar: 'rgba(120,50,20,0.10)', cafe: 'rgba(255,170,80,0.07)', home: 'rgba(255,190,110,0.06)', freezer: 'rgba(120,200,255,0.10)' }; // 장면의 빛을 캐릭터에도 살짝 입힌다

const vnDarkPill = (x: number, y: number, w: number, h: number) => uiPill(x, y, w, h); // 그림 위에 얹는 표시는 전부 같은 어두운 알약 (tune.pillAlpha)
// 지문이 나오는 동안 스탠딩만 남색으로 살짝 덮는다: 그림 모양의 남색 판을 한 번 만들어 두고 옅게 겹친다
const vnTints: Record<string, Loose> = {};
function vnDimChar(id: string, f: Loose, cx: number, bottom: Loose, size: number, a: Loose) {
  const art = (ART && ART.crew[id]) || {}, key = artKey(id, f), path = key && art[key], im = path ? getImg(path) : null;
  if (!im) return;
  let cv = vnTints[path];
  if (!cv) {
    const n = 256, g = (cv = vnTints[path] = document.createElement('canvas')).getContext('2d')!; cv.width = cv.height = n;
    g.drawImage(im, 0, 0, n, n); g.globalCompositeOperation = 'source-in'; g.fillStyle = UI.navy; g.fillRect(0, 0, n, n);
  }
  const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * a; ctx.drawImage(cv, cx - size / 2, bottom - size, size, size); ctx.globalAlpha = a0;
}
// 감정 기호: 선으로 그린 흰 기호 + 가는 남색 테. 크기 40 안팎, (x, y) = 가운데, t = 뜬 뒤 흐른 시간 (0.7초 동안)
function vnEmote(kind: Loose, x: number, y: number, t: Loose) {
  const u = t / 0.7, wet = kind === 'sweat' || kind === 'tear', k = easeBack(t / MOTION.fast);
  const solid = () => { ctx.fillStyle = UI.white; ctx.fill(); ctx.strokeStyle = UI.navy; ctx.lineWidth = LW.base; ctx.stroke(); };
  const lines = (draw: Loose) => { for (const [c, lw] of [[UI.navy, 9], [UI.white, 5]] as [string, number][]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); draw(); ctx.stroke(); } };
  const drop = (dx: number, dy: number, s: Loose, rot: Loose) => { ctx.save(); ctx.translate(dx, dy); ctx.rotate(rot); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(0, -13); ctx.bezierCurveTo(9, 0, 8, 10, 0, 10); ctx.bezierCurveTo(-8, 10, -9, 0, 0, -13); ctx.closePath(); ctx.restore(); solid(); };
  const star = (dx: number, dy: number, R: Loose) => { ctx.beginPath(); ctx.moveTo(dx, dy - R); for (const [ex, ey] of [[R, 0], [0, R], [-R, 0], [0, -R]]) ctx.quadraticCurveTo(dx, dy, dx + ex, dy + ey); ctx.closePath(); solid(); };
  ctx.save(); ctx.globalAlpha *= clamp((0.7 - t) / MOTION.base, 0, 1);
  ctx.translate(x, y + (wet ? 12 * u : -6 * easeOut(u))); ctx.scale(k * 1.2, k * 1.2); ctx.lineCap = ctx.lineJoin = 'round';
  if (kind === 'bang') { ctx.rotate(0.2); ctx.beginPath(); ctx.moveTo(-6, -21); ctx.lineTo(6, -21); ctx.lineTo(3, 5); ctx.lineTo(-3, 5); ctx.closePath(); solid(); ctx.beginPath(); ctx.arc(0, 15, 5, 0, Math.PI * 2); solid(); }
  else if (kind === 'sweat') { drop(-7, -6, 1, 0.5); drop(11, 9, 0.72, 0.5); }
  else if (kind === 'tear') drop(0, 0, 1.3, 0);
  else if (kind === 'blush') lines(() => { for (const dx of [-13, 0, 13]) { ctx.moveTo(dx - 4, 9); ctx.lineTo(dx + 4, -9); } });
  else if (kind === 'anger') lines(() => { for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { ctx.moveTo(sx * 5, sy * 17); ctx.quadraticCurveTo(sx * 5, sy * 5, sx * 17, sy * 5); } });
  else if (kind === 'spark') { star(-6, 5, 16); star(13, -13, 9); }
  ctx.restore();
}
// 선택지 알약의 안쪽: 번호 원(36)과 글자(26. 두 줄에 안 들어가면 24). sel = 고른 뒤 브랜드색으로 채워진 것
function vnChoiceInner(y: number, k: Loose, label: string, sel: Loose) {
  const tx = TOUCH ? 48 : 96; // 키 번호는 키보드가 있을 때만
  if (!TOUCH) { ctx.fillStyle = sel ? UI.white : UI.brand; ctx.beginPath(); ctx.arc(62, y + 44, 18, 0, Math.PI * 2); ctx.fill(); text(String(k + 1), 62, y + 45, FS.sm, UI.ink, 'center', true); }
  let size = 26, lines = wrap(label, 672 - tx, size, true);
  if (lines.length > 2) { size = 24; lines = wrap(label, 672 - tx, size, true); }
  lines.forEach((l, j) => text(l, tx, y + 45 + (j - (lines.length - 1) / 2) * 32, size, UI.ink, 'left', true));
}
// 대사 창 위의 작은 알약 버튼 (자동, 넘기기). y = 세로 가운데, on = 켜짐, off = 지금은 누를 수 없음. 탭 영역은 높이 56
function vnPill(id: string, x: number, y: number, w: number, label: string, icon: Loose, on: Loose, off: Loose) {
  const k = 1 - 0.03 * pressOf(id), fg = on ? UI.ink : UI.white;
  ctx.save(); ctx.translate(x + w / 2, y); ctx.scale(k, k); ctx.translate(-(x + w / 2), -y);
  if (on) { ctx.fillStyle = UI.brand; ctx.beginPath(); ctx.roundRect(x, y - 22, w, 44, R.pill); ctx.fill(); } else vnDarkPill(x, y - 22, w, 44);
  uiIcon(icon, x + 25, y, 18, fg); text(label, x + 41, y + 1, FS.xs, fg, 'left', true);
  ctx.restore();
  if (!off) zone(id, x - 2, y - TAP_LOW / 2, w + 4, TAP_LOW, true);
}
// 멈춤 화면 ('오늘부터 1일'): 대사 창 대신 배경이 가라앉고, 아래에 큰 글자가 뜬다. 하트가 한 번 터지고 tune.vnCardHold 초 뒤부터 누르면 넘어간다 (narrative/vn.ts vnNext).
const CARD = { top: 884, titleY: 1012, subY: 1096, moreY: 1190, title: 92, heart: 92 };
function vnCardScreen(v: Loose, who: Loose, cg: Loose) {
  const mk = motionK(), age = v.age, p = easeOut(age / MOTION.base), card = datingCard(v.owner), slide = (1 - p) * 60 * mk;
  ctx.save(); ctx.globalAlpha *= p * tune.vnCardDim; ctx.fillStyle = UI.navyD; ctx.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0); ctx.restore(); // 배경만 가라앉는다: 사람은 그 위에 밝게 선다
  if (cg) drawPortrait(v.owner || who, v.face, 30, 150, 660, 440, v.id);
  else if (who) {
    const size = tune.vnCharSize, bottom = VN.boxY + VN.charDrop, k = 1 + 0.02 * mk * p;
    ctx.save(); ctx.translate(360, bottom); ctx.scale(k, k); ctx.translate(-360, -bottom);
    drawCharShadow(who, v.face, 360, bottom, size, 0.3); drawChar(who, v.face, 360, bottom, size, 1); ctx.restore();
  }
  ctx.save(); ctx.globalAlpha *= clamp(age / MOTION.fast, 0, 1); ctx.translate(0, slide);
  fillRect(view.x0, CARD.top, view.x1 - view.x0, view.y1 - CARD.top + 80, UI.navy); fillRect(view.x0, CARD.top - 4, view.x1 - view.x0, 4, UI.pink);
  const hk = mk ? easeBack((age - 0.1) / MOTION.pop) * popScale(age - 0.5, MOTION.pop, 0.14) : 1; // 하트는 띠의 위 가장자리에서 한 번 튀어나온다
  if (hk > 0) uiIcon('heart', 360, CARD.top - 2, CARD.heart * hk, UI.pink);
  ctx.globalAlpha *= clamp((age - 0.12) / MOTION.base, 0, 1);
  setFont(CARD.title, true); const tw = ctx.measureText(card.title).width; // 화면 끝에 닿지 않게
  text(card.title, 360, CARD.titleY, Math.min(CARD.title, Math.floor(CARD.title * 640 / Math.max(1, tw))), UI.white, 'center', true);
  wrap(card.sub, 620, FS.lg).slice(0, 2).forEach((l, i) => text(l, 360, CARD.subY + i * 40, FS.lg, UI.inkSoft, 'center'));
  ctx.restore();
  if (age >= tune.vnCardHold) { const ay = CARD.moreY + 3 * mk * Math.sin(G.state.t * 5.5); poly([348, ay - 6, 372, ay - 6, 360, ay + 8], UI.white, null); } // 이제 누르면 넘어간다
}

scenes.event = {
  bleed: true, // 배경을 화면 전체(무대 밖 띠까지)에 직접 그린다
  keys: { Enter: 'next', Space: 'next', Digit1: 'c0', Digit2: 'c1', Digit3: 'c2', KeyA: 'auto', KeyS: 'skip', KeyL: 'log', Escape: 'esc' },
  /** 뒤로 가기: 다시보기 중이면 나가고(추억으로), 아니면 대화 기록을 연다 (대화를 건너뛰거나 잃지 않게). */
  back() { if (REPLAY.on) endReplay(); else openBacklog(); return true; },
  act(id: string) {
    const v = G.state.vn;
    if (id === 'esc' || id === 'quit') { this.back(); return; }
    if (id === 'log') { openBacklog(); return; }
    if (id === 'next') { if (v.skip) v.skip = false; else vnNext(); } // 넘기는 중에 화면을 누르면 멈춘다
    else if (id === 'auto') { vnPref.auto = !vnPref.auto; setSettings({ auto: vnPref.auto }); v.autoT = 0; sfx.tap(); } // 자동 넘김은 설정에 남는다
    else if (id === 'skip') { v.skip = !v.skip; v.skipT = 0; sfx.tap(); }
    else vnChoose(Number(id[1]));
  },
  update(dt: number) {
    G.state.t += dt;
    const v = G.state.vn, n = v.nodes[v.i], picking = !!(n && n.c), show = picking ? v.last : n;
    v.age += dt;
    if (takeWheel() < 0) { openBacklog(); return; } // 휠을 위로 굴리면 대화 기록
    // 보여 주는 상태: 화자와 표정이 바뀐 때, 감정 기호, 지문일 때 물러남, 관계 막대, 고른 선택지
    const newWho = v.seenWho !== v.shown, newFace = newWho || v.seenFace !== v.face;
    if (newWho) { v.seenWho = v.shown; v.showT = 0; } else v.showT += dt;
    if (newFace) { v.seenFace = v.face; if (!newWho) v.faceT = 0; const e = v.shown && VN_EMOTE[v.face]; v.emote = e ? { k: e, t: 0 } : null; } else v.faceT += dt;
    if (v.emote && (v.emote.t += dt) >= 0.7) v.emote = null;
    v.dim += ((show && !show.s ? 1 : 0) - v.dim) * Math.min(1, dt * 9);
    v.affView += (v.affSeen - v.affView) * Math.min(1, dt * 7);
    if (v.picked && (v.picked.t += dt) >= tune.vnPickHold + 0.16) v.picked = null;
    if (picking) { v.choiceT += dt; v.skip = false; return; }
    if (n && n.card && v.cardFx !== v.i) { v.cardFx = v.i; if (motionK()) burst('heart', 360, CARD.top - 10, 14, { sp: 760, up: 620, life: 1.1 }); } // 멈춤 화면에 들어온 순간 한 번
    if (!n || (v.picked && v.picked.t < tune.vnPickHold)) return; // 고른 선택지가 채워지는 동안은 다음 대사가 기다린다
    const full = vnText(n).length, before = Math.floor(v.chars);
    v.chars = Math.min(full, v.chars + tune.typeSpeed * textSpeedMul() * dt) // 대사 속도 설정: 보통이면 배율 1 (그대로);
    if (Math.floor(v.chars) > before && Math.floor(v.chars) % 3 === 0) sfx.blip(n.s);
    if (v.skip) { if ((v.skipT += dt) >= tune.vnSkipGap) { v.skipT = 0; v.chars = full; vnNext(); } } // 넘기기: 다음 선택지나 장면 끝까지
    else if (vnPref.auto && v.chars >= full && (v.autoT += dt) >= autoWait()) vnNext();          // 자동: 다 나오고 조금 뒤에 넘어간다
  },
  draw() {
    const v = G.state.vn, n = v.nodes[v.i], t = G.state.t, picking = !!(n && n.c), show = picking ? v.last : n, who = v.shown, cg = v.id && ART.cg[v.id];
    // 배경: 화면 전체에 한 번만 깔고 아주 느리게 다가왔다 물러난다
    const mk = motionK(), z = 1 + 0.025 * mk * (1 - Math.cos(t * Math.PI / 20));
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2); drawLoc(v.loc, t, true); ctx.restore();
    if (n && n.card) { // 멈춤 화면: 표시줄과 대사 창을 치우고 이것만 보여 준다. 다시보기의 나가기는 남긴다
      vnCardScreen(v, who, cg); zone('next', view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
      if (REPLAY.on) { const L = P5.p5Ui.memories; setFont(FS.sm, true); const qw = ctx.measureText(L.quit).width + 66; vnPill('quit', 700 - qw, 48, qw, L.quit, 'close', false, false); }
      return;
    }
    // 선택지가 떠 있는 동안: 대사 창이 선택지 위로 올라가 질문 줄만큼만 남는다
    // 글자 크기 설정: 줄 수가 늘면 대사 창이 위로 자란다 (아래 끝은 그대로). 줄바꿈은 전체 문장으로 미리 정한다
    const show0 = picking ? v.last : n, ts = talkSize(!!(show0 && !show0.s)), s0 = show0 ? vnText(show0) : '', wk = ts.size + ':' + fontEpoch + ':' + s0;
    if (show0 && v.wrapKey !== wk) { v.wrapKey = wk; v.lines = wrap(s0, VN.textW, ts.size); }
    const nLines = show0 && v.lines ? Math.max(1, v.lines.length) : 1, boxH = Math.max(VN.boxH, VN.lineTop + (nLines - 1) * ts.line + 94), boxY = VN.boxY + VN.boxH - boxH;
    const pk = picking ? easeOut(v.choiceT / MOTION.base) : 0, pkLines = picking ? nLines : 1;
    const pkH = pkLines * ts.line + 74;
    const by = lerp(boxY, vnChoiceY(picking ? n.c.length : 1, 0) - 16 - pkH, pk), bh = lerp(boxH, pkH, pk);
    // 스탠딩: 틀도 받침도 없이 세운다. 화자가 바뀌면 아래에서 올라오고, 표정이 바뀌면 살짝 커졌다 돌아오고, 가만히 있을 때는 숨을 쉰다
    if (!cg && Array.isArray(v.cast) && v.cast.length > 1) { // 다인 장면 (부록 A.6): 말하는 사람은 가운데, 나머지는 양옆에 작게·어둡게. 받침 없이 그림자만
      // 선택지가 뜨면 대사 창이 올라간 만큼 양옆 크루도 같이 올라선다: 창 위로 보이는 몸의 길이가 그대로라 머리만 남지 않는다
      const side = v.cast.filter((c: string) => c !== who).slice(0, 2), size = tune.vnCharSize * 0.78, bottom = VN.boxY + VN.charDrop - Math.max(0, VN.boxY - by);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, by + 2); ctx.clip();
      side.forEach((c: string, k: number) => { const x = k ? 590 : 130; drawCharShadow(c, 'neutral', x, bottom, size, 0.2); drawChar(c, 'neutral', x, bottom, size, 0.9); vnDimChar(c, 'neutral', x, bottom, size, 0.45); });
      ctx.restore();
    }
    if (cg) drawPortrait(v.owner || who || 'seongdo', v.face, 30, 150, 660, 440, v.id);
    else if (who) {
      const size = tune.vnCharSize, bottom = VN.boxY + VN.charDrop, inP = v.seenWho === who ? easeOut(v.showT / MOTION.base) : 1; // (update 를 거치지 않고 그리는 점검용 화면에서는 바로 보인다)
      const pulse = 1 + 0.015 * mk * Math.sin(Math.PI * clamp(v.faceT / MOTION.fast, 0, 1)), breath = 1 + 0.004 * mk * Math.sin(t * Math.PI / 1.6);
      const speak = 1 + tune.vnSpeakScale * mk * (1 - v.dim); // 말하는 동안에는 한 걸음 다가서고(살짝 커진다), 지문 동안에는 물러나며 어두워진다
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, by + 2); ctx.clip(); // 대사 창 아래로는 비치지 않게 창의 위 끝에서 자른다
      ctx.translate(360, bottom + (1 - inP) * 20 * mk); ctx.scale(pulse * speak, pulse * breath * speak); ctx.translate(-360, -bottom); ctx.globalAlpha = inP;
      drawCharShadow(who, v.face, 360, bottom, size, 0.3);
      drawChar(who, v.face, 360, bottom, size, 1);
      if (v.dim > 0.01) vnDimChar(who, v.face, 360, bottom, size, tune.vnNarrDim * v.dim); // 지문 동안에는 한 걸음 물러난다
      ctx.restore();
      if (VN_TINT[v.loc]) fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0, VN_TINT[v.loc]); // 화면 전체에: 무대 가장자리에 경계가 생기지 않게
      const key = artKey(who, v.face), F = v.emote && key && ART.face && ART.face[who] && ART.face[who][key]; // 얼굴 위치 [가운데 x, 가운데 y, 크기]
      if (F) { // 머리 오른쪽 위에. 볼의 빗금은 볼 근처, 땀과 눈물은 머리 옆에
        const hs = F[2] * size, e = v.emote.k, at = e === 'blush' ? [0.15, 0.1] : e === 'sweat' ? [0.41, -0.24] : e === 'tear' ? [0.41, -0.12] : [0.39, -0.37];
        vnEmote(e, 360 - size / 2 + F[0] * size + hs * at[0], bottom - size + F[1] * size + hs * at[1], v.emote.t);
      }
    }
    // 위 표시줄: 왼쪽에 장소, 오른쪽에 관계와 다음 단계까지의 막대
    const ui = G.state.sceneT > 0 ? easeOut((G.state.sceneT - 0.1) / MOTION.base) : 1; // 장면에 들어온 직후에는 가림막 뒤에서 잠깐 기다렸다 나온다
    ctx.save(); ctx.globalAlpha = ui; ctx.translate(0, (ui - 1) * 12);
    setFont(FS.sm, true);
    vnDarkPill(20, 24, ctx.measureText(v.place).width + 66, 48); uiIcon('pin', 46, 48, 22, UI.brand); text(v.place, 64, 49, FS.sm, UI.white, 'left', true);
    if (REPLAY.on) { // 다시보기: 관계 대신 '다시보기' 표시와 나가기 (호감도는 움직이지 않는다)
      const L = P5.p5Ui.memories; setFont(FS.sm, true);
      const qw = ctx.measureText(L.quit).width + 66, tw = ctx.measureText(L.replay).width + 40;
      vnDarkPill(700 - qw - 12 - tw, 24, tw, 48); text(L.replay, 700 - qw - 12 - tw / 2, 49, FS.sm, UI.brand, 'center', true);
      vnPill('quit', 700 - qw, 48, qw, L.quit, 'close', false, false);
    } else if (v.owner) {
      const R = STORY.rel[v.rel0], label = R.label, T = [0, ...relCuts(v.owner)];
      setFont(FS.sm, true);
      const w = ctx.measureText(label).width + 166, x = 700 - w, k = popScale(fxClock - v.relPop, MOTION.pop, 0.12);
      const frac = v.rel0 >= 3 ? 1 : clamp((v.affView - T[v.rel0]) / (T[v.rel0 + 1] - T[v.rel0]), 0, 1);
      v.relAt = [637, 48]; // 하트가 날아와 닿는 곳 (막대의 가운데)
      ctx.save(); ctx.translate(x + w / 2, 48); ctx.scale(k, k); ctx.translate(-(x + w / 2), -48);
      vnDarkPill(x, 24, w, 48); relMark(v.rel0, x + 28, 48, FS.sm, true); text(label, x + 46, 49, FS.sm, UI.white, 'left', true);
      uiBar(592, 45, 90, 6, frac, UI.pink, { back: rgbA(UI.white, 0.24) });
      ctx.restore();
      const u = v.plus ? (fxClock - v.plus.t0) / 0.9 : 1;
      if (u >= 0 && u < 1) { // 오른 호감도: 관계 표시 아래에 잠깐
        const s = '+' + v.plus.n; setFont(FS.md, true);
        const lw = ctx.measureText(s).width + 60, ly = 102 - 8 * easeOut(u * 2);
        ctx.save(); ctx.globalAlpha *= clamp(u * 8, 0, 1) * clamp((1 - u) * 3.5, 0, 1);
        vnDarkPill(700 - lw, ly - 19, lw, 38); uiIcon('heart', 700 - lw + 26, ly, 20, UI.pink); text(s, 700 - lw + 42, ly + 1, FS.md, UI.pink, 'left', true);
        ctx.restore();
      }
    }
    ctx.restore();
    // 대사 창: 남색 판 + 흰 글자. 위 가장자리에 화자의 색, 왼쪽 위에 이름표
    const { boxX: bx, boxW: bw } = VN, cr = show && show.s ? STORY.crew[show.s] : null;
    enter(ui);
    ctx.fillStyle = rgbA(UI.navy, darkA(tune.vnBoxAlpha)); ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, R.lg); ctx.fill();
    if (cr) { ctx.save(); ctx.clip(); fillRect(bx, by, bw, 3, cr.color); ctx.restore(); }
    if (show) {
      const s = s0, size = ts.size, lineH = ts.line, a0 = ctx.globalAlpha; // 줄바꿈은 위에서 전체 문장으로 정했다: 글자만 차례로 드러낸다
      let left = picking ? s.length : Math.floor(v.chars);
      v.lines.forEach((l: Loose, i: Loose) => { if (left > 0) text(l.slice(0, left), VN.textX, by + VN.lineTop + i * lineH, size, show.s ? UI.white : UI.inkSoft, 'left'); left -= l.length + 1; });
      ctx.globalAlpha = a0;
      if (cr) {
        setFont(FS.lg, true);
        const nw = Math.max(124, ctx.measureText(cr.name).width + 60);
        ctx.fillStyle = onColor(cr.color); const nk = popScale(v.showT, MOTION.pop, 0.08); // 화자가 바뀌면 이름표가 한 번 튄다
        ctx.save(); ctx.translate(44 + nw / 2, by); ctx.scale(nk, nk); ctx.translate(-(44 + nw / 2), -by);
        ctx.beginPath(); ctx.roundRect(44, by - 26, nw, 52, R.pill); ctx.fill();
        text(cr.name, 44 + nw / 2, by + 1, FS.lg, UI.white, 'center', true);
        ctx.restore();
      }
      if (!picking && v.chars >= s.length) { const ay = by + bh - 25 + 3 * Math.sin(t * 5.5); poly([656, ay - 5, 676, ay - 5, 666, ay + 7], UI.white, null); } // 다 나왔다: 다음으로
    }
    enterEnd();
    // 선택지: 대사 창이 있던 자리에 차례로 쌓인다 (얼굴을 가리지 않는다)
    if (picking && REPLAY.on) { // 다시보기: 선택지 위에 '기록에 남지 않는다' 한 줄 (고르는 순간에 보이게)
      const s = P5.p5Ui.memories.replayNote, ny = vnChoiceY(n.c.length, 0) - 34, a = clamp(v.choiceT / MOTION.base, 0, 1);
      setFont(FS.xs, true); const nw = ctx.measureText(s).width + 40;
      ctx.save(); ctx.globalAlpha *= a; vnDarkPill(360 - nw / 2, ny - 20, nw, 40); text(s, 360, ny + 1, FS.xs, UI.inkSoft, 'center', true); ctx.restore();
    }
    if (picking) n.c.forEach((o: Loose, k: Loose) => {
      const p = easeOut((v.choiceT - k * 0.05) / MOTION.base), y = vnChoiceY(n.c.length, k);
      if (p <= 0) return;
      enter(p); btn('c' + k, 20, y, 680, 88, UI.card, null, () => vnChoiceInner(y, k, fill(optText(o)), false), { r: R.lg, hold: true }); enterEnd();
    });
    else zone('next', view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0); // 무대 밖 띠를 눌러도 넘어간다
    if (v.picked) { // 방금 고른 것: 고른 선택지만 브랜드색으로 채워지고 나머지는 흐려진다
      const P = v.picked, hold = Math.max(0.01, tune.vnPickHold), f = clamp(P.t / hold, 0, 1), out = clamp((P.t - hold) / MOTION.fast, 0, 1);
      P.opts.forEach((label: Loose, k: Loose) => {
        const y = vnChoiceY(P.opts.length, k), sel = k === P.k, a = sel ? 1 - out : (1 - f) * 0.7;
        if (a <= 0) return;
        ctx.save(); ctx.globalAlpha = a; if (sel) ctx.translate(0, -12 * easeOut(out));
        ctx.fillStyle = UI.white; ctx.beginPath(); ctx.roundRect(20, y, 680, 88, R.lg); ctx.fill();
        if (sel) { ctx.save(); ctx.clip(); fillRect(20, y, 680 * easeOut(f), 88, UI.brand); ctx.restore(); }
        vnChoiceInner(y, k, label, sel);
        ctx.restore();
      });
    }
    // 편의 버튼: 자동(A), 넘기기(S). 선택지가 떠 있는 동안에는 자리를 비킨다
    const pa = ui * (picking ? 1 - clamp(v.choiceT / MOTION.fast, 0, 1) : v.picked ? clamp((v.picked.t - tune.vnPickHold) / MOTION.fast, 0, 1) : 1);
    if (pa > 0) {
      ctx.save(); ctx.globalAlpha = pa;
      vnPill('log', 338, by, 100, P5.p5Ui.backlog.button, 'log', false, picking); // 대화 기록 (L)
      vnPill('auto', 448, by, 100, '자동', 'auto', vnPref.auto, picking); // 창의 위 가장자리에 걸친다 (왼쪽의 이름표와 같은 줄)
      vnPill('skip', 558, by, 118, '넘기기', 'skip', v.skip, picking);
      ctx.restore();
    }
  },
};
