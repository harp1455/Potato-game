import { STORY } from './story';
// gwancheol: 4단계 연애 길 장면과 반응 조각 (design/gdd/romance-branches.md 3.3, 3.4). 작성 형식: design/narrative/script-format.md
// 'pending' 이 있는 칸은 작성 대기: 게임은 건너뛰고 검사기는 대기 수로 센다. 쓸 때는 pending 을 지우고 loc, place, nodes 를 채운다.
// 장면의 slot · gate · when · once 는 설계서의 조건을 옮겨 둔 것이다. 바꾸려면 설계서와 같이 바꾼다.
// 답 장면(gwancheol_ans)은 once 를 두지 않는다: 보류 뒤 같은 장면이 다시 열려야 한다(설계서 3.1 "답(다시)"). 문은 엔진 ansGate 가 닫는다.
// 답 장면 한 개가 세 판을 맡는다: 처음(route=none), 다시 묻기(route=held), 친구판(partner=other). 윗줄은 alt, 선택지는 when 으로 갈린다.
// 관철은 끝까지 존댓말(사귀어도). 🔒 옛 일은 "가게에서 무대에 서던 일" 까지만.
// rd4 는 설계서의 "새 시곗줄 같이 고르기" 가 이야기 7(시계 수리점)과 소재가 겹쳐, 같은 뜻(처음으로 "골라 줘요")을 "쉬는 날 골라 주기" 로 옮겼다.

