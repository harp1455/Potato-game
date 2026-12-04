// 같은 시드 재생: window.game 창구(press, step, scene, state)만으로 정해진 입력을 넣고, 30스텝마다 상태의 지문을 남긴다.
// 구조를 바꾼 뒤에도 같은 입력에 같은 상태가 나오는지 비교하는 데 쓴다.
//   node tools/qa/replay.mjs <주소> <출력.tsv>     예: node tools/qa/replay.mjs http://127.0.0.1:4173/index.html out.tsv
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
const rows = await p.evaluate((TOTAL) => {
  const play = ['KeyB', 'KeyQ', 'KeyW', 'KeyR', 'KeyT', 'KeyQ', 'Digit1', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyW', 'KeyE', 'KeyW', 'KeyR', 'KeyY', 'KeyQ', 'Digit2', 'KeyX', 'KeyF', 'Space', 'Space', 'Space', 'KeyX', 'Digit3', 'Digit4', 'KeyH', 'KeyZ', 'KeyU', 'KeyS', 'KeyG'];
  const rows = []; let step = 0, last = '', n = 0;
  const mark = () => { const s = JSON.stringify(window.game.state, (k, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v)); rows.push([step, window.game.scene, s]); };
  while (step < TOTAL) {
    const sc = window.game.scene; n++;
    const key = sc === 'event' ? (n % 2 ? 'Space' : 'Digit2') : sc === 'play' ? play[n % play.length] : sc === 'pick' || sc === 'after' ? 'Digit1' : sc === 'tutor' ? 'Escape' : 'Enter';
    window.game.press(key);
    for (let i = 0; i < 6; i++) { window.game.step(1, false); step++; if (step % 30 === 0) mark(); if (window.game.scene !== last) { last = window.game.scene; rows.push([step, 'scene:' + last, '']); } }
  }
  mark(); return rows;
}, TOTAL);
await b.close();
const lines = rows.map(([st, sc, s]) => `${st}\t${sc}\t${s ? createHash('sha1').update(s).digest('hex').slice(0, 12) : ''}`);
writeFileSync(out, lines.join('\n') + '\n');
console.log(JSON.stringify({ rows: lines.length, scenes: [...new Set(rows.map(r => r[1]).filter(s => !s.startsWith('scene:')))], errors: errs.slice(0, 5), last: rows[rows.length - 1][1] }));
