// 저장: 게임 쪽 창구. 슬롯·봉투·백업은 store.ts 가 하고, 여기는 G.state.save 와 localStorage 를 잇는다.
// state.save 의 모양은 그대로다(봉투는 저장소 안에서만 쓴다).
import { tune } from '../config';
import type { SaveData } from '../core/types';
import { G } from '../core/globals';
import { CREW_IDS, RIDERS } from '../relationship/rel';
import { PROGRESSION } from '../game/data';
import { blankBondSave } from '../game/bond';
import { bondCfg } from '../relationship/bonds';
import { blankGrowth } from '../game/progression';
import { hash32 } from '../game/rng';
import { SCHEMA_V, SLOT_COUNT, createSaveStore, slotKey } from './store';
import type { ExportResult, FailReason, ParseResult, SlotInfo, StorageLike, WriteResult } from './store';

export { SLOT_COUNT };
export type { FailReason, SlotInfo, WriteResult };

// ---- 저장 -------------------------------------------------------------------------------
const SAVE_V = SCHEMA_V;
/**
 * 빈 저장을 만든다.
 * @param seedBase 사건·목표용 시드의 바탕. 주지 않으면 이름에서 만든다(같은 이름이면 같은 값: 재생이 흔들리지 않는다).
 */
export function newSave(name: string, seedBase?: number): SaveData {
  const zero = () => Object.fromEntries(CREW_IDS.map(k => [k, 0]));
  const who = name || '신입';
  return { v: SAVE_V, name: who, week: 1, day: 1, aff: zero(), count: zero(), seen: zero(), dates: {}, flags: {}, grades: [], sales: 0, total: 0, stamina: tune.staminaStart,
    closing: null, daily: {}, before: {}, weekend: {}, // closing = 정산은 끝났고 퇴근 후가 남은 날. daily, before, weekend = 그 장면을 본 횟수 (장면 id 별)
    ...blankGrowth(PROGRESSION, RIDERS, seedBase ?? hash32(who + ':new')), // v5: 직급, 숙련, 지갑, 사건의 기억 …
    ...blankBondSave(zero(), bondCfg()) }; // v6: 관계 축, 크루 사이, 연애 길, 기억의 날짜, 본 장면의 날 (game/bond.ts)
}

/** localStorage 를 꺼낸다. 사생활 보호 모드나 막힌 설정에서는 꺼내는 것부터 던진다: 그때는 null. */
function browserStorage(): StorageLike | null {
  try { const s = window.localStorage; s.getItem('golden-bun/meta'); return s; } catch (e) { return null; }
}
const storage = browserStorage();
const store = createSaveStore({ storage, crewIds: CREW_IDS, blank: newSave, maxDay: () => tune.weekDays + 1, weekDays: () => tune.weekDays, riders: RIDERS, progression: PROGRESSION, bonds: bondCfg });

/** 화면에 띄울 안내. main.ts 가 띠 알림에 잇는다. */
/** conflict: 다른 탭이 지금 판의 슬롯에 써서 이 탭은 저장을 멈췄다. */
export interface SaveNotice { kind: 'fail' | 'recovered' | 'conflict'; title: string; sub: string; reason?: FailReason }
let notify: (n: SaveNotice) => void = () => { /* 아직 잇지 않았다 */ };
/** 저장 안내를 받을 곳을 정한다. */
export function onSaveNotice(fn: (n: SaveNotice) => void) { notify = fn; }

/** 저장 실패의 까닭을 안내 문구로. */
export function failText(reason: FailReason): string {
  if (reason === 'quota') return '기기 저장 공간이 부족해요';
  if (reason === 'unavailable' || reason === 'denied') return '이 브라우저에서 저장이 막혀 있어요';
  if (reason === 'newer') return '더 새로운 버전에서 만든 저장이에요';
  if (reason === 'checksum') return '저장 코드가 손상됐어요';
  if (reason === 'format' || reason === 'invalid') return '저장 코드가 올바르지 않아요';
  if (reason === 'conflict') return '다른 탭에서 같은 슬롯에 저장했어요';
  return '저장하는 중에 문제가 생겼어요';
}

