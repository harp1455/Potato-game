// 추억의 다시보기: 본 장면을 읽기 전용으로 다시 튼다.
// 대사 · 선택지는 실제 대화 엔진(startVN)으로 그대로 보여 주되, 그동안 G.state.save 를 사본(모래상자)으로 바꿔 두고 끝나면 원래 객체를 되돌린다.
// 그래서 호감도 · 축 · 표시 · 기억(flagAt, seenAt) · 본 횟수 어느 것도 원래 저장에 닿지 않는다. 저장 쓰기는 그동안 막고(save.ts blockPersist),
// 해금 기록도 남기지 않는다(vnlog.ts REPLAY). 되돌리는 것: 저장 객체, 대화 상태(vn), 장면 이름, 상태 시간(t).
import { STORY } from '../content/index';
import type { Loose, SaveData } from '../core/types';
import { G } from '../core/globals';
import { blockPersist } from '../save/save';
import { startVN } from './vn';
import { castOfEns, findScene } from './arc';
import { REPLAY } from './vnlog';
import type { MemEntry } from '../game/memory';

/** 다시보기 동안 치워 둔 것. */
const kept: { save: SaveData | null; vn: Loose; t: number; back: string; done: (() => void) | null } = { save: null, vn: null, t: 0, back: 'memories', done: null };

/** 다시보기에 쓸 저장의 사본. JSON 으로 깊게 복사한다 (저장은 JSON 으로 쓰고 읽는 값뿐이다). */
export function sandboxOf(sv: SaveData): SaveData { return JSON.parse(JSON.stringify(sv)) as SaveData; }

/** 칸 하나의 장면 객체 (다시 틀 모양). 없으면 null. */
export function sceneFor(e: MemEntry): Loose | null {
  const S: Loose = STORY;
  if (e.kind === 'story' && e.owner) { const ev = (S.events[e.owner] || [])[e.n - 1]; return ev ? { id: ev.id, loc: ev.loc, place: ev.place, nodes: ev.nodes, bonus: ev.bonus } : null; }
  if (e.kind === 'moment' && e.owner) {
    if (e.date) { const d = S.dates[e.owner] && S.dates[e.owner][e.date]; return d ? { id: e.key, loc: d.loc, place: d.place, nodes: d.nodes } : null; }
    for (const k of ['daily', 'before', 'weekend']) { const f = (S[k][e.owner] || []).find((x: Loose) => x.id === e.key); if (f) return f; }
    return null;
  }
  if (e.kind === 'inc' && e.owner) {
    const id = e.key.slice(4, e.key.indexOf('@')), inc = S.incidents && S.incidents[id], nodes = inc && inc.scene && inc.scene[e.owner];
    return Array.isArray(nodes) ? { id: 'inc_' + id, loc: e.loc || 'crewroom', place: (S.growthUi && S.growthUi.payday && S.growthUi.payday.promoPlace) || '', nodes } : null;
  }
  const f = findScene(e.key);
  if (!f) return null;
  if (e.kind === 'ens') return { ...f, cast: Array.isArray(f.cast) ? f.cast : castOfEns(f, []) };
  return f;
}

/**
 * 다시보기를 시작한다. base = 사본의 바탕이 될 저장 (게임 중이면 지금 판, 시작 화면이면 이어 할 판이나 빈 판). back = 끝나면 돌아갈 장면.
 * done 은 끝난 뒤(원래 저장을 되돌린 뒤) 한 번 부른다. 장면을 찾지 못하면 false.
 */
export function startReplay(e: MemEntry, base: SaveData, back: string, done?: () => void): boolean {
  const found = sceneFor(e);
  if (!found || REPLAY.on) return false;
  // 평가 A 이상일 때 붙던 덧장면(bonus)도 같이 튼다: 다시보기는 그 장면의 전부를 보여 준다
  const ev = Array.isArray(found.bonus) && found.bonus.length ? { ...found, nodes: found.nodes.concat(found.bonus) } : found;
  kept.save = G.state.save; kept.vn = G.state.vn; kept.t = G.state.t; kept.back = back; kept.done = done || null;
  G.state.save = sandboxOf(base);
  if (ev.gate === 'ans' && e.owner) { // 답 장면: 답하기 전의 사이로 되돌린 사본에서 튼다 (지금 연인이어도 받기·보류·친구를 다 고를 수 있게)
    const sb = G.state.save as Loose;
    if (sb.route) sb.route[e.owner] = 'none';
    if (sb.partner === e.owner) { sb.partner = null; sb.partnerSince = null; }
  }
  REPLAY.on = true; blockPersist(true);
  startVN(ev, e.owner, endReplay);
  return true;
}
/** 다시보기를 끝낸다 (장면이 끝났을 때, 나가기, 뒤로 가기). 원래 저장 객체와 대화 상태를 그대로 되돌린다. */
export function endReplay(): void {
  if (!REPLAY.on) return;
  G.state.save = kept.save!; G.state.vn = kept.vn; G.state.t = kept.t;
  kept.save = null; kept.vn = null;
  REPLAY.on = false; blockPersist(false);
  G.scene = kept.back;
  const f = kept.done; kept.done = null;
  if (f) f();
}
