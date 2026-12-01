// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-30
// 성도의 연습 교실: 새 게임에서 파트너를 고르기 전에 성도가 해 주는 연습의 문장 전부.
// 단계마다 어디를 비추고 무엇을 하면 넘어가는지는 js/scenes-tutor.js 의 TUT_RULES 가 id 로 찾는다. 여기는 문장만 둔다.
//   offer   인트로(STORY.intro) 뒤에 이어 붙는 제안. 'tut_go' 를 남기는 선택을 하면 연습으로 간다
//   steps   차례대로 나온다. p = 몇 번째 묶음(진행 표시 p/9), f = 성도 표정, say = 말풍선
//           alt = 그 단계 안에서 상황이 바뀌면 대신 나오는 말 (키는 TUT_RULES 의 state), altF = 그때의 표정
//           cheer = 그 단계를 해냈을 때의 한마디 (없으면 praise 에서 차례로), cheers = 특별히 잘했을 때의 한마디
//           TUT_RULES 에 없는 id 는 '아무 데나 터치하면 다음'인 설명 단계가 된다 (설명을 더 넣을 때는 여기만 고치면 된다)
//   praise  '해 보기'를 끝낼 때마다 돌아가며 나오는 짧은 칭찬
//   outro   연습을 끝까지 했을 때의 마무리 대화. tut_replay = 시작 화면의 '연습 다시 하기'로 들어온 경우
// {name} 은 주인공 이름, {coneDay} 는 콘이 열리는 날, {grillBatch} 는 한 번에 굽는 패티 수로 바뀐다.
// 말투: 근무 교육 중이라 성도는 밝은 존댓말. 말풍선 하나에 두 문장, 60자 안팎.
'use strict';
window.STORY.tutorial = {
  coach: 'seongdo',
  ui: {
    title: '성도의 연습 교실',            // 영업 화면 왼쪽 위 (날짜 자리)
    now: '지금: 연습 중 · 시간 멈춤',      // 목표 줄의 '지금'
    role: '오늘의 트레이너',              // 파트너 칸의 담당 자리
    skip: '건너뛰기',
    skipSure: '한 번 더 터치!',           // '건너뛰기'를 한 번 누른 뒤
    next: '터치해서 계속',                // 설명 단계
    doIt: '직접 해 보기',                 // 해 보기 단계
    waste: '괜찮아요, 다시 해 봐요',       // 연습 중의 폐기 (감점 없음)
    replay: '연습 다시 하기',             // 시작 화면의 작은 버튼
  },
  offer: [
    { s: 'seongdo', t: '광식 씨, 딱 3분만요! {name} 씨, 문 열기 전에 저랑 연습 한 세트 하고 갈래요?', f: 'smile' },
    { s: 'seongdo', t: '손님은 제가 한 명씩 불러 줄게요. 시간도 안 가고, 틀려도 아무 일 없어요.', f: 'neutral' },
    { c: [
      { t: '연습하고 갈게요!', flag: 'tut_go', then: [
        { s: 'seongdo', t: '좋아요, 그 자세! 가볍게 몸만 풀고 가요. 따라와요!', f: 'happy' } ] },
      { t: '바로 일할게요.', then: [
        { s: 'seongdo', t: '오, 자신감 좋은데요? 그럼 실전에서 봐요. 막히면 바로 저 불러요!', f: 'smile' } ] },
    ] },
  ],
  steps: [
    // 1. 주문표 읽기
    { id: 'order', p: 1, f: 'smile', say: '첫 손님 왔어요! 주문표부터 봐요. 지금은 골든번버거 하나!' },
    { id: 'patience', p: 1, f: 'neutral', say: '주문표 아래 초록 막대는 손님 인내심이에요. 줄기 전에 내면 팁까지 받아요!' },
    // 2. 버거 조립
    { id: 'open', p: 2, f: 'smile', say: '아래 버거 조립대를 터치해서 열어 보세요.' },
    { id: 'recipe', p: 2, f: 'neutral', say: '여기가 레시피예요. 왼쪽 재료부터 차례로 쌓으면 돼요!' },
    { id: 'bun1', p: 2, f: 'smile', say: '번부터 깔아요. 버거는 언제나 번부터!', cheer: '하나!' },
    { id: 'patty', p: 2, f: 'smile', say: '그다음은 패티! 레시피 순서 그대로예요.', cheer: '둘!' },
    { id: 'pickle', p: 2, f: 'smile', say: '피클 올리고!', cheer: '셋!' },
    { id: 'gold', p: 2, f: 'smile', say: '골든소스 쭉 짜 주고!', cheer: '넷!' },
    { id: 'bun2', p: 2, f: 'happy', say: '마지막! 번으로 덮으면 완성이에요.', cheer: '완성! 자세 좋아요!' },
    // 3. 제공
    { id: 'serve', p: 3, f: 'smile', say: '완성된 버거는 위쪽 선반에 올라가요. 이제 손님을 터치해서 내 주세요.' },
    { id: 'served', p: 3, f: 'happy', say: '좋아요! 방금 그 속도, 첫날 맞아요? 빨리 내면 이렇게 팁도 붙어요.' },
    // 4. 세트 주문: 프라이어와 음료
    { id: 'set', p: 4, f: 'smile', say: '이번엔 세트 주문이에요. 버거에 감자튀김, 음료까지 다 나가야 해요.' },
    { id: 'fry', p: 4, f: 'smile', say: '프라이어부터 터치해요. 감자튀김은 익는 데 시간이 걸리거든요.' },
    { id: 'drink', p: 4, f: 'smile', say: '익는 동안 음료를 따라요. 기다리는 시간, 그냥 보내면 아깝잖아요!' },
    { id: 'scoop', p: 4, f: 'neutral', say: '\'지금이 딱!\'이 뜨면 바로 터치! 초록색일 때 건지면 완벽, 가산점이에요.',
      alt: {
        hot: '지금이에요! 터치해서 건져요!',
        late: '초록색은 지났어요. 더 두면 타니까 어서 건져요!',
        burnt: '탔네요. 괜찮아요! 터치해서 비우고 한 번만 더 가요.',
        idle: '다시 터치해서 튀겨요. 이번엔 \'지금이 딱!\'을 노려 봐요!',
      },
      altF: { hot: 'happy', late: 'surprised', burnt: 'surprised', idle: 'smile' },
      cheers: { perfect: '타이밍 천재!' } },
    // 5. 패티가 떨어지면 그릴
    { id: 'grill', p: 5, f: 'surprised', say: '어, 패티가 다 떨어졌네요! 그릴을 터치해서 구워 두세요.',
      alt: { busy: '굽는 중이에요. 한 번에 {grillBatch}장씩 나와요!' }, altF: { busy: 'smile' } },
    // 6. 안내 없이 한 번 더
    { id: 'solo', p: 6, f: 'smile', say: '이번엔 혼자 해 봐요! 조립대를 열고, 레시피만 보고 쌓는 거예요.',
      alt: {
        open: '레시피 순서대로 쌓으면 돼요. 저는 입 꾹 닫고 있을게요!',
        wrong: '어, 순서가 달라요! 괜찮아요. \'버리기\'를 누르고 다시 쌓아요.',
        nopatty: '패티가 또 떨어졌어요. 위쪽 그릴 버튼으로 구워 주세요!',
        grilling: '굽는 중이에요. 금방 나와요!',
      },
      altF: { open: 'neutral', wrong: 'surprised', nopatty: 'surprised', grilling: 'smile' },
      cheer: '혼자서도 되네요!' },
    { id: 'serve2', p: 6, f: 'happy', say: '세트 완성! 손님을 터치하면 한 번에 다 나가요.' },
    // 7. 도움 게이지
    { id: 'help_intro', p: 7, f: 'smile', say: '세트가 또 왔네요! 이렇게 바쁠 땐 저를 불러요. 하트 게이지가 차면 도와줄 수 있어요.' },
    { id: 'help', p: 7, f: 'happy', say: '게이지가 가득 찼어요! \'도와줘요!\'를 터치해 보세요.', cheer: '같이 하면 금방이죠!' },
    { id: 'serve3', p: 7, f: 'smile', say: '봤죠? 급할 땐 혼자 버티지 말고 저를 불러요. 이제 내 주세요!' },
    // 8. 아이스크림 콘 (미리 한 번만)
    { id: 'cone_intro', p: 8, f: 'smile', say: '아이스크림 콘은 {coneDay}일차부터 팔아요. 그래도 미리 딱 한 번만 해 봐요!' },
    { id: 'cone_open', p: 8, f: 'smile', say: '콘 기계를 터치해서 열어 보세요.' },
    { id: 'cone', p: 8, f: 'neutral', say: '노즐이 가운데 올 때 터치! 3단까지 쌓으면 완성이에요.',
      alt: {
        t1: '하나! 그 느낌 그대로 한 번 더 가요.',
        t2: '둘! 마지막 한 단, 호흡 멈추고 집중!',
        fail: '떨어졌네요. 괜찮아요! 가운데 올 때 다시, 하나만 더!',
      },
      altF: { t1: 'smile', t2: 'work', fail: 'surprised' },
      cheer: '셋! 콘 완성!', cheers: { perfect: '셋! 완벽한 콘!' } },
    { id: 'serve4', p: 8, f: 'happy', say: '콘 완성! 손님한테 내 주세요.' },
    // 9. 마무리 설명
    { id: 'peak', p: 9, f: 'neutral', say: '위쪽 막대의 빨간 구간이 피크타임이에요. 하루에 두 번, 손님이 몰려와요!' },
    { id: 'grade', p: 9, f: 'smile', say: '근무에 실패는 없어요. 하루가 끝나면 여기 평가만 남아요.' },
    { id: 'bonus', p: 9, f: 'happy', say: '평가가 A 이상이면 마감 후 이야기가 조금 더 이어져요. 노려 볼 만하죠?' },
  ],
  praise: ['좋아요!', '그렇지!', '자세 좋아요!', '나이스!', '이 속도 뭐예요?', '하나만 더!', '손 빠른데요?', '지금 딱 좋아요!'],
  outroAt: { loc: 'counter', place: '카운터' },
  outro: [
    { s: 'seongdo', t: '끝! 진짜 잘했어요, {name} 씨. 첫날에 이 정도면 자세 나오는 거예요.', f: 'happy' },
    { s: 'seongdo', t: '아, 방금 "한 세트만 더" 할 뻔했네요. 직업병이에요, 직업병.', f: 'shy' },
    { c: [
      { t: '덕분에 감 잡았어요.', aff: 1, then: [
        { s: 'seongdo', t: '그 말 들으니까 제가 더 신나는데요? 가르친 보람 있어요!', f: 'smile' } ] },
      { t: '한 세트 더 해도 되는데요?', aff: 1, then: [
        { s: 'seongdo', t: '오, 체력 좋은데요? 그 한 세트는 진짜 손님한테 써요!', f: 'happy' } ] },
    ] },
    { s: 'seongdo', t: '이제 진짜 영업이에요. 오늘 같이 일할 파트너부터 골라 봐요!', f: 'smile', ifnot: 'tut_replay' },
    { s: 'seongdo', t: '복습 끝! 헷갈리면 언제든 또 와요. 저는 늘 여기 있어요.', f: 'smile', if: 'tut_replay' },
  ],
};
