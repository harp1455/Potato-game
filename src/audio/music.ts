// 배경음의 악보: 음원 파일이 없어서 합성으로 만든다. 조용한 화음 진행 몇 마디가 끝없이 돈다.
// 브라우저 API 를 쓰지 않는 자료와 계산만 있다(단위 테스트가 읽는다). 소리를 만드는 일은 bgm.ts.

/** 배경음의 종류: 시작 화면, 영업, 대화. */
export type Track = 'title' | 'shop' | 'talk';

/** 루프 하나의 악보. 한 마디는 네 박. */
export interface LoopSpec {
  bpm: number;
  /** 마디마다의 화음 (MIDI 음 번호, 낮은 음부터). */
  chords: number[][];
  /** 화음을 받치는 음 하나의 세기. */
  pad: number;
  /** 화음 위에 얹는 짧은 음: 한 마디 안의 [박 위치, 화음에서 몇 번째 음]. 한 옥타브 위로 낸다. */
  top: [number, number][];
  /** 얹는 음의 세기와 길이(초). */
  topVol: number;
  topLen: number;
}

/** 루프들. 세기는 전부 낮게 잡는다: 배경음 버스에서 한 번 더 줄어든다. */
export const LOOPS: Record<Track, LoopSpec> = {
  // 시작 화면: 느린 네 마디 (C 장조)
  title: { bpm: 66, chords: [[48, 55, 64, 71], [45, 55, 60, 64], [53, 57, 60, 64], [55, 59, 62, 64]], pad: 0.05, top: [[0, 3], [2, 2]], topVol: 0.035, topLen: 1.4 },
  // 영업: 조금 빠른 여덟 마디 (F 장조), 화음 음을 여덟분음표로 가볍게 오르내린다
  shop: { bpm: 92, chords: [[53, 57, 60, 65], [53, 57, 60, 65], [50, 57, 60, 65], [50, 57, 60, 65], [58, 62, 65, 69], [58, 62, 65, 69], [48, 55, 60, 64], [48, 55, 60, 64]], pad: 0.04,
    top: [[0, 0], [0.5, 2], [1, 1], [1.5, 2], [2, 3], [2.5, 2], [3, 1], [3.5, 2]], topVol: 0.03, topLen: 0.32 },
  // 대화: 가장 느리고 성긴 네 마디. 마디 첫 박에만 높은 음 하나
  talk: { bpm: 60, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], pad: 0.045, top: [[0, 3]], topVol: 0.03, topLen: 1.8 },
};

/** MIDI 음 번호의 주파수 (Hz). */
export function midiHz(m: number): number { return 440 * Math.pow(2, (m - 69) / 12); }
/** 루프의 길이 (초). */
export function loopSeconds(spec: LoopSpec): number { return spec.chords.length * 4 * 60 / spec.bpm; }
/** 루프의 길이 (샘플 수): 정수로 맞춘다. 이 길이로 잘라야 이음매가 맞는다. */
export function loopFrames(spec: LoopSpec, sampleRate: number): number { return Math.round(loopSeconds(spec) * sampleRate); }

/** 장면에 맞는 배경음. null = 소리 없음, undefined = 지금 것을 그대로 둔다(설정 화면). */
export function trackFor(scene: string): Track | null | undefined {
  if (scene === 'settings') return undefined;
  if (scene === 'title') return 'title';
  if (scene === 'play' || scene === 'pause' || scene === 'tutor') return 'shop';
  if (scene === 'figures') return null;
  return 'talk';
}
