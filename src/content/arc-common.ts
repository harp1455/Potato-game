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
    // v5 저장을 처음 이어 할 때 한 번 (E-01): 관계가 세 갈래(신뢰·친밀·설렘)로 쌓인다는 것과 그것이 보이는 자리(마감 후 한 줄, 하트 옆 꼬리표, 추억의 크루 칸)
    v6hello: [
      { n: '크루룸 화이트보드에 오늘 근무표가 붙어 있다. 성도가 그 앞에서 손가락으로 이름을 하나씩 짚고 있다.' },
      { s: 'seongdo', t: '아, 왔어요? 요즘 크루들이랑 좀 가까워진 것 같지 않아요?', tb: '아, 왔어? 요즘 크루들이랑 좀 가까워진 것 같지 않아?', f: 'smile' },
      { s: 'seongdo', t: '근데 가까운 것도 다 똑같진 않더라고요. 일 믿고 맡기는 사이, 그냥 편한 사이, 괜히 신경 쓰이는 사이.', tb: '근데 가까운 것도 다 똑같진 않더라. 일 믿고 맡기는 사이, 그냥 편한 사이, 괜히 신경 쓰이는 사이.', f: 'neutral' },
      { n: '이제 크루와의 사이는 신뢰, 친밀, 설렘 세 갈래로 쌓여요. 마감 후에는 어느 쪽이 올랐는지 한 줄로 알려 줘요.' },
      { n: '크루마다 어느 쪽이 얼마나 쌓였는지는 추억 화면의 크루 칸에서 볼 수 있어요.' },
      { n: '사이가 달라지면 하트 옆에 친구, 사귀는 중 같은 꼬리표가 붙어요.' },
      { s: 'seongdo', t: '저랑은 어느 쪽일까요. …아니, 말하지 마요. 그냥 오늘 일이나 해요.', tb: '나랑은 어느 쪽일까. …아니, 말하지 마. 그냥 오늘 일이나 하자.', f: 'shy' },
    ] as Loose[],
  };
})();