// ---- 슬롯 -------------------------------------------------------------------------------
let cache: SlotInfo[] | null = null; // 슬롯 요약. 쓰기·지우기 뒤에 비운다 (시작 화면이 프레임마다 읽는다)
let session = 0;                     // 지금 판이 쓰는 슬롯. 0 = 시작 화면이나 점검용 장면: persist 가 아무것도 쓰지 않는다
let pending = false;                 // 마지막 저장이 실패했다: 다음 기회(백그라운드 전환, 다음 저장)에 다시 쓴다
let warned = false;                  // 실패 안내를 이미 띄웠다. 저장이 다시 되면 푼다
const recovered = new Set<number>(); // 이번에 켠 뒤 백업으로 되돌린 슬롯 (슬롯 화면의 표시)
// 여러 탭: 같은 슬롯을 두 탭에서 열고 둘 다 진행하면, 나중에 저장한 이전 탭이 새 진행을 덮는다(본 판과 백업까지 밀어낸다).
// 그래서 슬롯을 열 때 본 판의 판 표시를 기억하고, 쓰기 직전에 대조한다. 다르면 다른 탭이 쓴 것이라 이 탭은 더 쓰지 않는다(stale).
// 다시 열면(이어하기, 새로고침) 풀린다.
let base: string | null = null;      // 이 탭이 마지막으로 보거나 쓴 지금 판 슬롯의 판 표시
let stale = false;                   // 다른 탭이 지금 판의 슬롯에 썼다: persist · patchSave 가 쓰지 않는다

store.migrateLegacy(); // 옛 저장(한 칸)이 있으면 빈 슬롯으로 옮긴다. 원본은 백업 키에 남는다

/** 저장소를 쓸 수 있는가 (사생활 보호 모드면 false). */
export function storageReady(): boolean { return !!storage; }
/** 슬롯 요약을 다시 읽게 한다 (다른 탭이 저장소를 바꿨을 때). */
export function refreshSlots() { cache = null; }
/** 세 슬롯의 요약. */
export function slotList(): SlotInfo[] {
  if (!cache) {
    cache = store.list();
    for (const s of cache) if (s.state === 'recovered') recovered.add(s.slot);
  }
  return cache;
}
/** 그 슬롯을 이번에 켠 뒤 백업으로 되돌렸는가. */
export function wasRecovered(slot: number): boolean { slotList(); return recovered.has(slot); }
/** 불러올 수 있는 저장이 하나라도 있는가. */
export function hasSave(): boolean { return slotList().some(s => s.state === 'ok' || s.state === 'recovered'); }
/** 세 슬롯이 모두 비었는가 (깨진 저장도 없다). */
export function noSaves(): boolean { return slotList().every(s => s.state === 'empty'); }
/** 이어하기의 기본 슬롯: 마지막으로 쓴 슬롯, 없으면 가장 최근에 저장한 슬롯. 불러올 것이 없으면 0. */
export function activeSlot(): number {
  const ok = slotList().filter(s => s.state === 'ok' || s.state === 'recovered');
  if (!ok.length) return 0;
  const a = session || store.getActive();
  if (ok.some(s => s.slot === a)) return a;
  return ok.reduce((m, s) => ((s.savedAt || 0) > (m.savedAt || 0) ? s : m)).slot;
}
/** 지금 판이 쓰는 슬롯을 정한다. 0 이면 저장하지 않는 판(연습 다시 하기). */
export function useSlot(slot: number) {
  session = slot >= 1 && slot <= SLOT_COUNT ? slot : 0; pending = false;
  stale = false; base = session ? store.stamp(session) : null;
  if (session) store.setActive(session);
}

/** 슬롯을 읽는다(기본은 이어하기의 기본 슬롯). 본 판이 깨져 백업으로 되돌렸으면 안내를 띄운다. */
export function loadSave(slot = activeSlot()): SaveData | null {
  if (!slot) return null;
  const r = store.read(slot);
  if (r.status === 'recovered') { cache = null; recovered.add(slot); if (slot === session && !stale) base = store.stamp(slot); } // 이 탭이 백업을 되돌려 놓았다: 다른 탭의 쓰기가 아니다
  if (r.status !== 'ok' && r.status !== 'recovered') return null;
  if (recovered.has(slot)) notify({ kind: 'recovered', title: '저장을 복구했어요', sub: '저장이 손상돼 직전 저장으로 복구했어요' });
  return r.data;
}

let blocked = false; // 다시보기(읽기 전용 실행) 동안: 아무것도 쓰지 않는다
/** 저장 쓰기를 막거나 푼다. 추억의 다시보기가 켜 둔 동안에는 persist · patchSave 가 아무것도 쓰지 않는다. */
export function blockPersist(on: boolean) { blocked = on; }
/** 저장 쓰기가 막혀 있는가. */
export function persistBlocked(): boolean { return blocked; }
/** 다른 탭이 지금 판의 슬롯에 써서 이 탭의 저장이 멈췄는가. */
export function saveStale(): boolean { return stale; }

