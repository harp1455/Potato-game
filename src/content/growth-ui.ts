// 3단계(성장·사건·매점·난이도) 화면의 안내 문구. 엔진(scenes/growth.ts, shop/growth.ts, shop/day.ts)은 여기 글자를 읽기만 한다.
// 사건의 대사와 제목은 src/content/incidents.ts(STORY.incidents)가 먼저이고, 거기 없으면 아래 incFallback 의 안내체 요약을 쓴다.
// 안내체("~해요", "~돼요")만 쓴다. 캐릭터의 말은 여기 두지 않는다.
import { STORY } from './story';

STORY.growthUi = {
  // 같은 대화를 다시 틀지 않는다: 볼 장면이 다 떨어진 날의 짧은 지문 (날마다 돌아간다), 두 번째부터의 같은 약속
  noRepeat: {
    after: [
      '{name} 마감 정리를 같이 하고 나란히 퇴근했어요. 별말 없어도 편했어요.',
      '{name} 쓰레기를 내다 놓고 뒷문 앞에서 잠깐 바람을 쐬었어요.',
      '{name} 남은 감자튀김을 나눠 먹으면서 오늘 손님 얘기를 조금 했어요.',
      '{name} 역까지 같이 걸었어요. 오늘은 그걸로 충분했어요.',
    ],
    // 다투는 동안: 편했다고 말하지 않는다
    tense: [
      '{name} 마감 정리를 끝냈어요. 오늘은 둘 다 말이 짧았어요.',
      '{name} 나란히 나왔지만, 역 앞에서 인사만 하고 헤어졌어요.',
      '{name} 쓰레기를 내다 놓았어요. 뭔가 말하려다 둘 다 그만뒀어요.',
    ],
    typeName: { coffee: '커피', walk: '산책', meal: '밥', drink: '술', home: '집에서 보는', night: '야경', cinema: '심야 영화' }, // 아래 두 목록과 약속 뒤 결과 줄의 {type}
    typeDating: { home: '집' }, // 사귀는 동안 다르게 부르는 것 (집 데이트)
    // 약속 뒤 결과 줄: 처음 간 날의 첫마디 (둘째는 사귀는 동안), 밥과 술의 체력
    went: ['{type} 약속을 다녀왔어요.', '{type} 데이트를 다녀왔어요.'], fed: '든든하게 먹어서 체력 +1', drunk: '내일은 조금 피곤할 거예요. 체력 -1',
    date: [
      '{name} 또 {type} 약속을 다녀왔어요. 처음만큼 어색하지 않았어요.',
      '{name} {type} 약속을 다녀왔어요. 이제 어디서 만날지 묻지 않아도 돼요.',
      '{name} {type} 약속을 다녀왔어요. 오늘 있었던 일을 얘기하다가 한 정거장을 지나쳤어요.',
    ],
    dateDating: [
      '{name} {type} 데이트를 다녀왔어요. 헤어지기 전에 다음 약속부터 잡았어요.',
      '{name} {type} 데이트를 다녀왔어요. 할 말이 떨어져도 어색하지 않았어요.',
      '{name} {type} 데이트를 다녀왔어요. 집 앞까지 갔다가 한 바퀴 더 걸었어요.',
    ],
  },
  diff: { title: '난이도', sub: '설정에서 언제든 바꿀 수 있어요', pick: '추천', go: '이대로 시작', foot: '어느 난이도에도 게임오버는 없어요.', bonus: '급여·경험치 +{n}%' },
  brief: {
    sub: '오늘의 근무', shop: '매점', me: '내 정보', quiet: '오늘은 별일 없어요', slow: '오늘은 한가할 것 같아요', decide: '정하기', decided: '정했어요', change: '바꾸기',
    // 새 메뉴나 규칙이 열린 날 (src/game/unlocks.ts). name = 이름, line = 무엇을 하면 되는지
    opened: {
      tag: '새로 열렸어요', season: '이번 주 시즌 메뉴',
      cone: { name: '아이스크림 콘', line: '이제 콘 주문도 들어와요. 노즐이 가운데 올 때 눌러서 3단까지 쌓아요.' },
      delivery: { name: '배달 주문', line: '이제 배달 주문도 들어와요. 다 만들어 라이더에게 건네면 배달비를 더 받아요.' },
      double: { name: '더블치즈번', line: '패티 두 장에 치즈와 케첩이 들어가요. 조립대의 치즈와 케첩 칸도 열렸어요.' },
      custom: { name: '피클 빼기 주문', line: '버거 그림에 피클 금지 표시가 붙은 주문은 피클 없이 쌓아 주세요.' },
      seasonLine: '{blurb} 조립대에 {ing} 칸이 생겼어요.',
    },
    len: '근무 길이', lenLock: '크루부터', hours: '{name} · {h}시간', promo: '오늘의 프로모션', promoNone: '안 해요',
    goals: '오늘의 목표 · 하나만 골라요', goalsNone: '목표는 2일차부터 생겨요', go: '파트너 고르러 가기', goSolo: '출근하기',
    reward: { wallet: '{won}', xp: '{station} 경험치 +{n}', aff: '파트너 호감도 +{n}' }, fresh: '새로 생겼어요',
    needUnlock: '{rank}부터', needGear: '{gear}이 있으면', needWallet: '{won} 필요', needPartner: '파트너가 있으면',
    plan: '매장 재량', planTitle: '매장 재량', focus: '이번 주 중점', focusSet: '이번 주 중점 · {name}', focusLock: '월요일에 다시 정해요', focusNone: '아직 안 정했어요',
    rider: '오늘의 라이더', riderSwap: '{name} 바꾸기', riderBack: '{name} 되돌리기', riderLeft: '이번 주 {n}번 남았어요', riderNone: '이번 주엔 다 바꿨어요', riderFixed: '오늘은 바꿀 수 없어요',
    after: '마감 뒤', close: '닫기',
  },
  pick: { absent: '오늘 결근', rest: '오늘은 쉬어요', worked: '근무 {n}회', teamwork: ' · 호흡 {n}' },
  play: {
    spec: '특기', specN: '특기 {n}', specNone: '오늘은 특기를 다 썼어요', specOff: '지금은 특기를 쓸 수 없어요', solo: '혼자 근무', soloSub: '오늘은 혼자서 해요',
    goal: '목표 {now}/{need}', goalMax: '목표 유지 중', goalDone: '목표 달성', repairing: '수리 중 {n}초', broken: '고장! 수리 대기', down: '{station} 수리 중이에요',
    repaired: '{station} 다시 쓸 수 있어요', forgive: '이번 한 번은 넘어가요', undo: '맨 위 재료를 뺐어요', undoNone: '되돌리기를 다 썼어요',
    recheck: '레시피와 달라요. 한 번 더 확인해 보세요', again: '한 번 더', againNone: '지금은 다시 쌓을 수 없어요', caught: '떨어지기 전에 다시 잡았어요',
    burnSoon: '감자튀김이 곧 타요!', queued: '다음 것을 예약했어요', serveAll: '모두 내기', express: '급행 팁 +{won}', bundle: '묶음 팁 +{won}',
    group: '단체', groupIn: '단체 주문이 들어왔어요', groupLeft: '단체 손님이 다음에 온대요', away: '{name} 자리 비움', back: '{name} 돌아왔어요',
    incTip: '현금 팁 +{won}', tipItem: '팁 +{won}',
    next: '다음', nextIng: '다음 · {name}', bunOn: '번 깔기', bunTop: '번 덮기', doneFry: '감자튀김 건지기', donePatty: '패티 다 됐어요', doneDrink: '음료 다 됐어요',
    // 잘못 쌓은 버거: 알림 = 앞 문장(wrong, wrongTop, wrongAny) + 고치는 법(fixUndo, fixTrash)
    wrong: '{name} 차례였어요.', wrongTop: '번으로 덮을 차례였어요.', wrongAny: '레시피와 순서가 달라요.', fixUndo: '되돌리기를 눌러 보세요', fixTrash: '버리고 다시 쌓아 봐요', undoN: '되돌리기 {n}', wrongTag: '순서가 달라요',
    // 파트너와 같이 하기: {name} 에는 '민준이랑'처럼 조사가 붙어 온다 (duty, prep 은 이름만)
    coop: '{name} 같이 하니까 더 빨라요', coopHand: '{name} 같이 서둘러요', coopNow: '같이 하는 중', coopTap: '눌러서 돕기', coopPatty: '패티 {n}장 · 돕기', duty: '{name} 담당', prep: '{name} 준비 중', rescue: '{name} 감자튀김을 대신 건졌어요', partnerPerfect: '{name} 완벽!',
    // 하루의 시작과 사이: 지친 날, 서먹한 날, 첫날, 눈 맞춤
    tired: '오늘은 좀 지쳐서 조리가 조금 느려요', tense: '{name} 아직 서먹해요. 도움이 한 박자 늦어요', firstFry: '첫날이니까 감자튀김은 직접 튀겨 봐요', eye: '눈이 마주쳤어요',
  },
  settle: {
    next: '다음', sub: '오늘의 성장', base: '기본급 · 시급 {wage} × {h}시간', grade: '평가 수당 · {g}', tips: '팁 몫', extra: '특근·사건 수당', sum: '이번 주 급여에 쌓였어요',
    newPerk: '새로 익힌 것 · {name}', goalDone: '목표 달성 · {name}', goalMiss: '{name} · 다음에 또 해 봐요', goalNone: '오늘은 목표를 고르지 않았어요',
    incident: '오늘의 사건 · {name}', teamwork: '{name} 호흡 {n}', levelBonus: '레벨 축하금 +{won}', lv: 'Lv.{n}', done: '퇴근하기',
  },
  results: { next: '급여 받으러 가기' },
  payday: {
    title: '{week}주차 주급', base: '기본급 · {n}일', grade: '평가 수당', tips: '팁 몫', extra: '특근·사건 수당', target: '신메뉴 목표 수당', total: '이번 주 주급',
    wallet: '지갑 {a} → {b}', review: '승진 심사 · {rank}', workPts: '근무 점수', gradeAvg: '이번 주 평가', mastery: '숙련도 합', pts: '{a} / {b}점', perDay: '하루 S {s}점 · A {a}점 · B {b}점', avg: '평균 {a} / {b} 이상',
    stamp: '승진', fail: '다음 주에 다시 봐요', relief: '점장님이 이번엔 조금 봐줬어요', top: '{rank}이에요. 이번 주도 수고했어요', bonus: '승진 축하금 +{won}',
    unlock: '새 재량 · {name}', honor: '새 명찰 문구 · {name}', ok: '확인',
    keep: { title: '저장 파일을 받아 둘까요?', line: '저장은 이 브라우저에만 남아요. 파일로 받아 두면 저장이 지워져도 이어서 할 수 있어요.', go: '파일로 받기', done: '받았어요', fail: '파일을 받지 못했어요. 시작 화면의 저장 슬롯에서 다시 해 보세요' },
    promoPlace: '크루룸', promoBoss: '점장님이 새 명찰을 건넸다. "{name} 씨, 오늘부터 {rank}. 수고했어요."', promoCheer: '{name} 박수를 쳐 줬다.',
  },
  me: {
    title: '내 정보', tabs: ['나', '숙련', '크루'], back: '돌아가기', wage: '시급 {won}', workDays: '누적 근무 {n}일', titleOf: '칭호 · {name}', noTitle: '칭호는 아직 없어요',
    next: '다음 심사 · {rank}', topRank: '가장 높은 직급이에요', wallet: '지갑', weekPay: '이번 주에 쌓인 급여 {won}', saving: '{name} · {a} / {b}', shop: '매점',
    perkLock: 'Lv.{n}', teamwork: '호흡 {n}', times: '{a} / {b}회', timesMax: '{a}회', unknown: '같이 일해 보면 알아요', weak: '약점 · {name}', synergy: '궁합 · {list}',
  },
  shop: {
    title: '매점', tabs: ['간식', '선물', '내 물건', '큰 목표'], back: '돌아가기', buy: '사기', cancel: '취소', ask: '{name} 살까요?', askGift: '{who}에게 줄 {name} 살까요?',
    short: '{won} 모자라요', owned: '있어요', rank: '{rank}부터', limitDay: '오늘은 먹었어요', limitWeek: '이번 주엔 했어요', full: '체력이 가득해요', pending: '건넬 날을 기다려요', honor: '조건을 채우면 열려요', gaveWeek: '이번 주엔 줬어요',
    ate: '오늘은 먹었어요', notAte: '오늘은 아직 안 먹었어요', stamina: '체력', bought: '{name} 샀어요', giftBought: '다음에 같이 시간을 보낼 때 건네요', worn: '달았어요', wear: '달기',
    liked: '좋아했어요', plain: '무난했어요', gear: '장비', deco: '꾸미기', tag: '명찰', phrase: '문구', magnet: '자석', achieve: '이루기', achieved: '이뤘어요 · {title}', nest: '{n}번 넣었어요', page: '{a} / {b}',
    gave: '{name} 건넸다.', gaveFav: '정말 마음에 들어 하는 눈치다.', gaveLiked: '꽤 좋아하는 눈치다.', gavePlain: '고맙다며 받아 들었다.', gaveAgain: '또 받았다며 웃었다.',
    dateCost: '{won}', dateCovered: '모자란 몫은 {name} 냈어요.', datePaid: '{won}을 냈어요.',
  },
  after: { answerTag: '내가 대답할 차례예요', sorryTag: '먼저 말을 걸어 보세요', hoesik: '회식 가기', hoesikSub: '오늘은 다 같이', hoesikTag: '회식', hoesikPlace: '고깃집', seatQ: '누구 옆에 앉을까요?', seat: '{name} 옆에 앉는다', secondQ: '2차는 어떻게 할까요?', hoesikEnd: '회식이 끝났다. 다들 조금씩 가까워진 것 같다.' },
  settings: { group: '게임', diff: '난이도', note: '다음 근무부터 적용돼요', none: '게임을 시작한 뒤에 바꿀 수 있어요' },
  riderStyle: { single: '{name}: 배달이 한 건씩 빨리 들어와요', bundle: '{name}: 배달이 두 건씩 묶여서 들어와요' },
  riderTip: { single: '{name}: 여유 있게 보내면 급행 팁이 붙어요', bundle: '{name}: 배달 두 건을 연달아 보내면 묶음 팁이 붙어요' },
  stationJosa: { grill: '그릴', fry: '프라이어', drink: '음료 기계', cone: '콘 기계' },
};

