import { STORY } from './story';
// minjun: 4단계 연애 길 장면과 반응 조각 (design/gdd/romance-branches.md 3.3, 3.4). 작성 형식: design/narrative/script-format.md
// 장면의 slot · gate · when · once 는 설계서의 조건을 옮겨 둔 것이다. 바꾸려면 설계서와 같이 바꾼다.
// 민준은 근무 밖 반말. 근무로 들어가는 말(손님 응대, "네, 그릴 들어갑니다")은 지문 속 따옴표로 둔다.
// 연애 책: 9장 "고백의 조건"(이야기 9) → 부록 "큰 말 전에 작은 약속부터"(q) → 10장 "사귀자는 말은 정식으로"(ans) → 부록 "기다리기"(보류) → 11장 "입맞춤"(rd6).
// minjun_q: 답 장면 문(data/bonds.json gate)이 막힌 동안 3근무일마다. 모자란 것(지킨 약속 없음 / 설렘 / 신뢰 / 서운함)에 따라 나오는 줄이 다르고, 볼 때마다 판이 바뀐다.
//   약속 둘은 지키는 법이 다르다: mj_open = 다음 근무를 같은 조로(pick), mj_reply = 마감 후에 민준을 먼저 찾기(after). 어느 쪽이든 하나를 지키면 답 문이 열린다.
// 답 장면(minjun_ans)에는 once 를 두지 않는다: 보류 뒤 다시 열리는 답(route=held 갈래)이 같은 장면이라서. 마무리는 길마다 따로 선택지의 then 안에 있다.
// 표시: 읽는 것 mj_seven(6) · mj_jealous(7) · mj_said(9) · mj_onemore(5) · mj_nick(b5) · mj_front(이야기) · dh_ask(대헌 이야기) · inc_jinsang_*_firm(사건) · life_room(상점)
//       쉬는 날 먼저 연락하겠다는 말 mj_morning(rd3) → rd4
//       빗나간 말 mj_miss1(5) → rd3, mj_miss2(7) → rd4, mj_miss3(d6) → rd3 · care, mj_miss4(w2) → life · anniv, mj_why(rd3) → rd4
//       약속 mj_reply · mj_open(q → 답 문) · mj_rule(rd3 → rd4) · mj_front(rd5, 표시 mj_front_kept)
// 서먹한 출근은 둘: ts = 사귀기 전과 작은 서운함, ts2 = 사귀는 중에 크게 다툰 동안. 본 횟수를 따로 세므로 사귀기 전에 ts 를 다 봐도 다툰 아침이 비지 않는다.
// 답 장면의 방해 셋은 두 벌이다: 처음(타이머·벨·이어폰)과, 한 번 미룬 뒤(표시 route_minjun_held: 미리 다 꺼 뒀는데 뒷문).
// 출근 전 조각은 목록 순서가 곧 순서다: 거절 다음 날(f1)이 ts · care · life 보다 앞에 있어야 먼저 나온다.

