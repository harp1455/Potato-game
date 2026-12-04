// 성장 모의 실행을 명령줄에서 돌린다 (tools/qa/growth-sim.ts 를 Vite 로 읽는다: 게임을 빌드할 때와 같은 방식).
//   node tools/qa/sim.mjs [주 수=12] [--grades design|S:1,A:5,B:3,C:1] [--diff normal|hard|expert] [--partner rotate|<크루 id>] [--spend none|design] [--seed 7] [--choice first|random] [--json]
// 순수 규칙만 돈다. 영업(손님, 조리)은 돌지 않고 가정으로 둔다: 가정은 growth-sim.ts 의 MODEL.
import { createServer } from 'vite';
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const weeks = Number(args.find(a => /^\d+$/.test(a))) || 12;
const config = JSON.parse(readFileSync(new URL('../../data/config.json', import.meta.url), 'utf8'));
const tune = Object.fromEntries(Object.entries(config).filter(([, v]) => v && typeof v === 'object' && 'value' in v && typeof v.value === 'number').map(([k, v]) => [k, v.value]));
const server = await createServer({ configFile: false, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
let out;
try {
  const sim = await server.ssrLoadModule('/tools/qa/growth-sim.ts');
  const { GROWTH } = await server.ssrLoadModule('/src/game/data.ts');
  const grades = opt('grades', 'design');
  const partners = Object.keys(GROWTH.crew.partners), riders = Object.keys(GROWTH.crew.riders);
  const o = { weeks, seed: Number(opt('seed', 7)), diff: opt('diff', 'normal'), partner: opt('partner', 'rotate'), grade: grades === 'design' ? sim.designGrades : sim.weightedGrades(grades), spend: opt('spend', 'none'), goals: true, choice: opt('choice', 'first'), partners, riders, tune };
  const r = sim.simulate(o, GROWTH);
  if (args.includes('--json')) out = JSON.stringify(r, null, 1);
  else {
    const perWeek = (r.incidentDays / weeks).toFixed(2);
    const freq = Object.entries(r.byIncident).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${id} ${n}`).join(', ');
    out = [`인자: ${weeks}주, 시드 ${o.seed}, 난이도 ${o.diff}, 파트너 ${o.partner}, 등급 ${grades}, 지출 ${o.spend}, 선택 ${o.choice}`, '', sim.simTable(r), '',
      `사건: ${r.days}일 가운데 ${r.incidentDays}일 (주마다 ${perWeek}건), 가장 긴 연속 ${r.maxStreak}일, 가장 긴 조용한 날 ${r.maxQuiet}일`, `종류별: ${freq}`].join('\n');
  }
} finally {
  await server.close();
}
console.log(out);
