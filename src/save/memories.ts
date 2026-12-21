// 추억 해금 기록: 게임 쪽 창구. 규칙은 game/memory.ts, 여기는 localStorage 와 STORY 를 잇는다.
// 슬롯과 따로 기기 전체에 남는다(golden-bun/memories). G.state 에 넣지 않는다: 재생 지문과 무관하다.
import { STORY } from '../content/index';
import type { Loose } from '../core/types';
import type { StorageLike } from './store';
import { CREW_IDS } from '../relationship/rel';
import { MEMORY_KEY, catalogFor, catalogTogether, createMemoryStore, keysForScene, keysFromSave } from '../game/memory';
import type { MemSave, MemSection, MemStory } from '../game/memory';

function browserStorage(): StorageLike | null {
  try { const s = window.localStorage; s.getItem(MEMORY_KEY); return s; } catch (e) { return null; }
}
const store = createMemoryStore({ storage: browserStorage() });
store.load();
addEventListener('storage', e => { if (e.key === null || e.key === MEMORY_KEY) store.load(); }); // 다른 탭에서 본 장면

let cats: { crew: Record<string, MemSection[]>; together: MemSection[] } | null = null;
/** 추억 목록 (크루별, 함께). 대본은 바뀌지 않으므로 한 번 만든다. */
export function memCatalog(): { crew: Record<string, MemSection[]>; together: MemSection[] } {
  if (!cats) {
    const S = STORY as unknown as MemStory, crew: Record<string, MemSection[]> = {};
    for (const c of CREW_IDS) crew[c] = catalogFor(S, c);
    cats = { crew, together: catalogTogether(S) };
  }
  return cats;
}
/** 장면이 끝났다: 기기 기록에 남긴다. 다시보기 중에는 부르지 않는다. */
export function noteScene(id: string, owner: string | null): void { store.add(keysForScene(id, owner)); }
/** 슬롯 저장에서 본 장면을 기록에 합친다 (이어 하기, 추억 화면을 열 때). 저장은 읽기만 한다. */
export function absorbSave(sv: Loose): void { if (sv) store.add(keysFromSave(sv as MemSave, CREW_IDS, STORY as unknown as MemStory)); }
/** 그 열쇠가 열렸는가 (실제로 본 장면). */
export function memHas(k: string): boolean { return store.has(k); }
/**
 * 정식 출시 전 검수 모드: 안 본 장면도 추억에서 열어 다시 볼 수 있다. 출시할 때 MEM_REVIEW_DEFAULT 를 false 로 바꾼다.
 * 해금 기록(본 수)은 그대로 실제 본 장면만 센다.
 */
export const MEM_REVIEW_DEFAULT = false;
let review = MEM_REVIEW_DEFAULT;
/** 검수 모드인가. */
export function memReview(): boolean { return review; }
/** 검수 모드를 켜고 끈다 (점검용 창구: 잠긴 칸을 시험할 때). */
export function memSetReview(on: boolean): void { review = on; }
/** 칸을 열어 다시 볼 수 있는가: 본 장면이거나 검수 모드. */
export function memOpen(k: string): boolean { return review || store.has(k); }
/** 기록이 이 기기에 남는가. */
export function memPersist(): boolean { return store.persistent(); }
/** 기록을 지운다 (점검용 창구에서만). */
export function memClear(): void { store.clear(); }
/** 지금 열쇠 수 (점검용). */
export function memSize(): number { return store.size(); }
