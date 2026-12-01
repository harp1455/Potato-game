// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 화면 크기, 난수, 조정값 읽기
'use strict';
// ---- Built to be checked ----------------------------------------------------------------
const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value }); // live: tune.speed is CONFIG.speed.value
const STEP = 1 / 60;            // simulation step in seconds
const W = 720, H = 1280;        // logical size: 세로 9:16
const PIXEL = false;
const FONT = '"Jua","Pretendard","SUIT","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif';
const TITLE = '골든번 이태원역점';
const clock = window.GAME_CLOCK || { now: () => performance.now() / 1000 }; // a check may inject one
const CHEAP = params.get('render') === 'cheap';
let seed;
function rng() { // mulberry32; every gameplay random call reads this, never Math.random
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const events = []; // window.game.events

// ---- Screen ---------------------------------------------------------------------------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const nameInput = document.getElementById('nm');
function fit() {
  const k = Math.min(innerWidth / W, innerHeight / H);
  const s = PIXEL ? Math.max(1, Math.floor(k)) : k;
  const r = PIXEL ? 1 : s * (devicePixelRatio || 1);
  canvas.width = Math.round(W * r); canvas.height = Math.round(H * r);
  canvas.style.width = Math.round(W * s) + 'px'; canvas.style.height = Math.round(H * s) + 'px';
  const top = Math.max(0, Math.floor((innerHeight - H * s) / 2));
  canvas.style.marginTop = top + 'px';
  ctx.setTransform(r, 0, 0, r, 0, 0); ctx.imageSmoothingEnabled = !PIXEL;
  const left = (innerWidth - W * s) / 2;
  // 이름 입력 칸: 시작 화면이 그린 칸(190, 832, 340×72) 위에 정확히 겹친다. 칸의 모양은 캔버스가 그리고, 입력 칸은 글자만 얹는다
  const st = nameInput.style;
  st.left = (left + 190 * s) + 'px'; st.top = (top + 832 * s) + 'px';
  st.width = (340 * s) + 'px'; st.height = (72 * s) + 'px';
  st.fontSize = (30 * s) + 'px'; st.border = '0'; st.borderRadius = (20 * s) + 'px'; st.background = 'transparent'; st.color = '#1d2a3c';
}
addEventListener('resize', fit); fit();
