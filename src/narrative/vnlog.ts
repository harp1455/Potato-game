// 대화 화면이 같이 쓰는 작은 상태: 대화 기록(백로그) 버퍼와 다시보기 표시. 의존이 없어 vn.ts · replay.ts · 장면이 같이 가져온다.
// 둘 다 G.state 밖이다: 재생 지문과 저장에 닿지 않는다.
import { tune } from '../config';
import { createBacklog } from '../game/backlog';

/** 대화 기록: 최근 대사 tune.backlogMax 줄 (기본 200). 저장하지 않는다. */
export const vnLog = createBacklog(Number(tune.backlogMax) || 200);

/** 다시보기 중인가 (추억 화면에서 연 읽기 전용 실행). 켜져 있으면 해금 기록을 남기지 않고 저장이 막힌다. */
export const REPLAY: { on: boolean } = { on: false };
