import { STORY } from './story';
// taebeom: 4단계 연애 길 장면과 반응 조각 (design/gdd/romance-branches.md 3.3.6, 3.4). 작성 형식: design/narrative/script-format.md
// 장면의 slot · gate · when · once 는 설계서의 조건을 옮겨 둔 것이다. 바꾸려면 설계서와 같이 바꾼다.
// 태범은 주인공에게 끝까지 존댓말("~요"). 대헌·민준에게만 반말. 대헌은 태범에게 "형님" + 친근한 해요체.
// 🔒 태범의 밤 일은 이야기 4편(taebeom4)에서 태범이 주인공에게 이미 말했다. 여기서는 주인공이 안다는 전제로 쓰되,
//   "그 일", "밤에 하는 일" 로만 부르고 이름·플랫폼 낱말은 쓰지 않는다 (C-14). 아직 말 못 하는 건 "거기서 무슨 말을 하는지" 하나다.
// 답 장면(taebeom_ans)에는 once 를 두지 않는다: 보류 뒤 다시 열리는 답(route=held 갈래)이 같은 장면이라서.
// taebeom_q 의 조건은 설계서의 'flag:tb_pried,trust<22' 대신 'trust<16' 이다: tb_pried 는 사귄 뒤(rd3)에만 세워져
//   답 장면 전의 막힘 조각이 영영 안 열리기 때문. tb_pried 기억은 줄 갈래(alt)로 남겼다 (romance-branches.md 3.3.6 같이 고침).
// 표시: 읽는 것 tb_knot(b) · tb_cup(5) · tb_rumor(6) · life_scooter(상점)
//       세우는 것 tb_trust(rd1, rd3) · tb_pried(rd3). 약속 tb_noask(q → ans·rd4 kept:) · tb_wait(h1) · tb_text(rd3)

