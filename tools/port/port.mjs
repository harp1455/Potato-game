// 프로토타입의 클래식 스크립트를 src/ 의 ES 모듈(TypeScript)로 옮긴다. 동작은 바꾸지 않는다:
// 문장을 통째로 옮기고, 가져오기·내보내기를 붙이고, 여러 파일이 대입하는 let 을 G.<이름> 으로 바꾸고, 매개변수에 타입을 붙인다.
//   node tools/port/port.mjs [--dry]
import MagicString from 'magic-string';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, relative } from 'node:path';
import { ORDER, scan, PROTO } from './analyze.mjs';
import { FILE_TARGET, PLACE, EXTERNAL, GLOBALS, MODULE_ORDER, HEAD, PARAM_TYPES, VAR_TYPES, PATCHES } from './plan.mjs';
const SRC = new URL('../../src/', import.meta.url).pathname;
const DRY = process.argv.includes('--dry');
const HEADER = /^\/\/ (PROTOTYPE - NOT FOR PRODUCTION|Question:.*|Date:.*)\n/gm;
const files = ORDER.filter(f => FILE_TARGET[f]).map(scan);
const walk = (node, parent, fn) => {
  if (!node || typeof node.type !== 'string') return;
  fn(node, parent);
  for (const k in node) { const v = node[k]; if (k === 'loc' || k === 'range') continue; if (Array.isArray(v)) v.forEach(c => walk(c, node, fn)); else if (v && typeof v.type === 'string') walk(v, node, fn); }
};
// ---- 1. 이름의 주인: 같은 이름이 두 파일에 있으면 뒤 파일이 이긴다(클래식 스크립트의 규칙) ----
const ownerFile = new Map();
for (const f of files) for (const n of f.decls.keys()) ownerFile.set(n, f.file);
const dead = new Set(); // 'file:name' 뒤 파일이 덮어써서 불리지 않는 선언
for (const f of files) for (const n of f.decls.keys()) if (ownerFile.get(n) !== f.file) dead.add(f.file + ':' + n);
const targetOf = name => PLACE[name] || FILE_TARGET[ownerFile.get(name)];
// 함수 이름별로 가장 적게 넘긴 인자 수: 그 뒤의 매개변수는 생략할 수 있다고 적는다
const minArgs = new Map(), nullArgs = new Set(); // nullArgs: '함수:자리' 에 null 이나 undefined 를 넘기는 호출이 있다
for (const f of files) walk(f.ast, null, n => {
  if (n.type !== 'CallExpression' || n.callee.type !== 'Identifier') return;
  const k = n.arguments.some(a => a.type === 'SpreadElement') ? 0 : n.arguments.length;
  n.arguments.forEach((a, i) => { if ((a.type === 'Literal' && a.value === null) || (a.type === 'Identifier' && a.name === 'undefined')) nullArgs.add(n.callee.name + ':' + i); });
  minArgs.set(n.callee.name, Math.min(k, minArgs.has(n.callee.name) ? minArgs.get(n.callee.name) : 99));
});
// ---- 2. 파일마다: 문장을 행선지별 조각으로 ----
const out = new Map(); // target -> { chunks: [], imports: Map(module -> Set(name)), exports: Set }
const mod = t => out.get(t) || out.set(t, { chunks: [], imports: new Map(), names: new Set() }).get(t);
const uses = []; // { name, from: target }
const paramCount = new Map();
for (const f of files) {
  const { code, ast } = f, ms = new MagicString(code);
  const parents = new Map(); walk(ast, null, (n, p) => parents.set(n, p));
  // 문장의 행선지
  const stmts = ast.body.map(node => ({ node, names: [] }));
  let prev = FILE_TARGET[f.file];
  for (const s of stmts) {
    const n = s.node;
    if (n.type === 'FunctionDeclaration') s.names = [n.id.name];
    else if (n.type === 'VariableDeclaration') s.names = n.declarations.map(d => { if (d.id.type !== 'Identifier') throw new Error('pattern at top level: ' + f.file); return d.id.name; });
    s.directive = n.type === 'ExpressionStatement' && n.directive;
    const live = s.names.filter(x => !GLOBALS.includes(x) && !(x in EXTERNAL));
    s.targets = live.map(x => dead.has(f.file + ':' + x) ? FILE_TARGET[f.file] : targetOf(x));
    s.target = s.names.length ? (s.targets[0] || prev) : prev;
    s.split = s.names.length > 1 && (new Set(s.targets).size > 1 || live.length !== s.names.length);
    s.gone = s.names.length > 0 && live.length === 0;
    if (!s.directive && !s.gone) prev = s.split ? s.targets[s.targets.length - 1] : s.target;
  }
  const stmtAt = pos => stmts.find(s => pos >= s.node.start && pos < s.node.end);
  const declTarget = (s, pos) => { // 쪼개지는 선언 안의 위치면 그 선언자의 행선지
    if (!s.split) return s.target;
    const d = s.node.declarations.find(d => pos >= d.start && pos < d.end);
    return d && !GLOBALS.includes(d.id.name) && !(d.id.name in EXTERNAL) ? targetOf(d.id.name) : s.target;
  };
  // 참조: G 로 바꾸기, 가져오기 모으기
  const refs = [...f.through, ...[...f.decls.values()].flatMap(d => d.refs)];
  const seen = new Set();
  for (const r of refs) {
    const id = r.identifier, name = id.name;
    if (seen.has(id)) continue; seen.add(id);
    const s = stmtAt(id.start); if (!s || s.gone) continue;
    const here = declTarget(s, id.start), p = parents.get(id);
    if (p && p.type === 'VariableDeclarator' && p.id === id && parents.get(parents.get(p)) === ast) continue; // 최상위 선언 자신
    if (GLOBALS.includes(name)) {
      ms.overwrite(id.start, id.end, p && p.type === 'Property' && p.shorthand ? `${name}: G.${name}` : `G.${name}`);
      uses.push({ name: 'G', from: here }); continue;
    }
    if (name in EXTERNAL) { uses.push({ name, from: here }); continue; }
    if (!ownerFile.has(name)) continue; // 브라우저 전역
    if (r.isWrite() && targetOf(name) !== here && !(p && p.type === 'VariableDeclarator')) throw new Error(`${name} is written from ${here} but lives in ${targetOf(name)}: add it to GLOBALS`);
    uses.push({ name, from: here });
  }
  // window.ART 같은 것 -> ART
  walk(ast, null, n => {
    if (n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && n.object.name === 'window' && n.property.name in EXTERNAL) {
      ms.overwrite(n.start, n.end, n.property.name); const s = stmtAt(n.start); uses.push({ name: n.property.name, from: declTarget(s, n.start) });
    }
  });
  // 매개변수 타입
  walk(ast, null, (n, p) => {
    if (!/^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type)) return;
    if (p && (p.type === 'CallExpression' || p.type === 'NewExpression') && p.arguments.includes(n)) return; // 인자로 넘기는 함수는 문맥이 타입을 준다
    const fname = n.id ? n.id.name : p && p.type === 'VariableDeclarator' ? p.id.name : p && p.type === 'Property' && p.key.name ? p.key.name : '';
    const min = fname && minArgs.has(fname) ? minArgs.get(fname) : 99;
    const ty = (name, ai) => PARAM_TYPES[fname + '.' + name] || (nullArgs.has(fname + ':' + ai) || ai >= min ? 'Loose' : PARAM_TYPES[name]) || 'Loose'; // 생략되거나 null 을 받는 자리는 느슨하게
    const bare = n.type === 'ArrowFunctionExpression' && n.params.length === 1 && n.params[0].type === 'Identifier' && code[n.params[0].end] !== ')' && !/\(\s*$/.test(code.slice(n.start, n.params[0].start));
    let used = false;
    n.params.forEach((a, ai) => {
      let ins = null, at = 0;
      if (a.type === 'Identifier') { ins = (ai >= min ? '?: ' : ': ') + ty(a.name, ai); at = a.end; paramCount.set(a.name, (paramCount.get(a.name) || 0) + 1); }
      else if (a.type === 'AssignmentPattern' && a.left.type === 'Identifier') {
        const r = a.right, loose = (r.type === 'ObjectExpression' && !r.properties.length) || (r.type === 'ArrayExpression' && !r.elements.length) || (r.type === 'Literal' && r.value === null) || (r.type === 'Identifier' && r.name === 'undefined');
        const t = PARAM_TYPES[fname + '.' + a.left.name] || (loose || nullArgs.has(fname + ':' + ai) ? 'Loose' : null);
        if (t) { ins = ': ' + t; at = a.left.end; }
      } else if (a.type === 'RestElement') { ins = ': Loose[]'; at = a.end; }
      else { ins = ': Loose'; at = a.type === 'AssignmentPattern' ? a.left.end : a.end; }
      if (!ins) return;
      if (ins.includes('Loose')) used = true;
      if (bare) { ms.prependRight(a.start, '('); ms.appendRight(at, ins + ')'); } else ms.appendRight(at, ins);
    });
    if (used) { const s = stmtAt(n.start); uses.push({ name: 'Loose', from: declTarget(s, n.start) }); }
  });
  // 조각으로 자르기
  let cut = 0;
  stmts.forEach((s, i) => {
    const n = s.node, next = stmts[i + 1];
    let end = code.indexOf('\n', n.end); end = end < 0 ? code.length : end + 1;
    if (next && next.node.start < end) end = next.node.start;
    const lead = code.slice(cut, n.start).replace(HEADER, '');
    const tail = code.slice(n.end, end);
    cut = end;
    if (s.directive) { s.carry = lead; return; }
    const carry = i > 0 && stmts[i - 1].carry ? stmts[i - 1].carry : '';
    if (s.gone) { stmts[i].carry = ''; return; }
    const emit = (target, names, text) => { const m = mod(target); names.forEach(x => m.names.add(x)); m.chunks.push({ names, text }); };
    const typed = d => { // 선언자 하나의 글 (타입을 붙인다)
      const name = d.id.name, i0 = d.init;
      const loose = !i0 || (i0.type === 'Literal' && i0.value === null) || (i0.type === 'ArrayExpression' && !i0.elements.length) || (i0.type === 'ObjectExpression' && (!i0.properties.length || i0.properties.some(q => q.value && ((q.value.type === 'Literal' && q.value.value === null) || (q.value.type === 'ArrayExpression' && !q.value.elements.length) || (q.value.type === 'ObjectExpression' && !q.value.properties.length)))));
      const t = VAR_TYPES[name] || (loose ? 'Loose' : null);
      for (const ext of ['Loose', 'Scene']) if (t && new RegExp('\\b' + ext + '\\b').test(t)) uses.push({ name: ext, from: PLACE[name] && !dead.has(f.file + ':' + name) ? targetOf(name) : s.target });
      return name + (t ? ': ' + t : '') + (i0 ? ' = ' + ms.slice(i0.start, i0.end) : '');
    };
    if (n.type === 'VariableDeclaration') {
      if (s.split) {
        let first = true;
        for (const d of n.declarations) {
          const name = d.id.name; if (GLOBALS.includes(name) || name in EXTERNAL) continue;
          emit(targetOf(name), [name], (first ? carry + lead : '') + `${n.kind} ${typed(d)};` + (first ? tail : '\n')); first = false;
        }
      } else emit(s.target, s.names, carry + lead + `${n.kind} ${n.declarations.map(typed).join(', ')};` + tail.replace(/^;/, ''));
    } else if (n.type === 'FunctionDeclaration' && dead.has(f.file + ':' + n.id.name)) {
      ms.overwrite(n.id.start, n.id.end, n.id.name + '_unused');
      emit(s.target, [], carry + lead + ms.slice(n.start, n.end) + tail);
    } else emit(s.target, s.names, carry + lead + ms.slice(n.start, n.end) + tail);
  });
}
// ---- 3. 가져오기와 내보내기 ----
const exported = new Set();
for (const u of uses) {
  const home = EXTERNAL[u.name] || targetOf(u.name);
  if (home === u.from) continue;
  if (home === 'main') throw new Error(`${u.from} needs ${u.name} from main: move it out of main`);
  const m = mod(u.from); (m.imports.get(home) || m.imports.set(home, new Set()).get(home)).add(u.name);
  exported.add(u.name);
}
const rel = (from, to) => { const r = relative(dirname('/' + from), '/' + to); return r.startsWith('.') ? r : './' + r; };
const fwd = [];
for (const [target, m] of out) {
  const idx = MODULE_ORDER.indexOf(target); if (idx < 0) throw new Error('not in MODULE_ORDER: ' + target);
  let text = HEAD[target] ? `// ${HEAD[target]}\n` : '';
  if (target === 'main') text += '// 평가 순서: 프로토타입의 스크립트 순서 그대로. 장면 모듈은 불러올 때 scenes 에 자기를 붙인다.\n' + MODULE_ORDER.filter(x => x !== 'main' && x !== 'hook' && x !== 'core/types').map(x => `import '${rel(target, x)}';`).join('\n') + '\n';
  const imps = [...m.imports].sort((a, b) => MODULE_ORDER.indexOf(a[0]) - MODULE_ORDER.indexOf(b[0]));
  for (const [from, names] of imps) {
    if (MODULE_ORDER.indexOf(from) > idx) fwd.push(`${target} -> ${from}: ${[...names].join(' ')}`);
    const ty = from === 'core/types' ? 'type ' : '';
    text += `import ${ty}{ ${[...names].sort().join(', ')} } from '${rel(target, from)}';\n`;
  }
  for (const c of m.chunks) {
    let t = c.text;
    if (c.names.some(x => exported.has(x))) t = t.replace(/^((?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*)(const|let|function|class)\b/, '$1export $2');
    text += t;
  }
  for (const [a, b] of PATCHES[target] || []) { if (text.split(a).length !== 2) throw new Error(`patch for ${target} must match once: ${a.slice(0, 60)}`); text = text.replace(a, () => b); }
  m.text = text;
  if (!DRY) { mkdirSync(dirname(SRC + target), { recursive: true }); writeFileSync(SRC + target + '.ts', text); }
}
// ---- 4. 대본: window.STORY 를 모듈의 STORY 로 ----
const story = ORDER.filter(f => /^story/.test(f));
for (const f of story) {
  let code = readFileSync(PROTO + f, 'utf8').replace(HEADER, '').replace(/^'use strict';\n/m, '');
  const name = f === 'story.js' ? 'story' : f.replace(/^story\//, '').replace(/\.js$/, '');
  if (name === 'story') { if (code.split('window.STORY = {').length !== 2) throw new Error('story.js head'); code = "import type { Loose } from '../core/types';\n" + code.replace('window.STORY = {', '/** 대본과 크루 데이터 전체. content/*.ts 가 칸을 채운다. */\nexport const STORY: Loose = {'); }
  else code = "import { STORY } from './story';\n" + code;
  code = code.replace(/window\.STORY\b/g, 'STORY');
  if (!DRY) { mkdirSync(SRC + 'content', { recursive: true }); writeFileSync(SRC + 'content/' + name + '.ts', code); }
}
if (!DRY) writeFileSync(SRC + 'content/index.ts', '// 대본 조립: 프로토타입의 스크립트 순서 그대로 불러온다 (뒤 파일이 앞 파일이 만든 칸을 채운다)\n' + story.slice(1).map(f => `import './${f.replace(/^story\//, '').replace(/\.js$/, '')}';`).join('\n') + "\nexport { STORY } from './story';\n");
console.log('modules', [...out.keys()].join(' '));
console.log('forward imports (뒤 모듈을 가져오는 곳: 최상위 평가에서 쓰면 안 된다)\n  ' + fwd.join('\n  '));
console.log('dead (뒤 파일이 덮어쓴 선언, _unused 로 남김)', [...dead].join(' '));
if (process.argv.includes('--params')) console.log([...paramCount].sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + v).join(' '));
