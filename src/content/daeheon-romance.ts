import { STORY } from './story';
// daeheon: 4단계 연애 길 장면과 반응 조각 (design/gdd/romance-branches.md 3.3.5, 3.4). 작성 형식: design/narrative/script-format.md
// 장면의 slot · gate · when · once 는 설계서의 조건을 옮겨 둔 것이다. 바꾸려면 설계서와 같이 바꾼다.
// 연애 길 장면은 모두 이야기 9 뒤(= banmal_daeheon 뒤)라 대헌의 t 는 반말, 주인공 선택지도 반말이다. 근무로 들어가는 마지막 줄만 존댓말(출근 전 자리).
// 반응 조각은 말을 놓기 전에도 나올 수 있어 존댓말이 기본이고, alt 'flag:banmal_daeheon' 이 반말 판이다.
// 답 장면(daeheon_ans)에는 once 를 두지 않는다: 보류 뒤 다시 열리는 답(route=held 갈래)이 같은 장면이라서.
// 말투: voice-guide.md 2절·3절. 열혈, 털털, 큰 목소리, 쑥스러워도 웃어넘김. 퉁명스러운 단답·비꼼 없이.
// 표시: 읽는 것 dh_side(1) · dh_rest · dh_bunny(5) · dh_candle(6) · dh_ask(7) · dh_seat(8) · dh_photo(w1) · gift_fav_daeheon · inc_rain
//       세우는 것 dh_mom(rd5). 약속 dh_off(q → rd1 kept:) · dh_wait(h1)

