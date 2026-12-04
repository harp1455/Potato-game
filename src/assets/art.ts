// 그림 목록: assets/ (저장소에 있는 것)와 assets-private/ (받은 일러스트: 저장소에 없다)를 빌드할 때 읽는다.
// assets-private/ 가 없거나 공개 빌드면 코드로 그린 임시 그림과 assets/bg 의 기본 배경으로 돈다. 그림이 있고 없고는 게임 상태에 닿지 않는다.
import type { Loose } from '../core/types';

const publicBg = import.meta.glob('../../assets/bg/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
// 공개 빌드(npm run build:public, 또는 GB_PUBLIC=1)에서는 __GB_PRIVATE__ 가 false 라 아래 두 목록이 빈 객체가 되고, 받은 그림은 번들에 들어가지 않는다.
// 여기서 정해지는 것은 주소뿐이다 (eager 는 주소 문자열만 만든다). 그림을 받아 푸는 것은 assets/images.ts 가 필요할 때 한다.
const privateFiles = __GB_PRIVATE__ ? import.meta.glob('../../assets-private/{crew,chibi,bg}/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string> : {};
const privateList = __GB_PRIVATE__ ? import.meta.glob('../../assets-private/art.json', { eager: true, import: 'default' }) as Record<string, Loose> : {};
const list: Loose = Object.values(privateList)[0] || {};
const PRIVATE = '../../assets-private/';
/** art.json 의 경로('crew/x.webp')를 빌드된 주소로. 파일이 없으면 뺀다. */
function urls(map: Record<string, string> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k in map || {}) { const u = privateFiles[PRIVATE + map![k]]; if (u) out[k] = u; }
  return out;
}
const baseName = (path: string): string => path.slice(path.lastIndexOf('/') + 1).replace(/\.webp$/, '');
const bg: Record<string, string> = {};
for (const p in publicBg) bg[baseName(p)] = publicBg[p];
for (const p in privateFiles) if (p.startsWith(PRIVATE + 'bg/')) bg[baseName(p)] = privateFiles[p]; // 받은 배경이 같은 이름의 기본 배경을 덮는다
const crew: Record<string, Record<string, string>> = { seongdo: {}, minjun: {}, gwangsik: {}, gwancheol: {}, daeheon: {}, taebeom: {} };
for (const id in list.crew || {}) crew[id] = urls(list.crew[id]);

/**
 * 스탠딩, 치비, 배경, CG 의 주소.
 * crew: 크루 id -> 표정 -> 주소. 표정 키는 neutral, smile, shy, surprised, flustered, happy, work, annoyed, angry, tears, scorn. 없는 표정은 가까운 표정이나 neutral 로 대신한다.
 * face: 배경을 지운 스탠딩의 얼굴 위치 [가운데 x, 가운데 y, 크기] (0~1). 작은 칸에서 얼굴을 당겨 보여 준다.
 * img: 음식, 재료, 손님 그림(이름 -> 주소). 비어 있으면 게임이 그린 그림을 쓴다.
 * bgAlias: 아직 그림이 없는 장소는 비슷한 배경을 빌려 쓴다 (bg 에 그 장소의 그림이 있으면 그 그림이 쓰인다).
 * cg: 이벤트 id -> 주소. 있으면 그 이벤트 동안 스탠딩 자리에 표시된다.
 */
export const ART: {
  crew: Record<string, Record<string, string>>;
  face: Record<string, Record<string, number[]>>;
  chibi: Record<string, string>;
  img: Record<string, string>;
  bg: Record<string, string>;
  bgAlias: Record<string, string>;
  cg: Record<string, string>;
} = {
  crew,
  face: list.face || {},
  chibi: urls(list.chibi),
  img: {},
  bg,
  bgAlias: { river: 'street', rooftop: 'street', car: 'street', park: 'street', cinema: 'bar' },
  cg: {},
};
