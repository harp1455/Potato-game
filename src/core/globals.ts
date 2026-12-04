// 여러 모듈이 다시 대입하는 값. 프로토타입에서는 전역 let 이었다: 가져온 이름에는 대입할 수 없어서 한 객체의 필드로 모았다.
import type { GameState, Loose } from './types';

/** 여러 모듈이 읽고 쓰는 상태. */
export const G: {
  /** 지금 장면의 이름 (scenes 의 키). */
  scene: string;
  /** 게임 상태. reset() 이 새로 만든다. */
  state: GameState;
  /** 시드 난수의 현재 값 (core/rng.ts). */
  seed: number;
  /** 마지막으로 그린 화면의 탭 영역. 그릴 때마다 다시 채운다. */
  zones: Loose[];
  /** 탭 영역의 자리: id -> [x, y, w, h]. */
  zoneRects: Record<string, number[]>;
  /** 이번 주 시즌 메뉴 (그림도 이 값을 본다). */
  curSeason: Loose;
  /** 전용 폰트가 준비되면 굵기를 따로 주지 않는다 (한 가지 굵기의 폰트). */
  JUA: boolean;
  /** 지금 그리는 그림의 배율. 작게 그려도 가는 테두리가 사라지지 않게 굵기를 맞춘다. */
  figS: number;
} = {
  scene: undefined as unknown as string,
  state: undefined as unknown as GameState,
  seed: undefined as unknown as number,
  zones: [],
  zoneRects: {},
  curSeason: null,
  JUA: false,
  figS: 1,
};
