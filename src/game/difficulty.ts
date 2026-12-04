// 난이도: 그날의 조정값에 배율을 입힌다 (설계 3.9, 4.5). 보통은 받은 값이 그대로 나온다.
import type { DifficultyData, DifficultyDef, DifficultyId } from './growth-types';

/** 난이도 정의를 찾는다. 모르는 id 면 기본 난이도. */
export function difficultyOf(id: string, data: DifficultyData): DifficultyDef {
  return data.levels[id as DifficultyId] || data.levels[data.default];
}

/** 쓸 수 있는 난이도 id 인가. */
export function isDifficulty(id: unknown, data: DifficultyData): id is DifficultyId {
  return typeof id === 'string' && data.order.includes(id as DifficultyId);
}

const SPAWN = ['spawnCalm', 'spawnPeak'], PATIENCE = ['patienceCalm', 'patiencePeak', 'patienceMin'], CONE = ['coneSpeed', 'coneSpeedCap'];
const CHANCE: [string, 'deliveryMul' | 'customMul'][] = [['deliveryRate', 'deliveryMul'], ['customChance', 'customMul']];

/**
 * 난이도를 입힌 조정값. 보통(배율 1, 문턱 변화 0)이면 받은 것과 값이 전부 같다. 받은 객체는 고치지 않는다.
 * 배율이 1 인 칸은 건드리지 않으므로 상한(gradeCap, chanceCap)도 난이도가 실제로 바꾼 값에만 걸린다.
 */
export function applyDifficulty<T extends Record<string, number>>(tune: T, d: DifficultyDef, data: DifficultyData): T {
  const out: Record<string, number> = { ...tune };
  const mul = (keys: readonly string[], m: number) => { if (m !== 1) for (const k of keys) if (k in out) out[k] = out[k] * m; };
  mul(SPAWN, d.spawnMul); mul(PATIENCE, d.patienceMul); mul(data.complexKeys, d.complexMul); mul(CONE, d.coneSpeedMul);
  for (const [k, m] of CHANCE) if (d[m] !== 1 && k in out) out[k] = Math.min(data.chanceCap[k] ?? 1, out[k] * d[m]);
  if (d.gradeShift !== 0) for (const k of Object.keys(data.gradeCap)) if (k in out) out[k] = Math.min(data.gradeCap[k], out[k] + d.gradeShift);
  return out as T;
}