// 사건의 안내 요약: src/content/incidents.ts 에 그 키가 없을 때만 쓴다. title = 제목, notice = 안내, hud = 영업 화면 태그, choices = 선택지의 글자와 결과 한 줄.
const BREAK = (what: string, name: string) => ({ // what = 조사를 붙인 이름, name = 이름
  title: `${what} 멈췄어요`, notice: `${what} 갑자기 멈췄어요. 고칠 때까지 그 메뉴를 기다리는 손님은 더 기다려 줘요.`, hud: `${name} 고장`,
  choices: { self: { label: '직접 고친다', result: '직접 고치기 시작했어요' }, partner: { label: '파트너에게 부탁한다', result: '파트너가 고치러 갔어요' }, tech: { label: '수리 기사를 부른다', result: '수리 기사를 불렀어요' } },
});
const JINSANG = (title: string, notice: string) => ({
  title, notice, hud: '까다로운 손님',
  choices: { polite: { label: '끝까지 정중하게', result: '정중하게 응대했어요' }, handoff: { label: '파트너에게 넘긴다', result: '파트너가 대신 응대했어요' }, firm: { label: '단호하게 말한다', result: '단호하게 말씀드렸어요' } },
});
STORY.growthUi.incFallback = {
  break_grill: BREAK('그릴이', '그릴'), break_fry: BREAK('프라이어가', '프라이어'), break_drink: BREAK('음료 기계가', '음료 기계'), break_cone: BREAK('콘 기계가', '콘 기계'),
  equip_replace: { title: '장비 교체 건의', notice: '같은 장비가 또 고장 났어요. 새것으로 바꾸자고 할까요?', hud: '장비 교체',
    choices: { sign: { label: '교체를 결재한다', result: '새 장비가 들어와요' }, ask: { label: '점장님께 건의한다', result: '점장님께 말씀드렸어요' }, later: { label: '다음에 한다', result: '이번엔 넘어가요' } } },
  absent: { title: '크루 한 명이 결근해요', notice: '오늘 한 명이 못 나온대요. 다른 크루와 일하거나 혼자 해 볼 수 있어요.', hud: '결근',
    choices: { sub: { label: '다른 크루와 일한다', result: '다른 크루와 일해요' }, solo: { label: '혼자 해 본다', result: '오늘은 혼자 근무해요. 수당이 붙어요' } } },
  absent_return: { title: '돌아온 날', notice: '쉬었던 크루가 다시 출근했어요.', hud: '복귀', choices: {}, scene: '쉬었던 {name} 다시 출근했다. 미안하다며 먼저 인사를 건넸다.' },
  new_menu_week: { title: '신메뉴 출시 주간', notice: '이번 주는 시즌 메뉴 주문이 늘어요. 서른 개를 팔면 수당이 나와요.', hud: '신메뉴 주간',
    choices: { basic: { label: '기본 설명을 외운다', result: '설명을 외워 뒀어요' }, askPartner: { label: '파트너에게 물어본다', result: '파트너가 요령을 알려 줬어요' }, taste: { label: '시식 의견을 낸다', result: '시식 의견을 냈어요' } } },
  hoesik: { title: '오늘은 회식이에요', notice: '마감하고 다 같이 밥 먹으러 가요. 마감 후에 고를 수 있어요.', hud: '회식',
    choices: { seat: { label: '자리를 고른다', result: '' }, second: { label: '2차까지 간다', result: '' }, secondTreat: { label: '2차는 내가 낸다', result: '' }, home: { label: '먼저 들어간다', result: '' } },
    scene: '마감하고 다 같이 근처 고깃집으로 갔다. 불판이 달궈지고 잔이 채워졌다.' },
  jinsang_choco: JINSANG('없는 메뉴를 찾는 손님', '손님이 단종된 초코콘을 꼭 달라고 해요.'),
  jinsang_banmal: JINSANG('말이 짧은 손님', '손님이 계속 반말로 재촉해요.'),
  jinsang_refund: JINSANG('환불을 요구하는 손님', '다 먹은 메뉴를 환불해 달라고 해요.'),
  jinsang_rider: { title: '라이더에게 함부로 하는 손님', notice: '손님이 배달을 기다리던 라이더에게 함부로 말해요.', hud: '까다로운 손님',
    choices: { stepIn: { label: '내가 나선다', result: '라이더 편을 들었어요' }, handoff: { label: '파트너에게 넘긴다', result: '파트너가 정리했어요' }, manual: { label: '매뉴얼대로 안내한다', result: '매뉴얼대로 안내했어요' } } },
  group_order: { title: '단체 주문 문의', notice: '근처 사무실에서 단체 주문을 넣고 싶대요. 받으면 첫 피크 뒤에 큰 주문 세 건이 와요.', hud: '단체 주문',
    choices: { accept: { label: '받는다', result: '단체 주문을 받았어요' }, decline: { label: '오늘은 사양한다', result: '오늘은 사양했어요' } } },
  hq_inspection: { title: '본사 점검', notice: '오늘 본사에서 점검을 나와요. 평가 A 이상이면 수당이 나와요.', hud: '본사 점검',
    choices: { calm: { label: '평소대로 한다', result: '도움 게이지가 찬 채로 시작해요' }, check: { label: '한 번 더 점검한다', result: '폐기 한 번은 넘어가요' } } },
  rain: { title: '비 오는 날', notice: '비가 와서 배달 주문이 늘어요. 배달 팁도 조금 더 붙어요.', hud: '비 오는 날',
    choices: { towel: { label: '수건을 챙겨 준다', result: '라이더에게 수건을 건넸어요' }, umbrella: { label: '우산을 빌려준다', result: '라이더에게 우산을 빌려줬어요' }, none: { label: '평소대로 한다', result: '평소대로 해요' } } },
  slow_day: { title: '한가한 날', notice: '오늘은 손님이 뜸해요. 남는 시간에 뭘 할까요?', hud: '한가한 날',
    choices: { stock: { label: '재료를 채워 둔다', result: '선반과 재료를 채웠어요' }, chat: { label: '파트너와 이야기한다', result: '파트너와 이야기를 나눠요' }, practice: { label: '조립을 연습한다', result: '조립을 연습했어요' } } },
  stock_short: { title: '피클이 모자라요', notice: '피클 납품이 늦어요. 오늘은 피클 빼기 주문으로 받을 수 있어요.', hud: '재고 부족',
    choices: { without: { label: '피클 없이 판다', result: '오늘은 피클을 빼고 팔아요' }, errand: { label: '파트너에게 사 오라고 한다', result: '파트너가 잠깐 다녀와요' } } },
  regular: { title: '단골 손님', notice: '자주 오던 손님이 먼저 알아보고 인사를 건네요.', hud: '단골',
    choices: { greet: { label: '반갑게 인사한다', result: '단골 손님이 팁을 두고 갔어요' }, treatCone: { label: '콘 하나를 대접한다', result: '콘 하나를 대접했어요' } } },
};
