// 시드 난수(mulberry32). 상태는 32비트 정수 하나이고, 같은 시드에서 같은 순서가 나온다.
// 게임의 무작위는 전부 이것을 거친다 (Math.random 을 쓰지 않는다).

/** 시드를 한 걸음 옮긴다. 돌려준 값이 다음 상태다. */
export function advanceSeed(seed: number): number {
  return (seed + 0x6D2B79F5) | 0;
}

/** 옮긴 뒤의 시드에서 0 이상 1 미만의 값을 얻는다. */
export function sampleSeed(seed: number): number {
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** 자기 상태를 가진 난수: next() 가 0 이상 1 미만, seed 는 지금 상태. */
export interface Rng {
  next(): number;
  seed: number;
}

/** 시드로 난수를 만든다. */
export function createRng(seed: number): Rng {
  const r: Rng = {
    seed,
    next() { r.seed = advanceSeed(r.seed); return sampleSeed(r.seed); },
  };
  return r;
}