STORY.arc.gwancheol.push(
  // 막힘: 문이 닫혀 있는 까닭(서운함 → 아들 → 어른 취급 → 신뢰 → 설렘 → 친밀)마다 하는 말이 다르다. 문 조건은 data/bonds.json 의 gate.
  { id: 'gwancheol_q', slot: 'after', gate: 'blocked', gapDays: 3, loc: 'counter', place: '마감 후 카운터', nodes: [
    { n: '마감 후 카운터. 관철이 분실물 공책을 펴 놓고 있다. 적을 건 없는지 볼펜 뚜껑만 열었다 닫는다.', vary: [
      { n: '마감 후 카운터. 관철이 종이컵 두 개에 물을 따라 놨다. 하나는 늘 {name이} 서던 자리 앞이다.' },
      { n: '마감 후 카운터. 관철이 다 닦은 트레이를 처음부터 다시 닦는다. {name이} 다가가자 손이 느려진다.' } ] },
    { s: 'gwancheol', t: '할 얘기 있는 거 알아요. 저도 있어요. 근데 서운한 채로 하면 말이 틀어지잖아요.', f: 'neutral', when: 'strain>=3', vary: [
      { t: '오늘은 먼저 쉬어요, 남은 건 제가 할게요. …피하는 거 맞아요. 아직 좀 그래서요.' } ] },
    { s: 'gwancheol', t: '아들한테 먼저 말하고 싶은 게 있어요. 하고 나면 바로 얘기해 줄게요. 같이 출근하는 날에요.', f: 'shy', when: 'strain<3,!seen:gwancheol_pre', vary: [
      { t: '아들한테 보낼 말을 어제도 썼다 지웠어요. 보내고 나면 제일 먼저 말해 줄게요. 출근길에요.' } ] },
    { s: 'gwancheol', t: '아들은 아빠라 하고 손님은 아저씨라 하고. 틀린 말은 아닌데, {name} 씨한테도 그런가 해서요.', f: 'neutral', when: 'strain<3,seen:gwancheol_pre,!flag:gc_val', vary: [
      { t: '오늘 손님이 저보고 아버님이래요. 네, 하고 대답은 했는데 그게 종일 걸리네요.' } ] },
    { s: 'gwancheol', t: '제 얘기를 하면 듣는 사람이 무거울까 봐서요. 그래서 맨날 밥 얘기만 해요.', f: 'neutral', when: 'strain<3,seen:gwancheol_pre,flag:gc_val,trust<16', vary: [
      { t: '하려던 말이 있었는데 또 밥은 먹었냐고 물을 뻔했어요. 제 얘기는 왜 이렇게 어렵죠.' } ] },
    { s: 'gwancheol', t: '저 혼자 너무 앞서 나갔나 싶어서요. {name} 씨는 그냥 밥 먹는 사이인데, 저만 떨고 있나 하고.', f: 'shy', when: 'strain<3,seen:gwancheol_pre,flag:gc_val,trust>=16,heart<10', vary: [
      { t: '아까 눈 마주쳤을 때요. 저만 놀란 거면 좀 창피해서, 아무 말도 못 하고 닦기만 했어요.' } ] },
    { s: 'gwancheol', t: '스케줄표를 자꾸 봐요. {name} 씨랑 같은 칸인 날이 며칠 안 되더라고요.', f: 'shy', when: 'strain<3,seen:gwancheol_pre,flag:gc_val,trust>=16,heart>=10', vary: [
      { t: '다음 주 스케줄도 봤어요. 같은 칸이 하루 있네요. 하루가 뭐예요, 하루가.' } ] },
    { c: [
      { t: '아버지 아니고, 관철 씨요.', aff: 4, ax: { heart: 3, trust: 1 }, flag: 'gc_val', when: 'strain<3,seen:gwancheol_pre,!flag:gc_val', then: [
        { s: 'gwancheol', t: '…관철 씨요.', f: 'surprised' },
        { n: '관철이 앞치마에서 명찰을 떼어 들여다본다. 제 이름인데 남의 것 보듯 본다.' },
        { s: 'gwancheol', t: '그렇게 불리는 게 이렇게 좋을 일인가. 한 번만 더 해 줄래요?', f: 'shy' } ] },
      { t: '다음 출근은 저랑 같이 해요.', aff: 4, ax: { heart: 3, close: 1 }, promise: { id: 'gc_morning', keep: 'pick:gwancheol', days: 6, memo: '관철과 같이 출근하기' }, then: [
        { s: 'gwancheol', t: '출근을요? 그럼 그날은 계란을 세 개, 아니, 네 개 삶을게요.', f: 'surprised', vary: [
          { t: '그 말, 이번엔 제가 먼저 하려고 했는데. 또 늦었네요.', f: 'shy' } ] },
        { s: 'gwancheol', t: '약속이에요. 스케줄표에 표시해 놔요.', f: 'shy' } ] },
      { t: '(옆에 앉는다) 천천히 말해요.', aff: 4, ax: { trust: 2, close: 2, strain: -3 }, then: [
        { n: '{name이} 옆에 앉는다. 관철이 의자를 반 뼘 당겨 온다.' },
        { s: 'gwancheol', t: '할 말을 다 못 해도 옆에 있으니까 좀 낫네요. 저 이렇게 쉬운 사람이에요.', f: 'smile', vary: [
          { t: '저 어릴 때 꿈이 급식 아저씨였어요. …그냥요. 제 얘기도 하나는 하고 싶어서요.', f: 'shy' },
          { t: '걔 오고 첫 소풍 때, 김밥이 다 터져서 단무지만 싸 보냈어요. 아직도 그 얘기를 해요.' } ] } ] },
    ] },
    { s: 'gwancheol', t: '불은 제가 끌게요. 같이 나가요.', f: 'smile', vary: [
      { t: '가요. 역까지는 같은 길이잖아요.' },
      { t: '오늘은 여기까지요. 가요, 배고프죠.' } ] },
  ] },

  // 아들에게 먼저 말한 아침. 답장은 "아빠, 이름 맞혀 볼까?"
  { id: 'gwancheol_pre', slot: 'before', when: 'ago:gwancheol9>=2', once: true, loc: 'crewroom', place: '출근 전 크루룸', nodes: [
    { n: '출근 전 크루룸. 관철이 사물함 앞에 서 있다. 휴대폰을 두 손으로 쥐었고, 앞치마는 아직 걸려 있다.' },
    { s: 'gwancheol', t: '아, 왔어요? 밥은… 아니다. 오늘은 그 말이 먼저가 아니네요.', f: 'flustered', alt: [
      { when: 'kept:gc_morning', t: '같이 출근하자더니 진짜 왔네요. 밥은… 아니다. 오늘은 그 말이 먼저가 아니에요.' } ] },
    { s: 'gwancheol', t: '어젯밤에 말했어요. 아들한테.', f: 'neutral' },
    { n: '관철이 화면을 켰다 끈다. 다시 켠다.' },
    { s: 'gwancheol', t: '얼굴 보고는 입이 안 떨어져서 문자로요. "아빠가 요즘 밥을 같이 먹는 사람이 있는데"까지 썼어요.', f: 'neutral' },
    { s: 'gwancheol', t: '그다음 말을 못 하고 있는데 걔가 먼저 답장을 했어요.', f: 'neutral' },
    { n: '화면이 이쪽으로 돌아온다. 아들의 메시지다. "아빠, 이름 맞혀 볼까?"' },
    { n: '그 아래 한 줄이 더 있다. 첫 글자가 맞다. 관철이 웃는다. 웃다가 손등으로 눈을 누른다.' },
    { s: 'gwancheol', t: '…걔는 다 알고 있었나 봐요. 십이 년을, 제가 말할 때까지 기다린 거예요.', f: 'tears' },
    { s: 'gwancheol', t: '"책임지고 먹인다던 분" 맞냐고 묻더라고요. 맞다고 했어요.', f: 'shy', if: 'gc_son' },
    { s: 'gwancheol', t: '옛날 일은 아직이에요. 그건 순서가 하나 더 있어서요. 오늘은 여기까지요.', f: 'neutral' },
    { c: [
      { t: '축하해요. 진짜로요.', aff: 2, ax: { close: 1, heart: 1 }, then: [
        { s: 'gwancheol', t: '축하받을 일인가요, 이게? …네. 받을게요.', f: 'shy' } ] },
      { t: '수고했어요. 무서웠을 텐데.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'gwancheol', t: '무서웠어요. 보내기 누르고 폰을 냉장고에 넣었어요. 왜 거기 넣었는지 모르겠어요.', f: 'smile' } ] },
    ] },
    { n: '관철이 앞치마를 맨다. 끈을 두 번 만에 묶는다. 평소엔 한 번이다.' },
    { s: 'gwancheol', t: '자, 출근해요. 대답은 제가 들으러 갈게요. 정류장으로요.', f: 'smile', alt: [
      { when: 'flag:gc_said', t: '자, 출근해요. 정해 놨다는 대답은 제가 들으러 갈게요. 정류장으로요.' } ] },
  ] },

  // 답: 버스 정류장. 다리 위에서 남겨 둔 "복사". 길을 고르는 선택지가 마지막이고, 받기·보류·거절·친구판의 마무리는 모두 그 then 안에 있다.
  // gc_said: 다리 위에서 "제 대답은 벌써 정했어요" 라고 한 사람. gc_miss2: 시계방에서 "아버지 같은 분" 이라고 한 사람.
  { id: 'gwancheol_ans', slot: 'after', gate: 'ans', loc: 'street', place: '버스 정류장', nodes: [
    { n: '마감 후 버스 정류장. 관철이 의자 끝에 앉아 있다. 전광판에 "곧 도착"이 떠 있다.', alt: [
      { when: 'partner=other', n: '마감 후 버스 정류장. 관철이 의자 끝에 앉아 있다. 옆자리에 가방을 두지 않고 비워 둔다.' },
      { when: 'route=held', n: '마감 후 버스 정류장. 관철의 옆자리에 손수건이 펴져 있다. 누가 앉을 자리를 맡아 둔 모양이다.' } ] },
    { s: 'gwancheol', t: '대답 들으러 왔어요. 제가 들으러 간다고 했잖아요. 정류장으로요.', f: 'shy', alt: [
      { when: 'partner=other', t: '대답 들으러 온 건 아니에요. 그건 이미 들은 것 같아서요.', f: 'smile' },
      { when: 'route=held', t: '천천히 와도 됐는데. 이쪽 자리가 바람이 덜 와요. 며칠 앉아 보고 알았어요.', f: 'smile' },
      { when: 'flag:gc_said', t: '벌써 정해 놨다는 대답이요. 그거 들으러 왔어요. 며칠을 귀에 달고 다녔어요.' } ] },
    { n: '버스가 선다. 문이 열린다. 관철은 일어나지 않는다. 기사가 잠깐 기다리다 문을 닫는다.' },
    { n: '가랑비가 그친 정류장 바닥에 가로등 불빛이 번져 있다.' },
    { s: 'gwancheol', t: '먼저 가시라고 해요. 오늘은 버스보다 급한 게 있어서요.', f: 'smile', alt: [
      { when: 'partner=other', t: '이건 그냥 보낸 거예요. 버릇이 돼서요.' } ] },
    { s: 'gwancheol', t: '아들이 그러더라고요. 아빠는 대답 듣는 날까지 버스비 아끼겠다고.', f: 'smile', alt: [
      { when: 'partner=other', t: '{partner이} 좋은 사람인 거 알아요. 저도 아는 사람이잖아요.', f: 'neutral' },
      { when: 'flag:gc_said,route=none', t: '근데 어느 쪽으로 정했는지를 안 물어봤더라고요. 집에 가서야 알았어요. 그래서 못 잤어요.', f: 'shy' } ] },
    { s: 'gwancheol', t: '아버지 같은 사람한테 할 대답만 아니면 좋겠다고, 오면서 생각했어요.', f: 'neutral', when: 'flag:gc_miss2,partner=none,route=none' },
    { s: 'gwancheol', t: '어떤 대답이든 웃자고 정해 왔어요. 거울 보고 연습도 했고요.', f: 'shy', alt: [
      { when: 'partner=other', t: '웃는 얼굴로 축하하려고 연습해 왔어요. 생각보다 잘 돼요.', f: 'smile' } ] },
    { s: 'gwancheol', t: '넷째 칸이요. 오늘은 버클을 세 번 만에 채웠어요. 손이 말을 안 듣더라고요.', f: 'shy', if: 'gc_strap', when: 'partner=none,route!=held' },
    { n: '관철이 새끼손가락을 내민다. 굵은 손가락 끝이 조금 떨린다.', alt: [
      { when: 'partner=other', n: '관철이 무릎 위에서 두 손을 맞잡는다. 손가락이 하나씩 펴졌다 접힌다.' },
      { when: 'flag:gc_pinky', n: '관철이 새끼손가락을 내민다. 다리 위에서 걸었던 그 손가락이다.' } ] },
    { s: 'gwancheol', t: '아들이랑은 약속할 때 이렇게 해요. 손가락 걸고, 도장 찍고, 복사까지.', f: 'shy', alt: [
      { when: 'partner=other,flag:gc_pinky', t: '그날 남겨 둔 복사는 안 해도 돼요. 괜찮아요.', f: 'neutral' },
      { when: 'partner=other', t: '다리 위에서 한 말은 안 무를게요. 그래도 대답은 안 해도 돼요. 괜찮아요.', f: 'neutral' },
      { when: 'flag:gc_pinky', t: '그날 복사는 남겨 뒀죠. 대답 듣는 날 한다고.' } ] },
    { c: [
      { t: '그 약속, 저도 하고 싶어요.', aff: 2, ax: { heart: 1, close: 1 }, when: 'partner=none', then: [
        { s: 'gwancheol', t: '다행이에요. 혼자 내밀고 있으면 민망하잖아요. 이거 은근 팔 아파요.', f: 'shy' } ] },
      { t: '미리 말 못 해서 미안해요.', aff: 1, ax: { trust: 1 }, when: 'partner=other', then: [
        { s: 'gwancheol', t: '미안해할 일 아니에요. 사람 마음에 순서표가 있는 것도 아니고요.', f: 'smile' } ] },
      { t: '(옆자리에 앉는다)', aff: 2, ax: { close: 2 }, then: [
        { n: '{name이} 옆에 앉는다. 관철이 가방을 반대쪽으로 옮긴다. 자리가 넓어진다.' },
        { s: 'gwancheol', t: '앉으니까 말이 더 안 나오네요. 서 있을 때 할걸 그랬어요.', f: 'shy', alt: [
          { when: 'partner=other', t: '앉아 줘서 고마워요. 이 얘기는 서서 하면 좀 쓸쓸하잖아요.', f: 'smile' } ] } ] },
    ] },
    { s: 'gwancheol', t: '회식 때 제 옆자리 앉아 준 거요. 그날은 제 접시에도 고기가 있었어요. 고맙다는 말을 못 했네요.', f: 'smile', if: 'hoesik_sat_gwancheol', when: 'route!=held' },
    { s: 'gwancheol', t: '보온병에 유자차 타 왔어요. {name} 씨가 준 거요. 아끼다가 오늘 땄어요.', f: 'shy', if: 'gift_fav_gwancheol', when: 'route!=held' },
    { s: 'gwancheol', t: '대답이 뭐든 저는 내일도 도시락 싸요. 그건 정해 놨어요.', f: 'neutral', alt: [
      { when: 'flag:gc_miss3', t: '대답이 뭐든 저는 내일도 도시락 싸요. 값 낸다는 말만 하지 마요. 그거면 돼요.' } ] },
    { n: '관철이 입을 다문다. 엄지로 시계 유리만 문지른다. 닦을 것도 없는 유리다.' },
    { s: 'gwancheol', t: '{name} 씨 차례예요. 천천히 해요. 버스는 또 와요.', f: 'shy', alt: [
      { when: 'partner=other', t: '할 말 있으면 해요. 없어도 괜찮아요. 버스는 또 와요.', f: 'smile' } ] },
    { c: [
      { t: '(엄지 도장에 복사까지 찍는다)', aff: 4, ax: { heart: 3, close: 1 }, when: 'partner=none', route: 'dating', then: [
        { n: '새끼손가락이 걸리고, 엄지가 맞닿고, 손바닥이 한 번 미끄러진다. 복사가 끝나도 손이 안 풀린다.' },
        { s: 'gwancheol', t: '다 했어요. …이제 무르기 없어요.', f: 'shy' },
        { s: 'gwancheol', t: '정해 놨다는 게 이거였어요? 그럼 그날 다리에서 더 좋아할걸. 아깝다.', f: 'happy', when: 'flag:gc_said' },
        { n: '버스가 들어온다. 관철이 일어난다. 손은 그대로라 {name}도 같이 일어난다.' },
        { s: 'gwancheol', t: '타요. 이제 보낼 핑계가 없네요.', f: 'happy' },
        { n: '창에 비친 관철이 웃고 있다. 거울 앞에서 연습했다던 얼굴은 아니다.' } ] },
      { t: '조금만 더 기다려 줄래요?', aff: 2, ax: { trust: 2 }, when: 'partner=none,route=none', route: 'held', then: [
        { s: 'gwancheol', t: '저 느린 거 알잖아요. 저도 기다릴 줄 알아요.', f: 'smile' },
        { n: '관철이 내밀었던 손가락을 접어 무릎 위에 내려놓는다.' },
        { s: 'gwancheol', t: '내일도 밥은 먹었냐고 물을 거예요. 그건 재촉 아니고 그냥 밥이에요.', f: 'smile' },
        { n: '버스가 선다. 관철이 닫히려는 문을 한 손으로 잡아 준다.' },
        { s: 'gwancheol', t: '먼저 타요. 저는 다음 거 탈게요. 조금만 앉아 있다가요.', f: 'smile' } ] },
      { t: '관철 씨랑은 밥 친구로 있고 싶어요.', aff: 1, ax: { trust: 1 }, route: 'friend', then: [
        { n: '관철이 고개를 끄덕인다. 한 번, 조금 있다가 한 번 더.', when: 'partner=none' },
        { s: 'gwancheol', t: '…알았어요. 말해 줘서 고마워요. 돌려 말했으면 저 계속 앉아 있었을 거예요.', f: 'smile', when: 'partner=none' },
        { s: 'gwancheol', t: '밥은 계속 같이 먹어요. 그건 진짜로요.', f: 'neutral', when: 'partner=none' },
        { n: '버스가 들어온다. 관철이 교통카드를 꺼내다 한 번 떨어뜨린다.', when: 'partner=none' },
        { s: 'gwancheol', t: '저 이건 탈게요. 내일 봐요. 저녁 꼭 먹고요.', f: 'smile', when: 'partner=none' },
        { n: '창가에 앉은 관철이 손을 흔든다. 버스가 모퉁이를 돌 때까지 흔든다.', when: 'partner=none' },
        { n: '맞잡고 있던 두 손이 풀린다. 관철이 무릎을 한 번 툭 친다.', when: 'partner=other' },
        { s: 'gwancheol', t: '네. 그럼 밥 친구로 오래 가요. 그건 제가 잘해요.', f: 'smile', when: 'partner=other' },
        { s: 'gwancheol', t: '{partner}한테 잘해 줘요. 아, 이건 제가 할 말이 아닌가요.', f: 'neutral', when: 'partner=other' },
        { n: '버스가 들어온다. 관철이 시곗줄 버클을 풀었다가 다시 채우고 일어난다.', when: 'partner=other' },
        { s: 'gwancheol', t: '오늘은 저 먼저 갈게요. …축하해요. 그 말 하러 와 놓고 제일 늦게 했네요.', f: 'smile', when: 'partner=other' } ] },
    ] },
  ] },

  // 사귄 첫 주말: 한강 돗자리와 도시락. 처음으로 자기 몫을 먼저 집는다.
  { id: 'gwancheol_rd1', slot: 'weekend', when: 'route=dating', once: true, loc: 'park', place: '한강 공원', nodes: [
    { n: '쉬는 날 낮, 한강 공원. 관철이 돗자리 네 귀퉁이에 신발을 하나씩 올려 둔다. 바람이 세다.', alt: [
      { when: 'season=winter', n: '쉬는 날 낮, 한강 공원. 볕 드는 자리에 돗자리, 무릎 담요 두 장. 관철이 귀퉁이마다 신발을 올린다. 바람이 세다.' } ] },
    { s: 'gwancheol', t: '좀 작죠. 아들 운동회 때 쓰던 돗자리예요. 그때도 둘이 앉았어요.', f: 'smile' },
    { n: '보자기를 풀자 도시락통이 세 단으로 나온다. 김밥, 계란말이, 진미채, 방울토마토.' },
    { s: 'gwancheol', t: '많죠. 싸다 보니까 손이 안 멈추더라고요. 어제부터 들떠서요.', f: 'shy' },
    { n: '관철이 물티슈를 먼저 내밀고, 젓가락 두 벌 가운데 새것을 건넨다.' },
    { s: 'gwancheol', t: '미리 말하는데, 이건 값 안 받아요. 낸다고 하면 저 이번엔 진짜 서운해요.', f: 'neutral', when: 'flag:gc_miss3' },
    { s: 'gwancheol', t: '토마토는 뒷문 거예요. 첫 줄은 {name} 씨 줬고, 이건 둘째 줄이요.', f: 'smile', if: 'gc_tomato' },
    { c: [
      { t: '반찬 이름 다 알려 줘요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'gwancheol', t: '다요? 이건 진미채, 이건 계란말이… 그건 알죠.', f: 'smile' },
        { s: 'gwancheol', t: '이건 이름이 없어요. 냉장고에 남은 걸로 만든 거예요. 아들은 "아빠 반찬"이라고 불러요.', f: 'smile' } ] },
      { t: '사진부터 같이 찍어요.', aff: 2, ax: { heart: 2 }, then: [
        { n: '관철이 폰을 높이 든다. 팔이 길어서 둘이 다 들어간다.' },
        { s: 'gwancheol', t: '하나, 둘… 잠깐만요, 눈 감았어요. 제가요.', f: 'flustered' } ] },
      { t: '관철 씨 먼저 드세요.', aff: 2, ax: { trust: 1, close: 1 }, then: [
        { s: 'gwancheol', t: '저 먼저요?', f: 'surprised' },
        { s: 'gwancheol', t: '그 말을 오늘 두 번째 들어요.', f: 'smile' } ] },
    ] },
    { n: '관철이 젓가락을 든다. 잠깐 망설이다가 김밥 꽁다리를 자기 입에 먼저 넣는다.' },
    { s: 'gwancheol', t: '먼저 먹으래서요. 아들이. 아빠는 먼저 먹는 연습부터 하래요.', f: 'shy' },
    { s: 'gwancheol', t: '저녁 챙겨 먹겠다던 약속, 이제 점심까지 지키네요.', f: 'smile', if: 'gc_eat' },
    { n: '관철의 사진첩이 빠르게 찬다. 도시락, 강물, 돗자리 귀퉁이의 신발, 그리고 {name}.' },
    { s: 'gwancheol', t: '너무 많이 찍었나 봐요. 지우려고 보니까 지울 게 없어요.', f: 'shy' },
    { s: 'gwancheol', t: '약속 때 제가 낸 날 있었죠. 오늘은 도시락이라 계산서가 없어서 좋네요.', f: 'smile', when: 'flag:treated_by_gwancheol' },
    { c: [
      { t: '그 사진, 배경 화면 해도 돼요?', aff: 2, ax: { heart: 2 }, then: [
        { s: 'gwancheol', t: '제 얼굴 나온 걸로요? …그럼 저도 할게요. 공평하게요.', f: 'shy' } ] },
      { t: '다음엔 제가 도시락 싸 올게요.', aff: 2, ax: { close: 1, trust: 1 }, promise: { id: 'gc_lunch', keep: 'weekend:gwancheol', days: 14, memo: '관철에게 도시락 싸 가기' }, then: [
        { s: 'gwancheol', t: '{name} 씨가요? 계란말이 할 줄 알아요?', f: 'surprised' },
        { s: 'gwancheol', t: '못해도 돼요. 탄 것도 다 먹을게요. 약속이에요.', f: 'smile' } ] },
    ] },
    { n: '바람에 돗자리 한쪽이 들린다. 관철이 손을 뻗어 누르다가, {name}의 손등까지 같이 누른다.' },
    { s: 'gwancheol', t: '아, 미안해요. 돗자리 누른다는 게.', f: 'flustered' },
    { n: '관철은 손을 치우지 않는다. 돗자리는 이미 가라앉았다.' },
    { s: 'gwancheol', t: '…날아갈까 봐서요. 조금만 이러고 있어요.', f: 'shy' },
  ] },

  // 출근 전 숨김: 사물함 앞에 쌓인 물병·토시·핸드크림. 광식이 "편애" 라고 짚는다.
  { id: 'gwancheol_rd2', slot: 'before', when: 'route=dating,since>=3', once: true, cast: ['gwancheol', 'gwangsik'], loc: 'crewroom', place: '출근 전 크루룸', nodes: [
    { n: '출근 전 크루룸. {name}의 사물함 앞에 물병이 놓여 있다. 뚜껑에 포스트잇. "물 자주 마셔요."', alt: [
      { when: 'season=summer', n: '출근 전 크루룸. {name}의 사물함 앞에 물병이 놓여 있다. 뚜껑에 포스트잇. "오늘 덥대요."' } ] },
    { n: '의자 위에는 접힌 토시, 그 옆에 핸드크림. 관철이 문 옆에서 앞치마를 매며 딴청을 피운다.' },
    { s: 'gwancheol', t: '아, 그거요? 남는 거예요. 집에 많아서요.', f: 'smile' },
    { n: '광식이 들어온다. 자기 사물함 앞을 본다. 아무것도 없다. {name}의 사물함 앞을 본다.' },
    { s: 'gwangsik', t: '관철 씨. 그거 편애야.', f: 'neutral' },
    { s: 'gwancheol', t: '펴, 편애는요. 그냥 남아서….', f: 'flustered' },
    { s: 'gwangsik', t: '물병이 남았어? 핸드크림도? 토시도? 관철 씨네 집 창고야?', f: 'neutral' },
    { c: [
      { t: '(모른 척 물병을 챙긴다)', aff: 2, ax: { close: 1, heart: 1 }, then: [
        { n: '{name이} 물병을 가방에 넣는다. 관철의 귀가 빨개진다.' },
        { s: 'gwangsik', t: '…받는 쪽도 공범이네.', f: 'smile' } ] },
      { t: '광식 씨 말이 맞아요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'gwancheol', t: '{name} 씨까지요?', f: 'surprised' },
        { s: 'gwangsik', t: '봐. 증인도 있어.', f: 'smile' } ] },
    ] },
    { n: '관철이 허둥지둥 정수기로 간다. 종이컵에 물을 따라 광식에게 내민다.' },
    { s: 'gwancheol', t: '광식 씨도 드세요. 물은 다들 자주 마셔야 돼요. 진짜로요.', f: 'flustered', alt: [
      { when: 'season=summer', t: '광식 씨도 드세요. 오늘 덥대요. 진짜로요.' } ] },
    { s: 'gwangsik', t: '…이제 와서.', f: 'neutral' },
    { n: '광식이 컵을 받는다. 한 번에 비운다.' },
    { s: 'gwangsik', t: '편애는 좋은데 근무 중엔 하지 마. 정태 눈이 매서워.', f: 'neutral' },
    { s: 'gwancheol', t: '근무 중엔 안 해요. 그래서 지금 다 한 거예요.', f: 'shy' },
    { s: 'gwancheol', t: '핸드크림은 알아서 바른다고 했죠. 그래서 놓기만 했어요. 놓는 건 괜찮잖아요.', f: 'shy', when: 'flag:gc_miss4' },
    { s: 'gwancheol', t: '지금의 저만 알면 된다고 해 줬잖아요. 그 사람한테 물 한 병은 너무 적어요.', f: 'shy', if: 'gc_safe' },
    { s: 'gwancheol', t: '비 오던 날 다들 젖어서 들어왔잖아요. 그날부터 사물함에 수건을 두 장씩 둬요.', f: 'neutral', if: 'inc_rain' },
    { c: [
      { t: '근무 중엔 저도 모른 척할게요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'gwancheol', t: '네, 근무 중엔 남이에요. 남인데… 물은 마셔요.', f: 'smile' } ] },
      { t: '내일은 광식 씨 것도 챙겨 줘요.', aff: 2, ax: { close: 1, trust: 1 }, axTo: { gwangsik: { close: 1 } }, then: [
        { s: 'gwancheol', t: '광식 씨 것도요?', f: 'surprised' },
        { s: 'gwangsik', t: '필요 없어. …토시는 받을게.', f: 'shy' } ] },
    ] },
    { n: '브리핑 오 분 전. 관철이 모자를 쓰자 얼굴이 근무 얼굴로 바뀐다.' },
    { s: 'gwancheol', t: '자, 지금부터 동료예요. 오늘 튀김기 쪽은 제가 볼게요.', f: 'work' },
  ] },

  // 첫 포옹: 줄 게 하나도 없는 밤. 늘 둘 사이에 있던 반찬통이 없다.
  { id: 'gwancheol_rd6', slot: 'after', once: true, when: 'route=dating,any(seen:gwancheol_rd1,since>=10),since>=5,!tense', loc: 'street', place: '관철네 빌라 앞', nodes: [
    { n: '마감 후, 관철네 빌라 앞. 오늘은 {name이} 바래다주는 쪽이다. 관철이 현관 앞에서 걸음을 멈춘다.' },
    { s: 'gwancheol', t: '맨날 바래다주기만 했잖아요. 제가 들어가는 쪽이 되니까 이상하네요.', f: 'smile' },
    { n: '관철이 버릇처럼 가방에 손을 넣는다. 반찬통도, 파스도, 삶은 계란도 없다. 손이 빈 채로 나온다.' },
    { s: 'gwancheol', t: '어, 오늘은 줄 게 없네요. 아침에 다 나눠 주고 왔나 봐요.', f: 'flustered' },
    { c: [
      { t: '아무것도 안 줘도 돼요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'gwancheol', t: '그래요? …그럼 손을 어디다 두죠, 저는.', f: 'shy' } ] },
      { t: '(가방 지퍼를 대신 닫아 준다)', aff: 2, ax: { close: 2 }, then: [
        { n: '지퍼가 끝까지 올라간다. 관철의 두 손이 갈 데 없이 남는다.' },
        { s: 'gwancheol', t: '이러면 진짜 빈손인데요.', f: 'shy' } ] },
    ] },
    { n: '관철이 가방을 등 뒤로 돌린다. 난간을 잡았다가 놓는다.' },
    { s: 'gwancheol', t: '반찬통 건넬 때마다 속으로 생각한 게 있어요.', f: 'neutral' },
    { s: 'gwancheol', t: '통 말고, 그냥 한번 안아 보고 싶다고요. 근데 늘 통이 중간에 있었어요.', f: 'shy' },
    { n: '말해 놓고 제일 먼저 고개를 돌린 것도 관철이다. 귀가 빨갛다.' },
    { c: [
      { t: '저는 통 없는 지금이 좋은데요.', aff: 2, ax: { heart: 2 }, then: [
        { s: 'gwancheol', t: '그 말, 그래도 된다는 뜻이죠? 저 오래 쉬어서 이런 건 물어봐야 돼요.', f: 'flustered' },
        { n: '{name이} 고개를 끄덕인다. 관철도 따라 끄덕인다.' } ] },
      { t: '(한 걸음 다가가 팔을 벌린다)', aff: 2, ax: { heart: 2 }, then: [
        { n: '관철이 벌어진 팔을 본다. 제 뒤를 한 번 돌아본다. 아무도 없다.' },
        { s: 'gwancheol', t: '저 맞죠? …네. 갈게요.', f: 'flustered' } ] },
    ] },
    { n: '관철의 손이 시곗줄로 간다. 버클을 만지다가 그대로 둔다.' },
    { s: 'gwancheol', t: '예전엔 이걸 꼭 풀어 놓고 사람들 앞에 섰거든요. 오늘은 차고 있을래요.', f: 'neutral' },
    { n: '큰 팔이 천천히 등을 감싼다. 힘은 거의 안 들어가 있다. 턱이 어깨에 조심스럽게 닿는다.' },
    { n: '관철의 손이 등을 토닥인다. 두어 번 토닥이다가 뚝 멈춘다.' },
    { s: 'gwancheol', t: '방금 토닥인 건 취소요. 그건 아들 잠 안 온다고 할 때 하던 거라.', f: 'flustered', alt: [
      { when: 'flag:gc_miss2', t: '방금 토닥인 건 취소요. 이러다 또 아버지 같다고 하면, 저 진짜 서운해요.' } ] },
    { n: '그다음엔 아무 말이 없다. 골목 끝으로 오토바이가 한 대 지나가고, 다시 조용해진다.' },
    { n: '현관 센서등이 꺼진다. 둘 다 안 움직여서 그렇다.' },
    { s: 'gwancheol', t: '안아 주는 건 많이 해 봤는데요. 이렇게 안겨 있는 건 어떻게 하는 거예요? 이러면 돼요?', f: 'shy' },
    { n: '위층 창문이 드르륵 열린다. 관철이 한 박자 늦게 팔을 푼다. 불이 다시 켜진다.' },
    { n: '관철의 앞머리 한쪽이 납작하게 눌려 있다. 본인만 모른다.' },
    { s: 'gwancheol', t: '밥은 먹었어요? …아, 아까 같이 먹었죠.', f: 'flustered' },
    { s: 'gwancheol', t: '먼저 가요. 모퉁이 도는 것까지만 보고 들어갈게요. 그건 봐야 잠이 와요.', f: 'smile' },
  ], bonus: [
    { n: '모퉁이를 도는데 폰이 울린다. 관철이다. "위층 할머니가 센서등 고장 났냐고 물어보세요."' },
    { n: '한 통이 더 온다. "멀쩡하다고 했어요. 내일 또 꺼질 것 같다고는 말 못 했고요."' },
  ] },

  // 갈등: 아들 이삿짐에 대타까지. 그릴 앞에서 휘청하고도 "괜찮아요" 만 되풀이하고, 결국 대타를 간다. 안 풀린 채로 끝난다.
  { id: 'gwancheol_rd3', slot: 'after', gate: 'conflict', when: 'route=dating,seen:gwancheol_rd2', once: true, loc: 'grill', place: '그릴 앞', nodes: [
    { n: '마감 후 그릴 앞. 관철이 철판을 긁다가 손을 짚는다. 무릎이 한 번 꺾였다 펴진다.' },
    { s: 'gwancheol', t: '괜찮아요. 바닥이 미끄러워서요.', f: 'smile' },
    { n: '바닥은 마른 지 오래다. 관철의 눈 밑이 검다. 벽에 붙은 스케줄표에 "임관철(대타)"가 새로 적혀 있다.' },
    { s: 'gwancheol', t: '아들이 어제 이사했어요. 짐이 생각보다 많더라고요. 냉장고는 둘이 들었어요.', f: 'neutral' },
    { s: 'gwancheol', t: '그러고 오늘 근무, 이따 대타까지요. 정태 매니저가 사람이 없대서요. 제가 한다고 했어요.', f: 'neutral' },
    { s: 'gwancheol', t: '괜찮아요. 젊을 땐 이틀도 안 잤어요.', f: 'smile' },
    { c: [
      { t: '지금 집에 가요. 당장요.', aff: 2, ax: { trust: 2, strain: 1 }, then: [
        { s: 'gwancheol', t: '그럼 대타는요. 사람이 없다는데요….', f: 'surprised' },
        { s: 'gwancheol', t: '{name} 씨 그런 얼굴도 하네요. 좀 무서워요.', f: 'neutral' } ] },
      { t: '대타는 제가 설게요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'gwancheol', t: '안 돼요. {name} 씨도 오늘 종일 서 있었잖아요.', f: 'surprised' },
        { s: 'gwancheol', t: '제가 쉬자고 남을 굴리면 그게 무슨 소용이에요.', f: 'neutral' } ] },
      { t: '아드님한테 지금 전화해요.', aff: 2, ax: { trust: 1, heart: 1 }, then: [
        { s: 'gwancheol', t: '아들한테요?', f: 'surprised' },
        { s: 'gwancheol', t: '하지 마요. 걔가 알면 화낼 거예요. 그러니까 말을 안 했죠.', f: 'neutral' } ] },
    ] },
    { s: 'gwancheol', t: '괜찮아요. 진짜로요.', f: 'neutral' },
    { n: '관철이 웃는다. 웃는 얼굴인데 철솔을 쥔 손이 떨린다. 손목시계가 철판에 부딪혀 딸깍거린다.' },
    { s: 'gwancheol', t: '저번에 누가 갑자기 빠졌을 때도 다들 버텼잖아요. 저 하나 버티는 건 일도 아니에요.', f: 'neutral', if: 'inc_absent' },
    { s: 'gwancheol', t: '팔 데었을 때 {name} 씨가 봐 줬죠. 그때도 괜찮다고 했는데, 사실 안 괜찮았어요.', f: 'neutral', if: 'gc_care' },
    { n: '관철이 철솔을 내려놓는다. 대답 대신 앞치마 끈을 만지작거린다.' },
    { s: 'gwancheol', t: '저는 남 쉬게 하는 건 잘해요. 제가 쉬는 건 어떻게 하는지 몰라요.', f: 'neutral' },
    { s: 'gwancheol', t: '{name} 씨한테까지 걱정 끼치는 거, 그게 제일 싫어서 말 안 했어요.', f: 'neutral' },
    { c: [
      { t: '걱정하는 것도 제 몫이에요.', aff: 2, ax: { heart: 2, strain: 1 }, then: [
        { s: 'gwancheol', t: '몫이요?', f: 'surprised' },
        { s: 'gwancheol', t: '아니에요. 제 건 제가 들어야죠. 늘 그랬어요.', f: 'neutral' } ] },
      { t: '말 안 한 게 더 서운해요.', aff: 1, ax: { trust: 1, strain: 2 }, then: [
        { n: '관철이 고개를 든다. 뭐라고 하려다 다시 철판을 본다.' },
        { s: 'gwancheol', t: '서운하게 하려던 건 아닌데요. …지금은 뭐라고 해야 될지 모르겠어요.', f: 'neutral' } ] },
    ] },
    { n: '관철의 폰이 울린다. 정태 매니저다. 관철이 앞치마에 손을 닦고 받는다.' },
    { s: 'gwancheol', t: '네, 매니저님. 네. …아니요, 괜찮습니다. 갑니다.', f: 'work' },
    { s: 'gwancheol', t: '한다고 한 거라서요. 먼저 들어가요. 저 때문에 서 있지 말고요.', f: 'neutral' },
    { n: '관철이 철솔을 다시 집는다. {name이} 문을 나설 때까지 돌아보지 않는다. 밥은 먹었냐는 말도 없다.' },
  ], bonus: [
    { n: '역 앞에서 폰이 울린다. 관철이다. "도착하면 한 줄만 보내 줘요. 화난 채로 보내도 돼요."' },
    { n: '대타 시작 오 분 전에 보낸 문자다.' },
  ] },

  // 서먹한 출근: 왜 서먹한지는 말하지 않는다. 늘 묻던 밥 얘기가 없다. 사귀기 전(빗나간 말로 서운한 날)에도, 다툰 뒤에도 나온다.
  { id: 'gwancheol_ts', slot: 'before', gapDays: 1, when: 'any(tense,strain>=2)', loc: 'crewroom', place: '출근 전 크루룸', nodes: [
    { n: '출근 전 크루룸. 관철이 물을 두 컵 따른다. 한 컵을 탁자 이쪽 끝에 놓고, 자기는 저쪽 끝에 가서 선다.', vary: [
      { n: '출근 전 크루룸. 탁자에 삶은 계란이 하나 놓여 있다. 관철은 사물함을 보고 서서 앞치마를 맨다.' },
      { n: '출근 전 크루룸. 관철이 모자를 썼다가 벗고 다시 쓴다. 누가 들어왔는지 보고도 한 박자 늦게 고개를 숙인다.' } ] },
    { s: 'gwancheol', t: '왔어요? 오늘 손님 많대요.', f: 'neutral', vary: [
      { t: '아, 왔어요. 앞치마는 걸이에 있어요.' },
      { t: '왔어요. 저 먼저 나가려던 참인데.' } ] },
    { n: '밥은 먹었냐고 묻지 않는다. 늘 제일 먼저 하던 말이다.', vary: [
      { n: '밥 얘기가 나올 자리에서 관철이 입을 한 번 열었다 닫는다.' },
      { n: '관철이 뭔가 물으려다 만다. 대신 정수기 필터를 들여다본다.' } ] },
    { c: [
      { t: '관철 씨, 밥은 먹었어요?', aff: 1, ax: { close: 1, strain: -1 }, then: [
        { s: 'gwancheol', t: '그거 제가 묻는 건데요.', f: 'surprised' },
        { s: 'gwancheol', t: '안 먹었어요. 입맛이 없더라고요. …이따 뭐라도 같이 먹든가요.', f: 'neutral', vary: [
          { t: '반만요. 반은 남겨 놨어요. 이따 배고프면 먹어요. 배 안 고프면 말고요.' } ] } ] },
      { t: '저 때문에 서운한 거 있죠.', aff: 1, ax: { trust: 1, strain: -1 }, then: [
        { s: 'gwancheol', t: '있어요. 근데 출근길에 할 얘기는 아니라서요. 나중에 할게요.', f: 'neutral', vary: [
          { t: '있었는데, 그렇게 물어보니까 반은 까먹었어요. 나머지 반은 좀 더 있어야 돼요.' } ] } ] },
      { t: '(말없이 앞치마를 맨다)', aff: 0, then: [
        { n: '둘이 나란히 끈을 묶는다. 관철의 리본이 오늘은 한쪽으로 기울어 있다.' } ] },
    ] },
    { s: 'gwancheol', t: '가요. 바닥 젖어 있으니까 조심하고요.', f: 'neutral', vary: [
      { t: '일해요, 그럼. …물은 마시고요.' },
      { t: '먼저 나갈게요. 천천히 나와요.' } ] },
  ] },

  // 화해: "기대는 법을 몰라요." 처음으로 자기 쉬는 날을 골라 달라고 한다.
  { id: 'gwancheol_rd4', slot: 'after', when: 'route=dating,tense,seen:gwancheol_rd3', once: true, loc: 'hall', place: '마감 후 홀', nodes: [
    { n: '마감 후 홀. 관철이 테이블 하나를 닦아 놓고 앉아 있다. 앞에 탁상 달력이 놓여 있다.' },
    { s: 'gwancheol', t: '그날 대타 서고 버스에서 잠들었어요. 깨 보니까 종점이더라고요.', f: 'neutral' },
    { s: 'gwancheol', t: '종점에 혼자 앉아 있는데 {name} 씨 그날 얼굴이 생각났어요. 미안해요. 그 말부터 할게요.', f: 'neutral' },
    { n: '관철이 고개를 숙인다. 모자를 벗은 머리에 새치가 몇 가닥 보인다.' },
    { s: 'gwancheol', t: '저 사실 기대는 법을 몰라요. 배워 본 적이 없어서요.', f: 'neutral' },
    { s: 'gwancheol', t: '아들 키울 땐 제가 기둥이어야 했고, 가게 다닐 땐 기댈 데가 없었고요.', f: 'neutral' },
    { n: '관철이 달력을 {name} 쪽으로 돌린다. 다음 달 칸이 근무 표시로 빼곡하다. 쉬는 날 칸만 비어 있다.' },
    { c: [
      { t: '기대는 건 연습하면 돼요.', aff: 2, ax: { trust: 2, strain: -2 }, then: [
        { s: 'gwancheol', t: '연습이요. 그럼 선생님 해 줘요.', f: 'smile' } ] },
      { t: '(관철의 어깨를 두드린다)', aff: 2, ax: { close: 1, heart: 1, strain: -2 }, then: [
        { n: '손이 어깨에 닿는다. 관철의 어깨가 천천히 내려간다. 그제야 숨을 길게 내쉰다.' },
        { s: 'gwancheol', t: '여기가 무거웠나 봐요. 몰랐어요.', f: 'shy' } ] },
    ] },
    { s: 'gwancheol', t: '그래서 이걸 가져왔어요. 제가 쉬는 날을 {name} 씨가 골라 줘요.', f: 'shy' },
    { s: 'gwancheol', t: '제가 고르면 또 아들 이삿짐 날이랑 겹치게 고를 거예요. 확실해요.', f: 'smile' },
    { s: 'gwancheol', t: '시곗줄도 {name} 씨가 골랐잖아요. 매일 차고 다녀요. 고른 게 틀린 적이 없어요.', f: 'shy', if: 'gc_strap' },
    { n: '관철이 볼펜 뚜껑을 열어 {name} 앞에 놓는다.' },
    { s: 'gwancheol', t: '도시락 싸 온다던 약속, 지켰죠. 탄 계란말이도 맛있었어요.', f: 'smile', when: 'kept:gc_lunch' },
    { s: 'gwancheol', t: '도시락 약속은 아직이죠. 괜찮아요. 쉬는 날에 같이 싸요.', f: 'smile', when: 'broken:gc_lunch' },
    { c: [
      { t: '토요일이요. 같이 쉬어요.', aff: 2, ax: { heart: 2, strain: -2 }, then: [
        { n: '관철이 볼펜으로 토요일에 동그라미를 친다. 두 번 친다.' },
        { s: 'gwancheol', t: '같이 쉬는 날이네요. 벌써 뭐 싸 갈지 생각했어요. 이러면 안 쉬는 건가요?', f: 'shy' } ] },
      { t: '월요일이요. 혼자 푹 자요.', aff: 2, ax: { trust: 2, strain: -2 }, then: [
        { s: 'gwancheol', t: '혼자요? …네. 혼자 쉬는 것도 배워야죠.', f: 'smile' },
        { s: 'gwancheol', t: '근데 저녁엔 전화해도 돼요? 잘 쉬었다고 보고하려고요.', f: 'shy' } ] },
    ] },
    { n: '달력에 동그라미가 하나 생긴다. 관철이 그 칸을 손가락으로 한 번 쓸어 본다.' },
    { s: 'gwancheol', t: '아들한테 그날 일 말했어요. 걔가 그러더라고요. 아빠도 사람이라고.', f: 'smile' },
    { s: 'gwancheol', t: '걔한테 그런 소리 들으니까 이상하게 안심되더라고요.', f: 'neutral' },
    { s: 'gwancheol', t: '이제 {name} 씨한테 좀 기댈게요. 무거우면 말해요. 진짜로요.', f: 'shy' },
  ], bonus: [
    { n: '불 끄기 전. 관철이 의자를 반 뼘 당겨 와 어깨를 기댄다. 반만.' },
    { s: 'gwancheol', t: '연습이에요. 반만 기댔어요. 안 무겁죠?', f: 'shy' },
    { n: '대답을 듣고 나서야 나머지 반이 마저 기대 온다.' },
  ] },

  // 위기 → 장기: 옛 가게 시절 사진이 돈다. 아들네 밥상에 셋이 앉고, 관철이 얼굴을 보고 직접 말한다. 답은 "알았어, 아빠. 밥은?"
  { id: 'gwancheol_rd5', slot: 'after', when: 'route=dating,since>=15,seen:gwancheol_rd4', once: true, loc: 'home', place: '아들네 집', nodes: [
    { n: '마감 후, 아들이 새로 이사한 집. 상 하나에 셋이 앉으니 무릎이 닿는다. 관철이 반찬통 뚜껑을 하나씩 연다.' },
    { n: '아들이 일어난다. "콜라 사 올게. 그분 콜라 드시지?" 대답도 안 듣고 신발을 꿴다.' },
    { s: 'gwancheol', t: '자리 피해 주는 거예요. 저 눈치는 누굴 닮았는지 모르겠어요.', f: 'smile' },
    { n: '문이 닫히자 관철의 손이 멈춘다. 주머니에서 폰을 꺼내 상 위에 엎어 놓는다.' },
    { s: 'gwancheol', t: '오늘 연락이 왔어요. 옛날 가게 손님이요. 제가 무대에 서던 때 사진이 어느 단톡방에 돈대요.', f: 'neutral' },
    { s: 'gwancheol', t: '누가 올렸는지는 몰라요. 나쁜 뜻은 아니었을 거예요. 근데 걔가 남의 화면으로 먼저 보는 건 안 돼요.', f: 'neutral' },
    { s: 'gwancheol', t: '저번에는 문자로 했잖아요. 오늘은 얼굴 보고 할래요.', f: 'neutral' },
    { s: 'gwancheol', t: '말할 날이 오면 옆에 있겠다고 했죠. 오늘이에요. 생각보다 빨리 왔네요.', f: 'shy', if: 'gc_side' },
    { c: [
      { t: '옆에 앉아 있을게요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'gwancheol', t: '네. 말은 제가 할게요. 그냥 거기 있어 주면 돼요.', f: 'neutral' } ] },
      { t: '(상 밑으로 손을 잡는다)', aff: 2, ax: { heart: 2 }, then: [
        { n: '손이 차다. 문소리가 나자 관철이 얼른 놓는다. 그러다 다시 찾아 잡는다.' } ] },
    ] },
    { n: '아들이 콜라 세 캔을 내려놓는다. 관철이 말한다. "앉아 봐. 아빠 밤에 가게 일 했다고 했지. 그거 무대에 서는 일이었어."' },
    { n: '"사진이 돌 수도 있어. 남한테 듣기 전에 말하고 싶었어." 끝에서 관철의 목소리가 갈라진다.' },
    { n: '아들이 관철을 본다. 반찬을 보고, 다시 관철을 본다. "알았어, 아빠. 밥은?"' },
    { n: '관철이 대답을 못 한다. 아들이 밥그릇을 밀어 준다. "또 안 먹었지. 먹어. 식어."' },
    { s: 'gwancheol', t: '…그거, 십이 년을 제가 하던 말인데요.', f: 'tears' },
    { n: '셋 중에 관철이 제일 먼저 한 숟갈을 뜬다. 씹으면서 고개를 끄덕인다. 아무도 뭐라고 안 했는데 자꾸 끄덕인다.' },
    { n: '아들이 유자차를 따른다. {name이} 선물한 그 병이다. 콜라는 뜯지도 않았는데 벌써 두 잔째다.', if: 'gift_fav_gwancheol' },
    { n: '집을 나서는 계단참. 위에서 문이 다시 열린다. "다음엔 그분 좋아하는 걸로 해 놓을게. 뭔지 알아 와, 아빠."' },
    { s: 'gwancheol', t: '들었죠. 저 숙제 생겼어요.', f: 'happy' },
    { c: [
      { t: '앞으로도 옆에 있을게요.', aff: 2, ax: { heart: 2 }, then: [
        { n: '관철이 계단을 내려가다 멈춘다. 한 칸 아래에서 올려다본다.' },
        { s: 'gwancheol', t: '저도 그래 달라고 할 참이었어요. 계단 다 내려가면요.', f: 'shy' } ] },
      { t: '이제 숨길 거 없네요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'gwancheol', t: '없어요. 몸이 붕 뜨는 것 같아요. 난간 좀 잡을게요.', f: 'smile' } ] },
    ] },
    { s: 'gwancheol', t: '오래 가요, 우리. 순서는 다 지켰으니까 이제 천천히만 가면 돼요.', f: 'shy' },
  ], bonus: [
    { n: '정류장. 관철의 점퍼 주머니에서 캔이 하나 나온다. 아들이 몰래 넣어 둔 콜라다. 아직 차갑다.' },
    { s: 'gwancheol', t: '저 탄산 못 마시는데. …한 모금씩 마셔요. 오늘은 마실래요.', f: 'smile' },
  ] },

  // 지친 날: 눕히고, 문을 막고, 십 분을 지킨다.
  { id: 'gwancheol_care', slot: 'before', gapDays: 8, when: 'stamina<=2,rel>=1', loc: 'crewroom', place: '출근 전 크루룸', nodes: [
    { n: '출근 전 크루룸. 의자 세 개가 붙어 있고 그 위에 관철의 카디건이 깔려 있다. 문에는 "청소 중" 팻말이 걸렸다.', vary: [
      { n: '출근 전 크루룸. 불이 하나만 켜져 있다. 관철이 구석에서 담요를 털다가 손짓한다.' },
      { n: '출근 전 크루룸. 관철이 스케줄표에 뭔가를 고쳐 적는다. 무거운 일 칸의 이름이 전부 "임관철"이 됐다.' } ] },
    { s: 'gwancheol', t: '앉지 말고 누워요. 얼굴이 어제 그대로예요.', f: 'neutral', alt: [
      { when: 'flag:gc_miss4', t: '알아서 한다는 말은 오늘 안 받아요. 얼굴이 벌써 대답했어요. 누워요.' } ] },
    { s: 'gwancheol', t: '십 분만요. 아무도 못 들어오게 해 놨어요.', f: 'smile', vary: [
      { t: '신발도 벗어요. 발이 쉬어야 사람이 쉬죠.' },
      { t: '알람은 제가 할게요. 십 분이요. 제가 좀 봐줄 수도 있고요.' } ] },
    { c: [
      { t: '(시키는 대로 눈을 감는다)', aff: 1, ax: { trust: 1 }, sta: 1, then: [
        { n: '발소리가 멀어졌다가 돌아온다. 머리맡에 물컵 놓는 소리가 아주 작게 난다.' } ] },
      { t: '관철 씨도 같이 쉬어요.', aff: 1, ax: { close: 1 }, sta: 1, then: [
        { s: 'gwancheol', t: '저는 문 지켜야 돼요. …그럼 문 앞에 앉아서 쉴게요. 됐죠?', f: 'smile' } ] },
    ] },
    { n: '얼마 뒤, 손가락 하나가 어깨를 톡톡 두드린다. 알람은 안 울렸다.' },
    { s: 'gwancheol', t: '일어나요. 이거 한 모금 마시고요. 오늘 무거운 건 다 제 거예요, 손대지 마요.', f: 'neutral', alt: [
      { when: 'route=dating', t: '더 재우고 싶은데 점장님 오실 시간이에요. 오늘 무거운 건 다 저 줘요. 알았죠?', f: 'shy' } ] },
  ] },

  // 매트리스를 바꾼 뒤: 헌 베개가 걸려서 베갯잇을 박아 왔다.
  { id: 'gwancheol_life', slot: 'before', once: true, when: 'flag:life_bed', loc: 'crewroom', place: '출근 전 크루룸', nodes: [
    { n: '출근 전 크루룸. 관철이 {name}의 얼굴을 보더니 들고 있던 파스를 도로 가방에 넣는다.' },
    { s: 'gwancheol', t: '매트리스 바꿨다더니 잘 잤나 봐요. 어깨가 내려와 있어요.', f: 'smile' },
    { s: 'gwancheol', t: '저는 아들 왔을 때 산 거 그대로예요. 스프링이 저보다 먼저 일어나요.', f: 'smile' },
    { n: '관철이 쇼핑백을 내민다. 베갯잇이다. 가장자리 바느질이 한 땀 한 땀 고르다.' },
    { s: 'gwancheol', t: '새 매트리스에 헌 베개 쓰면 아깝잖아요. 남는 천으로 박았어요. 남는 천 맞아요.', f: 'shy' },
    { c: [
      { t: '오늘 밤에 바로 쓸게요.', aff: 2, ax: { close: 2 }, then: [
        { s: 'gwancheol', t: '써 보고 까슬하면 말해요. 한 번 더 빨아서 줄게요.', f: 'smile' } ] },
      { t: '이제 관철 씨 것도 바꿔요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'gwancheol', t: '제 거요? 아직 쓸 만한데….', f: 'surprised' },
        { s: 'gwancheol', t: '아니다. 같이 보러 가 줄래요? 저 혼자 가면 제일 싼 거 사 올 거예요.', f: 'shy' } ] },
    ] },
    { s: 'gwancheol', t: '사람은 잘 자야 돼요. 밥 다음으로요.', f: 'neutral', alt: [
      { when: 'route=dating', t: '잘 잔 얼굴 보니까 좋네요. 벌써 배부르다, 저는.', f: 'shy' } ] },
  ] },

  // 연인 일상: 하루 사진 보고. 같은 방 다섯 걸음 거리에서도 보낸다.
  { id: 'gwancheol_dl1', slot: 'daily', when: 'route=dating,seen:gwancheol_rd1', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 휴대폰이 울린다. 관철의 사진 한 장, 출근길 하늘이다.', vary: [
      { n: '마감 후 크루룸. 휴대폰이 울린다. 관철의 사진. 점심 도시락, 뚜껑에 "먹음" 쪽지.' },
      { n: '마감 후 크루룸. 휴대폰이 울린다. 관철의 사진. 뒷문 방울토마토, 새로 열린 세 알.' } ] },
    { s: 'gwancheol', t: '오늘 하늘이 예뻐서요. 보고할 건 아닌데 보고하고 싶었어요.', f: 'smile', vary: [
      { t: '먹었다는 증거예요. 말로만 하면 안 믿어 줄까 봐요.' },
      { t: '셋 중에 하나는 {name} 씨 거예요. 제일 빨간 거요.' } ] },
    { n: '같은 크루룸 안, 관철이 저쪽 의자에서 휴대폰을 든 채 웃는다. 다섯 걸음 거리다.' },
    { s: 'gwancheol', t: '직접 말하면 되는데, 보내는 게 더 설레서요. 이상하죠?', f: 'shy' },
  ] },

  // 연인 일상(출근 전): 이름표 붙은 반찬통 두 개.
  { id: 'gwancheol_dl2', slot: 'before', when: 'route=dating,seen:gwancheol_rd2', gapDays: 6, loc: 'crewroom', place: '출근 전 크루룸', nodes: [
    { n: '출근 전 크루룸. 사물함 위에 반찬통이 두 개. 이름표가 하나씩 붙어 있다. "관철", "{name}".' },
    { s: 'gwancheol', t: '오늘은 우엉조림이에요. 두 통에 똑같이 넣었어요. 따로 먹어도 같이 먹는 기분 나라고요.', f: 'smile', vary: [
      { t: '오늘은 멸치볶음이요. 아몬드 넣었어요. {name} 씨가 좋아하는 거요.' },
      { t: '오늘은 어묵볶음이요. 조금 달게 했어요. 지난번에 잘 먹길래요.' } ] },
    { c: [
      { t: '잘 먹을게요.', aff: 1, ax: { close: 1 }, then: [
        { s: 'gwancheol', t: '다 먹으면 통은 제가 씻어요. 그건 양보 안 해요.', f: 'smile' } ] },
      { t: '내일은 제가 쌀게요.', aff: 1, ax: { heart: 1 }, then: [
        { s: 'gwancheol', t: '그럼 내일은 빈손으로 올게요. 벌써 기대돼요.', f: 'shy' } ] },
    ] },
    { n: '관철이 모자를 쓰고 거울을 한 번 본다. 근무 얼굴이다.' },
    { s: 'gwancheol', t: '자, 들어가요. 칼질할 때 손 조심하고요.', f: 'work' },
  ] },

  // 기념일: 아들이 먼저 챙긴다.
  { id: 'gwancheol_anniv', slot: 'after', gate: 'anniv', when: 'route=dating', loc: 'street', place: '버스 정류장', nodes: [
    { n: '마감 후 정류장. 관철이 휴대폰 화면을 내민다. 아들의 메시지다.' },
    { n: '"아빠 {weeksDone}주 축하. 그분한테도 축하한다고 전해 줘. 케이크는 내가 쏨." 케이크 쿠폰이 붙어 있다.', vary: [
      { n: '"아빠 또 기념일이지? 이번엔 꽃 쿠폰. 아빠 말고 그분 드려."' },
      { n: '"기념일 알림 내가 맞춰 놨음. 아빠 까먹을까 봐."' } ] },
    { s: 'gwancheol', t: '걔가 저보다 날짜를 더 잘 세요. 민망해서 혼났어요.', f: 'shy', vary: [
      { t: '꽃이래요. 저한테는 한 번도 안 사 준 걸요.', f: 'smile' },
      { t: '알림까지 맞춰 놨대요. 이제 날짜 까먹을 수가 없어요.', f: 'smile' } ] },
    { s: 'gwancheol', t: '오늘은 버스 안 보내고 바로 타요. 같이 내리는 데까지 가면 되니까요.', f: 'smile' },
  ] },

  // 보류 중: 유자차 두 컵. 재촉이 아니라 기다림. 기사님이 먼저 안다.
  { id: 'gwancheol_h1', slot: 'after', when: 'route=held', once: true, loc: 'street', place: '버스 정류장', nodes: [
    { n: '마감 후 버스 정류장. 버스가 서지 않고 지나간다. 기사가 관철을 보고 손만 한 번 든다.' },
    { s: 'gwancheol', t: '이제 서지도 않으세요. 안 탈 거 아시거든요.', f: 'smile' },
    { n: '의자 위에 종이컵이 두 개 놓여 있다. 유자차다. 하나는 아직 김이 난다.' },
    { s: 'gwancheol', t: '대답하라고 앉아 있는 거 아니에요. 저 원래 여기서 버스 타요. …타긴 타요.', f: 'shy' },
    { n: '길 건너 꽃집에 불이 꺼진다. 고양이 한 마리가 셔터 밑으로 들어간다.' },
    { s: 'gwancheol', t: '여기 앉아 있으면 은근 볼 게 많아요. 저 고양이요, 꽃집 사장님 퇴근하면 그때 출근해요.', f: 'smile' },
    { s: 'gwancheol', t: '아들이 대답 들었냐고 물어요. 아직이라니까 아빠 잘하고 있대요.', f: 'neutral' },
    { s: 'gwancheol', t: '기다리는 거 저 잘해요. 십이 년 동안 아들 늦는 날마다 밥상 차려 놓고 기다린 사람이에요.', f: 'smile' },
    { s: 'gwancheol', t: '뒷문 토마토도 익는 데 한참 걸렸잖아요. 기다린 만큼 달았어요.', f: 'shy', if: 'gc_tomato' },
    { s: 'gwancheol', t: '근데 하나만요. 피하지는 말아 줘요. 그건 기다리기 힘들어요.', f: 'neutral' },
    { n: '말해 놓고 관철이 김 나는 쪽 컵을 {name} 앞으로 밀어 준다.' },
    { c: [
      { t: '오늘은 같이 기다려요.', aff: 2, ax: { close: 2 }, promise: { id: 'gc_answer', keep: 'after:gwancheol', days: 7, memo: '관철에게 대답하러 가기' }, then: [
        { n: '{name이} 옆에 앉는다. 다음 버스는 문을 열었다가, 둘을 보고 다시 닫는다.' },
        { s: 'gwancheol', t: '이건 둘이 보낸 거네요. 혼자 보낼 때보다 덜 미안해요.', f: 'shy' } ] },
      { t: '오늘은 타고 가요. 늦었어요.', aff: 2, ax: { trust: 2 }, then: [
        { s: 'gwancheol', t: '네. 타고 갈게요. 그 말 들으니까 오히려 안심되네요.', f: 'smile' },
        { s: 'gwancheol', t: '대답하러 올 땐 버스 시간 안 봐도 돼요. 제가 맞출게요.', f: 'neutral' } ] },
    ] },
    { n: '정류장 전광판이 막차를 알린다.' },
    { s: 'gwancheol', t: '내일도 여기 있을게요. 버스는 매일 오니까요.', f: 'smile' },
  ] },

  // 거절 다음 날: 도시락이 두 개. "원래 두 개 싸요." 귀가 빨개진다.
  { id: 'gwancheol_f1', slot: 'before', when: 'route=friend', once: true, loc: 'crewroom', place: '출근 전 크루룸', nodes: [
    { n: '출근 전 크루룸. 관철이 평소처럼 앞치마를 매고 있다. 사물함 위에 도시락이 두 개다.' },
    { s: 'gwancheol', t: '아, 왔어요? 밥은 먹었어요?', f: 'smile' },
    { n: '관철이 고개를 들었다가 다시 숙인다. 평소보다 한 박자 늦다.' },
    { n: '대답을 듣기도 전에 도시락 하나가 내밀어진다. 보자기 매듭이 반듯하다.' },
    { s: 'gwancheol', t: '이건 원래 두 개 싸요. 원래요. 아들 거 싸던 버릇이라.', f: 'neutral' },
    { n: '관철의 귀가 빨갛다. 거짓말을 할 때마다 저렇다.' },
    { s: 'gwancheol', t: '그날 일은요, 잘한 거예요. 저도 그날은 오랜만에 푹 잤어요. 진짜로요.', f: 'smile', alt: [
      { when: 'partner=other', t: '{partner}한테 잘해요. 저는 이걸로 응원할게요. 반찬으로요.' } ] },
    { s: 'gwancheol', t: '저는 괜찮아요. 이건 진짜 괜찮은 거예요. 귀는 보지 마요.', f: 'smile' },
    { n: '관철이 보자기 매듭을 한 번 더 고쳐 묶는다. 이미 반듯한 매듭이다.' },
    { c: [
      { t: '잘 먹을게요. 고마워요.', aff: 1, ax: { close: 1 }, then: [
        { s: 'gwancheol', t: '통은 안 돌려줘도 돼요. 아, 아니다. 돌려줘요. 그래야 또 싸죠.', f: 'smile' } ] },
      { t: '내일은 제가 싸 올게요.', aff: 1, ax: { trust: 1 }, then: [
        { s: 'gwancheol', t: '{name} 씨가요? 그럼 저 내일 빈손으로 와요.', f: 'surprised' },
        { s: 'gwancheol', t: '친구 도시락이라니. 내일 아침은 조금만 먹고 올게요.', f: 'shy' } ] },
    ] },
    { n: '매장 쪽에서 음악 소리가 커진다. 관철이 사물함 문을 닫는다. 도시락 하나가 그 안에 남아 있다. 자기 몫이다.' },
    { s: 'gwancheol', t: '밥 친구는 오래 가요. 제가 장담해요.', f: 'smile' },
    { s: 'gwancheol', t: '자, 일해요. 오늘도 잘 부탁해요.', f: 'work' },
  ] },

  // 친구 길 장기: 관철·아들·주인공 셋이 밥. "아빠 친구분".
  { id: 'gwancheol_f2', slot: 'weekend', when: 'route=friend,ago:gwancheol_f1>=10', once: true, loc: 'cafe', place: '동네 백반집', nodes: [
    { n: '쉬는 날 저녁, 동네 백반집. 관철 옆에 후드를 쓴 청년이 앉아 있다. 계산대 앞에서 봤던 그 아들이다.' },
    { n: '아들이 꾸벅 인사한다. "아빠 친구분이시죠? 말씀 많이 들었어요."' },
    { s: 'gwancheol', t: '친구분이래요.', f: 'smile' },
    { n: '관철이 그 말을 입속으로 한 번 더 따라 한다. 물컵을 쥔 손이 느긋하다.' },
    { s: 'gwancheol', t: '쟤가 어제부터 뭐 입을지 고민했대요. 아빠 친구 만난다고. 제가 친구가 별로 없었거든요.', f: 'shy' },
    { n: '관철이 아들에게 귓속말을 한다. "책임지고 먹인다던 분이 이분이야." 아들이 고개를 끄덕인다.', if: 'gc_son' },
    { n: '아들이 생선 가시를 발라 관철의 밥 위에 올린다. 관철이 그걸 보고 웃는다. 순서가 바뀌었다.' },
    { s: 'gwancheol', t: '요즘 걔가 저를 먹여요. 누가 가르쳤는지 모르겠네요.', f: 'smile' },
    { c: [
      { t: '다음에도 셋이 먹어요.', aff: 2, ax: { close: 2 }, then: [
        { n: '아들이 먼저 대답한다. "다음엔 제가 살게요. 아빠 말고 제가."' },
        { s: 'gwancheol', t: '들었어요? 다 컸어요, 진짜.', f: 'happy' } ] },
      { t: '관철 씨 젊을 때는 어땠어요?', aff: 2, ax: { trust: 2 }, then: [
        { s: 'gwancheol', t: '저요? 그냥… 바빴어요. 밤에 일하고 낮에 자고요.', f: 'neutral' },
        { n: '관철이 국을 한 숟갈 뜬다. 그 이상은 말하지 않는다. 아들도 묻지 않는다.' },
        { s: 'gwancheol', t: '그건 다음에요. 오늘은 밥이 맛있잖아요.', f: 'smile' } ] },
    ] },
    { n: '식당을 나선다. 아들이 먼저 버스에 오른다. 창 너머로 손을 크게 흔든다.' },
    { s: 'gwancheol', t: '친구라는 말 좋네요. 아빠 친구. 오래 쓰고 싶은 말이에요.', f: 'smile' },
    { n: '관철이 정류장까지 같이 걷는다. 버스가 오자 이번에는 바로 교통카드를 꺼낸다.' },
    { s: 'gwancheol', t: '다음 주에도 밥 먹어요. 이번엔 제가 고를게요. 아, 아니에요. {name} 씨가 골라요.', f: 'smile' },
  ] },

  // 친구 일상: 아빠처럼 걱정한다.
  { id: 'gwancheol_fl1', slot: 'daily', when: 'route=friend,seen:gwancheol_f2', loc: 'crewroom', place: '크루룸', nodes: [
    { n: '마감 후 크루룸. 관철이 가방에서 보온병을 꺼내 {name} 앞에 놓는다.', vary: [
      { n: '마감 후 크루룸. 관철이 가방에서 삶은 계란 두 개를 꺼내 {name} 앞에 놓는다.' } ] },
    { s: 'gwancheol', t: '요즘 잘 자요? 얼굴이 조금 피곤해 보여서요.', f: 'neutral', alt: [
      { when: 'partner=other', t: '{partner과}는 잘 지내요? 싸우더라도 밥은 먹고 싸워요. 배고프면 말이 세져요.' } ] },
    { s: 'gwancheol', t: '좋은 사람 생기면 저한테 먼저 보여 줘요. 밥 한 번 먹어 보면 알아요.', f: 'smile', alt: [
      { when: 'partner=other', t: '서운한 일 있으면 저한테 먼저 말해요. 무조건 {name} 씨 편 들게요.' } ] },
    { s: 'gwancheol', t: '제가 좀 아빠 같죠. 버릇이에요. 친구한테도 이러네요.', f: 'shy' },
  ] },
);

