// 날짜, 근무조, 시즌, 평가 등급, 메뉴가 열리는 날
import { STORY } from '../content/index';
import { tune } from '../config';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { C } from '../render/art';
import { RIDERS } from '../relationship/rel';
import * as cal from '../game/calendar';
import * as rate from '../game/rating';
// 규칙은 game/calendar.ts, game/rating.ts 에 있다. 여기는 지금 상태와 조정값을 넣어 부르는 얇은 층이다.
export function seasonOf(sv: Loose) { return cal.seasonOf<Loose>(sv.week, tune.seasonWeek, STORY.seasons); }
export function riderOf(sv: Loose) { return cal.riderOf(totalDay(sv), RIDERS); } // 날마다 번갈아 배달을 맡는다
export function gradeOf(score: Loose) { return rate.gradeOf(score, tune as rate.GradeTune); }
export const GRADES: readonly string[] = rate.GRADES;
/** 등급 별의 색: 두 가지만 쓴다. 목표(A) 이상은 브랜드색, 그 아래는 회색. 등급은 별 안의 글자가 말한다. */
export const GRADE_COLOR: Record<string, string> = { S: C.sun, A: C.sun, B: C.gray, C: C.gray, D: C.gray };
export function totalDay(sv: Loose) { return cal.totalDay(sv, tune.weekDays); }
export function shiftOf(sv: Loose) { return cal.shiftOf<Loose>(sv.day, STORY.shifts); }
export function isOpen(what: Loose, d?: Loose) { // 그 메뉴나 규칙이 열렸는가
  const td = totalDay(G.state.save);
  if (what === 'cone' && G.state.d && G.state.d.practice) return G.state.d.practice.cone; // 연습에서는 콘 단계에 미리 열어 준다 (js/scenes-tutor.js)
  return cal.unlocked(what, td, tune as cal.UnlockTune, !!seasonOf(G.state.save));
}
