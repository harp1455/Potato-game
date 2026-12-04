// 시드 난수: 게임의 모든 무작위는 rng() 만 읽는다 (Math.random 을 쓰지 않는다)
import { G } from './globals';
import { advanceSeed, sampleSeed } from '../game/rng';
/** 게임의 난수: G.seed 를 한 걸음 옮기고 0 이상 1 미만을 돌려준다 (셈은 game/rng.ts 의 mulberry32). */
export function rng() { // mulberry32; every gameplay random call reads this, never Math.random
  G.seed = advanceSeed(G.seed);
  return sampleSeed(G.seed);
}
