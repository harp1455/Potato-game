// 대화 화면의 자리 계산 (대화 진행과 대화 장면이 같이 쓴다)
import type { Loose } from '../core/types';
export function vnChoiceY(n: Loose, k: Loose) { return 786 - (n - 1 - k) * 102; } // n 개 가운데 k 번째 선택지의 위 끝: 대사 창 바로 위로 쌓인다 (그동안 자동 · 넘기기 버튼은 자리를 비킨다)
