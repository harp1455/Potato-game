// 같은 시드 재생: window.game 창구(press, step, scene, state)만으로 정해진 입력을 넣고, 30스텝마다 상태의 지문을 남긴다.
// 구조를 바꾼 뒤에도 같은 입력에 같은 상태가 나오는지 비교하는 데 쓴다. 한 장면에 너무 오래 머물거나(멈춤) 페이지 오류가 나면 1 로 끝난다.
//   node tools/qa/replay.mjs <주소> <출력.tsv> [스텝 수]     예: node tools/qa/replay.mjs http://127.0.0.1:4173/index.html out.tsv
import { chromium } from '@playwright/test';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const [url, out] = process.argv.slice(2);
// 입력은 장면만 보고 정한다(같은 상태면 같은 입력): 대화는 넘기고 둘째 선택지, 선택 화면은 첫째, 영업은 정해진 키 순서.
const TOTAL = Number(process.argv[4]) || 16000;
const b = await chromium.launch(process.env.PAGE_SHOT_BROWSER ? { executablePath: process.env.PAGE_SHOT_BROWSER } : {}); const p = await b.newPage({ viewport: { width: 540, height: 960 } });
const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await p.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* 무시 */ } });
await p.goto(url + (url.includes('?') ? '&' : '?') + 'manual=1&seed=7');
await p.waitForFunction(() => window.game && typeof window.game.step === 'function', null, { timeout: 20000 });
await p.waitForTimeout(1500);
const { rows, stuck } = await p.evaluate((TOTAL) => {
  const play = ['KeyB', 'KeyQ', 'KeyW', 'KeyR', 'KeyT', 'KeyQ', 'Digit1', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyW', 'KeyE', 'KeyW', 'KeyR', 'KeyY', 'KeyQ', 'Digit2', 'KeyX', 'KeyF', 'Space', 'Space', 'Space', 'KeyX', 'Digit3', 'Digit4', 'KeyH', 'KeyZ', 'KeyU', 'KeyS', 'KeyG', 'KeyJ'];
  const rows = []; let step = 0, last = '', n = 0, tries = 0, since = 0, stuck = null;
  // 같은 장면에 이만큼 넘게 머물면 멈춘 것으로 본다 (영업은 하루가 길어서 따로)
  const LIMIT = { play: 60000, event: 20000 }, limitOf = sc => LIMIT[sc] || 4000;
  const mark = () => { const s = JSON.stringify(window.game.state, (k, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v)); rows.push([step, window.game.scene, s]); };
  while (step < TOTAL) {
    const sc = window.game.scene; n++;
    // 영업 중에 선택 창(사건)이 떠 있으면 첫째 선택지를 고른다. 오늘의 근무(brief)에서는 첫째 목표를 고르고 넘어간다.
    // 그 밖의 새 장면(난이도, 내 정보, 매점, 급여와 심사)은 Enter 로 지나간다.
    const st = window.game.state, modal = sc === 'play' && st && st.d && st.d.modal;
    // 파트너 선택·회식 자리: 첫째부터 누르고, 장면이 안 바뀌면(결근한 크루라 안 눌리면) 다음 번호를 누른다
    const key = modal ? 'Digit1' : sc === 'event' ? (n % 2 ? 'Space' : 'Digit2') : sc === 'play' ? play[n % play.length] : sc === 'pick' || sc === 'after' ? 'Digit' + (1 + (tries++ % 4)) : sc === 'brief' ? (n % 2 ? 'Digit1' : 'Enter') : sc === 'tutor' ? 'Escape' : 'Enter';
    window.game.press(key);
    for (let i = 0; i < 6; i++) { window.game.step(1, false); step++; since++; if (step % 30 === 0) mark(); if (window.game.scene !== last) { last = window.game.scene; since = 0; tries = 0; rows.push([step, 'scene:' + last, '']); } }
    if (since > limitOf(window.game.scene)) { stuck = { scene: window.game.scene, step, since }; break; }
  }
  mark(); return { rows, stuck };
}, TOTAL);
await b.close();
const visited = []; for (const r of rows) if (r[1].startsWith('scene:')) visited.push(r[1].slice(6));
const lines = rows.map(([st, sc, s]) => `${st}\t${sc}\t${s ? createHash('sha1').update(s).digest('hex').slice(0, 12) : ''}`);
writeFileSync(out, lines.join('\n') + '\n');
console.log(JSON.stringify({ rows: lines.length, stuck, scenes: [...new Set(rows.map(r => r[1]).filter(s => !s.startsWith('scene:')))], errors: errs.slice(0, 5), last: rows[rows.length - 1][1], visited: visited.length, order: visited.join('>') }));
if (stuck || errs.length) { console.error(stuck ? `멈춤: ${stuck.scene} 장면에 ${stuck.since}스텝 머묾 (${stuck.step}스텝째)` : '페이지 오류'); process.exit(1); }
