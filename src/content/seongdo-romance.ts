import { STORY } from './story';
// seongdo: 4단계 연애 길 장면과 반응 조각 (design/gdd/romance-branches.md 3.3, 3.4). 작성 형식: design/narrative/script-format.md
// 장면의 slot · gate · when · once 는 설계서의 조건을 옮겨 둔 것이다. 바꾸려면 설계서와 같이 바꾼다.
// 연애 길 장면은 모두 이야기 9 뒤(= banmal_seongdo 뒤)라 성도의 t 는 반말이다. 근무로 들어가는 마지막 줄만 존댓말(work).
// 반응 조각은 말을 놓기 전에도 나올 수 있어 존댓말이 기본이고, alt 'flag:banmal_seongdo' 가 반말 판이다.
// 답 장면(seongdo_ans)에는 once 를 두지 않는다: 보류 뒤 다시 열리는 답(route=held 갈래)이 같은 장면이라서. 길이 정해지면 문(gate)이 닫힌다.
// 표시: 읽는 것 sd_receipt(7) · sd_tteok(b6) · sd_legs(이야기 1) · sd_honest(이야기 2) · sd_stay(이야기 3) · inc_absent(사건)
//       세우는 것 sd_gym_go · sd_gym_think(rd5 → dl2). 약속 sd_secret(ans) · sd_plan(rd1 → rd3) · sd_log(rd4) · sd_nohide(h1)

