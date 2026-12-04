// 추억(갤러리·다시보기)의 순수 규칙: 장면 목록 만들기, 저장에서 본 장면 읽기, 기기 전체 해금 기록의 읽기·쓰기.
// 브라우저 API 와 G 를 쓰지 않는다: 대본(STORY 모양)과 저장은 인자로 받고, 저장소는 StorageLike 로 받는다 (테스트는 메모리).
//
// 해금 기록을 슬롯과 따로 기기 전체에 두는 까닭 (design/ui/memories.md):
//   - 비주얼노벨의 갤러리는 보통 기기(설치) 단위로 열린다. 슬롯을 지우거나 새 판을 시작해도 이미 본 장면은 다시 볼 수 있어야 보상이 된다.
//   - 슬롯 저장(SaveData v6)을 고치지 않아도 된다: 저장 형식과 이관, 재생 지문(G.state)에 닿지 않는다.
//   - 기록이 없던 기기(5단계 전부터 하던 판)도 슬롯 저장의 seen · seenAt · daily · before · weekend · dates 에서 본 장면을 읽어 합친다.
import type { StorageLike } from '../save/store';

/** 추억 목록의 칸 종류. story 이야기 1~9 · moment 순간 장면(일상·출근 전·주말·약속) · arc 연애 길 · inc 사건 장면 · ens 크루 간 장면. */
export type MemKind = 'story' | 'moment' | 'arc' | 'inc' | 'ens';

/** 다시 볼 수 있는 장면 하나. key 는 해금 기록의 열쇠, find 는 다시보기에 쓸 장면 객체를 꺼낸다. */
export interface MemEntry {
  key: string;
  kind: MemKind;
  /** 장면의 주인 크루 (크루 간 장면은 null). */
  owner: string | null;
  /** 크루 간 장면의 등장 크루 (정해져 있을 때). */
  cast: string[] | null;
  /** 몇 번째 이야기인가 (이야기 칸만, 1부터). */
  n: number;
  /** 약속 종류 id (약속 장면만). */
  date: string | null;
  /** 장소 id (배경)와 장소 이름. */
  loc: string;
  place: string;
  /** 칸 제목으로 쓸 짧은 이름 (크루 간 장면의 카드 문구 등, 대본에 있을 때만). */
  label?: string;
  /** 크루마다 장면에서 처음 짓는 표정 (썸네일에 쓴다). 표정이 없는 크루는 빠진다. */
  faces?: Record<string, string>;
  /** 장면의 첫 대사 (칸 부제로 쓴다. 대사가 없으면 첫 지문). */
  line?: string;
}

/** 한 묶음: 크루 탭 안의 '이야기', '순간 장면' … */
export interface MemSection { kind: MemKind; entries: MemEntry[] }

/** 목록을 만들 때 읽는 대본의 모양 (STORY 의 일부). */
export interface MemStory {
  events: Record<string, MemScene[]>;
  daily: Record<string, MemScene[]>;
  before: Record<string, MemScene[]>;
  weekend: Record<string, MemScene[]>;
  dates: Record<string, Record<string, MemScene>>;
  dateTypes: { id: string; name: string }[];
  arc?: Record<string, MemScene[]>;
  ensemble?: MemScene[];
  incidents?: Record<string, { scene?: unknown; loc?: string; place?: string }>;
}
/** 장면 객체에서 목록이 읽는 칸. */
export interface MemScene { id?: string; loc?: string; place?: string; nodes?: unknown[]; pending?: boolean; cast?: unknown; [k: string]: unknown }

/** 저장에서 본 장면을 읽을 때 쓰는 칸 (SaveData v6 의 일부). */
export interface MemSave {
  seen?: Record<string, number>;
  daily?: Record<string, number>;
  before?: Record<string, number>;
  weekend?: Record<string, number>;
  dates?: Record<string, number>;
  seenAt?: Record<string, number>;
}

/**
 * 장면 노드에서 칸 구분에 쓸 정보: 크루마다 처음 나오는 표정, 첫 대사(없으면 첫 지문).
 * 선택지 안(c[].then)은 본문 다음에 본다. 예: sceneInfo([{ n: '골목' }, { s: 'daeheon', t: '안녕', f: 'smile' }]) -> { faces: { daeheon: 'smile' }, line: '안녕' }.
 */
export function sceneInfo(nodes: unknown): { faces: Record<string, string>; line: string } {
  const faces: Record<string, string> = {};
  let line = '', narr = '';
  const later: unknown[] = [];
  const visit = (list: unknown) => {
    if (!Array.isArray(list)) return;
    for (const n of list) {
      if (!n || typeof n !== 'object') continue;
      const o = n as Record<string, unknown>;
      if (typeof o.s === 'string' && typeof o.f === 'string' && !(o.s in faces)) faces[o.s] = o.f;
      if (!line && typeof o.s === 'string' && typeof o.t === 'string') line = o.t;
      if (!narr && typeof o.n === 'string') narr = o.n;
      if (Array.isArray(o.c)) for (const ch of o.c) if (ch && typeof ch === 'object') later.push((ch as Record<string, unknown>).then);
    }
  };
  visit(nodes);
  while (later.length) visit(later.shift());
  return { faces, line: line || narr };
}
const info = (e: MemScene | undefined) => (e ? sceneInfo(e.nodes) : { faces: {}, line: '' });