/** 다른 탭과 부딪혔다: 이 탭은 더 쓰지 않고, 한 번 길게 안내한다. */
function markStale() {
  if (stale) return;
  stale = true; pending = false; cache = null;
  notify({ kind: 'conflict', title: '다른 탭에서 이어서 했어요', sub: '이 탭은 저장을 멈췄어요. 새로고침하면 최신 진행이 열려요', reason: 'conflict' });
}
/**
 * 다른 탭이 저장소를 바꿨다 (storage 이벤트). 지금 판의 슬롯이 이 탭이 아는 판과 다르면 바로 저장을 멈춘다.
 * @param key 바뀐 키. null 이면 다른 탭이 저장소를 통째로 비웠다.
 */
export function otherTabChanged(key: string | null) {
  cache = null;
  if (!session || stale || blocked) return;
  if ((key === null || key === slotKey(session)) && store.stamp(session) !== base) markStale();
}

/** 지금 판을 그 슬롯에 쓴다. 실패하면 한 번 안내하고 게임은 계속된다. */
export function persist(): WriteResult {
  if (blocked) return { ok: false, reason: 'slot', detail: 'replay' };
  if (!session) return { ok: false, reason: 'slot', detail: 'no session' };
  if (stale) return { ok: false, reason: 'conflict' };
  const r = store.write(session, G.state.save, base);
  cache = null;
  if (!r.ok && r.reason === 'conflict') { markStale(); return r; }
  pending = !r.ok;
  if (r.ok) { warned = false; base = r.stamp; }
  else if (!warned) { warned = true; notify({ kind: 'fail', title: '저장하지 못했어요', sub: failText(r.reason) + '. 게임은 계속돼요', reason: r.reason }); }
  return r;
}
/**
 * 저장된 판의 한 부분만 고쳐 쓴다 (설정의 난이도처럼, 영업 도중에도 바로 남겨야 하는 값).
 * 지금 판(G.state.save)을 통째로 쓰지 않는다: 영업 도중의 상태가 저장에 섞이지 않는다. 저장된 판이 아직 없으면 아무것도 하지 않는다.
 */
export function patchSave(fix: (s: SaveData) => void): WriteResult | null {
  if (!session || blocked || stale) return null;
  if (store.stamp(session) !== base) { markStale(); return null; }
  const r = store.read(session);
  if (r.status !== 'ok' && r.status !== 'recovered') return null;
  fix(r.data);
  const w = store.write(session, r.data, store.stamp(session)); // 읽기가 백업을 되돌려 놓았을 수 있다: 읽은 뒤의 판에 대조
  cache = null;
  if (w.ok) base = w.stamp;
  return w;
}
/**
 * 백그라운드 전환·종료 직전에 부른다: 실패했던 저장이 있으면 다시 쓴다.
 * 영업 도중의 상태는 쓰지 않는다. 저장은 정산이 나올 때와 하루가 끝날 때 바로(동기) 쓰므로, 강제 종료에도 그날 시작이나 마감 후 화면은 남아 있다.
 */
export function flushSave(): WriteResult | null { return pending && session && !blocked && !stale ? persist() : null; }

/** 슬롯을 비운다 (기본은 지금 판의 슬롯). */
export function wipeSave(slot = session || activeSlot()): WriteResult | null {
  if (!slot) return null;
  const r = store.remove(slot);
  cache = null; recovered.delete(slot);
  if (slot === session && r.ok) { base = null; stale = false; } // 이 탭이 비웠다: 새 게임의 첫 저장이 부딪히지 않게
  return r;
}

/** 슬롯을 문자열로 내보낸다. */
export function exportSave(slot: number): ExportResult { return store.exportSlot(slot); }
/** 내보낸 문자열이 불러올 수 있는 것인지 본다 (쓰지 않는다). */
export function checkImport(text: string): ParseResult { return store.importText(text); }
/** 내보낸 문자열을 슬롯에 넣는다. */
export function importSave(slot: number, text: string): WriteResult {
  const r = store.importSlot(slot, text);
  cache = null; if (r.ok) recovered.delete(slot);
  if (r.ok && slot === session) { base = r.stamp; stale = false; }
  return r;
}
