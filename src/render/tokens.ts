// 디자인 토큰: 화면에 쓰는 색 · 글자 크기 · 여백 · 반지름 · 선 · 그림자 · 움직임 · 탭 영역을 한곳에 모은다.
// 장면 코드는 여기 이름만 쓴다 (낱개 숫자를 새로 박지 않는다). 쓰는 규칙은 design/ui/design-system.md.
// 좌표와 칸의 크기(x, y, w, h)는 720x1280 무대에 맞춘 배치값이라 토큰이 아니다. 음식 · 손님 · 가게 그림(figures.ts)의 색도 그림의 일부라 여기 없다.
import { tune } from '../config';

/** 색: 역할마다 하나. 한 화면에 강조색은 하나만 쓴다. 보라 계열과 그라데이션은 없다. */
export const COLOR = {
  // 글자와 선
  ink: '#1d2a3c', ink2: '#66728a', ink3: '#a6afbf',            // 본문, 보조, 비활성
  line: '#e8dfd0', lineD: '#e0d6c4',                            // 가는 선, 흰 면의 턱 · 짙은 선
  white: '#ffffff', inkSoft: '#cfd8e6',                         // 어두운 판 위 글자, 어두운 판 위 지문
  // 면
  paper: '#fff7e8', paper2: '#fdeed2', card: '#ffffff',         // 화면 바탕, 구획 바탕, 카드
  off: '#f8f2e6', offBtn: '#efeae0', offLip: '#e0d9cb',         // 잠긴 칸, 비활성 버튼의 면과 턱
  navy: '#1b2638', navyD: '#0f1724',                            // 어두운 판(대사 창, 표시줄, 알림)과 그 턱
  // 강조 (역할이 정해져 있다)
  brand: '#ffc62e', brandD: '#e5a400', brandL: '#ffe9a8',       // 브랜드: 주 버튼 아닌 곳의 선택 · 진행
  cherry: '#f0485a', cherryD: '#c8323f', cherryL: '#ffe1e4',    // 주 버튼, 경고, 피크타임
  mint: '#12b596', mintD: '#0a8f76', mintL: '#d6f5ee',          // 성공, 완료, 배달
  sky: '#3b9fe6', skyL: '#dcefff',                              // 정보
  pink: '#ff6b9a', pinkD: '#e04a7d', pinkL: '#ffe0ea',          // 호감도 전용
  // 가림과 그림자 (전부 남색 한 가지에서 나온다)
  scrim: 'rgba(16,24,38,0.62)', shadow: 'rgba(29,42,60,0.12)', shadow2: 'rgba(29,42,60,0.06)', pressed: 'rgba(29,42,60,0.10)',
} as const;

/** 색 대비 높이기(설정): 보조 글자 · 선 · 어두운 판 위 지문을 짙게 바꾼 값. 켜면 render/art.ts 의 UI 가 이 값으로 바뀐다. 나머지 색은 그대로. */
export const COLOR_HC = {
  ink2: '#3f4a5e', ink3: '#5f6879', line: '#c9bca4', lineD: '#b3a489', inkSoft: '#f1f4f9',
} as const;
/** 색 대비 높이기에서 어두운 판(대사 창, 알약)의 불투명도. */
export const ALPHA_HC = 1;

/** 글자 크기 6단계 + 대사. 굵기는 둘뿐: 보통(500)과 굵게(800). 굵은 xl 이상은 제목 글꼴(베이글팻), 숫자는 파셜산스 (render/art.ts 의 setFont). */
export const FS = {
  xs: 20,       // 꼬리표, 보조 설명, 단위
  sm: 22,       // 본문, 작은 버튼
  md: 24,       // 강조 본문, 이름
  lg: 28,       // 카드 제목, 버튼
  xl: 36,       // 화면 제목, 큰 버튼
  display: 64,  // 점수, 띠 알림
  talk: 30,     // 대사 (지문은 lg)
} as const;

/** 여백: 4의 배수 여섯 단계. */
export const SP = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** 반지름 셋 + 알약. pill 은 높이의 반보다 크면 되므로 큰 수 하나로 둔다. */
export const R = { sm: 12, md: 16, lg: 24, pill: 999 } as const;

/** 선 두께 셋: 가는 선(칸의 테두리, 구분선), 보통(아이콘 · 강조 테두리), 굵게(선택 · 안내 테두리). */
export const LW = { hair: 1.5, base: 2, bold: 3 } as const;

/** 그림자는 한 종류: 번짐 없는 남색 단색이 아래로 내려앉는다. 카드는 y, 낮은 것(높이 60 미만)은 ySm. 버튼은 그림자 대신 같은 높이의 턱. */
export const SHADOW = { y: 6, ySm: 4, color: COLOR.shadow, color2: COLOR.shadow2 } as const;

/** 움직임: 시간은 조정값(data/config.json)에서 읽는다. 이징은 셋: out(등장) · inOut(화면 넘김) · back(강조). */
export const MOTION = {
  /** 눌림, 사라짐, 작은 전환 (초) */ get fast(): number { return tune.uiFast; },
  /** 등장, 팝업이 뜨는 시간 (초) */ get base(): number { return tune.uiIn; },
  /** 강조 튐 (초) */ get pop(): number { return tune.uiPop; },
  /** 숫자 굴림 (초) */ get count(): number { return tune.uiCount; },
  /** 화면 넘김 (초) */ get screen(): number { return tune.wipeTime; },
  /** 대화 진입 암전 (초) */ get dark(): number { return tune.fadeTime; },
  /** 차례로 나올 때의 간격 (초) */ get gap(): number { return tune.uiGap; },
  /** 등장할 때 올라오는 거리 (px) */ rise: 16,
} as const;

/** 탭 영역의 최소 한 변: 48dp 를 360dp 폭 화면 기준으로 무대 좌표로 옮긴 값 (720 / 360 * 48). 보이는 크기가 작아도 누르는 영역은 이보다 작지 않게 한다. */
export const TAP_MIN = 96;
/** 탭 영역의 최소 높이: 줄이 촘촘한 영업 화면에서 허용하는 아래 한계 (42dp 상당). TAP_MIN 을 못 채우는 곳은 이 값 이상으로. */
export const TAP_LOW = 84;
