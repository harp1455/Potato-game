// 대본 조건식 `when` 의 파서와 평가기 (design/gdd/relationships.md 부록 A.1).
// 게임(narrative/vn.ts)과 대본 검사기(tools/content/validate.ts)가 같은 파서를 쓴다. 브라우저 API·전역 상태를 읽지 않는다: 값은 CondCtx 로 받는다.
//
// 문법: 항을 `,` 로 이으면 그리고(AND). 또는(OR)은 `any(항,항,…)` 하나로만 (any 안에 any 는 없다). 공백은 무시한다.
//   trust>=18  close<10  heart>=5  strain>=3  aff>=44  rel>=2          장면 주인 크루의 값
//   trust@daeheon>=14                                                    다른 크루의 값
//   diff(trust,heart)>=-6                                                두 축의 차 (주인 크루, 앞 − 뒤)
//   top2(heart)>=12                                                      크루 가운데 두 번째로 큰 값 (질투 장면)
//   avg(aff)>=20                                                         크루 전체 평균
//   flag:x  !flag:x  flag:mj_*_kept                                      표시가 있다 / 없다 (* 는 아무 글자)
//   mem:x<=14                                                            표시를 세운 지 N 근무일 이내 (이관 전 표시는 날짜 0 = 오래전)
//   seen:id  !seen:id  ago:id>=3                                         장면을 봤다 / 본 지 N 근무일 이상
//   route=dating  route!=friend  route@minjun=held                       연애 길 (none, held, dating, friend)
//   partner=me|other|none|<크루>  partner!=none                          지금 연인
//   since>=10  week>=2  day>=3  total>=20                                사귄 지 근무일, 주차, 요일, totalDay
//   rank>=trainer                                                        내 직급 (data/progression.json 의 ranks 순서)
//   bond(daeheon,minjun)>=12  rival(a,b)>=2                              크루 둘 사이
//   kept:id  broken:id  !kept:id                                         약속 결과 (표시 <id>_kept, <id>_broken 의 줄임)
//   inc:hoesik>=2                                                        그 사건을 겪은 횟수
//   shift=night  shift!=open                                             오늘 근무조 (open 오픈, middle 미들, close 마감, night 야간)
//   season=winter  season!=summer                                        지금 계절 (spring, summer, autumn, winter. game/calendar.ts weatherOf)
//   stamina<=2                                                           내 체력
//   tense  !tense                                                        주인 크루와 다투는 중 (갈등을 봤고 화해 전, 또는 서운함이 크다. game/bond.ts isTense)
// 모르는 항은 파서 오류다. 실행 중에는 거짓으로 치고(장면이 안 나온다) 경고를 남긴다.

/** 비교 연산자. */
export type CmpOp = '>=' | '<=' | '>' | '<' | '=' | '!=';
/** 크루 한 명의 값 이름. */
export const STAT_KEYS = ['trust', 'close', 'heart', 'strain', 'aff', 'rel'] as const;
export type StatKey = typeof STAT_KEYS[number];
/** 연애 길. */
export const ROUTES = ['none', 'held', 'dating', 'friend'] as const;
export type Route = typeof ROUTES[number];
/** 근무조의 id (STORY.shifts 의 id). */
export const SHIFT_IDS = ['open', 'middle', 'close', 'night'] as const;
/** 계절의 id. */
export const SEASON_IDS = ['spring', 'summer', 'autumn', 'winter'] as const;

/** 조건 항 하나 (파서의 결과). */
export type Term =
  | { k: 'stat'; stat: StatKey; crew: string | null; op: CmpOp; n: number }
  | { k: 'diff'; a: StatKey; b: StatKey; op: CmpOp; n: number }
  | { k: 'top2'; stat: StatKey; op: CmpOp; n: number }
  | { k: 'avg'; stat: StatKey; op: CmpOp; n: number }
  | { k: 'flag'; name: string; not: boolean }
  | { k: 'mem'; name: string; op: CmpOp; n: number }
  | { k: 'seen'; id: string; not: boolean }
  | { k: 'ago'; id: string; op: CmpOp; n: number }
  | { k: 'route'; crew: string | null; op: '=' | '!='; route: Route }
  | { k: 'partner'; op: '=' | '!='; who: string }
  | { k: 'num'; what: 'since' | 'week' | 'day' | 'total' | 'stamina'; op: CmpOp; n: number }
  | { k: 'when'; what: 'shift' | 'season'; op: '=' | '!='; id: string }
  | { k: 'tense'; not: boolean }
  | { k: 'rank'; op: CmpOp; rank: string }
  | { k: 'pair'; what: 'bond' | 'rival'; a: string; b: string; op: CmpOp; n: number }
  | { k: 'inc'; id: string; op: CmpOp; n: number }
  | { k: 'any'; terms: Term[] };

