// 장기 플레이·관계 단계·연애 길·사건 검증 묶음 (npm run qa:long). CI 에서 돌리지 않는다: 10분 남짓 걸린다.
//   npm run build:single && npm run qa:long [-- --quick]
// 하는 일 (봇은 tools/qa/longplay.mjs):
//   A. 24주 장기 플레이 3판 (난이도 보통·어려움·아주 어려움, 방침 없음): 페이지 오류, 멈춤, 주마다 힙·그리기 시간·스텝 시간
//   B. 크루 6명 × 연애 길 3가지(사귐 · 친구 · 보류 뒤 사귐) = 18판, 24주: 관계 단계 0~3 에 닿은 날, 길, 본 장면
//   C. 사건 19종을 브리핑마다 하나씩 지정해 하루씩 돌린 1판: 사건마다 끝까지 가는지
// 결과: production/qa/evidence/qa-phase5/longplay.md, coverage.md (표), 원본 JSON 은 --raw <폴더> 로 따로 (기본: 남기지 않음).
// 받은 그림이 든 빌드(dist-single)를 쓴다: 표에는 숫자와 장면 id 만 남고 그림은 남지 않는다.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const args = process.argv.slice(2);
const QUICK = args.includes('--quick');
const rawDir = args.includes('--raw') ? args[args.indexOf('--raw') + 1] : mkdtempSync(join(tmpdir(), 'gb-long-'));
const urlArg = args.includes('--url') ? args[args.indexOf('--url') + 1] : null;
const OUT = 'production/qa/evidence/qa-phase5';
const page = urlArg || new URL('../../dist-single/index.html', import.meta.url).href;
if (!urlArg && !existsSync(new URL('../../dist-single/index.html', import.meta.url))) { console.error('dist-single/index.html 이 없다: npm run build:single 먼저'); process.exit(2); }
mkdirSync(OUT, { recursive: true }); mkdirSync(rawDir, { recursive: true });
const WEEKS = QUICK ? 4 : 24;
const CREW = ['seongdo', 'minjun', 'gwangsik', 'gwancheol', 'daeheon', 'taebeom'];
const NAME = { seongdo: '성도', minjun: '민준', gwangsik: '광식', gwancheol: '관철', daeheon: '대헌', taebeom: '태범' };
const INC = JSON.parse(readFileSync(new URL('../../data/incidents.json', import.meta.url), 'utf8')).incidents.map(i => i.id);

// 사건·목표의 순서는 주인공 이름에서 나온다(?seed 로 연 판): 판마다 이름을 달리해 사건 순서도 판마다 다르게 한다
const NAMES = ['감자', '민수', '서연', '도윤', '하늘', '예린', '지훈', '나래', '보람', '다온', '새봄', '가람', '누리', '한결', '라온', '이든', '아름', '바다', '솔', '별', '온유', '시우'];
const jobs = [];
for (const diff of [0, 1, 2]) jobs.push({ key: `long-d${diff}`, opts: { weeks: WEEKS, diff, seed: 7, name: NAMES[jobs.length], drawEvery: 20, label: `장기 난이도${diff}` } });
for (const c of CREW) for (const route of ['dating', 'friend', 'held']) jobs.push({ key: `cov-${c}-${route}`, opts: { weeks: WEEKS, diff: 0, seed: 11, name: NAMES[jobs.length], focus: c, route, label: `${c} ${route}` } });
jobs.push({ key: 'cov-minjun-steer', opts: { weeks: WEEKS, diff: 0, seed: 11, name: NAMES[jobs.length], focus: 'minjun', route: 'dating', steer: true, label: 'minjun dating 신뢰 고르기' } }); // 민준의 답 문(신뢰가 설렘을 6 안쪽으로 따라와야)이 열리는지 따로 본다
jobs.push({ key: 'inc-forced', opts: { weeks: Math.ceil(INC.length / 5) + 2, diff: 0, seed: 23, name: NAMES[jobs.length], force: INC, label: '사건 지정' } });

