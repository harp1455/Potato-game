import { STORY } from './story';
// 크루끼리 장면 (design/gdd/crew-ensemble.md 3.3): 우정·경쟁·질투·갈등·다인. 작성 형식: design/narrative/script-format.md
// cast 는 나오는 크루(화자는 이 안에서만), castRule 은 그날 엔진이 정하는 등장(top2heart, partner+2, partners, all, today+2).
// 다인 장면은 주인(owner)이 없어 tb 가 안 먹는다: 성도·대헌이 주인공에게 하는 말은 t 를 존댓말로 쓰고 alt(flag:banmal_*)로 반말 판을 단다.
// 주인이 없어 선택지의 aff·ax 는 아무에게도 안 간다: 효과는 axTo(크루 축)·pairTo(크루 사이)로만 준다 (aff 는 0).

const BM_SD = 'flag:banmal_seongdo', BM_DH = 'flag:banmal_daeheon';
// 다인 장면에는 주인이 없어 tense 를 쓸 수 없다. 대신 크루마다 "연인인데 다투는 중"이 아닌지를 적는다 (갈등 rd3 을 봤으면 화해 rd4 도 봤고, 서운함이 4 아래).
const ALL = ['seongdo', 'minjun', 'gwangsik', 'gwancheol', 'daeheon', 'taebeom'];
/** 나오는 크루 가운데 지금 다투는 연인이 없을 때. 미뤄질 뿐 화해하면 다시 열린다. */
const calm = (...cs: string[]) => cs.map(c => `any(partner!=${c},!seen:${c}_rd3,seen:${c}_rd4),any(partner!=${c},strain@${c}<4)`).join(',');
/** 연인이 c 이고 다투지 않을 때. */
const withLover = (c: string) => `partner=${c},any(!seen:${c}_rd3,seen:${c}_rd4),strain@${c}<4`;

