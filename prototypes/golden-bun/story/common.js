// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-30
// 크루별 대본 파일(story/<크루>-events.js, story/<크루>-moments.js)이 채워 넣는 칸을 만든다.
//   STORY.events.<크루>   마감 후 긴 이야기. 차례대로 본다. rel = 볼 수 있는 가장 낮은 관계 단계(0 직장동료, 1 신뢰, 2 친근함, 3 호감)
//   STORY.daily.<크루>    마감 후 일상 장면. 긴 이야기를 볼 수 없을 때 덜 본 것부터 나온다. rel, max(가장 높은 단계) 를 붙일 수 있다
//   STORY.before.<크루>   출근 전 장면. 파트너를 고른 뒤 영업 전에 나온다. rel, max 를 붙일 수 있다
//   STORY.weekend.<크루>  주말 약속. 호감 단계부터. ask = 주말 화면에 보이는 그 크루의 한마디
//   STORY.dates.<크루>.<종류>  퇴근 후 약속. 종류는 STORY.dateTypes
'use strict';
(function () {
  const S = window.STORY, ids = Object.keys(S.crew);
  S.before = {}; S.weekend = {};
  for (const id of ids) { S.before[id] = []; S.weekend[id] = []; S.daily[id].forEach((e, i) => { if (!e.id) e.id = id + '_d' + (i + 1); }); }
  // 호감 단계에서만 청할 수 있는 약속 두 가지
  S.dateTypes.push({ id: 'night', name: '야경 보러 가기', rel: 3 }, { id: 'cinema', name: '심야 영화', rel: 3 });
  // 예전의 짧은 출근 인사는 출근 전 장면의 한 종류로 남긴다 (그 단계에서만 나온다)
  for (const id in S.greet) S.greet[id].forEach((g, k) => S.before[id].push({
    id: id + '_g' + k, rel: k, max: k < 2 ? k : undefined, loc: 'counter', place: '출근',
    nodes: [{ s: id, t: g.t, f: 'smile' }, { c: g.a.map(a => ({ t: a[0], aff: a[1], then: [{ s: id, t: a[2], f: a[1] > 1 ? 'happy' : 'work' }] })) }],
  }));
})();
