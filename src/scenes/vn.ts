import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { H, W } from '../core/env';
import { ctx } from '../core/screen';
import { ART } from '../assets/art';
import { getImg } from '../assets/images';
import { UI, clamp, drawLoc, easeBack, easeOut, fillRect, luma, poly, rgbA, setFont, shade, text, uiBar, uiIcon, wrap } from '../render/art';
import { zone } from '../input/input';
import { sfx } from '../audio/sfx';
import { fxClock } from '../render/fx';
import { fill } from '../narrative/text';
import { vnChoiceY } from '../render/vn-layout';
import { optText, vnChoose, vnNext, vnPref, vnText } from '../narrative/vn';
import { artKey, btn, drawChar, drawCharShadow, drawPortrait, enter, enterEnd, popScale, pressOf } from '../render/widgets';
import { scenes } from './registry';
// 장면: 이야기(대화) 화면
// 배치: 스탠딩은 가운데에 서고 아래 끝을 대사 창이 덮는다. 글자 자리는 위아래의 남색 띠가 눌러 준다.
const VN = { boxX: 20, boxY: 912, boxW: 680, boxH: 284, textX: 50, textW: 620, lineY: 962, lineH: 46, bottom: 940, pillY: 862 };
const VN_EMOTE: Record<string, string> = { surprised: 'bang', flustered: 'sweat', shy: 'blush', annoyed: 'anger', angry: 'anger', happy: 'spark', tears: 'tear' }; // 표정이 바뀌는 순간 머리 옆에 잠깐 뜨는 기호
const VN_TINT: Record<string, string> = { alley: 'rgba(20,40,90,0.14)', hall: 'rgba(20,40,90,0.12)', eaves: 'rgba(20,50,100,0.16)', street: 'rgba(20,40,90,0.14)', bar: 'rgba(120,50,20,0.10)', cafe: 'rgba(255,170,80,0.07)', home: 'rgba(255,190,110,0.06)', freezer: 'rgba(120,200,255,0.10)' }; // 장면의 빛을 캐릭터에도 살짝 입힌다

function vnDarkPill(x: number, y: number, w: number, h: number) { ctx.fillStyle = rgbA(UI.navy, 0.78); ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); }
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
  const u = t / 0.7, wet = kind === 'sweat' || kind === 'tear', k = easeBack(t / 0.16);
  const solid = () => { ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = UI.navy; ctx.lineWidth = 2; ctx.stroke(); };
  const lines = (draw: Loose) => { for (const [c, lw] of [[UI.navy, 9], ['#ffffff', 5]] as [string, number][]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); draw(); ctx.stroke(); } };
  const drop = (dx: number, dy: number, s: Loose, rot: Loose) => { ctx.save(); ctx.translate(dx, dy); ctx.rotate(rot); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(0, -13); ctx.bezierCurveTo(9, 0, 8, 10, 0, 10); ctx.bezierCurveTo(-8, 10, -9, 0, 0, -13); ctx.closePath(); ctx.restore(); solid(); };
  const star = (dx: number, dy: number, R: Loose) => { ctx.beginPath(); ctx.moveTo(dx, dy - R); for (const [ex, ey] of [[R, 0], [0, R], [-R, 0], [0, -R]]) ctx.quadraticCurveTo(dx, dy, dx + ex, dy + ey); ctx.closePath(); solid(); };
  ctx.save(); ctx.globalAlpha *= clamp((0.7 - t) / 0.18, 0, 1);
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
  ctx.fillStyle = sel ? '#ffffff' : UI.brand; ctx.beginPath(); ctx.arc(62, y + 44, 18, 0, Math.PI * 2); ctx.fill();
  text(String(k + 1), 62, y + 45, 22, UI.ink, 'center', true);
  let size = 26, lines = wrap(label, 576, size, true);
  if (lines.length > 2) { size = 24; lines = wrap(label, 576, size, true); }
  lines.forEach((l, j) => text(l, 96, y + 45 + (j - (lines.length - 1) / 2) * 32, size, UI.ink, 'left', true));
}
// 대사 창 위의 작은 알약 버튼 (자동, 넘기기). y = 세로 가운데, on = 켜짐, off = 지금은 누를 수 없음. 탭 영역은 높이 56
function vnPill(id: string, x: number, y: number, w: number, label: string, icon: Loose, on: Loose, off: Loose) {
  const k = 1 - 0.04 * pressOf(id), fg = on ? UI.ink : '#ffffff';
  ctx.save(); ctx.translate(x + w / 2, y); ctx.scale(k, k); ctx.translate(-(x + w / 2), -y);
  if (on) { ctx.fillStyle = UI.brand; ctx.beginPath(); ctx.roundRect(x, y - 22, w, 44, 22); ctx.fill(); } else vnDarkPill(x, y - 22, w, 44);
  uiIcon(icon, x + 25, y, 18, fg); text(label, x + 41, y + 1, 20, fg, 'left', true);
  ctx.restore();
  if (!off) zone(id, x - 2, y - 28, w + 4, 56);
}

