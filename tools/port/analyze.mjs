// 프로토타입(클래식 스크립트)의 최상위 선언과 파일 사이 참조를 뽑는다.
//   node tools/port/analyze.mjs            요약(파일별 선언, 다른 파일이 대입하는 let, 뒤 파일을 가리키는 참조)
import { parse } from 'acorn';
import { analyze } from 'eslint-scope';
import { readFileSync } from 'node:fs';
export const PROTO = new URL('../../prototypes/golden-bun/', import.meta.url).pathname;
export const ORDER = [...readFileSync(PROTO + 'index.html', 'utf8').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
/** 파일 하나를 읽어 최상위 선언과 풀리지 않은 참조를 낸다. */
export function scan(file) {
  const code = readFileSync(PROTO + file, 'utf8');
  const ast = parse(code, { ecmaVersion: 2023, sourceType: 'script', ranges: true, locations: true });
  const sm = analyze(ast, { ecmaVersion: 2023, sourceType: 'script', range: true });
  const g = sm.globalScope;
  const decls = new Map();
  for (const v of g.variables) if (v.defs.length) decls.set(v.name, { kind: v.defs[0].kind || v.defs[0].type, node: v.defs[0].node, refs: v.references });
  return { file, code, ast, sm, decls, through: g.through };
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const files = ORDER.map(scan);
  const owner = new Map();
  for (const f of files) for (const n of f.decls.keys()) { if (owner.has(n)) console.log('DUP', n, owner.get(n), f.file); owner.set(n, f.file); }
  const writes = new Map(), fwd = new Map(), unknown = new Set();
  for (const f of files) {
    console.log(f.file, [...f.decls].map(([n, d]) => n + (d.kind === 'let' ? '*' : '')).join(' '));
    for (const r of f.through) {
      const n = r.identifier.name, o = owner.get(n);
      if (!o) { unknown.add(n); continue; }
      if (r.isWrite()) (writes.get(n) || writes.set(n, new Set()).get(n)).add(f.file);
      if (ORDER.indexOf(o) > ORDER.indexOf(f.file)) (fwd.get(f.file) || fwd.set(f.file, new Set()).get(f.file)).add(n + '@' + o);
    }
  }
  console.log('\nCROSS-FILE WRITES'); for (const [n, s] of writes) console.log(' ', n, owner.get(n), '<-', [...s].join(','));
  console.log('\nFORWARD REFS'); for (const [f, s] of fwd) console.log(' ', f, [...s].join(' '));
  console.log('\nUNKNOWN GLOBALS', [...unknown].join(' '));
}