/** 파싱한 조건. ok 가 false 면 error 에 까닭. */
export type Parsed = { ok: true; terms: Term[] } | { ok: false; error: string };

/** 파서가 이름을 확인할 때 쓰는 목록 (검사기가 넘긴다. 게임은 넘기지 않아도 된다). */
export interface CondNames { crew?: readonly string[]; ranks?: readonly string[] }

/** 평가에 필요한 값. 게임은 저장(state.save)에서, 테스트는 손으로 만든다. */
export interface CondCtx {
  /** 장면 주인 크루 (없으면 주인 값 항은 거짓). */
  owner: string | null;
  crewIds: readonly string[];
  stat(crew: string, key: StatKey): number;
  flag(name: string): boolean;
  /** 표시를 세운 날 (totalDay). 모르면 0. */
  flagAt(name: string): number;
  /** 표시 이름 전부 (* 무늬 표시에 쓴다). */
  flagNames(): readonly string[];
  /** 장면을 마지막으로 본 날. 안 봤으면 null. */
  seenAt(id: string): number | null;
  route(crew: string): Route;
  partner: string | null;
  partnerSince: number | null;
  today: number;
  week: number;
  day: number;
  rank: number;
  ranks: readonly string[];
  pair(a: string, b: string): { bond: number; rival: number };
  incCount(id: string): number;
  /** 오늘 근무조의 id. 모르면 없다: shift 항은 거짓. */
  shift?: string;
  /** 지금 계절의 id. 모르면 없다: season 항은 거짓. */
  season?: string;
  /** 내 체력. 모르면 없다: stamina 항은 거짓. */
  stamina?: number;
  /** 그 크루와 다투는 중인가. 모르면 없다: 아닌 것으로 친다. */
  tense?(crew: string): boolean;
}

const OPS: CmpOp[] = ['>=', '<=', '!=', '>', '<', '='];
const NUM = /^-?\d+(\.\d+)?$/;
const NAME = /^[A-Za-z0-9_*]+$/;

/** 비교. */
export function cmp(a: number, op: CmpOp, b: number): boolean {
  switch (op) {
    case '>=': return a >= b;
    case '<=': return a <= b;
    case '>': return a > b;
    case '<': return a < b;
    case '=': return a === b;
    default: return a !== b;
  }
}

/** 괄호 밖의 쉼표로 나눈다. 괄호가 안 맞으면 null. */
export function splitTop(s: string): string[] | null {
  const out: string[] = [];
  let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') { depth--; if (depth < 0) return null; }
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (depth !== 0) return null;
  out.push(cur);
  return out;
}

/** `왼쪽 연산자 오른쪽` 으로 나눈다 (가장 앞의 연산자). */
function splitOp(s: string): [string, CmpOp, string] | null {
  let best: [number, CmpOp] | null = null;
  for (const op of OPS) {
    const i = s.indexOf(op);
    if (i > 0 && (!best || i < best[0] || (i === best[0] && op.length > best[1].length))) best = [i, op];
  }
  if (!best) return null;
  return [s.slice(0, best[0]), best[1], s.slice(best[0] + best[1].length)];
}

function isStat(x: string): x is StatKey { return (STAT_KEYS as readonly string[]).includes(x); }
function isRoute(x: string): x is Route { return (ROUTES as readonly string[]).includes(x); }

