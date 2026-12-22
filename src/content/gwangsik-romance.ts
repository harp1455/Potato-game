import { STORY } from './story';
// gwangsik: 4단계 연애 길 장면과 반응 조각 (design/gdd/romance-branches.md 3.3, 3.4). 작성 형식: design/narrative/script-format.md
// 'pending' 이 있는 칸은 작성 대기: 게임은 건너뛰고 검사기는 대기 수로 센다. 쓸 때는 pending 을 지우고 loc, place, nodes 를 채운다.
// 장면의 slot · gate · when · once 는 설계서의 조건을 옮겨 둔 것이다. 바꾸려면 설계서와 같이 바꾼다.
// 답 장면(gwangsik_ans)은 once 를 두지 않는다: 보류 뒤 같은 장면이 다시 열려야 한다(설계서 3.1 "답(다시)"). 문은 엔진 ansGate 가 닫는다.
// 답 장면 한 개가 세 판을 맡는다: 처음(route=none), 다시 묻기(route=held), 친구판(partner=other). 윗줄은 alt 로 갈리고,
// 선택지는 when 으로 걸러진다. 선택 노드 수가 정확히 2 여야 해서 친구판의 두 갈래(미안함·고마움)는 첫 선택에, 답은 둘째 선택의 거절(friend) 하나로 받는다.

