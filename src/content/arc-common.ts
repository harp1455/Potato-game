import type { Loose } from '../core/types';
import { STORY } from './story';
// 4단계 관계의 대본 칸을 만든다 (design/gdd/relationships.md 부록 A.4). 장면은 <크루>-romance.ts 와 ensemble.ts 가 채운다.
//   STORY.arc.<크루>      연애 길 장면 (답, d1~d5, 보류, 친구 길, 막힘 조각, 연인·친구 일상, 기념일). slot · gate · when 이 고른다
//   STORY.react.<크루>    반응 조각: 다른 크루의 길이 바뀐 뒤 그 크루를 처음 만날 때 출근 전 장면 앞에 붙는다
//   STORY.ensemble        크루끼리(다인) 장면
//   STORY.arcUi           관계 화면 글자: 길 꼬리표, 축 이름, 마감 후 한 줄, 이관 안내 장면
//   crew.<크루>.mindR     길·서운함 판 속마음 { held, dating, friend, strain } (없으면 단계 속마음)
//   crew.<크루>.weeklyR   길·서운함 판 주간 평가 한 줄 { dating, friend, strain }
// 작성 형식과 새 키는 design/narrative/script-format.md.
(function () {
  const S: Loose = STORY, ids = Object.keys(S.crew);
  S.arc = {}; S.react = {}; S.ensemble = [];
  for (const id of ids) { S.arc[id] = []; S.react[id] = []; }
  S.arcUi = {
    // 관계 표시 옆 꼬리표 (짧은 화면 글자, 대사 아님)
    routeTag: { dating: '사귀는 중', held: '대답 대기', friend: '친구', best: '절친', strain: '서운함' },
    // 마감 후 결과 줄에 붙는 한 줄: 가장 많이 오른 축
    axisUp: { trust: '신뢰가 올랐어요', close: '친밀감이 올랐어요', heart: '설렘이 올랐어요' },
    // 약속을 지켰을 때·어겼을 때 결과 줄
    promiseKept: '약속을 지켰어요. {name}의 신뢰가 올랐어요',
    promiseBroken: '{name와} 한 약속을 놓쳤어요',
    // 사귀는 동안 다른 크루에게 잠긴 약속을 눌렀을 때
    dateLocked: '지금은 친구끼리 가는 약속만 할 수 있어요.',
    // v5 저장을 처음 이어 할 때 한 번 (작성 대기: 비어 있으면 건너뛴다. E-01)
    v6hello: [] as Loose[],
  };
})();
