// 대본 검사를 명령줄에서 돌린다: node tools/content/check.mjs [크루 id] [--draft] [--final]   (npm run check:content)
// validate.ts 와 대본은 TypeScript 라서 Vite 로 읽는다 (게임을 빌드할 때와 같은 방식). 오류가 있으면 1 로 끝난다.
import { createServer } from 'vite';

const args = process.argv.slice(2), only = args.find(a => !a.startsWith('--')), final = !args.includes('--draft');
const server = await createServer({ configFile: false, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
let report;
try {
  const { validateProject } = await server.ssrLoadModule('/tools/content/validate.ts');
  report = await validateProject({ only, final, linesFinal: args.includes('--final') });
} finally {
  await server.close();
}
const shown = 80; // 경고는 처음 몇 개만 보여 준다
console.log(JSON.stringify({ summary: report.summary, errors: report.errors, warnings: report.warnings.slice(0, shown), warningCount: report.warnings.length, pendingCount: (report.pending || []).length }, null, 1));
process.exit(report.errors.length ? 1 : 0);