STORY.arc.daeheon.push(
  // 막힘: 무리해서 콜을 타는 사람. 쉬겠다는 약속을 받아 낸다
  { id: 'daeheon_q', slot: 'after', gate: 'blocked', once: true, when: 'trust<8', loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '마감 후 뒷문 골목. 대헌이 오른쪽 손목에 파스를 붙이고 있다. 한 장으로 모자라 두 장째다.' },
    { s: 'daeheon', t: '아, 이거? 오늘 쉰여섯 개 탔어! 신기록이야, 신기록!', f: 'happy' },
    { s: 'daeheon', t: '손목은 괜찮아. 핸들을 너무 꽉 잡아서 그래. 나 튼튼한 거 알잖아!', f: 'smile', alt: [
      { when: 'flag:dh_rest', t: '쉬라던 거 기억해, 기억해! 근데 이번 달은 진짜 어쩔 수가 없더라고.', f: 'flustered' } ] },
    { n: '웃는 얼굴 밑으로 눈이 퀭하다. 파스 모서리가 벌써 들떠 있다.' },
    { c: [
      { t: '내일은 쉬어. 약속해.', aff: 2, ax: { trust: 2 },
        promise: { id: 'dh_off', keep: 'after:daeheon', days: 4, memo: '대헌이 쉬었는지 확인하기' }, then: [
        { s: 'daeheon', t: '하루? 마흔 개 날아가는데…. 아, 알았어, 알았어! 약속!', f: 'flustered' },
        { s: 'daeheon', t: '대신 나 진짜 쉬었는지 검사하러 와. 안 오면 또 탄다?', f: 'smile' } ] },
      { t: '(들뜬 파스를 다시 붙여 준다)', aff: 2, ax: { close: 2 }, then: [
        { n: '{name이} 파스 모서리를 꾹꾹 누른다. 대헌은 손목을 내민 채 가만히 있다.' },
        { s: 'daeheon', t: '…이러니까 내가 진짜 아픈 사람 같잖아. 하하, 고마워.', f: 'shy' } ] },
    ] },
    { s: 'daeheon', t: '다음 달까지만 이렇게 뛸게. 진짜야. 이번엔 진짜로!', f: 'neutral' },
  ] },

  // 답: 뒷문 골목, 헬멧을 벗자마자 "사귀자!" 기본 = 처음 대답 / route=held = 다시 열린 대답 / partner=other = 친구판
  { id: 'daeheon_ans', slot: 'after', gate: 'ans', loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '마감 후 뒷문 골목. 대헌이 바이크를 세우고 헬멧을 벗자마자 성큼성큼 {name} 앞으로 온다.', alt: [
      { when: 'partner=other', n: '마감 후 뒷문 골목. 대헌이 바이크에 기대 헬멧 끈을 만지작거리다가, {name을} 보고 팔을 크게 흔든다.' },
      { when: 'route=held', n: '마감 후 뒷문 골목. 대헌이 바이크 옆을 왔다 갔다 한다. 발자국이 바닥에 동그랗게 남을 것 같다.' } ] },
    { s: 'daeheon', t: '{name}! 나랑 사귀자!', f: 'happy', alt: [
      { when: 'partner=other', t: '{name}! 왔다! 오늘 할 말 있어서 콜도 일찍 끊었어. 목소리 크게 할 거니까 놀라지 마!', f: 'smile' },
      { when: 'route=held', t: '{name}! 나 오늘은 진짜 대답 들으러 왔어! 도망 안 가고 왔다!', f: 'happy' } ] },
    { n: '골목이 쩌렁 울린다. 쓰레기통 옆에 있던 고양이가 담을 넘어 달아난다.', alt: [
      { when: 'partner=other', n: '골목이 쩌렁 울린다. 쓰레기통 옆 고양이가 귀만 쫑긋 세운다.' } ] },
    { s: 'daeheon', t: '천천히 하자 그랬지. 했어. 일주일이나 했어! 나 이 정도면 엄청 참은 거야.', f: 'smile', alt: [
      { when: 'partner=other', t: '오이도에서 한 말, 그거 진짜였어! 진짜였으니까 오늘 시원하게 정리하러 온 거야.', f: 'neutral' },
      { when: 'route=held', t: '기다리는 거 처음 해 봤는데, 와, 진짜 힘들더라. 펀치 기계 신기록을 세 번 갈았어.', f: 'smile' } ] },
    { n: '말을 다 하고 나서야 대헌의 귀가 빨개진다. 손에 든 헬멧을 도로 쓸까 말까 왔다 갔다 한다.', alt: [
      { when: 'partner=other', n: '대헌은 말하는 내내 웃는다. 귀는 그래도 빨갛다.' } ] },
    { s: 'daeheon', t: '첫날 네가 대신 화내 준다 그랬잖아. 그때부터 나 너한테는 거짓말을 못 해.', f: 'shy', when: 'flag:dh_side,route!=held' },
    { s: 'daeheon', t: '네가 쉬라던 날, 처음으로 콜 앱 끄고 잤어. 그 얘기도 꼭 하고 싶었어.', f: 'smile', when: 'flag:dh_rest,route!=held' },
    { s: 'daeheon', t: '이 장갑 봐, 네가 준 거! 지금 손에 땀 나서 엄청 축축해!', f: 'happy', when: 'flag:gift_fav_daeheon,route!=held' },
    { c: [
      { t: '골목 다 울렸어.', aff: 2, ax: { close: 2 }, then: [
        { s: 'daeheon', t: '울려야지! 조용히 말하면 나 중간에 도망가.', f: 'happy' },
        { n: '담 위에서 고양이가 다시 내려다본다.' } ] },
      { t: '(웃음을 참는다)', when: 'partner=none', aff: 1, ax: { close: 1 }, then: [
        { s: 'daeheon', t: '웃어도 돼! 나도 웃겨. 근데 진심이야. 웃긴 거랑 진심은 같이 가도 돼.', f: 'smile' } ] },
      { t: '먼저 말해 줘서 고마워.', when: 'partner=other', aff: 1, ax: { trust: 1 }, then: [
        { s: 'daeheon', t: '고맙긴! 나 이런 건 미루면 밤새 곱씹어. 그래서 빨리 온 거야.', f: 'smile' } ] },
    ] },
    { s: 'daeheon', t: '나 원래 말로 하는 거 못 해서 몸이 먼저 나가. 오늘도 콜 끝나자마자 여기로 꽂혔어.', f: 'smile' },
    { n: '대헌이 주머니에서 꼬깃한 종이를 꺼낸다. 펼쳐 보더니 도로 구겨 넣는다.' },
    { s: 'daeheon', t: '할 말 적어 왔는데, 읽으면 더 이상해. 그냥 할게!', f: 'flustered' },
    { s: 'daeheon', t: '나 게이인지는 아직 모르겠어. 근데 너랑 있으면 그런 건 신호 대기 같아. 금방 지나가.', f: 'shy', alt: [
      { when: 'partner=other', t: '네가 {partner과} 웃는 거 봤어. 좀 쓰리더라! 근데 웃는 얼굴 보니까 그게 더 좋아.', f: 'smile' },
      { when: 'route=held', t: '보류라길래 검색해 봤어. "아직 거절 아님." 그 말 붙잡고 여기까지 버텼다.', f: 'smile' } ] },
    { s: 'daeheon', t: '그러니까 대답해 줘. 네 말로.', f: 'neutral', alt: [
      { when: 'partner=other', t: '그러니까 하고 싶은 말 다 해! 나 비 오는 날 콜도 다 받는 사람이야. 이 정도는 끄떡없어!', f: 'smile' },
      { when: 'route=held', t: '이번엔 진짜 대답. 어느 쪽이어도 나 안 도망가.', f: 'neutral' } ] },
    { c: [
      { t: '그래, 사귀자.', when: 'partner=none', route: 'dating', aff: 3, ax: { heart: 2, close: 1 }, then: [
        { s: 'daeheon', t: '…진짜지? 진짜다? 무르기 없기다!', f: 'happy' },
        { n: '대헌이 경적에 손을 올렸다가 내린다. 밤이다. 대신 {name}의 헬멧 끈을 매 준다. 손가락이 두 번 헛돈다.' },
        { s: 'daeheon', t: '앞으로 이 끈은 내가 매. 그건 내 일이다!', f: 'shy' } ] },
      { t: '조금만 시간 줘.', when: 'partner=none,route=none', route: 'held', aff: 2, ax: { trust: 2 }, then: [
        { s: 'daeheon', t: '기다리는 게 제일 어려운데…. 좋아, 해 볼게! 나 기다리는 거 처음이야.', f: 'smile' },
        { s: 'daeheon', t: '대신 피하지만 마. 그거 하나만 부탁할게.', f: 'neutral' } ] },
      { t: '미안. 친구로 있고 싶어.', route: 'friend', aff: 1, ax: { trust: 1 }, then: [
        { n: '대헌이 한 박자 쉰다. 그러고는 바이크를 끌고 골목을 한 바퀴 돌아온다.', alt: [
          { when: 'partner=other', n: '대헌이 헬멧으로 자기 가슴을 쿵 친다. 소리가 생각보다 크다.' } ] },
        { s: 'daeheon', t: '그래! 알았어. 솔직하게 말해 줘서 고맙다.', f: 'smile', alt: [
          { when: 'partner=other', t: '알아, 알아! 얼굴에 다 쓰여 있어. {partner이} 부럽네, 진짜.', f: 'smile' } ] },
        { s: 'daeheon', t: '근데 친구는 계속이지? 그건 거절 못 한다!', f: 'happy' } ] },
    ] },
    { n: '대헌이 헬멧을 옆구리에 끼고 골목 끝 가로등을 올려다본다.' },
    { s: 'daeheon', t: '하, 속 시원하다! 오늘 콜 열 개는 더 탈 수 있을 것 같아.', f: 'happy' },
    { s: 'daeheon', t: '…안 탈게. 오늘은 바로 들어간다. 머릿속이 너무 시끄러워서.', f: 'shy' },
  ], bonus: [
    { s: 'daeheon', t: '아, 오늘 평가 A였다며! 날 하나는 진짜 잘 골랐다, 나.', f: 'happy' },
  ] },

  // 사귄 첫 약속: 콜 앱을 끄고 처음 통으로 비운 휴무. 근교 드라이브
  { id: 'daeheon_rd1', slot: 'weekend', when: 'route=dating', once: true, loc: 'park', place: '국도 휴게소', nodes: [
    { n: '쉬는 날 아침, 매장 뒷문. 대헌이 폰 화면을 {name} 코앞에 들이민다. 배달 앱이 "운행 종료"로 꺼져 있다.' },
    { s: 'daeheon', t: '봤지? 껐다! 오늘 하루 통으로. 나 이거 낮에 끈 거 육 년 만에 처음이야!', f: 'happy' },
    { s: 'daeheon', t: '저번에 쉬겠다고 약속했잖아. 그거 한 번 지켜 보니까 끄는 손이 덜 떨리더라.', f: 'smile', when: 'kept:dh_off' },
    { n: '바이크가 서울을 빠져나간다. 신호가 줄고 산이 가까워진다. 대헌은 코너마다 일부러 크게 돈다.' },
    { n: '국도 휴게소. 대헌이 호두과자 한 봉지를 사 와서 바이크 시트에 지도를 편다. 종이 지도다.' },
    { s: 'daeheon', t: '폰 지도 켜면 콜 알림 뜰까 봐 이거 샀어. 삼천 원. 오늘 쓴 돈 중에 제일 비싸!', f: 'smile' },
    { c: [
      { t: '다음 코스는 내가 고를래.', aff: 2, ax: { heart: 2 }, then: [
        { s: 'daeheon', t: '오, 좋아! 손가락으로 찍어. 어디든 간다!', f: 'happy' },
        { n: '{name}의 손가락이 지도 위 강 하나를 짚는다. 대헌이 그 자리에 볼펜으로 별을 그린다.' } ] },
      { t: '(호두과자를 반 갈라 준다)', aff: 2, ax: { close: 2 }, then: [
        { s: 'daeheon', t: '호두 든 쪽을 나 줘? …너 이러면 나 오늘 운전 못 해.', f: 'flustered' },
        { s: 'daeheon', t: '아냐, 할 수 있어! 먹고 할게!', f: 'happy' } ] },
    ] },
    { n: '강가 둑길. 바이크를 세워 두고 둘이 시트에 나란히 걸터앉는다. 물소리밖에 안 난다.' },
    { s: 'daeheon', t: '이상하다. 돈 하나도 안 썼는데, 이렇게 좋은 거 처음 알았어.', f: 'neutral' },
    { s: 'daeheon', t: '나는 쉬는 날이 무서웠거든. 하루 쉬면 콜 마흔 개, 그게 엄마 약값 며칠 치야. 그 계산이 저절로 돌아.', f: 'neutral' },
    { s: 'daeheon', t: '근데 오늘은 계산기가 안 돌아. 고장 났나 봐. 너 때문에.', f: 'shy' },
    { n: '대헌이 지갑을 꺼낸다. 안쪽에 끼워 둔 네 컷 사진이 보인다. 모서리가 닳았다.', when: 'flag:dh_photo' },
    { s: 'daeheon', t: '이거 맨날 들고 다녀. 콜 밀릴 때 한 번 보면 신호 세 개는 버텨!', f: 'smile', when: 'flag:dh_photo' },
    { n: '바람이 분다. 대헌의 재킷 옷깃이 {name}의 어깨에 닿았다가 떨어진다.' },
    { c: [
      { t: '다음 쉬는 날도 앱 꺼.', aff: 3, ax: { trust: 2, heart: 1 }, then: [
        { s: 'daeheon', t: '끈다! 아예 폰을 집에 두고 올까? …아냐, 그럼 엄마가 걱정해.', f: 'smile' },
        { s: 'daeheon', t: '앱만 끌게. 약속!', f: 'happy' } ] },
      { t: '(옷깃을 여며 준다)', aff: 3, ax: { heart: 3 }, then: [
        { n: '{name이} 대헌의 옷깃을 여민다. 대헌이 그대로 굳는다. 눈만 깜빡인다.' },
        { s: 'daeheon', t: '…야, 나 지금 엄청 좋은데. 이거 티 나? 엄청 나지!', f: 'happy' } ] },
    ] },
    { s: 'daeheon', t: '돌아가는 길은 천천히 가자. 시속 오십. 아니, 사십!', f: 'smile' },
    { s: 'daeheon', t: '다음 휴무에도 이 둑길 오자. 오늘 앉은 자리, 내가 표시해 둘게!', f: 'happy' },
    { n: '해가 강 쪽으로 기운다. 대헌이 호두과자 봉지를 접어 주머니에 넣는다. 하나 남겨 둔 채로.' },
  ], bonus: [
    { s: 'daeheon', t: '아, 어제 평가 A였지? 그럼 오늘은 상 받는 날이었네. 상품은 나고!', f: 'happy' },
  ] },

  // 근무 중 숨김: 픽업대의 "자기…" (cast 대헌·태범). 근무 중 대헌 → 주인공은 존댓말
  { id: 'daeheon_rd2', slot: 'after', when: 'route=dating,since>=3', once: true, cast: ['daeheon', 'taebeom'], loc: 'counter', place: '배달 픽업대', nodes: [
    { n: '마감 십 분 전, 배달 픽업대. 마지막 콜 봉투가 올라온다. 대헌이 헬멧을 쓴 채 뛰어 들어온다.' },
    { s: 'daeheon', t: '자기…!', f: 'happy' },
    { n: '픽업대 앞에서 대헌이 굳는다. 대기석에 앉아 있던 태범이 천천히 고개를 든다.' },
    { s: 'daeheon', t: '자기, 주문 맞죠? 확인! 이백삼 번! 감사합니다!', f: 'flustered', onShift: true },
    { n: '대헌이 봉투를 낚아채 뒷문으로 사라진다. 시동 소리가 평소의 두 배다.' },
    { s: 'taebeom', t: '신입, 방금 그거 들었어요? "자기 주문". 여기서 처음 듣는 말인데요.', f: 'smile' },
    { c: [
      { t: '(못 들은 척 봉투를 접는다)', aff: 1, ax: { close: 1 }, then: [
        { s: 'taebeom', t: '못 들은 척 잘하네요. 근데 귀가 빨개요. 둘이 똑같이.', f: 'smile' } ] },
      { t: '요즘 다들 그렇게 말하던데요.', aff: 1, ax: { close: 1 }, then: [
        { s: 'taebeom', t: '다들이 누군데요. 이름 대 봐요. 한 명만.', f: 'smile' } ] },
    ] },
    { n: '이십 분 뒤, 마감한 뒷문 골목. 대헌이 돌아와 바이크를 세운다. 태범이 계단에 앉아 껌을 씹고 있다.' },
    { s: 'taebeom', t: '대헌아. 너 거짓말할 때 목소리 두 배 된다. 알지?', f: 'smile' },
    { s: 'daeheon', t: '형님! 거짓말 아니에요! 그 손님 이름이 자기예요, 자기!', f: 'flustered' },
    { s: 'taebeom', t: '그 주문 이름 "삼 층 김"이었어. 봉투는 내가 붙였고.', f: 'smile' },
    { n: '태범이 껌 종이를 펴서 보여 준다. 볼펜으로 "삼 층 김"이라고 적어 놨다. 밑줄까지 그어서.' },
    { s: 'daeheon', t: '…아, 진짜! 하하, 졌다, 졌어요!', f: 'happy', to: 'taebeom' },
    { s: 'daeheon', t: '형님도 신입이랑 소문났을 때 그냥 뒀잖아요. 이번엔 좀 눈감아 줘요!', f: 'smile', when: 'flag:tb_rumor', to: 'taebeom' },
    { c: [
      { t: '제가 그렇게 부르라고 했어요.', aff: 2, ax: { close: 1, heart: 1 }, then: [
        { s: 'daeheon', t: '…야, 그거 거짓말이잖아! 하하, 나 지금 엄청 감동이야.', f: 'happy' },
        { s: 'taebeom', t: '둘이 짜고 치네. 좋아요, 오늘은 내가 속아 줄게요.', f: 'smile' } ] },
      { t: '태범 씨한테는 말해요, 우리.', aff: 2, ax: { trust: 2 }, then: [
        { n: '대헌이 {name을} 본다. 태범을 본다. 숨을 크게 들이켠다.' },
        { s: 'daeheon', t: '형님! 우리 사귀어요! 됐죠? 이제 아무 데도 말하지 마요!', f: 'happy' },
        { s: 'taebeom', t: '응. 축하해요, 둘 다. 진짜로. 대헌아, 목소리는 줄여. 동네 다 듣는다.', f: 'smile' } ] },
    ] },
    { s: 'taebeom', t: '근무 중엔 "자기" 빼. 신입 일하다 쟁반 떨어뜨린다.', f: 'smile', to: 'daeheon' },
    { s: 'daeheon', t: '알아요! …내일부터 근무 중엔 "{name} 씨"예요. 연습해 올게요!', f: 'shy', to: 'taebeom' },
    { n: '태범이 계단에서 일어나며 대헌의 헬멧을 톡 친다. 대헌이 그 헬멧을 두 손으로 꾹 눌러쓴다.' },
  ], bonus: [
    { s: 'daeheon', t: '아 맞다, 오늘 평가 A였지! "자기" 소리 낸 날에 A라니. 운은 좋다, 나!', f: 'happy' },
  ] },

  // 갈등: 데이트 비용 때문에 콜을 더 타다 사십 분 늦는다. 이유(돈)는 먼저 말하지 않는다
  { id: 'daeheon_rd3', slot: 'after', gate: 'conflict', when: 'route=dating,seen:daeheon_rd2', once: true, loc: 'street', place: '편의점 앞', nodes: [
    { n: '밤 열한 시 반, 편의점 앞. 약속은 열 시 오십 분이었다. 파라솔 탁자 위 컵라면이 식어 있다.' },
    { n: '바이크 소리가 골목을 꺾어 들어온다. 대헌이 헬멧을 쓴 채 뛰어온다. 배달 가방이 아직 등에 있다.' },
    { s: 'daeheon', t: '내가 잘못했다!', f: 'flustered' },
    { n: '편의점 안 점원이 돌아본다. 대헌이 고개를 푹 숙인 채 들지 않는다.' },
    { s: 'daeheon', t: '사십 분! 변명 안 할게. 늦은 건 늦은 거야. 내가 잘못했어.', f: 'neutral' },
    { n: '숙인 대헌의 재킷 소매가 젖어 있다. 비는 그쳤는데 소매 끝만 진하다.', alt: [
      { when: 'mem:inc_rain<=10', n: '대헌의 재킷이 흠뻑 젖어 있다. 며칠째 비 소식이다. 소매 끝에서 물이 떨어진다.' } ] },
    { c: [
      { t: '왜 늦었는지 말해 줘.', aff: 2, ax: { trust: 2, strain: 1 }, then: [
        { s: 'daeheon', t: '…콜이 좀 붙어서. 그게 다야.', f: 'neutral' },
        { n: '대헌이 눈을 피한다. 거짓말은 아닌데, 다 말한 얼굴도 아니다.' } ] },
      { t: '다친 줄 알았어.', aff: 1, ax: { heart: 1, strain: 1 }, then: [
        { n: '대헌이 고개를 든다. 입이 열렸다가 그대로 멈춘다.' },
        { s: 'daeheon', t: '…아. 그 생각은 못 했다. 미안. 그게 제일 미안하다.', f: 'tears' } ] },
    ] },
    { s: 'daeheon', t: '화내도 돼. 진짜로. 크게 화내 줘야 나도 정신 차려.', f: 'neutral' },
    { n: '{name이} 컵라면을 내민다. 대헌이 받아서 식은 국물을 그대로 마신다. 끝까지 다 마신다.' },
    { s: 'daeheon', t: '…불었다. 근데 맛있다. 미안해서 더 맛있어.', f: 'shy' },
    { s: 'daeheon', t: '나 원래 늦는 사람 아니야. 육 년 동안 지각 콜 세 번. 오늘이 네 번째고, 제일 아파.', f: 'neutral' },
    { n: '대헌의 폰이 진동한다. 화면에 정산 알림이 뜬다. "오늘 운행 21건". 대헌이 폰을 뒤집어 놓는다.' },
    { s: 'daeheon', t: '맨홀 날 기억나? 그 뒤로 비 오면 코너에서 속도 줄여. 오늘도 줄였어. 그래서 더 늦었고.', f: 'neutral', when: 'flag:dh_bunny' },
    { c: [
      { t: '혹시 돈 때문이야?', aff: 2, ax: { trust: 2, strain: 1 }, then: [
        { s: 'daeheon', t: '아니! …아니, 맞아. 반은.', f: 'flustered' },
        { s: 'daeheon', t: '데이트할 때 내가 다 내고 싶었어. 근데 엄마 약값이랑 겹쳐서 콜을 더 탔지. 말하면 쪼잔해 보일까 봐.', f: 'neutral' } ] },
      { t: '다음부턴 반반 내자.', aff: 2, ax: { close: 1, trust: 1 }, then: [
        { s: 'daeheon', t: '반반? …그렇게 나오면 내가 할 말이 없잖아.', f: 'surprised' },
        { s: 'daeheon', t: '알았어, 반반! 대신 떡볶이는 내가 쏜다. 그건 양보 못 해.', f: 'smile' } ] },
      { t: '지금은 그냥 화날래.', aff: 0, ax: { strain: 1 }, then: [
        { s: 'daeheon', t: '응. 화내. 다 받을게. 나 맷집 좋아.', f: 'neutral' },
        { n: '대헌이 의자에 앉아 무릎에 두 손을 얹는다. 혼나는 사람처럼 반듯하게.' } ] },
    ] },
    { s: 'daeheon', t: '오늘은 내가 바래다줄게. 바이크 말고 걸어서. 벌 받는 거야, 나.', f: 'neutral' },
    { n: '대헌이 바이크를 편의점 앞에 세워 둔다. 가는 내내 한 걸음 뒤에서 따라온다.' },
    { s: 'daeheon', t: '…진짜 미안해. 내일 제대로 말할게. 오늘은 말이 자꾸 엉켜.', f: 'shy' },
    { n: '집 앞. 대헌은 현관문이 닫힐 때까지 골목 입구에 서 있다.' },
  ], bonus: [
    { s: 'daeheon', t: '오늘 평가 A 받은 날인데 이게 뭐야. 그 축하는 내일 꼭 다시 하자.', f: 'neutral' },
  ] },

  // 화해: 손글씨 "돈 안 드는 데이트 스무 개"
  { id: 'daeheon_rd4', slot: 'after', when: 'route=dating,seen:daeheon_rd3', once: true, loc: 'hall', place: '마감한 홀', nodes: [
    { n: '다음 날 마감 후, 의자를 다 올린 홀. 대헌이 테이블에 공책 한 장을 펼친다. 줄 공책을 찢은 거다. 글씨가 크다.' },
    { s: 'daeheon', t: '어제 말 엉켰잖아. 그래서 써 왔어! 말로 하면 또 엉키거든.', f: 'smile' },
    { n: '맨 위에 "돈 안 드는 데이트 스무 개". 1번 한강 둔치. 7번 오락실 펀치 점수 갱신. 13번 엄마 세탁소 앞 그네.' },
    { s: 'daeheon', t: '글씨 삐뚤어진 건 오토바이 흔들려서 그래! …거짓말이야, 원래 이래. 다 봐!', f: 'flustered' },
    { s: 'daeheon', t: '어젯밤에 다 썼어. 콜 안 타고. 이거 쓰는 데 세 시간 걸렸다. 나 필기 약하잖아.', f: 'smile' },
    { s: 'daeheon', t: '어제 늦은 거, 돈 때문 맞아. 내가 다 내고 싶었어. 그게 멋있는 건 줄 알았나 봐.', f: 'neutral' },
    { s: 'daeheon', t: '근데 그러다 널 사십 분 세워 뒀잖아. 그건 하나도 안 멋있더라.', f: 'neutral' },
    { c: [
      { t: '남은 칸은 같이 쓰자.', aff: 2, ax: { close: 2, strain: -2 }, then: [
        { s: 'daeheon', t: '같이? 오, 그럼 21번은 네가 써. 비워 놨어!', f: 'happy' },
        { n: '맨 아래에 번호만 적힌 줄이 하나 있다. "21."' } ] },
      { t: '사과 받을게. 대신 하나만.', aff: 2, ax: { trust: 2, strain: -2 }, then: [
        { s: 'daeheon', t: '뭐든! 말만 해!', f: 'happy' },
        { s: 'daeheon', t: '…늦으면 늦는다고 전화하기. 그거지? 알아. 알람까지 맞춰 놨어.', f: 'smile' } ] },
    ] },
    { n: '대헌이 볼펜을 돌리다 떨어뜨린다. 주우려다 테이블 밑에서 머리를 박는다. 쿵.' },
    { s: 'daeheon', t: '…괜찮아! 하하, 이건 진짜 괜찮아.', f: 'happy' },
    { n: '대헌이 정수리를 문지르며 웃는다. 텅 빈 홀에 웃음소리가 크게 울린다.' },
    { s: 'daeheon', t: '7번은 오락실이잖아. 그때 그 사진 부스도 또 가자. 한 장으로는 지갑이 허전해.', f: 'smile', when: 'flag:dh_photo' },
    { s: 'daeheon', t: '17번은 케이크에 초 켜기야. 생일 아니어도. 그날 그거 진짜 좋았거든.', f: 'shy', when: 'flag:dh_candle' },
    { s: 'daeheon', t: '다 해 보자. 순서는 네가 정해. 나는 운전만 할게!', f: 'smile' },
    { c: [
      { t: '1번부터 가자.', aff: 2, ax: { close: 2 }, then: [
        { s: 'daeheon', t: '한강! 오케이, 이번 휴무다! 돗자리는 집에서 들고 올게. 돈 안 드는 걸로!', f: 'happy' } ] },
      { t: '13번부터.', aff: 3, ax: { heart: 3 }, then: [
        { n: '대헌의 볼펜이 13번 위에서 멈춘다.' },
        { s: 'daeheon', t: '…세탁소? 엄마 있는 데? 야, 그건 맨 마지막에 하려고 했는데.', f: 'surprised' },
        { s: 'daeheon', t: '좋아! 그네만 타고 오는 거다. 엄마한테 안 걸리게. 걸리면 어쩔 수 없고!', f: 'happy' } ] },
    ] },
    { n: '대헌이 종이를 반으로 접어 {name}의 앞치마 주머니에 꽂아 준다.' },
    { s: 'daeheon', t: '이건 네가 들고 있어. 나한테 있으면 콜 타다가 까먹어.', f: 'smile' },
    { s: 'daeheon', t: '어제는 진짜 미안했어. 오늘은 그 말 하나 크게 하고 갈게. 미안했다!', f: 'happy' },
  ], bonus: [
    { s: 'daeheon', t: '오늘 평가 A! 스무 개 중에 하나는 "A 받은 날 떡볶이"로 바꿀까?', f: 'smile' },
  ] },

  // 위기 → 장기: 대헌세탁 앞 그네. 소개말은 대헌이, 속도는 주인공이 정한다
  { id: 'daeheon_rd5', slot: 'weekend', when: 'route=dating,since>=15,seen:daeheon_rd4', once: true, loc: 'park', place: '세탁소 건너편', nodes: [
    { n: '쉬는 날 낮, 세탁소 건너편 놀이터. 대헌이 그네에 앉아 있다. 줄이 짧아서 무릎이 귀까지 올라온다.' },
    { s: 'daeheon', t: '목록 13번, 그네! 근데 이거 원래 이렇게 작았냐?', f: 'happy' },
    { n: '길 건너 "대헌세탁" 유리문 안에서 다리미 김이 오른다. 대헌이 그쪽을 자꾸 본다.' },
    { s: 'daeheon', t: '전에 여기 왔을 때, 뭐라고 소개할지 정해 온다 그랬지. 그거 아직 숙제야.', f: 'neutral', when: 'seen:daeheon_w2' },
    { s: 'daeheon', t: '엄마가 요즘 전화마다 물어. "너 누구 만나냐, 목소리가 왜 이렇게 좋냐."', f: 'smile' },
    { n: '대헌이 그네를 멈춘다. 운동화 앞코로 모래를 판다.' },
    { s: 'daeheon', t: '나 게이인지는 아직도 모르겠어. 검색도 안 해. 이제 그게 별로 안 궁금해.', f: 'neutral' },
    { s: 'daeheon', t: '근데 너는 확실해. 그건 하나도 안 헷갈려.', f: 'shy' },
    { n: '세탁소 앞 빨랫줄에서 하얀 셔츠들이 바람에 펄럭인다.' },
    { s: 'daeheon', t: '검색 말고 물어보라고 했잖아. 그래서 묻는다. 너는 어디까지 괜찮아?', f: 'neutral', when: 'flag:dh_ask' },
    { c: [
      { t: '네가 하고 싶은 만큼.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'daeheon', t: '나 하고 싶은 만큼 하면 지금 저 문 열고 소리 지를걸? 하하!', f: 'happy' },
        { s: 'daeheon', t: '…농담이야. 반은.', f: 'shy' } ] },
      { t: '나는 다 괜찮아.', aff: 2, ax: { heart: 2 }, then: [
        { n: '대헌이 그네 줄을 꽉 쥔다. 쇠사슬이 짤랑 운다.' },
        { s: 'daeheon', t: '다? 다라고 했다? 나 그 말 엄청 크게 받아들인다?', f: 'surprised' } ] },
    ] },
    { n: '세탁소 문이 열린다. 앞치마를 두른 사람이 손차양을 하고 이쪽을 본다. 대헌의 엄마다.' },
    { n: '손이 크게 흔들린다. "대헌아! 친구랑 같이 들어와, 수박 썰었어!"' },
    { s: 'daeheon', t: '…들켰다. 우리 엄마 눈이 매야, 매.', f: 'flustered' },
    { s: 'daeheon', t: '소개말은 내가 정할게. 그건 내 몫이야. 근데 언제 들어갈지는 네가 정해 줘.', f: 'neutral' },
    { c: [
      { t: '오늘 같이 들어가자.', aff: 3, ax: { heart: 3 }, flag: 'dh_mom', then: [
        { n: '대헌이 그네에서 벌떡 일어난다. 모래가 튄다.' },
        { s: 'daeheon', t: '그래! 가자! 소개말? 지금 정했어. "엄마, 내가 제일 좋아하는 사람." 끝!', f: 'happy' },
        { n: '길을 건너는 대헌의 손이 {name}의 손을 찾는다. 찾고 나서는 놓지 않는다.' } ] },
      { t: '천천히. 네가 정할 때.', aff: 3, ax: { trust: 3 }, then: [
        { s: 'daeheon', t: '천천히. 응. 그 말 들으니까 갑자기 숨이 쉬어진다.', f: 'neutral' },
        { s: 'daeheon', t: '오늘은 수박만 받아 올게. 소개는 내가 제대로 말할 수 있을 때!', f: 'smile' },
        { n: '대헌이 길을 건너다 중간에 돌아본다. 엄지를 번쩍 든다.' } ] },
    ] },
    { s: 'daeheon', t: '나 원래 겁나는 건 일단 밟고 봐. 근데 우리 사이는 브레이크도 잘 밟을게. 천천히, 끝까지 가자!', f: 'smile' },
    { s: 'daeheon', t: '우리 오래 가자. 콜 수로 치면… 못 세겠다. 그냥 오래!', f: 'happy' },
  ], bonus: [
    { s: 'daeheon', t: '아, 어제 평가 A였다며! 엄마한테 자랑할 거리 하나 더 생겼다.', f: 'smile' },
  ] },

  // 연인 일상 1: 돈 안 드는 코스 (vary 4판)
  { id: 'daeheon_dl1', slot: 'daily', when: 'route=dating,seen:daeheon_rd1', loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '마감 후 뒷문. 대헌이 헬멧 두 개를 들고 기다린다. 오늘도 배달 앱은 꺼져 있다.' },
    { s: 'daeheon', t: '오늘 코스! 편의점 컵라면 두 개 들고 별 세기. 서울 하늘엔 별이 세 개라 금방 끝나!', f: 'happy', vary: [
      { t: '오늘 코스! 동네 끝까지 걸어서 가 보기. 바이크 없이! 나 다리 튼튼해.' },
      { t: '오늘 코스! 매장 옥상 몰래 올라가서 야경. 매니저님한테 걸리면 네가 책임져!' },
      { t: '오늘 코스! 서로 오늘 있었던 일 세 개씩 말하기. 나는 벌써 다섯 개야, 어떡해!' } ] },
    { n: '걷는 내내 대헌의 폰은 주머니에서 한 번도 안 나온다.', vary: [
      { n: '대헌이 {name}의 걸음에 맞춰 보폭을 줄인다. 두 번쯤 박자를 놓치고 웃는다.' } ] },
    { s: 'daeheon', t: '오늘도 돈 하나도 안 썼다! 흑자다, 흑자!', f: 'smile', vary: [
      { t: '이런 날이 쌓이면 나중에 표창장 만들어 줄게. 내 글씨로!' },
      { t: '돈 안 들어도 이렇게 좋네. 나 이거 아직도 신기해.' } ] },
  ] },

  // 연인 일상 2: 출근길 붕어빵 꼬리 (출근 전 b5 회수). 근무로 들어가며 존댓말
  { id: 'daeheon_dl2', slot: 'before', when: 'route=dating,seen:daeheon_rd2', gapDays: 6, loc: 'alley', place: '뒷문 계단', nodes: [
    { n: '출근 전, 뒷문 계단. 대헌이 재킷 지퍼를 내리고 종이봉투를 꺼낸다. 붕어빵 두 마리. 둘 다 꼬리가 없다.' },
    { s: 'daeheon', t: '꼬리는 내가 먹었어! 너는 머리, 나는 꼬리. 이제 이게 우리 규칙이야!', f: 'happy' },
    { c: [
      { t: '(머리 하나를 반 갈라 준다)', aff: 1, ax: { close: 1 }, then: [
        { s: 'daeheon', t: '이러면 반쪽짜리 붕어빵이잖아! …좋아, 먹을게.', f: 'happy' } ] },
      { t: '내일은 내가 사 올게.', aff: 1, ax: { trust: 1 }, then: [
        { s: 'daeheon', t: '오! 그럼 나 내일은 통째로 먹는다. 머리부터 꼬리까지!', f: 'smile' } ] },
    ] },
    { n: '배달 앱 알림이 울린다. 대헌이 헬멧을 쓰고 계단에서 일어난다. 목소리가 한 톤 바뀐다.' },
    { s: 'daeheon', t: '자, 근무다! {name} 씨, 오늘 포장 부탁해요!', f: 'happy' },
  ] },

  // 기념일: 바이크 계기판 거리로 세는 날 (vary)
  { id: 'daeheon_anniv', slot: 'after', gate: 'anniv', when: 'route=dating', loc: 'car', place: '바이크 옆', nodes: [
    { n: '마감 후 이륜차 자리. 대헌이 바이크 계기판을 손가락으로 톡톡 친다.' },
    { s: 'daeheon', t: '이거 봐. 사귀고 나서 너 태우고 달린 거리. 내가 따로 적어 놨거든!', f: 'smile' },
    { s: 'daeheon', t: '육백 킬로! 오이도 열네 번 다녀온 거리야. 우리 바다 열네 번 본 거다?', f: 'happy', vary: [
      { t: '천이백 킬로! 서울에서 부산 갔다가 반쯤 돌아온 거리야. 바다는 아직 안 질려.' },
      { t: '이천 킬로 넘었다! 오일 갈 때 됐어. 바이크도 우리도 정비 한번 받자.' },
      { t: '세다가 까먹었어! 근데 괜찮아. 어차피 계속 늘 거니까.' } ] },
    { n: '대헌이 {name}의 헬멧 턱끈을 고쳐 매 준다. 이제는 한 번에 맞는다.' },
    { s: 'daeheon', t: '다음 기념일까지 또 달리자. 이번엔 물 찬 오이도 꼭 보여 준다!', f: 'happy', vary: [
      { t: '다음엔 해 뜨는 쪽으로 가자. 나 새벽 운전은 자신 있어!' },
      { t: '오늘은 멀리 말고 국밥집까지만. 기념일엔 국밥이 최고야.' } ] },
  ] },

  // 보류 중: 기다리는 게 제일 어려운 사람. 오락실 펀치 (cast 대헌·민준)
  { id: 'daeheon_h1', slot: 'after', when: 'route=held', once: true, cast: ['daeheon', 'minjun'], loc: 'street', place: '동네 오락실', nodes: [
    { n: '마감 후, 동네 오락실. 펀치 기계가 사이렌을 울린다. 화면에 "NEW RECORD".' },
    { s: 'daeheon', t: '봤냐! 오늘만 세 번째 신기록이다!', f: 'happy' },
    { n: '구석 의자에 민준이 앉아 있다. 동전 바구니를 무릎에 올려놓았다. 대헌의 동전이다.' },
    { s: 'minjun', t: '얘 오늘 이천 원어치 쳤어. 기록 세 번 갈았고.', f: 'neutral' },
    { s: 'minjun', t: '그리고 하루에 세 번 물어봐. "{name이} 대답했냐." 나한테.', f: 'neutral' },
    { s: 'daeheon', t: '하민준! 그건 비밀이라고 했잖아!', f: 'flustered' },
    { s: 'minjun', t: '비밀이라고 안 했어. 조용히 하라고 했지. 나 조용히 말했어.', f: 'neutral' },
    { n: '대헌이 펀치 글러브를 벗어 민준 머리에 얹는다. 민준은 그대로 둔다.' },
    { s: 'daeheon', t: '…재촉하는 거 아니야. 진짜로. 기다리는 게 처음이라 몸이 근질근질해서 그래.', f: 'shy' },
    { s: 'daeheon', t: '가만있으면 자꾸 폰 보게 되니까 이거라도 치는 거야. 펀치는 대답을 안 졸라!', f: 'smile' },
    { c: [
      { t: '기다려 줘서 고마워.', aff: 2, ax: { trust: 2 },
        promise: { id: 'dh_wait', keep: 'after:daeheon', days: 5, memo: '대헌에게 대답하러 가기' }, then: [
        { s: 'daeheon', t: '고맙긴! …아니, 그 말 들으니까 좋다. 한 번 더 기다릴 힘 생겼어.', f: 'happy' },
        { s: 'minjun', t: '그럼 오늘은 그만 쳐. 기계 부서져.', f: 'neutral' } ] },
      { t: '나도 한 판 칠래.', aff: 2, ax: { close: 2 }, then: [
        { n: '{name}의 주먹이 펀치 백을 친다. 점수판이 절반쯤에서 멈춘다.' },
        { s: 'daeheon', t: '오, 괜찮은데? 자세 봐 줄게. 팔 말고 허리로!', f: 'happy' } ] },
    ] },
    { s: 'minjun', t: '대헌아. 이제 하루 두 번만 물어봐. 나도 대답 지어내기 힘들어.', f: 'neutral' },
    { s: 'daeheon', t: '지어냈냐?! …뭐라고 했는데?', f: 'surprised' },
    { s: 'minjun', t: '"곧." 매번.', f: 'neutral' },
    { n: '대헌이 웃음을 터뜨린다. 오락실이 울린다. 카운터의 사장님이 고개를 든다.' },
  ] },

  // 거절 다음 날: 두 배 목소리의 "좋은 아침!" 헬멧은 그대로 네 거
  { id: 'daeheon_f1', slot: 'before', when: 'route=friend', once: true, loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '출근 전, 뒷문 골목. 바이크 옆에 서 있던 대헌이 {name을} 보자마자 팔을 크게 흔든다.' },
    { s: 'daeheon', t: '좋은 아침! 몇 시든 오늘은 아침이라고 하자!', f: 'happy' },
    { n: '목소리가 평소의 두 배다. 눈두덩이 조금 부어 있다. 대헌은 그걸 숨기지 않는다.' },
    { s: 'daeheon', t: '어제 오이도 갔다 왔어! 바닷바람 맞으니까 머리가 싹 비더라. 이제 끝!', f: 'smile' },
    { s: 'daeheon', t: '울고 나서 오이도 갔다 왔어. 물 찼더라! 혼자 봤는데, 그것도 괜찮았어.', f: 'neutral' },
    { n: '대헌이 시트에 걸어 둔 헬멧을 내민다. 남산 가던 날 산 그 헬멧이다.' },
    { n: '헬멧 안쪽에 가격표를 떼어 낸 자국이 아직 하얗게 남아 있다.' },
    { s: 'daeheon', t: '이건 그대로 네 거야. 친구도 뒤에 탈 수 있잖아. 그건 안 바뀌어.', f: 'neutral' },
    { s: 'daeheon', t: '뒷자리 편하다며. 시트는 다시 딱딱한 걸로 안 바꾼다?', f: 'smile', when: 'flag:dh_seat' },
    { c: [
      { t: '(헬멧을 받는다)', aff: 2, ax: { trust: 1, close: 1 }, then: [
        { n: '{name이} 헬멧을 받아 든다. 대헌이 그걸 보고 크게 고개를 끄덕인다. 두 번.' },
        { s: 'daeheon', t: '좋아! 퇴근하고 떡볶이 콜이다. 민준이도 부를게!', f: 'happy' } ] },
      { t: '(그냥 웃어 준다)', aff: 1, ax: { close: 1 }, then: [
        { n: '대헌이 따라 웃는다. 부은 눈이 웃으니까 더 작아진다.' },
        { s: 'daeheon', t: '그래, 그거야! 웃으면 다 괜찮아.', f: 'smile' } ] },
    ] },
    { s: 'daeheon', t: '아, 그리고 이제 "딴 뜻 없어"는 진짜로 쓸 수 있다! 하하, 이건 내가 먼저 웃는다!', f: 'happy' },
    { n: '뒷문 너머로 셔터 올라가는 소리. 대헌이 붕어빵 봉투를 접어 재킷에 넣는다.' },
    { s: 'daeheon', t: '자, 근무! 오늘도 포장 나오는 족족 제가 다 날라요! 잘 부탁해요!', f: 'happy' },
  ] },

  // 친구 길 장기: 제일 크게 응원하는 친구. 처음 말하는 다음 목표
  { id: 'daeheon_f2', slot: 'after', when: 'route=friend,ago:daeheon_f1>=10', once: true, loc: 'cafe', place: '24시 분식집', nodes: [
    { n: '마감 후, 24시 분식집. 대헌이 떡볶이 2인분을 시키고 탁자에 종이 한 장을 펼친다. 학원 안내문이다.' },
    { s: 'daeheon', t: '야, 이거 봐! 이륜차 정비 자격증! 주말반이 있대!', f: 'happy' },
    { s: 'daeheon', t: '태범이 형님한테 어깨너머로 배운 거 있잖아. 그거 진짜로 해 보려고. 시험은 초등학교 이후 처음이다.', f: 'smile' },
    { n: '안내문 귀퉁이에 볼펜으로 숫자가 적혀 있다. 수강료. 그 옆에 "콜 120개".' },
    { s: 'daeheon', t: '나중엔 내 이름 걸고 퀵 하고 싶어. 라이더 몇 명 데리고. 다치면 쉬게 해 주는 데로.', f: 'neutral' },
    { s: 'daeheon', t: '이거 말한 거 네가 처음이야. 민준이한테도 안 했어. 걔는 듣자마자 엑셀 짜 올 거라.', f: 'smile' },
    { s: 'daeheon', t: '너 요즘 {partner과} 잘 지내지? 얼굴에 다 쓰여 있어. 보기 좋다!', f: 'smile', when: 'partner=other' },
    { s: 'daeheon', t: '근데 {partner이} 너 울리면 나한테 말해. 가만 안 둔다! …말로만. 크게.', f: 'happy', when: 'partner=other' },
    { s: 'daeheon', t: '너 다음 평가 때 또 A 받으면 내가 떡볶이 쏜다. 매번!', f: 'happy', when: 'partner=none' },
    { c: [
      { t: '꼭 따. 응원할게.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'daeheon', t: '응원 접수! 시험 날 문자 한 통만 해 줘. "대헌 화이팅". 그거면 붙어.', f: 'happy' } ] },
      { t: '시험 공부 같이 보자.', aff: 2, ax: { close: 2 }, then: [
        { s: 'daeheon', t: '같이? 너 나보다 빨리 외우면 어떡해. 자존심 상하잖아!', f: 'surprised' },
        { s: 'daeheon', t: '…아냐, 좋아. 같이 하자! 진짜 좋다, 이거.', f: 'happy' } ] },
    ] },
    { n: '떡볶이가 나온다. 대헌이 삶은 달걀을 반으로 갈라 노른자 큰 쪽을 {name} 앞접시에 얹는다.' },
    { s: 'daeheon', t: '친구로 있자고 했을 때 솔직히 좀 쓰렸어. 근데 지금은 이게 더 오래 갈 것 같아.', f: 'neutral' },
    { s: 'daeheon', t: '우리 할아버지 될 때까지 떡볶이 먹자. 그땐 내 퀵 회사로 배달시켜!', f: 'happy' },
  ] },

  // 친구 일상: 삼총사 국밥 (vary)
  { id: 'daeheon_fl1', slot: 'daily', when: 'route=friend,seen:daeheon_f2', loc: 'cafe', place: '새벽 국밥집', nodes: [
    { n: '새벽 국밥집. 대헌, 민준, {name}. 셋이 앉으면 탁자가 꽉 찬다.' },
    { s: 'daeheon', t: '자, 오늘의 안건! 하민준 연애 상담! 아니다, 내 시험 공부! 아니다, 일단 먹자!', f: 'happy', vary: [
      { t: '오늘은 내가 쏜다! 정비 모의고사 칠십 점 나왔어. 칠십!' },
      { t: '민준이 오늘 손님한테 웃었대! 이건 국밥 한 그릇 더 시켜야 돼!' } ] },
    { n: '민준이 말없이 깍두기를 셋으로 나눈다. 대헌 몫이 제일 많다.', vary: [
      { n: '민준이 대헌의 국밥에서 다대기를 덜어 낸다. 대헌은 매운 걸 못 먹는다.' } ] },
    { s: 'daeheon', t: '이 조합 좋다. 친구 둘. 나 이거 진짜 오래 하고 싶어.', f: 'smile', vary: [
      { t: '국밥은 셋이 먹어야 맛있어. 둘이면 얘기가 모자라고, 넷이면 국밥이 모자라.' } ] },
  ] },
);

