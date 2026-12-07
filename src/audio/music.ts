// 배경음의 곡 목록과 장면별 선곡. 곡 파일(assets/music/)이 있으면 그 파일을 틀고, 없으면 아래 악보를 합성해 튼다.
// 브라우저 API 를 쓰지 않는 자료와 계산만 있다(단위 테스트가 읽는다). 소리를 내는 일은 bgm.ts.

/** 배경음의 종류: 시작 화면, 튜토리얼, 영업(평소), 영업(피크타임), 대화. */
export type Track = 'title' | 'tutor' | 'shop' | 'peak' | 'talk';

/** 곡 파일 하나의 출처. credit 은 설정 화면의 출처 한 줄. */
export interface MusicFile { file: string; title: string; artist: string; url: string; licence: string; credit: string }

/**
 * 받은 곡 (assets-private/music/, 저장소에 없다): OpenTracks(구 DOVA-SYNDROME)에서 사용자가 고른 곡. 사람이 작곡한 곡만 올라오는 곳이다
 * (작곡가 참가 규약이 AI 생성 곡을 금지). 곡 파일을 그대로 공개 저장소에 올리면 재배포가 되므로 받은 그림처럼 비공개 폴더에 둔다.
 * 게임에 넣을 때의 조건(2026-12-01 부터): 이용약관에 음원 추출·게임 밖 사용 금지를 적고 지키게 한다 → 설정 화면의 MUSIC_TERMS.
 */
export const MUSIC_PRIVATE: Record<Track, MusicFile> = {
  title: { file: 'title.mp3', title: 'ステラと塔の物語', artist: 'しゃろう', url: 'https://opentracks.com/bgm/detail/11827', licence: 'OpenTracks', credit: '"ステラと塔の物語" しゃろう' },
  tutor: { file: 'tutor.mp3', title: 'ほんわかぷっぷー', artist: 'もっぴーさうんど', url: 'https://opentracks.com/bgm/detail/1854', licence: 'OpenTracks', credit: '"ほんわかぷっぷー" もっぴーさうんど' },
  shop: { file: 'shop.mp3', title: 'Night trip', artist: 'Make a field Music', url: 'https://opentracks.com/bgm/detail/16392', licence: 'OpenTracks', credit: '"Night trip" Make a field Music' },
  peak: { file: 'peak.mp3', title: 'Dustbound Drive', artist: 'G-MIYA', url: 'https://opentracks.com/bgm/detail/23573', licence: 'OpenTracks', credit: '"Dustbound Drive" G-MIYA' },
  talk: { file: 'talk.mp3', title: 'サンタは中央線でやってくる', artist: 'しゃろう', url: 'https://opentracks.com/bgm/detail/13742', licence: 'OpenTracks', credit: '"サンタは中央線でやってくる" しゃろう' },
};

/**
 * 공개 곡 (assets/music/, 저장소에 있다): 받은 곡이 없는 빌드(공개 빌드, CI)에서 튼다. Kevin MacLeod 의 incompetech.com 곡, CC BY 4.0.
 * 사람이 작곡했다 (본인 글 "The AI elephant in the room", 2025-07). 튜토리얼 곡은 없어서 영업 곡을 쓴다.
 */
export const MUSIC: Record<Exclude<Track, 'tutor'>, MusicFile> = {
  title: { file: 'title.mp3', title: 'Carefree', artist: 'Kevin MacLeod', url: 'https://incompetech.com', licence: 'CC BY 4.0', credit: '"Carefree" Kevin MacLeod (incompetech.com)' },
  shop: { file: 'shop.mp3', title: 'Bossa Antigua', artist: 'Kevin MacLeod', url: 'https://incompetech.com', licence: 'CC BY 4.0', credit: '"Bossa Antigua" Kevin MacLeod (incompetech.com)' },
  peak: { file: 'peak.mp3', title: 'Hep Cats', artist: 'Kevin MacLeod', url: 'https://incompetech.com', licence: 'CC BY 4.0', credit: '"Hep Cats" Kevin MacLeod (incompetech.com)' },
  talk: { file: 'talk.mp3', title: 'Easy Lemon', artist: 'Kevin MacLeod', url: 'https://incompetech.com', licence: 'CC BY 4.0', credit: '"Easy Lemon" Kevin MacLeod (incompetech.com)' },
};
/** 받은 곡이 없을 때 그 칸에 쓸 공개 곡의 칸. */
export function publicSlot(t: Track): Exclude<Track, 'tutor'> { return t === 'tutor' ? 'shop' : t; }