STORY.arc.minjun.push(
  // 막힘: 큰 말 전에 작은 약속부터. 무엇을 하면 되는지 민준이 말로 알려 준다
  { id: 'minjun_q', slot: 'after', gate: 'blocked', gapDays: 3, loc: 'grill', place: '그릴 앞', nodes: [
    { n: '마감 후 그릴 앞. 민준이 철판을 다 닦고도 행주를 놓지 않는다.', vary: [
      { n: '마감 후 그릴 앞. 민준이 뒤집개 두 개를 나란히 놓았다가 간격을 다시 맞춘다.' },
      { n: '마감 후 그릴 앞. 민준이 입을 열었다가 닫고, 후드 스위치만 껐다 켠다.' } ] },
    { s: 'minjun', t: '좀 서먹하지, 우리. 나도 알아. 그래도 이 얘기는 할래.', f: 'neutral', when: 'strain>=2', vary: [
      { t: '아직 다 풀린 건 아니야. 근데 이건 따로야.' } ] },
    { s: 'minjun', t: '저번 약속은 날짜가 지났어. 괜찮아. …안 괜찮으니까 또 말하는 거야.', f: 'neutral', when: 'any(broken:mj_reply,broken:mj_open),!kept:mj_reply,!kept:mj_open', vary: [
      { t: '저번 건 그냥 지나갔잖아. 그건 이제 안 셀게. 이번 것만 지켜 줘.' } ] },
    { s: 'minjun', t: '책 맨 뒤에 부록이 있어. "큰 말 전에 작은 약속부터."', f: 'neutral', when: '!kept:mj_reply,!kept:mj_open', vary: [
      { t: '답장 늦으면 내가 뭘 잘못했나 해. 이상하지. 약속이 하나 있으면 덜할 것 같아.' },
      { t: '나는 큰 말은 잘 못 믿어. 작은 건 믿어. 지켰는지 보이니까.' } ] },
    { s: 'minjun', t: '다음에도 나랑 같은 조 해 줘. 아니면 마감하고 나한테 와 줘. 하나만 지키면 돼.', f: 'shy', when: '!kept:mj_reply,!kept:mj_open', vary: [
      { t: '둘 중에 하나 골라. 다음 근무 내 옆자리. 아니면 마감 뒤에 나랑 있기.' },
      { t: '작은 거면 돼. 같은 조 한 번. 그게 안 되면 끝나고 얼굴 한 번.' } ] },
    { s: 'minjun', t: '약속은 지켜 줬어. 이제 내가 말하면 되는데, 네 앞에 서면 순서가 지워져.', f: 'shy', when: 'any(kept:mj_reply,kept:mj_open),heart<24', vary: [
      { t: '할 말은 정했어. 연습도 했어. 근데 거울은 너처럼 안 쳐다보더라.' },
      { t: '조금만 더 같이 있자. 쉬는 날도 좋고. 그러면 나올 것 같아, 말.' } ] },
    { s: 'minjun', t: '할 말이 있는데 좀 겁나. 네가 싫은 거 아니야. 한 번만 더 지켜 줘. 뭐든 작은 거.', f: 'neutral', when: 'any(kept:mj_reply,kept:mj_open),heart>=24,trust<12', vary: [
      { t: '한 번은 지켜 줬잖아. 두 번이면 우연 아니래. 하나만 더 하자.' },
      { t: '나 의심이 많아. 고치는 중이야. 약속 하나만 더 하면 될 것 같아.' } ] },
    { c: [
      { t: '다음 근무 때 옆에 설게요.', aff: 3, ax: { trust: 3 },
        promise: { id: 'mj_open', keep: 'pick:minjun', days: 6, memo: '다음 근무는 민준이랑 같은 조' }, then: [
        { s: 'minjun', t: '응. 적어 둘게. 지키면 다음 장 넘어가도 된대.', f: 'smile', when: '!kept:mj_reply,!kept:mj_open', vary: [
          { t: '응. 그날 뒤집개 가벼운 쪽 줄게.' },
          { t: '그릴 옆자리 비워 둘게. 누가 서면 네 자리라고 할게.' } ] },
        { s: 'minjun', t: '응. 적어 둘게. …저번 것도 적혀 있어. 지켰다고.', f: 'smile', when: 'any(kept:mj_reply,kept:mj_open)', vary: [
          { t: '알았어. 이번 건 적기도 전에 외웠어.' },
          { t: '응. 그럼 그날은 내가 먼저 와 있을게.' } ] },
        { s: 'minjun', t: '계단에서 너도 좋다고 한 거. 그것도 적어 놨어. 나란히.', f: 'shy', when: 'flag:mj_said', vary: [
          { t: '너도 좋다고 했잖아, 그날. 나만 느린 거야. 거의 다 왔어.' } ] } ] },
      { t: '다음엔 마감하고 먼저 올게요.', aff: 3, ax: { trust: 3 },
        promise: { id: 'mj_reply', keep: 'after:minjun', days: 6, memo: '마감 후에 민준 먼저 찾기' }, then: [
        { s: 'minjun', t: '먼저. …그럼 나 앞치마 천천히 벗고 있을게.', f: 'shy', vary: [
          { t: '응. 안 숨을게. 여기 있을게.' },
          { t: '네가 오는 거지. 응. 그럼 나는 폰 안 보고 있을게.' } ] } ] },
      { t: '(폰을 엎어 두고 민준을 본다)', aff: 4, ax: { heart: 4 }, then: [
        { n: '민준도 이쪽을 본다. 환풍기가 멈출 때까지 둘 다 눈을 안 돌린다.', vary: [
          { n: '민준이 행주를 내려놓는다. 이번에는 민준이 먼저 눈을 맞춘다.' },
          { n: '민준이 셋을 세는 것처럼 입을 움직인다. 셋이 지나도 안 돌아선다.' } ] },
        { s: 'minjun', t: '…방금 좋았어. 말로 하면 그거야.', f: 'shy', vary: [
          { t: '…칠 초. 신기록이야.' },
          { t: '…거의 말할 뻔했어. 다음엔 할 수도 있어.' } ] } ] },
    ] },
    { s: 'minjun', t: '가자. 불은 내가 끌게.', f: 'neutral', vary: [
      { t: '가자. 문 잠그는 동안 가방 들고 있어 줘.' },
      { t: '나가자. 오늘은 내가 네 걸음에 맞출게.' } ] },
  ] },

  // 답: 그릴 앞, 세 번 끊기고 네 번째. 기본 = 처음 대답 / route=held = 다시 / partner=other = 친구판
  { id: 'minjun_ans', slot: 'after', gate: 'ans', loc: 'grill', place: '그릴 앞', nodes: [
    { n: '마감 청소 끝, 그릴 앞. 민준이 앞치마 주머니에서 책을 꺼낸다. 포스트잇이 빽빽하다. 펼친 곳은 10장 첫 쪽이다.', alt: [
      { when: 'partner=other', n: '마감 청소 끝, 그릴 앞. 민준이 책을 꺼냈다가, 펴지 않고 그대로 앞치마에 도로 넣는다.' },
      { when: 'route=held', n: '마감 청소 끝, 그릴 앞. 민준이 책을 꺼낸다. 포스트잇이 하나 늘었다. "부록. 기다리기"라고 적혀 있다.' } ] },
    { s: 'minjun', t: '부록 다 했어. 작은 약속. 지켰고.', f: 'neutral', alt: [
      { when: 'partner=other', t: '{partner과} 사귄다며. 들었어.' },
      { when: 'route=held', t: '부록 "기다리기" 다 읽었어. 두 번. 매일 체크했어.' },
      { when: 'flag:mj_said', t: '계단에서 네가 그랬잖아. 너도 좋다고. 그 장은 천천히 펴자고.' } ] },
    { s: 'minjun', t: '그래서 오늘은 제대로 할 거야. 10장 첫 줄. "사귀자는 말은 정식으로."', f: 'neutral', alt: [
      { when: 'partner=other', t: '그래도 하나는 정식으로 하고 싶어. 끝맺음.' },
      { when: 'route=held', t: '그날 대답 미뤄 달라고 했잖아. 오늘 다시 물어볼게. 정식으로.' },
      { when: 'flag:mj_said', t: '천천히 폈어. 약속도 지키고 나서. 오늘 첫 줄이야. "사귀자는 말은 정식으로."' } ] },
    { n: '민준이 행주를 개어 놓고 {name} 앞에 선다. 입을 연다.', when: '!flag:route_minjun_held' },
    { n: '띠리리리. 프라이어 타이머가 운다. 민준이 돌아서서 바스켓을 들어 올린다. 빈 바스켓이다.', when: '!flag:route_minjun_held' },
    { s: 'minjun', t: '…청소하느라 돌려놨었지. 다시.', f: 'neutral', when: '!flag:route_minjun_held' },
    { n: '두 번째로 입을 연다. 이번엔 픽업대 벨이 연달아 울린다. 마감 뒤에 들어온 주문 취소 알림이다.', when: '!flag:route_minjun_held' },
    { s: 'minjun', t: '…다시.', f: 'annoyed', when: '!flag:route_minjun_held' },
    { s: 'daeheon', t: '하민준! 너 이어폰 두고 갔다! …어? 둘이 뭐 해? 아냐, 나 아무것도 못 봤어! 간다!', f: 'surprised', when: '!flag:route_minjun_held', alt: [
      { when: 'partner=daeheon', t: '하민준! 너 이어폰 두고 갔다! …어, {name}! 천천히 해! 나 밖에서 기다린다!', f: 'happy' } ] },
    { n: '뒷문이 쾅 닫히고 바이크 소리가 멀어진다. 그릴 앞에 다시 둘이다.', when: '!flag:route_minjun_held', alt: [
      { when: 'partner=daeheon', n: '뒷문이 쾅 닫힌다. 골목에서 콧노래가 들린다. 그릴 앞에 다시 둘이다.' } ] },
    { s: 'minjun', t: '…조건 맞추는 거, 이번에도 망했네.', f: 'neutral', when: '!flag:route_minjun_held' },
    { n: '민준이 뒷문을 잠근다. 벨 소리를 끄고, 프라이어 전원까지 내린다. 이제 울릴 게 없다.', when: '!flag:route_minjun_held' },
    // 한 번 미룬 뒤: 이번에는 미리 다 꺼 뒀다
    { n: '프라이어 전원이 벌써 꺼져 있다. 픽업대 벨에는 포스트잇이 붙어 있다. "마감 후 누르지 말 것. 하민준."', when: 'flag:route_minjun_held' },
    { s: 'minjun', t: '저번에 다 울렸잖아. 오늘은 미리 껐어.', f: 'neutral', when: 'flag:route_minjun_held' },
    { n: '민준이 입을 연다. 그때 뒷문이 벌컥 열린다. 헬멧 쓴 머리가 쑥 들어온다.', when: 'flag:route_minjun_held' },
    { s: 'minjun', t: '…뒷문은 생각 못 했네. 조건 하나 또 틀렸다.', f: 'surprised', when: 'flag:route_minjun_held' },
    { s: 'daeheon', t: '하민준! 이번엔 장갑… 어? 또 둘이야? 와, 나 왜 이러냐! 안 왔다, 나 안 왔어!', f: 'surprised', when: 'flag:route_minjun_held', alt: [
      { when: 'partner=daeheon', t: '하민준! 이번엔 장갑 두고 갔… 어, {name}! 나 신경 쓰지 마! 밖에 있을게!', f: 'happy' } ] },
    { n: '민준이 뒷문을 잠근다. 잠겼는지 두 번 당겨 본다.', when: 'flag:route_minjun_held' },
    { s: 'minjun', t: '전에 질투는 7장이라고 했지. 그 장 다 읽었어. 다음 장도 너랑 읽고 싶어.', f: 'shy', when: 'flag:mj_jealous,partner=none,route!=held' },
    { s: 'minjun', t: '네 일곱 번째 너겟, 원래 표에 안 적잖아. 오늘은 적었어. 사유 "고백 준비".', f: 'shy', when: 'flag:mj_seven,partner=none,route!=held' },
    { c: [
      { t: '천천히 말해요. 안 가요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'minjun', t: '…응. 안 가는 거 알아. 그래도 들으니까 좋다.', f: 'shy' } ] },
      { t: '그냥 말해요. 조건 말고.', when: 'partner=none', aff: 2, ax: { heart: 2 }, then: [
        { s: 'minjun', t: '조건 말고.', f: 'neutral', alt: [
          { when: 'flag:route_minjun_held', t: '…응. 조건은 이제 그만 셀래.' } ] },
        { n: '민준이 책을 덮어 그릴 옆에 내려놓는다.', alt: [
          { when: 'flag:route_minjun_held', n: '민준이 뒷문을 한 번 더 본다. 그러고는 책을 덮어 그릴 옆에 엎어 둔다.' } ] } ] },
      { t: '민준 씨 말, 끝까지 들을게요.', when: 'partner=other', aff: 2, ax: { close: 2 }, then: [
        { s: 'minjun', t: '응. 짧게 할게. 짧은 건 잘해.', f: 'smile' } ] },
    ] },
    { s: 'minjun', t: '좋아해. 저번이랑 같아. 근데 오늘은 그다음 말이 있어.', f: 'neutral', alt: [
      { when: 'partner=other', t: '좋아했어. 지금도 조금은. 그건 내가 알아서 할게.' },
      { when: 'route=held', t: '좋아해. 저번이랑 같아. 물어볼 말도 똑같아.' },
      { when: 'route!=held,flag:mj_said', t: '나 너 좋아해. 너도 나 좋아한다고 했고. 그럼 남은 말은 하나야.' } ] },
    { s: 'minjun', t: '사귀자. 나랑.', f: 'shy', alt: [
      { when: 'partner=other', t: '그러니까 부탁 하나만. 친구는 해 줘.', f: 'neutral' },
      { when: 'route=held', t: '사귀자. 그날 못 들은 대답, 지금 듣고 싶어.' } ] },
    { c: [
      { t: '좋아요. 사귀어요.', when: 'partner=none', route: 'dating', aff: 3, ax: { heart: 2, trust: 1 }, then: [
        { s: 'minjun', t: '…응.', f: 'surprised' },
        { n: '민준이 그릴 스위치를 껐다가, 도로 켰다가, 다시 끈다. 뭘 하려던 건지 잊은 손이다.' },
        { s: 'minjun', t: '방금 한 번만 더 말해 줘. …아니다. 들었어. 똑똑히 들었어.', f: 'flustered' },
        { n: '민준이 폰을 꺼내 메모장에 날짜를 적는다. 저장을 두 번 누른다.' },
        { s: 'minjun', t: '그럼 오늘부터 1일. 책에 그렇게 세래.', f: 'happy' } ] },
      { t: '대답, 조금만 기다려 줄래요?', when: 'partner=none,route=none', route: 'held', aff: 2, ax: { trust: 2 }, then: [
        { s: 'minjun', t: '응.', f: 'neutral' },
        { s: 'minjun', t: '부록에 "기다리기"가 있어. 아직 안 읽었어. 오늘 읽을게.', f: 'neutral' },
        { n: '민준이 책을 앞치마 주머니에 넣는다. 한 번에 안 들어가서 두 번 만에 넣는다.' },
        { s: 'minjun', t: '며칠이냐고는 안 물을게. 물으면 너 급해지잖아.', f: 'neutral' },
        { s: 'minjun', t: '좀 지나면 내가 다시 물을게. 그때까지는 그냥 패티 굽고 있을게.', f: 'shy' },
        { n: '역까지 걷는 동안 민준은 그 얘기를 한 번도 안 꺼낸다. 걸음만 평소보다 느리다.' } ] },
      { t: '미안해요. 친구로 있을게요.', route: 'friend', aff: 1, ax: { trust: 1 }, then: [
        { s: 'minjun', t: '…응.', f: 'neutral', when: 'partner=none' },
        { n: '민준이 행주를 다시 집는다. 닦을 데 없는 철판을 한 번 더 민다.', when: 'partner=none' },
        { s: 'minjun', t: '정확하게 말해 줘서 바로 알아들었어. 돌려 말했으면 며칠 검색했을 거야.', f: 'neutral', when: 'partner=none', alt: [
          { when: 'flag:route_minjun_held', t: '기다린 건 내가 하고 싶어서 한 거야. 그건 미안해하지 마.' } ] },
        { s: 'minjun', t: '패티는 계속 두껍게 구울 거야. 그건 그냥 그래.', f: 'neutral', when: 'partner=none' },
        { n: '민준이 불을 끄고 먼저 나간다. 문 앞에서 돌아와, 그릴 옆에 두고 간 책을 집어 간다.', when: 'partner=none' },
        { s: 'minjun', t: '응. 그거면 됐어. 그 말 듣고 싶었어.', f: 'smile', when: 'partner=other' },
        { s: 'minjun', t: '{partner} 앞에서도 똑같이 할게. 인사도 하고. 연습은 좀 해야 돼.', f: 'neutral', when: 'partner=other' },
        { n: '민준이 책에서 포스트잇을 하나씩 뗀다. 다 떼니 책이 처음처럼 얇아진다.', when: 'partner=other' },
        { s: 'minjun', t: '친구 장이 맨 앞에 있더라. 거긴 포스트잇 새로 붙일게.', f: 'neutral', when: 'partner=other' },
        { n: '뒷문 앞에서 민준이 손을 한 번 든다. 이어폰은 안 꽂고 간다.', when: 'partner=other' } ] },
    ] },
  ] },

  // 예전 일: 두 캔째에 하는 얘기. 술 약속 자리나 마감 후. 사귀기 전(보통 9 뒤)에도, 늦게 보면 사귄 뒤나 친구 길에서도
  { id: 'minjun_past', slot: ['date:drink', 'after'], once: true, when: 'rel>=3,seen:minjun5', loc: 'bar', place: '편의점 앞', nodes: [
    { n: '편의점 파라솔. 민준이 맥주를 내려놓는다. {name} 앞에 한 캔, 자기 앞에 두 캔.' },
    { s: 'minjun', t: '하나는 마시는 거. 하나는 말하는 거.', f: 'neutral', alt: [
      { when: 'seen:date_minjun_drink', t: '두 캔째에 옛날얘기 나온다고 했잖아. 연습했어. 오늘 할게.' } ] },
    { n: '첫 캔이 비는 동안 민준은 말이 없다. 두 번째 캔은 따지 않고 고리에 손가락만 걸고 있다.' },
    { s: 'minjun', t: '전에 음악 큰 데서 일했다고 했지. 거기서 춤췄어. 사람들 앞에서.', f: 'neutral', alt: [
      { when: 'seen:minjun_rd5', t: '카운터에 왔던 손님 있잖아. 그 가게에서 나 춤췄어. 사람들 앞에서.' } ] },
    { s: 'minjun', t: '옷도 별로 안 입고.', f: 'neutral' },
    { n: '편의점 문이 열렸다 닫힌다. 민준은 캔에 맺힌 물방울만 본다.' },
    { s: 'minjun', t: '같이 하던 사람들 얘기는 안 할게. 그건 그 사람들 거니까. 이건 내 거라서 하는 거야.', f: 'neutral' },
    { s: 'minjun', t: '싫으면 지금 말해. 나중에 알면 더 싫잖아.', f: 'neutral', alt: [
      { when: 'route=dating', t: '사귀기 전에 말했어야 되는데 늦었어. 싫으면 지금 말해. 돌려 말하지 말고.' } ] },
    { c: [
      { t: '안 싫어요. 말해 줘서 고마워요.', aff: 3, ax: { trust: 3 }, then: [
        { n: '민준의 어깨가 눈에 보이게 내려간다.' },
        { s: 'minjun', t: '…응. 두 캔 산 보람 있네.', f: 'smile' } ] },
      { t: '그릴 앞에 선 모습이 더 좋아요.', aff: 3, ax: { heart: 3 }, then: [
        { s: 'minjun', t: '…나도. 지금이 더 좋아.', f: 'smile' } ] },
      { t: '왜 그만뒀어요?', aff: 2, ax: { close: 2 }, then: [
        { s: 'minjun', t: '가게가 문 닫아서.', f: 'neutral' },
        { s: 'minjun', t: '멋있게 말하고 싶은데 그게 사실이야. 안 닫았으면 아직 췄을 거야.', f: 'neutral' } ] },
    ] },
    { s: 'minjun', t: '부끄럽진 않아. 나 잘 췄어. 근데 거기선 아무도 이름을 안 물어봤어.', f: 'neutral' },
    { n: '민준이 주머니에서 뭔가 꺼내 놓는다. 매장 이름표다. 모서리가 닳아서 둥글다.' },
    { s: 'minjun', t: '여긴 첫날에 이걸 주더라. 하민준. 손님이 읽고 불러. 그게 좋아.', f: 'shy' },
    { c: [
      { t: '하민준 씨.', aff: 4, ax: { heart: 4 }, then: [
        { n: '민준이 고개를 든다. 대답하는 데 조금 걸린다.' },
        { s: 'minjun', t: '…네. 하민준이에요. …방금 근무인 줄 알았어.', f: 'flustered' } ] },
      { t: '이제 옛날얘기도 저한테 해요.', aff: 3, ax: { trust: 3 }, then: [
        { s: 'minjun', t: '응. 하나 더 있는데, 그건 좀 웃긴 거야. 다음 두 캔째에.', f: 'smile' } ] },
    ] },
    { n: '그제야 두 번째 캔이 따진다. 민준이 {name}의 캔에 가볍게 부딪친다.' },
    { s: 'minjun', t: '말 다 했으니까 이건 마시는 거.', f: 'smile' },
  ] },

  // 사귄 첫 약속: 데이트 3종을 한 저녁에
  { id: 'minjun_rd1', slot: ['date:meal', 'weekend'], when: 'route=dating', once: true, loc: 'street', place: '편의점 앞', ask: '쉬는 날 만나. 책에 데이트가 3종 있어. 다 하려고.', nodes: [
    { n: '만나자마자 민준이 폰 메모를 보여 준다. "첫 데이트 3종. 영화, 밥, 산책. 순서 상관없음."', alt: [
      { when: 'since>=10', n: '만나자마자 민준이 폰 메모를 보여 준다. "밀린 첫 데이트 3종. 영화, 밥, 산책. 순서 상관없음."' } ] },
    { s: 'minjun', t: '책에 셋 중 하나 하래. 근데 셋 다 하면 세 배잖아.', f: 'neutral' },
    { n: '첫 번째, 영화. 남은 표는 공포 영화뿐이다. 민준은 십 분 만에 잠든다. 팝콘 통을 꼭 쥔 채로.' },
    { s: 'minjun', t: '…잔 거 아니야. 눈 감고 들었어. 비명 네 번.', f: 'flustered' },
    { n: '두 번째, 밥. 책에 나온 파스타집 문에 안내문이 붙어 있다. 민준이 소리 내서 읽는다.' },
    { s: 'minjun', t: '"재료 소진. 오늘 끝났습니다." …우리 매장은 소진된 적 없는데.', f: 'surprised' },
    { n: '민준이 메모의 "밥"에 줄을 긋는다. 자를 댄 것처럼 반듯하다.' },
    { c: [
      { t: '메모 닫아요. 그냥 걸어요.', aff: 2, ax: { heart: 2 }, then: [
        { n: '민준이 메모 화면을 한참 보다가 닫는다.' },
        { s: 'minjun', t: '…닫았어. 이제 어디로 가는지 나도 몰라.', f: 'shy' } ] },
      { t: '책대로 해요. 산책 남았잖아요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'minjun', t: '응. 셋 중 둘은 망했으니까, 하나는 지킬래.', f: 'neutral' } ] },
    ] },
    { n: '세 번째, 산책. 큰길로 나가는 골목을 공사 펜스가 막고 있다. 둘은 돌아 나와 편의점 앞 벤치에 앉는다.' },
    { n: '민준이 삼각김밥 두 개를 사 온다. 포장 뜯는 순서를 헷갈려 {name} 것까지 같이 찢는다.' },
    { s: 'minjun', t: '…이건 내가 먹을게. 찢어진 거.', f: 'neutral' },
    { s: 'minjun', t: '네가 바꿔 준 내 폰 닉네임 있잖아. 오늘 그거 바꿀까 하다가 말았어. 네가 지은 거라.', f: 'shy', when: 'flag:mj_nick' },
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
    { s: 'minjun', t: '첫 데이트 기록. "3종 중 0종 성공. 만족도 최고."', f: 'happy' },
  ] },

  // 근무 중 숨김: 직원 식사 패티 두 장 (cast 민준·광식)
  { id: 'minjun_rd2', slot: 'before', when: 'route=dating,since>=3', once: true, cast: ['minjun', 'gwangsik'], loc: 'grill', place: '그릴 앞', nodes: [
    { n: '출근 전, 그릴 앞. 직원 식사 시간이다. 민준이 버거 세 개를 만든다. 패티는 세 장.' },
    { n: '광식 앞에 하나, 민준 자리에 하나. {name} 앞에 놓인 버거만 높이가 다르다.' },
    { s: 'minjun', t: '먹어. 식기 전에.', f: 'neutral' },
    { s: 'gwangsik', t: '민준아.', f: 'neutral' },
    { s: 'minjun', t: '네, 사장님.', f: 'neutral' },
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

  // 첫 입맞춤: 책 순서는 다섯 개인데 다섯 번째부터 한다. 세는 사람이 세는 걸 까먹는다
  { id: 'minjun_rd6', slot: 'after', once: true, when: 'route=dating,any(seen:minjun_rd1,since>=10),since>=5,!tense', loc: 'eaves', place: '뒷문 처마 밑', nodes: [
    { n: '뒷문 처마 밑. 비는 아까 그쳤다. 처마 끝에서 물방울만 떨어지는데 민준이 우산을 편다.' },
    { s: 'minjun', t: '11장 순서가 그래. 우산이 1번. …그건 전에 여기서 했지.', f: 'neutral' },
    { n: '민준이 주머니에서 접은 종이를 꺼낸다. 번호가 다섯 개, 옆에 빈 네모가 하나씩 있다.' },
    { s: 'minjun', t: '우산. 걷기. 집 앞. 눈 보기. …다섯 번째는 말 안 할래.', f: 'shy' },
    { n: '접힌 자리 너머로 마지막 줄이 보인다. "5. 입맞춤. 물어보고 할 것."' },
    { s: 'minjun', t: '봤네. …오늘 하려던 거 아니야. 그냥 갖고만 다녔어. 사흘.', f: 'flustered' },
    { c: [
      { t: '저는 오늘이어도 좋은데요.', aff: 4, ax: { heart: 4 }, then: [
        { s: 'minjun', t: '…오늘.', f: 'surprised' },
        { n: '1번에 체크하려던 볼펜이 네모 위에서 멈춘다.' } ] },
      { t: '순서가 꼭 맞아야 돼요?', aff: 3, ax: { heart: 3 }, then: [
        { s: 'minjun', t: '안 맞으면 5번이 지금이어도 되는 거잖아.', f: 'neutral' },
        { s: 'minjun', t: '…아. 그 얘기였나.', f: 'surprised' } ] },
      { t: '1번부터 천천히 해요. 안 급해요.', aff: 3, ax: { trust: 3 }, then: [
        { s: 'minjun', t: '응. 천천히. 1번은 했고.', f: 'neutral' },
        { n: '민준이 우산 옆 네모에 체크한다. 눈은 벌써 5번에 가 있다.' } ] },
    ] },
    { n: '처마 밑은 원래 좁다. 우산까지 펴니까 더 좁다. 둘의 어깨가 벌써 붙어 있다.' },
    { s: 'minjun', t: '2번이 걷기인데. 발이 안 떨어져.', f: 'neutral' },
    { s: 'minjun', t: '마감할 때부터 그랬어. 네가 웃으면 자꾸 5번 생각이 나.', f: 'shy' },
    { n: '우산 손잡이를 쥔 민준의 손이 미끄러진다. {name}의 손이 그 위를 같이 잡는다. 둘 다 안 놓는다.' },
    { s: 'minjun', t: '물어보고 하랬으니까 물어볼게.', f: 'neutral' },
    { s: 'minjun', t: '…해도 돼?', f: 'shy' },
    { c: [
      { t: '네.', aff: 4, ax: { heart: 4 }, then: [
        { s: 'minjun', t: '짧다. …딱 좋네.', f: 'shy' } ] },
      { t: '(고개를 끄덕이고 눈을 감는다)', aff: 4, ax: { heart: 3, trust: 1 }, then: [
        { n: '한참 아무 일도 없다. 눈을 떠 보니 민준도 눈을 꼭 감고 서 있다.' },
        { s: 'minjun', t: '…나도 감는 건 줄 알았어. 한 명은 떠야 되는구나.', f: 'flustered' } ] },
      { t: '저도 아까부터 그 생각 했어요.', aff: 4, ax: { heart: 2, close: 2 }, then: [
        { s: 'minjun', t: '…말을 하지. 그럼 우리 둘 다 청소만 열심히 한 거잖아.', f: 'smile' } ] },
    ] },
    { n: '민준이 고개를 숙인다. 입술이 짧게 닿았다가 떨어진다.' },
    { n: '처마에서 떨어진 물이 민준의 어깨를 적신다. 민준은 모르는 것 같다.' },
    { s: 'minjun', t: '…세는 걸 까먹었어.', f: 'surprised' },
    { s: 'minjun', t: '몇 초였는지 몰라. 나 안 까먹는데. 그런 거.', f: 'flustered' },
    { n: '민준이 종이를 펴서 맨 아래 네모에 체크한다. 그 위로는 빈칸이 줄줄이다.' },
    { s: 'minjun', t: '순서 다 틀렸다. …거꾸로 하면 되지. 다음은 4번.', f: 'smile' },
    { n: '4번은 눈 보기다. 민준이 고개를 들었다가 바로 우산 끝을 본다.' },
    { s: 'minjun', t: '…이게 제일 어렵네.', f: 'shy' },
    { n: '비도 안 오는 길을 우산 하나로 걷는다. 지나가던 사람이 하늘을 한 번 올려다본다.' },
  ] },

  // 갈등: 주말 마지막 날의 메시지 열두 개, 마감 청소 때부터 단답. 이날은 풀리지 않고 민준이 먼저 간다 (화해는 이틀 뒤부터 rd4)
  // 첫 입맞춤(rd6)을 봤으면 주말이 한 번 지난 뒤(5근무일)에만: 메시지 얘기가 그 뒤의 주말이 되게
  { id: 'minjun_rd3', slot: 'after', gate: 'conflict', when: 'route=dating,seen:minjun_rd2,any(!seen:minjun_rd6,ago:minjun_rd6>=5)', once: true, loc: 'alley', place: '뒷문 골목', nodes: [
    { n: '마감 후 뒷문 골목. 마감 청소를 시작하고부터 민준의 말은 전부 한두 글자였다. "네." "응." "그래."' },
    { n: '{name}의 폰에는 주말 마지막 날 온 메시지가 열두 개 쌓여 있다. 오후 두 시부터 밤 열한 시까지. 마지막은 "자?"' },
    { s: 'minjun', t: '…봤어?', f: 'neutral' },
    { s: 'minjun', t: '쉬는 날이니까 답 안 해도 되는 거 알아. 아는데도 계속 봤어. 폰.', f: 'neutral' },
    { s: 'minjun', t: '전에 안 물어봐도 된다고 했으니까, 두 시까지는 참았어.', f: 'neutral', when: 'flag:mj_miss3' },
    { s: 'minjun', t: '근데 세 시간 넘으니까 셀 수밖에 없었어. 열두 개.', f: 'neutral' },
    { s: 'minjun', t: '세다 보니까 숫자가 무서워지더라. 열한 개에서 멈출걸.', f: 'shy' },
    { s: 'minjun', t: '바빴다고는 하지 마. 사과문 때도 네가 그렇게 쓰라고 했잖아. 그 말 싫어.', f: 'neutral', when: 'flag:mj_miss1' },
    { n: '민준이 쓰레기봉투 매듭을 묶는다. 이미 묶인 매듭을 한 번 더.' },
    { s: 'minjun', t: '전에 약속 지켜 줬잖아. 그때 다 괜찮아진 줄 알았어. 나만 안 괜찮았나 봐.', f: 'neutral', when: 'any(kept:mj_reply,kept:mj_open)' },
    { s: 'minjun', t: '그냥 지나간 약속도 하나 있잖아. 그것까지 같이 생각났어. 지금 꺼낼 얘기 아닌데.', f: 'neutral', when: 'any(broken:mj_reply,broken:mj_open)' },
    { c: [
      { t: '규칙을 정해요. 둘이서.', aff: 2, ax: { trust: 2 },
        promise: { id: 'mj_rule', keep: 'after:minjun', days: 5, memo: '민준이랑 규칙 정하기' }, then: [
        { s: 'minjun', t: '규칙.', f: 'neutral' },
        { s: 'minjun', t: '…응. 생각해 볼게. 오늘은 머리가 안 돌아가.', f: 'neutral' } ] },
      { t: '열두 개, 지금 다 답할게요.', aff: 1, ax: { heart: 1 }, then: [
        { n: '{name이} 폰을 꺼내 하나씩 답장을 친다. 민준 주머니에서 진동이 열두 번 울린다.' },
        { s: 'minjun', t: '…늦게 와도 오긴 오는 거였구나.', f: 'surprised' } ] },
      { t: '연락 좀 늦은 걸로 왜 그래요.', aff: 0, ax: { strain: 2 }, flag: 'mj_why', then: [
        { s: 'minjun', t: '몰라. 왜 그런지.', f: 'neutral' },
        { n: '민준이 봉투를 내려놓는다. 손이 비었는데 둘 데를 못 찾는다.' },
        { s: 'minjun', t: '…모르는데 그래. 그게 더 싫어.', f: 'neutral' } ] },
    ] },
    { s: 'minjun', t: '나 원래 이런 거 안 했어. 연락 기다리는 거.', f: 'neutral' },
    { s: 'minjun', t: '전엔 다음 날 보면 됐어. 아무도 안 기다렸고, 아무도 날 안 기다렸어.', f: 'neutral' },
    { s: 'minjun', t: '사과문 쓸 때 네가 한마디만 더 붙이라고 했잖아. 열두 번 보내면서 그걸 못 했어. "보고 싶어" 그 한마디.', f: 'shy', when: 'flag:mj_onemore' },
    { n: '민준이 벽에 등을 기댄다. 기름 냄새 밴 소매로 얼굴을 한 번 문지른다.' },
    { c: [
      { t: '저도 보고 싶었어요.', aff: 2, ax: { heart: 2 }, then: [
        { s: 'minjun', t: '…그럼 열두 개 중에 하나는 맞힌 거네.', f: 'shy' },
        { s: 'minjun', t: '근데 오늘은 그걸로 안 돼. 미안.', f: 'neutral' } ] },
      { t: '쉬는 날엔 아침에 먼저 연락할게요.', aff: 2, ax: { trust: 2 }, flag: 'mj_morning', then: [
        { s: 'minjun', t: '아침.', f: 'neutral' },
        { s: 'minjun', t: '…지키면 그때 말할게. 고맙다고.', f: 'neutral' } ] },
    ] },
    { s: 'minjun', t: '오늘은 먼저 갈게. 더 있으면 또 한 글자로 말할 것 같아.', f: 'neutral' },
    { n: '민준이 봉투를 수거함에 넣고 그대로 골목을 나간다. {name}의 소매 쪽으로 오던 손이 후드 주머니로 들어간다.' },
    { n: '혼자 걷는 길에 폰이 한 번 울린다. 열세 번째다. "도착하면 말해."' },
  ] },

  // 화해: 그릴 위 포스트잇 규칙, 처음 말로 하는 "불안해". 다투는 동안(tense)에만, 다툰 지 이틀 뒤부터 나온다
  { id: 'minjun_rd4', slot: 'after', when: 'route=dating,tense,ago:minjun_rd3>=2', once: true, loc: 'grill', place: '그릴 앞', nodes: [
    { n: '마감 후 그릴 앞. 민준이 먼저 와 서 있다. 후드 아래, 기름이 안 튀는 자리에 포스트잇 두 장이 붙어 있다.' },
    { n: '"규칙 1. 답장 늦어도 차단 아님." "규칙 2. 불안하면 말하기."' },
    { s: 'minjun', t: '읽어 봐. 소리 내서는 말고.', f: 'neutral' },
    { s: 'minjun', t: '두 줄인데 오래 걸렸어. 새 거로 여섯 장 썼어.', f: 'neutral' },
    { s: 'minjun', t: '네가 정하자고 해서 정한 거야. 그 약속은 지킨 거지. 나도, 너도.', f: 'smile', when: 'kept:mj_rule' },
    { s: 'minjun', t: '쉬는 날 아침에 먼저 연락한다고 했잖아. 지키면 말하려고 했는데, 그냥 지금 할래. 고마워.', f: 'shy', when: 'flag:mj_morning' },
    { s: 'minjun', t: '왜 그러냐고 물었잖아. 그날은 몰랐는데 이제 알아. 2번 때문이야.', f: 'neutral', when: 'flag:mj_why' },
    { s: 'minjun', t: '1번은 쉬웠어. 사실이니까. 2번이 어려워.', f: 'neutral' },
    { c: [
      { t: '2번, 지금 해 볼래요?', aff: 2, ax: { trust: 2, strain: -2 }, then: [
        { s: 'minjun', t: '…지금?', f: 'surprised' },
        { n: '민준이 뒤집개를 내려놓는다. 손 둘 데가 없어 앞치마 끈을 쥔다.' } ] },
      { t: '1번 밑에 제 이름 쓸게요.', aff: 2, ax: { close: 2, strain: -2 }, then: [
        { n: '{name이} 포스트잇 귀퉁이에 이름을 쓴다. 민준이 그 글자를 손가락으로 따라 그린다.' },
        { s: 'minjun', t: '…이름 썼네. 그럼 이제 못 떼.', f: 'smile' } ] },
    ] },
    { s: 'minjun', t: '웃지 마. 장난이라고도 하지 말고. 골목에서 그 말, 좀 아팠어.', f: 'neutral', when: 'flag:mj_miss2' },
    { s: 'minjun', t: '…해 볼게. 짧게.', f: 'neutral' },
    { s: 'minjun', t: '불안해.', f: 'neutral' },
    { n: '짧은 말이 그릴 앞에 떨어진다. 그 위로 환풍기가 돈다.' },
    { s: 'minjun', t: '말로 하니까 이상하다. 그냥 세 글자인데.', f: 'neutral' },
    { s: 'minjun', t: '너 늦으면 불안해. 내가 너무 좋아해서, 너도 그만큼인지 모를 때 불안해.', f: 'neutral' },
    { s: 'minjun', t: '…다 말했다. 2번 지켰어.', f: 'shy' },
    { n: '민준의 귀 끝이 철판 불빛보다 빨갛다.' },
    { s: 'minjun', t: '전엔 이런 말 할 일이 없었어. 다들 가볍게 왔다 갔으니까. 불안할 틈도 없었어.', f: 'neutral' },
    { c: [
      { t: '규칙 3은 제가 쓸게요.', aff: 3, ax: { heart: 3, strain: -2 }, then: [
        { n: '{name이} 새 포스트잇에 적는다. "규칙 3. 좋으면 좋다고 말하기."' },
        { s: 'minjun', t: '…그건 내가 제일 못 하는 건데. 연습할게. 매일.', f: 'shy' } ] },
      { t: '(손을 잡고) 2번, 저도 지킬게요.', aff: 3, ax: { trust: 3, strain: -2 }, then: [
        { n: '민준의 손이 장갑을 낀 채로 {name}의 손을 쥔다. 놓으려다 다시 쥔다.' },
        { s: 'minjun', t: '…장갑 벗고 다시 잡을게. 이거 미끄러워.', f: 'flustered' } ] },
    ] },
    { s: 'minjun', t: '포스트잇은 그냥 둘래. 정태 매니저가 떼라고 하면 크루룸으로 옮기지 뭐.', f: 'neutral' },
    { n: '불을 끄기 전, 민준이 포스트잇 모서리를 꾹꾹 눌러 붙인다. 떨어지지 말라고.' },
  ], bonus: [
    { n: '불을 다 껐는데 포스트잇만 하얗게 보인다. 민준이 나가다 말고 문턱에 선다.' },
    { s: 'minjun', t: '조금만 더 있다 가자. 밀린 얘기 있어. 열두 개.', f: 'smile' },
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
    { s: 'minjun', t: '…예전 가게 손님이야. 이름은 몰라. 그 사람도 내 이름 몰라.', f: 'neutral', alt: [
      { when: 'seen:minjun_past', t: '두 캔째 때 말한 그 가게 손님이야. 춤만 봤지. 내 이름은 몰라.' } ] },
    { s: 'minjun', t: '가볍게 보이는 거, 익숙해. 그땐 그게 편했어. 아무도 깊게 안 물어봐서.', f: 'neutral' },
    { s: 'minjun', t: '근데 너 있는 데서 그런 말 들으니까 싫더라.', f: 'neutral' },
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
    { s: 'minjun', t: '그 손님 주문, 정확하게 받았어. 더블치즈번 세트, 콜라 얼음 빼고.', f: 'neutral' },
    { s: 'minjun', t: '아까는 손 안 떨었는데 지금 좀 떨려. …잡고 있어도 돼? 역까지.', f: 'shy' },
  ] },

  // 연인 일상 1: 연애 공부 노트 2권, 오늘의 실천 (vary 3판)
  { id: 'minjun_dl1', slot: 'daily', when: 'route=dating,any(seen:minjun_rd1,since>=10)', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 민준이 공책을 펼친다. 표지에 "연애 공부 2권". 1권은 다 썼다.' },
    { s: 'minjun', t: '오늘의 실천. "상대 하루를 먼저 물어보기."', f: 'neutral', vary: [
      { t: '오늘의 실천. "칭찬은 구체적으로."' },
      { t: '오늘의 실천. "같이 있을 땐 폰 엎어 두기."' } ] },
    { s: 'minjun', t: '…오늘 하루 어땠어? 길게 말해도 돼. 다 들을게.', f: 'shy', vary: [
      { t: '오늘 너 감자 봉투 접는 거, 각이 딱 맞았어. 그게 제일 예뻤어.' },
      { t: '엎었어. 너도 엎어. …이제 뭐 하지. 할 말은 생각 안 해 놨어.', f: 'flustered' } ] },
    { n: '민준이 공책에 동그라미를 친다. 실천 완료 표시다. 동그라미가 조금 삐뚤다.', vary: [
      { n: '민준이 공책에 동그라미를 치려다, {name}의 귀가 빨개진 걸 보고 두 개를 친다.' },
      { n: '엎어 둔 폰 두 개가 나란히 있다. 둘 다 한참 공책만 본다. 그러다 거의 같이 웃는다.' } ] },
    { s: 'minjun', t: '2권은 1권보다 빨리 찰 것 같아. 쓸 게 많아.', f: 'smile', vary: [
      { t: '구체적으로 하니까 되네. 내일은 다른 데로 할게. 후보 많아.' },
      { t: '이건 실천 말고 그냥 매일 하자.' } ] },
  ] },

  // 연인 일상 2: 출근길 역 계단, 한 칸 아래에서 눈높이 맞추기 (이야기 9 회수, vary 3판)
  { id: 'minjun_dl2', slot: 'before', when: 'route=dating,seen:minjun_rd2', gapDays: 6, loc: 'street', place: '역 앞 계단', nodes: [
    { n: '출근길 역 계단. 앞서 올라가던 민준이 돌아서서 한 칸 아래까지 내려온다. 눈높이가 맞는다.', vary: [
      { n: '출근길 역 계단. 민준이 벌써 와 있다. 늘 서는 칸에서 이어폰을 빼고 이쪽을 본다.' },
      { n: '출근길 역 계단. {name이} 먼저 한 칸 아래에 선다. 민준이 멈칫하더니 무릎을 굽혀 눈높이를 맞춘다.' } ] },
    { s: 'minjun', t: '일 분만. 시간 있어. 오 분 일찍 나왔어.', f: 'neutral', vary: [
      { t: '오늘은 십 분 일찍 나왔어. 이 분은 써도 돼.' },
      { t: '…내 자리인데, 거기. 이러면 내가 숙여야 되잖아.', f: 'flustered' } ] },
    { n: '사람들이 옆으로 지나간다. 민준은 {name}의 어깨에 붙은 실밥을 떼 주고 그대로 서 있다.', vary: [
      { n: '민준이 아무 말 없이 본다. 뒤에서 누가 "지나갈게요" 하자 둘이 같이 벽으로 붙는다.' },
      { n: '그 자세로 버티다가 민준이 휘청한다. {name}의 어깨를 잡고 나서야 똑바로 선다.' } ] },
    { c: [
      { t: '그날도 이 계단이었죠.', aff: 1, ax: { heart: 1 }, then: [
        { s: 'minjun', t: '응. 그날은 말이 안 나왔고, 오늘은 안 해도 되네.', f: 'smile', vary: [
          { t: '응. 몇 번째 칸인지도 알아. 말 안 할래. 놀릴 거잖아.' },
          { t: '응. 그날 여기서 안 말했으면 아직 9장이야, 나.' } ] } ] },
      { t: '왜 멈춰요? 늦겠어요.', aff: 1, ax: { close: 1 }, then: [
        { s: 'minjun', t: '…그냥. 들어가면 너랑 존댓말 해야 되잖아. 그 전에.', f: 'shy', vary: [
          { t: '안 늦어. 재 봤어. 뛰면 이 분 남아.' },
          { t: '들어가면 옆모습만 보니까. 앞은 여기서 봐 둬야 돼.' } ] } ] },
    ] },
    { n: '매장 문을 여는 순간 민준의 목소리가 바뀐다. "네, 그릴 들어갑니다."' },
  ] },

  // 기념일: 정확한 날짜 수 (vary)
  { id: 'minjun_anniv', slot: 'after', gate: 'anniv', when: 'route=dating', loc: 'hall', place: '마감 후 홀', nodes: [
    { n: '마감 후 홀. 민준이 폰 메모를 내민다. 숫자만 적혀 있다.' },
    { s: 'minjun', t: '오늘 {weeksDone}주. 날로 치면 더 길어. 다 셌어.', f: 'neutral', vary: [
      { t: '{weeksDone}주. 이번엔 손가락 안 쓰고 셌어. 많아져서.' },
      { t: '{weeksDone}주 됐어. 책엔 이쯤이면 권태기래. 나는 아직 안 왔어.' } ] },
    { n: '민준이 앞치마 주머니에서 너겟 상자를 꺼낸다. 열면 여덟 개다.', vary: [
      { n: '민준이 셰이크 두 잔을 내려놓는다. 빨대가 이미 꽂혀 있다.' } ] },
    { s: 'minjun', t: '하나는 기념일 몫. 사유 칸에 적었어.', f: 'shy', vary: [
      { t: '바닐라. 네가 제일 많이 시킨 거. 그것도 셌어.' } ] },
    { s: 'minjun', t: '까먹어도 되는 날은 아니잖아. 고양이도 안 까먹는데.', f: 'neutral', when: 'flag:mj_miss4', vary: [
      { t: '너는 까먹어도 돼. 내가 두 명 몫 기억할게.', f: 'smile' } ] },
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
    { n: '출근 전 그릴 앞. 민준이 달궈진 철판 앞에 서 있다. {name을} 보고 고개를 한 번 까딱한다.' },
    { s: 'minjun', t: '왔어.', f: 'neutral' },
    { n: '평소엔 한마디가 더 붙는다. 오늘은 없다. 집게가 철판 위를 괜히 두 번 오간다.' },
    { n: '직원 식사용 패티가 올라간다. 두께가 여전하다.' },
    { s: 'minjun', t: '…패티는 원래 이 두께야. 너라서가 아니라.', f: 'neutral' },
    { s: 'minjun', t: '너라서 맞긴 해. 근데 이제 그건 그냥 습관이야.', f: 'shy' },
    { s: 'minjun', t: '생각해 봤어. 책을 다시 읽어야겠더라.', f: 'neutral' },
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

  // 친구 길 장기: 국밥 삼총사 (cast 민준·대헌)
  { id: 'minjun_f2', slot: 'after', when: 'route=friend,ago:minjun_f1>=10', once: true, cast: ['minjun', 'daeheon'], loc: 'cafe', place: '24시 국밥집', nodes: [
    { n: '24시 국밥집. 대헌이 숟가락 세 개를 먼저 놓는다. 민준은 다대기를 따로 달라고 한다.' },
    { s: 'daeheon', t: '와, 셋이 국밥 이거 처음이죠? 오늘 기념일 해요!', f: 'happy', alt: [
      { when: 'flag:banmal_daeheon', t: '와, 셋이 국밥 이거 처음이지? 오늘 기념일 하자!' } ] },
    { s: 'minjun', t: '기념일 아니야. 그냥 배고픈 날이야.', f: 'neutral' },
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
        { s: 'minjun', t: '응. 배고픈 날마다.', f: 'neutral' },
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

  // 서먹한 출근: 빗나간 말 뒤. 무슨 일이었는지는 말하지 않는다 (vary 3판). 사귀는 중에 크게 다툰 동안은 ts2
  { id: 'minjun_ts', slot: 'before', gapDays: 1, when: 'any(tense,strain>=2),any(route!=dating,!tense)', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '출근 전 크루룸. 민준이 이어폰을 양쪽 다 꽂고 앉아 있다. 폰 화면은 꺼져 있다.', vary: [
      { n: '출근 전 크루룸. 민준이 신발 끈을 묶는다. 다 묶은 끈을 풀어서 처음부터 다시 묶는다.' },
      { n: '출근 전 크루룸. {name}의 사물함에 종이봉투가 걸려 있다. 감자튀김이다. 민준은 등을 돌리고 있다.' } ] },
    { s: 'minjun', t: '왔어.', f: 'neutral', vary: [
      { t: '어. 왔네.' },
      { t: '먹어. 그거랑 이거는 다른 얘기야.' } ] },
    { s: 'minjun', t: '화난 거 아니야. …화난 건지 찾아봤는데 결과가 다 달라.', f: 'neutral', vary: [
      { t: '할 말 있었는데 까먹었어. …안 까먹었어. 지금 하면 길어져.' },
      { t: '말 안 하고 있으면 풀릴 줄 알았어. 안 풀리더라.' } ] },
    { c: [
      { t: '서운하게 해서 미안해요.', aff: 2, ax: { trust: 2, strain: -1 }, then: [
        { s: 'minjun', t: '…응. 그 말이면 돼. 짧고 정확해.', f: 'shy', vary: [
          { t: '…응. 들었어. 두 번 안 해도 돼.' },
          { t: '…나도. 말 안 하고 있어서 미안.' } ] } ] },
      { t: '이따 다 말해 줘요. 길어도 돼요.', aff: 1, ax: { close: 1, strain: -1 }, then: [
        { s: 'minjun', t: '길어도. …그럼 마감하고. 그때까지 순서 정해 놓을게.', f: 'neutral', vary: [
          { t: '세 문장쯤 돼. 나한테는 긴 거야.' },
          { t: '이따. 응. 도망가면 안 돼. 나도 안 갈게.' } ] } ] },
      { t: '에이, 별것도 아닌데 풀어요.', aff: 0, ax: { strain: 1 }, then: [
        { s: 'minjun', t: '…별거였어. 나한테는.', f: 'neutral', vary: [
          { t: '별거 아닌 거면 이러고 안 있지.' },
          { t: '너한테만 아닌 거겠지.' } ] },
        { n: '민준이 모자를 눌러쓰고 먼저 일어난다.' } ] },
    ] },
    { s: 'minjun', t: '들어가자. 일은 같이 해야지.', f: 'neutral', alt: [
      { when: 'route=dating', t: '들어가자. …마감하고 나 찾아. 안 찾으면 내가 갈 거야.' } ] },
  ] },

  // 사귀는 중에 크게 다툰 동안의 출근 (vary 3판): 자리는 그대로 두고 말만 아직. 화해(rd4)의 두 줄짜리 규칙을 줄이고 있는 중이다
  { id: 'minjun_ts2', slot: 'before', gapDays: 1, when: 'route=dating,tense', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '출근 전 크루룸. 민준의 옆자리가 비어 있다. 앉으라는 말은 없다.', vary: [
      { n: '출근 전 크루룸. 민준이 컵 두 개에 물을 따른다. 하나를 이쪽으로 밀다가 중간에서 멈춘다.' },
      { n: '출근 전 크루룸. 민준이 포스트잇에 뭔가 적는다. {name이} 들어오자 손바닥으로 덮는다.' } ] },
    { s: 'minjun', t: '…앉아도 돼. 네 자리잖아.', f: 'neutral', vary: [
      { t: '마셔. …말은 아직이야.' },
      { t: '보지 마. 아직 덜 썼어.' } ] },
    { s: 'minjun', t: '폰은 사물함에 넣었어. 갖고 있으면 또 셀 것 같아서.', f: 'neutral', vary: [
      { t: '혼자 걸으니까 걸음이 자꾸 느려져. 맞출 사람도 없는데.' },
      { t: '한 글자로 말하면 편할 줄 알았는데, 그게 제일 힘들어.' } ] },
    { c: [
      { t: '기다릴게요. 정리되면 말해 줘요.', aff: 2, ax: { trust: 2, strain: -1 }, then: [
        { s: 'minjun', t: '…응. 기다리는 거 어려운데. 내가 해 봐서 알아.', f: 'shy', vary: [
          { t: '응. 오래 안 걸려. 두 줄로 줄이는 중이야.' },
          { t: '…알았어. 다 되면 그릴 앞에서 부를게.' } ] } ] },
      { t: '(말없이 옆에 앉는다)', aff: 2, ax: { close: 2, strain: -1 }, then: [
        { n: '민준이 반 뼘 옮겨 앉는다. 이쪽으로.', vary: [
          { n: '민준은 앞만 본다. 그래도 어깨가 조금 이쪽으로 기운다.' },
          { n: '민준은 한참 말이 없다. 먼저 일어나지도 않는다.' } ] } ] },
      { t: '그냥 넘어가면 안 돼요?', aff: 0, ax: { strain: 1 }, then: [
        { s: 'minjun', t: '안 돼. 넘어가면 나 또 숫자 세고 있을 거야.', f: 'neutral', vary: [
          { t: '안 돼. 넘어간 건 나중에 더 크게 와.' },
          { t: '싫어. 대충 넘기는 건 예전에 많이 해 봤어.' } ] } ] },
    ] },
    { s: 'minjun', t: '들어가자. 오늘 패티 한 장이야. 화나서 그런 거 아니고. 근무 땐 원래 한 장.', f: 'neutral', vary: [
      { t: '들어가자. 그릴 옆자리는 그대로야. 그건 안 바뀌어.' },
      { t: '가자. 모자 삐뚤어. …오늘은 네가 고쳐.' } ] },
  ] },

  // 지친 날: 묻기 전에 자리와 물건으로 챙긴다 (vary 3판, 어느 갈래든 체력 +1)
  { id: 'minjun_care', slot: 'before', gapDays: 8, when: 'stamina<=2,rel>=1', loc: 'grill', place: '그릴 앞', nodes: [
    { n: '출근 전 그릴 옆. 민준이 번 상자를 뒤집어 놓고 그 위에 행주를 반듯하게 깐다.', vary: [
      { n: '출근 전 그릴 옆. 종이컵 두 개가 나란히 있다. 하나는 얼음물, 하나는 꿀물이다. 둘 다 {name}의 이름이 적혀 있다.' },
      { n: '출근 전 그릴 옆. {name이} 뜯어야 할 번 상자가 벌써 다 뜯겨 있다. 테이프까지 떼어 놨다.' } ] },
    { s: 'minjun', t: '앉아. 삼 분. 내가 셀게.', f: 'neutral', vary: [
      { t: '꿀물 먼저. 얼음물은 이따 그릴 앞에서.' },
      { t: '오늘 위 칸 거는 내가 꺼낼게. 넌 팔 들지 마.' } ] },
    { s: 'minjun', t: '너 여기 오면서 하품 네 번 했어. 방금 것까지 다섯 번.', f: 'neutral', vary: [
      { t: '너 매장 문에 교통카드 찍었어. 우리 문은 그냥 열려.' },
      { t: '모자 거꾸로 썼어, 너. 그러고 여기까지 온 거야.' } ] },
    { s: 'minjun', t: '전에 안 물어봐도 된다고 했잖아. 그래서 안 묻고 그냥 했어.', f: 'neutral', when: 'flag:mj_miss3', vary: [
      { t: '힘드냐고는 안 물을게. 네가 싫다고 했으니까. 근데 보여.' } ] },
    { c: [
      { t: '힘들어요, 오늘.', aff: 3, sta: 1, ax: { trust: 3 }, then: [
        { s: 'minjun', t: '응. 그렇게 말해 주면 쉬워. 오늘 무거운 건 다 내 거야.', f: 'smile', vary: [
          { t: '알았어. 정확하네. 피크 끝나면 한 번 더 앉아.' },
          { t: '응. 그럼 집게 두 번 딱딱 해. 그거 쉬자는 신호야.' } ] } ] },
      { t: '괜찮아요. 하나도 안 힘들어요.', aff: 1, sta: 1, ax: { close: 1 }, then: [
        { s: 'minjun', t: '거짓말. 눈이 반밖에 안 떠졌어.', f: 'neutral', vary: [
          { t: '괜찮은 사람은 그 말 두 번에 나눠서 안 해.' },
          { t: '그럼 손 펴 봐. …떨리잖아.' } ] },
        { n: '민준이 앞을 막고 선다. 조금 쉴 때까지 안 비킬 모양이다.' } ] },
    ] },
    { n: '민준이 세던 걸 멈춘다. 삼 분이다. 일어나라는 말 대신 처음부터 다시 센다.', vary: [
      { n: '꿀물 컵이 비자 민준이 얼음물 컵을 손에 쥐여 준다. 이름 적힌 쪽이 보이게 돌려서.' },
      { n: '민준이 {name}의 앞치마 끈을 대신 묶는다. 매듭이 두 번이라 안 풀린다.' } ] },
  ] },

  // 방을 옮긴 뒤 (상점 life_room): 휴지 서른 롤과 걸음 수
  { id: 'minjun_life', slot: 'before', once: true, when: 'flag:life_room', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '출근 전 크루룸. 민준이 휴지 서른 롤짜리 봉지를 끌어안고 들어온다. 문에 한 번 걸린다.' },
    { s: 'minjun', t: '이사했다며. 책에 휴지 사 가라고 나와 있었어. 몇 롤인지는 안 나와 있었고.', f: 'neutral', alt: [
      { when: 'route=dating', t: '이사 끝났지. 책에 휴지 사 가라고 나와 있었어. 몇 롤인지는 안 나와 있었고.' } ] },
    { s: 'minjun', t: '매장에서 몇 걸음이야? 새 방.', f: 'neutral', alt: [
      { when: 'route=dating', t: '매장에서 몇 걸음이야? 이제 자주 걸을 거니까 알아 둬야 돼.' } ] },
    { s: 'minjun', t: '고양이 돼, 거기? 내가 키운다는 건 아니고. 패티가 놀러 갈 수도 있잖아.', f: 'neutral', when: 'seen:minjun_w2' },
    { s: 'minjun', t: '너는 까먹는다고 했지만 걔 네 신발 소리 알아. 문 앞에 앉아 있을걸.', f: 'smile', when: 'flag:mj_miss4' },
    { c: [
      { t: '사백이십 걸음이요. 세 봤어요.', aff: 3, ax: { heart: 3 }, then: [
        { s: 'minjun', t: '…너도 세?', f: 'surprised' },
        { s: 'minjun', t: '나는 보폭이 기니까 삼백오십쯤. 끝나고 맞춰 보자.', f: 'happy' } ] },
      { t: '집들이 때 직접 세 봐요.', aff: 3, ax: { close: 3 }, then: [
        { s: 'minjun', t: '가도 돼? …그럼 이건 오늘 안 줄래. 그날 들고 갈게.', f: 'shy', alt: [
          { when: 'route=dating', t: '집들이. …그럼 이건 오늘 안 줄래. 그날 들고 갈게. 대헌이보다 먼저.' } ] },
        { n: '그래 놓고 봉지를 안은 채로 한참 서 있다. 둘 데가 없다.' } ] },
    ] },
    { n: '결국 휴지 봉지는 {name}의 사물함 위로 올라간다. 문에 포스트잇이 붙는다. "이사 축하. 하민준."' },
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
