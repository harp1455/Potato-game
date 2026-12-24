import type { Loose } from '../core/types';
import { STORY } from './story';
// 4단계 관계의 대본 칸을 만든다 (design/gdd/relationships.md 부록 A.4). 장면은 <크루>-romance.ts 와 ensemble.ts 가 채운다.
//   STORY.arc.<크루>      연애 길 장면 (답, d1~d5, 보류, 친구 길, 막힘 조각, 연인·친구 일상, 기념일). slot · gate · when 이 고른다
//   STORY.react.<크루>    반응 조각: 다른 크루의 길이 바뀐 뒤 그 크루를 처음 만날 때 출근 전 장면 앞에 붙는다
//   STORY.ensemble        크루끼리(다인) 장면
//   STORY.arcUi           관계 화면 글자: 길 꼬리표, 축 이름, 마감 후 한 줄, 이관 안내 장면
//   crew.<크루>.mindR     길·서운함 판 속마음 { held, dating, friend, strain } (없으면 단계 속마음)
//   crew.<크루>.weeklyR   길·서운함 판 주간 평가 한 줄 { dating, friend, strain }
//   crew.<크루>.mindDay   특별한 날의 속마음 { first, hold, no, fight, makeup, touch, ninth } (mindR 보다 먼저)
//   mind[단계] · mindR · mindDay · weekly[단계] · weeklyR 은 한 줄이거나 목록 (목록은 본 순서대로 돌려 쓴다)
// 작성 형식과 새 키는 design/narrative/script-format.md.
(function () {
  const S: Loose = STORY, ids = Object.keys(S.crew);
  S.arc = {}; S.react = {}; S.ensemble = [];
  for (const id of ids) { S.arc[id] = []; S.react[id] = []; }
  // 길이 정해진 뒤의 속마음과 주간 평가 (근무 밖 혼잣말이라 반말). 사귀는데 "나 게이 아닌데" 가 다시 나오지 않게 한다
  const road: Record<string, Loose> = {
    seongdo: {
      mindR: { held: '천천히 해도 돼. 나 잘 기다려.', dating: '모자 고쳐 줄 핑계, 이제 필요 없네.', friend: '1호 회원은 그대로 1호 회원이지.', strain: '괜찮은 척, 들켰으려나.' },
      weeklyR: {
        dating: '성도가 스케줄표의 {name} 칸에 작은 별을 그렸다가 문질러 지운다. 자국이 조금 남는다.',
        friend: '성도의 회원 명단 맨 위 칸은 이번 주도 {name}이다. 지울 생각은 없어 보인다.',
        strain: '성도는 이번 주도 웃으면서 인사했다. {name} 앞에서만 웃음이 조금 빨리 끝났다.',
      },
    },
    minjun: {
      mindR: { held: '기다리기. 책 부록에 있던 거.', dating: '오늘도 셌어. 같이 퇴근한 거.', friend: '친구. 이 말도 꽤 좋네.', strain: '서운하다. …이 말, 맞나.' },
      weeklyR: {
        dating: '민준이 폰 메모의 숫자를 하나 올린다. {name과} 같이 퇴근한 횟수다.',
        friend: '민준이 책의 친구 장에 형광펜을 긋는다. 여백에 작게 {name}의 이름이 적혀 있다.',
        strain: '이번 주 민준의 대답은 전부 한 글자였다. 연락처를 열었다가 닫은 횟수는 말하지 않는다.',
      },
    },
    gwangsik: {
      mindR: { held: '기한 없는 계약은 처음인데.', dating: '손익이 안 맞는데, 상관없네.', friend: '남는 장사였어. 그렇게 치자.', strain: '따질까. …아니, 말을 하자.' },
      weeklyR: {
        dating: '광식이 정산을 끝내고도 자리에 앉아 있다. {name을} 기다리는 시간은 장부에 안 적는다.',
        friend: '광식이 커피를 두 잔 산다. 한 잔은 {name}의 것이다. 영수증은 버린다.',
        strain: '광식이 같은 영수증을 세 번 센다. {name} 쪽은 보지 않는다.',
      },
    },
    gwancheol: {
      mindR: { held: '버스는 또 오니까.', dating: '이 나이에 설레도 되더라.', friend: '밥은 계속 같이 먹으니까.', strain: '서운하다고 말해도 되나.' },
      weeklyR: {
        dating: '관철의 달력에 동그라미가 늘었다. 전부 {name과} 같이 밥 먹은 날이다.',
        friend: '관철의 반찬통에 쪽지가 붙어 있다. "{name} 씨 몫. 천천히 먹어요."',
        strain: '이번 주에 하루, 관철이 밥은 먹었냐고 묻지 않았다. {name}에게만.',
      },
    },
    daeheon: {
      mindR: { held: '재촉 안 한다. 안 해. …아직인가?', dating: '자기라고 부르고 싶다. 참자.', friend: '그래, 친구! 친구 좋지. 진짜로.', strain: '나 좀 서운한데. 말해, 말아?' },
      weeklyR: {
        dating: '대헌이 바이크 헬멧 두 개를 닦는다. {name}의 것을 두 번 더 닦는다.',
        friend: '대헌이 {name}에게 국밥 사진을 보낸다. 숟가락이 두 개 놓여 있다.',
        strain: '이번 주 대헌의 인사는 목소리가 보통 크기였다. 다들 어디 아프냐고 물었다.',
      },
    },
    taebeom: {
      mindR: { held: '조르지 말자. 껌이나 씹자.', dating: '장난 다 빼도 남는 게 있네.', friend: '장난 없는 친구. 할 만하네.', strain: '껌이 빨리 줄어드네.' },
      weeklyR: {
        dating: '태범이 정비 일지 귀퉁이에 {name}의 이름을 적는다. 하루에 한 번, 아껴서.',
        friend: '태범이 픽업대에 껌 하나를 올려 둔다. 말없이 {name} 쪽으로 밀어 놓는다.',
        strain: '이번 주 태범은 {name}에게 장난을 한 번도 안 쳤다. 껌만 빨리 줄었다.',
      },
    },
  };
  for (const id of ids) Object.assign(S.crew[id], road[id]);
  S.arcUi = {
    // 관계 표시 옆 꼬리표 (짧은 화면 글자, 대사 아님)
    routeTag: { dating: '사귀는 중', held: '대답 대기', friend: '친구', best: '절친', strain: '서운함' },
    // 마감 후 결과 줄에 붙는 한 줄: 가장 많이 오른 축
    axisUp: { trust: '신뢰가 올랐어요', close: '친밀감이 올랐어요', heart: '설렘이 올랐어요' },
    // 서운함이 오르거나 풀린 날, 다투는 동안의 결과 줄 (이때는 위의 '올랐어요' 대신 나온다)
    strainUp: '{name이} 조금 서운해 보여요',
    strainDown: '서운함이 조금 풀렸어요',
    tenseNew: '{name과} 서먹해졌어요',
    tenseNow: '아직 서먹해요',
    tenseOver: '{name과} 화해했어요',
    // 사귀기로 한 순간의 멈춤 화면
    datingCard: { title: '오늘부터 1일', sub: '{name} 사귀기로 했어요' },
    // 내 정보와 추억 화면의 크루 칸: 다음에 무엇을 하면 되는지
    nextHint: {
      tense: '지금은 서먹해요. 같이 근무하고, 마감 후에 말을 걸어 보세요.',
      story: '마감 후에 볼 이야기가 있어요.',
      locked: "'{stage}' 단계가 되면 다음 이야기가 열려요.",
      closer: '조금 더 가까워지면 {name이} 할 말이 있대요.',
      wait: '{name이} 할 말을 고르고 있어요. 며칠 뒤 마감 후에 만나 보세요.',
      blocked: '아직 말하지 못한 게 있어요. 마감 후 이야기를 들어 보세요.',
      ready: '마감 후에 {name이} 기다리고 있어요.',
    },
    // 막힌 까닭별 귀띔: 위에서부터 when 이 맞는 첫 줄 (<크루>-lines.ts 가 채운다)
    gateHint: {},
    // 약속을 지켰을 때·어겼을 때 결과 줄
    promiseKept: '약속을 지켰어요. {name}의 신뢰가 올랐어요',
    promiseBroken: '{name와} 한 약속을 놓쳤어요',
    // 사귀는 동안 다른 크루에게 잠긴 약속을 눌렀을 때
    dateLocked: '지금은 친구끼리 가는 약속만 할 수 있어요.',
    dateLockedTag: '사귀는 중이라 안 돼요', // 그 약속 줄의 꼬리표
    // v5 저장을 처음 이어 할 때 한 번 (E-01): 관계가 세 갈래(신뢰·친밀·설렘)로 쌓인다는 것과 그것이 보이는 자리(마감 후 한 줄, 하트 옆 꼬리표, 추억의 크루 칸)
    v6hello: [
      { n: '크루룸 화이트보드에 오늘 근무표가 붙어 있다. 성도가 그 앞에서 손가락으로 이름을 하나씩 짚고 있다.' },
      { s: 'seongdo', t: '아, 왔어요? 요즘 크루들이랑 좀 가까워진 것 같지 않아요?', tb: '아, 왔어? 요즘 크루들이랑 좀 가까워진 것 같지 않아?', f: 'smile' },
      { s: 'seongdo', t: '근데 가까운 것도 다 똑같진 않더라고요. 일 믿고 맡기는 사이, 그냥 편한 사이, 괜히 신경 쓰이는 사이.', tb: '근데 가까운 것도 다 똑같진 않더라. 일 믿고 맡기는 사이, 그냥 편한 사이, 괜히 신경 쓰이는 사이.', f: 'neutral' },
      { n: '이제 크루와의 사이는 신뢰, 친밀, 설렘 세 갈래로 쌓여요. 마감 후에는 어느 쪽이 올랐는지 한 줄로 알려 줘요.' },
      { n: '크루마다 어느 쪽이 얼마나 쌓였는지는 추억 화면의 크루 칸에서 볼 수 있어요.' },
      { n: '사이가 달라지면 하트 옆에 친구, 사귀는 중 같은 꼬리표가 붙어요.' },
      { s: 'seongdo', t: '저랑은 어느 쪽일까요. …아니, 말하지 마요. 그냥 오늘 일이나 해요.', tb: '나랑은 어느 쪽일까. …아니, 말하지 마. 그냥 오늘 일이나 하자.', f: 'shy' },
    ] as Loose[],
  };
})();
