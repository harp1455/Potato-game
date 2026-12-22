import type { GrowthSave, ShiftLen } from '../game/growth-types';

// 이관 단계의 느슨한 타입. 필드를 그때그때 붙이는 객체(하루 상태, 주문, 대화 상태, 입자)는 아직 모양을 적지 않았다.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Loose = any;

/** 정산을 마치고 저장해 둔 하루: 이어 하면 마감 후 화면에서 시작한다. */
export interface ClosingDay {
  /** 그날 (totalDay). 지금 날과 다르면 버린다. */
  day: number;
  partner: string | null;
  rider: string | null;
  grade: string;
  len: ShiftLen;
  /** 마감 후에 크루가 청한 약속. 아직 정하지 않았으면 없다. */
  request?: { id: string; type: string } | null;
}

/** 저장 데이터 (save/save.ts 의 newSave 가 만든다). v5 에서 더해진 성장 필드는 game/growth-types.ts 의 GrowthSave. */
export interface SaveData extends GrowthSave {
  v: number;
  name: string;
  week: number;
  day: number;
  /** 크루 id -> 호감도. */
  aff: Record<string, number>;
  /** 크루 id -> 같이 근무한 횟수. */
  count: Record<string, number>;
  /** 크루 id -> 본 긴 이야기 수. */
  seen: Record<string, number>;
  dates: Record<string, Loose>;
  flags: Record<string, Loose>;
  grades: string[];
  sales: number;
  total: number;
  stamina: number;
  /** 그 장면을 본 횟수 (장면 id 별). */
  daily: Record<string, number>;
  before: Record<string, number>;
  weekend: Record<string, number>;
  /** 정산은 끝났고 퇴근 후가 남은 날. 하루를 닫으면 null (narrative/vn.ts). */
  closing: ClosingDay | null;
  [key: string]: Loose;
}

/** 게임 상태: window.game.state 가 그대로 내보낸다 (재생 지문이 이 객체의 JSON 이다). */
export interface GameState {
  t: number;
  sceneT: number;
  score: number;
  gained: string;
  save: SaveData;
  /** 하루 영업 상태 (shop/day.ts 의 startDay). */
  d?: Loose;
  /** 대화 상태 (narrative/vn.ts 의 startVN). */
  vn?: Loose;
  [key: string]: Loose;
}

/** 장면 하나: 키 -> 행동 이름, 행동, 한 스텝, 그리기. */
export interface Scene {
  name?: string;
  keys: Record<string, string>;
  act(id: string): void;
  update(dt: number): void;
  draw(): void;
  [key: string]: Loose;
}