STORY.arc.gwangsik.push(
  // 막힘: 거절해 본 기억이 없으면 친밀이 안 쌓인다. 거절할 수 있는 판을 깔아 준다.
  //   once 가 아니다(2026-12-21): 택시비를 받으면 거절 기록이 하나도 없는 플레이어는 답 장면 문이 영영 안 열렸다. 막힘 문이 열려 있고
  //   거절 기록(gs_refuse2 포함)이 없으면 6근무일마다 다시 나온다(민준 minjun_q 와 같은 간격). 기록이 하나라도 있으면 나오지 않는다.
  { id: 'gwangsik_q', slot: 'after', gate: 'blocked', gapDays: 6, when: '!flag:gs_refuse,!flag:gs_cant,!flag:gs_wait,!flag:gs_light,!flag:gs_refuse2', loc: 'street', place: '택시 승강장', nodes: [
    { n: '마감 후 택시 승강장. 광식이 택시 한 대를 세워 놓고 뒷문을 열어 둔다. 미터기 옆에 만 원짜리 두 장이 끼워져 있다.' },
    { s: 'gwangsik', t: '기사님한테 미리 줬어. 집까지 이만 원이면 남아. 손익 맞췄어.', f: 'neutral' },
    { s: 'gwangsik', t: '오늘 네가 마감 대신 서 줬잖아. 그 값이야. 받으면 끝나는 거고.', f: 'neutral' },
    { n: '광식이 문손잡이를 잡은 채 기다린다. 대답까지 미리 계산해 둔 얼굴이다.' },
    { c: [
      { t: '잘 타고 갈게요.', aff: 1, ax: { trust: 1 }, then: [
        { s: 'gwangsik', t: '그래. 깔끔하네.', f: 'neutral' },
        { n: '광식이 문을 닫아 준다. 택시가 출발할 때 손을 한 번 든다.' } ] },
      { t: '돌려드릴게요. 버스 탈게요.', aff: 2, ax: { close: 2 }, flag: 'gs_refuse2', then: [
        { n: '광식이 돌려받은 지폐를 쥔 채 잠깐 서 있다.' },
        { s: 'gwangsik', t: '…안 받는 사람은 계산이 안 돼. 몰라서 하는 말 아니야.', f: 'neutral' },
        { s: 'gwangsik', t: '정류장까지는 같이 걷자. 그건 공짜야.', f: 'smile' } ] },
    ] },
  ] },

  // 답: 세단 안의 "제안서". 다시 묻기는 잠긴 서랍 열쇠, 친구판은 차 밖에서.
  { id: 'gwangsik_ans', slot: 'after', gate: 'ans', loc: 'car', place: '세단 안', nodes: [
    { n: '마감 후, 골목에 세워 둔 광식의 세단. 시동은 꺼져 있고 실내등만 켜져 있다.', alt: [
      { when: 'partner=other', n: '마감 후 뒷문 골목. 광식이 세단에 기대 서 있다. 차 문은 열지 않는다.' },
      { when: 'route=held', n: '마감 후, 광식의 세단. 조수석 서랍이 잠겨 있다. 열쇠는 대시보드 위에 따로 놓여 있다.' } ] },
    { s: 'gwangsik', t: '앉아. 오래 안 걸려. 할 말을 정리해 왔어.', f: 'neutral', alt: [
      { when: 'partner=other', t: '타라고는 안 할게. 들은 게 있어서.' },
      { when: 'route=held', t: '계산기 없이 날짜 세는 거, 생각보다 어렵더라. 독촉은 아니야.' } ] },
    { n: '광식이 조수석 의자 위의 서류 가방을 뒷자리로 옮긴다.', alt: [
      { when: 'partner=other', n: '광식이 차 열쇠를 손가락에 건 채 돌리지 않는다.' },
      { when: 'route=held', n: '조수석 의자가 비어 있다. 서류 가방은 미리 뒷자리로 치워 두었다.' } ] },
    { n: '광식이 안주머니에서 A4 한 장을 꺼낸다. 반듯하게 세 번 접힌 종이다.', alt: [
      { when: 'partner=other', n: '광식이 휴대폰 화면을 끈다. 아까부터 같은 메시지 창이 떠 있었다.' },
      { when: 'route=held', n: '광식이 서랍 열쇠를 집어 {name}의 손바닥에 올려놓는다.' } ] },
    { s: 'gwangsik', t: '제안서야. 주말 하루, 연락은 하루 세 번. 차는 내가, 비용은 내가.', f: 'neutral', alt: [
      { when: 'partner=other', t: '{partner과} 만난다며. 축하할 일이지. 그건 진심이야.' },
      { when: 'route=held', t: '서랍엔 계산기 들었어. 기다리는 동안 안 꺼내려고 잠갔어.' } ] },
    { s: 'gwangsik', t: '네가 싫어하는 건 뺐어. 옷 사 주기, 불러내기. 그건 줄였어.', f: 'neutral', alt: [
      { when: 'partner=other', t: '그래도 내 쪽 장부는 정리해야 돼서. 그거 하러 왔어.' },
      { when: 'route=held', t: '열쇠는 네가 가져. 대답 듣고 나서 돌려받을게.' } ] },
    { n: '{name이} 종이를 펼친다. 항목마다 금액까지 적혀 있다. 마지막 줄은 "해지 조건: 없음".', alt: [
      { when: 'partner=other', n: '광식이 차 지붕을 손가락으로 두 번 두드린다. 계산이 끝났을 때 하는 버릇이다.' },
      { when: 'route=held', n: '열쇠에 영수증 종이가 끈처럼 묶여 있다. "보관증"이라고 적혀 있다.' } ] },
    { s: 'gwangsik', t: '…또 이러네, 내가. 조건 안 붙인다고 해 놓고 석 장을 썼어. 두 장은 버렸고.', f: 'shy', alt: [
      { when: 'partner=other', t: '이번 계산은 틀렸어. 다 틀린 건 아니고, 타이밍이.', f: 'neutral' },
      { when: 'route=held', t: '보관증까지 쓰는 거 보면 아직 멀었지. 그래도 꺼내진 않았어.', f: 'smile' } ] },
    { s: 'gwangsik', t: '정전 날 네가 불 들어 줬잖아. 그날부터 장부에 네 칸이 따로 생겼어.', f: 'neutral', if: 'gs_light', when: 'route!=held' },
    { c: [
      { t: '광식 씨답네요.', aff: 1, ax: { close: 1 }, when: 'partner=none', then: [
        { s: 'gwangsik', t: '나다운 게 문제지. 알면서도 이렇게밖에 안 써져.', f: 'neutral', alt: [
          { when: 'route=held', t: '나답다는 소리가 칭찬으로 들린 건 처음이네.', f: 'smile' } ] } ] },
      { t: '먼저 말 못 해서 미안해요.', aff: 1, ax: { trust: 1 }, when: 'partner=other', then: [
        { s: 'gwangsik', t: '미안할 거 없어. 순서가 그렇게 된 거지.', f: 'neutral' },
        { s: 'gwangsik', t: '나한테 먼저 보고할 의무는 없잖아. 직원도 아닌데.', f: 'smile' } ] },
      { t: '(가만히 듣는다)', aff: 1, ax: { trust: 1 }, then: [
        { n: '광식이 한참 말이 없다가 헛기침을 한다.' },
        { s: 'gwangsik', t: '…듣기만 하니까 더 떨리네. 계산대보다 어려워.', f: 'shy', alt: [
          { when: 'partner=other', t: '…말 안 해도 돼. 표정 보면 알아.', f: 'neutral' },
          { when: 'route=held', t: '…그동안 연습한 말이 있었는데, 다 날아갔어.', f: 'shy' } ] } ] },
    ] },
    { n: '골목 끝 편의점 간판이 깜빡인다. 광식이 핸들 위에 두 손을 올린다.', alt: [
      { when: 'partner=other', n: '골목 끝 편의점 간판이 깜빡인다. 광식이 차 지붕에서 손을 뗀다.' } ] },
    { s: 'gwangsik', t: '네가 준 위스키, 아직 안 땄어. 따는 날을 정해 두고 싶어서.', f: 'neutral', if: 'gift_fav_gwangsik', when: 'route!=held' },
    { s: 'gwangsik', t: '대답 들으려고 온 거야. 어느 쪽이든 받을게. 그건 약속해.', f: 'neutral', alt: [
      { when: 'partner=other', t: '그러니까 나는 신경 쓰지 마. 정리는 내가 해. 그건 잘하잖아.' },
      { when: 'route=held', t: '이번엔 대답 들을게. 어느 쪽이든.' } ] },
    { s: 'gwangsik', t: '정리되면 말하라던 거. 이번엔 내가 네 쪽 정리를 기다렸어.', f: 'neutral', if: 'gs_wait', alt: [
      { when: 'partner=other', t: '정리되면 말하라던 거. 이번엔 내가 정리할 차례네.' } ] },
    { s: 'gwangsik', t: '…네 차례야. 천천히 말해. 계산대 줄 아니라서 아무도 안 밀려.', f: 'neutral' },
    { c: [
      { t: '조건 없이 만나요. 광식 씨랑.', aff: 4, ax: { close: 2, heart: 2 }, when: 'partner=none', route: 'dating', then: [
        { s: 'gwangsik', t: '조건 없이.', f: 'surprised' },
        { n: '광식이 종이를 찢으려다 그만두고 도로 안주머니에 넣는다.', alt: [
          { when: 'seen:gwangsik_ans', n: '광식이 손바닥 위의 열쇠를 한참 내려다본다.' } ] },
        { s: 'gwangsik', t: '이건 실패작 기념이야. 버리기 아까워.', f: 'shy', alt: [
          { when: 'seen:gwangsik_ans', t: '이거 이제 필요 없겠네. 계산기는 그냥 서랍에 둘게.' } ] },
        { s: 'gwangsik', t: '…{name}. 잘 부탁해. 이런 말 처음 해 봐.', f: 'shy' } ] },
      { t: '조금만 더 생각할게요.', aff: 2, ax: { trust: 2 }, when: 'partner=none,route=none', route: 'held', then: [
        { s: 'gwangsik', t: '알았어. 독촉 안 한다고 했지.', f: 'neutral' },
        { s: 'gwangsik', t: '계산기 치우고 기다릴게. 진짜로.', f: 'smile' } ] },
      { t: '광식 씨는 친구로 있어 줘요.', aff: 1, ax: { trust: 1 }, route: 'friend', then: [
        { s: 'gwangsik', t: '알았어. 거절은 받아.', f: 'neutral', alt: [
          { when: 'partner=other', t: '그래. 그게 맞는 계산이야.' } ] },
        { n: '광식이 종이를 다시 세 번 접는다. 천천히.', alt: [
          { when: 'partner=other', n: '광식이 휴대폰을 주머니에 넣는다. 손이 한 번 멈췄다가 들어간다.' },
          { when: 'seen:gwangsik_ans', n: '광식이 열쇠를 돌려받아 주머니에 넣는다. 손이 한 번 멈췄다가 들어간다.' } ] },
        { s: 'gwangsik', t: '손익 맞는 쪽으로 가. 내 계산은 틀린 적이 별로 없어.', f: 'neutral' },
        { s: 'gwangsik', t: '…친구는 해 본 적이 없어. 그것도 배워 볼게.', f: 'smile' } ] },
    ] },
    { n: '광식이 시동을 건다. 라디오에서 교통 정보가 흘러나온다.', alt: [
      { when: 'partner=other', n: '광식이 운전석 문을 연다. 타기 전에 한 번 돌아본다.' } ] },
    { s: 'gwangsik', t: '집까지 데려다줄게. 대답이랑 상관없이 원래 가는 길이야.', f: 'neutral', alt: [
      { when: 'partner=other', t: '다음 출근 때 늦지 마. 그건 동료로서 하는 말이야.' } ] },
  ], bonus: [
    { s: 'gwangsik', t: '평가 A였지. 오늘은 그 얘기 할 틈이 없었네.', f: 'neutral' },
    { s: 'gwangsik', t: '…잘했어. 이건 조건 없이 하는 칭찬이야.', f: 'smile' },
  ] },

  // 사귄 첫 주말: 예약 없는 첫 데이트. 분식집 메뉴판을 사장처럼 읽다가 넥타이를 국물에.
  { id: 'gwangsik_rd1', slot: 'weekend', when: 'route=dating', once: true, loc: 'cafe', place: '시장 분식집', nodes: [
    { n: '쉬는 날 낮, 시장 골목 분식집. 광식이 넥타이까지 매고 나타났다. 예약 없이 가 보자고 한 건 광식이다.' },
    { s: 'gwangsik', t: '예약 안 하고 식당 들어가는 건 아직도 어색해. 자리 없으면 어떡해.', f: 'neutral' },
    { n: '자리는 많다. 테이블 넷에 손님은 둘뿐이다. 광식이 벽에 붙은 메뉴판을 위에서부터 읽는다.' },
    { s: 'gwangsik', t: '떡볶이 사천 원, 순대 오천 원. 이 동네 월세면 하루 백 그릇은 팔아야 남아.', f: 'neutral' },
    { s: 'gwangsik', t: '튀김은 미리 튀겨 놨다가 한 번 더 튀기네. 회전율 좋겠다.', f: 'smile' },
    { n: '주인 아주머니가 광식을 힐끔 본다. 광식이 헛기침을 하고 메뉴판에서 눈을 뗀다.' },
    { c: [
      { t: '지금 사장님 모드예요.', aff: 2, ax: { close: 1, heart: 1 }, then: [
        { s: 'gwangsik', t: '티 났어?', f: 'surprised' },
        { s: 'gwangsik', t: '…버릇이야. 남의 가게 들어가면 숫자부터 보여.', f: 'neutral' } ] },
      { t: '오늘은 손님만 해요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'gwangsik', t: '손님만.', f: 'neutral' },
        { s: 'gwangsik', t: '알았어. 손님은 메뉴판 안 읽지. 시키기만 하지.', f: 'smile' } ] },
      { t: '저 집 장사 잘될까요?', aff: 1, ax: { trust: 1 }, then: [
        { s: 'gwangsik', t: '잘돼. 아주머니가 단골 이름을 다 불러.', f: 'neutral' },
        { s: 'gwangsik', t: '그건 숫자로 안 나오는데, 그게 제일 커.', f: 'neutral' } ] },
    ] },
    { n: '떡볶이가 나온다. 광식이 몸을 숙여 접시를 들여다보는 순간, 넥타이 끝이 국물에 잠긴다.' },
    { s: 'gwangsik', t: '…이거 이십만 원짜리야.', f: 'flustered' },
    { n: '아주머니가 물티슈 한 통을 통째로 내준다. 광식이 넥타이를 풀어 둘둘 말아 주머니에 넣는다.' },
    { s: 'gwangsik', t: '이러려고 매고 온 건 아닌데. 첫날이라 신경 쓴 거야.', f: 'shy' },
    { s: 'gwangsik', t: '돋보기 두고 왔어. 메뉴판은 잘만 보이던데 국물은 안 보이더라.', f: 'neutral', if: 'gs_glasses' },
    { s: 'gwangsik', t: '맛있네. …가격 대비 말고, 그냥 맛있어. 이 말 하는 데 이십 년 걸렸네.', f: 'smile' },
    { n: '접시가 빈다. 계산대 앞에서 광식의 손이 버릇처럼 안주머니로 간다.' },
    { s: 'gwangsik', t: '내가 낼게. 이게 제일 빠르잖아.', f: 'neutral', alt: [
      { when: 'flag:treated_by_gwangsik', t: '저번 약속 때도 내가 냈지. 이번에도 내가 낼게. 그게 편해.' } ] },
    { c: [
      { t: '반반 해요.', aff: 2, ax: { close: 2 }, flag: 'gs_halves', then: [
        { n: '{name이} 카드를 같이 내민다. 아주머니가 카드 두 장을 번갈아 본다.' },
        { s: 'gwangsik', t: '반반. …더치페이는 해 본 적이 없어. 이게 무슨 기분이지.', f: 'surprised' },
        { n: '광식이 영수증을 반으로 접어 지갑에 넣는다.' } ] },
      { t: '오늘은 제가 살게요.', aff: 4, ax: { heart: 3, trust: 1 }, then: [
        { s: 'gwangsik', t: '네가.', f: 'surprised' },
        { n: '광식이 지갑을 쥔 채 멈춘다. 결국 도로 넣는다.' },
        { s: 'gwangsik', t: '얻어먹는 쪽은 어떻게 하는 건지 몰라. 고맙다고 하면 되나.', f: 'shy' } ] },
    ] },
    { n: '분식집을 나선다. 넥타이 없는 광식이 셔츠 깃을 자꾸 매만진다.' },
    { s: 'gwangsik', t: '다음 주에도 예약 없이 하자. 네가 골라. 난 따라갈게. 이것도 연습이야.', f: 'smile' },
  ] },

  // 근무 중 숨김: 정태의 그릴 마감 지시에 "네, 매니저님". 관철이 웃음을 참는다.
  { id: 'gwangsik_rd2', slot: 'after', when: 'route=dating,since>=3', once: true, onShift: true, cast: ['gwangsik', 'gwancheol'], loc: 'grill', place: '마감 그릴 앞', nodes: [
    { n: '마감 직후. 윤정태 매니저가 스케줄표를 든 채 계산대 앞에 선다. "신광식 크루, 오늘 그릴 마감 부탁해요."' },
    { n: '광식의 손이 계산대 위에서 멈춘다. 옆에 선 {name을} 한 번, 정태를 한 번 본다.' },
    { s: 'gwangsik', t: '그릴 마감은 원래 주방 쪽 일인데요.', f: 'neutral' },
    { n: '정태는 표정이 없다. "교차 교육 끝나셨잖아요. 오늘 주방 인원이 하나 비어요."' },
    { s: 'gwancheol', t: '광식 씨, 저 옆에서 감자 마감해요. 모르는 건 물어봐요.', f: 'smile' },
    { n: '광식이 입을 연다. 반박하려던 입 모양이다. 그러다 {name과} 눈이 마주친다.' },
    { n: '광식이 짧게 대답한다. "네, 매니저님. 하겠습니다."' },
    { n: '정태가 고개를 끄덕이고 간다. 관철이 튀김기 뒤에서 어깨를 들썩인다. 웃음을 참는 중이다.' },
    { s: 'gwancheol', t: '광식 씨가 "네, 매니저님" 하는 거 처음 들어요. 녹음할 걸 그랬어요.', f: 'smile' },
    { s: 'gwangsik', t: '관철 씨. 감자나 봐.', f: 'annoyed' },
    { c: [
      { t: '방금 멋있었어요.', aff: 2, ax: { heart: 2 }, then: [
        { s: 'gwangsik', t: '멋있다고요? 네, 하고 대답한 게요?', f: 'surprised' },
        { s: 'gwangsik', t: '…그 소리 들으려면 매일 해야겠네요.', f: 'shy' } ] },
      { t: '(말없이 철솔을 집어 든다)', aff: 2, ax: { close: 2 }, then: [
        { n: '{name이} 그릴 반대쪽 끝부터 긁기 시작한다. 광식이 남은 쪽을 맡는다.' },
        { s: 'gwangsik', t: '반씩 하죠. 이것도 반반이네요.', f: 'smile' } ] },
      { t: '관철 씨, 웃지 마요.', aff: 1, ax: { close: 1 }, then: [
        { s: 'gwancheol', t: '안 웃었어요. 이건 기침이에요.', f: 'smile' },
        { s: 'gwangsik', t: '기침을 삼 분째 하네.', f: 'neutral', to: 'gwancheol' } ] },
    ] },
    { n: '그릴 위로 철솔 소리가 오간다. 기름때가 벗겨질 때마다 광식의 팔에 힘이 들어간다.' },
    { s: 'gwangsik', t: '못 한다고 말하는 게 실력이라면서요. 이제 할 줄은 알아요. 그러니까 하겠다고 한 거고요.', f: 'neutral', if: 'gs_cant' },
    { s: 'gwangsik', t: '이 그릴 불 안 붙어서 난리 났던 날 있었죠. 그날은 멀리서 보기만 했는데요.', f: 'neutral', if: 'inc_break_grill' },
    { s: 'gwangsik', t: '가게 할 땐 제가 정태 자리였어요. 마감 누가 할지 정하는 사람이요.', f: 'neutral' },
    { s: 'gwangsik', t: '지시받는 게 싫은 줄 알았는데요. {name} 씨 앞에서 받는 게 싫었던 거더라고요.', f: 'shy' },
    { s: 'gwancheol', t: '광식 씨, 그 말은 {name} 씨한테만 해요. 저는 감자 보고 있을게요.', f: 'smile' },
    { c: [
      { t: '근무 중엔 티 하나도 안 났어요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'gwangsik', t: '숨긴다고 숨겼는데요. 관철 씨는 다 알던데.', f: 'neutral' },
        { s: 'gwancheol', t: '처음부터 알았어요. 광식 씨가 계산대에서 주방만 봐요.', f: 'smile' } ] },
      { t: '다음엔 제가 먼저 거들게요.', aff: 2, ax: { trust: 1, close: 1 }, then: [
        { s: 'gwangsik', t: '거들긴요. 그건 제 일이에요.', f: 'neutral' },
        { s: 'gwangsik', t: '…같이 하자는 거면 받을게요.', f: 'shy' } ] },
    ] },
    { n: '마감이 끝난다. 광식이 식은 철판을 손등으로 한 번 쓸어 본다. 반짝인다.' },
    { s: 'gwangsik', t: '정태한테는 말하지 마. 내가 이거 좀 뿌듯해한다는 거.', f: 'smile', onShift: false },
  ], bonus: [
    { s: 'gwangsik', t: '평가 A래. 그릴 마감 점수도 들어갔대.', f: 'neutral', onShift: false },
    { s: 'gwangsik', t: '…내일 정태한테 자랑 좀 해 줘. 내가 하면 이상하잖아.', f: 'shy', onShift: false },
  ] },

  // 갈등: 묻지도 않고 스케줄을 자기 조로 바꿔 놓았다. 좋은 뜻이고, 통제다.
  { id: 'gwangsik_rd3', slot: 'after', gate: 'conflict', when: 'route=dating,seen:gwangsik_rd2', once: true, loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 게시판에 다음 주 스케줄표가 붙어 있다. {name}의 칸이 전부 광식과 같은 조로 바뀌어 있다.' },
    { n: '신청한 건 오픈 조였다. 칸 옆에 정태의 메모가 있다. "신광식 크루 요청으로 조정."' },
    { s: 'gwangsik', t: '봤어? 마감 조로 맞춰 놨어. 오픈은 새벽 다섯 시에 나와야 되잖아.', f: 'neutral' },
    { s: 'gwangsik', t: '미리 말 안 한 건 놀래 주려고 그랬어. 좋은 소식이잖아.', f: 'smile' },
    { s: 'gwangsik', t: '마감이면 내가 차로 데려다주면 돼. 택시비도 안 들고. 계산 다 해 봤어.', f: 'neutral' },
    { s: 'gwangsik', t: '네 몸 생각한 거야. 오픈 조 두 달 하면 얼굴 상해.', f: 'neutral', alt: [
      { when: 'flag:life_room', t: '방 구했다며. 그 동네에서 오픈 출근하면 첫차야. 네 시급으로 그 방이면…' } ] },
    { n: '광식의 말이 빨라진다. 손가락이 표의 칸을 하나씩 짚는다. 계산대에서 거스름돈을 셀 때와 같은 손이다.' },
    { s: 'gwangsik', t: '…표정이 왜 그래. 손해 보는 거 하나도 없는데.', f: 'neutral' },
    { c: [
      { t: '제 스케줄은 제가 정해요.', aff: 2, ax: { trust: 2, strain: 1 }, then: [
        { s: 'gwangsik', t: '정하는 건 너지. 알아. 근데 결과는 같잖아.', f: 'annoyed' },
        { n: '말해 놓고 광식이 입을 다문다. 스스로 듣기에도 틀린 말이다.' } ] },
      { t: '고마운데, 다음엔 먼저 물어봐요.', aff: 1, ax: { close: 1, strain: 1 }, flag: 'gs_ask', then: [
        { s: 'gwangsik', t: '물어보면 네가 싫다고 할 수도 있잖아.', f: 'neutral' },
        { s: 'gwangsik', t: '…그러니까 물어보라는 거구나.', f: 'neutral' } ] },
      { t: '(웃으며) 알았어요, 사장님.', aff: 0, ax: { strain: 2 }, then: [
        { n: '광식의 얼굴이 굳는다. 화낼 때보다 더 굳는다.' },
        { s: 'gwangsik', t: '…사장님 소리는 하지 마. 그게 제일 무서워.', f: 'neutral' } ] },
    ] },
    { n: '크루룸이 조용해진다. 덜 닫힌 사물함 하나가 끼익 소리를 낸다.' },
    { s: 'gwangsik', t: '가게 할 때 다 이렇게 했어. 좋은 자리 주고, 차 태워 주고, 시간 맞춰 주고.', f: 'neutral' },
    { s: 'gwangsik', t: '다들 고맙다고 했어. 그리고 다들 떠났지. 왜 떠났는지는 안 물어봤어.', f: 'neutral' },
    { s: 'gwangsik', t: '네가 내 차 안 타고 지하철 탄 날 있었지. 그때 알았어야 됐는데.', f: 'neutral', if: 'gs_refuse' },
    { s: 'gwangsik', t: '…나 지금 또 사장 짓 한 거야?', f: 'neutral' },
    { c: [
      { t: '네. 좋은 뜻인 건 알아요.', aff: 2, ax: { trust: 1, close: 1 }, then: [
        { s: 'gwangsik', t: '좋은 뜻이면 다 되는 줄 알았어. 이십 년을.', f: 'neutral' },
        { s: 'gwangsik', t: '정태한테 원래대로 돌려 달라고 할게. 내 입으로.', f: 'neutral' } ] },
      { t: '조금요. 그래도 같이 고쳐 봐요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'gwangsik', t: '같이.', f: 'surprised' },
        { s: 'gwangsik', t: '…혼자 고치는 것보다는 낫겠네. 이것도 계산해 봐야 아는 건가.', f: 'neutral' } ] },
    ] },
    { n: '광식이 볼펜 뚜껑을 열었다가 닫는다. 표에는 손대지 않는다.' },
    { s: 'gwangsik', t: '오늘은 혼자 갈게. 데려다준다고 하면 또 같은 거잖아.', f: 'neutral' },
    { s: 'gwangsik', t: '…잘 가. 이건 지시 아니야.', f: 'shy' },
  ], bonus: [
    { s: 'gwangsik', t: '평가 A래. 축하는 내일 할게.', f: 'neutral' },
    { s: 'gwangsik', t: '오늘은 내가 그럴 자격이 없어서.', f: 'neutral' },
  ] },

  // 화해: 계산이 안 되는 말이라 영수증 뒷면에 써 온 첫 사과.
  { id: 'gwangsik_rd4', slot: 'after', when: 'route=dating,seen:gwangsik_rd3', once: true, loc: 'counter', place: '마감한 계산대', nodes: [
    { n: '마감한 계산대. 포스기 불이 꺼진 자리에 광식이 서 있다. 손에 영수증 한 장을 쥐고 있다.' },
    { s: 'gwangsik', t: '정태한테 말했어. 스케줄 원래대로. 내가 잘못 넣은 거라고.', f: 'neutral' },
    { s: 'gwangsik', t: '정태는 "네" 하고 끝이더라. 이십 년 동안 그 말 한마디를 못 했는데.', f: 'neutral' },
    { n: '광식이 그 말을 하며 목덜미를 문지른다.' },
    { n: '영수증이 계산대에 내려놓인다. 앞면은 오늘 마지막 주문, 뒷면은 볼펜 글씨로 빼곡하다.' },
    { s: 'gwangsik', t: '사과는 계산이 안 되는 말이라서. 써 왔어. 말로 하면 틀릴 것 같아서.', f: 'neutral' },
    { s: 'gwangsik', t: '다음엔 먼저 물어보라고 했지. 그 말도 여기 적었어. 맨 밑에.', f: 'neutral', if: 'gs_ask' },
    { c: [
      { t: '(영수증을 받아 든다)', aff: 2, ax: { heart: 2, strain: -2 }, then: [
        { n: '{name이} 영수증을 집는다. 광식의 손가락이 끝까지 붙잡고 있다가 놓는다.' },
        { s: 'gwangsik', t: '읽지 마. 아니, 읽어. 그러려고 쓴 건데.', f: 'flustered' } ] },
      { t: '말로 해 줘요. 틀려도 돼요.', aff: 2, ax: { trust: 2, strain: -2 }, then: [
        { s: 'gwangsik', t: '틀려도 된다고.', f: 'surprised' },
        { n: '광식이 영수증을 뒤집어 쥔다. 읽으려다 고개를 든다.' } ] },
    ] },
    { s: 'gwangsik', t: '…미안해.', f: 'shy' },
    { n: '세 글자가 끝이다. 광식이 영수증을 반으로 접는다. 한 번 더 접는다.' },
    { s: 'gwangsik', t: '써 온 건 길었는데 읽다 보니까 민망해서. 핵심만 했어. 그게 내 장점이야.', f: 'smile' },
    { s: 'gwangsik', t: '앞면은 더블치즈번 세트 하나. 뒷면이 내 인생 첫 사과문이고.', f: 'neutral' },
    { s: 'gwangsik', t: '좋은 뜻이라고 다 받아 줘야 되는 거 아니더라. 그걸 마흔여섯에 배워.', f: 'neutral' },
    { s: 'gwangsik', t: '차에서 기다려 준다고 했잖아. 그 뒤로 나도 기다리는 걸 연습 중이야. 아직 서툴러.', f: 'neutral', if: 'gs_wait' },
    { s: 'gwangsik', t: '진상 손님 앞에 네가 혼자 선 날 봤어. 나 없이도 되더라. 그래서 더 붙잡으려 한 거야.', f: 'neutral', if: 'stood_up' },
    { c: [
      { t: '이제 사장님 말고 광식 씨예요.', aff: 2, ax: { close: 2, strain: -2 }, then: [
        { s: 'gwangsik', t: '광식 씨. …그거 좋네.', f: 'smile' },
        { s: 'gwangsik', t: '사장이 아니면 뭘 해 줘야 될지 몰랐어. 이제 좀 알겠어. 안 해도 되는 거네.', f: 'neutral' } ] },
      { t: '그 영수증, 저 주세요.', aff: 2, ax: { heart: 2, strain: -2 }, then: [
        { n: '광식이 접은 영수증을 {name}의 손에 쥐여 준다.' },
        { s: 'gwangsik', t: '버리지 마. 원본은 그거 하나야.', f: 'shy' } ] },
    ] },
    { n: '광식이 계산대 불을 끈다. 비상구 표시등의 초록빛만 남는다.' },
    { s: 'gwangsik', t: '집에 데려다줘도 돼? …묻는 거야. 이제 묻기로 했잖아.', f: 'shy' },
  ], bonus: [
    { s: 'gwangsik', t: '평가 A래. 오늘은 축하해도 되지?', f: 'neutral' },
    { s: 'gwangsik', t: '…축하해. 됐다. 입에 잘 안 붙네, 이거.', f: 'smile' },
  ] },

  // 위기 → 장기: 예전에 잠깐 만나던 남자가 손님으로 온다. 깊어지기 전에 바꾸던 사람이 처음으로 "만나는 사람 있어".
  { id: 'gwangsik_rd5', slot: 'after', when: 'route=dating,since>=15,seen:gwangsik_rd4', once: true, loc: 'counter', place: '마감 직전 계산대', nodes: [
    { n: '마감 이십 분 전. 정장 차림 남자가 메뉴판 대신 광식의 명찰을 본다. "광식이 형? 여기서 뭐 해요?"' },
    { n: '남자가 카운터에 팔꿈치를 걸친다. "번호 바꿨더라. 연락 좀 해요. 예전처럼."' },
    { n: '광식이 표정 하나 안 바꾸고 영수증 롤을 뜯는다. "지금 만나는 사람 있어. 주문 도와드릴까요?"' },
    { n: '남자가 웃다 만다. 세트 하나를 시키고 자리로 간다. 광식은 다음 손님을 받는다. 손이 한 번도 안 떨린다.' },
    { n: '마감 후. 셔터가 반쯤 내려간 계산대 앞에 광식이 차 키를 쥔 채 서 있다. 키를 돌리지는 않는다.' },
    { s: 'gwangsik', t: '예전에 잠깐 만나던 사람이야. 석 달쯤. 깊어지기 전에 내가 정리했어.', f: 'neutral' },
    { s: 'gwangsik', t: '늘 그랬어. 깊어질 것 같으면 바꿨지. 그게 손해가 적었거든.', f: 'neutral' },
    { s: 'gwangsik', t: '근데 오늘은 계산대에서 그 말이 그냥 나오더라. 만나는 사람 있다고.', f: 'shy' },
    { s: 'gwangsik', t: '최 상무 전화 받던 날 생각났어. 그날도 네가 옆에 있었지. 오늘도 있었고.', f: 'neutral', if: 'gs_call' },
    { c: [
      { t: '아까 멋있었어요.', aff: 2, ax: { heart: 2 }, then: [
        { s: 'gwangsik', t: '멋있으려고 한 건 아니야.', f: 'neutral' },
        { s: 'gwangsik', t: '…반은 맞아. 네가 보고 있었잖아.', f: 'smile' } ] },
      { t: '저 사람 신경 쓰여요?', aff: 2, ax: { trust: 2 }, then: [
        { s: 'gwangsik', t: '아니. 신경 쓰이는 건 따로 있어.', f: 'neutral' },
        { s: 'gwangsik', t: '네가 신경 쓸까 봐. 그건 계산이 안 돼서.', f: 'shy' } ] },
    ] },
    { s: 'gwangsik', t: '관철 씨랑 민준이한테는 내 입으로 제대로 말할 거야. 가게 얘기도, 너 얘기도. 숨기면 또 예전처럼 돼.', f: 'neutral' },
    { s: 'gwangsik', t: '관철 씨는 울 거야. 민준이는 안 울고 패티를 한 장 더 굽겠지.', f: 'smile' },
    { s: 'gwangsik', t: '회식 때 네가 내 옆에 앉았지. 관철 씨는 그날부터 눈치챘대. 나만 몰랐어.', f: 'neutral', if: 'hoesik_sat_gwangsik' },
    { c: [
      { t: '같이 말하러 가요. 옆에 있을게요.', aff: 2, ax: { close: 2 }, flag: 'gs_tell_together', then: [
        { s: 'gwangsik', t: '옆에. 그거면 돼.', f: 'neutral' },
        { s: 'gwangsik', t: '말은 내가 할게. 너는 관철 씨 휴지만 챙겨.', f: 'smile' } ] },
      { t: '광식 씨 방식대로 해요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'gwangsik', t: '내 방식이면 회식 잡고 계산부터 하는 건데.', f: 'neutral' },
        { s: 'gwangsik', t: '…이번엔 그냥 말로 할게. 그것도 내 방식으로 쳐 줘.', f: 'smile' } ] },
    ] },
    { n: '광식이 차 키를 주머니에 넣는다. 셔터를 끝까지 내리고 자물쇠를 채운다.' },
    { s: 'gwangsik', t: '앞으로도 이럴 거야. 옛날 사람 마주치고, 버릇 튀어나오고.', f: 'neutral' },
    { s: 'gwangsik', t: '그래도 너는 안 바꿔. 이건 계산 끝난 얘기야.', f: 'shy' },
    { s: 'gwangsik', t: '…오래 가자. 이번엔 내가 먼저 말했다.', f: 'smile' },
  ], bonus: [
    { s: 'gwangsik', t: '평가 A래. 이런 날에.', f: 'neutral' },
    { s: 'gwangsik', t: '아까 그 사람, 세트 다 먹고 갔어. 쟁반은 내가 치웠고. 그것도 일이지.', f: 'smile' },
  ] },

  // 연인 일상: "차 빼 놨어" 를 묻는 말로 바꾸는 연습. 볼 때마다 한 단계씩.
  { id: 'gwangsik_dl1', slot: 'daily', when: 'route=dating,seen:gwangsik_rd1', loc: 'alley', place: '직원 출입구', nodes: [
    { n: '마감 후 직원 출입구. 휴대폰이 울린다. 광식이다.', vary: [
      { n: '마감 후 직원 출입구. 휴대폰이 울린다. 광식의 메시지가 한 번 지워졌다가 다시 온다.' },
      { n: '마감 후 직원 출입구. 휴대폰이 울린다. 이번엔 메시지가 길다.' } ] },
    { s: 'gwangsik', t: '차 빼 놨어. 나와.', f: 'neutral', vary: [
      { t: '차 빼 놨어. …나올래?' },
      { t: '차 빼 놨는데, 피곤하면 말해. 그냥 가도 돼.' } ] },
    { n: '고개를 들자 광식이 출입구 옆에 서 있다. 휴대폰 화면을 다시 들여다보고 있다.' },
    { s: 'gwangsik', t: '방금 그거, 명령문이었지. 고칠게.', f: 'neutral', vary: [
      { t: '물음표 붙였어. 어색해 죽겠네.', f: 'shy' },
      { t: '이번 건 좀 자연스럽지? 연습했어.', f: 'smile' } ] },
    { n: '광식이 차 키를 손가락에 걸고 돌린다.' },
    { c: [
      { t: '나갈게요.', aff: 1, ax: { heart: 1 }, then: [
        { s: 'gwangsik', t: '…응. 기다릴게.', f: 'smile' } ] },
      { t: '오늘은 걸어갈래요.', aff: 1, ax: { trust: 1 }, then: [
        { s: 'gwangsik', t: '알았어. 그럼 큰길까지만 같이 걷자. 이건 물어보는 거야.', f: 'neutral' } ] },
    ] },
  ] },

  // 연인 일상(출근 전): 커피 두 잔. 문이 열리면 다시 "신입".
  { id: 'gwangsik_dl2', slot: 'before', when: 'route=dating,seen:gwangsik_rd2', gapDays: 6, loc: 'street', place: '매장 앞', nodes: [
    { n: '출근 전, 매장 옆 카페 앞. 광식이 커피 두 잔을 들고 서 있다. 하나에는 시럽이 두 번 들어갔다.' },
    { s: 'gwangsik', t: '네 거. 시럽 두 번. 외웠어.', f: 'neutral', vary: [
      { t: '오늘은 연하게 시켰어. 어제 잠 못 잤다며.' },
      { t: '샷 하나 추가했어. 오늘 마감까지잖아.' } ] },
    { s: 'gwangsik', t: '들어가면 나 다시 "신입" 할 거야. 서운해하지 마.', f: 'smile' },
    { n: '매장 문 앞에서 광식이 커피를 건넨다. 문이 열리자 목소리가 한 톤 낮아진다. "신입, 계산대 확인합니다."' },
  ] },

  // 기념일: 수첩 맨 뒷장에 장부처럼 적어 둔 날짜.
  { id: 'gwangsik_anniv', slot: 'after', gate: 'anniv', when: 'route=dating', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 의자 위에 광식의 수첩이 펼쳐져 있다. 매출 메모 사이, 날짜 하나에만 동그라미가 쳐져 있다.', vary: [
      { n: '마감 후 크루룸. 광식의 수첩 맨 뒷장. 동그라미 친 날짜가 하나 더 늘었다.' },
      { n: '마감 후 크루룸. 수첩 맨 뒷장이 날짜로 반쯤 찼다. 맨 끝에 작게 "{weeks}주"라고 적혀 있다.' } ] },
    { s: 'gwangsik', t: '…봤어? 그거 장부야. 장부는 원래 날짜부터 적어.', f: 'flustered', vary: [
      { t: '또 봤네. 이번엔 숨길 생각도 안 했어.', f: 'smile' },
      { t: '이제 대놓고 적어. 숨기는 것도 비용이야.', f: 'smile' } ] },
    { s: 'gwangsik', t: '{weeks}주째야. 가게 말고 뭘 이렇게 오래 해 본 건 처음이야.', f: 'shy' },
    { s: 'gwangsik', t: '오늘 저녁은 네가 골라. 계산은 그때 정하자.', f: 'neutral', alt: [
      { when: 'flag:gs_halves', t: '오늘 저녁은 네가 골라. 계산은 반반. 그게 우리 식이잖아.' } ] },
  ] },

  // 보류 중: 독촉 안 하겠다는 약속을 지키려고 계산기를 서랍에 잠근다. 관철이 놀린다.
  { id: 'gwangsik_h1', slot: 'after', when: 'route=held', once: true, cast: ['gwangsik', 'gwancheol'], loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 광식이 사물함 서랍을 작은 열쇠로 잠근다. 안에 든 건 계산기 하나다.' },
    { s: 'gwancheol', t: '광식 씨, 그걸 왜 잠가요? 누가 훔쳐 간대요?', f: 'smile' },
    { s: 'gwangsik', t: '내가 꺼낼까 봐. 독촉 안 하기로 했거든.', f: 'neutral' },
    { s: 'gwangsik', t: '계산기 두드리다 보면 날짜를 세게 돼. 며칠째 대답이 없다, 이런 거.', f: 'neutral' },
    { s: 'gwancheol', t: '그래서 아까부터 테이블을 두드렸어요? 계산기 없으니까 손가락으로?', f: 'smile' },
    { n: '광식이 손을 주머니에 넣는다. 관철이 소리 없이 웃으며 가방을 멘다.' },
    { s: 'gwancheol', t: '{name} 씨, 이 사람 원래 이런 거 못 기다려요. 십 년 봐서 알아요. 근데 지금 기다리고 있네요.', f: 'smile' },
    { s: 'gwancheol', t: '저 먼저 갈게요. 광식 씨, 열쇠는 저한테 맡기지 마요. 저는 금방 열어 줘요.', f: 'smile' },
    { n: '문이 닫힌다. 광식이 열쇠를 손바닥에 올려놓고 내려다본다.' },
    { s: 'gwangsik', t: '닷새는 기다릴 수 있어. 열흘도 되고. 그 뒤는 몰라. 해 본 적이 없어서.', f: 'neutral' },
    { c: [
      { t: '기다려 줘서 고마워요.', aff: 2, ax: { trust: 1, close: 1 }, promise: { id: 'gs_answer', keep: 'after:gwangsik', days: 7, memo: '광식에게 대답하러 가기' }, then: [
        { s: 'gwangsik', t: '고마울 것까지야. 내가 하겠다고 한 건데.', f: 'neutral' },
        { s: 'gwangsik', t: '…그래도 들으니까 좋네. 닷새 버틸 만하겠어.', f: 'smile' } ] },
      { t: '(서랍을 열어 계산기를 돌려준다)', aff: 2, ax: { close: 2 }, then: [
        { s: 'gwangsik', t: '…이걸 왜 줘.', f: 'surprised' },
        { s: 'gwangsik', t: '세기만 하는 건 된다는 거야? 독촉만 안 하면. …알았어. 세기만 할게.', f: 'shy' } ] },
    ] },
    { n: '광식이 크루룸 불을 끈다. 문틈으로 복도 불빛이 들어온다.' },
    { s: 'gwangsik', t: '대답하러 올 때 미리 말 안 해도 돼. 나는 그냥 여기 있을게. 계산대든 크루룸이든.', f: 'neutral' },
  ] },

  // 거절 다음 날: 평소 그대로의 "신입. 계산대." 커피 두 잔 중 하나는 관철 것.
  { id: 'gwangsik_f1', slot: 'before', when: 'route=friend', once: true, loc: 'counter', place: '출근 전 계산대', nodes: [
    { n: '출근 전 계산대. 광식이 포스기를 켜 놓고 동전을 세고 있다. 아무 일 없었던 것처럼 손이 빠르다.' },
    { s: 'gwangsik', t: '신입. 계산대.', f: 'neutral' },
    { n: '그 말이 끝이다. 광식은 동전을 마저 센다. 백 원짜리 탑이 하나 올라간다.' },
    { s: 'gwangsik', t: '…오늘도 잘 부탁한다는 소리야. 그것도 못 알아들으면 곤란해.', f: 'neutral' },
    { n: '계산대 옆에 커피가 두 잔 놓여 있다. 광식이 한 잔을 {name} 쪽으로 민다.' },
    { s: 'gwangsik', t: '네 거. 하나는 관철 씨 거야. 두 잔 다 너 주는 거 아니야.', f: 'neutral' },
    { s: 'gwangsik', t: '그날 일로 커피 두 잔 사면 그게 더 이상하잖아. 손익은 맞췄어.', f: 'neutral', alt: [
      { when: 'partner=other', t: '{partner}한테 눈치 보일 짓은 안 해. 손익은 맞췄어.' } ] },
    { s: 'gwangsik', t: '거절도 받는다고 했지. 받았어. 생각보다 깔끔하더라.', f: 'smile', alt: [
      { when: 'partner=other', t: '그 얘기는 끝난 거야. 생각보다 깔끔하더라.' } ] },
    { c: [
      { t: '잘 마실게요.', aff: 1, ax: { trust: 1 }, then: [
        { s: 'gwangsik', t: '응. 식기 전에 마셔. 아깝잖아.', f: 'neutral' } ] },
      { t: '관철 씨 건 제가 갖다줄게요.', aff: 1, ax: { close: 1 }, then: [
        { s: 'gwangsik', t: '그래. 대신 내가 샀다고는 하지 마.', f: 'neutral' },
        { s: 'gwangsik', t: '관철 씨는 그거 알면 내일 도시락 싸 와. 갚는다고.', f: 'smile' } ] },
    ] },
    { n: '광식이 동전통을 닫고 앞치마 끈을 다시 맨다. 매번 똑같은 매듭이다.' },
    { s: 'gwangsik', t: '하나만. 오늘 어색하게 굴면 그건 네 손해야. 나는 안 할 거고.', f: 'neutral' },
    { s: 'gwangsik', t: '…친구 하자는 거, 진짜로 해 볼게. 처음이라 서툴러도.', f: 'shy' },
    { n: '매장 문이 열린다. 광식이 모자를 눌러 쓰고 계산대 앞에 선다.' },
  ] },

  // 친구 길 장기: 돈 관리 멘토. 사장 버릇이 좋은 쪽으로.
  { id: 'gwangsik_f2', slot: 'after', when: 'route=friend,ago:gwangsik_f1>=10', once: true, loc: 'cafe', place: '24시 카페', nodes: [
    { n: '마감 후 24시 카페 구석 자리. 광식이 영수증 한 장을 뒤집어 놓고 볼펜으로 표를 그린다.' },
    { s: 'gwangsik', t: '월급 들어오면 제일 먼저 뭐 해. 솔직히.', f: 'neutral' },
    { s: 'gwangsik', t: '…그럴 줄 알았어. 쓰고 남은 걸 모으면 영원히 안 모여.', f: 'neutral' },
    { n: '영수증 뒷면에 칸이 넷 생긴다. 월세, 생활비, 비상금, 그리고 맨 끝 칸에 "너".' },
    { s: 'gwangsik', t: '마지막 칸은 너 하고 싶은 데 쓰는 돈이야. 이게 없으면 나머지가 다 무너져.', f: 'neutral' },
    { s: 'gwangsik', t: '비상금은 석 달 치. 그게 있어야 싫은 일에 싫다고 할 수 있어.', f: 'neutral', alt: [
      { when: 'flag:life_nest', t: '비상금 통장 만들었다며. 잘했어. 그게 있어야 싫은 일에 싫다고 해.' } ] },
    { s: 'gwangsik', t: '승진하면 오른 만큼은 없는 셈 쳐. 그게 제일 빨리 모여.', f: 'neutral', alt: [
      { when: 'rank>=swing', t: '스윙 됐지. 오른 시급은 그대로 비상금에 넣어. 올랐다고 쓰면 제자리야.' } ] },
    { n: '광식이 볼펜을 내려놓는다. 그제야 커피가 식는 줄 알았다는 듯 잔을 든다.' },
    { s: 'gwangsik', t: '직원으로 말고 친구로 하는 조언이야. 수업료는 안 받아.', f: 'shy' },
    { s: 'gwangsik', t: '가게 할 땐 이런 얘기 해 준 적 없어. 내 돈 받는 사람들이니까 알아서 할 일이라고 봤지.', f: 'neutral' },
    { c: [
      { t: '이 영수증 가져갈게요. 해 볼게요.', aff: 2, ax: { trust: 2 }, then: [
        { n: '{name이} 영수증을 접어 지갑에 넣는다.' },
        { s: 'gwangsik', t: '…지갑에 넣네. 그럼 됐어. 석 달 뒤에 검사한다.', f: 'smile' } ] },
      { t: '광식 씨 마지막 칸은 뭐예요?', aff: 2, ax: { close: 2 }, then: [
        { s: 'gwangsik', t: '내 칸?', f: 'surprised' },
        { s: 'gwangsik', t: '…없네. 채워 본 적이 없어. 이번 달엔 뭐라도 써 볼게. 커피라도.', f: 'neutral' } ] },
    ] },
    { n: '카페 직원이 물을 더 놓고 간다. 광식이 빨대 하나를 {name} 쪽으로 민다.' },
    { s: 'gwangsik', t: '커피값은 내가 낼게. 이건 사장 버릇 아니야. 친구가 사는 거야.', f: 'neutral' },
    { s: 'gwangsik', t: '다음엔 네가 사. 그래야 계속 만나지.', f: 'smile' },
  ] },

  // 친구 일상: 연애를 투자 상담처럼 묻는다.
  { id: 'gwangsik_fl1', slot: 'daily', when: 'route=friend,seen:gwangsik_f2', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 광식이 신문을 접으며 {name을} 본다.', vary: [
      { n: '마감 후 크루룸. 광식이 계산기를 서랍에 넣으며 {name을} 본다.' } ] },
    { s: 'gwangsik', t: '요즘 어때. 수익률.', f: 'neutral', alt: [
      { when: 'partner=other', t: '{partner} 쪽은 어때. 수익률.' } ] },
    { s: 'gwangsik', t: '연애 말이야. 다른 뜻 없어. 그냥 투자 상담.', f: 'neutral' },
    { s: 'gwangsik', t: '아직 투자처 없어? 서두르지 마. 급하게 사면 비싸게 사.', f: 'smile', alt: [
      { when: 'partner=other', t: '{partner이} 서운하게 하면 말해. 돈으로 해결은 안 해 줘. 듣기는 해 줄게.' } ] },
    { c: [
      { t: '잘 굴러가요.', aff: 1, ax: { close: 1 }, then: [
        { s: 'gwangsik', t: '다행이네. 장기 보유가 답이야.', f: 'smile' } ] },
      { t: '광식 씨는요?', aff: 1, ax: { close: 1 }, then: [
        { s: 'gwangsik', t: '나는 현금 보유 중이야. 당분간.', f: 'neutral' },
        { s: 'gwangsik', t: '…농담 아니고, 지금 괜찮아. 친구 하나 생긴 걸로 충분해.', f: 'shy' } ] },
    ] },
  ] },
);

