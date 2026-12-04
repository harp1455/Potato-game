// 테스트가 쓰는 조정값: data/config.json 의 value 들 (게임의 tune 과 같은 값). 테스트는 숫자를 적지 않고 여기서 읽는다.
import config from '../../../data/config.json';
import type { Tune } from '../../../src/game/tune';

type Entry = { value: number };
const entries = Object.entries(config as Record<string, unknown>).filter((e): e is [string, Entry] => typeof e[1] === 'object' && e[1] !== null && 'value' in e[1]);

/** data/config.json 의 지금 값. */
export const tune = Object.fromEntries(entries.map(([k, v]) => [k, v.value])) as unknown as Tune & Record<string, number>;

/** 값 몇 개만 바꾼 조정값 (의존성 주입: 규칙은 받은 값만 읽는다). */
export function tuneWith(over: Partial<Tune>): Tune {
  return { ...tune, ...over };
}