function parseTerm(raw: string, names: CondNames, inAny: boolean): Term | string {
  const s = raw;
  if (!s) return '빈 항';
  const crewOk = (c: string) => !names.crew || names.crew.includes(c);
  if (s.startsWith('any(')) {
    if (inAny) return 'any 안에 any 는 쓰지 않음';
    if (!s.endsWith(')')) return `괄호가 안 맞음: ${s}`;
    const parts = splitTop(s.slice(4, -1));
    if (!parts || !parts.length || parts.every(p => !p)) return '빈 any()';
    const terms: Term[] = [];
    for (const p of parts) { const t = parseTerm(p, names, true); if (typeof t === 'string') return t; terms.push(t); }
    return { k: 'any', terms };
  }
  for (const [pre, k] of [['!flag:', 'flag'], ['flag:', 'flag'], ['!seen:', 'seen'], ['seen:', 'seen'], ['!kept:', 'kept'], ['kept:', 'kept'], ['!broken:', 'broken'], ['broken:', 'broken']] as const) {
    if (!s.startsWith(pre)) continue;
    const name = s.slice(pre.length), not = pre.startsWith('!');
    if (!NAME.test(name)) return `이름이 이상함: ${s}`;
    if (k === 'flag') return { k: 'flag', name, not };
    if (k === 'kept' || k === 'broken') return { k: 'flag', name: `${name}_${k}`, not };
    return { k: 'seen', id: name, not };
  }
  if (s === 'tense' || s === '!tense') return { k: 'tense', not: s[0] === '!' };
  const sp = splitOp(s);
  if (!sp) return `모르는 항: ${s}`;
  const [l, op, r] = sp;
  const num = () => (NUM.test(r) ? Number(r) : null);
  if (l.startsWith('mem:') || l.startsWith('ago:') || l.startsWith('inc:')) {
    const name = l.slice(4), n = num();
    if (!NAME.test(name)) return `이름이 이상함: ${s}`;
    if (n === null) return `숫자가 아님: ${s}`;
    return l.startsWith('mem:') ? { k: 'mem', name, op, n } : l.startsWith('ago:') ? { k: 'ago', id: name, op, n } : { k: 'inc', id: name, op, n };
  }
  const fn = l.match(/^(diff|bond|rival|top2|avg)\(([^()]*)\)$/);
  if (fn) {
    const args = fn[2].split(','), n = num();
    if (n === null) return `숫자가 아님: ${s}`;
    if (fn[1] === 'diff') { if (args.length !== 2 || !isStat(args[0]) || !isStat(args[1])) return `diff(축,축) 꼴이 아님: ${s}`; return { k: 'diff', a: args[0], b: args[1], op, n }; }
    if (fn[1] === 'top2' || fn[1] === 'avg') { if (args.length !== 1 || !isStat(args[0])) return `${fn[1]}(값) 꼴이 아님: ${s}`; return { k: fn[1], stat: args[0], op, n }; }
    if (args.length !== 2 || args[0] === args[1]) return `${fn[1]}(크루,크루) 꼴이 아님: ${s}`;
    for (const c of args) if (!crewOk(c)) return `모르는 크루: ${c}`;
    return { k: 'pair', what: fn[1] as 'bond' | 'rival', a: args[0], b: args[1], op, n };
  }
  const [head, at] = l.split('@');
  if (at !== undefined && !crewOk(at)) return `모르는 크루: ${at}`;
  if (isStat(head)) { const n = num(); if (n === null) return `숫자가 아님: ${s}`; return { k: 'stat', stat: head, crew: at ?? null, op, n }; }
  if (head === 'route') {
    if (op !== '=' && op !== '!=') return `route 는 = 또는 != 만: ${s}`;
    if (!isRoute(r)) return `모르는 길: ${r}`;
    return { k: 'route', crew: at ?? null, op, route: r };
  }
  if (at !== undefined) return `@ 를 쓸 수 없는 항: ${s}`;
  if (head === 'partner') {
    if (op !== '=' && op !== '!=') return `partner 는 = 또는 != 만: ${s}`;
    if (!['me', 'other', 'none'].includes(r) && !crewOk(r)) return `모르는 연인 값: ${r}`;
    return { k: 'partner', op, who: r };
  }
  if (head === 'shift' || head === 'season') {
    if (op !== '=' && op !== '!=') return `${head} 는 = 또는 != 만: ${s}`;
    if (!((head === 'shift' ? SHIFT_IDS : SEASON_IDS) as readonly string[]).includes(r)) return `모르는 ${head === 'shift' ? '근무조' : '계절'}: ${r}`;
    return { k: 'when', what: head, op, id: r };
  }
  if (head === 'since' || head === 'week' || head === 'day' || head === 'total' || head === 'stamina') { const n = num(); if (n === null) return `숫자가 아님: ${s}`; return { k: 'num', what: head, op, n }; }
  if (head === 'rank') { if (names.ranks && !names.ranks.includes(r)) return `모르는 직급: ${r}`; return { k: 'rank', op, rank: r }; }
  return `모르는 항: ${s}`;
}

const cache = new Map<string, Parsed>();
/**
 * 조건 문자열을 읽는다. 같은 문자열은 한 번만 읽는다(names 를 주면 캐시를 쓰지 않는다).
 * @example parseCond('trust>=18,any(flag:a,flag:b)')  // { ok: true, terms: [...] }
 */
export function parseCond(src: string, names?: CondNames): Parsed {
  if (typeof src !== 'string') return { ok: false, error: '조건이 문자열이 아님' };
  const key = src;
  if (!names) { const hit = cache.get(key); if (hit) return hit; }
  const s = src.replace(/\s+/g, '');
  let res: Parsed;
  if (!s) res = { ok: true, terms: [] };
  else {
    const parts = splitTop(s);
    if (!parts) res = { ok: false, error: '괄호가 안 맞음' };
    else {
      const terms: Term[] = [];
      let err: string | null = null;
      for (const p of parts) { const t = parseTerm(p, names || {}, false); if (typeof t === 'string') { err = t; break; } terms.push(t); }
      res = err ? { ok: false, error: err } : { ok: true, terms };
    }
  }
  if (!names) cache.set(key, res);
  return res;
}

