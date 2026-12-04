// 시각 회귀: 공개 빌드(받은 그림 없음)를 한 파일로 만들고 tests/visual/ 을 돌린다.
//   npm run test:visual                         기준 이미지(tests/visual/__screenshots__/)와 비교
//   npm run test:visual -- --update-snapshots   기준 이미지를 다시 찍는다 (바뀐 이유를 커밋 메시지에)
//   VISUAL_DUMP=<폴더> npm run test:visual       찍은 그대로의 PNG 도 그 폴더에 남긴다 (두 번 돌려 바이트 비교: 흔들림 확인)
// 받은 그림이 들어간 빌드로는 기준 이미지를 만들지 않는다: 이 스크립트는 GB_PUBLIC=1 로만 빌드한다.
import { spawnSync } from 'node:child_process';

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const env = { ...process.env, GB_PUBLIC: '1' };
const run = (args, opts = {}) => {
  const r = spawnSync(npx, args, { stdio: 'inherit', env, shell: process.platform === 'win32', ...opts });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
if (!process.argv.includes('--no-build')) run(['vite', 'build', '--mode', 'single', '--logLevel', 'warn']); // -> dist-public-single/index.html
run(['playwright', 'test', '-c', 'playwright.visual.config.ts', ...process.argv.slice(2).filter(a => a !== '--no-build')]);