STORY.ensemble.push(
  // E01 우정: 대헌과 민준이 처음 만난 날
  { id: 'ens_kube_night', slot: 'card', cast: ['daeheon', 'minjun'], when: `bond(daeheon,minjun)>=12,week>=2,${calm('daeheon', 'minjun')}`, once: true, card: { label: '대헌이랑 민준이 아직 뒷문에 있다' }, loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '마감 후 뒷문 골목. 대헌은 쓰레기통 뚜껑에 걸터앉았고, 민준은 벽에 기대 캔을 딴다.' },
    { s: 'daeheon', t: '야 하민준, 우리 처음 본 날 기억나? 나 그거 지금 {name}한테 다 말할 거야.', f: 'happy' },
    { s: 'minjun', t: '삼 년 전 시월 십이일. 화요일.', f: 'neutral' },
    { s: 'daeheon', t: '날짜까지 외우고 있냐! 와, 너 진짜 무섭다.', f: 'surprised' },
    { s: 'daeheon', t: '그날 배달 끝나고 음악 소리 따라 들어갔거든. 광식이 형 가게인지도 모르고.', f: 'smile' },
    { s: 'daeheon', t: '들어가자마자 알았지. 아, 나 잘못 왔구나. 근데 콜라는 이미 시켰고!', f: 'flustered' },
    { s: 'minjun', t: '콜라에 빨대 두 개 꽂았어. 왜 두 개냐고 물으니까.', f: 'neutral' },
    { s: 'minjun', t: '"혼자 온 거 티 안 나게." 그랬어.', f: 'neutral' },
    { s: 'daeheon', t: '야! 그걸 왜 기억해! 다른 건 다 잊어도 되는데 그건 잊으라고!', f: 'flustered' },
    { s: 'minjun', t: '그날 나한테 "고생하세요" 한 손님, 너 하나였어.', f: 'neutral' },
    { n: '대헌이 무릎 위 헬멧을 들었다 놨다 한다.' },
    { s: 'daeheon', t: '그거야 네가 땀을 엄청 흘리고 있었으니까! 당연한 말 한 건데.', f: 'shy' },
    { s: 'minjun', t: '당연한 말 하는 사람이 별로 없었어. 그래서 번호 물어봤어.', f: 'neutral' },
    { s: 'daeheon', t: '근데 삼 년째 얘 답장은 "응" 아니면 "ㅇ"이에요. 이게 친구예요?', f: 'happy', alt: [
      { when: BM_DH, t: '근데 삼 년째 얘 답장은 "응" 아니면 "ㅇ"이야. 이게 친구냐?' } ] },
    { c: [
      { t: '먼저 말 건 건 대헌 씨네요', aff: 0, axTo: { daeheon: { close: 1 } }, pairTo: { 'daeheon|minjun': { bond: 1 } }, then: [
        { s: 'daeheon', t: '그쵸? 제가 원래 사람을 잘 사귀어요! 하하!', f: 'happy', alt: [
          { when: BM_DH, t: '그치? 내가 원래 사람을 잘 사귀어! 하하!' } ] },
        { s: 'minjun', t: '…시끄러운 걸 잘하는 거야.', f: 'neutral' } ] },
      { t: '날짜 외운 민준 씨가 더 대단해요', aff: 0, axTo: { minjun: { close: 1 } }, pairTo: { 'daeheon|minjun': { bond: 1 } }, then: [
        { s: 'minjun', t: '외운 거 아니야. 그냥 남아 있었어.', f: 'shy' },
        { s: 'daeheon', t: '그게 외운 거라고! 하민준 이거, 은근히 감동이네.', f: 'smile' } ] },
    ] },
    { n: '민준이 빈 캔을 대헌의 헬멧 위에 올린다. 대헌이 그걸 집어 분리수거함에 던진다. 한 번에 들어간다.' },
    { s: 'daeheon', t: '봤지? 들어갔다! 오늘 운 좋다. 가자, 라면 먹으러!', f: 'happy' },
    { s: 'minjun', t: '…넌 매일 운이 좋다고 해.', f: 'smile' },
  ] },

  // E02 갈등→화해: 옛 사장이 버릇대로 지시한 날
  { id: 'ens_old_boss', slot: 'card', cast: ['gwangsik', 'gwancheol', 'minjun'], when: `rival(gwancheol,gwangsik)>=4,week>=3,!seen:ens_gs_truth,${calm('gwangsik', 'gwancheol', 'minjun')}`, once: true, card: { label: '정산하는 셋 사이에 끼기' }, loc: 'hall', place: '마감한 홀', nodes: [
    { n: '마감 정산. 광식이 포스 앞에서 영수증 롤을 감으며 고개도 들지 않는다.' },
    { s: 'gwangsik', t: '관철 씨, 트레이 닦아요. 민준아, 냉동창고 재고 다시 세요. 신입은 바닥 부탁합니다.', f: 'neutral' },
    { n: '관철의 손은 벌써 행주로 가 있다. 민준은 움직이지 않는다.' },
    { s: 'minjun', t: '사장님. 지금 우리 같은 시급이에요.', f: 'neutral' },
    { n: '영수증 롤이 멈춘다.' },
    { s: 'gwancheol', t: '어차피 할 일인데요, 뭐. 재고는 저랑 같이 세요, 민준이.', f: 'smile' },
    { s: 'minjun', t: '관철 형은 십 년 동안 그렇게 넘겼잖아요. 이번엔 안 넘겨요.', f: 'neutral' },
    { s: 'gwangsik', t: '민준아. 지금 나한테 대드는 거냐.', f: 'annoyed' },
    { s: 'minjun', t: '아니요. 시급 얘기요. 일은 나눠서 하면 돼요.', f: 'neutral' },
    { c: [
      { t: '광식 씨도 같이 정리해요', aff: 0, axTo: { gwangsik: { close: 1 } }, pairTo: { 'gwancheol|gwangsik': { rival: -2 } }, then: [
        { s: 'gwangsik', t: '…맞네. 미안. 같이 정리하자.', f: 'neutral' },
        { s: 'gwancheol', t: '광식 씨 입에서 미안이 나왔어요. 민준이, 방금 들었어요?', f: 'surprised' },
        { s: 'minjun', t: '녹음은 못 했어요.', f: 'neutral' } ] },
      { t: '바닥은 금방 해요, 웃으며 넘긴다', aff: 0, axTo: { gwancheol: { close: 1 } }, then: [
        { s: 'gwancheol', t: '그래요, 빨리 끝내고 다 같이 나가요.', f: 'smile' },
        { s: 'gwangsik', t: '아니야. 민준이 말이 맞아. 미안하다. 나도 할게.', f: 'neutral' } ] },
    ] },
    { n: '넷이 홀을 나눠 닦는다. 걸레를 쥔 광식의 손이 어색하다. 테이블 모서리부터 닦는다.' },
    { s: 'gwangsik', t: '이거 원래 어느 쪽부터 닦아.', f: 'neutral' },
    { s: 'minjun', t: '안쪽에서 바깥쪽이요. 사장님이 옛날에 우리한테 그렇게 시켰어요.', f: 'neutral' },
    { s: 'gwangsik', t: '내가 그랬나. 맞는 말 했네, 나.', f: 'smile' },
    { s: 'gwancheol', t: '그때도 맞는 말은 많이 하셨어요. 말투가 문제였죠.', f: 'smile' },
    { n: '광식은 대꾸 없이 다음 테이블로 간다. 걸레질이 아까보다 조금 빠르다.' },
  ] },

  // E03 갈등: 트레이너와 옛 사장의 교육 방식
  { id: 'ens_old_trainee', slot: 'card', cast: ['seongdo', 'gwangsik'], when: `rival(gwangsik,seongdo)>=3,rank<=senior,week>=2,${calm('seongdo', 'gwangsik')}`, once: true, card: { label: '성도와 광식, 교육 방식 이야기' }, loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 성도가 화이트보드에 응대 순서를 적다가 마커 뚜껑을 입에 문다.' },
    { s: 'seongdo', t: '주문 순서 한 번만 다시 볼게요. 받고, 확인하고, 결제 전에 한 번 더!', f: 'smile' },
    { s: 'gwangsik', t: '한 선생, 그건 비효율이야. 확인을 두 번 하면 줄이 두 배로 밀려.', f: 'neutral' },
    { s: 'gwangsik', t: '내 가게에선 한 번에 받았어. 틀리면 그 자리에서 고치면 되고.', f: 'neutral' },
    { s: 'seongdo', t: '광식 씨 가게에선 그게 됐겠죠. 근데 여긴 하루 주문이 칠백 개예요.', f: 'smile' },
    { s: 'gwangsik', t: '숫자는 내가 더 잘 알아. 칠백 개에 확인 삼 초씩이면 하루 삼십오 분이야.', f: 'neutral' },
    { n: '성도가 마커 뚜껑을 닫는다. 딸깍 소리가 크다.' },
    { s: 'seongdo', t: '그 삼십오 분으로 환불 열 건을 막아요. 그리고 광식 씨.', f: 'neutral' },
    { s: 'seongdo', t: '여기선 제가 트레이너예요. 웃으면서 하는 말인데, 웃자고 하는 말은 아니에요.', f: 'smile' },
    { n: '광식의 눈썹이 올라간다. 두 사람이 동시에 {name} 쪽을 본다.' },
    { c: [
      { t: '성도 씨 방식대로 할게요', aff: 0, axTo: { seongdo: { trust: 1 } }, pairTo: { 'gwangsik|seongdo': { rival: 1 } }, then: [
        { s: 'seongdo', t: '고마워요! 편들어 줘서가 아니라, 제대로 봐 줘서요.', f: 'happy' },
        { s: 'gwangsik', t: '둘이 편먹었네. 알았어. 해 보지.', f: 'annoyed' } ] },
      { t: '광식 씨 방식도 들어 봐요', aff: 0, axTo: { gwangsik: { trust: 1 } }, pairTo: { 'gwangsik|seongdo': { bond: 1 } }, then: [
        { s: 'seongdo', t: '좋아요, 딱 한 번만! 대신 숫자로 설득하셔야 돼요.', f: 'smile' },
        { s: 'gwangsik', t: '숫자라면 자신 있지. 다음 출근 때 표로 뽑아 올게.', f: 'neutral' } ] },
    ] },
    { n: '광식이 수첩을 꺼내 뭔가 적는다. 다 적고 나서 성도를 다시 본다.' },
    { s: 'gwangsik', t: '근데 한 선생. 방금 그 말투, 괜찮았어. 사장 해도 되겠어.', f: 'smile' },
    { s: 'seongdo', t: '저 사장 안 할 거예요! …칭찬은 받을게요. 고마워요.', f: 'flustered' },
  ] },

  // E04 경쟁: 라이더 둘의 콜 수 내기
  { id: 'ens_rider_bet', slot: 'card', cast: ['daeheon', 'taebeom'], when: `rival(daeheon,taebeom)>=2,week>=2,${calm('daeheon', 'taebeom')}`, once: true, card: { label: '라이더 둘의 콜 수 내기' }, loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '마감 후 뒷문. 라이더 둘이 폰 화면을 맞대고 있다. 오늘 콜 수 내기의 결산이다.' },
    { s: 'daeheon', t: '저 스물아홉 콜이요! 신호 한 번도 안 놓쳤어요. 형님은요?', f: 'happy' },
    { s: 'taebeom', t: '서른하나.', f: 'smile' },
    { s: 'daeheon', t: '말이 돼요? 아까 뒷문에서 쉬고 있었잖아요! 제가 봤어요!', f: 'surprised' },
    { s: 'taebeom', t: '그동안 주문이 쌓였지. 같은 아파트 세 건을 한 번에 들고 갔어. 묶음이라고 해.', f: 'smile' },
    { s: 'daeheon', t: '그거 반칙이에요! 아니, 반칙은 아닌데… 반칙 같아요!', f: 'flustered' },
    { s: 'daeheon', t: '근데 형님, 묶음 그거 저도 알려 줘요. 콜 하나라도 더 타야 돼서요.', f: 'neutral' },
    { n: '대헌이 헬멧을 바닥에 내려놓고 크게 웃는다. 웃음소리가 골목 끝까지 간다.' },
    { s: 'taebeom', t: '진 사람이 이긴 사람 바이크 세차. 약속은 약속이다?', f: 'smile' },
    { s: 'daeheon', t: '알아요, 알아요! 광 나게 해 드릴게요. 형님 얼굴 비칠 때까지!', f: 'happy' },
    { s: 'taebeom', t: '신입은 누구 편이었어요? 아까부터 계속 웃고 있던데.', f: 'smile' },
    { c: [
      { t: '대헌 씨가 제일 열심히 뛰었어요', aff: 0, axTo: { daeheon: { close: 1 } }, then: [
        { s: 'daeheon', t: '들었죠? 열심히는 제가 일등이에요!', f: 'happy' },
        { s: 'taebeom', t: '열심히는 상이 없어, 대헌아.', f: 'smile' } ] },
      { t: '태범 씨 머리가 이겼네요', aff: 0, axTo: { taebeom: { close: 1 } }, then: [
        { s: 'taebeom', t: '봐요, 머리 쓰는 사람은 이렇게 알아봐 줘요.', f: 'smile' },
        { s: 'daeheon', t: '다음 주에 두고 봐요! 저는 묶음을 두 배로 들고 갈 거예요!', f: 'happy' } ] },
      { t: '세차는 셋이 같이 해요', aff: 0, pairTo: { 'daeheon|taebeom': { bond: 1 } }, then: [
        { s: 'daeheon', t: '오, 좋다! 셋이 하면 금방이죠!', f: 'happy' },
        { s: 'taebeom', t: '그럼 물은 내가 받아 올게. 진 사람이 둘로 늘어난 기분인데.', f: 'smile' } ] },
    ] },
    { n: '대헌이 벌써 호스를 끌고 온다. 첫 물줄기가 태범의 신발 위로 정확히 떨어진다.', alt: [
      { when: 'season=winter', n: '대헌이 벌써 더운물 한 양동이를 들고 뛰어온다. 첫 물이 태범의 신발 위로 정확히 떨어진다.' } ] },
    { s: 'daeheon', t: '아, 미안해요 형님! 진짜 실수예요! …하하, 근데 물 진짜 시원하다!', f: 'flustered', alt: [
      { when: 'season=winter', t: '아, 미안해요 형님! 진짜 실수예요! …그래도 따뜻하죠? 김 나는 거 봐요!' } ] },
    { s: 'taebeom', t: '대헌아. 다음 내기는 이거다. 누가 덜 젖나.', f: 'smile' },
  ] },

  // E05 우정(다인): 성도의 응대 특강
  { id: 'ens_service_class', slot: 'card', cast: ['seongdo', 'minjun', 'gwancheol'], when: `week>=2,any(flag:inc_jinsang_choco,flag:inc_jinsang_banmal,flag:inc_jinsang_refund),${calm('seongdo', 'minjun', 'gwancheol')}`, once: true, card: { label: '성도의 응대 특강' }, loc: 'hall', place: '마감한 홀', nodes: [
    { n: '마감한 홀. 성도가 카운터에 종이 왕관을 하나 올려놓는다. 버니 스티커가 붙어 있다.' },
    { s: 'seongdo', t: '긴급 응대 특강 시작할게요! 그 손님 같은 분이 또 오면, 우린 웃으면서 이겨야 돼요.', f: 'happy' },
    { s: 'seongdo', t: '손님 역은 관철 씨, 직원 역은 민준 씨! 다들 박수!', f: 'smile' },
    { s: 'gwancheol', t: '제가 손님이요? 저는 화를 잘 못 내는데요.', f: 'flustered' },
    { n: '관철이 종이 왕관을 쓰고 카운터 앞에 선다. 헛기침을 한 번 한다.' },
    { s: 'gwancheol', t: '저기요… 감자가 좀 식었는데, 괜찮으면 바꿔 줄 수 있어요? 안 되면 그냥 먹을게요.', f: 'smile' },
    { s: 'seongdo', t: '관철 씨, 그건 손님이 아니라 천사예요! 화를 내셔야죠!', f: 'flustered' },
    { s: 'minjun', t: '…네.', f: 'neutral' },
    { n: '민준이 그 한 마디에서 멈춘다. 손은 이미 새 감자 봉투로 가 있다.' },
    { s: 'seongdo', t: '민준 씨, "네" 다음에 한 마디만! "바로 새로 드릴게요" 까지!', f: 'smile' },
    { s: 'minjun', t: '말보다 감자가 먼저 나가는 게 빠르잖아요.', f: 'neutral' },
    { s: 'seongdo', t: '{name} 씨! 두 번째 손님 해 줘요. 이번엔 진짜 진상으로요!', f: 'happy', alt: [
      { when: BM_SD, t: '{name}! 두 번째 손님 해 줘. 이번엔 진짜 진상으로!' } ] },
    { c: [
      { t: '민준 씨 손 빠른 것도 응대예요', aff: 0, axTo: { minjun: { trust: 1 } }, then: [
        { s: 'minjun', t: '…그런가.', f: 'shy' },
        { s: 'seongdo', t: '맞아요! 그 손에 말만 얹으면 돼요. 하나만 더 해 봐요!', f: 'happy' } ] },
      { t: '관철 씨가 진상 한 번만 더 해요', aff: 0, axTo: { gwancheol: { close: 1 } }, pairTo: { 'gwancheol|minjun': { bond: 1 } }, then: [
        { s: 'gwancheol', t: '또요? …손님, 아니, 이거 왜 이래요! 다시 줘요!', f: 'flustered' },
        { s: 'minjun', t: '형, 방금 존댓말로 화냈어요.', f: 'neutral' } ] },
    ] },
    { n: '박수를 치던 성도가 결국 웃음이 터져 카운터에 엎드린다.' },
    { s: 'seongdo', t: '오늘 특강은 실패예요. 우리 가게엔 진상 연기할 사람이 없어요.', f: 'happy' },
    { s: 'minjun', t: '그럼 성공 아니에요?', f: 'neutral' },
  ] },

  // E06 우정: 태범이 민준을 놀리다 진다. 같은 말이 되풀이되지 않게 세 장면으로 나눠 한 번씩만 (앞치마 → 모자 → 민준의 첫 장난)
  { id: 'ens_tease_minjun', slot: 'morning', cast: ['taebeom', 'minjun'], when: `bond(minjun,taebeom)>=6,week>=2,${calm('taebeom', 'minjun')}`, once: true, loc: 'crewroom', place: '크루룸', nodes: [
    { n: '출근 전 크루룸. 태범이 커피를 든 채 민준의 앞치마 끈을 슬쩍 풀어 놓는다.' },
    { s: 'taebeom', t: '민준아, 네 앞치마가 너보다 먼저 퇴근하려고 한다.', f: 'smile' },
    { s: 'minjun', t: '형이 풀었잖아. 방금.', f: 'neutral' },
    { s: 'taebeom', t: '그래, 그럼 다른 거. 너 어제 꿈에 나왔어. 나한테 삼만 원 빌려 갔어.', f: 'smile' },
    { s: 'minjun', t: '꿈에서 빌린 건 꿈에서 갚을게. 오늘 밤에.', f: 'neutral' },
    { s: 'taebeom', t: '민준아, 농담이야.', f: 'flustered' },
    { s: 'minjun', t: '알아. 근데 대답은 해야지.', f: 'neutral' },
    { n: '태범이 커피를 내려놓고 {name} 쪽으로 어깨를 으쓱한다.' },
    { s: 'taebeom', t: '봤어요? 얘한테 장난을 치면 꼭 내가 숙제를 받아 가요.', f: 'smile' },
    { c: [
      { t: '민준 씨가 이겼네요', aff: 0, axTo: { minjun: { close: 1 } }, pairTo: { 'minjun|taebeom': { bond: 1 } }, then: [
        { s: 'minjun', t: '이긴 거야? …몰랐어.', f: 'shy' } ] },
      { t: '태범 씨, 오늘은 철수해요', aff: 0, axTo: { taebeom: { close: 1 } }, pairTo: { 'minjun|taebeom': { bond: 1 } }, then: [
        { s: 'taebeom', t: '그래야겠네요. 숙제 더 늘기 전에 일하러 갑시다.', f: 'smile' } ] },
    ] },
    { n: '민준이 앞치마 끈을 다시 묶는다. 리본이 아니라 단단한 매듭이다. 셔터 올라가는 소리가 들린다.' },
  ] },
  { id: 'ens_tease_hat', slot: 'morning', cast: ['taebeom', 'minjun'], when: `ago:ens_tease_minjun>=10,${calm('taebeom', 'minjun')}`, once: true, loc: 'crewroom', place: '크루룸 문 앞', nodes: [
    { n: '출근 전 크루룸. 태범이 민준의 모자를 자기 머리에 얹고 앉아 있다. 민준이 문 앞에 서서 그걸 본다.' },
    { s: 'taebeom', t: '민준아, 이 모자 나한테 더 어울리지 않냐?', f: 'smile' },
    { s: 'minjun', t: '아니. 형은 귀가 모자 밖으로 나와.', f: 'neutral' },
    { s: 'taebeom', t: '그게 매력이라던데.', f: 'smile', to: 'minjun' },
    { s: 'minjun', t: '누가.', f: 'neutral' },
    { n: '태범이 대답을 찾다가 못 찾는다. 모자를 벗어 {name}의 머리에 얹는다. 챙이 눈썹까지 내려온다.' },
    { s: 'taebeom', t: '심판한테 물어보죠. 셋 중에 누가 제일 나아요?', f: 'smile' },
    { c: [
      { t: '주인이 제일 잘 어울려요', aff: 0, axTo: { minjun: { close: 1 } }, pairTo: { 'minjun|taebeom': { bond: 1 } }, then: [
        { s: 'minjun', t: '응. 내 거니까.', f: 'shy' } ] },
      { t: '셋 다 별로인데요', aff: 0, axTo: { taebeom: { close: 1 } }, pairTo: { 'minjun|taebeom': { bond: 1 } }, then: [
        { s: 'taebeom', t: '공평하네요. 셋이 같이 졌으니까 억울할 사람도 없고.', f: 'smile' } ] },
    ] },
    { n: '민준이 모자를 돌려받아 쓴다. 챙을 두 번 고쳐 잡는다. 셔터 올라가는 소리가 들린다.' },
    { s: 'minjun', t: '형. 다음엔 형 사물함 조심해.', f: 'neutral' },
    { s: 'taebeom', t: '신입, 방금 들었죠? 쟤가 나한테 예고를 했어요. 장난을 예고하는 사람이 어디 있어요.', f: 'surprised' },
  ] },
  { id: 'ens_tease_back', slot: 'morning', cast: ['taebeom', 'minjun'], when: `ago:ens_tease_hat>=10,${calm('taebeom', 'minjun')}`, once: true, loc: 'crewroom', place: '크루룸 사물함 앞', nodes: [
    { n: '출근 전 크루룸. 태범의 사물함 이름표가 거꾸로 붙어 있다. 민준은 그 옆에서 벽을 보고 서 있다.' },
    { s: 'taebeom', t: '어, 오늘 내 이름이 물구나무섰네. 누가 그랬을까.', f: 'smile' },
    { s: 'minjun', t: '몰라.', f: 'neutral' },
    { s: 'taebeom', t: '민준아, 이 테이프 네 거잖아. 이름까지 써 놨어.', f: 'smile' },
    { s: 'minjun', t: '…아.', f: 'flustered' },
    { s: 'taebeom', t: '하나 가르쳐 줄게. 이런 건 남의 테이프로 하는 거야.', f: 'smile', to: 'minjun' },
    { n: '민준이 폰을 꺼내 메모를 켠다. 태범이 화면을 손바닥으로 가린다.' },
    { s: 'taebeom', t: '적지 마. 증거잖아, 그것도.', f: 'flustered', to: 'minjun' },
    { c: [
      { t: '첫 장난치고 훌륭해요', aff: 0, axTo: { minjun: { close: 1 } }, pairTo: { 'minjun|taebeom': { bond: 1 } }, then: [
        { s: 'minjun', t: '어제 예습했어. 종이로 두 번 붙여 봤어.', f: 'shy' } ] },
      { t: '태범 씨가 다 가르쳤네요', aff: 0, axTo: { taebeom: { close: 1 } }, pairTo: { 'minjun|taebeom': { bond: 1 } }, then: [
        { s: 'taebeom', t: '그러게요. 매일 당하더니 배운 거네. 좀 뿌듯한데요.', f: 'smile' } ] },
    ] },
    { s: 'minjun', t: '근데 형 들어오자마자 웃었어. 그럼 된 거 아니야?', f: 'neutral' },
    { n: '태범이 이름표를 떼려다 그냥 둔다. 그날 태범의 이름은 종일 거꾸로 붙어 있다.' },
  ] },

  // E07 갈등→화해: 광식의 봉투, 대헌의 자존심
  { id: 'ens_money_pride', slot: 'card', cast: ['daeheon', 'gwangsik'], when: `week>=3,any(flag:dh_rest,flag:inc_absent_solo),${calm('daeheon', 'gwangsik')}`, once: true, card: { label: '광식이 봉투를 꺼냈다' }, loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '마감 후 뒷문. 광식이 흰 봉투를 꺼내 대헌의 헬멧 위에 올려놓는다.' },
    { s: 'gwangsik', t: '대헌아, 받아. 요즘 연속 근무 며칠째야. 몸 상하면 그게 더 손해야.', f: 'neutral' },
    { s: 'daeheon', t: '어? 형, 이거 돈이에요?', f: 'surprised' },
    { n: '대헌이 봉투를 두 손가락으로 집어 무게를 한 번 가늠한다. 그리고 그대로 광식의 손에 쥐여 준다.' },
    { s: 'daeheon', t: '형, 이건 진짜 마음만 받을게요! 마음은 엄청 크게 받았어요, 진짜로!', f: 'happy' },
    { s: 'gwangsik', t: '왜. 빌려주는 거라고 생각해. 이자는 없어.', f: 'neutral' },
    { s: 'daeheon', t: '그게 더 무서워요, 형! 하하. 엄마 병원비는 제가 뛰어서 낼 거예요. 그건 제 몫이라서요.', f: 'smile' },
    { s: 'daeheon', t: '대신 형이 걱정해 준 건 오늘 밤에 곱씹을게요. 좋은 쪽으로요!', f: 'happy' },
    { n: '광식이 봉투를 든 채 잠깐 서 있다. 그러다 {name} 쪽을 본다.' },
    { s: 'gwangsik', t: '이럴 땐 뭘로 하는 거야. 내가 아는 방법은 이거 하나뿐이라.', f: 'neutral' },
    { c: [
      { t: '대헌 씨 자존심 지켜 줘요', aff: 0, axTo: { daeheon: { trust: 1 } }, then: [
        { s: 'daeheon', t: '역시 알아준다! 형, 들었죠? 이게 의리예요!', f: 'happy' },
        { s: 'gwangsik', t: '…의리라. 내 장부에는 없는 항목인데.', f: 'neutral' } ] },
      { t: '돈 말고 밥은 어때요?', aff: 0, axTo: { gwangsik: { close: 1 } }, then: [
        { s: 'gwangsik', t: '밥. 그건 생각 못 했네.', f: 'surprised' } ] },
    ] },
    { s: 'gwangsik', t: '그럼 밥. 밥은 거절하는 거 아니다. 다음 근무 끝나고 남아.', f: 'neutral' },
    { s: 'daeheon', t: '형이 사는 밥이면 곱빼기로 먹을게요! 그날은 쫄쫄 굶고 와야지!', f: 'happy' },
    { n: '광식이 봉투를 안주머니에 넣는다. 구겨진 모서리를 한 번 편다.' },
    { s: 'gwangsik', t: '거절당했는데 기분이 안 나빠. 저것도 재주야.', f: 'smile' },
  ] },

  // E08 우정: 관철의 반찬통, 대헌의 엄마 반찬
  { id: 'ens_dad_rider', slot: 'card', cast: ['gwancheol', 'daeheon'], when: `week>=2,${calm('gwancheol', 'daeheon')}`, once: true, card: { label: '관철의 반찬통' }, loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 관철이 보온 가방에서 반찬통 세 개를 꺼내 대헌 앞에 줄 세운다.' },
    { s: 'gwancheol', t: '대헌 씨, 오늘 밥 걸렀죠? 콜 사이에 편의점 가는 거 봤어요.', f: 'smile' },
    { s: 'daeheon', t: '와, 관철이 형! 이거 다 형이 한 거예요? 진미채에, 계란말이에!', f: 'happy' },
    { s: 'gwancheol', t: '아들 도시락 싸다가 좀 많이 했어요. 걔가 요즘 다이어트한다고 해서요.', f: 'smile' },
    { n: '대헌이 젓가락을 들기도 전에 계란말이 하나가 사라진다. 손이 먼저 갔다.' },
    { s: 'daeheon', t: '우리 엄마도 이래요. 밥 안 먹었다 그러면 반찬통 들고 버스 두 번 타고 와요.', f: 'neutral' },
    { s: 'daeheon', t: '엄마 반찬은 짜요. 엄청 짜요. 근데 그게 또 밥을 부르거든요!', f: 'happy' },
    { s: 'gwancheol', t: '제 건 싱거울 거예요. 아들이 짜면 안 먹어서요.', f: 'smile' },
    { s: 'daeheon', t: '그럼 반반 섞으면 딱이다! 엄마 반찬 대 아빠 반찬, 오늘 결승전이에요!', f: 'happy' },
    { s: 'gwancheol', t: '…아빠 반찬이요?', f: 'surprised' },
    { n: '관철이 손목시계를 한 번 매만진다. 닳은 가죽 줄이 형광등 아래서 반들거린다.', alt: [
      { when: 'seen:gwancheol7', n: '관철이 손목시계를 한 번 매만진다. 밤색 새 줄이 형광등 아래서 반들거린다.' } ] },
    { s: 'gwancheol', t: '저 아빠 맞아요. 근데 제 반찬에 그런 이름이 붙으니까… 듣기 좋네요.', f: 'shy' },
    { s: 'daeheon', t: '…형 아들은 좋겠다. 우리 엄마는 요즘 병원 다니느라 반찬통이 좀 가벼워졌거든요.', f: 'neutral' },
    { s: 'daeheon', t: '그러니까 오늘은 형 반찬으로 배 채울게요! 대신 맛 평가는 냉정하게 해요!', f: 'smile' },
    { s: 'daeheon', t: '{name} 씨, 심사위원 해요! 공정하게요!', f: 'happy', alt: [
      { when: BM_DH, t: '{name}, 심사위원 해! 공정하게!' } ] },
    { c: [
      { t: '엄마 반찬 승이요', aff: 0, axTo: { daeheon: { close: 1 } }, pairTo: { 'daeheon|gwancheol': { bond: 1 } }, then: [
        { s: 'daeheon', t: '봤죠, 형? 우리 엄마가 이겼어요! 이따 전화해서 자랑해야지!', f: 'happy' },
        { s: 'gwancheol', t: '어머님께 안부 전해 줘요. 다음엔 저도 조금 짜게 싸 올게요.', f: 'smile' } ] },
      { t: '아빠 반찬 승이요', aff: 0, axTo: { gwancheol: { close: 1 } }, pairTo: { 'daeheon|gwancheol': { bond: 1 } }, then: [
        { s: 'gwancheol', t: '제가 이겼어요? …아들한테는 비밀로 할게요. 걔가 질투해요.', f: 'shy' },
        { s: 'daeheon', t: '인정! 형 계란말이는 반칙이에요, 너무 부드러워요!', f: 'happy' } ] },
    ] },
    { n: '반찬통 세 개가 금방 빈다. 관철이 빈 통을 겹쳐 넣고, 남은 하나를 대헌 쪽으로 다시 민다.' },
    { s: 'gwancheol', t: '이건 내일 몫이에요. 통은 안 돌려줘도 돼요.', f: 'smile' },
    { s: 'daeheon', t: '아니에요, 통은 무조건 돌려드려요! 꽉 채워서요. 우리 엄마 반찬으로!', f: 'happy' },
  ] },

  // E09 질투(다인): 회식 옆자리 쟁탈. 설렘 높은 크루마다 자기 방식으로 자리를 맡는다
  { id: 'ens_seat_war', slot: 'hoesik', edition: 'gogi', castRule: 'top2heart', when: 'top2(heart)>=12,partner=none', once: true, loc: 'bar', place: '회식 자리', nodes: [
    { n: '회식 자리. 다들 신발을 벗는 사이, {name} 옆 빈자리 하나로 손이 여러 개 간다.' },
    { s: 'seongdo', when: 'heart@seongdo>=12', t: '여기 방석 깔아 놨어요! 허리 받쳐 주는 쪽이에요. 자세가 중요하거든요!', f: 'happy', alt: [
      { when: BM_SD, t: '여기 방석 깔아 놨어! 허리 받쳐 주는 쪽이야. 자세가 중요하거든!' } ] },
    { s: 'daeheon', when: 'heart@daeheon>=12', t: '여기 헬멧 놨어요! 헬멧 놓은 자리는 맡은 자리예요. 라이더 규칙!', f: 'happy', alt: [
      { when: BM_DH, t: '여기 헬멧 놨다! 헬멧 놓은 자리는 맡은 자리야. 라이더 규칙!' } ] },
    { s: 'gwangsik', when: 'heart@gwangsik>=12', t: '그 자리 내가 예약해 뒀어. 들어올 때 사장님한테 말해 놨다.', f: 'neutral' },
    { s: 'gwancheol', when: 'heart@gwancheol>=12', t: '{name} 씨 앞접시에 먼저 덜어 놨어요. …아, 제 옆자리라서 그런 건 아니고요.', f: 'flustered' },
    { n: '민준은 아무 말 없이 그 자리에 이미 앉아 있다. 언제 앉았는지 아무도 못 봤다.', when: 'heart@minjun>=12' },
    { s: 'minjun', when: 'heart@minjun>=12', t: '먼저 앉은 사람 자리야.', f: 'neutral' },
    { s: 'taebeom', when: 'heart@taebeom>=12', t: '여기 앉아요. 다리 뻗기 제일 편한 자리예요. 내가 재 봤어요.', f: 'smile' },
    { s: 'daeheon', when: 'heart@daeheon>=12,heart@minjun>=12', t: '하민준! 너 언제 앉았어? 헬멧이 먼저였거든!', f: 'flustered' },
    { s: 'minjun', when: 'heart@daeheon>=12,heart@minjun>=12', t: '헬멧은 사람이 아니야.', f: 'neutral' },
    { s: 'taebeom', when: 'heart@daeheon>=12,heart@taebeom>=12', t: '대헌아, 헬멧은 머리에 쓰는 거야. 자리 맡는 데 쓰는 게 아니라.', f: 'smile' },
    { s: 'gwangsik', when: 'heart@gwangsik>=12,heart@seongdo>=12', t: '한 선생, 방석으로 맡는 건 무효야. 예약이 먼저지.', f: 'neutral' },
    { s: 'seongdo', when: 'heart@seongdo>=12,heart@gwancheol>=12', t: '관철 씨, 앞접시는 반칙이에요! 음식으로 마음 사는 거잖아요!', f: 'flustered' },
    { n: '잠깐 조용해진다. 그러다 모두의 눈이 동시에 {name}에게 모인다.' },
    { c: [
      { t: '가위바위보로 정해요!', aff: 0, then: [
        { n: '가위바위보는 세 판 연속 비긴다. 그사이 불판 위 첫 고기가 탄다.' } ] },
      { t: '일단 먹고 정해요', aff: 0, then: [
        { n: '다들 못 이긴 척 젓가락을 든다. 빈자리는 일단 빈자리로 남는다.' } ] },
    ] },
  ], second: { // 2차를 가면: 자리 다툼이 이어진다 (고깃집 편의 2차 대사 대신). 설렘이 낮아 앞에서 말하지 않은 크루는 조용히 따라온다
    seongdo: [{ s: 'seongdo', when: 'heart@seongdo>=12', t: '2차는 제 옆이에요! 방석은 없는데 어깨는 있어요!', f: 'happy', alt: [
      { when: BM_SD, t: '2차는 내 옆이야! 방석은 없는데 어깨는 있어!' } ] }],
    minjun: [{ s: 'minjun', when: 'heart@minjun>=12', t: '이번에도 먼저 앉았어.', f: 'neutral' }],
    gwangsik: [{ s: 'gwangsik', when: 'heart@gwangsik>=12', t: '2차 자리는 방금 전화로 잡았어. 이번엔 진짜 예약이야.', f: 'neutral' }],
    gwancheol: [{ s: 'gwancheol', when: 'heart@gwancheol>=12', t: '{name} 씨, 여기 따뜻한 물이요. …아, 이것도 반칙인가요.', f: 'flustered' }],
    daeheon: [{ s: 'daeheon', when: 'heart@daeheon>=12', t: '헬멧 벌써 놔뒀어요! 이번엔 진짜 제 옆자리예요!', f: 'happy', alt: [
      { when: BM_DH, t: '헬멧 벌써 놔뒀다! 이번엔 진짜 내 옆자리야!' } ] }],
    taebeom: [{ s: 'taebeom', when: 'heart@taebeom>=12', t: '앉는 자리는 다들 맡아요. 걸어가는 동안 옆자리는 내가 할게요.', f: 'smile' }],
  } },

  // E10 갈등(다인): 사귄다는 소문. 연인 크루별 반응을 when 으로 갈랐다
  { id: 'ens_rumor', slot: 'card', castRule: 'partner+2', when: `partner!=none,since>=5,any(partner!=taebeom,seen:taebeom_rd5),${calm(...ALL)}`, once: true, card: { label: '크루룸이 시끄럽다' }, loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 문을 여는 순간 안에서 하던 말이 뚝 끊긴다.' },
    { s: 'taebeom', when: 'partner!=taebeom', t: '왔네요, 주인공. 요즘 크루룸에 소문이 하나 돌아요. 우리 신입이 누구랑 사귄다던데.', f: 'smile' },
    { s: 'daeheon', when: 'partner=taebeom', t: '{name} 씨! 저 진짜 아무한테도 말 안 했거든요? 근데 소문 다 났어요, 형님 얘기!', f: 'flustered', alt: [
      { when: BM_DH, t: '{name}! 나 진짜 아무한테도 말 안 했거든? 근데 소문 다 났어, 형님 얘기!' } ] },
    { s: 'daeheon', when: 'partner=daeheon', t: '누, 누가 사귀어! 아니야! 우리는 그냥… 라면을 매일 같이 먹는 사이야!', f: 'flustered' },
    { n: '대헌의 귀가 헬멧 색만큼 빨갛다. 아무도 안 믿는다.', when: 'partner=daeheon' },
    { s: 'seongdo', when: 'partner=seongdo', t: '에이, 소문은 소문이죠! …근데 처음 말한 사람 누구예요? 자세 교정해 드리게.', f: 'smile' },
    { s: 'minjun', when: 'partner=minjun', t: '…누가 그랬어.', f: 'neutral' },
    { n: '되묻는 말이 너무 정확해서 오히려 다 들킨다.', when: 'partner=minjun' },
    { s: 'gwangsik', when: 'partner=gwangsik', t: '소문은 비용이 안 들어. 그래서 빨리 퍼지지.', f: 'neutral' },
    { n: '광식이 대답 대신 {name} 쪽 의자를 빼 준다. 그게 대답이 된다.', when: 'partner=gwangsik' },
    { s: 'gwancheol', when: 'partner=gwancheol', t: '아, 그게… 저는 그냥 도시락을 두 개 싼 것뿐인데요.', f: 'flustered' },
    { s: 'taebeom', when: 'partner=taebeom', t: '소문이요? 난 소문 좋아해요. 맞는 소문은 더 좋고.', f: 'smile' },
    { s: 'seongdo', when: 'partner!=seongdo', t: '자, 다들 주목! 근무 중엔 비밀! 사생활은 퇴근하고! 교육 끝!', f: 'happy' },
    { s: 'gwancheol', when: 'partner=seongdo', t: '다들 그만해요. 근무 중엔 못 들은 걸로 하고, 퇴근 후 얘기는 퇴근 후에 해요.', f: 'smile' },
    { n: '그래도 눈은 다들 {name} 쪽에 가 있다. 대답을 기다리는 눈이다.' },
    { c: [
      { t: '네, 저희 사귀어요', aff: 0, flag: 'ens_rumor_open', then: [
        { s: 'daeheon', when: 'partner=daeheon', t: '아, 말해 버렸다! 하하, 그래, 사귄다! 됐다, 이제 숨길 것도 없다!', f: 'happy' },
        { s: 'seongdo', when: 'partner=seongdo', t: '말해 버렸네요! …좋아요. 저 사실 자랑하고 싶었거든요.', f: 'shy' },
        { s: 'minjun', when: 'partner=minjun', t: '응. 사귀어. 이제 다들 알아.', f: 'shy' },
        { s: 'gwangsik', when: 'partner=gwangsik', t: '들었지. 그렇게 됐어. 질문은 퇴근 후에 받는다.', f: 'smile' },
        { s: 'gwancheol', when: 'partner=gwancheol', t: '네. 그렇게 됐어요. 아들은 벌써 알아요. 저보다 먼저 알았을걸요.', f: 'shy' },
        { s: 'taebeom', when: 'partner=taebeom', t: '봐요, 맞는 소문이었잖아요. 이제 편하게 다녀요.', f: 'smile' } ] },
      { t: '근무 끝날 때까지 비밀요', aff: 0, flag: 'ens_rumor_hush', then: [
        { s: 'daeheon', when: 'partner=daeheon', t: '그래, 비밀! 나 비밀 진짜 잘 지켜! …목소리만 좀 줄이면!', f: 'flustered' },
        { s: 'seongdo', when: 'partner=seongdo', t: '비밀 유지 훈련이네요. 좋아요, 근무 중엔 눈도 안 마주칠게요.', f: 'smile' },
        { s: 'minjun', when: 'partner=minjun', t: '알았어. 근무 중엔 말 안 해. 원래도 안 하지만.', f: 'neutral' },
        { s: 'gwangsik', when: 'partner=gwangsik', t: '좋아. 비밀은 내가 제일 잘 지켜. 장부도 그렇게 썼어.', f: 'neutral' },
        { s: 'gwancheol', when: 'partner=gwancheol', t: '네, 그게 좋겠어요. 저도 근무 중엔 꾹 참을게요.', f: 'smile' },
        { s: 'taebeom', when: 'partner=taebeom', t: '비밀이요? 내가 제일 못하는 건데. 노력은 해 볼게요.', f: 'smile' } ] },
    ] },
    { n: '누군가 박수를 치고, 누군가는 사물함에 이마를 댄다. 크루룸이 다시 시끄러워진다.' },
    { s: 'daeheon', when: 'partner!=daeheon,partner!=taebeom,heart@daeheon<10', t: '와, 저만 몰랐네요! 축하해요, 진짜로! 이따 라면은 제가 살게요!', f: 'happy', alt: [
      { when: BM_DH, t: '와, 나만 몰랐네! 축하해, 진짜로! 이따 라면은 내가 산다!' } ] },
    { s: 'daeheon', when: 'partner!=daeheon,partner!=taebeom,heart@daeheon>=10', t: '…그랬구나. 와. 축하해요! 진짜로요. 진짜.', f: 'shy' },
  ] },

  // E11 경쟁(다인): 이번 주 셰이크 내기
  { id: 'ens_week_bet', slot: 'card', castRule: 'partners', when: `week>=4,${calm('seongdo', 'minjun', 'gwangsik', 'gwancheol')}`, once: true, card: { label: '이번 주 셰이크 내기' }, loc: 'hall', place: '마감한 홀', nodes: [
    { n: '마감한 홀. 성도가 주간 판매표를 카운터에 펼친다. 셰이크 칸만 형광펜이 칠해져 있다.' },
    { s: 'seongdo', t: '이번 주 셰이크 내기 결산이에요! 진 사람이 콘 쏘기!', f: 'happy' },
    { s: 'gwangsik', t: '셰이크는 마진이 제일 좋아. 세트에 붙이면 단가가 삼백 원 올라. 계산 끝났어.', f: 'neutral' },
    { s: 'minjun', t: '저는 빨리 만들었어요. 한 잔에 사십 초.', f: 'neutral' },
    { s: 'gwancheol', t: '저는 손님이 지쳐 보이길래 권했어요. 단 거 드시고 기운 내시라고요.', f: 'smile', alt: [
      { when: 'season=summer', t: '저는 손님이 더워 보이길래 권했어요. 다들 시원한 거 드시라고요.' } ] },
    { s: 'seongdo', t: '잠깐, 발표 전에 한 사람씩 잘한 거 말해 줄게요. 이건 의무예요!', f: 'happy' },
    { n: '성도의 칭찬이 일 분 넘게 이어진다. 광식이 손목시계를 두 번 본다.' },
    { s: 'seongdo', t: '{name} 씨! 결과 보기 전에 누가 이겼을지 걸어 봐요!', f: 'smile', alt: [
      { when: BM_SD, t: '{name}! 결과 보기 전에 누가 이겼을지 걸어 봐!' } ] },
    { c: [
      { t: '민준 씨요, 속도가 답이죠', aff: 0, axTo: { minjun: { close: 1 } }, then: [
        { s: 'minjun', t: '…나한테 걸었어? 고마워.', f: 'shy' } ] },
      { t: '관철 씨요, 손님이 먼저죠', aff: 0, axTo: { gwancheol: { close: 1 } }, then: [
        { s: 'gwancheol', t: '저한테요? 지면 콘은 제가 살게요. 걸어 준 값이에요.', f: 'smile' } ] },
      { t: '광식 씨요, 숫자는 못 이기죠', aff: 0, axTo: { gwangsik: { close: 1 } }, then: [
        { s: 'gwangsik', t: '보는 눈이 있네. 이 판은 내가 가져가.', f: 'smile' } ] },
    ] },
    { n: '성도가 판매표를 뒤집는다.' },
    { s: 'seongdo', t: '일등은… 관철 씨, 서른여덟 잔! 꼴등은… 광식 씨, 열두 잔!', f: 'happy' },
    { s: 'gwangsik', t: '셰이크 대신 세트를 올렸어. 매출로 치면 내가 일등이야.', f: 'annoyed' },
    { s: 'seongdo', t: '내기는 셰이크예요, 광식 씨! 콘 쏘세요!', f: 'smile' },
    { s: 'gwangsik', t: '좋아. 콘 여섯 개. …초코콘으로.', f: 'neutral' },
    { s: 'minjun', t: '초코콘 단종됐어요.', f: 'neutral' },
    { s: 'gwangsik', t: '알아. 그러니까 시킨 거지. 없는 건 안 사도 되잖아.', f: 'smile' },
    { s: 'gwancheol', t: '광식 씨, 그건 반칙이에요. 바닐라로 여섯 개요.', f: 'smile' },
  ] },

  // E18 엠티(다인): 상점에서 사는 '크루 엠티 경비'의 보답. 여섯이 한 번씩 자기답게 빛난다. 다투는 중이면 연인 줄이 불 건너편 판으로 나온다
  { id: 'ens_trip', slot: 'weekend', castRule: 'all', when: 'flag:life_trip', once: true, soon: true, loc: 'river', place: '강가 펜션', nodes: [
    { n: '강가 펜션의 자갈 마당. 바이크 두 대가 먼저 와 있다. 광식이 모는 승합차에서 나머지 넷이 짐을 안고 내린다.', alt: [
      { when: 'season=winter', n: '지붕에 눈이 얹힌 강가 펜션. 바이크 두 대가 먼저 와 있다. 광식이 모는 승합차에서 나머지 넷이 짐을 안고 내린다.' },
      { when: 'season=spring', n: '벚나무가 선 강가 펜션. 바이크 두 대가 먼저 와 있다. 광식이 모는 승합차에서 나머지 넷이 짐을 안고 내린다.' },
      { when: 'season=autumn', n: '마당에 은행잎이 깔린 강가 펜션. 바이크 두 대가 먼저 와 있다. 광식이 모는 승합차에서 나머지 넷이 짐을 안고 내린다.' } ] },
    { s: 'gwangsik', t: '우리 총무가 방값까지 다 냈다며. 그럼 나는 오늘 뭘 내면 되냐.', f: 'flustered' },
    { s: 'seongdo', t: '아무것도 내지 마세요! 이 일정표대로만 움직이시면 돼요. 세 시 체조, 세 시 반 족구!', f: 'happy' },
    { s: 'minjun', t: '저는 오늘 고기 안 구워요. 쉬는 날이에요.', f: 'neutral' },
    { n: '일정은 첫 줄부터 밀린다. 대헌이 아무리 부채질해도 숯은 연기만 뿜고, 먼저 올린 고기는 한쪽만 까맣다.' },
    { s: 'daeheon', t: '이거 겉만 탔어요! 겉만! 속은 아직 살아 있어요!', f: 'flustered' },
    { s: 'seongdo', t: '불이 안 붙어요? 그럼 이거 쓰세요! 어제 새벽까지 만든 거긴 한데… 종이는 잘 타니까요!', f: 'smile' },
    { n: '일정표 다섯 장이 들어가고서야 숯이 빨갛게 살아난다. 지켜보던 민준이 삼십 초를 참다가 소매를 걷는다.' },
    { s: 'minjun', t: '집게 줘. 고기가 불쌍해.', f: 'neutral', to: 'daeheon' },
    { s: 'taebeom', t: '온수 안 나온다길래 뒤에 갔다 왔어요. 보일러가 삐친 거더라고요. 달래 놨으니까 씻을 사람부터 씻어요.', f: 'smile' },
    { s: 'gwancheol', t: '소금이 없네요. 제가 다 챙긴 줄 알았는데…. 어떡하죠.', f: 'flustered' },
    { s: 'daeheon', t: '이십 분이면 갔다 와요! 먼저 먹고 있어요, 제 것만 남겨 주고요!', f: 'happy' },
    { c: [
      { t: '민준 옆에서 고기를 지킨다', aff: 0, axTo: { minjun: { close: 1 } }, then: [
        { s: 'minjun', t: '아직이야. 손대지 마. …지금. 네가 뒤집어.', f: 'smile' } ] },
      { t: '광식과 상을 차린다', aff: 0, axTo: { gwangsik: { close: 1 } }, then: [
        { s: 'gwangsik', t: '너는 여기 앉아. 불은 잘 보이고 연기는 안 오는 데야. 아까 봐 뒀어.', f: 'smile' } ] },
      { t: '태범을 따라 뒤뜰에 가 본다', aff: 0, axTo: { taebeom: { close: 1 } }, then: [
        { s: 'taebeom', t: '저 덜덜거리는 소리 들리죠? 저 정도면 십 년은 더 써요. 소리가 나는 동안은 괜찮은 거예요.', f: 'smile' } ] },
    ] },
    { n: '이십 분을 조금 넘겨 대헌이 돌아온다. 그때까지 고기에 손댄 사람은 없다. 소금 밑에서 막대 불꽃 일곱 개가 나온다.' },
    { n: '해가 지자 광식이 마당 전구를 반만 끄고, 의자를 둥글게 돌려 놓고, 노래를 하나 고른다. 그게 다인데 마당이 달라진다.' },
    { s: 'gwangsik', t: '이십 년을 이걸로 먹고살았어. 사람들 오래 앉아 있게 하는 거. 오늘 낼 게 있긴 있었네.', f: 'smile' },
    { n: '{partner은} 불 건너편에 앉아 있다. 눈이 마주치면 장작만 하나 더 넣는다. 그래도 자리를 옮기지는 않는다.', when: 'partner=other', alt: [
      { when: withLover('seongdo'), n: '성도가 담요 하나를 펴서 {name}의 무릎까지 덮는다. 그러고는 불만 본다. 성도가 오늘 제일 오래 조용한 때다.' },
      { when: withLover('minjun'), n: '민준이 탄 데를 잘라 낸 고기를 {name}의 접시에 놓는다. 자기 접시에는 잘라 낸 쪽만 쌓여 있다.' },
      { when: withLover('gwangsik'), n: '광식이 제일 따뜻한 의자를 {name} 쪽으로 밀어 놓는다. 자기는 그 옆에 앉아 괜히 장작 개수를 센다.' },
      { when: withLover('gwancheol'), n: '관철이 {name}의 소매를 걷어 주다 멈춘다. "아, 다들 보네요." 그래도 두 번 접어 끝까지 걷어 준다.' },
      { when: withLover('daeheon'), n: '대헌이 {name}의 막대 불꽃에 먼저 불을 붙인다. 그거 보느라 제 것은 손에 쥔 채 잊어버린다.' },
      { when: withLover('taebeom'), n: '태범이 보온병 뚜껑에 커피를 따라 {name}에게만 건넨다. 대헌이 쳐다보자 감기약이라고 둘러댄다.' } ] },
    { n: '불이 작아질 무렵, 관철이 의자에 앉은 채 잠들어 있다. 누가 시킨 것도 아닌데 다들 목소리를 낮춘다.' },
    { c: [
      { t: '관철에게 담요를 덮어 준다', aff: 0, axTo: { gwancheol: { close: 1 } }, then: [
        { n: '관철이 눈을 감은 채 웃는다. "이거 제가 할 일인데요." 그러고는 다시 잔다.' } ] },
      { t: '대헌과 남은 불꽃을 켠다', aff: 0, axTo: { daeheon: { close: 1 } }, then: [
        { s: 'daeheon', t: '소리 안 나게 켤게요. …아, 이거 원래 소리 안 나는구나!', f: 'smile', alt: [
          { when: BM_DH, t: '소리 안 나게 켤게. …아, 이거 원래 소리 안 나는구나!' } ] } ] },
      { t: '성도 옆에서 불을 쬔다', aff: 0, axTo: { seongdo: { close: 1 } }, then: [
        { s: 'seongdo', t: '다음 일정표는 빈칸으로 만들게요. 오늘 보니까 그게 제일 잘 맞아요.', f: 'smile', alt: [
          { when: BM_SD, t: '다음 일정표는 빈칸으로 만들게. 오늘 보니까 그게 제일 잘 맞아.' } ] } ] },
    ] },
    { s: 'taebeom', t: '맨날 끝까지 남아서 치우던 사람이 제일 먼저 잠들었네요. 깨우지 마요. 설거지는 우리가 하죠.', f: 'smile' },
    { s: 'daeheon', t: '우리 다음에 또 와요! …아, 이거 작게 말한 건데.', f: 'flustered' },
    { n: '여섯 명이 소리 안 나게 접시를 나른다. 마당에는 반만 켠 전구와 식어 가는 숯, 관철의 숨소리만 남는다.' },
  ] },

  // E12 우정(6인): 한강 피크닉. 사귀는 중이면 연인이 옆자리 (alt)
  { id: 'ens_picnic', slot: 'weekend', castRule: 'all', when: `week>=6,avg(aff)>=20,season!=winter,any(!seen:ens_trip,ago:ens_trip>=15),${calm(...ALL)}`, once: true, loc: 'park', place: '한강 공원', nodes: [
    { n: '토요일 낮 한강 공원. 바이크 두 대가 잔디 앞에 선다. 뒷자리마다 짐이 산처럼 묶여 있다.' },
    { s: 'daeheon', t: '도착! 짐은 우리가 다 날랐으니까 오늘 설거지는 면제다!', f: 'happy' },
    { s: 'taebeom', t: '대헌아, 너는 아이스박스 하나 들었어. 나머지는 내가 묶었고.', f: 'smile' },
    { s: 'gwangsik', t: '돗자리 깔아. 방수 되는 거야. 신발 벗고 올라가.', f: 'neutral' },
    { s: 'seongdo', t: '광식 씨, 돗자리가 우리 집 거실보다 좋은데요? 여기서 스트레칭해도 돼요?', f: 'happy' },
    { s: 'gwancheol', t: '도시락은 네 단이에요. 김밥, 유부초밥, 과일, 그리고 다들 좋아하는 거요.', f: 'smile' },
    { n: '마지막 단을 여니 너겟이 가득하다. 가게 것보다 바삭해 보인다.' },
    { n: '민준이 돗자리 끝에 쪼그려 앉는다. 풀숲에서 노란 고양이 한 마리가 민준을 마주 본다.' },
    { s: 'minjun', t: '…쟤 너겟 좋아하는 얼굴이야.', f: 'smile' },
    { s: 'seongdo', t: '밥 먹고 바로 배드민턴이에요! 소화엔 유산소! 두 명씩 편 짜요!', f: 'happy' },
    { n: '{name}의 옆자리는 바람 따라 자꾸 바뀐다. 다들 한 번씩 앉았다 간다.', alt: [
      { when: 'partner=seongdo', n: '성도가 {name} 옆에 수건을 깔고 앉는다. 선크림을 짜 주다가 자기 손등에 더 많이 바른다.' },
      { when: 'partner=minjun', n: '민준이 고양이를 두고 와 {name} 옆에 앉는다. 너겟 하나를 말없이 반으로 나눠 준다.' },
      { when: 'partner=gwangsik', n: '광식이 {name} 옆자리에 자기 겉옷을 깔아 둔다. 아무도 그 위에 앉지 않는다.' },
      { when: 'partner=gwancheol', n: '관철이 {name} 접시부터 채운다. 그러고 나서야 자기 젓가락을 든다.' },
      { when: 'partner=daeheon', n: '대헌이 헬멧을 {name} 옆에 내려놓는다. 오늘은 아무도 그 자리를 넘보지 않는다.' },
      { when: 'partner=taebeom', n: '태범이 {name} 옆에 비스듬히 눕는다. 그늘이 딱 둘만 덮는다.' } ] },
    { c: [
      { t: '배드민턴 같이 해요!', aff: 0, axTo: { seongdo: { close: 1 } }, then: [
        { s: 'seongdo', t: '좋아요! 손목 말고 어깨로 쳐요. …와, 첫 서브 들어갔다!', f: 'happy', alt: [
          { when: BM_SD, t: '좋아! 손목 말고 어깨로 쳐. …와, 첫 서브 들어갔다!' } ] },
        { n: '셔틀콕이 고양이 쪽으로 날아간다. 민준이 한 손으로 받아 든다.' } ] },
      { t: '바이크 짐 정리 도울게요', aff: 0, axTo: { daeheon: { close: 1 }, taebeom: { close: 1 } }, then: [
        { s: 'daeheon', t: '역시! 끈은 이렇게 감는 거예요. 태범이 형님한테 배운 거!', f: 'happy', alt: [
          { when: BM_DH, t: '역시! 끈은 이렇게 감는 거야. 태범이 형님한테 배운 거!' } ] },
        { s: 'taebeom', t: '셋이 하니까 금방이네요. 이제 앉아서 먹어요.', f: 'smile' } ] },
    ] },
    { n: '해가 기울 무렵, 돗자리 위에 일곱 명이 나란히 눕는다. 누가 먼저랄 것 없이 조용하다.' },
    { s: 'gwancheol', t: '이런 날이 또 오면 좋겠네요. 아들한테 사진 보내도 되죠?', f: 'smile' },
    { s: 'gwangsik', t: '보내. 나는 가장자리에 나오게 찍고.', f: 'neutral' },
    { s: 'taebeom', t: '광식 씨는 맨날 가장자리네요. 오늘은 가운데 서요.', f: 'smile' },
    { s: 'daeheon', t: '다 같이 찍자! 하나, 둘… 하민준, 고양이 말고 여기 봐!', f: 'happy' },
    { n: '찰칵. 사진 속에서 정면을 보고 있는 건 고양이 하나뿐이다.' },
  ] },

  // E13 사건 뒤(다인): 기계가 고장 난 뒤의 아침 (이틀 뒤까지 나올 수 있어 '어제'라고 하지 않는다)
  { id: 'ens_blackout_after', slot: 'morning', cast: ['taebeom', 'gwangsik', 'seongdo'], when: `any(mem:inc_break_grill<=2,mem:inc_break_fry<=2,mem:inc_break_drink<=2,mem:inc_break_cone<=2),${calm('seongdo', 'gwangsik', 'taebeom')}`, once: true, loc: 'crewroom', place: '크루룸', nodes: [
    { n: '출근 전 크루룸. 지난번 고장 난 기계의 부품이 신문지 위에 가지런히 늘어서 있다.' },
    { s: 'taebeom', t: '지난번 그거, 집에 가서 생각해 보니까 고무 패킹 문제예요. 하나에 이천 원짜리.', f: 'neutral' },
    { s: 'gwangsik', t: '이천 원짜리 때문에 그날 매출이 얼마 빠졌는지 알아요? 계산해 왔어요.', f: 'neutral' },
    { s: 'taebeom', t: '광식 씨, 그건 기계한테 말해요. 걔도 지금 반성 중이에요.', f: 'smile' },
    { s: 'seongdo', t: '그보다 다들 손 괜찮아요? 그날 늦게까지 남아서 치운 사람, 손 들어 봐요!', f: 'neutral' },
    { n: '손 몇 개가 올라간다. 손등마다 밴드가 하나씩 붙어 있다.' },
    { s: 'seongdo', t: '역시. 오늘은 그 손들 쉬게 하고, 무거운 건 제가 다 들게요.', f: 'smile' },
    { s: 'gwangsik', t: '그날 남은 사람 명단은 점장님께 올려 뒀어요. 수당 나오게.', f: 'neutral' },
    { c: [
      { t: '광식 씨, 그건 좀 멋있는데요', aff: 0, axTo: { gwangsik: { close: 1 } }, then: [
        { s: 'gwangsik', t: '멋 때문에 한 거 아니야. 계산이 맞아서 한 거지.', f: 'shy' } ] },
      { t: '패킹 가는 법 배우고 싶어요', aff: 0, axTo: { taebeom: { trust: 1 } }, then: [
        { s: 'taebeom', t: '좋죠. 대신 손에 기름 묻는 건 각오해요. 쉬는 시간에 알려 줄게요.', f: 'smile' } ] },
    ] },
    { n: '태범이 부품을 하나씩 다시 끼운다. 마지막 나사가 딸깍 들어간다.' },
    { s: 'taebeom', t: '자, 오늘은 안 삐질 거예요. 아마도. 다들 일하러 가요.', f: 'smile' },
  ] },

  // E14 우정·경쟁(다인): 회식 자리에서 2차 노래방 작전 (뒤에 회식의 옆자리·2차 선택이 그대로 붙는다)
  { id: 'ens_karaoke', slot: 'hoesik', edition: 'hof', castRule: 'today+2', when: `inc:hoesik>=2,week>=4,${calm(...ALL)}`, once: true, loc: 'bar', place: '회식 자리', nodes: [
    { n: '회식 자리. 앉자마자 대헌이 폰으로 근처 노래방 위치부터 찍는다.' },
    { s: 'daeheon', t: '오늘 2차는 노래방이다! 나 오늘 목 최상이야. 콜 받으면서 계속 풀었어!', f: 'happy' },
    { s: 'gwangsik', t: '노래방 계산은 내가 해. 그건 양보 못 해.', f: 'neutral' },
    { s: 'gwancheol', t: '광식 씨, 지난번에도 그러셨잖아요. 이번엔 제가 낼게요.', f: 'smile' },
    { s: 'gwangsik', t: '관철 씨, 계산서는 먼저 잡는 사람 거야. 십 년 동안 내가 이겼어.', f: 'smile' },
    { n: '아직 나오지도 않은 계산서 자리를 두고, 두 사람의 손이 테이블 위에서 미리 부딪힌다.' },
    { s: 'seongdo', t: '노래 사이사이 스트레칭 타임 넣을게요. 목 풀고, 어깨 풀고!', f: 'happy' },
    { s: 'taebeom', t: '민준이 한 곡 부르면 무조건 발라드예요. 얘 그거 진짜 잘해요.', f: 'smile' },
    { s: 'daeheon', t: '하민준이 발라드? 진짜? 삼 년 친구인데 나 한 번도 못 들었는데!', f: 'surprised' },
    { s: 'minjun', t: '너 앞에선 안 불렀어. 네가 따라 불러서.', f: 'neutral' },
    { s: 'gwancheol', t: '저는 옛날 노래밖에 몰라요. 다들 모르는 노래일 텐데.', f: 'flustered' },
    { s: 'taebeom', t: '관철 씨 노래는 내가 알아요. 비슷한 세대끼리 화음 넣어요.', f: 'smile' },
    { s: 'daeheon', t: '{name} 씨는 뭐 불러요? 미리 정해요, 제가 예약 걸게요!', f: 'happy', alt: [
      { when: BM_DH, t: '{name}, 너는 뭐 부를 거야? 미리 정해, 예약 걸게!' } ] },
    { c: [
      { t: '대헌 씨랑 듀엣이요', aff: 0, axTo: { daeheon: { close: 1 } }, then: [
        { s: 'daeheon', t: '듀엣! 좋다! 고음은 제가 다 할게요, 박수만 쳐도 돼요!', f: 'happy', alt: [
          { when: BM_DH, t: '듀엣! 좋다! 고음은 내가 다 할게, 너는 박수만 쳐도 돼!' } ] } ] },
      { t: '민준 씨 발라드 신청이요', aff: 0, axTo: { minjun: { close: 1 } }, then: [
        { s: 'minjun', t: '…한 곡이라고 했어. 근데 네가 신청하면 두 곡.', f: 'shy' } ] },
      { t: '관철 씨 옛날 노래요', aff: 0, axTo: { gwancheol: { close: 1 } }, then: [
        { s: 'gwancheol', t: '진짜요? 그럼 목 좀 풀어 둘게요. 웃으면 안 돼요.', f: 'shy' } ] },
    ] },
    { n: '안주가 나오기도 전에 예약 목록이 다섯 곡으로 찬다.' },
  ], second: { // 2차를 가면: 앞에서 정한 노래방 (호프집 편의 2차 대사 대신)
    seongdo: [{ s: 'seongdo', t: '첫 곡 제 거예요! 전주 나가는 동안 다들 어깨부터 풀어요!', f: 'happy' }],
    minjun: [{ s: 'minjun', t: '내 건 여섯 번째야. 앞에 다섯 곡이 다 대헌이 거고.', f: 'neutral' }],
    gwangsik: [{ s: 'gwangsik', t: '방값은 들어오면서 냈어. 이번에도 내가 이겼다, 관철 씨.', f: 'smile' }],
    gwancheol: [{ s: 'gwancheol', t: '다들 모르는 얼굴이네요. …박수는 아직 치지 마요. 간주예요, 이거.', f: 'shy' }],
    daeheon: [{ s: 'daeheon', t: '목 풀었다 그랬죠! 고음 갑니다! 다들 귀 조심해요!', f: 'happy' }],
    taebeom: [{ s: 'taebeom', t: '관철 씨, 화음 넣기로 했잖아요. 박자는 내가 맞출게요.', f: 'smile' }],
  } },

  // E15 갈등→화해: 같은 사람을 좋아하는 친구 둘
  { id: 'ens_rivals_friends', slot: 'card', cast: ['minjun', 'daeheon'], when: `heart@minjun>=12,heart@daeheon>=12,rival(daeheon,minjun)>=2,partner=none,route@minjun!=friend,route@daeheon!=friend,${calm('minjun', 'daeheon')}`, once: true, card: { label: '대헌이 민준을 불렀다' }, loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '쓰레기봉투를 든 {name} 앞으로 대헌이 민준의 팔을 끌고 나온다. 민준은 끌려 나오면서도 앞치마를 갠다.' },
    { s: 'daeheon', t: '야 하민준! 우리 이거 정정당당하게 하자!', f: 'happy' },
    { s: 'minjun', t: '…뭘?', f: 'neutral' },
    { s: 'daeheon', t: '너도 알고 나도 알잖아. 우리 둘 다… 아, 이걸 본인 앞에서 말하네, 내가.', f: 'flustered' },
    { s: 'minjun', t: '알아. 나도 좋아해. 숨긴 적 없어.', f: 'neutral' },
    { s: 'daeheon', t: '그니까! 그래서 하는 말인데.', f: 'smile' },
    { n: '대헌이 헬멧을 벗어 옆구리에 낀다. 목소리가 골목 끝까지 간다.' },
    { s: 'daeheon', t: '누가 되든, 아니면 둘 다 안 되든. 우리는 친구 그대로다. 그거 약속하자고!', f: 'happy' },
    { s: 'minjun', t: '…그 말 하려고 나 끌고 나왔어?', f: 'surprised' },
    { s: 'daeheon', t: '어! 밤마다 이거 생각하다 잠 못 잤어. 사흘이나!', f: 'flustered' },
    { s: 'minjun', t: '나는 이틀.', f: 'shy' },
    { n: '둘이 동시에 이쪽을 본다.' },
    { c: [
      { t: '둘 다 고마워요', aff: 0, pairTo: { 'daeheon|minjun': { rival: -2, bond: 2 } }, then: [
        { s: 'daeheon', t: '들었냐, 하민준? 고맙대! 우리 둘 다!', f: 'happy' },
        { s: 'minjun', t: '응. 반씩인지 통째인지는 모르겠지만.', f: 'neutral' } ] },
      { t: '지금은 대답 못 하겠어요', aff: 0, pairTo: { 'daeheon|minjun': { rival: -1 } }, then: [
        { s: 'minjun', t: '응. 지금 하라는 거 아니야.', f: 'neutral' },
        { s: 'daeheon', t: '그래요, 천천히 해요! 우리 어디 안 가요!', f: 'smile', alt: [
          { when: BM_DH, t: '그래, 천천히 해! 우리 어디 안 가!' } ] } ] },
    ] },
    { n: '대헌이 민준에게 주먹을 내민다. 민준은 잠깐 보다가 주먹 대신 손바닥으로 덮는다.' },
    { s: 'daeheon', t: '야, 그건 가위바위보잖아! 이 순간에!', f: 'happy' },
    { s: 'minjun', t: '이긴 거야, 내가.', f: 'smile' },
  ] },

  // E16 화해: 옛 사장의 사과
  { id: 'ens_sorry_ten_years', slot: 'card', cast: ['gwangsik', 'gwancheol'], when: `seen:ens_old_boss,!seen:ens_gs_truth,bond(gwancheol,gwangsik)>=6,shift!=open,${calm('gwangsik', 'gwancheol')}`, once: true, card: { label: '광식과 관철, 술 한 잔' }, loc: 'bar', place: '포장마차', nodes: [
    { n: '마감 후 골목 끝 포장마차. 광식이 소주 한 병과 잔 세 개를 시킨다. 관철의 잔은 광식이 먼저 채운다.' },
    { s: 'gwancheol', t: '광식 씨가 따라 주는 건 이걸로 두 번째네요.', f: 'smile' },
    { s: 'gwangsik', t: '관철 씨. 할 말이 있어. 오늘은 계산 안 하고 말할게.', f: 'neutral' },
    { n: '광식은 잔을 들지 않는다. 손가락으로 잔 테두리만 한 바퀴 돈다.' },
    { s: 'gwangsik', t: '옛날 가게에서 내가 관철 씨를 사람이 아니라 인건비로 봤어. 십 년 내내.', f: 'neutral' },
    { s: 'gwangsik', t: '아픈 날도 나오라고 했고, 쉬는 날도 전화했고. …미안해. 늦었지만.', f: 'neutral' },
    { n: '관철이 잔을 내려놓는다. 닳은 손목시계가 탁자에 닿아 작게 딸깍한다.' },
    { s: 'gwancheol', t: '그때 월급은 한 번도 안 밀렸어요, 사장님.', f: 'smile' },
    { s: 'gwangsik', t: '…사장님 아니야, 이제.', f: 'flustered' },
    { s: 'gwancheol', t: '알아요. 그래서 마지막으로 한 번 불러 봤어요. 이제 광식 씨예요.', f: 'smile' },
    { c: [
      { t: '두 분 얘기하세요, 잠깐 나갈게요', aff: 0, axTo: { gwangsik: { trust: 1 }, gwancheol: { trust: 1 } }, then: [
        { n: '포장마차 비닐 너머로 두 사람 목소리가 낮게 이어진다. 중간에 웃음소리가 한 번 섞인다.' } ] },
      { t: '저도 끝까지 있을게요', aff: 0, axTo: { gwangsik: { close: 1 }, gwancheol: { close: 1 } }, then: [
        { s: 'gwancheol', t: '좋아요. {name} 씨가 있으니까 광식 씨가 덜 무섭네요.', f: 'smile' },
        { s: 'gwangsik', t: '내가 언제 무서웠어.', f: 'annoyed' } ] },
    ] },
    { s: 'gwangsik', t: '관철 씨 아들, 다음에 가게 오면 내가 세트 하나 살게. 봉투 말고 세트로.', f: 'smile' },
    { s: 'gwancheol', t: '걔 더블치즈번 좋아해요. 감자는 큰 걸로요.', f: 'smile' },
    { n: '광식이 그제야 잔을 든다. 두 잔이 낮게 부딪친다.' },
  ] },

  // E17 우정: 성도의 금연 PT
  { id: 'ens_quit_smoking_pt', slot: 'morning', cast: ['taebeom', 'seongdo'], when: `flag:tb_cup,seen:taebeom9,${calm('taebeom', 'seongdo')}`, once: true, loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '출근 전 뒷문. 태범이 빈 손가락 두 개를 입가에 댔다가 내린다.' },
    { s: 'seongdo', t: '태범 씨! 지금 그거 담배 생각이죠? 딱 걸렸어요!', f: 'happy' },
    { s: 'taebeom', t: '손이 심심해서 그래요. 금연하는 중이거든요. 칭찬해 줘요.', f: 'smile' },
    { s: 'seongdo', t: '칭찬은 아낌없이! 대신 금연 PT 들어갈게요. 담배 생각나면 스쿼트 열 개!', f: 'happy' },
    { s: 'taebeom', t: '그건 금연이 아니라 고문이에요.', f: 'flustered' },
    { s: 'seongdo', t: '껌 씹을 시간에 허벅지가 바뀌어요. 한 달이면 바이크 내릴 때 소리가 달라요!', f: 'smile' },
    { n: '태범이 웃다가, 성도가 진지하게 숫자를 세기 시작하자 결국 무릎을 굽힌다.' },
    { s: 'seongdo', t: '하나! 둘! …태범 씨, 무릎이 발끝 넘었어요!', f: 'neutral' },
    { s: 'taebeom', t: '신입, 보고만 있지 말고 좀 말려 줘요.', f: 'smile' },
    { c: [
      { t: '저도 같이 할게요', aff: 0, axTo: { seongdo: { close: 1 }, taebeom: { close: 1 } }, then: [
        { s: 'seongdo', t: '좋아요! 둘이면 스무 개!', f: 'happy', alt: [
          { when: BM_SD, t: '좋아! 둘이면 스무 개!' } ] },
        { s: 'taebeom', t: '…산수가 이상한데요.', f: 'flustered' } ] },
      { t: '태범 씨 화이팅이요', aff: 0, axTo: { taebeom: { trust: 1 } }, then: [
        { s: 'taebeom', t: '응원이 스쿼트보다 효과 있네요. 열한 개 할게요.', f: 'smile' } ] },
    ] },
    { n: '셔터 올라가는 소리가 들린다. 태범이 허벅지를 두드리며 일어선다.' },
    { s: 'taebeom', t: '다음엔 담배 대신 사탕 챙겨 올게요. 성도 씨 몫까지. 자, 일하러 가요.', f: 'smile' },
  ] },

  // E19 고백(다인): 광식이 가게를 접은 진짜 이유 (gwangsik9 뒤). 사귀는 길은 "내 입으로 말할 거야"(gwangsik_rd5), 친구 길은 "아직."(gwangsik_f2) 뒤에만 열리고, 아직 정하지 않았으면 9편에서 20일 뒤에 열린다
  { id: 'ens_gs_truth', slot: 'card', rel: 1, cast: ['gwangsik', 'gwancheol', 'minjun'], when: `seen:gwangsik9,shift!=open,ago:gwangsik9>=8,any(route@gwangsik!=dating,seen:gwangsik_rd5),any(route@gwangsik!=friend,seen:gwangsik_f2),any(route@gwangsik=dating,route@gwangsik=friend,ago:gwangsik9>=20),${calm('gwangsik', 'gwancheol', 'minjun')}`, once: true, card: { label: '광식이 두 사람을 불러 세웠다' }, loc: 'street', place: '옛 가게 앞', nodes: [
    { n: '마감 후 길 건너. 간판 뗀 자리에 스터디카페 간판이 켜져 있다. 광식이 관철과 민준을 세워 놓고 구두 끝만 본다.' },
    { s: 'gwangsik', t: '오래 안 걸려. 서서 들어.', f: 'neutral', to: 'gwancheol', alt: [
      { when: 'flag:gs_truth_go', t: '{name이} 같이 와 줬어. 혼자였으면 오늘도 차만 대 놓고 그냥 갔을 거야.' } ] },
    { s: 'gwangsik', t: '가게 말이야. 버티다 망한 거 아니야. 돈 대겠다는 데가 세 군데 있었는데, 내가 다 돌려보냈어.', f: 'neutral' },
    { s: 'gwangsik', t: '쉬고 싶어서. 두 사람 일자리인 거 알면서 닫았고, 망한 줄 알게 그냥 뒀어.', f: 'neutral' },
    { n: '유리문 안에서 책장 넘기는 소리가 새어 나온다. 관철도 민준도 한참 말이 없다.' },
    { s: 'minjun', t: '저 이력서에 폐업이라고 썼는데. 그거 고쳐야 돼요?', f: 'neutral', to: 'gwangsik' },
    { s: 'gwangsik', t: '아니. 폐업은 맞아.', f: 'flustered', to: 'minjun' },
    { s: 'gwancheol', t: '간판 내리던 날, 차에서 주무셨죠. 깨우려다 말았어요. 망한 사람이 자는 얼굴이 아니더라고요.', f: 'neutral', to: 'gwangsik' },
    { s: 'gwangsik', t: '알면서 왜 안 물었어.', f: 'surprised', to: 'gwancheol' },
    { s: 'gwancheol', t: '말씀하실 때까지 기다렸어요. …근데 서운하긴 해요. 그달에 저는 며칠을 못 잤거든요.', f: 'neutral', to: 'gwangsik' },
    { n: '광식의 손이 안주머니로 가다가 만다. 봉투도 지갑도 나오지 않는다. 빈손을 내리고 고개를 숙인다.' },
    { s: 'gwangsik', t: '미안하다. 관철 씨한테도, 민준이한테도. 이건 돈으로 낼 게 아닌 것 같아서, 말로 해.', f: 'neutral' },
    { s: 'minjun', t: '근데 사장님. 아니, 광식 씨. 쉬고 싶어서 닫아 놓고 왜 매일 출근해요?', f: 'neutral', to: 'gwangsik' },
    { n: '관철이 크게 웃다가 손등으로 눈가를 누른다. 유리문이 열린다. "저기요, 여기 공부하는 데예요." 셋이 나란히 고개를 숙인다.' },
    { c: [
      { t: '관철에게 휴지를 건넨다', aff: 0, axTo: { gwancheol: { trust: 1 } }, pairTo: { 'gwancheol|gwangsik': { bond: 1 } }, then: [
        { s: 'gwancheol', t: '아, 웃다가 그런 거예요. 진짜로요.', f: 'tears' },
        { s: 'gwangsik', t: '거짓말은 여전히 못하네.', f: 'smile', to: 'gwancheol' } ] },
      { t: '광식 옆에 가서 선다', aff: 0, axTo: { gwangsik: { close: 1 } }, pairTo: { 'gwancheol|gwangsik': { bond: 1 } }, then: [
        { n: '광식이 {name} 쪽으로 반걸음 기댄다. 내려가 있던 어깨가 그제야 제자리로 온다.' } ] },
      { t: '민준 씨는 안 서운해요?', aff: 0, axTo: { minjun: { close: 1 } }, pairTo: { 'gwangsik|minjun': { bond: 1 } }, then: [
        { s: 'minjun', t: '모르겠어. 집에 가서 생각해 볼래. 지금은 다행인 쪽이 더 커. 안 망해서.', f: 'neutral' } ] },
    ] },
    { s: 'gwangsik', t: '두 사람 자리 잡는 것만 보고 나가려고 했지. 근데 이제 내가 나가기가 싫어.', f: 'shy' },
    { s: 'minjun', t: '그럼 나가지 마요. 저는 그릴, 형은 홀, 광식 씨는 계산대. 다 자리 있잖아요.', f: 'smile', to: 'gwangsik' },
    { s: 'gwangsik', t: '하나 더 있어. 나 {name과} 만나. 이것도 내 입으로 말하고 싶었어.', f: 'shy', when: 'route@gwangsik=dating', alt: [
      { when: 'seen:ens_rumor', t: '하나 더 있어. 나 {name과} 만나. 소문으로 들었겠지만, 내 입으로 말하고 싶었어.' } ] },
    { s: 'gwancheol', t: '밥 먹으러 가요. 오늘은 제가 살게요.', f: 'smile', alt: [
      { when: 'route@gwangsik=dating', t: '그건 진작 알았어요. 계산대에서 주방만 보시잖아요. …밥 먹으러 가요. 오늘은 제가 살게요.' } ] },
    { n: '광식이 {name} 쪽을 본다. 저 밥이 제일 비싸다는 얼굴이다. 신호가 바뀌고 넷이 길을 건넌다. 광식은 돌아보지 않는다.' },
  ] },

  // E20 고백(다인): 태범이 밤일을 대헌에게 말한다 (taebeom4 "대헌이도 몰라요, 이건." 의 끝). 무슨 일인지는 이름을 대지 않는다. 사귀는 길이면 taebeom_rd5 뒤에만 열린다
  { id: 'ens_tb_truth', slot: 'card', rel: 1, cast: ['taebeom', 'daeheon'], when: `seen:taebeom9,any(route@taebeom!=dating,seen:taebeom_rd5),any(route@taebeom=friend,seen:taebeom_rd5,ago:taebeom9>=8),${calm('taebeom', 'daeheon')}`, once: true, card: { label: '태범이 대헌을 계단에 앉혔다' }, loc: 'alley', place: '뒷문 계단', nodes: [
    { n: '마감 후 뒷문. 태범이 계단 옆자리를 두드리자 대헌이 영문도 모르고 앉는다. 태범은 껍질 깐 껌을 씹지 않고 쥐고만 있다.' },
    { s: 'taebeom', t: '대헌아. 너 나 쉬는 날 밤에 전화 안 받는 거 알지.', f: 'neutral', to: 'daeheon' },
    { s: 'daeheon', t: '알죠! 형님 한번 잠들면 못 일어나는 거잖아요. …아니에요?', f: 'smile', to: 'taebeom' },
    { s: 'taebeom', t: '안 잤어. 밤에 하는 일이 하나 더 있어. 너한테만 자꾸 미뤘어.', f: 'neutral', to: 'daeheon' },
    { n: '태범이 가지 말라는 눈으로 {name} 쪽을 한 번 보고 목소리를 낮춘다. 환풍기 소리에 말이 반쯤 묻힌다.' },
    { n: '대헌의 귀가 위쪽부터 빨개진다. 입이 벌어졌다가, 다물렸다가, 다시 벌어진다.' },
    { s: 'daeheon', t: '잠깐만요. 형님이요? 그, 그걸요?', f: 'surprised', to: 'taebeom' },
    { s: 'taebeom', t: '응. 내가 좋아서 하는 거야. 누가 시킨 것도 아니고.', f: 'neutral', to: 'daeheon' },
    { n: '대헌이 말없이 골목을 한 바퀴 돌고 온다. 그새 헬멧을 썼다. 실드까지 내리고 아까 그 자리에 다시 앉는다.' },
    { s: 'daeheon', t: '위험한 건 아니죠? 누가 형님 괴롭히는 것도 아니고요?', f: 'neutral', to: 'taebeom' },
    { s: 'taebeom', t: '아니야. 규칙 정해 놓고 해. 여기랑은 이름도 주소도 하나도 안 섞었고.', f: 'smile', to: 'daeheon' },
    { s: 'daeheon', t: '그럼 됐어요! 됐는데… 사흘만 이러고 말해도 돼요? 지금 형님 얼굴을 못 보겠어요.', f: 'flustered', to: 'taebeom' },
    { s: 'taebeom', t: '사흘이면 되겠어? 나는 일주일 잡고 있었는데.', f: 'smile', to: 'daeheon' },
    { c: [
      { t: '대헌 씨, 귀 빨개요', aff: 0, axTo: { daeheon: { close: 1 } }, pairTo: { 'daeheon|taebeom': { bond: 1 } }, then: [
        { s: 'daeheon', t: '헬멧 썼는데 어떻게 봐요! …보여요?', f: 'flustered', alt: [
          { when: BM_DH, t: '헬멧 썼는데 어떻게 봐! …보여?' } ] },
        { s: 'taebeom', t: '그렇죠? 저거 나 혼자 보기 아까웠어요.', f: 'smile' } ] },
      { t: '대헌 씨, 태범 씨 오래 고민했어요', aff: 0, axTo: { taebeom: { trust: 1 } }, pairTo: { 'daeheon|taebeom': { bond: 1 } }, then: [
        { s: 'taebeom', t: '신입, 그런 건 모르는 척해 주는 거예요.', f: 'shy', alt: [
          { when: 'route@taebeom=dating', t: '{name} 씨, 그런 건 모르는 척해 주는 거예요.' } ] },
        { s: 'daeheon', t: '고민을 왜 해요, 형님! 저한테 말하는 건데!', f: 'surprised', to: 'taebeom' } ] },
    ] },
    { s: 'daeheon', t: '저 첫 바이크 끌고 갔을 때요. 돈 없다니까 앞타이어 그냥 갈아 줬잖아요. 저한테 형님은 계속 그 형님이에요.', f: 'neutral', to: 'taebeom' },
    { n: '태범이 농담을 하나 꺼내려다 만다. 손안의 껌이 다 물러 있다.' },
    { s: 'taebeom', t: '고맙다. 그 말 들을 줄 알았으면 진작 할걸.', f: 'shy', to: 'daeheon' },
    { s: 'daeheon', t: '대신 이제 숨기는 거 없기예요! 더 있으면 지금 다 말해요. 어차피 실드 내렸으니까!', f: 'happy', to: 'taebeom', alt: [
      { when: 'route@taebeom=dating', t: '사귀는 것도 한참 있다 말하더니! 이제 숨기는 거 없기예요. 더 있으면 실드 내린 김에 다 말해요!' } ] },
    { s: 'taebeom', t: '하나 있지. 그 앞타이어 값 사만 원. 아직 안 지웠다.', f: 'smile', to: 'daeheon' },
    { n: '대헌이 벌떡 일어나는 바람에 실드가 덜컥 올라간다. 눈이 마주친다. 둘이 동시에 웃음이 터진다.' },
    { s: 'daeheon', t: '어? 보이네요. 그냥 형님이네요!', f: 'happy', to: 'taebeom' },
  ] },
);