/** 표시 이름이 무늬(* 포함)와 맞는가. */
export function flagMatch(pattern: string, name: string): boolean {
  if (!pattern.includes('*')) return pattern === name;
  const re = new RegExp('^' + pattern.split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$');
  return re.test(name);
}

function hasFlag(ctx: CondCtx, name: string): boolean {
  if (!name.includes('*')) return ctx.flag(name);
  return ctx.flagNames().some(f => ctx.flag(f) && flagMatch(name, f));
}

/** 항 하나를 평가한다. */
export function evalTerm(t: Term, ctx: CondCtx): boolean {
  const own = ctx.owner;
  switch (t.k) {
    case 'any': return t.terms.some(x => evalTerm(x, ctx));
    case 'stat': { const c = t.crew ?? own; return !!c && cmp(ctx.stat(c, t.stat), t.op, t.n); }
    case 'diff': return !!own && cmp(ctx.stat(own, t.a) - ctx.stat(own, t.b), t.op, t.n);
    case 'top2': { const v = ctx.crewIds.map(c => ctx.stat(c, t.stat)).sort((a, b) => b - a); return cmp(v.length > 1 ? v[1] : 0, t.op, t.n); }
    case 'avg': { const v = ctx.crewIds.map(c => ctx.stat(c, t.stat)); return cmp(v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0, t.op, t.n); }
    case 'flag': return hasFlag(ctx, t.name) !== t.not;
    case 'mem': { if (!ctx.flag(t.name)) return false; const at = ctx.flagAt(t.name) || 0; return cmp(ctx.today - at, t.op, t.n); }
    case 'seen': return (ctx.seenAt(t.id) !== null) !== t.not;
    case 'ago': { const at = ctx.seenAt(t.id); return at !== null && cmp(ctx.today - at, t.op, t.n); }
    case 'route': { const c = t.crew ?? own; if (!c) return false; const eq = ctx.route(c) === t.route; return t.op === '=' ? eq : !eq; }
    case 'partner': {
      const p = ctx.partner;
      const eq = t.who === 'none' ? p === null : t.who === 'me' ? p !== null && p === own : t.who === 'other' ? p !== null && p !== own : p === t.who;
      return t.op === '=' ? eq : !eq;
    }
    case 'when': { const v = t.what === 'shift' ? ctx.shift : ctx.season; return v !== undefined && (t.op === '=' ? v === t.id : v !== t.id); }
    case 'tense': return !!own && !!(ctx.tense && ctx.tense(own)) !== t.not;
    case 'num': {
      if (t.what === 'stamina') return ctx.stamina !== undefined && cmp(ctx.stamina, t.op, t.n);
      const v = t.what === 'since' ? (ctx.partnerSince === null ? -1 : ctx.today - ctx.partnerSince) : t.what === 'week' ? ctx.week : t.what === 'day' ? ctx.day : ctx.today;
      if (t.what === 'since' && ctx.partnerSince === null) return false;
      return cmp(v, t.op, t.n);
    }
    case 'rank': { const i = ctx.ranks.indexOf(t.rank); return i >= 0 && cmp(ctx.rank, t.op, i); }
    case 'pair': { const p = ctx.pair(t.a, t.b); return cmp(t.what === 'bond' ? p.bond : p.rival, t.op, t.n); }
    case 'inc': return cmp(ctx.incCount(t.id), t.op, t.n);
  }
}

/**
 * 조건을 평가한다. 없거나 빈 조건은 참. 읽을 수 없는 조건은 거짓(onError 로 알린다).
 * @example evalCond('route=dating,since>=3', ctx)
 */
export function evalCond(src: string | undefined | null, ctx: CondCtx, onError?: (msg: string) => void): boolean {
  if (src === undefined || src === null || src === '') return true;
  const p = parseCond(src);
  if (!p.ok) { if (onError) onError(`${src}: ${p.error}`); return false; }
  return p.terms.every(t => evalTerm(t, ctx));
}

/** 조건이 읽는 이름들 (검사기용): 표시, 장면, 크루 짝. */
export function condRefs(terms: readonly Term[]): { flags: string[]; scenes: string[]; terms: Term[] } {
  const flags: string[] = [], scenes: string[] = [], all: Term[] = [];
  const walk = (t: Term) => {
    all.push(t);
    if (t.k === 'any') t.terms.forEach(walk);
    else if (t.k === 'flag' || t.k === 'mem') flags.push(t.name);
    else if (t.k === 'seen' || t.k === 'ago') scenes.push(t.id);
  };
  terms.forEach(walk);
  return { flags, scenes, terms: all };
}
