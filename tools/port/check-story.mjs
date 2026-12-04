// 대본이 그대로 옮겨졌는지: 프로토타입의 story.js + story/*.js 를 차례로 돌려 만든 STORY 와, src/content 가 조립한 STORY 의 JSON 을 견준다.
//   node tools/port/check-story.mjs
import { createServer } from 'vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { ORDER, PROTO } from './analyze.mjs';
const window = {}; const box = vm.createContext({ window });
for (const f of ORDER.filter(f => /^story/.test(f))) vm.runInContext(readFileSync(PROTO + f, 'utf8'), box, { filename: f });
const a = JSON.stringify(window.STORY);
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const b = JSON.stringify((await server.ssrLoadModule('/src/content/index.ts')).STORY);
await server.close();
const sha = s => createHash('sha1').update(s).digest('hex');
console.log(JSON.stringify({ same: a === b, bytes: [Buffer.byteLength(a), Buffer.byteLength(b)], sha1: [sha(a), sha(b)] }));
process.exit(a === b ? 0 : 1);
