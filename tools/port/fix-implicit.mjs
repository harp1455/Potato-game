// tsc 가 "매개변수가 암묵적으로 any" (TS7006) 라고 한 자리에 ': Loose' 를 붙인다. 인자로 넘기는 콜백 가운데 문맥이 타입을 주지 못하는 것들이다.
//   npx tsc --noEmit | node tools/port/fix-implicit.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const errs = readFileSync(0, 'utf8').split('\n').map(l => l.match(/^(src\/[^(]+)\((\d+),(\d+)\): error TS7006/)).filter(Boolean);
const byFile = new Map();
for (const [, file, line, col] of errs) (byFile.get(file) || byFile.set(file, []).get(file)).push([+line, +col]);
for (const [file, list] of byFile) {
  const lines = readFileSync(file, 'utf8').split('\n');
  list.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  for (const [ln, col] of list) {
    const s = lines[ln - 1], m = s.slice(col - 1).match(/^[A-Za-z_$][\w$]*/);
    if (!m) throw new Error(`${file}:${ln}:${col}`);
    const end = col - 1 + m[0].length, bare = /^\s*=>/.test(s.slice(end));
    lines[ln - 1] = s.slice(0, col - 1) + (bare ? '(' : '') + m[0] + ': Loose' + (bare ? ')' : '') + s.slice(end);
  }
  let text = lines.join('\n');
  if (!/import type \{[^}]*\bLoose\b/.test(text)) { const d = file.split('/').length - 2; text = `import type { Loose } from '${d ? '../'.repeat(d) : './'}core/types';\n` + text; }
  writeFileSync(file, text);
}
console.log('fixed', errs.length, 'in', byFile.size, 'files');