STORY.arc.seongdo.push(
  // 막힘: 다정함이 흔해서 믿음이 늦게 오는 사람
  { id: 'seongdo_q', slot: 'after', gate: 'blocked', once: true, when: 'trust<18', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 관철이 의자에 앉아 있고, 성도가 뒤에 서서 어깨를 꾹꾹 누른다. "여기 뭉친 거 보이죠? 조금만 버티세요!"' },
    { n: '관철이 고맙다며 나가고 나서야 성도가 {name} 쪽을 돌아본다. 손에서 파스 냄새가 난다.' },
    { s: 'seongdo', t: '봤지? 나 원래 다 이래. 누가 뭉쳐 있으면 손이 먼저 가.', f: 'smile' },
    { s: 'seongdo', t: '그래서 너한텐 더 조심스러워. 똑같이 해 버리면 네가 헷갈릴까 봐.', f: 'neutral' },
    { s: 'seongdo', t: '다들 나보고 다정하대. 근데 다정한 거랑 믿을 만한 건 다르잖아. 그건 시간 들여서 보여 줄게.', f: 'neutral' },
    { c: [
      { t: '천천히 보여 줘요. 보고 있을게요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'seongdo', t: '응. 오늘부터 일지 쓴다? 믿음 쌓기 일지. 하루에 한 줄씩.', f: 'smile' } ] },
      { t: '관철 씨 어깨는 괜찮대요?', aff: 1, ax: { close: 1 }, then: [
        { s: 'seongdo', t: '…그걸 먼저 묻는구나. 너 그런 데서 점수 따는 거 알아?', f: 'surprised' } ] },
    ] },
  ] },

  // 답: 옥상, 체크리스트의 마지막 칸. 기본 = 처음 대답 / route=held = 다시 열린 대답 / partner=other = 친구판
  { id: 'seongdo_ans', slot: 'card', gate: 'ans', card: { label: '성도에게 대답하러 가기' }, loc: 'rooftop', place: '매장 옥상', nodes: [
    { n: '매장 옥상. 성도가 난간에 기대 있다. 클립보드를 들고, 아무도 안 기다린 사람처럼 하늘만 본다.', alt: [
      { when: 'partner=other', n: '매장 옥상. 성도가 난간에 기대 있다. 클립보드를 옆구리에 끼고, 계단 소리에 먼저 웃는다.' },
      { when: 'route=held', n: '매장 옥상. 성도가 난간에 기대 있다. 빈손을 주머니에 넣었다 뺐다 한다. 클립보드는 발밑에 있다.' } ] },
    { s: 'seongdo', t: '어, 왔어? 나 그냥 바람 쐬러 올라온 거야. 진짜로. 스트레칭하러.', f: 'flustered', alt: [
      { when: 'partner=other', t: '왔어? 너 요즘 얼굴 좋더라. {partner이} 잘해 주나 봐.', f: 'smile' },
      { when: 'route=held', t: '왔네. 기다리는 동안 플랭크로 치면 몇 세트인지 세다가 말았어.', f: 'smile' } ] },
    { n: '말하는 동안 성도의 발뒤꿈치가 올라갔다 내려간다. 카프 레이즈다. 열두 번째쯤에서 스스로 멈춘다.' },
    { n: '클립보드에는 그 체크리스트가 그대로 끼워져 있다. 맨 아래 "다음 과정: 한성도" 옆 네모 칸이 비어 있다.' },
    { s: 'seongdo', t: '아, 이거? 그냥 들고 다니는 거야. 손이 덜 심심해서.', f: 'shy', alt: [
      { when: 'partner=other', t: '이 칸 말이야. 오늘은 내 손으로 마무리하려고 들고 왔어.', f: 'neutral' },
      { when: 'route=held', t: '이 칸 아직 비어 있어. 지웠다 썼다 해서 종이가 얇아졌어.', f: 'neutral' } ] },
    { s: 'seongdo', t: '그날 사귀자는 말은 아껴 둔다고 했잖아. 그 말, 아직도 아끼는 중이야.', f: 'neutral', alt: [
      { when: 'partner=other', t: '그래도 이 칸은 안 지울 거야. 좋아했던 기록이니까. 트레이너는 기록 안 버려.', f: 'neutral' },
      { when: 'route=held', t: '미뤄 달라고 했던 날 이후로, 나 이 칸 앞에서 펜 한 번도 안 들었어.', f: 'neutral' } ] },
    { s: 'seongdo', t: '그날 네가 안 받은 영수증, 아직 내 지갑에 있다? 버리지도 못하고.', f: 'shy', when: 'flag:sd_receipt,route!=held' },
    { s: 'seongdo', t: '분식집 떡볶이 한 입, 그 비밀도 아직 지키는 중이야. 나 입 무거워.', f: 'smile', when: 'flag:sd_tteok,route!=held' },
    { c: [
      { t: '펜 좀 빌려줄래요?', aff: 2, ax: { trust: 1, close: 1 }, then: [
        { n: '성도가 볼펜을 내민다. 뚜껑까지 열어서.' },
        { s: 'seongdo', t: '…뭐 쓰게? 아, 아니다. 묻지 말자.', f: 'flustered' } ] },
      { t: '기다리게 해서 미안해요.', when: 'partner=none', aff: 2, ax: { trust: 2 }, then: [
        { s: 'seongdo', t: '미안할 거 없어. 그동안 나 근무 엄청 열심히 했어. 잡생각 나면 바닥 닦았거든.', f: 'smile' } ] },
      { t: '먼저 말 꺼내 줘서 고마워요.', when: 'partner=other', aff: 2, ax: { close: 2 }, then: [
        { s: 'seongdo', t: '고맙긴. 트레이너는 원래 끝맺음까지가 일이야.', f: 'smile' } ] },
    ] },
    { s: 'seongdo', t: '이 칸 채우는 건 내가 아니야. 오늘은 네 차례.', f: 'neutral', alt: [
      { when: 'partner=other', t: '이 칸은 네가 정리해 줘. 그래야 나도 다음 과정으로 가.' } ] },
    { n: '성도가 클립보드를 {name}에게 넘기고 휙 돌아선다. 난간 쪽으로, 등을 보인다.' },
    { s: 'seongdo', t: '나 안 봐. 쓰는 동안 안 볼게. 보면 표정 관리 못 해.', f: 'shy', alt: [
      { when: 'partner=other', t: '천천히 써. 무슨 말이든 괜찮아. 진짜야.', f: 'neutral' } ] },
    { n: '볼펜이 종이를 긁는 소리. 성도의 어깨가 그 소리에 맞춰 조금씩 올라간다.' },
    { n: '성도가 등 뒤로 손가락을 접는다. 열까지 세고, 다시 하나부터.' },
    { s: 'seongdo', t: '…다 썼어? 아직? 나 지금 숨 참고 있어. 이거 운동 아니야.', f: 'flustered', alt: [
      { when: 'partner=other', t: '다 썼으면 말로 해 줘. 글씨는 나중에 혼자 볼게.', f: 'neutral' } ] },
    { c: [
      { t: '그 칸, 제가 채울게요.', when: 'partner=none', route: 'dating', aff: 4, ax: { trust: 1, heart: 3 },
        promise: { id: 'sd_secret', keep: 'after:seongdo', days: 7, memo: '퇴근하면 성도 부르기' }, then: [
        { n: '성도가 돌아본다. 칭찬이 나올 차례인데 입만 열렸다 닫힌다. 대신 {name}의 손을 잡는다. 꽉.' },
        { s: 'seongdo', t: '…말이 안 나와. 나 칭찬 말고는 할 줄 아는 말이 없나 봐.', f: 'tears' },
        { s: 'seongdo', t: '하나만 정하자. 근무 중엔 비밀. 교육생 편애한다고 소문나면 나 큰일 나.', f: 'smile' },
        { s: 'seongdo', t: '대신 퇴근하면 나 불러. 그건 숨길 생각 없어.', f: 'happy' } ] },
      { t: '수료는 조금만 미뤄 줘요.', when: 'partner=none,route=none', route: 'held', aff: 2, ax: { trust: 2 }, then: [
        { s: 'seongdo', t: '응, 미룰게. 플랭크 사 분 하는 사람이라고 했잖아. 기억하지?', f: 'smile' },
        { s: 'seongdo', t: '이 칸은 안 지우고 비워 둘게. 대신 피해 다니지만 마.', f: 'neutral' } ] },
      { t: '친구로, 계속 옆에 있을게요.', route: 'friend', aff: 1, ax: { trust: 1 }, then: [
        { s: 'seongdo', t: '…응. 정확하게 말해 줘서 고마워. 그거 진짜 어려운 건데.', f: 'neutral' },
        { n: '성도가 클립보드를 받아 그 칸에 동그라미를 그린다. 지우지 않는다. 옆에 "수료 완료"라고 적는다.' },
        { s: 'seongdo', t: '이 과정은 수료. 대신 1호 회원 자리는 못 뺏어. 알았지?', f: 'smile' } ] },
    ] },
    { n: '내려가는 계단. 앞서가던 성도가 한 칸 아래에서 돌아본다.' },
    { s: 'seongdo', t: '바람 차다, 들어가자. …오늘 올라와 줘서 고마워. 진짜로.', f: 'smile' },
  ] },

  // 사귄 첫 약속: PT 일지처럼 짠 데이트가 비에 무너진다
  { id: 'seongdo_rd1', slot: 'weekend', when: 'route=dating', once: true, loc: 'eaves', place: '편의점 처마', nodes: [
    { n: '토요일 아침, 공원 입구. 성도가 접힌 종이를 편다. 맨 위에 "1회차 데이트 프로그램"이라고 적혀 있다.' },
    { s: 'seongdo', t: '워밍업은 산책, 본운동은 맛집, 쿨다운은 카페. 칼로리 계산까지 끝냈어.', f: 'happy' },
    { s: 'seongdo', t: '산책은 이십 분만 잡았어. 첫날 다리가 네 다리가 아니라며. 그거 아직 기억해.', f: 'smile', when: 'flag:sd_legs' },
    { s: 'seongdo', t: '데이트는 처음 짜 보는데, PT 일지랑 구조가 똑같더라. 이상하게 마음이 편해.', f: 'smile' },
    { n: '산책 십 분째. 하늘이 갑자기 어두워진다. 첫 빗방울이 종이 위 "본운동" 글자에 떨어진다.' },
    { s: 'seongdo', t: '어? 예보에 없었는데. 아니, 있었나. 나 강수 확률은 안 봤어. 칼로리만 봤어.', f: 'surprised' },
    { n: '둘이 뛴다. 제일 가까운 지붕은 공원 앞 편의점 처마다. 종이는 성도 주머니에서 반쯤 젖었다.' },
    { s: 'seongdo', t: '…다 망했다. 맛집 예약 열두 시인데 여기서 이십 분이야. 이 비에.', f: 'annoyed' },
    { c: [
      { t: '계획대로 가요. 뛰면 돼요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'seongdo', t: '너 지금 나보다 더 트레이너 같았어. …근데 신발 젖으면 물집 잡혀. 그건 안 돼.', f: 'smile' } ] },
      { t: '계획은 버려요. 여기 좋은데요.', aff: 2, ax: { heart: 2 }, then: [
        { n: '성도가 젖은 종이를 내려다본다. 한참 보다가 반으로 접어 주머니에 넣는다.' },
        { s: 'seongdo', t: '…계획을 버린 건 처음인데. 생각보다 안 아프네.', f: 'smile' } ] },
    ] },
    { n: '비는 그칠 생각이 없다. 성도가 폰으로 식당 예약을 취소한다. 엄지가 한참 망설인다.' },
    { n: '편의점 안. 성도가 컵라면 두 개를 들고 영양 성분표를 읽다가, 그냥 계산대에 올린다.' },
    { s: 'seongdo', t: '오늘은 나트륨 안 볼래. 데이트니까. …이 말 하는 데 용기 엄청 냈어.', f: 'shy' },
    { n: '처마 밑 플라스틱 의자 둘. 김이 올라온다. 빗줄기가 차양을 고르게 두드린다.' },
    { s: 'seongdo', t: '근데 있잖아. 계획한 거 하나도 못 했는데, 지금이 제일 좋아.', f: 'smile' },
    { s: 'seongdo', t: '회원들한텐 맨날 계획이 전부라고 했거든. 그 말 취소. 너한테만.', f: 'shy' },
    { n: '성도의 젖은 앞머리에서 물방울이 떨어진다. 컵라면 뚜껑 위로 똑.' },
    { c: [
      { t: '다음 계획은 제가 짜 올게요.', aff: 3, ax: { trust: 2, close: 1 },
        promise: { id: 'sd_plan', keep: 'weekend:seongdo', days: 10, memo: '다음 데이트는 내가 짜 오기' }, then: [
        { s: 'seongdo', t: '진짜? 그럼 나 그날은 아무것도 안 챙겨 간다. 물통도.', f: 'happy' },
        { s: 'seongdo', t: '…물통은 챙길게. 그건 버릇이라.', f: 'smile' } ] },
      { t: '(앞머리 물기를 털어 준다)', aff: 3, ax: { heart: 3 }, then: [
        { n: '{name}의 손가락이 성도의 앞머리를 털어 낸다. 성도가 젓가락을 든 채로 굳는다.' },
        { s: 'seongdo', t: '…지금 면 불어. 근데 움직이기 싫어.', f: 'flustered' } ] },
    ] },
    { s: 'seongdo', t: '비 그치면 걷자. 계획에 없는 쪽으로.', f: 'happy' },
  ] },

  // 근무 중 숨김: 칭찬을 줄였더니 오히려 티가 난다 (cast 성도·민준)
  { id: 'seongdo_rd2', slot: 'before', when: 'route=dating,since>=3', once: true, cast: ['seongdo', 'minjun'], loc: 'crewroom', place: '크루룸', nodes: [
    { n: '출근 전 크루룸. 성도가 오늘 근무표를 보며 이름마다 한마디씩 붙인다. 소리 내서.' },
    { s: 'seongdo', t: '광식 씨 어제 포스 실수 0! 관철 씨 응대 만점! 민준 씨 패티는 원래 예술이고!', f: 'happy' },
    { n: '민준이 사물함 앞에서 모자를 쓴다. 듣는 기색은 없다.' },
    { n: '근무표의 {name} 칸에서 성도의 목소리가 뚝 끊긴다. 볼펜 끝으로 칸을 두 번 톡톡 치고 넘어간다.' },
    { s: 'seongdo', t: '…다음. 오늘 날씨 좋다!', f: 'flustered' },
    { s: 'minjun', t: '성도 씨.', f: 'neutral' },
    { s: 'minjun', t: '오늘 {name} 씨한테만 칭찬 안 했어요. 어제도. 그저께도.', f: 'neutral' },
    { s: 'seongdo', t: '어? 아, 그건 {name이} 너무 잘해서. 잘하는 건 굳이 말 안 해도….', f: 'flustered' },
    { s: 'minjun', t: '사흘 전엔 했어요. 포장 각 잡혔다고. 세 번.', f: 'neutral' },
    { s: 'seongdo', t: '…그걸 세셨어요?', f: 'surprised' },
    { c: [
      { t: '(모른 척 앞치마를 맨다)', aff: 1, ax: { close: 1 }, then: [
        { n: '{name이} 앞치마 끈을 등 뒤에서 묶는다. 매듭이 두 번 꼬인다.' },
        { s: 'minjun', t: '…끈 꼬였어.', f: 'neutral' } ] },
      { t: '(성도에게 평소처럼 하라고 눈짓한다)', aff: 2, ax: { trust: 2 }, then: [
        { n: '눈짓을 받은 성도가 헛기침을 한다. 한 번, 두 번.' },
        { s: 'seongdo', t: '{name}! 어제 마감 정리 최고였어. 진짜로. 끝!', f: 'happy' } ] },
    ] },
    { n: '민준이 사물함을 닫고 나가다 문틀에서 멈춘다.' },
    { s: 'minjun', t: '숨기는 거면, 칭찬을 더 하는 게 나아요. 성도 씨는 안 하면 티 나요.', f: 'neutral', to: 'seongdo' },
    { n: '문이 닫힌다. 성도가 이마에 손바닥을 댄다.' },
    { s: 'seongdo', t: '들켰다. 민준 씨한테. 제일 눈치 없을 줄 알았는데.', f: 'shy' },
    { n: '성도가 근무표의 {name} 칸에 작은 별을 그렸다가, 손가락으로 문질러 흐리게 만든다.' },
    { c: [
      { t: '민준 씨는 말 안 할 거예요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'seongdo', t: '응, 그건 알아. 그 사람 말 아끼는 건 나보다 잘해.', f: 'smile' } ] },
      { t: '내일부터 칭찬 세 번씩 해 줘요.', aff: 2, ax: { heart: 2 }, then: [
        { s: 'seongdo', t: '세 번? 다섯 번 할래. 네 건 원래 다섯 번어치야.', f: 'happy' } ] },
    ] },
    { s: 'seongdo', t: '자, 문 열면 다시 존댓말이에요. {name} 씨, 오늘도 잘 부탁해요!', f: 'work' },
  ] },

  // 갈등: 새 신입 교육에 매달린 성도가 약속을 잊는다
  { id: 'seongdo_rd3', slot: 'after', gate: 'conflict', when: 'route=dating,seen:seongdo_rd2', once: true, loc: 'hall', place: '마감 후 홀', nodes: [
    { n: '마감 후 홀. 불이 반쯤 꺼진 카운터에서 성도가 아직 새 신입 옆에 서 있다. 오십 줄의 신입이 포스 화면을 손가락 하나로 누른다.' },
    { n: '성도의 목소리가 홀 끝까지 들린다. "잘하셨어요! 한 번만 더 해 볼까요? 하나만 더!"' },
    { n: '벽시계는 열 시 사십 분. 오늘 저녁은 둘이 국수를 먹으러 가기로 한 날이다. 사흘 전, 성도가 자기 폰 달력을 직접 보여 줬다.', alt: [
      { when: 'kept:sd_plan', n: '벽시계는 열 시 사십 분. 이번 주 계획표도 {name이} 짜 왔다. 오늘 칸에는 "저녁, 국수"라고 적혀 있다.' } ] },
    { n: '신입이 인사하고 나간다. 성도가 기지개를 켜며 돌아보다가, 앞치마를 벗은 {name을} 발견한다.' },
    { s: 'seongdo', t: '어, 아직 있었어? 먼저 가지. 오늘 박 선생님 포스 진도가 영 안 나가서….', f: 'smile' },
    { n: '성도의 눈이 {name}의 손에 들린 우산으로, 이미 갈아 신은 운동화로 간다. 말이 멈춘다.' },
    { s: 'seongdo', t: '…아. 국수.', f: 'surprised' },
    { s: 'seongdo', t: '미안! 진짜 까먹었어. 박 선생님 진도가 늦어서 내가 더 붙어 있어야 했어.', f: 'flustered' },
    { s: 'seongdo', t: '다 챙겨야 해서 그래. 알지? 트레이너가 원래….', f: 'smile' },
    { n: '성도가 웃는다. 늘 하던 그 웃음이다.' },
    { c: [
      { t: '서운해요. 지금 말할게요.', aff: 2, ax: { trust: 2, strain: 1 }, then: [
        { n: '성도의 웃음이 천천히 내려간다.' },
        { s: 'seongdo', t: '…응. 들을게. 웃으면서 넘기려던 거, 그거 나쁜 버릇이다.', f: 'neutral' } ] },
      { t: '괜찮아요. 일이잖아요.', aff: 0, ax: { strain: 2 }, then: [
        { s: 'seongdo', t: '그치? 역시 넌 알아줄 줄 알았어.', f: 'smile' },
        { n: '성도가 박수를 한 번 치고 가방을 든다. 그 손이 문고리 앞에서 멈칫한다.' } ] },
      { t: '저도 교육생 할까요, 그럼?', aff: 1, ax: { heart: 1, strain: 1 }, then: [
        { s: 'seongdo', t: '…어?', f: 'surprised' },
        { s: 'seongdo', t: '농담인데 농담 아니지, 그거. 지금 나 되게 아프게 맞았다.', f: 'neutral' } ] },
    ] },
    { s: 'seongdo', t: '…나 방금 무슨 짓 했는지 알 것 같아. 늦게 알아서 미안.', f: 'neutral' },
    { s: 'seongdo', t: '너도 저번에 계획 하나 못 지켰잖아, 하고 넘기려 했어. 방금 머릿속에서. 그게 더 치사하다.', f: 'neutral', when: 'broken:sd_plan' },
    { s: 'seongdo', t: '지난번엔 네가 짜 온 계획대로 다 했잖아. 이번엔 내가 날렸네.', f: 'shy', when: 'kept:sd_plan' },
    { s: 'seongdo', t: '저번에 결근 대타 났을 때도 네가 버텼잖아. 넌 늘 버텨 주니까, 내가 너를 맨 뒤에 둔 거야.', f: 'neutral', when: 'mem:inc_absent<=14' },
    { s: 'seongdo', t: '다 똑같이 챙기는 게 내 장점인 줄 알았어. 근데 너한텐 그게 단점이 되네.', f: 'neutral' },
    { n: '홀 불이 하나 더 꺼진다. 성도가 카운터에 손을 짚는다.' },
    { c: [
      { t: '내일 국수, 다시 가요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'seongdo', t: '응. 박 선생님은 오전 조로 바꿔 달라고 할게. 정태 매니저한테 내가 직접.', f: 'neutral' } ] },
      { t: '오늘은 그냥 집에 갈게요.', aff: 1, ax: { trust: 1, strain: 1 }, then: [
        { s: 'seongdo', t: '…응. 데려다줄게, 는 지금 말하면 안 되겠지.', f: 'neutral' },
        { n: '성도가 문을 잡아 준다. 따라 나오지는 않는다.' } ] },
    ] },
    { s: 'seongdo', t: '오늘 밤에 생각 좀 할게. 웃음으로 덮지 않고.', f: 'neutral' },
  ], bonus: [
    { n: '불을 끄던 성도가 평가표 앞에서 멈춘다.' },
    { s: 'seongdo', t: '오늘 평가 좋네. 칭찬하고 싶은데, 오늘은 그 말로 넘어가면 안 될 것 같아.', f: 'shy' },
  ] },

  // 화해: 약속 일지
  { id: 'seongdo_rd4', slot: 'after', when: 'route=dating,seen:seongdo_rd3', once: true, loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 성도가 탁자 위에 새 공책을 올려놓는다. 표지에 네임펜으로 "약속 일지".' },
    { n: '성도 눈 밑이 거뭇하다. 머리는 감고 왔는데 물기가 덜 말랐다.' },
    { s: 'seongdo', t: '어제 집 가서 한숨도 못 잤어. 대신 이거 만들었어.', f: 'neutral' },
    { n: '첫 장에 칸이 그어져 있다. 약속한 날, 상대, 지켰는지. PT 일지와 같은 양식이다.' },
    { s: 'seongdo', t: '나 누구한테나 다정한 거, 그건 못 고칠 것 같아. 고치면 내가 아니야.', f: 'neutral' },
    { s: 'seongdo', t: '대신 순서는 정할 수 있어. 너랑 한 약속이 일지 맨 위야. 나머지는 그다음.', f: 'neutral' },
    { s: 'seongdo', t: '너 예전에 힘들면 힘들다고 해도 된다고 했잖아. 그 말 꺼내 쓸게. 어제 나 힘들었어. 내가 망쳐서.', f: 'neutral', when: 'flag:sd_honest' },
    { c: [
      { t: '맨 위는 좀 부담스러운데요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'seongdo', t: '부담 가져. 그거 노린 거야.', f: 'smile' } ] },
      { t: '어제 국수 칸은요?', aff: 2, ax: { trust: 2 }, then: [
        { n: '성도가 페이지를 넘긴다. 어제 날짜 옆에 빨간 펜으로 "못 지킴. 내 잘못."' },
        { s: 'seongdo', t: '안 지울 거야. 이거 보면서 다시는 안 하려고.', f: 'neutral' } ] },
    ] },
    { s: 'seongdo', t: '어제 그 웃음, 다시 생각해 봤어. 너한텐 그게 "괜찮아"가 아니라 "나중에"였더라.', f: 'neutral' },
    { s: 'seongdo', t: '박 선생님은 오전 조로 옮겼어. 정태 매니저가 "진작 말씀하시지" 하더라.', f: 'smile' },
    { s: 'seongdo', t: '그리고 하나 더. 웃으면서 넘기는 거, 너한텐 안 할게.', f: 'neutral' },
    { s: 'seongdo', t: '서운하면 서운한 얼굴로 있을게. 너도 그래 줘. 괜찮은 척은 그만.', f: 'neutral' },
    { s: 'seongdo', t: '나 이런 거 처음이야. 좋아하는 사람한테 하는 반성. 진도가 느려도 봐줘.', f: 'shy' },
    { n: '성도가 볼펜을 내민다. 이번엔 뚜껑을 열어 주지 않는다.' },
    { c: [
      { t: '(손을 내민다)', aff: 3, ax: { heart: 3 }, then: [
        { n: '성도가 볼펜 대신 그 손을 잡는다. 굳은살 박인 손바닥이 따뜻하다.' },
        { s: 'seongdo', t: '…펜 말고 이걸 달라는 거였어? 그럼 이것도 적을게. 오늘, 손.', f: 'shy' } ] },
      { t: '일지에 제 칸도 만들어요.', aff: 3, ax: { trust: 3 },
        promise: { id: 'sd_log', keep: 'after:seongdo', days: 5, memo: '성도랑 약속 일지 같이 쓰기' }, then: [
        { n: '{name이} 다음 장에 줄을 긋는다. 성도가 그 칸 위에 자기 이름을 써 넣는다.' },
        { s: 'seongdo', t: '좋다. 이제 둘이 쓰는 일지야. 나만 혼나는 거 아니야?', f: 'happy' } ] },
    ] },
    { n: '창밖으로 배달 바이크 소리가 멀어진다. 크루룸에 둘만 남는다.' },
    { s: 'seongdo', t: '이번 주 첫 칸은 국수야. 다시. 이번엔 내가 예약했어.', f: 'smile' },
    { s: 'seongdo', t: '…애교는 다음 장부터 다시 할게. 오늘은 좀 진지하고 싶었어.', f: 'shy' },
  ], bonus: [
    { s: 'seongdo', t: '오늘 평가 봤어? 둘 다 잠 못 잔 날인데. 우리 체력 좋다.', f: 'smile' },
  ] },

  // 위기 → 장기: 헬스장 팀장 제안
  { id: 'seongdo_rd5', slot: 'after', when: 'route=dating,since>=15,seen:seongdo_rd4', once: true, loc: 'street', place: '헬스장 앞', nodes: [
    { n: '퇴근길. 성도가 헬스장 건물 앞에서 걸음을 멈춘다. 2층 창문이 환하다. 이제는 밤에도 회원이 꽤 있다.' },
    { s: 'seongdo', t: '관장님이 오늘 전화했어. 평일 저녁 수업까지 맡아 달래. 팀장 자리로.', f: 'neutral' },
    { s: 'seongdo', t: '월급도 꽤 오르고, 수업도 내 이름 걸고 짤 수 있대.', f: 'neutral' },
    { n: '성도가 폰 화면을 보여 준다. 계약서 사진이다. 시작일 칸이 비어 있다.' },
    { s: 'seongdo', t: '그럼 골든번 근무를 줄여야 돼. 저녁 수업이 마감이랑 다 겹치거든.', f: 'neutral' },
    { c: [
      { t: '성도 씨는 어떻게 하고 싶어요?', aff: 2, ax: { trust: 2 }, then: [
        { s: 'seongdo', t: '…그걸 먼저 물어봐 주네. 다들 월급부터 묻던데.', f: 'surprised' } ] },
      { t: '축하해요. 제안받은 것부터요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'seongdo', t: '고마워. 근데 축하받으니까 더 헷갈린다. 가야 될 것 같아서.', f: 'shy' } ] },
    ] },
    { n: '버스 한 대가 정류장을 그냥 지나간다. 둘 다 타지 않는다.' },
    { s: 'seongdo', t: '솔직히 말할게. 네가 가지 말라면 나 안 갈 거야.', f: 'neutral' },
    { n: '말해 놓고 성도가 입을 다문다. 2층 창문을 한참 올려다본다.' },
    { s: 'seongdo', t: '…아니다. 방금 말 무를게.', f: 'neutral' },
    { s: 'seongdo', t: '그건 너한테 짐을 넘기는 거잖아. 나중에 힘들 때마다 네 탓 하게 될지도 몰라. 그건 싫어.', f: 'neutral' },
    { s: 'seongdo', t: '이건 내가 정해야지. 대신 정하는 동안 옆에 있어 줘.', f: 'neutral' },
    { s: 'seongdo', t: '이제 너도 트레이너잖아. 내가 저녁에 빠져도 신입들은 너한테 배우면 돼. 그게 좀 웃기고 좋아.', f: 'smile', when: 'rank>=trainer' },
    { s: 'seongdo', t: '지갑 정리하다 그 영수증 또 봤어. 이사를 가든 이직을 하든, 그건 버리는 칸에 안 들어가.', f: 'shy', when: 'flag:sd_receipt' },
    { c: [
      { t: '가 봐요. 저는 여기 있을게요.', aff: 3, ax: { trust: 3 }, flag: 'sd_gym_go', then: [
        { s: 'seongdo', t: '가 볼게. 저녁 수업만 맡을래. 낮엔 여기 있을 거야. 내가 수료시킨 사람이 있잖아.', f: 'smile' } ] },
      { t: '같이 고민해요. 오늘 안 정해도 돼요.', aff: 3, ax: { close: 3 }, flag: 'sd_gym_think', then: [
        { s: 'seongdo', t: '응. 관장님한텐 한 달 달라고 할게. 한 달이면 근육도 붙어.', f: 'smile' } ] },
    ] },
    { s: 'seongdo', t: '어떻게 되든 일지 맨 위 칸은 안 바뀌어. 그건 정했어.', f: 'neutral' },
    { n: '2층 창문의 불이 하나씩 꺼진다. 성도가 {name}의 옷깃을 바로잡아 주고, 그 손을 바로 내리지 않는다.' },
    { s: 'seongdo', t: '가자. 오늘은 내가 버스 한 정거장 먼저 내릴게. 너네 집 쪽으로.', f: 'happy' },
  ], bonus: [
    { s: 'seongdo', t: '아, 오늘 평가 A였지. 관장님한테 자랑했어. 내 1호 회원이 일을 이렇게 잘한다고.', f: 'smile' },
  ] },

  // 연인 일상 1: 마감 후 스트레칭 (vary 로 회차마다 다른 줄)
  { id: 'seongdo_dl1', slot: 'daily', when: 'route=dating,seen:seongdo_rd1', loc: 'hall', place: '마감 후 홀', nodes: [
    { n: '마감 후 홀. 의자를 다 올리고 나서 성도가 {name을} 부른다. "쿨다운 하고 가."', vary: [
      { n: '마감 후 홀. 성도가 폼롤러 두 개를 바닥에 내려놓는다. "오늘은 이걸로 풀자."' },
      { n: '마감 후 홀. 성도가 테이블 하나만 의자를 안 올리고 남겨 뒀다. 둘이 앉을 자리다.' } ] },
    { s: 'seongdo', t: '손목 줘 봐. 하루 종일 집게 잡았지? 여기, 여기 뭉쳤네.', f: 'smile', vary: [
      { t: '오늘은 어깨. 상자 들 때 왼쪽만 올라가더라. 내가 다 봤어.' },
      { t: '오늘은 종아리. 피크 때 까치발 들고 다녔잖아. 그것도 봤어.' } ] },
    { n: '성도가 {name}의 손목을 잡고 천천히 돌린다. 엄지가 맥 짚는 자리에 머문다.' },
    { s: 'seongdo', t: '…스트레칭이야. 진짜야. 맥박 재는 거 아니고. 근데 좀 빠르다?', f: 'flustered', vary: [
      { t: '이건 근무 끝난 사람만 받는 서비스야. 다른 크루는 유료.', f: 'smile' },
      { t: '오늘 상태 좋다. 칭찬 하나 적립. 열 개 모이면 국수.', f: 'happy' } ] },
    { n: '불 꺼진 홀에 숫자 세는 소리만 난다. 하나, 둘. 열을 넘어서도 성도는 멈추지 않는다.' },
  ] },

  // 연인 일상 2: 출근길 셰이크 두 병
  { id: 'seongdo_dl2', slot: 'before', when: 'route=dating,seen:seongdo_rd2', gapDays: 6, loc: 'street', place: '출근길', nodes: [
    { n: '출근길, 매장 앞 횡단보도. 성도가 셰이크 병 두 개를 들고 서 있다. 하나에 포스트잇이 붙어 있다.' },
    { s: 'seongdo', t: '네 거. 초코 말고 바나나. 저번에 초코 먹고 표정 안 좋았잖아.', f: 'smile', alt: [
      { when: 'flag:sd_gym_go', t: '어제 저녁 수업 끝나고 갈아 둔 거야. 남은 거 아니고, 처음부터 네 몫이야.' } ] },
    { n: '포스트잇에는 덤벨 그림이 있다. 덤벨 양 끝이 어쩐지 하트 모양이다.' },
    { c: [
      { t: '덤벨이 좀 하트 같은데요?', aff: 1, ax: { heart: 1 }, then: [
        { s: 'seongdo', t: '…그렇게 보이면 그런 거야. 반박 안 할래.', f: 'shy' } ] },
      { t: '잘 마실게요. 고마워요.', aff: 1, ax: { close: 1 }, then: [
        { s: 'seongdo', t: '응. 남기지 마. 단백질은 귀해.', f: 'smile' } ] },
    ] },
    { s: 'seongdo', t: '자, 문 열면 우리 존댓말. …{name} 씨, 오늘도 화이팅이에요!', f: 'work' },
  ] },

  // 기념일: 체크리스트에 칸 하나 더 (vary 4)
  { id: 'seongdo_anniv', slot: 'after', gate: 'anniv', when: 'route=dating', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후. 성도가 그 체크리스트를 꺼낸다. "다음 과정: 한성도" 밑으로 칸이 줄줄이 늘어 있다.' },
    { s: 'seongdo', t: '오늘 칸 하나 더 그린다. 이름은… "같이 비 맞기 완료".', f: 'smile', vary: [
      { t: '이번 칸 이름은 "싸우고 화해하기 수료". 이거 따기 진짜 어려웠다.' },
      { t: '오늘 칸은 "서로 반찬 뺏어 먹기 자격증". 실기 만점.' },
      { t: '이번엔 그냥 "{weeks}주 차". 이름 짓다 포기했어. 숫자가 제일 예쁘더라.' } ] },
    { n: '성도가 칸을 그리고 그 안에 작은 별을 칠한다. 다 칠할 때까지 말이 없다.' },
    { s: 'seongdo', t: '이 과정은 수료 없다고 했잖아. 칸이 모자라면 뒷장에 계속 그리면 돼.', f: 'neutral', vary: [
      { t: '종이 다 차면 클립보드 새로 살게. 그건 경비 처리 안 되겠지?', f: 'smile' } ] },
    { s: 'seongdo', t: '다음 칸도 너랑 그릴 거야. 예약.', f: 'happy' },
  ] },

  // 보류 중: 기다리는 사람, 피하지 않기
  { id: 'seongdo_h1', slot: 'after', when: 'route=held', once: true, loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '마감 후 뒷문 골목. 쓰레기봉투를 내놓고 돌아서던 성도가 {name과} 눈이 마주친다. 반 박자 늦게 손을 든다.' },
    { s: 'seongdo', t: '어, 수고했어! …방금 손 너무 늦게 들었지. 연습 부족이다.', f: 'flustered' },
    { s: 'seongdo', t: '기다린다고 했잖아. 진짜 기다리는 중이야. 재촉하려는 거 아니고.', f: 'neutral' },
    { n: '성도가 벽에 등을 기댄다. 운동화 앞코로 바닥의 병뚜껑을 굴린다.' },
    { s: 'seongdo', t: '근데 하나만. 요즘 너 크루룸 들어올 때 나 있나 먼저 보더라.', f: 'neutral' },
    { s: 'seongdo', t: '대답 미루는 건 괜찮아. 나를 피하는 건 좀 아파. 그날 말했던 거 기억나?', f: 'neutral' },
    { c: [
      { t: '안 피할게요. 약속해요.', aff: 2, ax: { trust: 2 },
        promise: { id: 'sd_nohide', keep: 'after:seongdo', days: 5, memo: '성도 피하지 않기' }, then: [
        { s: 'seongdo', t: '좋아. 그럼 이번 주에 한 번은 퇴근하고 나 불러. 그걸로 확인할게.', f: 'smile' } ] },
      { t: '오늘은 그냥 같이 걸어요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'seongdo', t: '…응. 그거 좋다. 말 안 해도 되는 산책.', f: 'smile' } ] },
    ] },
    { s: 'seongdo', t: '체크리스트 그 칸은 그대로 있어. 지우개 근처에도 안 갔어.', f: 'shy' },
    { n: '골목 끝 가로등까지 둘이 걷는다. 성도가 보폭을 {name}에게 맞춘다. 처음 교육하던 날처럼.' },
    { s: 'seongdo', t: '나 원래 결과 빨리 보고 싶어 하는 사람이거든. 회원들한테도 맨날 삼 주면 달라진다고 하고.', f: 'neutral' },
    { s: 'seongdo', t: '근데 이건 삼 주가 걸려도, 석 달이 걸려도 괜찮아.', f: 'smile' },
    { s: 'seongdo', t: '대신 대답할 땐 정확하게 해 줘. 어느 쪽이든. 나 그건 버틸 수 있어.', f: 'neutral' },
    { n: '역 앞. 성도가 손을 흔들고 돌아선다. 이번엔 늦지 않게.' },
  ] },

  // 거절 다음 날: 한 박자 늦은 인사
  { id: 'seongdo_f1', slot: 'before', when: 'route=friend', once: true, loc: 'crewroom', place: '크루룸', nodes: [
    { n: '출근 전 크루룸. 성도가 근무표 앞에서 인사를 돌린다. 한 명씩, 이름까지 붙여서. "민준 씨 좋은 아침! 관철 씨 오늘 머리 멋있어요!"' },
    { n: '{name} 차례에서 인사가 한 박자 늦게 온다.' },
    { s: 'seongdo', t: '…좋은 아침, {name}.', f: 'neutral' },
    { n: '성도가 다가와 {name}의 모자챙으로 손을 뻗는다. 삐뚤어진 걸 고치려던 손이 허공에서 멈춘다.' },
    { s: 'seongdo', t: '아, 이거. 해도 되나 잠깐 생각했어.', f: 'shy' },
    { n: '손이 다시 움직인다. 모자가 반듯해진다.' },
    { s: 'seongdo', t: '되는 걸로 할게. 트레이너가 교육생 모자 고쳐 주는 건 업무니까.', f: 'smile' },
    { s: 'seongdo', t: '정확하게 말해 줘서 고마웠어. 밤에 좀 뒤척이긴 했는데, 그건 내 몫이고.', f: 'neutral' },
    { c: [
      { t: '고마워요, 성도 씨.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'seongdo', t: '고맙다는 말 버릇 들이면 안 된다? 나 그거 계속 받고 싶어지니까.', f: 'smile' } ] },
      { t: '(평소처럼 웃으며 받는다)', aff: 2, ax: { close: 2 }, then: [
        { s: 'seongdo', t: '그래, 그 얼굴. 그게 제일 좋아. 오늘도 그걸로 가자.', f: 'happy' } ] },
    ] },
    { s: 'seongdo', t: '트레이너로는 너 계속 내 1호 회원이야. 그건 안 바뀌어.', f: 'smile' },
    { n: '사물함 문에 체크리스트 사본이 붙어 있다. 맨 아래 칸에 "수료 완료" 동그라미가 그려져 있다.' },
    { n: '브리핑 종이 울린다. 성도가 박수를 두 번 친다.' },
    { s: 'seongdo', t: '자, 일하러 가요. 오늘도 하나만 더, 아시죠?', f: 'work' },
  ] },

  // 친구 길 장기: 체험 PT 1호 회원 (이야기 3·6의 약속)
  { id: 'seongdo_f2', slot: 'weekend', when: 'route=friend,ago:seongdo_f1>=10', once: true, loc: 'park', place: '공원 운동장', nodes: [
    { n: '토요일 아침, 공원 운동장. 성도가 회원 카드를 내민다. 번호 칸에 001. 그 옆 이름은 {name}.' },
    { s: 'seongdo', t: '드디어 1호 회원 첫 수업! 이거 몇 번 미뤘는지 알아? 다 적어 놨어.', f: 'happy' },
    { s: 'seongdo', t: '네가 안 갔으면 좋겠다 해서 반만 나간 헬스장이잖아. 그 반쪽 덕분에 이 수업도 생겼어.', f: 'smile', when: 'flag:sd_stay' },
    { n: '몸풀기부터 성도는 진지하다. 스쿼트 자세를 세 번 고쳐 준다. 손은 어깨에만 닿고, 나머지는 말로 한다. "무릎, 발끝 넘었어!"' },
    { s: 'seongdo', t: '좋아, 좋아! 하나만 더! …봐, 했잖아. 넌 늘 하나 더 할 수 있는 사람이야.', f: 'happy' },
    { n: '운동장 한쪽에서 어르신들이 배드민턴을 친다. 날아온 셔틀콕을 성도가 한 손으로 받아 돌려준다.' },
    { n: '벤치. 성도가 물병을 건네고 옆에 앉는다. 땀이 식는 동안 둘 다 말이 없다.' },
    { s: 'seongdo', t: '있잖아. 나 처음으로 이 말 써 볼게.', f: 'neutral' },
    { s: 'seongdo', t: '친구. 너는 내 친구야. 교육생 말고, 회원 말고.', f: 'shy' },
    { s: 'seongdo', t: '트레이너는 수료가 있는데 친구는 없잖아. 그게 마음에 들어.', f: 'smile' },
    { c: [
      { t: '다음 달도 올게요. 친구로.', aff: 3, ax: { close: 3 }, then: [
        { s: 'seongdo', t: '좋아! 그럼 다음 달 일정표 짤게. 이번엔 비 오는 날 대비책까지.', f: 'happy' } ] },
      { t: '다음엔 민준 씨도 데려올게요.', aff: 2, ax: { close: 2 }, pairTo: { 'minjun|seongdo': { bond: 1 } }, then: [
        { s: 'seongdo', t: '민준 씨? 좋아, 그 사람 스쿼트 자세가 교과서야. 칭찬하면 도망가겠지만.', f: 'smile' } ] },
    ] },
    { s: 'seongdo', t: '근데 운동 싫은 거, 아직도 얼굴에 다 써 있다? 이것도 친구니까 말해 주는 거야.', f: 'smile' },
    { n: '성도가 회원 카드 뒷면에 오늘 날짜를 적는다. 그 옆에 작은 글씨로 "친구 1일 차".' },
  ] },

  // 친구 일상: 칼로리 계산 대신 연애 상담 (partner=other 판 / 연인 없는 판)
  { id: 'seongdo_fl1', slot: 'daily', when: 'route=friend,seen:seongdo_f2', loc: 'counter', place: '마감 후 카운터', nodes: [
    { n: '마감 후 카운터. 계산기를 두드리던 성도가 {name을} 보고 계산기를 내려놓는다.' },
    { s: 'seongdo', t: '오늘은 칼로리 계산 말고 상담해 줄게. 연애 상담. 친구 특가야.', f: 'happy' },
    { s: 'seongdo', t: '아직 아무도 없어? 그럼 오늘 주제는 "좋아하는 사람 생기면 나한테 제일 먼저 말하기".', f: 'smile', alt: [
      { when: 'partner=other', t: '{partner이} 요즘 너 보면 웃더라. 잘되고 있구나. 상담료는 감자튀김 하나.' } ] },
    { s: 'seongdo', t: '급하게 하면 다쳐. 운동도 그렇고. 이건 내가 해 봐서 알아.', f: 'smile', alt: [
      { when: 'partner=other', t: '싸우면 말해. 누구 편 드는 거 아니고, 둘 다 스트레칭시킬 거야.' } ] },
    { n: '성도가 계산기를 다시 든다. 이번엔 진짜 계산이다. 혼잣말로 "칠백 칼로리"가 들린다.' },
  ] },
);

STORY.react.seongdo.push(
  // 설렘이 높았던 성도: 칭찬이 한 박자 늦고, 모자를 고쳐 주려던 손을 거둔다
  { id: 'react_seongdo_hi', on: 'dating-hi', when: 'partner=other', loc: 'crewroom', place: '크루룸', nodes: [
    { s: 'seongdo', t: '잘됐어요! …진짜 잘됐다.', f: 'smile', alt: [{ when: 'flag:banmal_seongdo', t: '잘됐다! …진짜 잘됐다.' }] },
    { n: '성도가 {name}의 모자를 고쳐 주려다 손을 거둔다. 대신 자기 모자를 고쳐 쓴다.' },
    { s: 'seongdo', t: '{partner이} 좋은 사람인 거 알아요. 그래서 더 할 말이 없네요.', f: 'neutral', alt: [{ when: 'flag:banmal_seongdo', t: '{partner이} 좋은 사람인 거 알아. 그래서 더 할 말이 없네.' }] },
    { s: 'seongdo', t: '오늘 밤엔 좀 오래 뛰려고요. 그럼 괜찮아져요. 저 원래 그렇게 털어요.', f: 'smile', alt: [{ when: 'flag:banmal_seongdo', t: '오늘 밤엔 좀 오래 뛸래. 그럼 괜찮아져. 나 원래 그렇게 털어.' }] },
  ] },
  // 응원·놀림
  { id: 'react_seongdo_lo', on: 'dating-lo', when: 'partner=other', loc: 'crewroom', place: '크루룸', nodes: [
    { s: 'seongdo', t: '들었어요! {partner이} 좋은 사람이죠. 축하해요!', f: 'happy', alt: [{ when: 'flag:banmal_seongdo', t: '들었어! {partner이} 좋은 사람이지. 축하해!' }] },
    { s: 'seongdo', t: '근데 운동은 저랑 해요. 그건 양보 못 해요.', f: 'smile', alt: [{ when: 'flag:banmal_seongdo', t: '근데 운동은 나랑 해. 그건 양보 못 해.' }] },
  ] },
  // 누구든: 트레이너의 한 줄 (다른 조각 뒤에 붙는다)
  { id: 'react_seongdo_any', on: 'dating', tail: true, when: 'partner=other', loc: 'crewroom', place: '크루룸', nodes: [
    { s: 'seongdo', t: '아, 그리고 근무 중엔 티 내지 마요! 트레이너 눈에는 다 보여요.', f: 'smile', alt: [{ when: 'flag:banmal_seongdo', t: '아, 그리고 근무 중엔 티 내지 마! 트레이너 눈엔 다 보여.' }] },
  ] },
);