const written = (e: MemScene | undefined): e is MemScene => !!e && !e.pending && Array.isArray(e.nodes) && e.nodes.length > 0;

/** 사건 장면의 열쇠: 사건 id 와 그 장면의 주인. startVN 이 'inc_<사건>' 을 주인과 함께 열므로 같은 모양으로 남긴다. */
export function incKey(incId: string, crew: string): string { return `inc_${incId}@${crew}`; }
/** 약속 장면의 열쇠 (narrative/vn.ts startDate 의 장면 id 와 같다). */
export function dateKey(crew: string, type: string): string { return `date_${crew}_${type}`; }

/**
 * 크루 한 명의 추억 목록. 묶음 순서: 이야기, 순간 장면(일상 → 출근 전 → 주말 → 약속), 연애 길, 사건 장면. 비어 있는 묶음은 뺀다.
 * 예: catalogFor(STORY, 'seongdo')[0].entries[0].key === 'seongdo1'.
 */
export function catalogFor(S: MemStory, crew: string): MemSection[] {
  const out: MemSection[] = [];
  const story = (S.events[crew] || []).filter(written).map((e, i): MemEntry => ({ key: String(e.id), kind: 'story', owner: crew, cast: null, n: i + 1, date: null, loc: String(e.loc || ''), place: String(e.place || ''), ...info(e) }));
  const mom: MemEntry[] = [];
  for (const list of [S.daily[crew], S.before[crew], S.weekend[crew]]) for (const e of list || []) if (written(e) && e.id) mom.push({ key: e.id, kind: 'moment', owner: crew, cast: null, n: 0, date: null, loc: String(e.loc || ''), place: String(e.place || ''), ...info(e) });
  for (const t of S.dateTypes || []) {
    const d = S.dates[crew] && S.dates[crew][t.id];
    if (written(d)) mom.push({ key: dateKey(crew, t.id), kind: 'moment', owner: crew, cast: null, n: 0, date: t.id, loc: String(d.loc || ''), place: String(d.place || ''), ...info(d) });
  }
  const arc = ((S.arc && S.arc[crew]) || []).filter(written).map((e): MemEntry => ({ key: String(e.id), kind: 'arc', owner: crew, cast: null, n: 0, date: null, loc: String(e.loc || ''), place: String(e.place || ''), ...info(e) }));
  const inc: MemEntry[] = [];
  for (const id of Object.keys(S.incidents || {})) {
    const sc = S.incidents![id].scene;
    if (sc && typeof sc === 'object' && !Array.isArray(sc) && Array.isArray((sc as Record<string, unknown>)[crew]) && ((sc as Record<string, unknown[]>)[crew]).length)
      inc.push({ key: incKey(id, crew), kind: 'inc', owner: crew, cast: null, n: 0, date: null, loc: 'crewroom', place: '', ...sceneInfo((sc as Record<string, unknown[]>)[crew]) });
  }
  if (story.length) out.push({ kind: 'story', entries: story });
  if (mom.length) out.push({ kind: 'moment', entries: mom });
  if (arc.length) out.push({ kind: 'arc', entries: arc });
  if (inc.length) out.push({ kind: 'inc', entries: inc });
  return out;
}

const labelOf = (e: MemScene): { label?: string } => {
  const c = e.card as { label?: unknown } | undefined;
  return c && typeof c.label === 'string' && c.label ? { label: c.label } : {};
};

/** 크루 간 장면 목록 (함께 탭). 등장 크루가 정해진 장면은 cast 를 붙인다. */
export function catalogTogether(S: MemStory): MemSection[] {
  const ens = (S.ensemble || []).filter(written).map((e): MemEntry => ({ key: String(e.id), kind: 'ens', owner: null, cast: Array.isArray(e.cast) ? (e.cast as string[]).slice() : null, n: 0, date: null, loc: String(e.loc || ''), place: String(e.place || ''), ...labelOf(e), ...info(e) }));
  return ens.length ? [{ kind: 'ens', entries: ens }] : [];
}

/**
 * 슬롯 저장에서 본 장면의 열쇠를 읽는다 (기록이 생기기 전에 본 것도 열리게). 이야기는 seen[크루] 개, 순간 장면은 본 횟수, 약속은 dates['크루:종류'], 나머지는 seenAt.
 * 사건 장면은 저장에 크루별 기록이 없어 기기 기록에서만 열린다.
 */
