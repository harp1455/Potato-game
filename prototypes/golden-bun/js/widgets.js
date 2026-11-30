// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 이미지, 스탠딩, 버튼, 장면 목록
'use strict';
// ---- 이미지 슬롯: config.js 의 ART 에 적힌 파일만 불러온다 -------------------------------
const imgs = {};
function getImg(path) {
  if (!path) return null;
  if (!imgs[path]) { const im = new Image(); im.src = path; imgs[path] = im; }
  const im = imgs[path];
  return im.complete && im.naturalWidth ? im : null;
}
// 표정 이름: neutral, smile, shy, surprised, flustered, happy, work, annoyed, angry, tears, scorn. 없는 표정은 가까운 것으로 대신한다.
const FACE_ALIAS = { surprised: 'flustered', flustered: 'surprised', happy: 'smile', work: 'neutral', annoyed: 'angry', angry: 'annoyed', tears: 'shy', scorn: 'annoyed' };
const BUST_FACE = { flustered: 'surprised', happy: 'smile', work: 'neutral', annoyed: 'neutral', angry: 'neutral', tears: 'shy', scorn: 'neutral' };
function artKey(id, f) { const art = (window.ART && ART.crew[id]) || {}; return art[f] ? f : art[FACE_ALIAS[f]] ? FACE_ALIAS[f] : art.neutral ? 'neutral' : null; }
function drawPortrait(id, f, x, y, w, h, cgId, o = {}) {
  const cr = STORY.crew[id], art = (window.ART && ART.crew[id]) || {}, key = artKey(id, f), cg = cgId && ART.cg[cgId];
  const im = getImg(cg || (key && art[key]));
  const F = !cg && key && ART.face && ART.face[id] && ART.face[id][key]; // 배경을 지운 스탠딩이면 얼굴 위치 [가운데 x, 가운데 y, 크기]
  panel(x, y, w, h, o.r || 16, C.white, C.white, { shadow: o.shadow === undefined ? 6 : o.shadow, lip: false });
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, (o.r || 16) - 2); ctx.clip();
  if (!im || F) { ctx.fillStyle = shade(cr.color, 0.62); ctx.fillRect(x, y, w, h); }
  if (im && F && h >= 300) { // 큰 칸: 전신을 위에 맞춰 그대로
    const k = h / im.naturalHeight * 1.04;
    ctx.drawImage(im, x + (w - im.naturalWidth * k) / 2, y, im.naturalWidth * k, im.naturalHeight * k);
  } else if (im && F) { // 작은 칸: 얼굴 쪽을 당겨서
    const fs = F[2] * im.naturalHeight, sh = fs * (o.zoom || (w / h > 1.3 ? 1.45 : 1.15)), sw = sh * w / h;
    ctx.drawImage(im, F[0] * im.naturalWidth - sw / 2, F[1] * im.naturalHeight - fs * 0.54, sw, sh, x, y, w, h);
  } else if (im) {
    const k = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    ctx.drawImage(im, x + (w - im.naturalWidth * k) / 2, y + (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
  } else if (!key && !cg) drawCrewBust(id, x + w / 2, y + h * 0.68, h / 300, BUST_FACE[f] || f); // 스탠딩이 있는 크루는 불러오는 동안 빈 칸으로 둔다 (임시 그림이 먼저 비치지 않게)
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, o.r || 16); ctx.strokeStyle = C.white; ctx.lineWidth = 5; ctx.stroke(); // 그림과 어울리게 검은 테 대신 흰 테
  ctx.beginPath(); ctx.roundRect(x - 2, y - 2, w + 4, h + 4, (o.r || 16) + 2); ctx.strokeStyle = shade(cr.color, -0.1); ctx.lineWidth = 2; ctx.stroke();
  if (!im && !key && h > 300) text('임시 그림 · 이미지 슬롯', x + w - 16, y + 24, 20, C.ink2, 'right');
}

function drawChar(id, f, cx, bottom, size, alpha = 1) { // 배경 없는 스탠딩을 틀 없이 그대로 세운다. size = 한 변 길이, bottom = 아래 끝
  const art = (window.ART && ART.crew[id]) || {}, key = artKey(id, f), im = key ? getImg(art[key]) : null;
  if (im) { ctx.globalAlpha = alpha; ctx.drawImage(im, cx - size / 2, bottom - size, size, size); ctx.globalAlpha = 1; }
  else if (!key) drawCrewBust(id, cx, bottom - size * 0.36, size / 420, BUST_FACE[f] || f);
}
function drawChibi(id, cx, bottom, h) { // 2등신 작은 캐릭터. 없으면 얼굴 칸으로 대신한다
  const p = window.ART && ART.chibi && ART.chibi[id], im = getImg(p);
  if (im) { const w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, cx - w / 2, bottom - h, w, h); }
  else if (!p) drawPortrait(id, 'work', cx - h * 0.5, bottom - h * 0.94, h, h * 0.94, null, { shadow: 0, r: 12 });
}

// ---- 버튼 ---------------------------------------------------------------------------------
function btn(id, x, y, w, h, c1, c2, draw, o = {}) { // 눌리면 살짝 들어가는 버튼
  const p = clamp((press[id] || 0) / 0.16, 0, 1), k = 1 - 0.06 * p;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2 + 4 * p); ctx.scale(k, k); ctx.translate(-(x + w / 2), -(y + h / 2));
  panel(x, y, w, h, o.r || 18, c1, c2, { shadow: (o.shadow === undefined ? 6 : o.shadow) * (1 - p) });
  if (draw) draw();
  ctx.restore();
  zone(id, x, y, w, h);
}
function labelBtn(id, x, y, w, h, label, c1, c2, size = 30, white = true) {
  btn(id, x, y, w, h, c1, c2, () => { if (white) textO(label, x + w / 2, y + h / 2 - 1, size, C.white, shade(c2, -0.5), 6); else text(label, x + w / 2, y + h / 2 + 1, size, C.ink, 'center', true); }, { r: 22 });
}
function staminaRow(x, y, n, s = 1) { for (let i = 0; i < 5; i++) drawBolt(x + i * 28 * s, y, s, i < n); }

// ---- Scenes -------------------------------------------------------------------------------
let scene, state;
function reset() {
  seed = Number(params.get('seed')) || CONFIG.seed;
  state = { t: 0, sceneT: 0, score: 0, gained: '', save: newSave('신입') };
  startDay('seongdo'); // ?scene=play 로 바로 열어도 근무가 돌아가게
}
function header(title, sub) {
  fillRect(0, 0, W, 140, C.cherry);
  fillRect(0, 136, W, 6, C.sun);
  textO(title, 360, sub ? 52 : 70, 38, C.white, C.ink, 8);
  if (sub) text(sub, 360, 104, 22, C.sun, 'center', true);
}

const scenes = {}; // 장면은 js/scenes-*.js 에서 하나씩 붙인다
