// 미리 받기: 다음에 보일 그림을 장면이 바뀌기 전에 받아 둔다.
// 게임 상태(G.state)를 읽기만 한다. 무엇을 언제 받았는지는 상태에 남지 않으므로 같은 시드 재생과 무관하다.
import { STORY } from '../content/index';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { ART } from './art';
import { prefetch } from './images';

const FACE_ALIAS: Record<string, string> = { surprised: 'flustered', flustered: 'surprised', happy: 'smile', work: 'neutral', annoyed: 'angry', angry: 'annoyed', tears: 'shy', scorn: 'annoyed' }; // render/widgets.ts 의 artKey 와 같은 규칙
const facePath = (id: string, f: string): string | undefined => { const a = ART.crew[id] || {}; return a[f] || a[FACE_ALIAS[f]] || a.neutral; };
const bgPath = (loc: string): string | undefined => ART.bg[loc] || ART.bg[ART.bgAlias[loc]];
const list: (string | undefined)[] = [];

/** 그 크루의 표정 전부와 치비를 미리 받는다. 예: prefetchCrew('minjun') */
export function prefetchCrew(id: string): void {
  list.length = 0;
  for (const k in ART.crew[id] || {}) list.push(ART.crew[id][k]);
  list.push(ART.chibi[id]);
  prefetch(list);
}
/** 대화 하나에 나올 배경, CG, 화자들의 표정을 미리 받는다 (선택지 뒤의 갈래까지). v = G.state.vn */
export function prefetchVN(v: Loose): void {
  list.length = 0;
  list.push(bgPath(v.loc), v.id && ART.cg[v.id]);
  const walk = (nodes: Loose[]) => {
    for (const n of nodes || []) {
      if (n.s) list.push(facePath(n.s, n.f || 'neutral'));
      if (n.c) for (const o of n.c) walk(o.then);
    }
  };
  walk(v.nodes);
  prefetch(list);
}
/** 시작 화면이 뜬 뒤 한가할 때: 파트너를 고르는 화면에 나오는 얼굴(기본 표정)과 치비. */
export function prefetchLobby(): void {
  list.length = 0;
  for (const id in ART.crew) list.push(ART.crew[id].neutral, ART.chibi[id]);
  for (const loc in ART.bg) list.push(ART.bg[loc]); // 배경은 작다(장마다 30~110KB): 처음 대화 전에 전부 받아 둔다
  prefetch(list);
}

let seenVN: Loose = null, seenDay: Loose; // seenDay 의 처음 값은 부팅 때 reset() 이 만든 자리 채움용 근무: 그것으로는 받지 않는다
/**
 * 스텝마다 부른다: 새 대화가 시작됐거나 새 근무가 시작됐으면 그때 쓸 그림을 받기 시작한다.
 * 근무: 고른 파트너의 표정 전부, 배달 기사의 치비, 그 파트너와 다음에 볼 이야기의 배경.
 */
export function watchPrefetch(): void {
  const st = G.state, v = st.vn, d = st.d;
  if (seenDay === undefined) seenDay = d || null;
  if (v && v !== seenVN) { seenVN = v; prefetchVN(v); }
  if (d && d !== seenDay) {
    seenDay = d; prefetchCrew(d.partner);
    const next = (STORY.events[d.partner] || [])[st.save.seen[d.partner] || 0];
    list.length = 0; list.push(ART.chibi[d.rider], next && bgPath(next.loc), bgPath('crewroom')); prefetch(list);
  }
}
