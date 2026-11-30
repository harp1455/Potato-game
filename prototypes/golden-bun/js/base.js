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

// ---- 화면 효과: 입자, 뜨는 글자 --------------------------------------------------------------
const fx = []; let vseed = 7;
function vr() { vseed = (vseed * 1664525 + 1013904223) >>> 0; return vseed / 4294967296; } // 보이는 것에만 쓰는 난수
function burst(k, x, y, n, o = {}) {
  for (let i = 0; i < n; i++) fx.push({ k, x, y, vx: (vr() - 0.5) * (o.sp || 320), vy: -(120 + vr() * (o.up || 320)), t: 0, life: 0.6 + vr() * 0.4, g: o.g === undefined ? 900 : o.g, s: o.s || 1 });
}
function floatText(txt, x, y, c) { fx.push({ k: 'txt', x, y, vx: 0, vy: -70, t: 0, life: 1.2, g: 0, txt, c }); }
function updateFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const p = fx[i]; p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.t >= p.life) fx.splice(i, 1);
  }
  for (const id in press) if (press[id] > 0) press[id] -= dt;
}
function drawFx() {
  for (const p of fx) {
    ctx.globalAlpha = clamp((1 - p.t / p.life) * 2.5, 0, 1);
    if (p.k === 'coin') drawCoin(p.x, p.y, 10 * p.s);
    else if (p.k === 'heart') drawHeart(p.x, p.y, 0.9 * p.s);
    else if (p.k === 'star') drawStar(p.x, p.y, 11 * p.s, C.sun, p.t * 6);
    else if (p.k === 'spark') ell(p.x, p.y, 5 * p.s, 5 * p.s, C.white, null);
    else if (p.k === 'txt') textO(p.txt, p.x, p.y, 26, p.c || C.white, C.ink, 6);
  }
  ctx.globalAlpha = 1;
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
    const base = newSave(s.name);
    for (const k in base) if (s[k] === undefined) s[k] = base[k];
    for (const id of CREW_IDS) for (const k of ['aff', 'count', 'seen']) if (typeof s[k][id] !== 'number') s[k][id] = 0;
    if (!(s.v >= SAVE_V)) { for (const id of CREW_IDS) s.seen[id] = Math.min(s.seen[id], OLD_STORY_LEN); s.flags.tut_done = true; s.v = SAVE_V; } // 하던 사람은 연습을 다시 시키지 않는다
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
  if (what === 'cone') return td >= tune.dayCone;
  if (what === 'double') return td >= tune.dayDouble;
  if (what === 'custom') return td >= tune.dayCustom;
  if (what === 'delivery') return td >= tune.dayDelivery;
  if (what === 'season') return !!seasonOf(state.save);
  return true;
}