STORY.arc.taebeom.push(
  // 막힘: 밤엔 연락이 잘 안 되는 사람. 묻지 않겠다는 약속
  { id: 'taebeom_q', slot: 'after', gate: 'blocked', once: true, when: 'trust<16', loc: 'alley', place: '뒷문 계단', nodes: [
    { n: '마감 후 뒷문 계단. 태범이 껌 종이를 접었다 폈다 한다. 폰이 울리자 화면도 안 보고 끈다.' },
    { s: 'taebeom', t: '밤엔 연락이 잘 안 돼요. 그 일 하는 동안은 폰을 못 봐서요.', f: 'smile', alt: [
      { when: 'flag:tb_pried', t: '밤엔 연락이 잘 안 돼요. …그건 전에도 말했죠.', f: 'neutral' } ] },
    { s: 'taebeom', t: '신입이 문자 보내면 아침에 답할게요. 그게 지금 내가 할 수 있는 최선이에요.', f: 'neutral' },
    { n: '태범이 웃는다. 평소의 느긋한 웃음이다.', alt: [
      { when: 'flag:tb_pried', n: '웃음이 평소보다 짧다. 껌 종이가 손안에서 작은 네모가 된다.' } ] },
    { c: [
      { t: '밤 일은 먼저 안 물을게요.', aff: 2, ax: { trust: 2 },
        promise: { id: 'tb_noask', keep: 'after:taebeom', days: 6, memo: '태범의 밤 일은 묻지 않기' }, then: [
        { s: 'taebeom', t: '…그 약속, 생각보다 무거운 거 알죠? 지켜 주면 나도 하나 갚을게요.', f: 'neutral' } ] },
      { t: '그래도 궁금한 건 궁금해요.', aff: 0, ax: { strain: 1 }, then: [
        { s: 'taebeom', t: '그 솔직함은 좋아요. 진짜로요. 궁금해하는 건 신입 자유예요.', f: 'smile' },
        { s: 'taebeom', t: '대답은 내 자유고요. 그건 서로 봐줘요.', f: 'neutral' } ] },
    ] },
    { s: 'taebeom', t: '오늘은 일찍 들어가요. 난 껌 한 통 더 씹고 갈게요.', f: 'smile' },
  ] },

  // 답: 뒷문 계단. 주인공이 세 번째 이름을 먼저 부른다. 기본 / route=held = 다시 열린 대답 / partner=other = 친구판
  { id: 'taebeom_ans', slot: 'card', gate: 'ans', card: { label: '태범을 이름으로 부르기' }, loc: 'alley', place: '뒷문 계단', nodes: [
    { n: '마감 후 뒷문 계단. 태범이 껌 종이를 무릎에 펴 놓고 볼펜으로 바를 정 자를 긋는다. 금연 날짜다.', alt: [
      { when: 'partner=other', n: '마감 후 뒷문 계단. 껌을 씹던 태범이 발소리에 고개를 든다. 볼펜을 귀에 꽂는다.' },
      { when: 'route=held', n: '마감 후 뒷문 계단. 태범이 껌 종이를 펴 보인다. 바를 정 자가 그새 하나 더 늘었다.' } ] },
    { s: 'taebeom', t: '이십 일 넘겼어요. 자랑하려고 기다린 거 아니에요. 아닌 척하는 중이에요.', f: 'smile', alt: [
      { when: 'partner=other', t: '왔어요? 오늘은 내가 먼저 말할게요. 길지 않아요.', f: 'neutral' },
      { when: 'route=held', t: '왔네요. 하루씩 가자고 했죠. 껌 종이에 바를 정 자로 셌어요.', f: 'smile' } ] },
    { s: 'taebeom', t: '앉아요. 계단 차요. 내 재킷 깔고.', f: 'smile' },
    { n: '태범이 재킷을 계단에 깔아 준다. 자기는 맨 계단에 앉는다.' },
    { s: 'taebeom', t: '그날 가르쳐 준 매듭, 아직 묶을 줄 알아요? 난 그거 볼 때마다 좀 웃겨요.', f: 'smile', when: 'flag:tb_knot,route!=held' },
    { s: 'taebeom', t: '셰이크 기계는 아직 멀쩡해요. 첫 잔 나눠 마신 뒤로 한 번도 안 삐졌어요.', f: 'smile', when: 'flag:tb_cup,route!=held' },
    { s: 'taebeom', t: '안 묻기로 한 거, 지켜 줬죠. 그거 매일 세고 있었어요. 금연보다 열심히.', f: 'neutral', when: 'kept:tb_noask,route!=held' },
    { s: 'taebeom', t: '이름은 아껴 쓴다고 했죠. 그날 이후로 한 번도 안 불렀어요.', f: 'neutral', alt: [
      { when: 'partner=other', t: '그날 계단에서 한 말은 정비 일지처럼 그대로 둘게요. 지우는 건 내 방식이 아니라서요.', f: 'neutral' },
      { when: 'route=held', t: '하루씩 가자는 말, 좋았어요. 그래서 그동안 하나도 안 졸랐어요. 장하죠?', f: 'smile' } ] },
    { s: 'taebeom', t: '사실 아낀 게 아니고, 겁이 나서요.', f: 'shy', alt: [
      { when: 'partner=other', t: '편하게 말해요. 난 껌 한 통이면 웬만한 건 다 넘겨요.', f: 'smile' },
      { when: 'route=held', t: '오늘은 듣기만 할게요. 신입이 정해요.', f: 'neutral' } ] },
    { c: [
      { t: '태범 씨.', aff: 2, ax: { heart: 1, close: 1 }, then: [
        { n: '볼펜이 멈춘다. 껌 종이 위로 줄이 하나 비뚤게 그어진다.' },
        { s: 'taebeom', t: '…반칙이에요. 그건 내가 하려던 건데.', f: 'shy', alt: [
          { when: 'partner=other', t: '…이름 불러 주니까 좋네요. 마지막 선물 받는 것 같아서.', f: 'smile' } ] } ] },
      { t: '이번엔 제가 먼저 불러도 돼요?', when: 'partner=none', aff: 2, ax: { trust: 1, close: 1 }, then: [
        { s: 'taebeom', t: '…신입이요? 나를? 그건 생각 못 했네.', f: 'surprised' },
        { n: '태범이 볼펜을 귀에 꽂고 기다린다. {name이} 이름을 부르자, 태범이 눈을 감았다 뜬다.' } ] },
      { t: '먼저 정리해 줘서 고마워요.', when: 'partner=other', aff: 1, ax: { trust: 1 }, then: [
        { s: 'taebeom', t: '고맙긴요. 이럴 때 써먹으려고 나이 먹는 거예요.', f: 'smile' } ] },
    ] },
    { n: '태범의 손이 무릎 위 헬멧 턱끈을 감았다가 푼다.' },
    { s: 'taebeom', t: '헬멧 쓰고는 말 잘한다고 했죠. 오늘은 안 써요. 그러니까 좀 버벅대도 봐줘요.', f: 'shy' },
    { s: 'taebeom', t: '장난 다 빼고 물을게요. 대답, 지금 들어도 돼요?', f: 'neutral', alt: [
      { when: 'partner=other', t: '대답은 알지만 신입 입으로 한 번 듣고 끝낼게요. 그래야 나도 껌을 줄이죠.', f: 'smile' },
      { when: 'route=held', t: '이번엔 진짜 대답 들을게요. 어느 쪽이어도 난 내일 기계 보러 와요.', f: 'neutral' } ] },
    { c: [
      { t: '사귀어요, 우리.', when: 'partner=none', route: 'dating', aff: 3, ax: { heart: 2, trust: 1 }, then: [
        { n: '태범이 헬멧을 두 손으로 들어 {name}에게 건넨다. 안쪽 패드를 엄지로 한 번 눌러 보고서.' },
        { s: 'taebeom', t: '이제 이 헬멧은 진짜 주인 생겼네요.', f: 'happy' },
        { s: 'taebeom', t: '매장에선 계속 신입이에요. 들키면 대헌이가 제일 시끄러울 거라.', f: 'smile' } ] },
      { t: '아직은 하루씩 가요.', when: 'partner=none,route=none', route: 'held', aff: 2, ax: { trust: 2 }, then: [
        { s: 'taebeom', t: '하루씩 세는 건 내 전공이에요. 껌 종이 한 장 더 사 둘게요.', f: 'smile' } ] },
      { t: '장난 없는 친구로 있고 싶어요.', route: 'friend', aff: 1, ax: { trust: 1 }, then: [
        { n: '태범이 웃는다. 능청이 아니라, 조용한 웃음이다.' },
        { s: 'taebeom', t: '그거 생각보다 어려운 부탁인데. 해 볼게요. 난 고치는 건 잘하니까.', f: 'neutral', alt: [
          { when: 'partner=other', t: '알아요. {partner이} 신입 볼 때 얼굴 보면 다 알아요. 잘됐어요, 진짜로.', f: 'smile' } ] },
        { s: 'taebeom', t: '좋은 친구라. 그 말 정비 일지에 적어 둘게요. 보증서처럼.', f: 'smile', when: 'partner=other' } ] },
    ] },
    { n: '골목 끝 가로등이 깜빡인다. 태범이 일어나 계단에 깔았던 재킷을 털어 {name}의 어깨에 걸쳐 준다.' },
    { s: 'taebeom', t: '들어가요. 오늘은 내가 껌 두 개 씹어도 봐줘요.', f: 'smile' },
    { s: 'taebeom', t: '아, 금연은 계속해요. 그건 누가 뭐라고 대답해도 할 거예요.', f: 'neutral' },
    { n: '태범이 헬멧을 들고 계단을 내려간다. 쓰지 않고 옆구리에 낀 채로.' },
  ], bonus: [
    { s: 'taebeom', t: '오늘 평가 A였죠. 좋은 날 골라 오는 거, 신입도 운이 좋네요.', f: 'smile' },
  ] },

  // 사귄 첫 약속: 밤 일정을 처음 비운 날. 야시장, 공구 노점, 껌 반 통
  { id: 'taebeom_rd1', slot: 'date:night', when: 'route=dating', once: true, loc: 'street', place: '야시장', nodes: [
    { n: '밤 아홉 시, 야시장 입구. 태범이 바이크에 헬멧을 걸고 기다린다. 폰 화면을 보여 주며 웃는다. 비행기 모드다.' },
    { s: 'taebeom', t: '오늘 밤은 통째로 비웠어요. 그 일도 쉰다고 해 놨고요. 이유는 안 적었어요. 신입만 알아요.', f: 'smile' },
    { c: [
      { t: '그 얘기는 안 물을게요. 놀아요.', aff: 2, ax: { trust: 2 }, flag: 'tb_trust', then: [
        { s: 'taebeom', t: '…고마워요. 신입은 내가 제일 듣고 싶은 말을 꼭 제일 짧게 해요.', f: 'shy' } ] },
      { t: '오늘 코스는 태범 씨가 짜요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'taebeom', t: '좋아요. 그럼 각오해요. 내 코스는 좀 기름 냄새 나요.', f: 'smile' } ] },
    ] },
    { n: '야시장 골목. 떡꼬치, 호떡, 회오리 감자. 태범은 음식 앞을 다 지나쳐 공구 노점 앞에서 멈춘다.' },
    { s: 'taebeom', t: '이거 봐요. 육각 렌치 세트가 오천 원. 이 가격이면 반은 휘어요. 그래도 사고 싶네요.', f: 'smile' },
    { n: '태범이 렌치를 하나씩 들어 불빛에 비춰 본다. 음식 앞에서보다 눈이 반짝인다.' },
    { s: 'taebeom', t: '정비소 할 땐 이런 데 오면 반나절 있었어요. 손님들이 내 공구 보고 놀랐어요. 바이크보다 비싸다고요.', f: 'neutral' },
    { s: 'taebeom', t: '그 정비소 자리는 지금 카페예요. 내가 걸어 두던 스패너는 이제 벽 장식이고요.', f: 'neutral', alt: [
      { when: 'seen:taebeom_w2', t: '그 카페 벽에 걸린 스패너 생각나죠? 거기 걸릴 바엔 여기 노점이 나아요.', f: 'smile' } ] },
    { s: 'taebeom', t: '이 얘기 아무한테나 안 해요. 대헌이는 백 번 들어서 귀를 막지만.', f: 'smile' },
    { n: '공구 노점 다음은 과자 가게다. 태범이 껌 한 통을 사서 뜯더니, 반을 덜어 {name}의 손바닥에 쏟는다.' },
    { s: 'taebeom', t: '반 통이요. 금연 동지 가입비예요. 탈퇴는 안 돼요.', f: 'smile' },
    { c: [
      { t: '(껌을 하나 씹는다)', aff: 2, ax: { heart: 2 }, then: [
        { n: '{name이} 껌을 씹는다. 태범이 그걸 보다가 따라 씹는다. 박자가 맞는다.' },
        { s: 'taebeom', t: '같이 씹으니까 담배 생각이 덜 나네요. 이거 특허 내야겠네요.', f: 'smile' } ] },
      { t: '렌치 세트, 제가 사 줄게요.', aff: 2, ax: { close: 1, heart: 1 }, then: [
        { s: 'taebeom', t: '…반은 휜다니까요. 그래도 사 준다고요? 그럼 휜 것도 다 쓸게요.', f: 'shy' } ] },
    ] },
    { n: '주차장으로 가는 길, 태범이 렌치 봉투를 흔들며 걷는다. 쇳소리가 박자처럼 난다.' },
    { n: '야시장 끝, 다리 밑 주차장. 태범이 헬멧을 건넨다. 뒷자리용 헬멧 끈이 새것이다.' },
    { s: 'taebeom', t: '오늘은 밤에 할 일이 하나도 없었어요. 그게 이렇게 좋을 줄 몰랐네요.', f: 'neutral' },
    { s: 'taebeom', t: '밤이 원래 이렇게 길었나. 좋은 쪽으로요.', f: 'smile' },
    { s: 'taebeom', t: '다음 빈 밤도 신입이 가져가요. 예약제예요.', f: 'smile' },
    { n: '시동이 걸린다. 태범은 코너마다 걷는 속도로 돈다. 야시장 불빛이 뒤로 길게 남는다.' },
  ], bonus: [
    { s: 'taebeom', t: '평가 A 받은 날 데이트라니. 오늘 운 다 썼네요, 나.', f: 'smile' },
  ] },

  // 근무 중 숨김: 장난을 안 쳐서 티가 난다 (cast 태범·대헌)
  { id: 'taebeom_rd2', slot: 'after', when: 'route=dating,since>=3', once: true, cast: ['taebeom', 'daeheon'], loc: 'counter', place: '배달 픽업대', nodes: [
    { n: '마감 후 배달 픽업대. 태범이 포장 봉투를 정리한다. {name이} 지나가도 고개만 까딱한다.' },
    { n: '대헌이 헬멧을 쓴 채 둘을 번갈아 본다. 세 번째로 볼 때 헬멧을 벗어 픽업대에 내려놓는다.' },
    { s: 'daeheon', t: '형님, 어디 아파요? 오늘 신입한테 한 번도 안 놀렸어요. 한 번도!', f: 'surprised' },
    { s: 'taebeom', t: '놀릴 게 없었어. 오늘 신입 일 잘했잖아.', f: 'neutral', to: 'daeheon' },
    { s: 'daeheon', t: '형님이 언제 이유 있어서 놀렸어요! 원래 숨 쉬듯이 놀리잖아요!', f: 'flustered', to: 'taebeom' },
    { s: 'daeheon', t: '열나요? 이마 줘 봐요!', f: 'surprised', to: 'taebeom' },
    { n: '대헌이 손바닥을 태범 이마에 척 갖다 댄다. 태범은 피하지도 않고 껌만 씹는다.' },
    { s: 'taebeom', t: '대헌아. 손 치워. 기름 묻는다.', f: 'smile' },
    { n: '대헌이 손을 떼고 자기 이마에 대 본다. 둘을 비교하는 얼굴이 진지하다.' },
    { c: [
      { t: '(대헌의 어깨를 토닥인다)', aff: 1, ax: { close: 1 }, then: [
        { s: 'daeheon', t: '…뭐예요, 둘 다 왜 이렇게 침착해요? 저만 이상한 사람이에요?', f: 'surprised', to: 'taebeom' } ] },
      { t: '태범 씨, 평소처럼 놀려도 돼요.', aff: 2, ax: { trust: 1, heart: 1 }, then: [
        { s: 'taebeom', t: '…그래요? 그럼. 신입, 오늘 모자 거꾸로 쓴 거 알아요? 오후 내내.', f: 'smile' },
        { s: 'daeheon', t: '어, 그건 저도 봤는데! 형님 이제 좀 평소 같네요!', f: 'happy' } ] },
    ] },
    { n: '대헌이 헬멧을 집다가 멈춘다. 태범을 보고, {name을} 보고, 다시 태범을 본다.' },
    { s: 'daeheon', t: '…잠깐만요. 형님 원래 진짜 좋아하는 사람한테는 장난 안 치잖아요. 진지해지잖아요.', f: 'surprised' },
    { s: 'taebeom', t: '대헌아, 콜 떴다.', f: 'smile' },
    { s: 'daeheon', t: '안 떴어요! 저 지금 앱 꺼 놨는데요!', f: 'flustered' },
    { n: '태범이 대헌의 헬멧을 집어 대헌 머리에 씌운다. 실드까지 내린다. 대헌이 그대로 뒷문 밖으로 밀려 나간다.' },
    { s: 'taebeom', t: '근무 중엔 숨기기로 했잖아요. 근데 장난을 빼니까 그게 더 티가 나네. 몰랐어요.', f: 'shy' },
    { c: [
      { t: '장난 안 치는 것도 좋던데요.', aff: 2, ax: { heart: 2 }, then: [
        { s: 'taebeom', t: '…좋았어요? 그럼 반반 해요. 반은 놀리고, 반은 안 놀리고.', f: 'shy' } ] },
      { t: '대헌 씨한텐 말할까요?', aff: 1, ax: { trust: 1 }, then: [
        { s: 'taebeom', t: '걔한텐 내가 말할게요. 언젠가 제대로요. 지금 말하면 저 헬멧 안에서 소리 지를걸요.', f: 'smile' } ] },
    ] },
    { s: 'taebeom', t: '내일부터 다시 놀릴게요. 대신 살살. 신입 전용으로.', f: 'smile' },
  ], bonus: [
    { s: 'taebeom', t: '오늘 평가 A였죠. 이건 놀리는 거 아니에요. 칭찬이에요. 헷갈리게 해서 미안해요.', f: 'smile' },
  ] },

  // 갈등: 밤의 공백 + 누구에게나 하는 능청
  { id: 'taebeom_rd3', slot: 'after', gate: 'conflict', when: 'route=dating,seen:taebeom_rd2', once: true, loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '마감 후 뒷문 골목. {name이} 어젯밤 보낸 문자에는 아침 일곱 시가 되어서야 읽음 표시가 붙었다.' },
    { n: '오늘 저녁에는 단골손님이 픽업대에서 태범에게 사탕을 쥐여 주고 갔다. 태범은 한쪽 눈을 찡긋해서 받았다.' },
    { s: 'taebeom', t: '왔어요? 어제는 미안해요. 밤에 폰을 못 봤어요.', f: 'neutral' },
    { s: 'taebeom', t: '이번 주에 세 번째죠. 알아요. 나도 세고 있었어요.', f: 'neutral' },
    { n: '태범이 뒷주머니를 더듬는다. 껌이 다 떨어졌다.' },
    { c: [
      { t: '묻진 않을게요. 그냥 서운해요.', aff: 2, ax: { trust: 2, strain: 1 }, flag: 'tb_trust', then: [
        { n: '태범의 턱에 힘이 들어간다. 씹을 껌도 없는데.' },
        { s: 'taebeom', t: '…서운하다는 말이 묻는 것보다 더 아프네요. 고마운데 아파요.', f: 'neutral' } ] },
      { t: '그 일 할 땐 무슨 말을 해요?', aff: 0, ax: { strain: 2 }, flag: 'tb_pried', then: [
        { s: 'taebeom', t: '그건 아직 말 못 해요. 미안해요.', f: 'neutral' },
        { s: 'taebeom', t: '거짓말은 안 할게요. 그러니까 지어내지도 않을 거예요. 그게 내가 지킬 수 있는 거예요.', f: 'neutral' } ] },
      { t: '그 사탕 손님은 뭐예요?', aff: 1, ax: { close: 1, strain: 1 }, then: [
        { s: 'taebeom', t: '아, 사탕 손님. 원래 그래요, 나. 누구한테나.', f: 'smile' },
        { s: 'taebeom', t: '…아. 그게 문제구나. 누구한테나라는 게.', f: 'surprised' } ] },
    ] },
    { s: 'taebeom', t: '소문은 그냥 두자고 했었죠. 그땐 재밌었는데. 이제 남 소문이 아니네요.', f: 'neutral', when: 'flag:tb_rumor' },
    { n: '태범이 계단에 앉는다. 주머니에서 껌 대신 라이터를 꺼낸다. 불은 안 켠다. 손가락으로 돌리기만 한다.' },
    { s: 'taebeom', t: '정비소 할 때 버릇이에요. 손님한테 웃고, 농담하고. 그래야 공임 깎아 달란 소리를 덜 들어요.', f: 'neutral' },
    { s: 'taebeom', t: '그게 몸에 붙었어요. 여기 와서도. 신입한테도 그렇게 시작했고.', f: 'neutral' },
    { s: 'taebeom', t: '"신입"이라고 부르는 것도 처음엔 그냥 습관이었어요. 지금은 아니지만.', f: 'neutral' },
    { s: 'taebeom', t: '근데 신입이 그걸 보고 서운하다는 건, 그 웃음이 신입 거라는 얘기잖아요. 그걸 몰랐어요.', f: 'shy' },
    { s: 'taebeom', t: '안 물어봐 주는 거, 그거 믿고 내가 너무 편하게 굴었나 봐요.', f: 'neutral', when: 'flag:tb_trust' },
    { c: [
      { t: '능청만 줄여 줘요. 그거면 돼요.', aff: 1, ax: { close: 1 }, then: [
        { s: 'taebeom', t: '줄일게요. 사탕은 받고, 윙크는 빼고. 그건 할 수 있어요.', f: 'smile' } ] },
      { t: '밤엔 한 줄만 보내 줘요.', aff: 2, ax: { trust: 2 },
        promise: { id: 'tb_text', keep: 'after:taebeom', days: 7, memo: '태범이 밤 문자 보내는지 보기' }, then: [
        { s: 'taebeom', t: '한 줄. "들어갔어요." 매일 열두 시 전에. 그건 약속해요.', f: 'neutral' } ] },
      { t: '오늘은 그냥 들어갈게요.', aff: 0, ax: { strain: 1 }, then: [
        { n: '태범이 고개를 끄덕인다. 붙잡지 않는다. 라이터를 쥔 손가락 마디만 하얘진다.' } ] },
    ] },
    { n: '골목에 바람이 분다. 태범이 라이터를 도로 주머니에 넣는다. 끝내 켜지 않았다.' },
    { s: 'taebeom', t: '그 일 얘기는 아직 다 못 하겠어요. 그 대신 다른 건 다 말할게요. 오늘처럼.', f: 'neutral' },
    { s: 'taebeom', t: '이건 깎지 말고 들어요. 오늘은 내가 잘못했어요.', f: 'neutral' },
    { s: 'taebeom', t: '내일 다시 얘기해요. 오늘 더 말하면 또 능청이 섞일 것 같아서.', f: 'neutral' },
  ], bonus: [
    { s: 'taebeom', t: '평가는 A였죠. 축하해요. …이런 날 이런 얘기해서 미안해요.', f: 'neutral' },
  ] },

  // 화해: 정비 일지 뒷장의 "말할 수 있는 것" 네 줄, 새 헬멧 패드
  { id: 'taebeom_rd4', slot: 'after', when: 'route=dating,seen:taebeom_rd3', once: true, loc: 'car', place: '바이크 옆', nodes: [
    { n: '마감 후, 이륜차 자리. 태범이 정비 일지를 들고 기다린다. 표지에 기름 지문이 겹겹이 찍혀 있다.' },
    { s: 'taebeom', t: '쉬는 시간마다 썼어요. 일지 뒷장에. 정비 기록보다 오래 걸렸어요.', f: 'neutral' },
    { s: 'taebeom', t: '보기 전에 하나만. 웃지 마요. 글씨가 너무 반듯해서 내가 봐도 웃겨요.', f: 'smile' },
    { n: '뒷장이 펼쳐진다. 반듯한 글씨로 제목 한 줄. "말할 수 있는 것."' },
    { n: '"1. 얼굴은 안 나온다. 2. 신입 얘기는 한 번도 안 했다. 3. 하는 동안은 폰을 못 본다. 4. 무슨 말을 하는지는, 언젠가 말할지도 모른다."' },
    { s: 'taebeom', t: '지금 말할 수 있는 건 이게 다예요. 빼고 쓴 건 없어요. 더 쓸 게 없어서 네 줄이에요.', f: 'neutral' },
    { s: 'taebeom', t: '1번부터 3번은 확실해요. 4번은… 내가 용기 내는 데 달렸어요.', f: 'shy' },
    { s: 'taebeom', t: '그날 물었을 때 대답을 못 했잖아요. 이게 대답 대신이라도 되면 좋겠어서요.', f: 'neutral', when: 'flag:tb_pried' },
    { s: 'taebeom', t: '신입은 안 묻는다는 약속을 지켜 줬잖아요. 나도 뭔가 지켜야 공평하죠.', f: 'smile', when: 'kept:tb_noask' },
    { c: [
      { t: '이걸로 충분해요.', aff: 3, ax: { trust: 3, strain: -2 }, then: [
        { n: '태범이 일지를 덮는다. 표지를 손바닥으로 한 번 쓸어 준다.' },
        { s: 'taebeom', t: '…충분하다는 말, 정비 끝내고 손님한테 제일 듣고 싶던 말이에요.', f: 'shy' } ] },
      { t: '4번, 기다릴게요.', aff: 3, ax: { heart: 2, trust: 1, strain: -2 }, then: [
        { s: 'taebeom', t: '기다린다고요. 그건 내 대사인데. 신입은 자꾸 내 대사를 가져가요.', f: 'smile' },
        { s: 'taebeom', t: '언젠가는 진짜 말할게요. 그날도 헬멧 없이.', f: 'neutral' } ] },
    ] },
    { n: '태범이 바이크 짐칸에서 작은 봉투를 꺼낸다. 헬멧 안쪽 패드다. 새것이다.' },
    { s: 'taebeom', t: '신입 헬멧 줘 봐요. 패드가 꺼졌어요. 머리 모양대로 눌려서.', f: 'smile' },
    { n: '낡은 패드가 뜯기고 새 패드가 붙는다. 엄지로 모서리를 꾹꾹 눌러 가며. 셰이크 기계 고칠 때의 그 손이다.' },
    { n: '패드에서 새 천 냄새가 난다. 기름 냄새가 조금 섞였다.' },
    { s: 'taebeom', t: '이건 말 안 하고도 해 줄 수 있는 거예요. 말 못 하는 것보다 이런 게 많았으면 좋겠어요.', f: 'neutral' },
    { c: [
      { t: '(헬멧을 써 본다)', aff: 2, ax: { close: 2 }, then: [
        { n: '{name이} 헬멧을 쓴다. 꼭 맞는다. 태범이 실드를 내려 주고 톡톡 두드린다.' },
        { s: 'taebeom', t: '딱이네요. 정비 완료. 다음 점검은 한 달 뒤예요.', f: 'smile' } ] },
      { t: '태범 씨 헬멧 패드도 갈아요.', aff: 2, ax: { close: 1, heart: 1 }, then: [
        { s: 'taebeom', t: '내 거요? 내 건 괜찮… 아, 안 괜찮네요. 꺼졌네.', f: 'surprised' },
        { s: 'taebeom', t: '같이 갈죠. 둘이 똑같은 패드로. 그건 좀 쑥스럽네요.', f: 'shy' } ] },
    ] },
    { s: 'taebeom', t: '그날 일은 오늘로 정비 끝이에요. 밤엔 짧게라도 연락할게요. 그건 고칠 수 있는 거니까.', f: 'neutral' },
    { n: '태범이 일지를 짐칸에 넣는다. 뒷장 귀퉁이를 접어 둔다. 다시 펼치기 쉽게.' },
  ], bonus: [
    { s: 'taebeom', t: '평가 A 받은 날 정비까지 받았네요. 신입 헬멧이 오늘 제일 운 좋아요.', f: 'smile' },
  ] },

  // 위기 → 장기: 대헌이 알게 된다. 태범의 장난 없는 사과 (cast 태범·대헌)
  { id: 'taebeom_rd5', slot: 'after', when: 'route=dating,since>=15,seen:taebeom_rd4', once: true, cast: ['taebeom', 'daeheon'], loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '마감 후 뒷문 골목. 태범이 {name}의 헬멧 끈을 매 주고 있다. 뒷문이 열린다. 대헌이 쓰레기봉투를 든 채 멈춘다.' },
    { n: '봉투가 바닥에 닿는다. 대헌의 눈이 끈을 매는 손에서 떨어지지 않는다.' },
    { s: 'daeheon', t: '…형님. 그거 지금, 그거예요?', f: 'surprised' },
    { s: 'taebeom', t: '응. 그거야.', f: 'neutral' },
    { s: 'daeheon', t: '언제부터요?', f: 'surprised', to: 'taebeom', alt: [
      { when: 'route@daeheon=friend', t: '언제부터요? 와, 저 진짜 하나도 몰랐네요!', f: 'surprised' },
      { when: 'heart@daeheon>=14', t: '…언제부터요? 아니, 말하지 마요. 듣고 싶은데 듣기 싫어요.', f: 'neutral' } ] },
    { s: 'taebeom', t: '한 달 다 돼 가.', f: 'neutral' },
    { s: 'daeheon', t: '한 달이요?! 형님! 저 택배까지 대신 뜯는 사이잖아요!', f: 'flustered', alt: [
      { when: 'route@daeheon=friend', t: '한 달이요?! 형님! 저 택배까지 대신 뜯는 사이잖아요! 이건 반칙이에요!', f: 'flustered' },
      { when: 'heart@daeheon>=14', t: '한 달이요. …형님 택배는 제가 다 뜯는데, 그건 몰랐네요.', f: 'neutral' } ] },
    { n: '태범이 헬멧 끈에서 손을 뗀다. 껌을 종이에 싸서 주머니에 넣는다. 웃음기가 없다.' },
    { s: 'taebeom', t: '대헌아, 너한테 제일 먼저 말했어야 했는데. 미안하다. 장난 아니고.', f: 'neutral' },
    { n: '대헌이 입을 열었다가 닫는다. 태범이 장난 없이 사과하는 걸 처음 보는 얼굴이다.' },
    { c: [
      { t: '제가 먼저 말했어야 했어요.', aff: 2, ax: { trust: 2 }, pairTo: { 'daeheon|taebeom': { rival: -2 } }, then: [
        { s: 'daeheon', t: '…아니에요. 그건 그쪽이 할 일이 아니죠. 형님이 했어야죠.', f: 'neutral', alt: [
          { when: 'flag:banmal_daeheon', t: '…아니야. 그건 네가 할 일이 아니지. 형님이 했어야지.' } ] } ] },
      { t: '(둘이 얘기하게 한 발 물러선다)', aff: 2, ax: { close: 2 }, then: [
        { n: '{name이} 계단 쪽으로 물러선다. 골목에 라이더 둘만 남는다.' } ] },
    ] },
    { s: 'daeheon', t: '형님은 맨날 저만 놀리고, 정작 중요한 건 안 알려 줘요. 그게 제일 서운해요.', f: 'neutral', to: 'taebeom', alt: [
      { when: 'route@daeheon=friend', t: '형님은 맨날 저만 놀리고 이런 건 안 알려 줘요! 그게 서운하다고요!', f: 'flustered' } ] },
    { s: 'daeheon', t: '…그리고 좀 쓰려요. 그것까지 형님 탓은 아니고요. 그건 제가 알아서 할게요.', f: 'neutral', when: 'heart@daeheon>=14', to: 'taebeom' },
    { s: 'taebeom', t: '그래서 지금 말하는 거야. 늦었지만. 너한테 숨기는 거 하나라도 줄이려고.', f: 'neutral', to: 'daeheon' },
    { n: '대헌이 쓰레기봉투를 다시 든다. 한참 들고만 있다가, 봉투로 태범의 어깨를 툭 친다.' },
    { s: 'daeheon', t: '형님, 하나만 약속해요. 신입 울리면 바이크 타이어 바람 진짜 빼 버릴 거예요!', f: 'smile' },
    { s: 'taebeom', t: '응. 그땐 내가 직접 빼 줄게.', f: 'smile' },
    { s: 'daeheon', t: '그리고 형님! 축하해요. 이건 진짜로요. 크게 말할 거예요. 축하해요!', f: 'happy', alt: [
      { when: 'heart@daeheon>=14', t: '…그래도 축하해요, 형님. 진심이에요. 오늘 밤에 좀 곱씹고, 내일은 크게 할게요.', f: 'smile' } ] },
    { c: [
      { t: '(대헌에게 고개를 숙인다)', aff: 1, ax: { trust: 1 }, then: [
        { s: 'daeheon', t: '에이, 그런 거 하지 마요! 저 이런 거 약해요!', f: 'flustered', alt: [
          { when: 'flag:banmal_daeheon', t: '에이, 그런 거 하지 마! 나 이런 거 약해!' } ] } ] },
      { t: '(태범의 손을 잡는다)', aff: 2, ax: { heart: 2 }, then: [
        { n: '태범의 손가락이 잠깐 굳었다가 {name}의 손을 마주 쥔다. 대헌이 하늘을 올려다본다.' },
        { s: 'daeheon', t: '아, 보는 데서 그러지 마요! 형님, 손 놔요. 아니, 놓지 마요. 몰라요!', f: 'flustered' } ] },
    ] },
    { n: '대헌이 시동을 건다. 골목 끝에서 경적을 한 번 크게 울리고 사라진다.' },
    { s: 'taebeom', t: '쟤는 저게 축하예요. 내일 아침이면 단톡방에 이모티콘 백 개 올라올 거예요.', f: 'smile' },
    { s: 'taebeom', t: '앞으로는 숨기는 거 줄일게요. 신입한테도, 대헌이한테도. 말할 수 있는 만큼부터.', f: 'neutral' },
  ], bonus: [
    { s: 'taebeom', t: '평가는 A였고, 대헌이한테 혼도 났고. 오늘 하루 꽉 찼네요.', f: 'smile' },
  ] },

  // 연인 일상 1: 금연 날짜 세기 (vary)
  { id: 'taebeom_dl1', slot: 'daily', when: 'route=dating,seen:taebeom_rd1', loc: 'alley', place: '뒷문 계단', nodes: [
    { n: '마감 후 뒷문 계단. 태범이 껌 종이에 줄을 하나 긋는다. 종이가 꽤 두툼해졌다.', vary: [
      { n: '마감 후 뒷문 계단. 태범이 껌 종이를 세다가 포기하고 달력 앱을 켠다.' },
      { n: '마감 후 뒷문 계단. 태범이 새 껌 종이를 꺼낸다. 헌 종이는 정비 일지 사이에 끼워 뒀다.' } ] },
    { s: 'taebeom', t: '오늘도 한 줄 늘었어요. 이 정도면 떡 돌려야 되나.', f: 'smile', vary: [
      { t: '숫자가 꽤 커졌어요. 이제 세는 게 아니라 그냥 사는 거예요.' },
      { t: '며칠째인지 까먹었어요. 신입이 세 줘요. 난 이제 안 세도 될 것 같아서.' } ] },
    { s: 'taebeom', t: '피우고 싶을 때 신입 생각하면 껌 하나로 넘어가요. 효과 좋아요, 신입.', f: 'smile', vary: [
      { t: '요즘은 껌도 덜 씹어요. 턱이 심심하면 신입한테 말을 걸어요. 그게 더 좋더라고요.' } ] },
    { n: '태범이 껌 하나를 반으로 잘라 {name}에게 건넨다. 반씩 나누는 게 둘의 규칙이 됐다.' },
  ] },

  // 연인 일상 2: 이름은 하루 한 번 (9편 회수). 근무로 들어가며 "신입"
  { id: 'taebeom_dl2', slot: 'before', when: 'route=dating,seen:taebeom_rd2', gapDays: 6, loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '출근 전, 뒷문 골목. 태범이 바이크 옆에서 장갑을 낀다. 주위를 한 번 둘러본다.' },
    { s: 'taebeom', t: '{name} 씨. …오늘 치 다 썼다. 하루 한 번이에요. 아껴 쓰기로 했잖아요.', f: 'smile' },
    { c: [
      { t: '저도 하루 한 번만요. 태범 씨.', aff: 1, ax: { heart: 1 }, then: [
        { s: 'taebeom', t: '…아, 이건 반칙인데. 출근 전에 이러면 하루 종일 웃고 다녀요.', f: 'shy' } ] },
      { t: '두 번 부르면요?', aff: 1, ax: { close: 1 }, then: [
        { s: 'taebeom', t: '두 번 부르면 그날은 일 못 해요. 콜을 놓쳐요. 실험해 봤어요.', f: 'smile' } ] },
    ] },
    { n: '픽업대 쪽에서 첫 주문 벨이 울린다. 태범이 실드를 반만 내린다.' },
    { s: 'taebeom', t: '자, 이제부턴 신입이에요. 신입, 오늘도 천천히 해요.', f: 'smile' },
  ] },

  // 기념일: 정비 일지의 "정기 점검" (vary)
  { id: 'taebeom_anniv', slot: 'after', gate: 'anniv', when: 'route=dating', loc: 'car', place: '바이크 옆', nodes: [
    { n: '마감 후 이륜차 자리. 태범이 정비 일지를 펼쳐 내민다. 오늘 날짜 칸에 "정기 점검"이라고 적혀 있다.' },
    { s: 'taebeom', t: '바이크 점검 아니에요. 신입이랑 나 점검. 이십 일마다 하기로 했어요. 혼자서.', f: 'smile', vary: [
      { t: '두 번째 정기 점검이에요. 지난번 결과는 "이상 없음". 이번에도 그럴 거예요.' },
      { t: '또 점검 날이에요. 이쯤 되면 점검이 아니라 그냥 핑계예요. 알아요.' } ] },
    { s: 'taebeom', t: '점검 항목. 하나, 잘 웃는가. 둘, 밥은 먹는가. 셋, 아직 내 뒷자리에 타는가.', f: 'smile' },
    { n: '항목마다 태범이 볼펜으로 동그라미를 친다. 마지막 칸에는 묻지도 않고 동그라미부터.', vary: [
      { n: '태범이 지난번 장을 넘겨 보여 준다. 동그라미 세 개가 그대로 있다.' } ] },
    { s: 'taebeom', t: '정비 완료. 다음 점검 때까지 무사고로 가요.', f: 'smile', vary: [
      { t: '정비 완료. 부품 교체는 필요 없어요. 앞으로도 안 할 거고요.' } ] },
  ] },

  // 보류 중: 조르기 금지, 껌이 늘었다
  { id: 'taebeom_h1', slot: 'after', when: 'route=held', once: true, loc: 'alley', place: '뒷문 계단', nodes: [
    { n: '마감 후 뒷문 계단. 태범의 발밑에 껌 종이가 수북하다. 오늘만 한 통이다.' },
    { s: 'taebeom', t: '아, 이거요? 조르기 금지 기간이라서요. 입이 심심하면 졸라 버릴까 봐 껌으로 막는 중이에요.', f: 'smile' },
    { s: 'taebeom', t: '하루에 열 번쯤 신입한테 문자를 쓰다가 지워요. 껌이 그 열 번을 막아 줘요.', f: 'smile' },
    { s: 'taebeom', t: '조르는 것만큼 기다리는 것도 잘해요. 정비소 할 땐 부품 기다리는 게 일이었거든요.', f: 'neutral' },
    { n: '말하는 사이에 껌 하나를 또 깐다. 태범이 그걸 보고 스스로 웃는다.' },
    { s: 'taebeom', t: '…근데 부품을 이렇게 보고 싶어 하진 않았는데요.', f: 'shy' },
    { c: [
      { t: '(껌 하나를 받는다)', aff: 2, ax: { close: 2 },
        promise: { id: 'tb_wait', keep: 'after:taebeom', days: 5, memo: '태범에게 대답하러 가기' }, then: [
        { n: '{name이} 손을 내민다. 태범이 껌을 올려놓다가 하나를 더 올린다.' },
        { s: 'taebeom', t: '두 개예요. 신입도 나 조르고 싶으면 씹어요. 공평하게.', f: 'smile' } ] },
      { t: '금연은 며칠째예요?', aff: 2, ax: { trust: 1, heart: 1 }, then: [
        { s: 'taebeom', t: '껌 종이로 두 장째요. 이거 물어봐 주는 사람이 신입밖에 없어요.', f: 'smile' },
        { s: 'taebeom', t: '보류도 금연이랑 비슷해요. 하루씩 세면 돼요. 난 세는 거 잘해요.', f: 'neutral' } ] },
    ] },
    { n: '태범이 껌 종이를 모아 주머니에 넣는다. 계단이 깨끗해진다.' },
    { s: 'taebeom', t: '아, 오늘 셰이크 기계 또 삐졌어요. 고쳐 놨어요. 이 얘기 하려고 기다린 건 아닌데, 겸사겸사.', f: 'smile' },
    { n: '골목 끝으로 오토바이 한 대가 지나간다. 태범이 버릇처럼 중얼거린다. "체인 늘었네."' },
    { s: 'taebeom', t: '대답은 천천히 해요. 진짜로요. 대신 날짜는 신입이 정해 줘요. 달력에 동그라미 치게.', f: 'neutral' },
    { s: 'taebeom', t: '동그라미는 내가 직접 칠게요. 연필 말고 볼펜으로.', f: 'smile', alt: [
      { when: 'seen:daeheon6', t: '동그라미는 내 글씨로 칠게요. 대헌이를 속였던 가짜 생일 때처럼은 안 해요.' } ] },
    { n: '태범이 헬멧을 쓰고 일어난다. 실드를 내리기 전에 한 번 웃는다. 이번엔 짧지 않은 웃음이다.' },
  ] },

  // 거절 다음 날: 능청이 많은 날 (cast 태범·대헌)
  { id: 'taebeom_f1', slot: 'before', when: 'route=friend', once: true, cast: ['taebeom', 'daeheon'], loc: 'counter', place: '배달 픽업대', nodes: [
    { n: '출근 전, 배달 픽업대. 태범이 평소보다 말이 많다. 픽업대 화면에 대고도 농담을 한다.' },
    { s: 'taebeom', t: '신입, 오늘 모자 각 좋네요. 그 각이면 손님 셋은 더 와요. 셋.', f: 'smile' },
    { s: 'taebeom', t: '대헌아, 너 오늘 머리 왜 그래. 헬멧이랑 싸웠냐?', f: 'smile' },
    { s: 'daeheon', t: '형님, 오늘 너무 시끄러워요. 무슨 일 있어요?', f: 'surprised' },
    { s: 'taebeom', t: '일은 무슨. 날씨가 좋잖아.', f: 'smile' },
    { s: 'daeheon', t: '비 오는데요?!', f: 'surprised', to: 'taebeom' },
    { s: 'taebeom', t: '비 오는 날이 좋은 날이야. 콜 많잖아.', f: 'smile' },
    { c: [
      { t: '(모른 척 앞치마를 맨다)', aff: 1, ax: { close: 1 }, then: [
        { n: '태범이 {name을} 힐끗 본다. 말없이 껌 하나를 픽업대에 올려 둔다.' } ] },
      { t: '태범 씨, 고마워요.', aff: 2, ax: { trust: 2 }, then: [
        { n: '태범의 농담이 뚝 끊긴다. 한 박자 뒤에 웃는다. 이번엔 조용하게.' },
        { s: 'taebeom', t: '…고마운 건 나예요. 솔직하게 말해 줘서. 그거 어려운 거 알아요.', f: 'neutral' } ] },
    ] },
    { n: '대헌이 태범과 {name을} 번갈아 본다. 눈이 가늘어진다.' },
    { s: 'daeheon', t: '둘이 뭐예요? 아, 몰라요! 형님, 콜 떴어요. 진짜로!', f: 'flustered' },
    { n: '대헌이 헬멧을 쓰고 먼저 나간다. 태범이 헬멧 끈을 매며 따라간다.' },
    { n: '문턱에서 태범이 한 번 돌아본다. 농담 없이, 고개만 한 번 끄덕인다.' },
    { s: 'taebeom', t: '자, 일해요, 신입. 우리는 하던 대로 가요.', f: 'smile' },
  ] },

  // 친구 길 장기: 장난 없는 정비 수업
  { id: 'taebeom_f2', slot: 'weekend', when: 'route=friend,ago:taebeom_f1>=10', once: true, loc: 'park', place: '매장 뒤 공터', nodes: [
    { n: '쉬는 날 낮, 매장 뒤 공터. 태범이 공구 가방을 펼쳐 놓았다. 렌치가 크기 순서대로 누워 있다.' },
    { s: 'taebeom', t: '오늘은 장난 없는 날이에요. 수업이니까. 수업료는 점심 한 끼.', f: 'smile' },
    { n: '공터 한쪽에 {name}의 스쿠터가 서 있다. 태범이 타이어를 엄지로 눌러 본다.', when: 'flag:life_scooter' },
    { s: 'taebeom', t: '얘 바람이 좀 빠졌네요. 주인 닮아서 무리했나.', f: 'smile', when: 'flag:life_scooter' },
    { s: 'taebeom', t: '오늘 실습은 내 바이크로 해요. 망가뜨려도 괜찮아요. 고치는 건 내가 하니까.', f: 'smile', when: '!flag:life_scooter' },
    { s: 'taebeom', t: '첫 번째, 체인. 손가락으로 눌러서 이만큼 내려가면 정상이에요. 손가락 한 마디.', f: 'neutral' },
    { n: '{name이} 체인을 누른다. 태범이 옆에서 손가락 마디를 대어 재 준다. 손등이 스친다. 태범은 아무렇지 않게 다음 공구를 집는다.' },
    { c: [
      { t: '하나도 안 빼고 배울게요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'taebeom', t: '좋아요. 다 배우면 신입이 내 바이크 봐 줘요. 나도 정비 받는 쪽 해 보게.', f: 'smile' } ] },
      { t: '다음엔 대헌 씨도 불러요.', aff: 1, ax: { close: 1 }, pairTo: { 'daeheon|taebeom': { bond: 1 } }, then: [
        { s: 'taebeom', t: '대헌이요? 걔 오면 수업이 시합 돼요. 누가 먼저 조이나.', f: 'smile' },
        { s: 'taebeom', t: '…그래도 좋네요. 셋이면 공구가 모자라겠지만.', f: 'neutral' } ] },
    ] },
    { n: '두 시간 뒤. 둘 다 손톱 밑이 까맣다. 태범이 물티슈를 반으로 찢어 건넨다.' },
    { s: 'taebeom', t: '정비소 접고 나서 누구 가르친 건 처음이에요. 가르치는 거, 생각보다 재밌네요.', f: 'neutral' },
    { s: 'taebeom', t: '장난 없는 친구, 해 보니까 할 만하네요. 아니, 꽤 좋네요.', f: 'smile' },
    { s: 'taebeom', t: '요즘 껌이 반 통으로 줄었어요. 친구 하는 게 몸에도 좋네요.', f: 'neutral' },
    { n: '태범이 공구를 크기 순서대로 다시 눕힌다. 마지막 렌치 하나를 {name}에게 건넨다.' },
    { s: 'taebeom', t: '이건 가져가요. 입학 선물이에요. 정비 동지 증표.', f: 'smile' },
  ] },

  // 친구 일상: 정비 일지 뒷장의 신입 칸 (vary)
  { id: 'taebeom_fl1', slot: 'daily', when: 'route=friend,seen:taebeom_f2', loc: 'counter', place: '배달 픽업대', nodes: [
    { n: '마감 후 배달 픽업대. 태범이 정비 일지 뒷장을 펼쳐 보여 준다. "신입 정비 기록"이라는 칸이 생겼다.' },
    { s: 'taebeom', t: '오늘 기록. 체인 장력 확인, 합격. 손 다칠 뻔함, 한 번.', f: 'smile', vary: [
      { t: '오늘 기록. 타이어 공기압 혼자 맞춤. 대헌이보다 빠름. 이건 대헌이한테 비밀이에요.' },
      { t: '오늘 기록. 오일 확인. 걸레를 거꾸로 듦. 그래도 합격.' } ] },
    { s: 'taebeom', t: '요즘 이 칸 쓰는 게 제일 재밌어요. 바이크 기록보다.', f: 'smile', vary: [
      { t: '다음 장도 신입 칸으로 비워 둘게요. 단골이니까.' } ] },
    { n: '태범이 일지를 덮고 그 위에 껌 하나를 올려 둔다. 수업료 영수증 대신이다.' },
  ] },
);