STORY.react.gwancheol.push(
  // 설렘이 높았던 관철: 웃다가 시곗줄을 만진다. 도시락은 그래도 두 개.
  { id: 'react_gwancheol_hi', on: 'dating-hi', when: 'partner=other', loc: 'crewroom', place: '출근 전', nodes: [
    { n: '출근 전 크루룸. 관철이 도시락을 두 개 꺼내 놓는다. 하나를 {name} 쪽으로 민다.' },
    { s: 'gwancheol', t: '{partner과} 만난다면서요. 잘됐어요, 진짜로요.', f: 'smile' },
    { n: '관철이 웃다가 시곗줄을 만진다. 버클을 한 번 풀었다 채운다.' },
    { s: 'gwancheol', t: '기다린다고 했는데, 이제 버스는 제때 탈게요. 그게 맞는 것 같아요.', f: 'neutral', when: 'route=held' },
    { s: 'gwancheol', t: '도시락은 그래도 두 개 싸요. 이건 버릇이라 못 고쳐요.', f: 'shy' },
  ] },
  // 응원: 반찬통에 쪽지.
  { id: 'react_gwancheol_lo', on: 'dating-lo', when: 'partner=other', loc: 'crewroom', place: '출근 전', nodes: [
    { n: '출근 전, 사물함 위에 반찬통이 두 개 놓여 있다. 뚜껑에 쪽지. "둘이 나눠 먹어요. {partner}한테도 안부 전해 줘요. 관철."' },
    { s: 'gwancheol', t: '축하해요. 반찬은 축의금 대신이에요.', f: 'smile' },
  ] },
  // 광식과 사귈 때: 십 년 본 사람의 축하.
  { id: 'react_gwancheol_gwangsik', on: 'dating', about: 'gwangsik', when: 'partner=other', loc: 'counter', place: '출근 전', nodes: [
    { n: '출근 전 계산대. 관철이 동전통을 정리하다가 옆을 본다. 광식이 혼자 뭔가를 흥얼거린다.' },
    { s: 'gwancheol', t: '들었어요. 광식 씨랑 만난다면서요.', f: 'smile' },
    { s: 'gwancheol', t: '광식 씨가 저렇게 웃는 거 십 년 만에 봐요. 저 노래도 처음 들어요.', f: 'smile' },
    { s: 'gwancheol', t: '말이 거칠어도 속은 안 그래요. 잘 부탁해요. 제가 이런 말 할 사이는 아니지만요.', f: 'shy' },
  ] },
);
