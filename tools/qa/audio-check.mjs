// 소리를 숫자로 본다: 헤드리스에서는 들을 수 없어서 OfflineAudioContext 로 그려 세기를 잰다(게임의 점검용 창구 window.__gbAudio, ?debug=1).
// 효과음마다 피크와 RMS, 가장 시끄러운 조합의 피크, 배경음 루프마다 피크·RMS·무음 구간·이음매(끝→처음)의 불연속을 낸다.
//   node tools/qa/audio-check.mjs <주소> [출력.json]     예: node tools/qa/audio-check.mjs http://127.0.0.1:4311/index.html out.json
// 귀로 듣는 확인을 대신하지 못한다: 찌그러짐(피크 > 1), 무음, 이음매의 튐만 잡는다.
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
const [url, out] = process.argv.slice(2);
const b = await chromium.launch(process.env.PAGE_SHOT_BROWSER ? { executablePath: process.env.PAGE_SHOT_BROWSER } : {});
const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await p.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* 무시 */ } });
await p.goto(url + (url.includes('?') ? '&' : '?') + 'manual=1&debug=1');
await p.waitForFunction(() => window.game && typeof window.game.step === 'function' && window.__gbAudio, null, { timeout: 20000 });
const report = await p.evaluate(async () => {
  const A = window.__gbAudio, base = A.settings(), loud = { ...base, sfx: 100, bgm: 100, muted: false };
  const db = x => (x > 0 ? Math.round(200 * Math.log10(x)) / 10 : -Infinity);
  const stat = d => { let peak = 0, sq = 0; for (const x of d) { const a = Math.abs(x); if (a > peak) peak = a; sq += x * x; } return { peak: +peak.toFixed(4), peakDb: db(peak), rms: +Math.sqrt(sq / d.length).toFixed(5), rmsDb: db(Math.sqrt(sq / d.length)) }; };
  const sfx = {};
  for (const name of [...A.sounds, 'drop']) sfx[name] = { default: stat(await A.renderSfx([name], base)), max: stat(await A.renderSfx([name], loud)) };
  // 한 프레임에 서로 다른 소리가 다 같이 터지는 가장 나쁜 경우 (같은 소리는 겹치지 않게 막혀 있다)
  const worst = { names: ['serve', 'ready', 'drop', 'tap', 'confirm', 'peak', 'love'] };
  worst.default = stat(await A.renderSfx(worst.names, base)); worst.max = stat(await A.renderSfx(worst.names, loud));
  const bgm = {};
  for (const t of A.tracks) {
    const r = await A.renderBgm(t, base), m = await A.renderBgm(t, loud), d = r.data, n = d.length, sr = r.sampleRate;
    let step = 0; for (let i = 1; i < n; i++) step = Math.max(step, Math.abs(d[i] - d[i - 1]));       // 루프 안에서 이웃한 표본의 가장 큰 차이
    const seam = Math.abs(d[0] - d[n - 1]);                                                             // 끝에서 처음으로 넘어갈 때의 차이
    const win = Math.round(sr * 0.25); let quiet = Infinity, quietAt = 0;                               // 가장 조용한 0.25초
    for (let i = 0; i + win <= n; i += win) { let sq = 0; for (let j = i; j < i + win; j++) sq += d[j] * d[j]; const v = Math.sqrt(sq / win); if (v < quiet) { quiet = v; quietAt = i / sr; } }
    // 이음매 앞뒤 0.25초의 세기 차이 (갑자기 커지거나 작아지지 않는가)
    const rmsOf = (a, z) => { let sq = 0; for (let j = a; j < z; j++) sq += d[j] * d[j]; return Math.sqrt(sq / (z - a)); };
    bgm[t] = { seconds: +(n / sr).toFixed(3), sampleRate: sr, default: stat(d), max: stat(m.data), maxStep: +step.toFixed(5), seamStep: +seam.toFixed(5), seamOverMaxStep: +(seam / step).toFixed(3),
      quietestQuarterSecDb: db(quiet), quietestAt: +quietAt.toFixed(2), tailDb: db(rmsOf(n - win, n)), headDb: db(rmsOf(0, win)) };
  }
  // 배경음 + 가장 나쁜 효과음 조합을 다 더한 피크의 상한 (둘 다 최대 음량)
  const sum = Math.max(...Object.values(bgm).map(x => x.max.peak)) + worst.max.peak;
  return { settings: base, sfx, worst, bgm, bgmPlusWorstSfxPeakAtMax: +sum.toFixed(4), clipping: sum > 1 };
});
await b.close();
report.errors = errs;
if (out) writeFileSync(out, JSON.stringify(report, null, 1) + '\n');
console.log(JSON.stringify(report, null, 1));
