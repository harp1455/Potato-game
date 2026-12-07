// 배경음의 곡 목록과 장면별 선곡. 곡 파일(assets/music/)이 있으면 그 파일을 틀고, 없으면 아래 악보를 합성해 튼다.
// 브라우저 API 를 쓰지 않는 자료와 계산만 있다(단위 테스트가 읽는다). 소리를 내는 일은 bgm.ts.

/** 배경음의 종류: 시작 화면, 영업(평소), 영업(피크타임), 대화. */
export type Track = 'title' | 'shop' | 'peak' | 'talk';

/** 곡 파일 하나의 출처. 파일은 assets/music/<file>, 출처는 assets/provenance.yaml 에도 적는다. */
export interface MusicFile { file: string; title: string; artist: string; url: string; licence: string }

/**
 * 곡 파일. 사람이 만든 곡만 쓴다(AI 생성 곡은 쓰지 않는다): Kevin MacLeod 의 incompetech.com 곡은 사람이 작곡했고
 * (본인 글 "The AI elephant in the room", 2025-07: AI 로 만든 곡은 incompetech 에 올리지 않는다), CC BY 4.0 이라
 * 출처를 밝히면 게임에 넣어 배포할 수 있다. 출처 표시는 설정 화면 맨 아래(MUSIC_CREDIT)에 있다.
 */
export const MUSIC: Record<Track, MusicFile> = {
  title: { file: 'title.mp3', title: 'Carefree', artist: 'Kevin MacLeod', url: 'https://incompetech.com', licence: 'CC BY 4.0' },
  shop: { file: 'shop.mp3', title: 'Bossa Antigua', artist: 'Kevin MacLeod', url: 'https://incompetech.com', licence: 'CC BY 4.0' },
  peak: { file: 'peak.mp3', title: 'Hep Cats', artist: 'Kevin MacLeod', url: 'https://incompetech.com', licence: 'CC BY 4.0' },
  talk: { file: 'talk.mp3', title: 'Easy Lemon', artist: 'Kevin MacLeod', url: 'https://incompetech.com', licence: 'CC BY 4.0' },
};

/** 출처 표시 줄: 곡 제목, 만든 사람, 라이선스. 있는 곡 파일만(has) 적는다. */
export function musicCredit(has: (t: Track) => boolean): string[] {
  const out: string[] = [];
  for (const t of Object.keys(MUSIC) as Track[]) if (has(t)) { const m = MUSIC[t]; out.push(`"${m.title}" Kevin MacLeod (incompetech.com)`); }
  if (out.length) out.push('Licensed under Creative Commons: By Attribution 4.0 License');
  return out;
}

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
  // 피크타임(곡 파일이 없을 때): 영업과 같은 진행을 더 빠르게, 십육분음표 느낌으로 촘촘하게
  peak: { bpm: 120, chords: [[53, 57, 60, 65], [53, 57, 60, 65], [50, 57, 60, 65], [50, 57, 60, 65], [58, 62, 65, 69], [58, 62, 65, 69], [48, 55, 60, 64], [48, 55, 60, 64]], pad: 0.035,
    top: [[0, 0], [0.5, 2], [1, 1], [1.5, 3], [2, 2], [2.5, 3], [3, 1], [3.5, 2]], topVol: 0.03, topLen: 0.22 },
  // 대화: 가장 느리고 성긴 네 마디. 마디 첫 박에만 높은 음 하나
  talk: { bpm: 60, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], pad: 0.045, top: [[0, 3]], topVol: 0.03, topLen: 1.8 },
};

/** MIDI 음 번호의 주파수 (Hz). */
export function midiHz(m: number): number { return 440 * Math.pow(2, (m - 69) / 12); }
/** 루프의 길이 (초). */
export function loopSeconds(spec: LoopSpec): number { return spec.chords.length * 4 * 60 / spec.bpm; }
/** 루프의 길이 (샘플 수): 정수로 맞춘다. 이 길이로 잘라야 이음매가 맞는다. */
export function loopFrames(spec: LoopSpec, sampleRate: number): number { return Math.round(loopSeconds(spec) * sampleRate); }

/** 장면에 맞는 배경음. peak = 영업 중 피크타임인가. null = 소리 없음, undefined = 지금 것을 그대로 둔다(설정 화면). */
export function trackFor(scene: string, peak = false): Track | null | undefined {
  if (scene === 'settings') return undefined;
  if (scene === 'title') return 'title';
  if (scene === 'play' || scene === 'pause') return peak ? 'peak' : 'shop';
  if (scene === 'tutor') return 'shop';
  if (scene === 'figures') return null;
  return 'talk';
}
