// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 입력, 소리, 화면 효과, 저장, 관계와 날짜
'use strict';
// ---- Input ------------------------------------------------------------------------------
const down = new Set(), hit = new Set();
const pressed = code => hit.has(code);
const taps = []; let zones = [], zoneRects = {};
const press = {}; // 버튼이 눌린 직후의 눌림 애니메이션 (초)
function zone(id, x, y, w, h) { zones.push({ id, x, y, w, h, scene }); zoneRects[id] = [x, y, w, h]; }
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
  const r = canvas.getBoundingClientRect();
  taps.push({ x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H });
  e.preventDefault();
});
addEventListener('pointerdown', () => startAudio());
addEventListener('blur', () => down.clear());

// ---- Audio --------------------------------------------------------------------------------
let audio = null, muted = false;
function startAudio() {
  if (!audio) {
    const ac = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)();
    const out = ac.createGain(); out.gain.value = muted ? 0 : tune.volume;
    out.connect(ac.destination); audio = { ac, out };
  }
  if (audio.ac.state === 'suspended') audio.ac.resume();
}
function setMuted(m) { muted = m; if (audio) audio.out.gain.value = m ? 0 : tune.volume; }
addEventListener('tune', () => setMuted(muted));
function tone(freq, dur, type = 'square', vol = 0.3, delay = 0) {
  if (!audio || muted) return;
  const t = audio.ac.currentTime + delay, o = audio.ac.createOscillator(), g = audio.ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.out); o.start(t); o.stop(t + dur);
}
const sfx = {
  tap: () => tone(520, 0.05, 'triangle', 0.2),
  drop: k => tone(300 + k * 60, 0.07, 'triangle', 0.25),
  ready: () => { tone(700, 0.08, 'triangle', 0.25); tone(1050, 0.1, 'triangle', 0.2, 0.06); },
  serve: () => { tone(880, 0.1, 'triangle', 0.3); tone(1320, 0.16, 'triangle', 0.3, 0.08); },
  bad: () => tone(150, 0.22, 'sawtooth', 0.2),
  peak: () => { tone(660, 0.15, 'square', 0.2); tone(990, 0.25, 'square', 0.2, 0.15); },
  blip: who => tone({ minjun: 190, gwangsik: 150, gwancheol: 220, daeheon: 300, taebeom: 170, seongdo: 330 }[who] || 260, 0.03, 'square', 0.08),
  choice: () => { tone(600, 0.08, 'triangle', 0.25); tone(900, 0.12, 'triangle', 0.25, 0.07); },
  stamp: () => { tone(220, 0.2, 'triangle', 0.35); tone(880, 0.3, 'triangle', 0.25, 0.1); },
};

