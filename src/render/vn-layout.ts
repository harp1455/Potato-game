// 대화 화면의 자리 계산 (대화 진행과 대화 장면이 같이 쓴다)
import type { Loose } from '../core/types';
/** n 개 가운데 k 번째 선택지의 위 끝: 대사 창 자리(아래)에 쌓인다. 얼굴을 가리지 않게, 그동안 대사 창은 그 위로 올라가 질문만 보여 준다. */
export function vnChoiceY(n: Loose, k: Loose) { return 1108 - (n - 1 - k) * 102; }