const run = j => new Promise(res => {
  const out = join(rawDir, j.key + '.json');
  const ch = spawn(process.execPath, [new URL('./longplay.mjs', import.meta.url).pathname, page, out, JSON.stringify(j.opts)], { stdio: ['ignore', 'pipe', 'pipe'], env: process.env });
  let log = '';
  ch.stdout.on('data', d => { log += d; }); ch.stderr.on('data', d => { log += d; });
  ch.on('close', code => { const last = log.trim().split('\n').pop(); console.log(`${j.key}: 종료 ${code} ${last}`); res({ ...j, code, log, r: existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : null }); });
});
const PAR = Number(process.env.QA_PAR) || 3;
const results = [];
const queue = [...jobs];
await Promise.all(Array.from({ length: PAR }, async () => { while (queue.length) results.push(await run(queue.shift())); }));
const R = Object.fromEntries(results.map(x => [x.key, x]));
const today = new Date().toISOString().slice(0, 10);
const fmt = v => (v === null || v === undefined ? '-' : String(v));

// ---------- longplay.md ----------
let md = `# 5단계 장기 플레이 (${today})\n\n`;
md += `명령: \`npm run build:single && npm run qa:long\` (봇: tools/qa/longplay.mjs, 묶음: tools/qa/qa-long.mjs). 빌드: dist-single (받은 그림 포함, 숫자만 남김). 브라우저: ${process.env.PAGE_SHOT_BROWSER || 'Playwright 기본 크로미움'} (헤드리스, GPU 없음).\n\n`;
md += `봇은 ?manual=1 로 스텝을 직접 돌린다(사람 손: 0.15초에 한 번 누름). 그리기 시간은 ${20}스텝마다 한 번 drawFrame 을 재서 낸 값이고, 힙은 주가 바뀔 때 GC 뒤 CDP Runtime.getHeapUsage 로 잰 JS 힙이다(풀어 놓은 그림의 픽셀은 힙 밖이라 '그림 MB' 로 따로 적는다).\n\n`;
md += `## 요약\n\n| 판 | 주 | 걸린 시간(초) | 페이지 오류 | 멈춤 | 마지막 | 힙 처음→끝 (MB) | 힙 최대 | 그리기 p50/p95/p99 (ms, 전체) | 스텝 평균 (µs) |\n|---|---|---|---|---|---|---|---|---|---|\n`;
const allDraw = r => { const w = r.weekly.filter(x => x.drawP50 !== null && x.drawP50 !== undefined); const avg = k => (w.length ? Math.round((w.reduce((a, x) => a + x[k], 0) / w.length) * 100) / 100 : '-'); return `${avg('drawP50')} / ${avg('drawP95')} / ${avg('drawP99')}`; };
for (const k of ['long-d0', 'long-d1', 'long-d2']) {
  const x = R[k], r = x && x.r;
  if (!r) { md += `| ${k} | - | - | 실행 실패 (종료 ${x && x.code}) | - | - | - | - | - | - |\n`; continue; }
  const hs = r.weekly.map(w => w.heapMB).filter(v => typeof v === 'number');
  const su = r.weekly.filter(w => w.stepUs).map(w => w.stepUs);
  md += `| ${r.opts.label} | ${r.opts.weeks} | ${r.wallSec} | ${r.errors.length} | ${r.stalls.length} | ${r.save.week}주 ${r.save.day}일 (${r.scene}) | ${hs[0]} → ${hs[hs.length - 1]} | ${Math.max(...hs)} | ${allDraw(r)} | ${su.length ? Math.round(su.reduce((a, b) => a + b, 0) / su.length) : '-'} |\n`;
}
md += `\n'멈춤' = 한 장면에 영업 60000·대화 20000·그 밖 6000 스텝 넘게 머문 횟수. 끝까지 간 판은 마지막이 ${WEEKS + 1}주 1일이다.\n\n`;
const d0 = R['long-d0'] && R['long-d0'].r;
if (d0) {
  md += `## 주마다 (난이도 보통)\n\n| 주 | 스텝 | 힙 MB | 그림 MB (칸 수) | 누름 영역 | 기록 events | 대화 기록 줄 | 그리기 p50 / p95 / p99 / 최대 (ms) | 스텝 평균 (µs) |\n|---|---|---|---|---|---|---|---|---|\n`;
  for (const w of d0.weekly) md += `| ${w.week} | ${fmt(w.steps)} | ${fmt(w.heapMB)} | ${fmt(w.imgMB)} (${fmt(w.imgSlots)}) | ${fmt(w.zones)} | ${fmt(w.events)} | ${fmt(w.vnlog)} | ${fmt(w.drawP50)} / ${fmt(w.drawP95)} / ${fmt(w.drawP99)} / ${fmt(w.drawMax)} | ${fmt(w.stepUs)} |\n`;
  md += `\n그림 풀어 주기 (벽시계 기준, tune.imgIdleSec ${d0.img.idleSec}초 · 예산 ${d0.img.budgetMB}MB): 24주 끝 ${d0.img.before.decodedMB}MB (${d0.img.before.slots}칸) → ${d0.img.idleSec + 3}초 기다리고 다시 그린 뒤 ${d0.img.after.decodedMB}MB (${d0.img.after.slots}칸).\n`;
  md += `봇은 24주를 몇 분에 돌아서 '안 쓴 지 ${d0.img.idleSec}초' 가 차기 전에 다음 그림을 찾는다: 주마다 그림 MB 가 쌓이는 것은 봇의 빠르기 탓이고, 실제 시간이 흐르면 위처럼 예산 안으로 줄어드는지를 끝에서 따로 본다.\n\n`;
}
const errs = results.flatMap(x => (x.r ? x.r.errors.map(e => `${x.key}: ${e}`) : [`${x.key}: 실행 실패 ${x.code}`]));
const stalls = results.flatMap(x => (x.r ? x.r.stalls.map(s => `${x.key}: ${JSON.stringify(s)}`) : []));
md += `## 모든 판 (${results.length}판)의 오류와 멈춤\n\n- 페이지 오류: ${errs.length}건${errs.length ? '\n' + errs.slice(0, 20).map(e => '  - `' + e.replace(/`/g, "'") + '`').join('\n') : ''}\n- 멈춤: ${stalls.length}건${stalls.length ? '\n' + stalls.slice(0, 20).map(e => '  - `' + e + '`').join('\n') : ''}\n\n`;
md += `## 사람이 봐야 하는 것\n\n- 이 숫자는 헤드리스 크로미움(소프트웨어 그리기)의 값이다. 실기기의 프레임 시간, 120Hz 화면, 발열은 production/qa/test-plan-phase5.md 의 수동 항목으로 확인한다.\n`;
writeFileSync(join(OUT, 'longplay.md'), md);