// ---- 화면 효과: 입자, 날아가는 것, 뜨는 글자, 흔들림, 번쩍, 띠 알림, 장면 전환 -----------------------
// 전부 보이기만 하는 것이다: 규칙과 판정에는 닿지 않는다 (난수도 게임과 따로 쓴다).
const fx = [], flyers = []; let vseed = 7, fxClock = 0;
function vr() { vseed = (vseed * 1664525 + 1013904223) >>> 0; return vseed / 4294967296; } // 보이는 것에만 쓰는 난수
// burst(kind, x, y, n, o): (x, y) 에서 n 개를 터뜨린다.
//   kind = 'coin' | 'heart' | 'star'(위로 튀었다 떨어진다) | 'spark'(사방으로 뻗는 짧은 선) | 'ring'(퍼지는 고리, n 겹) | 'confetti'(돌며 떨어지는 색종이) | 'puff'(연기)
//   o.sp 퍼지는 폭 · o.up 튀는 힘 · o.g 중력 · o.s 크기 · o.c 색 · o.r 고리와 연기의 반지름 · o.life 수명(초)
function burst(k, x, y, n, o = {}) {
  const pal = [UI.brand, UI.cherry, UI.mint, UI.sky, UI.pink, '#ffffff'];
  for (let i = 0; i < n; i++) {
    const p = { k, x, y, t: 0, s: o.s || 1, c: o.c, rot: vr() * 6.283, spin: (vr() - 0.5) * 16, drag: 0 };
    if (k === 'ring') { p.vx = p.vy = p.g = 0; p.life = o.life || 0.42; p.r = o.r || 90; p.t = -i * 0.09; }
    else if (k === 'spark') { const a = (i + vr() * 0.7) / n * 6.283, v = (o.sp || 420) * (0.55 + vr() * 0.5); p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.g = 0; p.drag = 5; p.life = o.life || 0.3 + vr() * 0.12; }
    else if (k === 'confetti') { p.vx = (vr() - 0.5) * (o.sp || 640); p.vy = -(240 + vr() * (o.up || 560)); p.g = o.g === undefined ? 1100 : o.g; p.drag = 1.8; p.life = o.life || 1.3 + vr() * 0.6; p.c = o.c || pal[i % pal.length]; p.w = 9 + vr() * 8; }
    else if (k === 'puff') { const a = vr() * 6.283, v = (o.sp || 90) * (0.4 + vr()); p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - 30; p.g = -40; p.drag = 2.5; p.life = o.life || 0.5 + vr() * 0.25; p.r = (o.r || 26) * (0.6 + vr() * 0.6); }
    else { p.vx = (vr() - 0.5) * (o.sp || 320); p.vy = -(120 + vr() * (o.up || 320)); p.g = o.g === undefined ? 900 : o.g; p.life = o.life || 0.6 + vr() * 0.4; }
    fx.push(p);
  }
}
// floatText(txt, x, y, c): 그 자리에서 톡 튀어나와 떠오르는 짧은 알림. 어느 바탕에서도 읽히게 남색 알약 위에 c 색 글자(26)
function floatText(txt, x, y, c) { fx.push({ k: 'txt', x, y, vx: 0, vy: -46, t: 0, life: 1.1, g: 0, drag: 1.2, txt, c }); }
// flyTo(kind, x0, y0, x1, y1, o): 포물선으로 날아가 도착하면 o.done() 을 부른다. kind = 'coin' | 'heart' | 'star' | 음식 id(drawItem)
//   o.dur(0.5초) · o.delay(출발을 늦춘다) · o.arc(솟는 높이, 기본 거리의 30%) · o.s 크기 · o.draw(x, y, s) 직접 그리기 · o.done 도착했을 때 한 번
function flyTo(kind, x0, y0, x1, y1, o = {}) {
  flyers.push({ k: kind, x0, y0, x1, y1, t: -(o.delay || 0), dur: o.dur || 0.5, arc: o.arc === undefined ? Math.hypot(x1 - x0, y1 - y0) * 0.3 : o.arc, s: o.s || 1, draw: o.draw, done: o.done });
}
// shake(amount, dur): 화면 전체가 amount px 만큼 흔들렸다가 dur 초 동안 잦아든다
const quake = { a: 0, t: 0, dur: 0 };
function shake(amount = 6, dur = 0.25) { quake.a = amount; quake.t = 0; quake.dur = dur; }
function shakeOffset() { // 지금 흔들리는 만큼 [dx, dy]. 흔들리지 않으면 null
  if (quake.t >= quake.dur) return null;
  const k = quake.a * (1 - quake.t / quake.dur);
  return [Math.sin(quake.t * 97) * k, Math.cos(quake.t * 71) * k * 0.7];
}
// flash(color, dur): 화면 전체가 그 색으로 번쩍였다가 dur 초 동안 사라진다
const blink = { c: null, t: 0, dur: 0 };
function flash(color = '#ffffff', dur = 0.15) { blink.c = color; blink.t = 0; blink.dur = dur; }
// banner(text, sub, color, dur, y): 화면 가운데를 지나가는 띠 알림. 어느 장면에서나 맨 위에 그려진다. sub 는 작은 둘째 줄(없어도 된다). dur 기본 1.4초. y = 띠의 위 끝(기본 566: 화면 가운데. 얼굴을 가리면 안 될 때만 옮긴다)
const ribbon = { text: null, sub: '', c: null, t: 0, dur: 0, y: 566 };
function banner(txt, sub = '', color = UI.cherry, dur = 1.4, y = 566) { ribbon.text = txt; ribbon.sub = sub || ''; ribbon.c = color; ribbon.t = 0; ribbon.dur = dur; ribbon.y = y; }
// sceneWipe(kind): 장면 전환. 'brand' = 가림막이 오른쪽으로 빠져나간다(장면이 바뀔 때 main.js 가 부른다) · 'navy' = 남색에서 밝아진다(대화 중 장소가 바뀔 때)
const wipe = { k: null, t: 0 };
function sceneWipe(kind = 'brand') { wipe.k = kind; wipe.t = 0; }
function clearFx() { fx.length = 0; flyers.length = 0; ribbon.text = null; blink.c = null; quake.dur = 0; } // 떠 있는 효과를 전부 지운다
function updateFx(dt) {
  fxClock += dt;
  for (let i = fx.length - 1; i >= 0; i--) {
    const p = fx[i]; p.t += dt;
    if (p.t < 0) continue;
    if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
    if (p.t >= p.life) fx.splice(i, 1);
  }
  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.t += dt;
    if (f.t >= f.dur) { flyers.splice(i, 1); if (f.done) f.done(); }
  }
  if (quake.t < quake.dur) quake.t += dt;
  if (blink.c) { blink.t += dt; if (blink.t >= blink.dur) blink.c = null; }
  if (ribbon.text) { ribbon.t += dt; if (ribbon.t >= ribbon.dur) ribbon.text = null; }
  if (wipe.k) { wipe.t += dt; if (wipe.t >= (wipe.k === 'navy' ? 0.25 : tune.wipeTime)) wipe.k = null; }
  for (const id in press) if (press[id] > 0) press[id] -= dt;
}
function drawFlyer(k, x, y, s, draw) {
  if (draw) draw(x, y, s);
  else if (k === 'coin') drawCoin(x, y, 12 * s);
  else if (k === 'heart') drawHeart(x, y, s);
  else if (k === 'star') drawStar(x, y, 13 * s, C.sun, 0);
  else drawItem(k, x, y, 0.5 * s);
}
function drawFx() { // 장면 위에 그리는 입자들 (화면과 같이 흔들린다)
  for (const p of fx) {
    if (p.t < 0) continue;
    const u = p.t / p.life;
    ctx.globalAlpha = clamp((1 - u) * 2.5, 0, 1);
    if (p.k === 'coin') drawCoin(p.x, p.y, 10 * p.s);
    else if (p.k === 'heart') drawHeart(p.x, p.y, 0.9 * p.s);
    else if (p.k === 'star') drawStar(p.x, p.y, 11 * p.s, C.sun, p.t * 6);
    else if (p.k === 'ring') {
      const e = easeOut(u); ctx.globalAlpha = 1 - u;
      ctx.beginPath(); ctx.arc(p.x, p.y, 8 + (p.r * p.s - 8) * e, 0, Math.PI * 2); ctx.strokeStyle = p.c || UI.brand; ctx.lineWidth = Math.max(1.5, 9 * (1 - e)); ctx.stroke();
    } else if (p.k === 'spark') {
      const v = Math.hypot(p.vx, p.vy) || 1, len = Math.min(26, v * 0.05) * p.s;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / v * len, p.y - p.vy / v * len);
      ctx.strokeStyle = p.c || '#ffffff'; ctx.lineWidth = 4 * p.s; ctx.lineCap = 'round'; ctx.stroke();
    } else if (p.k === 'confetti') {
      ctx.globalAlpha = clamp((1 - u) * 4, 0, 1);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.t * 9 + p.rot)); // 뒤집히며 팔랑인다
      ctx.fillStyle = p.c; ctx.fillRect(-p.w * p.s / 2, -p.w * p.s * 0.3, p.w * p.s, p.w * p.s * 0.6); ctx.restore();
    } else if (p.k === 'puff') {
      ctx.globalAlpha = 0.5 * (1 - u);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.s * (0.5 + 0.8 * easeOut(u)), 0, Math.PI * 2); ctx.fillStyle = p.c || '#ffffff'; ctx.fill();
    } else if (p.k === 'txt') {
      const k = easeBack(p.t / 0.18); setFont(26, true);
      const w = ctx.measureText(p.txt).width + 36;
      ctx.globalAlpha = clamp((1 - u) * 3, 0, 1);
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(k, k);
      ctx.fillStyle = 'rgba(27,38,56,0.88)'; ctx.beginPath(); ctx.roundRect(-w / 2, -22, w, 44, 22); ctx.fill();
      text(p.txt, 0, 1, 26, !p.c || p.c === C.ink ? '#ffffff' : p.c, 'center', true); ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of flyers) {
    if (f.t < 0) continue;
    const u = f.t / f.dur, e = u * u, x = lerp(f.x0, f.x1, e), y = lerp(f.y0, f.y1, e) - f.arc * 4 * u * (1 - u) * (1 - u * 0.5);
    ctx.globalAlpha = clamp(u * 8, 0, 1);
    drawFlyer(f.k, x, y, f.s * (0.7 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.15))), f.draw);
  }
  ctx.globalAlpha = 1;
}
function drawOverlay() { // 장면과 입자 위: 번쩍, 띠 알림, 장면 전환 (흔들리지 않는다)
  if (blink.c) { ctx.globalAlpha = 0.5 * Math.pow(1 - blink.t / blink.dur, 1.5); clear(blink.c); ctx.globalAlpha = 1; }
  if (ribbon.text) {
    const t = ribbon.t, out = ribbon.dur - t, h = 148, y = ribbon.y, light = luma(ribbon.c) > 0.68, fg = light ? UI.ink : '#ffffff';
    const open = easeOut(t / 0.2) * easeOut(out / 0.16), hh = h * open; // 띠가 세로로 열렸다 닫힌다
    const slide = (1 - easeOut((t - 0.05) / 0.28)) * -90 + (1 - easeOut(out / 0.2)) * 120; // 글자는 왼쪽에서 들어와 오른쪽으로 나간다
    ctx.fillStyle = shade(ribbon.c, -0.22); ctx.fillRect(0, y + h / 2 - hh / 2 - 6 * open, W, hh + 12 * open);
    ctx.fillStyle = ribbon.c; ctx.fillRect(0, y + h / 2 - hh / 2, W, hh);
    ctx.save(); ctx.beginPath(); ctx.rect(0, y + h / 2 - hh / 2, W, hh); ctx.clip();
    ctx.globalAlpha = clamp((t - 0.05) / 0.18, 0, 1) * clamp(out / 0.16, 0, 1);
    let size = 60; setFont(size, true); const tw = ctx.measureText(ribbon.text).width; if (tw > W - 72) size = Math.max(30, Math.floor(size * (W - 72) / tw));
    text(ribbon.text, 360 + slide, y + (ribbon.sub ? 56 : 76), size, fg, 'center', true);
    if (ribbon.sub) text(ribbon.sub, 360 + slide * 1.5, y + 112, 24, light ? UI.ink : 'rgba(255,255,255,0.92)', 'center');
    ctx.restore(); ctx.globalAlpha = 1;
  }
  if (wipe.k === 'navy') { ctx.globalAlpha = 1 - wipe.t / 0.25; clear(UI.navy); ctx.globalAlpha = 1; }
  else if (wipe.k) { // 새 장면 위를 덮은 브랜드색 판이 오른쪽으로 빠져나가고, 크림색 가는 띠가 뒤따른다
    const S = 70, e = lerp(-S, W + 40 + S, easeInOut(wipe.t / tune.wipeTime));
    ctx.fillStyle = UI.paper; ctx.beginPath(); ctx.moveTo(e + S - 40, 0); ctx.lineTo(e + S, 0); ctx.lineTo(e - S, H); ctx.lineTo(e - S - 40, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = UI.brand; ctx.beginPath(); ctx.moveTo(e + S, 0); ctx.lineTo(W + 2, 0); ctx.lineTo(W + 2, H); ctx.lineTo(e - S, H); ctx.closePath(); ctx.fill();
  }
}

// ---- 저장 -------------------------------------------------------------------------------
const SAVE_KEY = 'golden-bun-save-v3';
const CREW_IDS = Object.keys(STORY.crew);
const PARTNERS = CREW_IDS.filter(id => !STORY.crew[id].rider), RIDERS = CREW_IDS.filter(id => STORY.crew[id].rider); // 라이더는 파트너로 고르지 않는다
let curSeason = null; // 이번 주 시즌 메뉴 (그림도 이 값을 본다)
function seasonOf(sv) { return sv.week >= tune.seasonWeek ? STORY.seasons[(sv.week - tune.seasonWeek) % STORY.seasons.length] : null; }
function riderOf(sv) { return RIDERS[(totalDay(sv) - 1) % RIDERS.length]; } // 날마다 번갈아 배달을 맡는다
function bm(id) { return !!(id && state.save.flags['banmal_' + id]); } // 그 크루와 말을 놓았는가
function newSave(name) {
  const zero = () => Object.fromEntries(CREW_IDS.map(k => [k, 0]));
  return { v: SAVE_V, name: name || '신입', week: 1, day: 1, aff: zero(), count: zero(), seen: zero(), dates: {}, flags: {}, grades: [], sales: 0, total: 0, stamina: tune.staminaStart,
    daily: {}, before: {}, weekend: {} }; // daily, before, weekend = 그 장면을 본 횟수 (장면 id 별)
}
const SAVE_V = 4, OLD_STORY_LEN = 4; // v4 부터 seen 은 긴 이야기만 센다. 그 전 저장은 일상 장면까지 세었다
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!s || !s.week) return null;
    const old = !(s.v >= SAVE_V); // 빈 칸을 채우면 v 도 채워지므로 옛 저장인지는 그 전에 본다
    const base = newSave(s.name);
    for (const k in base) if (s[k] === undefined) s[k] = base[k];
    for (const id of CREW_IDS) for (const k of ['aff', 'count', 'seen']) if (typeof s[k][id] !== 'number') s[k][id] = 0;
    if (old) { for (const id of CREW_IDS) s.seen[id] = Math.min(s.seen[id], OLD_STORY_LEN); s.flags.tut_done = true; s.v = SAVE_V; } // 하던 사람은 연습을 다시 시키지 않는다
    return s;
  } catch (e) { return null; }
}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state.save)); } catch (e) { /* 저장 불가: 그대로 진행 */ } }
function wipeSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 무시 */ } }