export function keysFromSave(sv: MemSave, crews: readonly string[], S: MemStory): string[] {
  const out: string[] = [];
  const pos = (m: Record<string, number> | undefined, k: string) => !!m && typeof m[k] === 'number' && m[k] > 0;
  for (const c of crews) {
    const n = sv.seen && typeof sv.seen[c] === 'number' ? sv.seen[c] : 0;
    (S.events[c] || []).forEach((e, i) => { if (i < n && e.id) out.push(String(e.id)); });
    for (const t of S.dateTypes || []) if (pos(sv.dates, `${c}:${t.id}`)) out.push(dateKey(c, t.id));
  }
  for (const m of [sv.daily, sv.before, sv.weekend]) for (const k of Object.keys(m || {})) if (pos(m, k)) out.push(k);
  for (const k of Object.keys(sv.seenAt || {})) if (typeof sv.seenAt![k] === 'number') out.push(k);
  return out;
}

/** 장면 하나가 끝났을 때 남길 열쇠: 장면 id, 주인이 있으면 'id@주인' 도 (사건 장면은 주인이 갈래를 정한다). */
export function keysForScene(id: string, owner: string | null): string[] {
  if (!id) return [];
  return owner ? [id, `${id}@${owner}`] : [id];
}

/** 열렸는가: 기기 기록이나 저장에서 읽은 열쇠 가운데 하나에 있다. */
export function unlocked(e: MemEntry, has: (k: string) => boolean): boolean { return has(e.key); }

/** 묶음들에서 열린 칸 수와 전체 칸 수. */
export function countOpen(sections: readonly MemSection[], has: (k: string) => boolean): { open: number; all: number } {
  let open = 0, all = 0;
  for (const s of sections) for (const e of s.entries) { all++; if (has(e.key)) open++; }
  return { open, all };
}

// ---- 기기 전체 해금 기록 -------------------------------------------------------------------------

/** 해금 기록이 들어가는 키. 슬롯(golden-bun/slot/…), 설정(golden-bun/settings)과 겹치지 않는다. */
export const MEMORY_KEY = 'golden-bun/memories';
/** 해금 기록의 버전. */
export const MEMORY_V = 1;
/** 남기는 열쇠의 상한 (대본 전체의 장면 수보다 넉넉하게: 넘으면 오래된 것부터 버리지 않고 더 받지 않는다). */
export const MEMORY_MAX = 5000;

/** 저장소의 문자열을 열쇠 목록으로. 읽을 수 없으면 빈 목록. 문자열이 아니거나 너무 긴 열쇠는 버린다. */
export function parseMemory(text: string | null): string[] {
  if (!text) return [];
  let env: unknown;
  try { env = JSON.parse(text); } catch (e) { return []; }
  if (typeof env !== 'object' || env === null || !Array.isArray((env as { seen?: unknown }).seen)) return [];
  const out: string[] = [], set = new Set<string>();
  for (const k of (env as { seen: unknown[] }).seen) if (typeof k === 'string' && k.length > 0 && k.length <= 80 && !set.has(k) && out.length < MEMORY_MAX) { set.add(k); out.push(k); }
  return out;
}
/** 열쇠 목록을 저장소에 넣을 문자열로. */
export function serializeMemory(keys: Iterable<string>): string { return JSON.stringify({ v: MEMORY_V, seen: [...keys] }); }

/**
 * 해금 기록 창구를 만든다. storage 가 null 이면 메모리에만 둔다 (이번 실행 동안만).
 * 예: const m = createMemoryStore({ storage }); m.add(['seongdo1']); m.has('seongdo1') === true.
 */
export function createMemoryStore(opt: { storage: StorageLike | null; key?: string }) {
  const st = opt.storage, key = opt.key || MEMORY_KEY;
  let seen = new Set<string>(), ok = true;
  const read = (): string | null => { if (!st) return null; try { return st.getItem(key); } catch (e) { return null; } };
  /** 저장소에서 다시 읽는다. 지금 메모리에 있는 것과 합친다 (쓰지 못한 열쇠를 잃지 않게). */
  function load(): void { for (const k of parseMemory(read())) if (seen.size < MEMORY_MAX) seen.add(k); }
  /** 열쇠를 더한다. 새로 더한 것이 있으면 바로 쓴다. 새로 더한 수를 돌려준다. */
  function add(keys: Iterable<string>): number {
    let n = 0;
    for (const k of keys) if (typeof k === 'string' && k && k.length <= 80 && !seen.has(k) && seen.size < MEMORY_MAX) { seen.add(k); n++; }
    if (n) flush();
    return n;
  }
  function flush(): boolean {
    if (!st) { ok = false; return false; }
    try { st.setItem(key, serializeMemory(seen)); ok = true; } catch (e) { ok = false; }
    return ok;
  }
  /** 열렸는가. */
  function has(k: string): boolean { return seen.has(k); }
  /** 기록을 전부 지운다 (점검용). */
  function clear(): void { seen = new Set(); if (st) { try { st.removeItem(key); } catch (e) { /* 무시 */ } } }
  /** 기록이 이 기기에 남는가. */
  function persistent(): boolean { return !!st && ok; }
  /** 지금 열쇠 수. */
  function size(): number { return seen.size; }
  return { load, add, has, clear, persistent, size };
}
/** createMemoryStore 가 만드는 창구. */
export type MemoryStore = ReturnType<typeof createMemoryStore>;