STORY.react.gwangsik.push(
  // 설렘이 높았던 광식: 말 대신 커피, 손익은 자기가 맞춘다.
  { id: 'react_gwangsik_hi', on: 'dating-hi', when: 'partner=other', loc: 'counter', place: '출근 전', nodes: [
    { n: '출근 전 계산대. 광식이 커피 한 잔을 {name} 앞에 내려놓는다. 묻지도 않고 시럽 두 번이다.' },
    { s: 'gwangsik', t: '{partner과} 만난다며. 들었어.', f: 'neutral' },
    { s: 'gwangsik', t: '대답 기다리던 거, 이제 안 기다릴게. 그게 맞는 계산이야.', f: 'neutral', when: 'route=held' },
    { s: 'gwangsik', t: '축하해. 이건 계산 안 하고 하는 말이야.', f: 'neutral' },
    { s: 'gwangsik', t: '손익은 내가 알아서 맞춰. 너는 신경 쓰지 마.', f: 'smile' },
    { n: '광식이 계산대로 돌아선다. 그날 마감 정산은 아무에게도 넘기지 않는다.' },
  ] },
  // 광식식 응원.
  { id: 'react_gwangsik_lo', on: 'dating-lo', when: 'partner=other', loc: 'counter', place: '출근 전', nodes: [
    { s: 'gwangsik', t: '{partner과} 사귄다며. 축하해.', f: 'neutral' },
    { s: 'gwangsik', t: '연애도 회전율이야. 빨리 돌리지 말고, 오래 가.', f: 'smile' },
    { s: 'gwangsik', t: '…방금 건 응원이야. 내 식으로.', f: 'shy' },
  ] },
  // 옛 직원의 연애: 동급이 된 전 사장의 서툰 축하.
  { id: 'react_gwangsik_minjun', on: 'dating', about: 'minjun', when: 'partner=other', loc: 'crewroom', place: '출근 전', nodes: [
    { n: '출근 전 크루룸. 광식이 지갑을 꺼냈다가, 도로 넣는다.' },
    { s: 'gwangsik', t: '민준이랑 만난다며. 걔 예전에 내 가게에 있었어. 말 없는 거 빼면 흠잡을 데 없는 애야.', f: 'neutral' },
    { s: 'gwangsik', t: '옛날 같으면 회식비 내줬을 텐데. 이제 그건 월권이지. 동급이라.', f: 'neutral' },
    { s: 'gwangsik', t: '…잘해 줘. 걔 속상하면 말 대신 패티를 태워.', f: 'smile' },
  ] },
  { id: 'react_gwangsik_gwancheol', on: 'dating', about: 'gwancheol', when: 'partner=other', loc: 'counter', place: '출근 전', nodes: [
    { n: '출근 전 계산대. 광식이 동전을 세다가 손을 멈춘다.' },
    { s: 'gwangsik', t: '관철 씨랑 만난다며. 관철 씨가 먼저 말하더라. 나한테 허락받는 것처럼.', f: 'neutral' },
    { s: 'gwangsik', t: '허락할 자격은 없지. 전 사장이 할 일도 아니고.', f: 'neutral' },
    { s: 'gwangsik', t: '대신 하나만. 그 사람 남 먼저 먹이다가 자기는 굶어. 숟가락 쥐여 줘.', f: 'smile' },
  ] },
);