// ---------- coverage.md ----------
let cv = `# 5단계 관계 단계·연애 길·사건 커버리지 (${today})\n\n`;
cv += `명령: \`npm run qa:long\` 의 B·C 묶음. 판마다 주인공 이름이 달라 사건·목표 순서가 판마다 다르다(이름이 시드의 바탕). 판마다 한 크루에 집중하는 봇(파트너로 고르고, 마감 후 그 크루의 카드·이야기·약속을 먼저 잡는다)이 24주를 돈다. 고백 답에서 사귐(dating) · 친구(friend) · 보류(held, 다음 답에서 사귐) 가운데 방침대로 고르고, 다른 크루의 답은 friend.\n`;
cv += `장면이 '열렸다' = 실제 게임 흐름에서 그 장면이 끝까지 재생되어 저장에 본 기록(arcSeen · ensSeen · seen)이 남았다. 강제로 연 장면은 세지 않는다.\n\n`;
cv += `## 관계 단계에 처음 닿은 날 (totalDay = 근무일 수, 집중한 판 기준)\n\n| 크루 | 단계 1 | 단계 2 | 단계 3 | 이야기 9 본 날 | 이야기(1~9) 본 수 | 사귐 길 | 친구 길 | 보류 길 | 이야기 9 → 첫 답 (근무일, AC-R10) |\n|---|---|---|---|---|---|---|---|---|---|\n`;
for (const c of CREW) {
  const rr = ['dating', 'friend', 'held'].map(r => R[`cov-${c}-${r}`] && R[`cov-${c}-${r}`].r);
  const a = rr[0] || rr[1] || rr[2];
  if (!a) { cv += `| ${NAME[c]} | 실행 실패 | | | | | | | | |\n`; continue; }
  const day = k => fmt(a.relDay[`${c}:${k}`]);
  const routeCell = (r, want) => (r ? `${r.save.route[c]}${r.routeDay[`${c}:${want}`] !== undefined ? ` (${r.routeDay[`${c}:${want}`]}일)` : ''}` : '실행 실패');
  const firstAns = rr.filter(Boolean).map(r => { const x = r.answered.find(q => q.owner === c); return x && r.relDay[`${c}:story9`] !== undefined ? x.day - r.relDay[`${c}:story9`] : null; });
  const ansCell = firstAns.some(v => v !== null) ? firstAns.map(v => (v === null ? '없음' : v)).join(' / ') : '세 판 모두 답 장면이 안 열림';
  cv += `| ${NAME[c]} | ${day(1)} | ${day(2)} | ${day(3)} | ${day('story9')} | ${fmt(a.save.seen[c])} / ${a.evAll[c]} | ${routeCell(rr[0], 'dating')} | ${routeCell(rr[1], 'friend')} | ${routeCell(rr[2], 'dating')} | ${ansCell} |\n`;
}
cv += `\n크루별 24주 끝의 축 (사귐 판): ` + CREW.map(c => { const r = R[`cov-${c}-dating`] && R[`cov-${c}-dating`].r; const b = r && r.save.bond[c]; return b ? `${NAME[c]} 신뢰 ${b.trust} · 친밀 ${b.close} · 설렘 ${b.heart} (호감 ${r.save.aff[c]})` : `${NAME[c]} -`; }).join(', ') + '.\n';
{ const m = R['cov-minjun-steer'] && R['cov-minjun-steer'].r; if (m) { const b = m.save.bond.minjun; cv += `\n민준 '신뢰 고르기' 판 (집중한 크루의 장면에서 신뢰가 설렘+6 보다 낮으면 신뢰가 가장 많이 오르는 선택): 길 ${m.save.route.minjun}, 본 연애 길 장면 ${Object.keys(m.save.arcSeen).filter(k => k.startsWith('minjun_')).map(k => k + ' ' + m.save.arcSeen[k] + '번').join(', ') || '없음'}, 24주 끝 신뢰 ${b.trust} · 친밀 ${b.close} · 설렘 ${b.heart}, 고백 답 ${m.answered.filter(a => a.owner === 'minjun').length}번.\n`; } }
cv += `\n길 칸: 24주 끝의 route 값 (괄호는 그 길에 처음 들어선 날). 마지막 칸은 사귐 / 친구 / 보류 판 각각의 '이야기 9 를 본 날 → 그 크루의 고백 답 장면에서 처음 고른 날' (design/gdd/relationships.md AC-R10: 평균 12일 안, 모두 25일 이하). 보류 판은 처음 답에서 보류하고 다시 열린 답에서 사귐을 고른다.\n\n`;
cv += `## 연애 길 장면 (크루별, 세 판을 합친 것)\n\n`;
const missingArc = {};
for (const c of CREW) {
  const rr = ['dating', 'friend', 'held'].map(r => R[`cov-${c}-${r}`] && R[`cov-${c}-${r}`].r).filter(Boolean);
  if (!rr.length) continue;
  const all = rr[0].arcAll[c] || [];
  cv += `### ${NAME[c]} (${all.length}장면)\n\n| 장면 | 사귐 판 | 친구 판 | 보류 판 |\n|---|---|---|---|\n`;
  const miss = [];
  for (const id of all) {
    const cells = ['dating', 'friend', 'held'].map(r => { const x = R[`cov-${c}-${r}`] && R[`cov-${c}-${r}`].r; return x ? (x.save.arcSeen[id] ? `${x.save.arcSeen[id]}번` : '·') : '실패'; });
    if (cells.every(v => v === '·' || v === '실패')) miss.push(id);
    cv += `| ${id} | ${cells.join(' | ')} |\n`;
  }
  missingArc[c] = miss;
  cv += `\n열리지 않은 장면: ${miss.length ? miss.map(x => '`' + x + '`').join(', ') : '없음'}\n\n`;
}
// 다인 장면 (모든 판 합산)
const ensAll = (results.find(x => x.r) || {}).r?.ensAll || [];
const ensSeen = {}; for (const x of results) if (x.r) for (const [id, n] of Object.entries(x.r.save.ensSeen || {})) ensSeen[id] = (ensSeen[id] || 0) + n;
cv += `## 다인 장면 (모든 판 합산, ${ensAll.length}장면)\n\n| 장면 | 본 횟수 |\n|---|---|\n` + ensAll.map(id => `| ${id} | ${ensSeen[id] || '·'} |`).join('\n') + `\n\n열리지 않은 다인 장면: ${ensAll.filter(id => !ensSeen[id]).map(x => '`' + x + '`').join(', ') || '없음'}\n\n`;
// 사건
const incNat = {}; for (const x of results) if (x.r && x.key !== 'inc-forced') for (const [id, n] of Object.entries((x.r.save.inc && x.r.save.inc.count) || {})) incNat[id] = (incNat[id] || 0) + n;
const f = R['inc-forced'] && R['inc-forced'].r;
cv += `## 사건 ${INC.length}종\n\n| 사건 | 자연히 일어난 횟수 (A·B ${results.length - 1}판 합) | 지정해 돌린 판 (C): 일어난 횟수 |\n|---|---|---|\n`;
for (const id of INC) cv += `| ${id} | ${incNat[id] || '·'} | ${f ? fmt((f.save.inc.count || {})[id] || '·') : '실행 실패'} |\n`;
cv += `\n자연히 한 번도 안 일어난 사건: ${INC.filter(id => !incNat[id]).map(x => '`' + x + '`').join(', ') || '없음'}. 지정 판(C)에서도 안 일어난 사건: ${f ? INC.filter(id => !(f.save.inc.count || {})[id]).map(x => '`' + x + '`').join(', ') || '없음' : '실행 실패'}. C 판의 오류 ${f ? f.errors.length : '-'}건, 멈춤 ${f ? f.stalls.length : '-'}건.\n\n`;
cv += `## 고백 답에서 고른 것 (판마다 처음 3개)\n\n` + results.filter(x => x.r && x.key.startsWith('cov-')).map(x => `- ${x.key}: ${x.r.answered.slice(0, 3).map(a => `${a.day}일 ${a.owner} → ${a.picked} [${a.offered.join('/')}]`).join('; ') || '답 장면이 나오지 않았다'}`).join('\n') + '\n';
writeFileSync(join(OUT, 'coverage.md'), cv);
writeFileSync(join(rawDir, 'summary.json'), JSON.stringify({ missingArc, incNat, errs, stalls }, null, 1));
console.log(`썼다: ${OUT}/longplay.md, ${OUT}/coverage.md (원본: ${rawDir})`);
