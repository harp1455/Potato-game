// 4단계 관계 엔진 테스트가 같이 쓰는 것: data/bonds.json + data/config.json 으로 만든 설정, 빈 v6 필드.
import { BONDS } from '../../../src/game/data';
import { bondCfgFrom, blankBondSave } from '../../../src/game/bond';
import type { BondCfg, BondSave } from '../../../src/game/bond';
import { tune } from './tune';

/** 게임의 크루 (data/bonds.json 의 split 순서). */
export const CREW6 = Object.keys(BONDS.split);
/** 라이더 (content/story.ts 의 rider: true). */
export const RIDERS6 = ['daeheon', 'taebeom'];

/** 설정. over 로 조정값 몇 개를 바꾼다 (의존성 주입). */
export function cfgOf(crew: readonly string[] = CREW6, over: Partial<Record<string, number>> = {}): BondCfg {
  return bondCfgFrom(BONDS, { ...(tune as unknown as Record<string, number>), ...over } as Record<string, number>, crew, RIDERS6.filter(r => crew.includes(r)));
}

/** 관계 엔진만의 빈 저장 (aff, seen, flags + v6 필드). */
export function bsaveOf(aff: Record<string, number> = {}, cfg: BondCfg = cfgOf()): BondSave {
  const a: Record<string, number> = {}, seen: Record<string, number> = {};
  for (const c of cfg.crewIds) { a[c] = aff[c] || 0; seen[c] = 0; }
  return { aff: a, seen, flags: {}, ...blankBondSave(a, cfg) };
}
