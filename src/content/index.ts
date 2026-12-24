// 대본(content)은 엔진과 떨어져 있다. 이 폴더의 파일은 데이터만 담는다: 크루, 장면, 잡담, 손님의 한마디가 전부 STORY 한 객체의 칸이고,
// 엔진(narrative/, shop/, scenes/)은 STORY 를 읽기만 한다. 엔진 코드를 고치지 않고 장면을 더할 수 있다: 크루의 파일(<크루>-events.ts 는 긴 이야기,
// <크루>-moments.ts 는 일상, 출근 전, 주말, 약속, 잡담)의 목록에 장면 객체를 하나 넣으면 관계 단계(rel, max)에 맞춰 게임에 나온다 (고르는 규칙은 game/story.ts).
// 새 장면은 자동으로 검사된다: tools/content/validate.ts 가 STORY 의 모든 장면을 돌며 형식(모르는 키, 화자, 표정, 장소), 글자 수, 선택지 수, 장면 개수,
// 말투 금칙어, 표시(if / ifnot 로 읽는 flag 를 어디선가 세우는가)를 본다. `npm run check:content` 로 돌리고, 같은 검사가 단위 테스트(tests/unit/content.test.ts)로
// `npm run test:unit` 과 CI 에서도 돌아서 어긋난 대본은 합쳐지지 않는다. 노드 형식은 story.ts 맨 위에 적혀 있다.
//
// 대본 조립: 프로토타입의 스크립트 순서 그대로 불러온다 (뒤 파일이 앞 파일이 만든 칸을 채운다)
import './common';
import './tutorial';
import './seongdo-events';
import './seongdo-moments';
import './minjun-events';
import './minjun-moments';
import './gwangsik-events';
import './gwangsik-moments';
import './gwancheol-events';
import './gwancheol-moments';
import './daeheon-events';
import './daeheon-moments';
import './taebeom-events';
import './taebeom-moments';
import './arc-common';
import './seongdo-romance';
import './minjun-romance';
import './gwangsik-romance';
import './gwancheol-romance';
import './daeheon-romance';
import './taebeom-romance';
import './seongdo-lines';
import './minjun-lines';
import './gwangsik-lines';
import './gwancheol-lines';
import './daeheon-lines';
import './taebeom-lines';
import './ensemble';
import './growth-ui';
import './memories-ui';
import './incidents';
export { STORY } from './story';
