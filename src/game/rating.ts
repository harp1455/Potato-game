// 근무 평가: 하루의 점수와 등급, 등급에 따른 호감도
import { clamp } from './math';

/** 평가에 쓰는 하루의 집계. */
export interface DayTally {
  /** 끝난 주문 수 (내보낸 것과 놓친 것). */
  n: number;
  /** 주문 품질의 합: 빨리 내면 1, 늦으면 slowQuality, 놓치면 0. */
  qsum: number;
  /** 폐기 횟수. */
  wastes: number;
  /** 완벽한 감자튀김과 콘의 수. */
  perfects: number;
  /** 파트너가 만든 완벽한 감자튀김과 콘의 수 (없으면 0). 가산점은 partnerPerfectMul 배만 받는다. */
  pperfects?: number;
}

/** 평가의 조정값. */
export interface RatingTune { wastePenalty: number; perfectPts: number; perfectMax: number; partnerPerfectMul: number }

/** 완벽한 조리의 가산점: 하나에 perfectPts, 파트너의 것은 partnerPerfectMul 배. 하루에 perfectMax 점까지만 (떠난 손님을 끝없이 덮어 주지 않게). */
export function perfectBonus(d: Pick<DayTally, 'perfects' | 'pperfects'>, t: Pick<RatingTune, 'perfectPts' | 'perfectMax' | 'partnerPerfectMul'>): number {
  return Math.min(t.perfectMax, t.perfectPts * (d.perfects + t.partnerPerfectMul * (d.pperfects || 0)));
}

/** 하루의 점수 (0~100). 주문이 하나도 없었으면 100. 폐기는 감점, 완벽한 조리는 가산점(하루 상한이 있다). */
export function rating(d: DayTally, t: RatingTune): number {
  return d.n ? clamp(100 * d.qsum / d.n - t.wastePenalty * d.wastes + perfectBonus(d, t), 0, 100) : 100;
}

/** 등급. */
export type Grade = 'S' | 'A' | 'B' | 'C' | 'D';

/** 낮은 등급부터 높은 등급 순서. */
export const GRADES: readonly Grade[] = ['D', 'C', 'B', 'A', 'S'];

/** 등급의 문턱. */
export interface GradeTune { gradeS: number; gradeA: number; gradeB: number; gradeC: number }

/** 점수에 맞는 등급. 문턱과 같으면 그 등급이다. */
export function gradeOf(score: number, t: GradeTune): Grade {
  return score >= t.gradeS ? 'S' : score >= t.gradeA ? 'A' : score >= t.gradeB ? 'B' : score >= t.gradeC ? 'C' : 'D';
}

/** a 가 b 이상의 등급인가. */
export function gradeAtLeast(a: string, b: Grade): boolean {
  return GRADES.indexOf(a as Grade) >= GRADES.indexOf(b);
}

/** 등급에 따라 파트너에게 더해지는 호감도. */
export interface GradeAffTune { affS: number; affA: number; affB: number }

/** 등급 보너스 호감도: S, A, B 만 받는다. */
export function gradeAffBonus(grade: string, t: GradeAffTune): number {
  return grade === 'S' ? t.affS : grade === 'A' ? t.affA : grade === 'B' ? t.affB : 0;
}

/** 배달을 같이 뛴 라이더의 호감도. */
export interface RiderAffTune { riderAffPer: number; riderAffMax: number }

/** 배달 riderAffPer 건마다 1, riderAffMax 까지. */
export function riderAffGain(riderPts: number, t: RiderAffTune): number {
  return Math.min(t.riderAffMax, Math.floor(riderPts / t.riderAffPer));
}
