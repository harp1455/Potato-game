import { STORY } from './story';
// minjun: 4단계 연애 길 장면과 반응 조각 (design/gdd/romance-branches.md 3.3, 3.4). 작성 형식: design/narrative/script-format.md
// 장면의 slot · gate · when · once 는 설계서의 조건을 옮겨 둔 것이다. 바꾸려면 설계서와 같이 바꾼다.
// 민준은 근무 밖 반말. 근무로 들어가는 말(손님 응대, "네, 그릴 들어갑니다")은 지문 속 따옴표로 둔다.
// 연애 책: 9장 "고백의 조건"(이야기 9) → 부록 "큰 말 전에 작은 약속부터"(q) → 10장 "사귀자는 말은 정식으로"(ans) → 부록 "기다리기"(보류).
// minjun_q: 막힘 문이 열려 있고 지킨 약속(mj_reply / mj_open)이 없으면 6근무일마다 다시 나온다. 설렘만 앞서면 mj_reply 판, 아니면 mj_open 판.
//   (설계서 초안은 once + diff 조건이었는데, 그러면 diff 가 −6 이상인 플레이어는 약속을 받을 곳이 없어 답 장면 문이 영영 안 열린다. 설계서도 같이 고쳤다)
// 답 장면(minjun_ans)에는 once 를 두지 않는다: 보류 뒤 다시 열리는 답(route=held 갈래)이 같은 장면이라서.
// 표시: 읽는 것 mj_seven(6) · mj_jealous(7) · mj_onemore(5) · mj_nick(b5) · mj_front(이야기) · dh_ask(대헌 이야기) · inc_jinsang_*_firm(사건)
//       약속 mj_reply · mj_open(q → 답 문) · mj_rule(rd3 → rd4) · mj_front(rd5, 표시 mj_front_kept)