scenes.event = {
  keys: { Enter: 'next', Space: 'next', Digit1: 'c0', Digit2: 'c1', Digit3: 'c2', KeyA: 'auto', KeyS: 'skip' },
  act(id: string) {
    const v = G.state.vn;
    if (id === 'next') { if (v.skip) v.skip = false; else vnNext(); } // 넘기는 중에 화면을 누르면 멈춘다
    else if (id === 'auto') { vnPref.auto = !vnPref.auto; v.autoT = 0; sfx.tap(); }
    else if (id === 'skip') { v.skip = !v.skip; v.skipT = 0; sfx.tap(); }
    else vnChoose(Number(id[1]));
  },
  update(dt: number) {
    G.state.t += dt;
    const v = G.state.vn, n = v.nodes[v.i], picking = !!(n && n.c), show = picking ? v.last : n;
    v.age += dt;
    // 보여 주는 상태: 화자와 표정이 바뀐 때, 감정 기호, 지문일 때 물러남, 관계 막대, 고른 선택지
    const newWho = v.seenWho !== v.shown, newFace = newWho || v.seenFace !== v.face;
    if (newWho) { v.seenWho = v.shown; v.showT = 0; } else v.showT += dt;
    if (newFace) { v.seenFace = v.face; if (!newWho) v.faceT = 0; const e = v.shown && VN_EMOTE[v.face]; v.emote = e ? { k: e, t: 0 } : null; } else v.faceT += dt;
    if (v.emote && (v.emote.t += dt) >= 0.7) v.emote = null;
    v.dim += ((show && !show.s ? 1 : 0) - v.dim) * Math.min(1, dt * 9);
    v.affView += (v.affSeen - v.affView) * Math.min(1, dt * 7);
    if (v.picked && (v.picked.t += dt) >= tune.vnPickHold + 0.16) v.picked = null;
    if (picking) { v.choiceT += dt; v.skip = false; return; }
    if (!n || (v.picked && v.picked.t < tune.vnPickHold)) return; // 고른 선택지가 채워지는 동안은 다음 대사가 기다린다
    const full = vnText(n).length, before = Math.floor(v.chars);
    v.chars = Math.min(full, v.chars + tune.typeSpeed * dt);
    if (Math.floor(v.chars) > before && Math.floor(v.chars) % 3 === 0) sfx.blip(n.s);
    if (v.skip) { if ((v.skipT += dt) >= tune.vnSkipGap) { v.skipT = 0; v.chars = full; vnNext(); } } // 넘기기: 다음 선택지나 장면 끝까지
    else if (vnPref.auto && v.chars >= full && (v.autoT += dt) >= tune.vnAutoWait) vnNext();          // 자동: 다 나오고 조금 뒤에 넘어간다
  },
  draw() {
    const v = G.state.vn, n = v.nodes[v.i], t = G.state.t, picking = !!(n && n.c), show = picking ? v.last : n, who = v.shown, cg = v.id && ART.cg[v.id];
    // 배경: 아주 느리게 다가왔다 물러나고, 글자 자리는 남색 띠가 눌러 준다
    const z = 1 + 0.025 * (1 - Math.cos(t * Math.PI / 20));
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2); drawLoc(v.loc, t); ctx.restore();
    fillRect(0, 0, W, 110, rgbA(UI.navy, 0.28)); fillRect(0, 860, W, 420, rgbA(UI.navy, 0.38));
    // 스탠딩: 틀도 받침도 없이 세운다. 화자가 바뀌면 아래에서 올라오고, 표정이 바뀌면 살짝 커졌다 돌아오고, 가만히 있을 때는 숨을 쉰다
    if (cg) drawPortrait(v.owner || who || 'seongdo', v.face, 30, 150, 660, 440, v.id);
    else if (who) {
      const size = tune.vnCharSize, bottom = VN.bottom, inP = v.seenWho === who ? easeOut(v.showT / 0.22) : 1; // (update 를 거치지 않고 그리는 점검용 화면에서는 바로 보인다)
      const pulse = 1 + 0.015 * Math.sin(Math.PI * clamp(v.faceT / 0.14, 0, 1)), breath = 1 + 0.004 * Math.sin(t * Math.PI / 1.6);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, VN.boxY + 2); ctx.clip(); // 대사 창 아래로는 비치지 않게 창의 위 끝에서 자른다
      ctx.translate(360, bottom + (1 - inP) * 20); ctx.scale(pulse, pulse * breath); ctx.translate(-360, -bottom); ctx.globalAlpha = inP;
      drawCharShadow(who, v.face, 360, bottom, size, 0.3);
      drawChar(who, v.face, 360, bottom, size, 1);
      if (v.dim > 0.01) vnDimChar(who, v.face, 360, bottom, size, 0.12 * v.dim); // 지문 동안에는 한 걸음 물러난다
      ctx.restore();
      if (VN_TINT[v.loc]) fillRect(0, 0, W, VN.boxY, VN_TINT[v.loc]);
      const key = artKey(who, v.face), F = v.emote && key && ART.face && ART.face[who] && ART.face[who][key]; // 얼굴 위치 [가운데 x, 가운데 y, 크기]
      if (F) { // 머리 오른쪽 위에. 볼의 빗금은 볼 근처, 땀과 눈물은 머리 옆에
        const hs = F[2] * size, e = v.emote.k, at = e === 'blush' ? [0.15, 0.1] : e === 'sweat' ? [0.41, -0.24] : e === 'tear' ? [0.41, -0.12] : [0.39, -0.37];
        vnEmote(e, 360 - size / 2 + F[0] * size + hs * at[0], bottom - size + F[1] * size + hs * at[1], v.emote.t);
      }
    }
    // 위 표시줄: 왼쪽에 장소, 오른쪽에 관계와 다음 단계까지의 막대
    const ui = G.state.sceneT > 0 ? easeOut((G.state.sceneT - 0.1) / 0.22) : 1; // 장면에 들어온 직후에는 가림막 뒤에서 잠깐 기다렸다 나온다
    ctx.save(); ctx.globalAlpha = ui; ctx.translate(0, (ui - 1) * 12);
    setFont(22, true);
    vnDarkPill(20, 24, ctx.measureText(v.place).width + 66, 48); uiIcon('pin', 46, 48, 22, UI.brand); text(v.place, 64, 49, 22, '#ffffff', 'left', true);
    if (v.owner) {
      const R = STORY.rel[v.rel0], label = `${R.e} ${R.label}`, T = [0, tune.rel1, tune.rel2, tune.rel3];
      setFont(22, true);
      const w = ctx.measureText(label).width + 138, x = 700 - w, k = popScale(fxClock - v.relPop, 0.3, 0.12);
      const frac = v.rel0 >= 3 ? 1 : clamp((v.affView - T[v.rel0]) / (T[v.rel0 + 1] - T[v.rel0]), 0, 1);
      v.relAt = [637, 48]; // 하트가 날아와 닿는 곳 (막대의 가운데)
      ctx.save(); ctx.translate(x + w / 2, 48); ctx.scale(k, k); ctx.translate(-(x + w / 2), -48);
      vnDarkPill(x, 24, w, 48); text(label, x + 18, 49, 22, '#ffffff', 'left', true);
      uiBar(592, 45, 90, 6, frac, UI.pink, { back: 'rgba(255,255,255,0.24)' });
      ctx.restore();
      const u = v.plus ? (fxClock - v.plus.t0) / 0.9 : 1;
      if (u >= 0 && u < 1) { // 오른 호감도: 관계 표시 아래에 잠깐
        const s = '+' + v.plus.n; setFont(24, true);
        const lw = ctx.measureText(s).width + 60, ly = 102 - 8 * easeOut(u * 2);
        ctx.save(); ctx.globalAlpha *= clamp(u * 8, 0, 1) * clamp((1 - u) * 3.5, 0, 1);
        vnDarkPill(700 - lw, ly - 19, lw, 38); uiIcon('heart', 700 - lw + 26, ly, 20, UI.pink); text(s, 700 - lw + 42, ly + 1, 24, UI.pink, 'left', true);
        ctx.restore();
      }
    }
    ctx.restore();
    // 대사 창: 남색 판 + 흰 글자. 위 가장자리에 화자의 색, 왼쪽 위에 이름표
    const { boxX: bx, boxY: by, boxW: bw, boxH: bh } = VN, cr = show && show.s ? STORY.crew[show.s] : null;
    enter(ui);
    ctx.fillStyle = rgbA(UI.navy, 0.86); ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 28); ctx.fill();
    if (cr) { ctx.save(); ctx.clip(); fillRect(bx, by, bw, 3, cr.color); ctx.restore(); }
    if (show) {
      const s = vnText(show), size = show.s ? 30 : 28, wk = size + (G.JUA ? 'j' : 'n') + s, a0 = ctx.globalAlpha;
      if (v.wrapKey !== wk) { v.wrapKey = wk; v.lines = wrap(s, VN.textW, size); } // 줄바꿈은 전체 문장으로 미리 정하고, 글자만 차례로 드러낸다
      let left = picking ? s.length : Math.floor(v.chars);
      if (picking) ctx.globalAlpha = a0 * 0.6; // 선택지가 떠 있는 동안 직전 대사는 흐리게
      v.lines.forEach((l: Loose, i: Loose) => { if (left > 0) text(l.slice(0, left), VN.textX, VN.lineY + i * VN.lineH, size, show.s ? '#ffffff' : '#cfd8e6', 'left'); left -= l.length + 1; });
      ctx.globalAlpha = a0;
      if (cr) {
        setFont(28, true);
        const nw = Math.max(124, ctx.measureText(cr.name).width + 60);
        ctx.fillStyle = luma(cr.color) > 0.62 ? shade(cr.color, -0.16) : cr.color; ctx.beginPath(); ctx.roundRect(44, by - 26, nw, 52, 26); ctx.fill();
        text(cr.name, 44 + nw / 2, by + 1, 28, '#ffffff', 'center', true);
      }
      if (!picking && v.chars >= s.length) { const ay = 1171 + 3 * Math.sin(t * 5.5); poly([656, ay - 5, 676, ay - 5, 666, ay + 7], '#ffffff', null); } // 다 나왔다: 다음으로
    }
    enterEnd();
    // 선택지: 대사 창 위로 차례로 쌓인다
    if (picking) n.c.forEach((o: Loose, k: Loose) => {
      const p = easeOut((v.choiceT - k * 0.05) / 0.22), y = vnChoiceY(n.c.length, k);
      if (p <= 0) return;
      enter(p); btn('c' + k, 20, y, 680, 88, '#ffffff', null, () => vnChoiceInner(y, k, fill(optText(o)), false), { r: 26 }); enterEnd();
    });
    else zone('next', 0, 0, W, H);
    if (v.picked) { // 방금 고른 것: 고른 선택지만 브랜드색으로 채워지고 나머지는 흐려진다
      const P = v.picked, hold = Math.max(0.01, tune.vnPickHold), f = clamp(P.t / hold, 0, 1), out = clamp((P.t - hold) / 0.16, 0, 1);
      P.opts.forEach((label: Loose, k: Loose) => {
        const y = vnChoiceY(P.opts.length, k), sel = k === P.k, a = sel ? 1 - out : (1 - f) * 0.7;
        if (a <= 0) return;
        ctx.save(); ctx.globalAlpha = a; if (sel) ctx.translate(0, -12 * easeOut(out));
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(20, y, 680, 88, 26); ctx.fill();
        if (sel) { ctx.save(); ctx.clip(); fillRect(20, y, 680 * easeOut(f), 88, UI.brand); ctx.restore(); }
        vnChoiceInner(y, k, label, sel);
        ctx.restore();
      });
    }
    // 편의 버튼: 자동(A), 넘기기(S). 선택지가 떠 있는 동안에는 자리를 비킨다
    const pa = ui * (picking ? 1 - clamp(v.choiceT / 0.1, 0, 1) : v.picked ? clamp((v.picked.t - tune.vnPickHold) / 0.16, 0, 1) : 1);
    if (pa > 0) {
      ctx.save(); ctx.globalAlpha = pa;
      vnPill('auto', 472, VN.pillY, 100, '자동', 'auto', vnPref.auto, picking);
      vnPill('skip', 582, VN.pillY, 118, '넘기기', 'skip', v.skip, picking);
      ctx.restore();
    }
  },
};