// ---- 관계, 평가, 날짜 ----------------------------------------------------------------------
function relIdx(aff) { return aff >= tune.rel3 ? 3 : aff >= tune.rel2 ? 2 : aff >= tune.rel1 ? 1 : 0; }
function relOf(id) { return STORY.rel[relIdx(state.save.aff[id])]; }
function gradeOf(score) { return score >= tune.gradeS ? 'S' : score >= tune.gradeA ? 'A' : score >= tune.gradeB ? 'B' : score >= tune.gradeC ? 'C' : 'D'; }
const GRADES = ['D', 'C', 'B', 'A', 'S'];
const GRADE_COLOR = { S: C.pink, A: C.sun, B: C.mint, C: C.sky, D: C.gray };
function fill(s) { return s.replace(/\{name\}/g, state.save.name); }
function totalDay(sv) { return (sv.week - 1) * tune.weekDays + sv.day; }
function shiftOf(sv) { return STORY.shifts[(sv.day - 1) % STORY.shifts.length]; }
function isOpen(what, d) { // 그 메뉴나 규칙이 열렸는가
  const td = totalDay(state.save);
  if (what === 'cone' && state.d && state.d.practice) return state.d.practice.cone; // 연습에서는 콘 단계에 미리 열어 준다 (js/scenes-tutor.js)
  if (what === 'cone') return td >= tune.dayCone;
  if (what === 'double') return td >= tune.dayDouble;
  if (what === 'custom') return td >= tune.dayCustom;
  if (what === 'delivery') return td >= tune.dayDelivery;
  if (what === 'season') return !!seasonOf(state.save);
  return true;
}