STORY.react.taebeom.push(
  // 설렘이 높았던 태범: 능청으로 덮고, 헬멧은 이제 안 내민다
  { id: 'react_taebeom_hi', on: 'dating-hi', when: 'partner=other', loc: 'alley', place: '뒷문 골목', nodes: [
    { s: 'taebeom', t: '아, 졌네요.', f: 'smile' },
    { s: 'taebeom', t: '{partner이} 먼저 왔네요. 축하해요, 신입. 진짜로요.', f: 'smile' },
    { n: '퇴근길, 태범이 뒷자리 헬멧을 내밀려다 손을 거둔다. 자기 헬멧만 쓴다.' },
    { s: 'taebeom', t: '이제 이건 안 내밀게요. 신입 뒷자리는 따로 있으니까.', f: 'neutral' },
  ] },
  // 응원·놀림
  { id: 'react_taebeom_lo', on: 'dating-lo', when: 'partner=other', loc: 'alley', place: '뒷문 골목', nodes: [
    { s: 'taebeom', t: '{partner과} 신입이라. 잘 어울려요.', f: 'smile' },
    { s: 'taebeom', t: '놀릴 거리가 하나 늘었네요. 각오해요, 둘 다.', f: 'smile' },
  ] },
  // 대헌이 사귄다 (cast 태범·대헌)
  { id: 'react_taebeom_daeheon', on: 'dating', about: 'daeheon', when: 'partner=other', cast: ['taebeom', 'daeheon'], loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '출근 전 뒷문. 태범이 대헌의 어깨에 팔을 척 걸친다. 대헌은 벌써 귀부터 빨갛다.' },
    { s: 'taebeom', t: '대헌아, 이제 놀려도 되지? 참느라 혼났어.', f: 'smile' },
    { s: 'daeheon', t: '안 돼요! 형님, 절대 안 돼요!', f: 'flustered' },
    { n: '대헌이 헬멧을 얼굴 앞에 방패처럼 든다. 태범이 그 헬멧 위를 톡톡 두드린다.' },
    { s: 'taebeom', t: '신입, 얘 잘 부탁해요. 시끄러운데 진국이에요.', f: 'smile' },
  ] },
);