/** OpenTracks 곡을 넣은 빌드의 이용약관 문구 (설정 화면 맨 아래). */
export const MUSIC_TERMS = [
  '배경음: OpenTracks (opentracks.com)',
  '이 게임의 음악 파일을 추출하거나 게임 밖에서',
  '사용·재배포하는 것을 금지합니다.',
];

/**
 * 출처 표시 줄. src(t) = 그 칸이 지금 트는 곡 (없으면 null). 같은 곡은 한 번만 적는다.
 * 받은 곡(OpenTracks)이 하나라도 있으면 이용약관 문구를, CC BY 곡이 있으면 라이선스 줄을 붙인다.
 */
export function musicCredit(src: (t: Track) => MusicFile | null): string[] {
  const out: string[] = [], used: MusicFile[] = [];
  for (const t of ['title', 'tutor', 'shop', 'peak', 'talk'] as Track[]) { const m = src(t); if (m && !used.includes(m)) { used.push(m); out.push(m.credit); } }
  if (used.some(m => m.licence === 'CC BY 4.0')) out.push('Licensed under Creative Commons: By Attribution 4.0 License');
  if (used.some(m => m.licence === 'OpenTracks')) out.push(...MUSIC_TERMS);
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
  // 튜토리얼(곡 파일이 없을 때): 영업과 같은 진행을 조금 느리게
  tutor: { bpm: 84, chords: [[53, 57, 60, 65], [53, 57, 60, 65], [50, 57, 60, 65], [50, 57, 60, 65], [58, 62, 65, 69], [58, 62, 65, 69], [48, 55, 60, 64], [48, 55, 60, 64]], pad: 0.04,
    top: [[0, 0], [1, 1], [2, 3], [3, 1]], topVol: 0.03, topLen: 0.4 },
  // 대화: 가장 느리고 성긴 네 마디. 마디 첫 박에만 높은 음 하나
  talk: { bpm: 60, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], pad: 0.045, top: [[0, 3]], topVol: 0.03, topLen: 1.8 },
};

/** MIDI 음 번호의 주파수 (Hz). */
export function midiHz(m: number): number { return 440 * Math.pow(2, (m - 69) / 12); }
/** 루프의 길이 (초). */
export function loopSeconds(spec: LoopSpec): number { return spec.chords.length * 4 * 60 / spec.bpm; }
/** 루프의 길이 (샘플 수): 정수로 맞춘다. 이 길이로 잘라야 이음매가 맞는다. */
export function loopFrames(spec: LoopSpec, sampleRate: number): number { return Math.round(loopSeconds(spec) * sampleRate); }

/** 장면에 맞는 배경음. peak = 영업 중 피크타임인가, tutorial = 첫날 가르치는 영업이나 연습인가. null = 소리 없음, undefined = 지금 것을 그대로 둔다(설정 화면). */
export function trackFor(scene: string, peak = false, tutorial = false): Track | null | undefined {
  if (scene === 'settings') return undefined;
  if (scene === 'title') return 'title';
  if (scene === 'play' || scene === 'pause') return peak ? 'peak' : tutorial ? 'tutor' : 'shop';
  if (scene === 'tutor') return 'tutor';
  if (scene === 'figures') return null;
  return 'talk';
}
