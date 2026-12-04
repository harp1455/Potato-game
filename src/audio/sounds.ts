// 효과음의 악보: 오실레이터로 내는 짧은 음들. 브라우저 API 를 쓰지 않는 자료와 계산만 있다(단위 테스트가 읽는다).
// 소리는 전부 여기서 정한다: 장면 코드는 sfx.<이름>() 만 부른다(src/audio/sfx.ts).

/** 음 하나. */
export interface Note {
  /** 주파수 (Hz). */
  f: number;
  /** 끝날 때의 주파수: 있으면 그쪽으로 미끄러진다. */
  to?: number;
  /** 길이 (초). */
  d: number;
  /** 세기 0~1 (효과음 버스에 들어가는 값). */
  v: number;
  /** 시작을 늦추는 시간 (초). */
  at?: number;
  /** 파형. 기본은 triangle. */
  type?: OscillatorType;
}

/** 소리마다의 음들. 탭·확인·취소 같은 화면 조작음은 작게, 영업 중의 결과음은 조금 크게. */
export const SOUNDS = {
  /** 탭: 버튼, 기계 조작. */
  tap: [{ f: 520, d: 0.05, v: 0.18 }],
  /** 확인: 고르기, 다음으로. */
  confirm: [{ f: 600, d: 0.08, v: 0.22 }, { f: 900, d: 0.12, v: 0.2, at: 0.07 }],
  /** 취소: 뒤로, 닫기. */
  cancel: [{ f: 440, to: 300, d: 0.1, v: 0.18 }],
  /** 조리 완료: 패티, 튀김, 음료, 버거 완성. */
  ready: [{ f: 700, d: 0.09, v: 0.22 }, { f: 1050, d: 0.14, v: 0.18, at: 0.06 }],
  /** 제공 성공. */
  serve: [{ f: 880, d: 0.1, v: 0.26 }, { f: 1320, d: 0.16, v: 0.24, at: 0.08 }, { f: 1760, d: 0.2, v: 0.08, at: 0.16, type: 'sine' }],
  /** 제공 실패, 폐기, 손님이 떠남: 낮게 한 번 가라앉는다 (톱니파는 쓰지 않는다: 귀에 거슬린다). */
  bad: [{ f: 196, to: 120, d: 0.2, v: 0.26 }, { f: 98, d: 0.22, v: 0.16, type: 'sine' }],
  /** 피크 시작: 세 음이 올라간다. */
  peak: [{ f: 660, d: 0.14, v: 0.2 }, { f: 880, d: 0.14, v: 0.2, at: 0.12 }, { f: 1320, d: 0.28, v: 0.18, at: 0.24 }],
  /** 호감도 오름: 사인파 세 음. */
  love: [{ f: 659, d: 0.12, v: 0.18, type: 'sine' }, { f: 988, d: 0.16, v: 0.18, at: 0.09, type: 'sine' }, { f: 1319, d: 0.3, v: 0.14, at: 0.18, type: 'sine' }],
  /** 정산 도장: 낮게 찍히고 높은 음이 남는다. */
  stamp: [{ f: 180, to: 70, d: 0.16, v: 0.34, type: 'sine' }, { f: 880, d: 0.28, v: 0.16, at: 0.08 }],
  /** 슬라이더를 움직일 때의 짧은 확인음. */
  slide: [{ f: 660, d: 0.04, v: 0.14 }],
} satisfies Record<string, Note[]>;

/** 효과음의 이름. */
export type SoundName = keyof typeof SOUNDS;

/** 재료를 쌓는 소리: 쌓일수록 높아진다. */
export function dropNotes(k: number): Note[] {
  return [{ f: 300 + Math.max(0, Math.min(16, k)) * 60, d: 0.07, v: 0.22 }];
}

const BLIP: Record<string, number> = { minjun: 190, gwangsik: 150, gwancheol: 220, daeheon: 300, taebeom: 170, seongdo: 330 };
/** 대사 글자가 나올 때의 아주 작은 소리: 화자마다 높이가 다르다. vol 이 0 이면 내지 않는다(빈 배열). */
export function blipNotes(who: string, vol: number): Note[] {
  return vol > 0 ? [{ f: BLIP[who] || 260, d: 0.03, v: vol }] : [];
}

/** 음들이 다 끝나는 시각 (초). */
export function notesEnd(notes: Note[]): number {
  return notes.reduce((m, n) => Math.max(m, (n.at || 0) + n.d), 0);
}

/** 같은 소리를 지금 내도 되는가: 마지막으로 낸 뒤 gap 초가 지났어야 한다 (한 프레임에 겹쳐 터지지 않게). */
export function allowAt(last: number | undefined, now: number, gap: number): boolean {
  return last === undefined || now - last >= gap || now < last;
}