STORY.arc.minjun.push(
  // 막힘: 설렘만 앞선 사람의 불안 / 작은 약속부터
  { id: 'minjun_q', slot: 'after', gate: 'blocked', gapDays: 6, when: '!flag:mj_reply_kept,!flag:mj_open_kept', loc: 'grill', place: '그릴 앞', nodes: [
    { n: '마감 후 그릴 앞. 민준이 철판을 다 닦고도 행주를 놓지 않는다.', alt: [
      { when: 'diff(trust,heart)<-6', n: '마감 후 그릴 앞. 민준이 철판을 닦다 말고 {name}의 폰을 본다. 화면이 꺼질 때마다 눈이 따라간다.' } ] },
    { s: 'minjun', t: '책 맨 뒤에 부록이 있어. "큰 말 전에 작은 약속부터."', f: 'neutral', alt: [
      { when: 'diff(trust,heart)<-6', t: '…답장 늦으면, 내가 뭘 잘못한 건가 해.' } ] },
    { s: 'minjun', t: '그래서 하나 하고 싶어. 작은 거.', f: 'shy', alt: [
      { when: 'diff(trust,heart)<-6', t: '이상하지. 너 바쁜 거 아는데도 그래.' } ] },
    { c: [
      { t: '답장 대신, 다음 근무 때 옆에 설게요.', when: 'diff(trust,heart)<-6', aff: 2, ax: { trust: 2 },
        promise: { id: 'mj_reply', keep: 'pick:minjun', days: 5, memo: '다음 근무는 민준 옆에' }, then: [
        { s: 'minjun', t: '…응. 그럼 그날까지는 폰 덜 볼게.', f: 'shy' } ] },
      { t: '좋아요. 다음 근무, 그릴 같이 서요.', when: 'diff(trust,heart)>=-6', aff: 2, ax: { trust: 2 },
        promise: { id: 'mj_open', keep: 'pick:minjun', days: 5, memo: '다음 근무는 민준이랑 그릴' }, then: [
        { s: 'minjun', t: '응. 적어 둘게. 지키면 다음 장 넘어가도 된대.', f: 'smile' } ] },
      { t: '(그냥 옆에서 들어 준다)', aff: 1, ax: { close: 1 }, then: [
        { n: '{name이} 행주를 받아 철판 끝을 마저 닦는다. 민준은 더 말하지 않는다.' },
        { s: 'minjun', t: '…들어 준 걸로 됐어. 오늘은.', f: 'neutral' } ] },
    ] },
    { s: 'minjun', t: '가자. 불은 내가 끌게.', f: 'neutral' },
  ] },

  // 답: 그릴 앞, 세 번 끊기고 네 번째. 기본 = 처음 대답 / route=held = 다시 / partner=other = 친구판
  { id: 'minjun_ans', slot: 'after', gate: 'ans', loc: 'grill', place: '그릴 앞', nodes: [
    { n: '마감 청소 끝, 그릴 앞. 민준이 앞치마 주머니에서 책을 꺼낸다. 포스트잇이 빽빽하다. 펼친 곳은 10장 첫 쪽이다.', alt: [
      { when: 'partner=other', n: '마감 청소 끝, 그릴 앞. 민준이 책을 꺼냈다가, 펴지 않고 그대로 앞치마에 도로 넣는다.' },
      { when: 'route=held', n: '마감 청소 끝, 그릴 앞. 민준이 책을 꺼낸다. 포스트잇이 하나 늘었다. "부록. 기다리기"라고 적혀 있다.' } ] },
    { s: 'minjun', t: '부록 다 했어. 작은 약속. 지켰고.', f: 'neutral', alt: [
      { when: 'partner=other', t: '{partner과} 사귄다며. 들었어.' },
      { when: 'route=held', t: '부록 "기다리기" 다 읽었어. 두 번. 매일 체크했어.' } ] },
    { s: 'minjun', t: '그래서 오늘은 제대로 할 거야. 10장 첫 줄. "사귀자는 말은 정식으로."', f: 'neutral', alt: [
      { when: 'partner=other', t: '그래도 하나는 정식으로 하고 싶어. 끝맺음.' },
      { when: 'route=held', t: '그날 대답 미뤄 달라고 했잖아. 오늘 다시 물어볼게. 정식으로.' } ] },
    { n: '민준이 행주를 개어 놓고 {name} 앞에 선다. 입을 연다.' },
    { n: '띠리리리. 프라이어 타이머가 운다. 민준이 돌아서서 바스켓을 들어 올린다. 빈 바스켓이다.' },
    { s: 'minjun', t: '…청소하느라 돌려놨었지. 다시.', f: 'neutral' },
    { n: '두 번째로 입을 연다. 이번엔 픽업대 벨이 연달아 울린다. 마감 뒤에 들어온 주문 취소 알림이다.' },
    { s: 'minjun', t: '…다시.', f: 'annoyed' },
    { s: 'daeheon', t: '하민준! 너 이어폰 두고 갔다! …어? 둘이 뭐 해? 아냐, 나 아무것도 못 봤어! 간다!', f: 'surprised' },
    { n: '뒷문이 쾅 닫히고 바이크 소리가 멀어진다. 그릴 앞에 다시 둘이다.' },
    { s: 'minjun', t: '…조건 맞추는 거, 이번에도 망했네.', f: 'neutral' },
    { s: 'minjun', t: '전에 질투는 7장이라고 했지. 그 장 다 읽었어. 다음 장도 너랑 읽고 싶어.', f: 'shy', when: 'flag:mj_jealous,partner=none,route!=held' },
    { s: 'minjun', t: '오늘 네 직원 식사 너겟도 일곱 개야. 사유 칸에 적었어. "고백 준비".', f: 'shy', when: 'flag:mj_seven,partner=none,route!=held' },
    { c: [
      { t: '천천히 말해요. 안 가요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'minjun', t: '…응. 안 가는 거 알아. 그래도 들으니까 좋다.', f: 'shy' } ] },
      { t: '그냥 말해요. 조건 말고.', when: 'partner=none', aff: 2, ax: { heart: 2 }, then: [
        { s: 'minjun', t: '조건 말고.', f: 'neutral' },
        { n: '민준이 책을 덮어 그릴 옆에 내려놓는다.' } ] },
      { t: '민준 씨 말, 끝까지 들을게요.', when: 'partner=other', aff: 2, ax: { close: 2 }, then: [
        { s: 'minjun', t: '응. 짧게 할게. 짧은 건 잘해.', f: 'smile' } ] },
    ] },
    { s: 'minjun', t: '좋아해. 저번이랑 같아. 근데 오늘은 그다음 말이 있어.', f: 'neutral', alt: [
      { when: 'partner=other', t: '좋아했어. 지금도 조금은. 그건 내가 알아서 할게.' } ] },
    { s: 'minjun', t: '사귀자. 나랑.', f: 'shy', alt: [
      { when: 'partner=other', t: '그러니까 부탁 하나만. 친구는 해 줘.', f: 'neutral' },
      { when: 'route=held', t: '사귀자. 그날 못 들은 대답, 지금 듣고 싶어.' } ] },
    { c: [
      { t: '좋아요. 사귀어요.', when: 'partner=none', route: 'dating', aff: 3, ax: { heart: 2, trust: 1 }, then: [
        { s: 'minjun', t: '…응.', f: 'surprised' },
        { s: 'minjun', t: '그럼 오늘부터 1일. 책에 그렇게 세래.', f: 'happy' },
        { n: '민준이 폰을 꺼내 메모장에 날짜를 적는다. 저장을 두 번 누른다.' } ] },
      { t: '대답, 조금만 기다려 줄래요?', when: 'partner=none,route=none', route: 'held', aff: 2, ax: { trust: 2 }, then: [
        { s: 'minjun', t: '응. 부록에 "기다리기"가 있어. 아직 안 읽었어. 오늘 읽을게.', f: 'neutral' },
        { s: 'minjun', t: '…차단만 안 하면 돼.', f: 'shy' } ] },
      { t: '미안해요. 친구로 있을게요.', route: 'friend', aff: 1, ax: { trust: 1 }, then: [
        { s: 'minjun', t: '…응. 차단은 하지 마.', f: 'neutral', when: 'partner=none' },
        { s: 'minjun', t: '응. 그거면 됐어. 그 말 듣고 싶었어.', f: 'smile', when: 'partner=other' },
        { n: '민준이 행주를 다시 집는다. 닦을 데 없는 철판을 한 번 더 민다.' },
        { s: 'minjun', t: '패티는 계속 두껍게 구울 거야. 그건 그냥 그래.', f: 'neutral' } ] },
    ] },
    { n: '그릴 불이 꺼진다. 민준이 스위치에 손을 얹은 채 잠깐 서 있다가 앞치마를 푼다.' },
  ], bonus: [
    { s: 'minjun', t: '오늘 평가 A였어. …이건 조건에 안 넣을게. 오늘은 그냥 말하고 싶었어.', f: 'neutral' },
  ] },

  // 사귄 첫 약속: 데이트 3종을 한 저녁에
  { id: 'minjun_rd1', slot: 'date:meal', when: 'route=dating', once: true, loc: 'street', place: '편의점 앞', nodes: [
    { n: '퇴근 후. 민준이 폰 메모를 보여 준다. "첫 데이트 3종. 영화, 밥, 산책. 순서 상관없음."' },
    { s: 'minjun', t: '책에 셋 중 하나 하래. 근데 셋 다 하면 세 배잖아.', f: 'neutral' },
    { n: '첫 번째, 영화. 남은 표는 공포 영화뿐이다. 민준은 십 분 만에 잠든다. 팝콘 통을 꼭 쥔 채로.' },
    { s: 'minjun', t: '…잔 거 아니야. 눈 감고 들었어. 비명 네 번.', f: 'flustered' },
    { n: '두 번째, 밥. 책에 나온 파스타집 문에 안내문이 붙어 있다. 민준이 소리 내서 읽는다.' },
    { s: 'minjun', t: '"매주 화요일 휴무". …오늘 화요일이야?', f: 'surprised' },
    { n: '{name이} 고개를 끄덕이자 민준이 메모의 "밥"에 줄을 긋는다.' },
    { c: [
      { t: '메모 닫아요. 그냥 걸어요.', aff: 2, ax: { heart: 2 }, then: [
        { n: '민준이 메모 화면을 한참 보다가 닫는다.' },
        { s: 'minjun', t: '…닫았어. 정한 거 없이 걷는 거, 해 본 적 없어.', f: 'shy' } ] },
      { t: '책대로 해요. 산책 남았잖아요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'minjun', t: '응. 셋 중 둘은 망했으니까, 하나는 지킬래.', f: 'neutral' } ] },
    ] },
    { n: '세 번째, 산책. 민준이 지도에 그려 온 길 한가운데를 공사 펜스가 막고 있다. 둘은 돌아 나와 편의점 앞 벤치에 앉는다.' },
    { n: '민준이 삼각김밥 두 개를 사 온다. 포장 뜯는 순서를 헷갈려 {name} 것까지 같이 찢는다.' },
    { s: 'minjun', t: '…이건 내가 먹을게. 찢어진 거.', f: 'neutral' },
    { s: 'minjun', t: '네가 바꿔 준 내 폰 닉네임 있잖아. 오늘 그거 또 바꿀까 하다가 말았어. 아직 1일 차라.', f: 'shy', when: 'flag:mj_nick' },
    { n: '벤치 위로 가로등이 켜진다. 민준이 김밥을 반쯤 먹다 말고 {name을} 본다.' },
    { s: 'minjun', t: '영화는 잤고, 밥집은 닫았고, 길은 막혔어.', f: 'neutral' },
    { s: 'minjun', t: '근데 이게 제일 좋네. 책엔 없는데.', f: 'smile' },
    { s: 'minjun', t: '책 쓴 사람은 너랑 안 걸어 봤나 봐.', f: 'shy' },
    { c: [
      { t: '다음엔 제가 코스 짜 올게요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'minjun', t: '응. 지도에 그려 와. 공사하는지도 확인하고.', f: 'smile' } ] },
      { t: '(민준의 손등을 툭 친다)', aff: 3, ax: { heart: 3 }, then: [
        { n: '민준이 손등을 내려다본다. 그러다 손을 뒤집어 {name}의 손을 잡는다. 각도가 서툴다.' },
        { s: 'minjun', t: '…이거 맞게 잡은 거야? 책에 그림이 없었어.', f: 'flustered' } ] },
    ] },
    { s: 'minjun', t: '1일 차 기록. "데이트 3종 중 0종 성공. 만족도 최고."', f: 'happy' },
  ] },

  // 근무 중 숨김: 직원 식사 패티 두 장 (cast 민준·광식)
  { id: 'minjun_rd2', slot: 'before', when: 'route=dating,since>=3', once: true, cast: ['minjun', 'gwangsik'], loc: 'grill', place: '그릴 앞', nodes: [
    { n: '출근 전, 그릴 앞. 직원 식사 시간이다. 민준이 버거 세 개를 만든다. 패티는 세 장.' },
    { n: '광식 앞에 하나, 민준 자리에 하나. {name} 앞에 놓인 버거만 높이가 다르다.' },
    { s: 'minjun', t: '먹어. 식기 전에.', f: 'neutral' },
    { s: 'gwangsik', t: '민준아.', f: 'neutral' },
    { s: 'minjun', t: '네, 광식 씨.', f: 'neutral' },
    { s: 'gwangsik', t: '그 패티 한 장, 내 계산엔 없는 패티야. 직원 식사는 한 장씩이고.', f: 'neutral' },
    { s: 'minjun', t: '제 몫에서 뺐어요. 제 건 빵만 있어요.', f: 'neutral', to: 'gwangsik' },
    { n: '민준의 버거를 열어 보니 정말 번 두 장 사이에 양상추뿐이다.' },
    { s: 'gwangsik', t: '…손익은 맞네. 이상하게.', f: 'neutral' },
    { s: 'gwangsik', t: '근데 민준아, 네가 빵만 먹는 거 처음 본다.', f: 'neutral' },
    { c: [
      { t: '(모른 척 버거를 먹는다)', aff: 1, ax: { close: 1 }, then: [
        { n: '{name이} 버거를 한 입 문다. 민준이 그걸 보고 고개를 한 번 끄덕인다.' },
        { s: 'minjun', t: '…맛있지.', f: 'smile' } ] },
      { t: '(한 장 빼라고 민준에게 눈짓한다)', aff: 2, ax: { trust: 2 }, then: [
        { n: '민준이 눈짓을 한참 본다. 그러다 패티 한 장을 자기 빵 사이로 옮긴다.' },
        { s: 'minjun', t: '…반반. 이러면 둘 다 한 장.', f: 'neutral' } ] },
    ] },
    { s: 'gwangsik', t: '둘이 뭐 있는 거지. 내 계산이 틀린 적이 별로 없어서.', f: 'neutral' },
    { n: '민준이 대답 대신 뒤집개로 철판을 민다. 귀가 빨갛다.' },
    { s: 'gwangsik', t: '말 안 해도 돼. 근무 중에만 티 안 나면 나는 모르는 거야.', f: 'neutral' },
    { s: 'gwangsik', t: '대신 패티 값은 다음 회식 때 받는다. 이건 거래야.', f: 'smile' },
    { c: [
      { t: '광식 씨, 고마워요.', aff: 2, ax: { close: 2 }, axTo: { gwangsik: { trust: 1 } }, then: [
        { s: 'gwangsik', t: '고맙긴. 회전율 떨어지면 내가 손해야. 그뿐이야.', f: 'neutral' } ] },
      { t: '민준 씨, 근무 땐 한 장이에요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'minjun', t: '…응. 근무 땐 한 장. 끝나면 두 장.', f: 'shy' } ] },
    ] },
    { n: '브리핑 종이 울린다. 광식이 앞치마 끈을 넥타이 매듯 반듯하게 맨다.' },
    { n: '민준이 모자를 눌러 쓴다. 목소리가 근무 쪽으로 바뀐다. "들어가요. 오늘 그릴은 제가 맡을게요."' },
  ] },

  // 갈등: 쉬는 날 메시지 열두 개, 그 뒤 하루 종일 단답
  { id: 'minjun_rd3', slot: 'after', gate: 'conflict', when: 'route=dating,seen:minjun_rd2', once: true, loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '마감 후 뒷문 골목. 오늘 민준의 말은 전부 한두 글자였다. "네." "응." "그래."' },
    { n: '{name}의 폰에는 지난 쉬는 날 온 메시지가 열두 개 쌓여 있다. 오후 두 시부터 밤 열한 시까지. 마지막은 "자?"' },
    { s: 'minjun', t: '…봤어?', f: 'neutral' },
    { s: 'minjun', t: '바빴던 거 알아. 쉬는 날이었잖아. 쉬라고 있는 날.', f: 'neutral' },
    { s: 'minjun', t: '근데 세 시간 넘으니까 셀 수밖에 없었어. 열두 개.', f: 'neutral' },
    { s: 'minjun', t: '세다 보니까 숫자가 무서워지더라. 열한 개에서 멈출걸.', f: 'shy' },
    { n: '민준이 쓰레기봉투 매듭을 묶는다. 이미 묶인 매듭을 한 번 더.' },
    { s: 'minjun', t: '전에 약속 지켜 줬잖아. 그때 다 괜찮아진 줄 알았어. 나만 안 괜찮았나 봐.', f: 'neutral', when: 'kept:mj_reply' },
    { s: 'minjun', t: '전에 한 약속, 그때도 그냥 넘어갔잖아. 그것까지 같이 생각났어. 지금 꺼낼 얘기 아닌데.', f: 'neutral', when: 'broken:mj_reply' },
    { c: [
      { t: '규칙을 정해요. 둘이서.', aff: 2, ax: { trust: 2 },
        promise: { id: 'mj_rule', keep: 'after:minjun', days: 5, memo: '민준이랑 규칙 정하기' }, then: [
        { s: 'minjun', t: '규칙.', f: 'neutral' },
        { s: 'minjun', t: '…응. 그거 좋아. 규칙이 있으면 덜 무서워.', f: 'shy' } ] },
      { t: '오늘 왜 단답이었어요?', aff: 1, ax: { close: 1, strain: 1 }, then: [
        { s: 'minjun', t: '몰라서.', f: 'neutral' },
        { s: 'minjun', t: '…말 많이 하면 다 튀어나올 것 같아서. 그래서 짧게 했어.', f: 'neutral' } ] },
      { t: '열두 개, 지금 다 답할게요.', aff: 1, ax: { heart: 1 }, then: [
        { n: '{name이} 폰을 꺼내 하나씩 답장을 친다. 민준 주머니에서 진동이 열두 번 울린다.' },
        { s: 'minjun', t: '…늦게 와도 오긴 오는 거였구나.', f: 'surprised' } ] },
    ] },
    { s: 'minjun', t: '나 원래 이런 거 안 했어. 연락 기다리는 거.', f: 'neutral' },
    { s: 'minjun', t: '전엔 다음 날 보면 됐어. 아무도 안 기다렸고, 아무도 날 안 기다렸어.', f: 'neutral' },
    { s: 'minjun', t: '사과문 쓸 때 네가 한마디만 더 붙이라고 했잖아. 열두 번 보내면서 그걸 못 했어. "보고 싶어" 그 한마디.', f: 'shy', when: 'flag:mj_onemore' },
    { n: '민준이 벽에 등을 기댄다. 기름 냄새 밴 소매로 얼굴을 한 번 문지른다.' },
    { c: [
      { t: '저도 보고 싶었어요.', aff: 2, ax: { heart: 2 }, then: [
        { s: 'minjun', t: '…그럼 열두 개 중에 하나는 맞힌 거네.', f: 'shy' } ] },
      { t: '쉬는 날엔 아침에 먼저 연락할게요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'minjun', t: '아침. 응. 그럼 오후는 안 셀게.', f: 'neutral' } ] },
    ] },
    { s: 'minjun', t: '오늘은 여기까지 할래. 더 하면 또 짧게 말할 것 같아.', f: 'neutral' },
    { s: 'minjun', t: '내일은 두 글자 넘게 말할게. 노력할게.', f: 'shy' },
    { n: '민준이 봉투를 들고 수거함으로 간다. 돌아오는 길에 {name}의 소매를 잡았다가, 이번엔 놓지 않는다.' },
  ], bonus: [
    { s: 'minjun', t: '오늘 평가 좋았지. 단답으로도 그릴은 안 태웠어. …그건 칭찬해 줘.', f: 'neutral' },
  ] },

  // 화해: 그릴 위 포스트잇 규칙, 처음 말로 하는 "불안해"
  { id: 'minjun_rd4', slot: 'after', when: 'route=dating,seen:minjun_rd3', once: true, loc: 'grill', place: '그릴 앞', nodes: [
    { n: '마감 후 그릴 앞. 후드 아래에 포스트잇 두 장이 붙어 있다. 기름이 안 튀는 자리를 골라 붙였다.' },
    { n: '"규칙 1. 답장 늦어도 차단 아님." "규칙 2. 불안하면 말하기."' },
    { s: 'minjun', t: '읽어 봐. 소리 내서는 말고.', f: 'neutral' },
    { s: 'minjun', t: '이틀 걸렸어. 두 줄.', f: 'neutral' },
    { s: 'minjun', t: '네가 정하자고 해서 정한 거야. 그 약속은 지킨 거지. 나도, 너도.', f: 'smile', when: 'kept:mj_rule' },
    { s: 'minjun', t: '1번은 쉬웠어. 사실이니까. 2번이 어려워.', f: 'neutral' },
    { c: [
      { t: '2번, 지금 해 볼래요?', aff: 2, ax: { trust: 2 }, then: [
        { s: 'minjun', t: '…지금?', f: 'surprised' },
        { n: '민준이 뒤집개를 내려놓는다. 손 둘 데가 없어 앞치마 끈을 쥔다.' } ] },
      { t: '1번 밑에 제 이름 쓸게요.', aff: 2, ax: { close: 2 }, then: [
        { n: '{name이} 포스트잇 귀퉁이에 이름을 쓴다. 민준이 그 글자를 손가락으로 따라 그린다.' },
        { s: 'minjun', t: '…이제 계약이네. 광식 씨가 좋아하겠다.', f: 'smile' } ] },
    ] },
    { s: 'minjun', t: '…해 볼게. 짧게.', f: 'neutral' },
    { s: 'minjun', t: '불안해.', f: 'neutral' },
    { n: '짧은 말이 그릴 앞에 떨어진다. 그 위로 환풍기가 돈다.' },
    { s: 'minjun', t: '말로 하니까 이상하다. 그냥 세 글자인데.', f: 'neutral' },
    { s: 'minjun', t: '너 늦으면 불안해. 내가 너무 좋아해서, 너도 그만큼인지 모를 때 불안해.', f: 'neutral' },
    { s: 'minjun', t: '…다 말했다. 2번 지켰어.', f: 'shy' },
    { n: '민준의 귀 끝이 철판 불빛보다 빨갛다.' },
    { s: 'minjun', t: '전엔 이런 말 할 일이 없었어. 다들 가볍게 왔다 갔으니까. 불안할 틈도 없었어.', f: 'neutral' },
    { c: [
      { t: '규칙 3은 제가 쓸게요.', aff: 3, ax: { heart: 3 }, then: [
        { n: '{name이} 새 포스트잇에 적는다. "규칙 3. 좋으면 좋다고 말하기."' },
        { s: 'minjun', t: '…그건 내가 제일 못 하는 건데. 연습할게. 매일.', f: 'shy' } ] },
      { t: '(손을 잡고) 2번, 저도 지킬게요.', aff: 3, ax: { trust: 3 }, then: [
        { n: '민준의 손이 장갑을 낀 채로 {name}의 손을 쥔다. 놓으려다 다시 쥔다.' },
        { s: 'minjun', t: '…장갑 벗고 다시 잡을게. 이거 미끄러워.', f: 'flustered' } ] },
    ] },
    { s: 'minjun', t: '포스트잇은 그냥 둘래. 정태 매니저가 떼라고 하면 크루룸으로 옮기지 뭐.', f: 'neutral' },
    { n: '불을 끄기 전, 민준이 포스트잇 모서리를 꾹꾹 눌러 붙인다. 떨어지지 말라고.' },
  ], bonus: [
    { s: 'minjun', t: '평가 A래. 불안하다고 말한 날에. …말하길 잘했나 봐.', f: 'smile' },
  ] },

  // 위기 → 장기: 옛 가게 시절을 아는 손님
  { id: 'minjun_rd5', slot: 'after', when: 'route=dating,since>=15,seen:minjun_rd4', once: true, loc: 'counter', place: '마감 전 카운터', nodes: [
    { n: '마감 이십 분 전, 카운터. 남자 손님 하나가 메뉴판 대신 민준의 얼굴을 본다. 오래 본다.' },
    { n: '손님이 웃는다. "어? 너 이태원 그 가게에 있던 애 아니야? 여기서 버거 굽고 있었네."' },
    { n: '민준이 평소처럼 고개를 숙인다. "어서 오세요. 주문 도와드릴게요."' },
    { n: '손님이 카운터에 팔꿈치를 걸친다. "예전엔 이렇게 진지한 애 아니었잖아. 아무한테나 웃어 주고."' },
    { n: '민준의 손이 포스기 위에서 멈춘다. 그릴 쪽에 있던 {name이} 돌아본다.' },
    { c: [
      { t: '(민준 옆으로 가서 선다)', aff: 2, ax: { trust: 2 }, then: [
        { n: '{name이} 카운터 안쪽, 민준 어깨 옆에 선다. 아무 말 없이.' },
        { n: '민준이 옆을 한 번 본다. 숨을 고른다.' } ] },
      { t: '주문은 제가 받을게요, 손님.', aff: 2, ax: { close: 2 }, then: [
        { n: '{name이} 포스기 앞으로 들어선다. 민준이 반걸음 물러났다가, 고개를 젓고 다시 앞으로 나온다.' } ] },
    ] },
    { s: 'minjun', t: '지금은 진지해요. 일도, 사람도.', f: 'neutral' },
    { n: '손님이 잠깐 입을 다문다. 영수증을 받아 들고 "그래, 그래" 하며 나간다.' },
    { n: '마감 후 뒷문. 민준이 쓰레기봉투를 내려놓고 한참 벽만 본다.' },
    { s: 'minjun', t: '…예전 가게 손님이야. 이름은 몰라. 그 사람도 내 이름 몰라.', f: 'neutral' },
    { s: 'minjun', t: '가볍게 보이는 거, 익숙해. 그땐 그게 편했어. 아무도 깊게 안 물어봐서.', f: 'neutral' },
    { s: 'minjun', t: '근데 너 있는 데서 그런 말 들으니까 싫었어. 처음으로.', f: 'neutral' },
    { s: 'minjun', t: '너 전에 진상 손님한테 선 그은 적 있잖아. 오늘 그거 따라 했어. 너처럼.', f: 'smile', when: 'any(flag:inc_jinsang_banmal_firm,flag:inc_jinsang_choco_firm,flag:inc_jinsang_refund_firm)' },
    { s: 'minjun', t: '처음에 응대는 네가 한다고 했었지. 오늘은 내가 하고 싶었어. 내 얘기라서.', f: 'neutral', when: 'flag:mj_front' },
    { s: 'minjun', t: '너한테는 가볍게 보이기 싫어. 그것만은 확실해.', f: 'shy' },
    { c: [
      { t: '옆에 있을게요. 다음에도.', aff: 3, ax: { trust: 3 }, then: [
        { s: 'minjun', t: '…응. 옆에 있으면 말이 덜 꼬여. 아까도 그랬어.', f: 'smile' } ] },
      { t: '그런 손님 오면 같이 받아요.', aff: 3, ax: { close: 2, trust: 1 },
        promise: { id: 'mj_front', keep: 'pick:minjun', days: 7, memo: '민준 옆 카운터 같이 서기' }, then: [
        { s: 'minjun', t: '…같이 서 줘. 대신 말은 내가 할게. 반반.', f: 'neutral' } ] },
    ] },
    { s: 'minjun', t: '앞으로도 이런 날 있을 거야. 그 가게 손님, 이 동네에 아직 많아.', f: 'neutral' },
    { s: 'minjun', t: '그래도 괜찮아. 이젠 나도 할 말이 있어.', f: 'smile' },
    { n: '민준이 봉투를 수거함에 넣고 돌아선다. 뒷문 등 아래에서 {name}의 옷깃을 한 번 바로잡아 준다.' },
  ], bonus: [
    { s: 'minjun', t: '오늘 평가 A래. 그 손님 주문도 정확하게 받았어. 더블치즈번 세트, 콜라 얼음 빼고.', f: 'neutral' },
  ] },

  // 연인 일상 1: 연애 공부 노트 2권, 오늘의 실천 (vary 3판)
  { id: 'minjun_dl1', slot: 'daily', when: 'route=dating,seen:minjun_rd1', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 민준이 공책을 펼친다. 표지에 "연애 공부 2권". 1권은 다 썼다.' },
    { s: 'minjun', t: '오늘의 실천. "상대 하루를 먼저 물어보기."', f: 'neutral', vary: [
      { t: '오늘의 실천. "칭찬은 구체적으로."' },
      { t: '오늘의 실천. "같이 있을 땐 폰 엎어 두기."' } ] },
    { s: 'minjun', t: '…오늘 하루 어땠어? 길게 말해도 돼. 다 들을게.', f: 'shy', vary: [
      { t: '오늘 너 감자 봉투 접는 거, 각이 딱 맞았어. 그게 제일 예뻤어.' },
      { t: '엎었어. 너도 엎어. …이제 뭐 하지. 할 말은 생각 안 해 놨어.', f: 'flustered' } ] },
    { n: '민준이 공책에 동그라미를 친다. 실천 완료 표시다. 동그라미가 조금 삐뚤다.' },
    { s: 'minjun', t: '2권은 1권보다 빨리 찰 것 같아. 쓸 게 많아.', f: 'smile' },
  ] },

  // 연인 일상 2: 출근길 횡단보도, 초록불 한 번 보내기 (이야기 9 회수)
  { id: 'minjun_dl2', slot: 'before', when: 'route=dating,seen:minjun_rd2', gapDays: 6, loc: 'street', place: '출근길', nodes: [
    { n: '출근길 횡단보도. 초록불이 켜진다. 민준이 발을 떼지 않고 {name}의 소매를 잡는다.' },
    { s: 'minjun', t: '한 번 보내자. 시간 있어. 오 분 일찍 나왔어.', f: 'neutral' },
    { n: '초록불이 깜빡이다 꺼진다. 둘은 그대로 서 있다. 차들이 지나간다.' },
    { c: [
      { t: '그날도 이렇게 보냈죠.', aff: 1, ax: { heart: 1 }, then: [
        { s: 'minjun', t: '응. 그날은 오래 보냈지. 오늘은 한 번만. 지각하면 안 돼.', f: 'smile' } ] },
      { t: '왜 보내요?', aff: 1, ax: { close: 1 }, then: [
        { s: 'minjun', t: '…그냥. 들어가면 너랑 존댓말 해야 되잖아. 그 전에.', f: 'shy' } ] },
    ] },
    { n: '다음 초록불. 길을 건너며 민준이 소매를 놓는다. 매장 문을 여는 순간 목소리가 바뀐다. "네, 그릴 들어갑니다."' },
  ] },

  // 기념일: 정확한 날짜 수 (vary)
  { id: 'minjun_anniv', slot: 'after', gate: 'anniv', when: 'route=dating', loc: 'hall', place: '마감 후 홀', nodes: [
    { n: '마감 후 홀. 민준이 폰 메모를 내민다. 숫자만 적혀 있다.' },
    { s: 'minjun', t: '오늘 {weeks}주. 날로 치면 더 길어. 다 셌어.', f: 'neutral', vary: [
      { t: '{weeks}주. 이번엔 손가락 안 쓰고 셌어. 많아져서.' },
      { t: '{weeks}주 됐어. 책엔 이쯤이면 권태기래. 나는 아직 안 왔어.' } ] },
    { n: '민준이 앞치마 주머니에서 너겟 상자를 꺼낸다. 열면 여덟 개다.', vary: [
      { n: '민준이 셰이크 두 잔을 내려놓는다. 빨대가 이미 꽂혀 있다.' } ] },
    { s: 'minjun', t: '하나는 기념일 몫. 사유 칸에 적었어.', f: 'shy', vary: [
      { t: '바닐라. 네가 제일 많이 시킨 거. 그것도 셌어.' } ] },
    { s: 'minjun', t: '다음 것도 셀게. 그다음 것도.', f: 'smile' },
  ] },

  // 보류 중: 너무 티를 안 내서 대헌이 묻는다 (cast 민준·대헌)
  { id: 'minjun_h1', slot: 'after', when: 'route=held', once: true, cast: ['minjun', 'daeheon'], loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '마감 후 뒷문 골목. 바이크에 걸터앉은 대헌이 {name을} 크게 손짓해 부른다.' },
    { s: 'daeheon', t: '{name} 씨, 잠깐만요! 얘 좀 봐요. 하민준 요즘 이상해요!', f: 'surprised', alt: [
      { when: 'flag:banmal_daeheon', t: '{name}! 잠깐 와 봐! 하민준 요즘 이상해!' } ] },
    { s: 'minjun', t: '안 이상해.', f: 'neutral' },
    { s: 'daeheon', t: '이상하지! 너 요즘 나한테 연락을 안 해! 원래 하루에 한 통은 하잖아, "응" 이라도!', f: 'happy' },
    { s: 'minjun', t: '…기다리는 중이야. 책에 그렇게 써 있어. 티 내지 말라고.', f: 'neutral' },
    { n: '대헌이 민준을 본다. {name을} 본다. 다시 민준을 본다. 헬멧을 바이크 위에 툭 내려놓는다.' },
    { s: 'daeheon', t: '와, 잠깐. 둘이 뭐 있어요? 아냐, 말하지 마요! 제가 맞힐게요!', f: 'surprised', alt: [
      { when: 'flag:banmal_daeheon', t: '와, 잠깐. 둘이 뭐 있어? 아냐, 말하지 마! 내가 맞힐게!' } ] },
    { c: [
      { t: '별일 아니에요. 대헌 씨 퇴근해요.', aff: 1, ax: { close: 1 }, axTo: { daeheon: { close: 1 } }, then: [
        { s: 'daeheon', t: '별일 아닌 얼굴이 아닌데요! …알았어요. 저 입 무거워요, 진짜로!', f: 'happy', alt: [
          { when: 'flag:banmal_daeheon', t: '별일 아닌 얼굴이 아닌데! …알았어. 나 입 무거워, 진짜로!' } ] } ] },
      { t: '민준 씨, 기다려 줘서 고마워요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'minjun', t: '…말하면 티 나는데.', f: 'shy' },
        { s: 'minjun', t: '응. 기다리는 거, 생각보다 할 만해. 너라서.', f: 'smile' } ] },
    ] },
    { s: 'daeheon', t: '하민준, 너 잘하고 있다. 나 이런 거 잘 몰라도 그건 알아.', f: 'smile' },
    { s: 'daeheon', t: '{name} 씨, 얘 진짜 좋은 놈이에요. 말이 없어서 그렇지.', f: 'neutral', alt: [
      { when: 'flag:banmal_daeheon', t: '{name}, 얘 진짜 좋은 놈이야. 말이 없어서 그렇지.' } ] },
    { n: '대헌이 헬멧을 쓰고 시동을 건다. 출발 직전, 민준의 어깨를 주먹으로 가볍게 친다.' },
    { s: 'daeheon', t: '연락해라! "응" 이라도!', f: 'happy' },
    { n: '바이크 소리가 골목을 빠져나간다. 민준이 맞은 어깨를 만진다.' },
    { s: 'minjun', t: '…대헌이한테도 티 안 내려고 했는데. 실패.', f: 'neutral' },
    { s: 'minjun', t: '천천히 대답해. 나 부록 아직 다 못 읽었어.', f: 'shy' },
  ] },

  // 거절 다음 날: 말은 없고 패티는 여전히 두껍다
  { id: 'minjun_f1', slot: 'before', when: 'route=friend', once: true, loc: 'grill', place: '그릴 앞', nodes: [
    { n: '출근 전 그릴 앞. 민준이 예열 중인 철판 앞에 서 있다. {name을} 보고 고개를 한 번 까딱한다.' },
    { s: 'minjun', t: '왔어.', f: 'neutral' },
    { n: '평소엔 한마디가 더 붙는다. 오늘은 없다. 집게가 철판 위를 괜히 두 번 오간다.' },
    { n: '직원 식사용 패티가 올라간다. 두께가 여전하다.' },
    { s: 'minjun', t: '…패티는 원래 이 두께야. 너라서가 아니라.', f: 'neutral' },
    { s: 'minjun', t: '너라서 맞긴 해. 근데 이제 그건 그냥 습관이야.', f: 'shy' },
    { s: 'minjun', t: '어제 생각해 봤어. 책을 다시 읽어야겠더라.', f: 'neutral' },
    { s: 'minjun', t: '친구 장은 1장부터 다시 읽을게. 대헌이 때는 책 없이 됐는데, 너는 제대로 하고 싶어.', f: 'neutral' },
    { c: [
      { t: '고마워요, 민준 씨.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'minjun', t: '고마운 건 나야. 정확하게 말해 줬잖아. 차단도 안 했고.', f: 'smile' } ] },
      { t: '같이 읽어요, 그 장.', aff: 2, ax: { close: 2 }, then: [
        { s: 'minjun', t: '…같이. 응. 1장은 짧아. 휴게 시간에 읽자.', f: 'smile' } ] },
    ] },
    { n: '패티가 뒤집힌다. 지글거리는 소리가 크루룸까지 간다.' },
    { s: 'minjun', t: '먹고 들어가. 식으면 맛없어.', f: 'neutral' },
    { s: 'minjun', t: '휴게 시간엔 너겟 튀겨 줄게. 친구한테 해도 되는 거래. 책에.', f: 'neutral' },
    { n: '민준이 앞치마 끈을 고쳐 맨다. 문 쪽으로 걸어가며 목소리를 바꾼다. "네, 그릴 들어갑니다."' },
  ] },

  // 친구 길 장기: 새벽 국밥 삼총사 (cast 민준·대헌)
  { id: 'minjun_f2', slot: 'after', when: 'route=friend,ago:minjun_f1>=10', once: true, cast: ['minjun', 'daeheon'], loc: 'cafe', place: '새벽 국밥집', nodes: [
    { n: '새벽 두 시 국밥집. 대헌이 숟가락 세 개를 먼저 놓는다. 민준은 다대기를 따로 달라고 한다.' },
    { s: 'daeheon', t: '와, 셋이 국밥 이거 처음이죠? 오늘 기념일 해요!', f: 'happy', alt: [
      { when: 'flag:banmal_daeheon', t: '와, 셋이 국밥 이거 처음이지? 오늘 기념일 하자!' } ] },
    { s: 'minjun', t: '기념일 아니야. 그냥 화요일이야.', f: 'neutral' },
    { n: '국밥이 나온다. 민준이 깍두기 접시를 {name} 쪽으로 민다. 대헌 쪽으로도 민다. 똑같은 양으로.' },
    { s: 'daeheon', t: '전에 검색 말고 물어보라고 했죠? 그래서 물어봐요. 우리 셋, 삼총사 맞죠?', f: 'happy', when: 'flag:dh_ask', alt: [
      { when: 'flag:banmal_daeheon', t: '전에 검색 말고 물어보라며. 그래서 물어본다! 우리 셋, 삼총사 맞지?' } ] },
    { s: 'minjun', t: '삼총사는 넷이야. 책에서 봤어.', f: 'neutral' },
    { s: 'daeheon', t: '그건 디테일이고!', f: 'happy' },
    { c: [
      { t: '국밥은 제가 살게요.', aff: 2, ax: { close: 2 }, axTo: { daeheon: { close: 1 } }, then: [
        { s: 'daeheon', t: '오, 진짜요? 그럼 저 공깃밥 추가요!', f: 'happy', alt: [
          { when: 'flag:banmal_daeheon', t: '오, 진짜? 그럼 나 공깃밥 추가!' } ] },
        { s: 'minjun', t: '…대헌아, 염치.', f: 'neutral' } ] },
      { t: '다음에도 셋이 와요.', aff: 2, ax: { close: 2 }, pairTo: { 'daeheon|minjun': { bond: 1 } }, then: [
        { s: 'minjun', t: '응. 화요일마다.', f: 'neutral' },
        { s: 'daeheon', t: '정기 모임이다! 하민준이 약속을 다 하네!', f: 'surprised' } ] },
    ] },
    { n: '민준이 숟가락을 내려놓는다. 국물을 내려다보다가 고개를 든다.' },
    { s: 'minjun', t: '…친구.', f: 'neutral' },
    { s: 'minjun', t: '너. 친구야. 대헌이 다음으로 두 번째. 순서는 그냥 먼저 만난 순서고.', f: 'shy' },
    { n: '대헌이 고개를 젖히고 천장을 본다. 손등으로 눈가를 문지른다. 누가 봐도 과장이다.' },
    { s: 'daeheon', t: '아, 국밥이 너무 뜨거워서 눈물 나네! 하민준이 친구래, 친구! 이거 녹음할걸!', f: 'tears' },
    { s: 'minjun', t: '안 울어도 돼. 너는 원래 1번이야.', f: 'smile' },
  ] },

  // 친구 일상: 책으로 하는 연애 상담 (partner=other 판 / 연인 없는 판)
  { id: 'minjun_fl1', slot: 'daily', when: 'route=friend,seen:minjun_f2', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 민준이 책을 펼쳐 내민다. 형광펜이 칠해진 쪽이다.' },
    { s: 'minjun', t: '친구 장 3절. "친구가 외로워 보이면 밥 사 주기." 오늘 밥 살게.', f: 'neutral', alt: [
      { when: 'partner=other', t: '{partner과} 잘 지내? 책에 친구 연애엔 의견 말고 질문만 하래. 그래서 질문. 행복해?' } ] },
    { s: 'minjun', t: '…외로워 보여서 사는 건 아니야. 그냥 나 배고파.', f: 'neutral', alt: [
      { when: 'partner=other', t: '싸우면 말해. 해결은 못 해 줘도 감자튀김은 튀겨 줄게.', f: 'smile' } ] },
    { n: '민준이 형광펜 뚜껑을 닫는다. 다음 쪽 모서리를 미리 접어 둔다.' },
  ] },
);