STORY.react.daeheon.push(
  // 설렘이 높았던 대헌: 크게 축하하고 바이크 한 바퀴, 돌아와서 작게
  { id: 'react_daeheon_hi', on: 'dating-hi', when: 'partner=other', loc: 'alley', place: '뒷문 골목', nodes: [
    { s: 'daeheon', t: '진짜요?! 축하해요!!', f: 'happy', alt: [{ when: 'flag:banmal_daeheon', t: '진짜?! 축하한다!!' }] },
    { n: '대헌이 바이크에 올라 골목을 크게 한 바퀴 돈다. 시동 소리가 길게 남는다.' },
    { s: 'daeheon', t: '…저 오늘 밤에 좀 곱씹다 잘게요. 괜찮아요, 진짜로요.', f: 'neutral', alt: [{ when: 'flag:banmal_daeheon', t: '…나 오늘 밤에 좀 곱씹다 잘게. 괜찮아, 진짜로.' }] },
    { s: 'daeheon', t: '{partner이} 부러운 건 부러운 거고요! 내일은 멀쩡하게 올게요!', f: 'smile', alt: [{ when: 'flag:banmal_daeheon', t: '{partner이} 부러운 건 부러운 거고! 내일은 멀쩡하게 온다!' }] },
  ] },
  // 응원·놀림
  { id: 'react_daeheon_lo', on: 'dating-lo', when: 'partner=other', loc: 'alley', place: '뒷문 골목', nodes: [
    { s: 'daeheon', t: '와, 진짜요?! {partner과} 둘이요? 오늘 국밥은 제가 쏩니다!', f: 'happy', alt: [{ when: 'flag:banmal_daeheon', t: '와, 진짜?! {partner과} 둘이? 야, 오늘 국밥은 내가 쏜다!' }] },
    { s: 'daeheon', t: '근무 중엔 티 내지 마요. 저 표정 관리 못 해서 제가 먼저 들켜요!', f: 'smile', alt: [{ when: 'flag:banmal_daeheon', t: '근무 중엔 티 내지 마. 나 표정 관리 못 해서 내가 먼저 들킨다!' }] },
  ] },
  // 친구 민준이 사귄다
  { id: 'react_daeheon_minjun', on: 'dating', about: 'minjun', when: 'partner=other', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '출근 전 크루룸. 대헌이 민준의 등을 철썩 친다. 민준이 사물함에 이마를 박을 뻔한다.' },
    { s: 'daeheon', t: '하민준, 너 이 자식! 나한테 말 안 했지! 친구라는 놈이!', f: 'happy' },
    { n: '민준이 등을 문지르며 "…방금 말하려고 했어." 한다.' },
    { s: 'daeheon', t: '얘 잘 부탁해요. 말은 없어도 진짜 좋은 놈이에요. 제가 보증해요!', f: 'smile', alt: [{ when: 'flag:banmal_daeheon', t: '얘 잘 부탁해. 말은 없어도 진짜 좋은 놈이야. 내가 보증해!' }] },
  ] },
);
