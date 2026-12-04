// 이관 계획: 프로토타입의 어느 선언이 src/ 의 어느 모듈로 가는가. tools/port/port.mjs 가 읽는다.
/** 파일의 기본 행선지. */
export const FILE_TARGET = {
  'js/core.js': 'core/env', 'art.js': 'render/art', 'art-figures.js': 'render/figures', 'js/base.js': 'input/input',
  'js/day.js': 'shop/day', 'js/vn.js': 'narrative/vn', 'js/widgets.js': 'render/widgets',
  'js/scenes-misc.js': 'scenes/misc', 'js/scenes-title.js': 'scenes/title', 'js/scenes-vn.js': 'scenes/vn', 'js/scenes-day.js': 'scenes/day',
  'js/scenes-result.js': 'scenes/result', 'js/scenes-play.js': 'scenes/play', 'js/scenes-tutor.js': 'scenes/tutor', 'js/main.js': 'main',
};
const to = (target, names) => Object.fromEntries(names.split(' ').map(n => [n, target]));
/** 선언 이름별 행선지(기본과 다른 것만). 선언이 아닌 문장은 바로 앞 문장을 따라간다. */
export const PLACE = {
  ...to('core/rng', 'rng'),
  ...to('core/screen', 'canvas ctx nameInput fit'),
  ...to('audio/sfx', 'audio muted startAudio setMuted tone sfx'),
  ...to('render/fx', 'fx flyers vseed fxClock vr burst floatText flyTo quake shake shakeOffset blink flash ribbon banner wipe sceneWipe clearFx updateFx drawFlyer drawFx drawOverlay'),
  ...to('save/save', 'SAVE_KEY newSave SAVE_V OLD_STORY_LEN loadSave persist wipeSave'),
  ...to('relationship/rel', 'CREW_IDS PARTNERS RIDERS bm relIdx relOf'),
  ...to('shop/calendar', 'seasonOf riderOf gradeOf GRADES GRADE_COLOR totalDay shiftOf isOpen'),
  ...to('narrative/text', 'fill'),
  ...to('assets/images', 'imgs getImg'),
  ...to('scenes/registry', 'reset scenes'),
  ...to('core/boot', 'boot bootFrac'),
  ...to('render/vn-layout', 'vnChoiceY'),
  ...to('render/loading', 'drawLoading'),
};
/** 선언을 버리고 다른 모듈의 것을 쓰는 이름: 이름 -> 가져올 모듈. */
export const EXTERNAL = { params: 'hook', clock: 'hook', tune: 'config', CONFIG: 'config', ART: 'assets/art', STORY: 'content/index', G: 'core/globals', Loose: 'core/types', Scene: 'core/types' };
/** 여러 모듈이 다시 대입하는 최상위 let: core/globals.ts 의 G 의 필드가 된다. */
export const GLOBALS = ['scene', 'state', 'seed', 'zones', 'zoneRects', 'curSeason', 'JUA', 'figS'];
/** 평가 순서(프로토타입의 스크립트 순서를 따른다). main.ts 가 이 순서로 불러온다. */
export const MODULE_ORDER = ['content/index', 'config', 'hook', 'core/types', 'core/globals', 'core/env', 'core/rng', 'core/screen', 'assets/art', 'assets/images',
  'render/art', 'render/figures', 'input/input', 'audio/sfx', 'render/fx', 'save/save', 'relationship/rel', 'shop/calendar', 'narrative/text',
  'shop/day', 'render/vn-layout', 'narrative/vn', 'render/widgets', 'scenes/registry', 'core/boot', 'render/loading',
  'scenes/misc', 'scenes/title', 'scenes/vn', 'scenes/day', 'scenes/result', 'scenes/play', 'scenes/tutor', 'main'];
/** 모듈 머리말(한 줄 설명). */
export const HEAD = {
  'core/env': '화면의 논리 크기, 고정 스텝, 글꼴 이름 같은 바뀌지 않는 값',
  'core/rng': '시드 난수: 게임의 모든 무작위는 rng() 만 읽는다 (Math.random 을 쓰지 않는다)',
  'core/screen': '캔버스와 화면 맞춤(fit), 이름 입력 칸의 자리',
  'core/boot': '불러오는 중 상태: 시작 화면이 그림과 폰트를 기다린다',
  'assets/images': '이미지 불러오기: 경로 하나에 Image 하나',
  'audio/sfx': '효과음: 오실레이터로 내는 짧은 소리',
  'render/fx': '화면 효과: 입자, 날아가는 것, 뜨는 글자, 흔들림, 번쩍, 띠 알림, 장면 전환',
  'render/loading': '불러오는 중 막대',
  'save/save': '저장: 지금은 localStorage 한 칸 (프로토타입 동작 그대로)',
  'relationship/rel': '크루 목록과 관계 단계 계산',
  'shop/calendar': '날짜, 근무조, 시즌, 평가 등급, 메뉴가 열리는 날',
  'narrative/text': '대사 안의 {name} 채우기',
  'scenes/registry': '장면 목록과 새 판 시작(reset)',
  'render/vn-layout': '대화 화면의 자리 계산 (대화 진행과 대화 장면이 같이 쓴다)',
  'main': '부팅과 고정 간격 루프, 점검용 창구(window.game)',
};
/** 매개변수 이름 -> 타입. 없는 이름은 Loose. '함수이름.매개변수' 가 먼저다. */
export const PARAM_TYPES = {
  ...to('number', 'x y w h dt cx cy x0 y0 x1 y1 dx dy size lw'),
  ...to('string', 'id label'),
  'text.align': 'CanvasTextAlign', 'textO.align': 'CanvasTextAlign', 'para.align': 'CanvasTextAlign', 'relLine.align': 'CanvasTextAlign',
};
/** 최상위 변수 이름 -> 타입. */
export const VAR_TYPES = {
  ...to('Record<string, string>', 'ITEM_IMG SPECIAL_IMG FACE_ALIAS BUST_FACE GRADE_COLOR VN_EMOTE VN_TINT ITEM_NAMES JOB_NAMES'),
  ...to('Record<string, Loose>', 'CREW_LOOK SKY FIG_SKY TUT_RULES rolls charShadows vnTints'),
  ...to('Loose[]', 'FIG_PEOPLE fx flyers'),
  ...to('Set<string>', 'down hit'),
  ...to('Record<string, number>', 'TUT_SLOT press'),
  FIG_ITEMS: 'Record<string, () => void>', TUT_VARS: 'Record<string, () => Loose>', BTN_KIND: 'Record<string, string[]>',
  imgs: 'Record<string, HTMLImageElement>', events: 'unknown[]', taps: '{ x: number; y: number }[]', scenes: 'Record<string, Scene>',
};
/** 모듈별 글자 바꾸기 [찾을 글, 바꿀 글]: 한 번씩만 나와야 한다. */
export const PATCHES = {};
