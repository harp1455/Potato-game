// 규칙들이 받는 조정값을 한데 모은 타입. data/config.json 의 값(tune)이 이 모양이다.
import type { RelTune } from './relationship';
import type { DayLenTune, UnlockTune } from './calendar';
import type { GradeAffTune, GradeTune, RatingTune, RiderAffTune } from './rating';
import type { PriceTune } from './menu';
import type { OrderTune, PatienceTune, PeakTune, SpawnTune } from './orders';

/** 규칙이 읽는 조정값 전부. */
export type Tune = RelTune & DayLenTune & UnlockTune & GradeTune & GradeAffTune & RatingTune & RiderAffTune & PriceTune & OrderTune & PatienceTune & PeakTune & SpawnTune
  & { setDiscount: number; deliveryFee: number; riderPayMul: number; weekDays: number; seasonWeek: number; fastFrac: number };