STORY.react.minjun.push(
  // 설렘이 높았던 민준: 패티를 한 장 더 굽다가 멈춘다
  { id: 'react_minjun_hi', on: 'dating-hi', when: 'partner=other', loc: 'grill', place: '그릴 앞', nodes: [
    { s: 'minjun', t: '…응. 축하해.', f: 'neutral' },
    { n: '민준이 철판에 패티를 한 장 더 올리려다 멈춘다. 집게를 든 채로.' },
    { s: 'minjun', t: '이건 그냥 버릇이야. 신경 쓰지 마.', f: 'neutral' },
    { s: 'minjun', t: '{partner이} 너한테 잘해 주면 돼. 그거면 돼.', f: 'neutral' },
  ] },
  // 응원
  { id: 'react_minjun_lo', on: 'dating-lo', when: 'partner=other', loc: 'grill', place: '그릴 앞', nodes: [
    { s: 'minjun', t: '알아. 둘이 계속 눈 마주쳤어. 나도 그건 봐.', f: 'neutral' },
    { s: 'minjun', t: '축하해. {partner이} 좋아하는 메뉴 알려 줘. 직원 식사 그걸로 구울게.', f: 'smile' },
  ] },
  // 대헌이 사귀게 되었을 때 친구의 축하
  { id: 'react_minjun_daeheon', on: 'dating', about: 'daeheon', when: 'partner=other', loc: 'grill', place: '그릴 앞', nodes: [
    { s: 'minjun', t: '대헌이 요즘 시끄러워. 원래 시끄러운데, 두 배.', f: 'neutral' },
    { s: 'minjun', t: '…축하해. 걔 오래 좋아해 줘. 좋은 놈이야. 시끄러운 거 빼고.', f: 'smile' },
  ] },
);
