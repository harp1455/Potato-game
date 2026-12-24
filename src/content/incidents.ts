import type { Loose } from '../core/types';
import { STORY } from './story';
// 사건 엔진과 성장 시스템의 문장. 데이터만 담는다 (규칙은 src/game/incidents.ts, 수치는 data/*.json, 키 목록은 design/gdd/incident-lines.md).
//   STORY.incidents.<사건 id>   'inc.<사건 id>.…' 키가 가리키는 곳
//   STORY.growth                'growth.…' 키가 가리키는 곳
// 값의 모양 (세 가지뿐이다):
//   문자열              한 줄. 안내체이거나, 영업 중 말풍선(존댓말, 28자 안쪽)이거나, 지문 한 줄.
//   문자열의 배열        같은 자리에 쓰는 여러 벌. 겪은 횟수로 하나를 골라 쓴다.
//   노드의 배열          차례로 다 나오는 장면. 노드는 지금 대본과 같다: { n } / { s, t, tb, f } / if / ifnot.
//                       회식의 조각, 돌아온 날, 예전 저장 인사, 그리고 말을 놓는 크루가 있는 자리(승진 축하, 선물, 약속, 야식)가 이 모양이다.
//   크루 id 로 가르는 자리는 { seongdo: …, minjun: … } 처럼 한 겹 더 들어간다 (shop/growth.ts 의 incSay 가 읽는 모양).
// 말투: 영업 중(say, handoff, done, specialty, teamwork, skipped, rider, solo)은 전원 존댓말.
//   근무 밖에서 주인공에게 하는 성도·대헌의 말은 한 크루만 나오는 자리(승진, 선물, 약속, 야식, 돌아온 날)는 tb 로,
//   여러 크루가 나오는 회식은 if / ifnot: 'banmal_<크루>' 두 줄로 갈랐다. 크루끼리 하는 말은 기존 대본의 호칭을 따른다.
// 자리 표시: {name} 주인공(대사·지문), {station} 구역 이름(장비 교체의 제목·안내), {item} 선물 이름. {n} {won} {rank} {perk} {who} 는 화면 글자(growth.ui)에서만.

// ---- 장비 고장에서 같이 쓰는 선택지 ----
const REPAIR_CHOICES = {
  self: { label: '직접 고친다', result: '시간은 걸려도 숙련이 올라요.' },
  partner: { label: '파트너에게 부탁한다', result: '파트너가 잠깐 자리를 비워요.' },
  tech: { label: '수리 기사를 부른다', result: '기사님이 금방 고쳐 줘요.' },
};
// ---- 진상 손님 세 사건이 같이 쓰는 선택지 ----
const JINSANG_CHOICES = {
  polite: { label: '매뉴얼대로 응대한다', result: '응대 숙련이 올라요.' },
  handoff: { label: '파트너에게 넘긴다', result: '파트너가 대신 나서요.' },
  firm: { label: '정중하게 선을 긋는다', result: '파트너가 다시 봐요.' },
};

// 회식은 야간 근무(3일차) 뒤 새벽이나 미들 근무(5일차, 다음 날 쉼) 뒤에 열리고 승진 회식은 아무 날이나 열린다. 시각·계절·내일 이야기는 alt 로 맞춘다.
// ---- 회식 1편: 고깃집 (기본) ----
const HOESIK_GOGI: Loose = {
  id: 'gogi', loc: 'bar', place: '길 건너 고깃집',
  open: [
    { n: '마감한 매장 셔터가 내려간다. 오경숙 점장이 법인 카드를 내밀며 말한다. "일 인당 이 인분까지예요. 나는 먼저 가요."' },
    { n: '길 건너 고깃집. 불판 두 개에 숯이 들어오고, 앞치마가 사람 수대로 돌아간다.', alt: [{ when: 'shift=night', n: '길 건너 이십사 시간 고깃집. 이 시간 손님은 우리뿐이다. 불판 두 개에 숯이 들어오고, 앞치마가 사람 수대로 돌아간다.' }] },
  ],
  arrive: {
    seongdo: [{ s: 'seongdo', t: '자, 다들 단백질 섭취 시간이에요! 쌈은 한 입에, 채소 먼저!', f: 'happy' }],
    minjun: [
      { s: 'minjun', t: '삼겹 사 인분. 목살 이 인분. 공깃밥은 지금.', f: 'neutral' },
      { n: '민준은 주문을 마치자마자 집게부터 잡는다.' },
    ],
    gwangsik: [{ s: 'gwangsik', t: '법인 카드라고 싼 것만 시키지 마. 한도는 내가 점장님한테 물어봤어.', f: 'neutral' }],
    gwancheol: [{ s: 'gwancheol', t: '물은 다 돌렸고요, 수저는 여기요. 앞치마 안 받은 사람 있어요?', f: 'smile' }],
    daeheon: [{ s: 'daeheon', t: '와, 숯불이다! 저 오늘 밥도 건너뛰고 왔어요. 사장님, 여기 사이다 먼저요!', f: 'happy' }],
    taebeom: [{ s: 'taebeom', t: '난 바깥 자리가 좋아요. 연기는 내가 다 마실 테니까 다들 편하게 먹어요.', f: 'smile', alt: [{ when: 'season=winter', t: '난 문간 자리가 좋아요. 찬바람은 내가 다 막을 테니까 다들 편하게 먹어요.' }] }],
  },
  pair: {
    gwangsik_gwancheol: [
      { n: '광식이 빈 잔을 들자 관철의 손이 먼저 술병으로 간다. 둘 다 멈춘다.' },
      { s: 'gwancheol', t: '버릇이네요. 이제 사장님 아닌데 손이 먼저 나가요.', f: 'flustered' },
      { s: 'gwangsik', t: '놔둬. 오늘은 내가 따를게. 동기끼리는 그렇게 하는 거라며.', f: 'neutral' },
      { s: 'gwancheol', t: '광식 씨가 따라 주는 술은 십 년 만에 처음이네요. 사진 찍어 둘까요.', f: 'smile' },
    ],
    gwangsik_minjun: [
      { s: 'gwangsik', t: '민준아, 고기는 한 번만 뒤집어. 자꾸 건드리면 육즙 빠져.', f: 'neutral' },
      { s: 'minjun', t: '사장님. 지금 그릴은 제 구역이에요.', f: 'neutral' },
      { s: 'gwangsik', t: '그래. 여기선 네가 선배지.', f: 'smile' },
      { s: 'minjun', t: '선배는 아니고요. 입사일이 같아요.', f: 'neutral' },
    ],
    minjun_daeheon: [
      { s: 'daeheon', t: '하민준, 나 고기 좀 줘 봐. 왜 내 앞에만 마늘이냐?', f: 'smile' },
      { s: 'minjun', t: '네가 마늘 좋다고 했어. 삼 년 전에.', f: 'neutral' },
      { s: 'daeheon', t: '그걸 아직도 기억해? 야, 감동인데! 근데 고기도 줘.', f: 'happy' },
      { s: 'minjun', t: '익으면. 지금 건 덜 됐어.', f: 'neutral' },
    ],
    daeheon_taebeom: [
      { s: 'taebeom', t: '대헌아, 너 사이다로 건배하니까 초등학교 운동회 같다.', f: 'smile' },
      { s: 'daeheon', t: '형님, 저 한 병 마시면 어떻게 되는지 알잖아요! 지난번에 저 업고 가셨으면서!', f: 'flustered' },
      { s: 'taebeom', t: '알지. 그래서 권하는 건데.', f: 'smile' },
      { s: 'daeheon', t: '안 넘어가요. …반 잔만. 진짜 반 잔만이에요!', f: 'shy' },
    ],
    seongdo_minjun: [
      { s: 'seongdo', t: '민준 씨, 오늘 손님한테 "감사합니다" 했죠? 제가 옆에서 들었어요. 세 번이나요!', f: 'happy' },
      { s: 'minjun', t: '…네 번이에요. 한 번은 작게 했어요.', f: 'shy' },
      { s: 'seongdo', t: '네 번! 그럼 다음 목표는 눈 마주치고 한 번이에요. 하나만 더!', f: 'smile' },
      { s: 'minjun', t: '고기 타요, 성도 씨.', f: 'neutral' },
    ],
    seongdo_gwangsik: [
      { s: 'gwangsik', t: '한 선생. 오늘 내 포스 실수 두 번, 일지에 적었나?', f: 'neutral' },
      { s: 'seongdo', t: '적긴 했는데요… 광식 씨, 회식에서는 일 얘기 금지예요!', f: 'flustered' },
      { s: 'gwangsik', t: '적었으면 됐어. 스물아홉한테 지적받는 거, 생각보다 나쁘지 않더라.', f: 'smile' },
      { s: 'seongdo', t: '방금 그거 칭찬이죠? 저 그거 녹음해도 돼요?', f: 'happy' },
    ],
  },
  second: {
    seongdo: [{ s: 'seongdo', t: '2차는 가볍게 가요! 내일 근무 있는 사람 손! …전부네요. 그럼 한 시간만!', f: 'happy', alt: [{ when: 'day>=5', t: '2차는 가볍게 가요! 내일 쉬는 사람 손! …전부네요? 그럼 두 시간!' }] }],
    minjun: [{ s: 'minjun', t: '…노래는 안 불러. 탬버린은 쳐.', f: 'neutral' }],
    gwangsik: [{ s: 'gwangsik', t: '아는 바가 있어. 조용하고, 안주가 제대로야. 따라와.', f: 'neutral' }],
    gwancheol: [{ s: 'gwancheol', t: '다들 물 한 잔씩 마시고 가요. 택시 타는 사람은 번호판 찍어서 보내고요.', f: 'smile' }],
    daeheon: [
      { n: '대헌은 맥주 한 병에 볼이 빨개지더니, 옆 사람 어깨에 머리를 툭 기댄다.' },
      { s: 'daeheon', t: '나 오늘 진짜 좋다. 다 있어서 좋아. 이 가게 오길 잘했어….', f: 'happy' },
    ],
    taebeom: [{ s: 'taebeom', t: '난 한 잔만 놓고 오래 있을게요. 취한 사람 실어 나를 사람도 하나는 있어야죠.', f: 'smile' }],
  },
};

// ---- 회식 2편: 골목 호프집 ----
const HOESIK_HOF: Loose = {
  id: 'hof', loc: 'bar', place: '골목 호프집',
  open: [
    { n: '마감 뒤, 오경숙 점장이 법인 카드를 건넨다. "오늘은 간단히 해요. 치킨 두 마리, 그 이상은 각자예요."' },
    { n: '골목 끝 호프집. 생맥주 잔이 쟁반째 도착하고, 뻥튀기 그릇이 벌써 한 번 비었다.', alt: [{ when: 'shift=night', n: '골목 끝 호프집. 새벽 손님은 우리뿐이다. 생맥주 잔이 쟁반째 도착하고, 뻥튀기 그릇이 벌써 한 번 비었다.' }] },
  ],
  arrive: {
    seongdo: [{ s: 'seongdo', t: '치킨은 가슴살부터예요! …알았어요, 오늘은 다리부터 먹어요!', f: 'smile' }],
    minjun: [
      { s: 'minjun', t: '여기 튀김 온도 낮아. 백육십 도쯤.', f: 'neutral' },
      { s: 'minjun', t: '…맛은 있네.', f: 'neutral' },
    ],
    gwangsik: [{ s: 'gwangsik', t: '두 마리로 이 인원이 먹겠어? 한 마리 더. 그건 내가 내.', f: 'neutral' }],
    gwancheol: [{ s: 'gwancheol', t: '무는 여기 놓을게요. 다리는 오늘 제일 많이 뛴 사람부터 가져가요.', f: 'smile' }],
    daeheon: [{ s: 'daeheon', t: '치킨이다! 저 치킨을 배달 안 하고 앉아서 먹는 거 진짜 오랜만이에요!', f: 'happy' }],
    taebeom: [{ s: 'taebeom', t: '난 닭 목이면 돼요. 다들 안 먹는 건 내가 다 먹을게요.', f: 'smile' }],
  },
  pair: {
    gwangsik_gwancheol: [
      { s: 'gwancheol', t: '광식 씨, 계산서는 왜 벌써 보고 있어요. 아직 한 조각도 안 드셨잖아요.', f: 'smile' },
      { s: 'gwangsik', t: '생맥주 단가 보는 중이야. 여기 마진이 우리 셰이크보다 좋네.', f: 'neutral' },
      { s: 'gwancheol', t: '가게는 접었는데 계산기는 못 접으셨네요.', f: 'smile' },
      { s: 'gwangsik', t: '관철 씨는 요즘 말이 늘었어. 내가 사장일 때는 그런 말 안 했잖아.', f: 'smile' },
    ],
    gwangsik_minjun: [
      { s: 'minjun', t: '사장님. 아니, 광식 씨. 오늘 포스 잘 찍으셨어요.', f: 'neutral' },
      { s: 'gwangsik', t: '민준아. 네가 나를 칭찬하는 날이 오는구나.', f: 'surprised' },
      { s: 'minjun', t: '칭찬 아니고 사실이에요. 어제는 세 번 틀렸는데 오늘은 한 번이에요.', f: 'neutral' },
      { s: 'gwangsik', t: '…세고 있었어?', f: 'flustered' },
    ],
    minjun_daeheon: [
      { s: 'daeheon', t: '하민준, 너 아까 손님한테 웃었지? 나 픽업대에서 다 봤다!', f: 'happy' },
      { s: 'minjun', t: '안 웃었어. 하품 참은 거야.', f: 'neutral' },
      { s: 'daeheon', t: '그게 웃는 거보다 낫다! 손님이 팁 주고 갔잖아!', f: 'smile' },
      { s: 'minjun', t: '…그럼 다음에도 참아 볼게.', f: 'shy' },
    ],
    daeheon_taebeom: [
      { s: 'taebeom', t: '대헌아, 다리 하나 남았는데 누구 줄 거야? 아까부터 접시를 지키고 있네.', f: 'smile' },
      { s: 'daeheon', t: '지킨 거 아니에요! 그냥 제 앞에 있는 거예요!', f: 'flustered' },
      { s: 'taebeom', t: '그래? 그럼 내가 먹는다.', f: 'smile' },
      { s: 'daeheon', t: '아, 형님! …그건 줄 사람 있다고요.', f: 'shy' },
    ],
    seongdo_minjun: [
      { s: 'seongdo', t: '민준 씨, 치킨 무는 왜 한쪽에 쌓고 있어요?', f: 'neutral' },
      { s: 'minjun', t: '크기별로요. 큰 건 나중에 먹어요.', f: 'neutral' },
      { s: 'seongdo', t: '그 꼼꼼함으로 응대 멘트도 정리해 볼래요? 제가 같이 써 줄게요!', f: 'smile' },
      { s: 'minjun', t: '멘트는 크기가 없잖아요.', f: 'neutral' },
    ],
    seongdo_gwangsik: [
      { s: 'seongdo', t: '광식 씨, 맥주 드실 때도 허리 펴세요. 어깨가 말렸어요.', f: 'smile' },
      { s: 'gwangsik', t: '한 선생은 퇴근을 안 하나.', f: 'annoyed' },
      { s: 'seongdo', t: '직업병이에요! 대신 펴시면 한 달 뒤에 정장 핏이 달라져요.', f: 'happy' },
      { s: 'gwangsik', t: '…핏이 달라진다고. 어떻게 펴는데.', f: 'neutral' },
    ],
  },
  second: {
    seongdo: [{ s: 'seongdo', t: '노래방 가요! 제가 발라드 부르면 다들 운동하러 가고 싶어진대요. 왜죠?', f: 'happy' }],
    minjun: [{ s: 'minjun', t: '한 곡만. 번호는 외우고 있어.', f: 'neutral' }],
    gwangsik: [{ s: 'gwangsik', t: '노래는 안 해. 방값이랑 음료는 내가 볼 테니까 다들 실컷 불러.', f: 'neutral' }],
    gwancheol: [{ s: 'gwancheol', t: '저는 뒤에서 박수 칠게요. 다들 목은 아껴요, 내일 주문 받아야죠.', f: 'smile', alt: [{ when: 'day>=5', t: '저는 뒤에서 박수 칠게요. 내일은 쉬니까 다들 실컷 불러요.' }] }],
    daeheon: [
      { n: '대헌은 한 병을 비우고 마이크를 잡더니, 노래 대신 선언 같은 걸 시작한다.' },
      { s: 'daeheon', t: '나는! 이 가게가! 진짜 좋다! 다들 오래 있어야 돼! 알았지!', f: 'happy' },
    ],
    taebeom: [{ s: 'taebeom', t: '난 옛날 노래밖에 몰라요. 안 웃겠다고 약속하면 한 곡 할게요.', f: 'smile' }],
  },
};

// ---- 회식 3편: 국밥집. 야간 근무 뒤 새벽이 기본이고, 다른 근무조 뒤에는 alt 로 시각을 바꾼다 ----
const HOESIK_GUKBAP: Loose = {
  id: 'gukbap', loc: 'cafe', place: '골목 국밥집',
  open: [
    { n: '야간 근무가 끝난 새벽. 크루룸 책상에 법인 카드와 점장의 쪽지가 놓여 있다. "해장은 내가 사요. 술은 한 병만."', alt: [{ when: 'shift!=night', n: '마감한 크루룸. 책상에 법인 카드와 점장의 쪽지가 놓여 있다. "국밥은 내가 사요. 술은 한 병만."' }] },
    { n: '첫차가 다니기 시작한 골목의 국밥집. 뚝배기 김이 안경과 헬멧 실드를 차례로 흐려 놓는다.', alt: [{ when: 'shift!=night', n: '골목 안쪽 국밥집. 뚝배기 김이 안경과 헬멧 실드를 차례로 흐려 놓는다.' }] },
  ],
  arrive: {
    seongdo: [{ s: 'seongdo', t: '국밥은 완벽한 회복식이에요. 탄수화물, 단백질, 수분! 다들 국물까지 드세요!', f: 'happy' }],
    minjun: [{ s: 'minjun', t: '순대 빼고. 다대기 따로. 밥은 말아서.', f: 'neutral' }],
    gwangsik: [{ s: 'gwangsik', t: '수육도 하나 놔. 새벽까지 일한 사람들한테 국밥만 먹이면 내가 체해.', f: 'neutral', alt: [{ when: 'shift!=night', t: '수육도 하나 놔. 종일 서서 일한 사람들한테 국밥만 먹이면 내가 체해.' }] }],
    gwancheol: [{ s: 'gwancheol', t: '깍두기 국물 필요한 사람 말해요. 뚝배기는 뜨거우니까 손대지 말고요.', f: 'smile' }],
    daeheon: [{ s: 'daeheon', t: '크, 이거죠! 새벽 콜 끝나고 먹는 국밥이 세상에서 제일 맛있어요!', f: 'happy', alt: [{ when: 'shift!=night', t: '크, 이거죠! 마지막 콜 끝나고 먹는 국밥이 세상에서 제일 맛있어요!' }] }],
    taebeom: [{ s: 'taebeom', t: '난 소주 딱 한 잔만요. 해 뜨는 거 보면서 마시는 게 제일 맛있어요.', f: 'smile', alt: [{ when: 'shift!=night', t: '난 소주 딱 한 잔만요. 국물 식기 전에 마시는 게 제일 맛있어요.' }] }],
  },
  pair: {
    gwangsik_gwancheol: [
      { n: '관철이 광식의 국밥에 말없이 들깨를 두 숟갈 넣는다.' },
      { s: 'gwangsik', t: '그걸 아직도 기억하네.', f: 'neutral' },
      { s: 'gwancheol', t: '십 년을 봤는데요. 정산 끝나면 늘 이렇게 드셨잖아요.', f: 'smile' },
      { s: 'gwangsik', t: '그때는 내가 샀지. 지금은 점장님 카드고. 세상 편해졌네.', f: 'smile' },
    ],
    gwangsik_minjun: [
      { s: 'gwangsik', t: '민준아, 너 요즘 그릴 앞에서 표정이 좋더라.', f: 'neutral' },
      { s: 'minjun', t: '패티는 말을 안 걸어서요.', f: 'neutral' },
      { s: 'gwangsik', t: '그 말은 내가 예전에 말을 많이 걸었다는 거냐.', f: 'annoyed' },
      { s: 'minjun', t: '네. 많이요.', f: 'neutral' },
    ],
    minjun_daeheon: [
      { s: 'daeheon', t: '하민준, 너 밥 벌써 다 말았냐? 나 반 공기만 더 줘!', f: 'smile' },
      { s: 'minjun', t: '말았어. 근데 줄 수 있어.', f: 'neutral' },
      { n: '민준이 국물 묻은 밥을 숟가락으로 정확히 반 떠서 넘긴다. 대헌은 아무렇지 않게 받아먹는다.' },
      { s: 'daeheon', t: '역시 친구밖에 없다! 다음 팁 나오면 내가 음료수 쏜다!', f: 'happy' },
    ],
    daeheon_taebeom: [
      { s: 'daeheon', t: '형님, 아까 새벽 콜 제가 두 건 더 탔어요! 오늘은 제가 이겼어요!', f: 'happy', alt: [{ when: 'shift!=night', t: '형님, 아까 보니까 제가 콜 두 건 더 탔어요! 오늘은 제가 이겼어요!' }] },
      { s: 'taebeom', t: '잘했네. 근데 대헌아, 나는 한 건에 팁을 두 배로 받았어.', f: 'smile' },
      { s: 'daeheon', t: '어떻게요? 뭘 했는데요?', f: 'surprised' },
      { s: 'taebeom', t: '웃었지. 너도 해 봐. 인상 펴고.', f: 'smile' },
    ],
    seongdo_minjun: [
      { s: 'seongdo', t: '민준 씨, 새벽 손님한테 "조심히 가세요" 한 거 들었어요. 교육에 없던 멘트인데요?', f: 'happy', alt: [{ when: 'shift!=night', t: '민준 씨, 마지막 손님한테 "조심히 가세요" 한 거 들었어요. 교육에 없던 멘트인데요?' }] },
      { s: 'minjun', t: '밖이 어두워서요. 그냥 사실을 말한 거예요.', f: 'neutral', alt: [{ when: 'shift!=night', t: '문 앞에 물기가 있어서요. 그냥 사실을 말한 거예요.' }] },
      { s: 'seongdo', t: '그게 응대예요! 방금 그 마음 그대로만 하면 돼요!', f: 'smile' },
      { s: 'minjun', t: '…마음은 아니고 밤이었는데요.', f: 'shy', alt: [{ when: 'shift!=night', t: '…마음은 아니고 바닥이었는데요.' }] },
    ],
    seongdo_gwangsik: [
      { s: 'gwangsik', t: '한 선생. 야간 수당 계산법, 그거 다시 설명해 봐. 아까는 졸려서 못 들었어.', f: 'neutral', alt: [{ when: 'shift!=night', t: '한 선생. 주휴 수당 계산법, 그거 다시 설명해 봐. 아까는 손님이 와서 못 들었어.' }] },
      { s: 'seongdo', t: '지금요? 국밥 앞에서요? 좋아요, 숟가락 놓고 들으세요!', f: 'smile' },
      { s: 'gwangsik', t: '숟가락은 못 놓지. 먹으면서 들을게. 사장은 원래 그렇게 배워.', f: 'neutral' },
      { s: 'seongdo', t: '지금은 크루세요, 광식 씨! …한 번만 봐 드려요.', f: 'flustered' },
    ],
  },
  second: {
    seongdo: [{ s: 'seongdo', t: '2차는 편의점 앞에서 아이스크림 어때요? 해 뜨는 거 보면서요!', f: 'happy', alt: [{ when: 'season=winter', t: '2차는 편의점 호빵 어때요? 하나를 둘이 나누면 칼로리도 반이에요!' }, { when: 'shift!=night', t: '2차는 편의점 앞에서 아이스크림 어때요? 바람 쐬면서요!' }] }],
    minjun: [{ s: 'minjun', t: '…졸려. 근데 갈게. 아이스크림은 바닐라.', f: 'neutral', alt: [{ when: 'season=winter', t: '…졸려. 근데 갈게. 호빵은 팥.' }] }],
    gwangsik: [{ s: 'gwangsik', t: '새벽에 문 연 데가 편의점뿐이면 거기가 제일 좋은 가게인 거지. 가자.', f: 'smile', alt: [{ when: 'shift!=night', t: '다 같이 앉을 데가 편의점뿐이면 거기가 제일 좋은 가게인 거지. 가자.' }] }],
    gwancheol: [{ s: 'gwancheol', t: '다들 겉옷 챙겨요. 새벽바람이 차요. 저는 따뜻한 두유 살게요.', f: 'smile', alt: [{ when: 'season=summer', t: '다들 물부터 마셔요. 국밥 먹고 땀 많이 흘렸잖아요. 마실 건 제가 살게요.' }, { when: 'shift!=night', t: '다들 겉옷 챙겨요. 바깥은 바람이 차요. 저는 따뜻한 두유 살게요.' }] }],
    daeheon: [
      { n: '대헌은 맥주 한 캔에 눈이 풀려서, 편의점 앞 의자에 앉자마자 옆 사람 팔을 붙든다.' },
      { s: 'daeheon', t: '가지 마요…. 아니, 다들 가지 마. 해 다 뜰 때까지만 있자. 응?', f: 'shy', alt: [{ when: 'shift!=night', t: '가지 마요…. 아니, 다들 가지 마. 이거 다 먹을 때까지만 있자. 응?' }] },
    ],
    taebeom: [{ s: 'taebeom', t: '해 뜨는 쪽이 저기예요. 의자 이쪽으로 돌려요. 이 시간이 하루 중에 제일 괜찮아요.', f: 'smile', alt: [{ when: 'shift!=night', t: '의자 이쪽으로 돌려요. 골목 끝까지 보이거든요. 일 끝나고 이러고 앉아 있는 게 제일 괜찮아요.' }] }],
  },
};
// 쌍의 키는 두 순서 다 찾을 수 있게 한다 (gwangsik_minjun 과 minjun_gwangsik 은 같은 장면. 뒤집은 이름은 열거되지 않는다)
for (const ed of [HOESIK_GOGI, HOESIK_HOF, HOESIK_GUKBAP]) for (const k of Object.keys(ed.pair)) { const [a, b] = k.split('_'); Object.defineProperty(ed.pair, b + '_' + a, { value: ed.pair[k], enumerable: false }); }

// ---- 회식에서 세 편이 같이 쓰는 조각 ----
const HOESIK_SHARED: Loose = {
  seatAsk: [{ n: '조금 늦게 들어서니 사람마다 옆자리가 하나씩 비어 있다. 손 여러 개가 동시에 자기 옆을 가리킨다.' }],
  // 크루끼리 떠드는 장면(ensemble 의 slot 'hoesik')이 앞에 나온 날: 이미 앉아 있다
  seatAskEns: [{ n: '주문이 들어간 사이 자리가 한 번 섞인다. 손 여러 개가 동시에 자기 옆을 가리킨다.' }],
  // 옆자리: rel = 그 벌을 볼 수 있는 가장 낮은 관계 단계 (0 직장동료·신뢰, 2 친근함·호감)
  seat: {
    seongdo: [
      { rel: 0, nodes: [
        { n: '성도가 옆자리를 손으로 탁탁 털어 준다.' },
        { s: 'seongdo', t: '여기 앉아요! 덜어 주는 건 제가 할게요. 집게질도 유산소예요.', f: 'smile', ifnot: 'banmal_seongdo' },
        { s: 'seongdo', t: '여기 앉아! 덜어 주는 건 내가 할게. 집게질도 유산소야.', f: 'smile', if: 'banmal_seongdo' },
        { s: 'seongdo', t: '오늘 프라이어 앞에서 손목 쓰는 거 봤어요. 많이 늘었어요, 진짜로요.', f: 'smile', ifnot: 'banmal_seongdo' },
        { s: 'seongdo', t: '오늘 프라이어 앞에서 손목 쓰는 거 봤어. 많이 늘었어, 진짜로.', f: 'smile', if: 'banmal_seongdo' },
      ] },
      { rel: 2, nodes: [
        { n: '성도가 제일 잘 익은 한 점을 골라, 접시가 아니라 손에 직접 쥐여 준다.' },
        { s: 'seongdo', t: '이건 {name} 씨 거예요. 다른 사람 주지 말고요.', f: 'shy', ifnot: 'banmal_seongdo' },
        { s: 'seongdo', t: '이건 {name} 거야. 다른 사람 주지 말고.', f: 'shy', if: 'banmal_seongdo' },
        { n: '맞은편에서 누가 "저도요!" 하고 손을 들자 성도가 웃으며 하나를 더 집는다. 크기는 눈에 띄게 작다.' },
        { s: 'seongdo', t: '다들 챙기긴 하는데요. 제일 큰 건 한 사람한테만 가요. 티 났어요?', f: 'shy', ifnot: 'banmal_seongdo' },
        { s: 'seongdo', t: '다들 챙기긴 하는데. 제일 큰 건 한 사람한테만 가. 티 났어?', f: 'shy', if: 'banmal_seongdo' },
      ] },
    ],
    minjun: [
      { rel: 0, nodes: [
        { n: '민준이 말없이 옆으로 반 뼘 비킨다. 젓가락은 놓지 않는다.' },
        { s: 'minjun', t: '여기가 제일 따뜻해. 문 바람은 저쪽으로 가.', f: 'neutral', alt: [{ when: 'season=summer', t: '여기가 제일 시원해. 에어컨 바람이 이쪽으로 와.' }] },
        { s: 'minjun', t: '먹어. 이건 네 거야. 저쪽은 뜨거우니까 건드리지 마.', f: 'neutral' },
      ] },
      { rel: 2, nodes: [
        { n: '민준이 자기 앞접시에 쌓아 둔 걸 통째로 옆으로 민다.' },
        { s: 'minjun', t: '네 거. 식을까 봐 미리 빼 놨어.', f: 'shy' },
        { s: 'minjun', t: '책에서 봤어. 회식에서는 옆 사람 잔이 비었는지 보라고. …비었네.', f: 'neutral' },
        { n: '민준이 물을 따른다. 잔이 넘치기 직전에 정확히 멈춘다.' },
      ] },
    ],
    gwangsik: [
      { rel: 0, nodes: [
        { n: '광식이 자기 옆자리를 손등으로 한 번 친다.' },
        { s: 'gwangsik', t: '앉아, 신입. 여기가 상석이야. 카드가 내 앞에 있으니까.', f: 'neutral' },
        { s: 'gwangsik', t: '먹고 싶은 거 시켜. 법인 카드가 모자라면 그다음은 내 일이고.', f: 'neutral' },
      ] },
      { rel: 2, nodes: [
        { n: '광식이 메뉴판을 펼치지도 않고 직원을 부른다. 제일 비싼 접시 하나가 조용히 이쪽에만 놓인다.' },
        { s: 'gwangsik', t: '{name}. 이건 법인 카드 아니야. 소리 내지 말고 먹어.', f: 'neutral' },
        { s: 'gwangsik', t: '왜 웃어. 옆에 앉은 사람 챙기는 건 원래 하던 거야.', f: 'shy' },
      ] },
    ],
    gwancheol: [
      { rel: 0, nodes: [
        { n: '관철이 옆자리를 반듯하게 고쳐 놓는다. 수저도 이미 놓여 있다.' },
        { s: 'gwancheol', t: '어서 와요. 여기가 바람이 안 들어요. 뜨거우니까 천천히 먹어요.', f: 'smile' },
        { s: 'gwancheol', t: '물은 방금 따른 거예요. 모자라면 말해요, 제가 제일 가까워요.', f: 'smile' },
      ] },
      { rel: 2, nodes: [
        { n: '관철이 남들 그릇을 살피다 말고, 옆자리 접시가 빈 걸 제일 먼저 알아챈다.' },
        { s: 'gwancheol', t: '오늘은 저도 먹으면서 챙길게요. 옆에서 지켜볼 거죠?', f: 'smile' },
        { s: 'gwancheol', t: '옆에 앉으니까 좋네요. 자꾸 그쪽 접시만 보게 돼서 큰일이지만요.', f: 'shy' },
      ] },
    ],
    daeheon: [
      { rel: 0, nodes: [
        { n: '대헌이 옆자리에 올려 둔 헬멧을 번쩍 들어 무릎 위로 옮긴다.' },
        { s: 'daeheon', t: '여기요, 여기! 신입 자리 맡아 놨어요. 헬멧으로요!', f: 'happy', ifnot: 'banmal_daeheon' },
        { s: 'daeheon', t: '여기, 여기! 네 자리 맡아 놨어. 헬멧으로!', f: 'happy', if: 'banmal_daeheon' },
        { s: 'daeheon', t: '많이 먹어요! 오늘 포장 그렇게 뛰었으면 두 그릇은 먹어야 돼요!', f: 'smile', ifnot: 'banmal_daeheon' },
        { s: 'daeheon', t: '많이 먹어! 오늘 포장 그렇게 뛰었으면 두 그릇은 먹어야 돼!', f: 'smile', if: 'banmal_daeheon' },
      ] },
      { rel: 2, nodes: [
        { n: '대헌이 제일 큰 조각을 집었다가 멈춘다. 젓가락 끝과 옆자리를 번갈아 본다.' },
        { s: 'daeheon', t: '이거 먹을래요? 제가 먹으려고 집은 건데, 너무 잘 집혀서요!', f: 'flustered', ifnot: 'banmal_daeheon' },
        { s: 'daeheon', t: '이거 먹을래? 내가 먹으려고 집은 건데, 너무 잘 집혀서!', f: 'flustered', if: 'banmal_daeheon' },
        { s: 'daeheon', t: '아 그냥 받아요! 팔 아파요!', f: 'shy', ifnot: 'banmal_daeheon' },
        { s: 'daeheon', t: '아 그냥 받아! 팔 아파!', f: 'shy', if: 'banmal_daeheon' },
        { n: '대헌의 귀가 빨개진다. 목소리는 여전히 가게에서 제일 크다.' },
      ] },
    ],
    taebeom: [
      { rel: 0, nodes: [
        { n: '태범이 의자를 발로 슬쩍 빼 준다. 손에는 물수건을 접어 들고 있다.' },
        { s: 'taebeom', t: '신입, 여기 앉아요. 문 옆이라 좀 추운데 내가 막아 줄게요.', f: 'smile', alt: [{ when: 'season=summer', t: '신입, 여기 앉아요. 문 옆이라 바람이 제일 잘 들어요.' }] },
        { s: 'taebeom', t: '시중은 저 친구들이 들게 둬요. 우리는 먹는 담당 합시다.', f: 'smile' },
      ] },
      { rel: 2, nodes: [
        { n: '태범이 앞접시를 채워 옆으로 민다. 뭘 빼고 뭘 더 담았는지, 묻지도 않았는데 정확하다.' },
        { s: 'taebeom', t: '매운 건 뺐어요. 지난번에 물 세 잔 마시는 거 봤거든요.', f: 'smile' },
        { s: 'taebeom', t: '장난치려고 옆에 앉힌 건데, 막상 앉으니까 챙기기만 하네요. 할 말도 다 까먹었어요.', f: 'shy' },
      ] },
    ],
  },
  secondAsk: [{ n: '계산이 끝나고 가게 앞. 아무도 먼저 가겠다는 말을 안 한다. 누군가 운을 뗀다. "2차?"' }],
  treat: {
    seongdo: [
      { s: 'seongdo', t: '{name} 씨가요? 와, 박수! 근데 다음 달 식비는 괜찮아요?', f: 'surprised', ifnot: 'banmal_seongdo' },
      { s: 'seongdo', t: '{name} 네가? 와, 박수! 근데 다음 달 식비는 괜찮아?', f: 'surprised', if: 'banmal_seongdo' },
    ],
    minjun: [{ s: 'minjun', t: '…네가 내? 그럼 제일 싼 걸로 시킬게.', f: 'surprised' }],
    gwangsik: [
      { n: '광식의 손이 반사적으로 안주머니 지갑으로 가다가 멈춘다.' },
      { s: 'gwangsik', t: '내가 얻어먹는 날이 오네. 그래, 오늘은 네 판이야. 영수증은 챙겨.', f: 'smile' },
    ],
    gwancheol: [{ s: 'gwancheol', t: '아니에요, 그러지 마요…. 정말요? 그럼 다음엔 제가 꼭 살게요.', f: 'flustered' }],
    daeheon: [
      { s: 'daeheon', t: '진짜요?! 신입 최고! 사장님, 여기 제일 큰 걸로요!', f: 'happy', ifnot: 'banmal_daeheon' },
      { s: 'daeheon', t: '진짜?! 너 최고다! 사장님, 여기 제일 큰 걸로요!', f: 'happy', if: 'banmal_daeheon' },
    ],
    taebeom: [{ s: 'taebeom', t: '신입이 쏜다니까 술맛이 다르네. 잘 먹을게요. 다음 판은 내 차례로 적어 둬요.', f: 'smile' }],
  },
  // 먼저 일어날 때: 지문 한 줄 뒤에, 옆자리에 앉았던 크루의 한 줄
  home: {
    open: [{ n: '먼저 일어나 가방을 멘다. 테이블에서 손 여러 개가 한꺼번에 올라온다.' }],
    seongdo: [
      { s: 'seongdo', t: '조심히 가요! 집 도착하면 스트레칭 삼 분, 잊지 말고요!', f: 'smile', ifnot: 'banmal_seongdo' },
      { s: 'seongdo', t: '조심히 가! 집 도착하면 스트레칭 삼 분, 잊지 말고!', f: 'smile', if: 'banmal_seongdo' },
    ],
    minjun: [{ s: 'minjun', t: '…가? 응. 내일 봐.', f: 'neutral', alt: [{ when: 'day>=5', t: '…가? 응. 쉬고 와.' }] }],
    gwangsik: [{ s: 'gwangsik', t: '택시 타. 걸어가지 말고. 영수증 주면 내가 처리해.', f: 'neutral' }],
    gwancheol: [{ s: 'gwancheol', t: '벌써요? 잠깐만요, 남은 거 좀 싸 줄게요. 자고 일어나서 데워 먹어요.', f: 'smile' }],
    daeheon: [
      { s: 'daeheon', t: '벌써 가요? 아쉽다! 내일 첫 콜 때 봐요!', f: 'smile', ifnot: 'banmal_daeheon', alt: [{ when: 'day>=5', t: '벌써 가요? 아쉽다! 푹 쉬고 다음 콜 때 봐요!' }] },
      { s: 'daeheon', t: '벌써 가? 아쉽다! 내일 첫 콜 때 봐!', f: 'smile', if: 'banmal_daeheon', alt: [{ when: 'day>=5', t: '벌써 가? 아쉽다! 푹 쉬고 다음 콜 때 봐!' }] },
    ],
    taebeom: [{ s: 'taebeom', t: '들어가요. 골목 어두우니까 큰길로 가고요.', f: 'smile', alt: [{ when: 'shift=night', t: '들어가요. 첫차 다닐 시간이니까 걷지 말고 타고 가고요.' }] }],
  },
  // 승진 축하 회식일 때만 건배사에 붙는다
  promo: {
    seongdo: [
      { s: 'seongdo', t: '{name} 씨 승진을 위하여! 오늘 건배는 스쿼트 자세로 가요!', f: 'happy', if: 'promo_party', ifnot: 'banmal_seongdo' },
      { s: 'seongdo', t: '{name} 승진을 위하여! 오늘 건배는 스쿼트 자세로 간다!', f: 'happy', if: 'banmal_seongdo' },
    ],
    minjun: [{ s: 'minjun', t: '…승진 축하해. 말은 이게 끝이야. 건배.', f: 'smile', if: 'promo_party' }],
    gwangsik: [{ s: 'gwangsik', t: '승진은 숫자가 증명한 거야. 다들 잔 들어.', f: 'smile', if: 'promo_party' }],
    gwancheol: [{ s: 'gwancheol', t: '우리 {name} 씨, 그동안 고생한 거 다 봤어요. 축하해요.', f: 'happy', if: 'promo_party' }],
    daeheon: [
      { s: 'daeheon', t: '승진한 사람 누구예요! 일어나요, 일어나! 축하해요!', f: 'happy', if: 'promo_party', ifnot: 'banmal_daeheon' },
      { s: 'daeheon', t: '승진한 사람 누구야! 일어나, 일어나! 축하한다!', f: 'happy', if: 'banmal_daeheon' },
    ],
    taebeom: [{ s: 'taebeom', t: '명찰 바뀐 김에 한 잔 받아요. 축하해요, 진심으로.', f: 'smile', if: 'promo_party' }],
  },
  // 회식에 안 간 뒤 첫 출근 때 파트너가 전해 주는 한마디 (근무 중. 쉬는 날이 낄 수 있어 '어제'라고 하지 않는다)
  skipped: {
    seongdo: '회식 때 저 건배사만 네 번 했대요. 기억이 안 나요.',
    minjun: '회식이요. 집게는 끝까지 제가 잡았어요.',
    gwangsik: '회식 2차는 제가 냈습니다. 버릇이라서요.',
    gwancheol: '회식 때 남은 거 얼려 뒀어요. 이따 데워 먹어요.',
  },
};

const incidents: Loose = {
  // ================= 장비 고장 =================
  break_grill: {
    title: '그릴 불이 안 붙어요',
    notice: [
      '그릴이 딸깍 소리만 내고 불이 안 붙어요. 고칠 때까지 패티를 못 구워요.',
      '그릴이 또 식었어요. 점화기가 말을 안 들어요. 고칠 때까지 패티가 멈춰요.',
    ],
    hud: '그릴 고장',
    choices: REPAIR_CHOICES,
    say: { seongdo: '어, 불이 왜 안 붙죠? 제가 기계엔 좀 약해요…', minjun: '점화기예요. 가스는 나와요.', gwangsik: '기사 불러요. 시간이 돈입니다.', gwancheol: '손님, 패티가 조금 늦어요. 죄송해요.' },
    handoff: { seongdo: '해, 해 볼게요! 설명서 어디 있죠?', minjun: '…비켜 봐요. 금방 해요.', gwangsik: '기사 불렀어요. 제 카드로요.', gwancheol: '이런 건 좀 만져 봤어요. 줘 봐요.' },
    done: { seongdo: '붙었다! 저 방금 좀 멋있었죠?', minjun: '됐어요. 패티 올리세요.', gwangsik: '됐답니다. 영수증은 제가 챙겨요.', gwancheol: '불 올라왔어요. 손 조심해요.' },
    selfDone: '그릴에 다시 불이 붙었어요. 점화기가 손에 조금 익었어요.',
    riderSay: { daeheon: '그릴 섰어요? 손님한테 전화는 제가 할게요!', taebeom: '그릴이요? 끝나고 내가 한번 뜯어 볼게요.' },
  },
  break_fry: {
    title: '프라이어가 미지근해요',
    notice: [
      '프라이어 온도가 안 올라요. 고칠 때까지 감자튀김과 너겟을 못 튀겨요.',
      '기름이 또 식었어요. 온도계가 꿈쩍도 안 해요. 고칠 때까지 튀김이 멈춰요.',
    ],
    hud: '프라이어 고장',
    choices: REPAIR_CHOICES,
    say: { seongdo: '기름이 미지근해요. 이거 어디를 눌러요?', minjun: '온도가 안 올라요. 센서 같아요.', gwangsik: '눅눅한 건 못 팝니다. 기사 불러요.', gwancheol: '손님, 감자튀김은 조금만 기다려 주세요.' },
    handoff: { seongdo: '빨간 버튼… 맞겠죠? 눌러 볼게요!', minjun: '차단기가 내려갔어요. 올릴게요.', gwangsik: '전화 한 통이면 됩니다. 제가 내죠.', gwancheol: '과열 차단이 걸렸네요. 풀어 줄게요.' },
    done: { seongdo: '끓어요, 끓어! 박수 한 번만 쳐 줘요!', minjun: '온도 올라왔어요. 넣으세요.', gwangsik: '고쳤답니다. 밀린 것부터 튀겨요.', gwancheol: '이제 지글지글하네요. 고생했어요.' },
    selfDone: '프라이어 온도가 다시 올라요. 차단기 위치를 외웠어요.',
    riderSay: { daeheon: '감자튀김 늦어요? 괜찮아요, 제가 더 밟을게요!', taebeom: '기름 식었어요? 급할 거 없어요. 기다릴게요.' },
  },
  break_drink: {
    title: '음료기가 김이 빠졌어요',
    notice: [
      '음료기에서 탄산이 안 나와요. 고칠 때까지 음료를 못 따라요.',
      '음료기가 또 맹물만 내보내요. 고칠 때까지 음료가 멈춰요.',
    ],
    hud: '음료기 고장',
    choices: REPAIR_CHOICES,
    say: { seongdo: '어? 콜라가 그냥 설탕물이에요!', minjun: '탄산이 없어요. 가스통이에요.', gwangsik: '김 빠진 걸 돈 받고 팔 순 없죠.', gwancheol: '손님, 음료는 금방 드릴게요. 잠시만요.' },
    handoff: { seongdo: '가스통이 어느 쪽이죠? 일단 가 볼게요!', minjun: '밸브가 잠겼어요. 열면 돼요.', gwangsik: '업체 번호 있습니다. 비용은 제가요.', gwancheol: '호스가 꺾였네요. 이건 금방이에요.' },
    done: { seongdo: '톡 쏴요! 이거 제가 고친 거예요!', minjun: '탄산 나와요. 됐어요.', gwangsik: '됐네요. 첫 잔은 버리고 써요.', gwancheol: '거품 올라오네요. 이제 따라도 돼요.' },
    selfDone: '탄산이 다시 톡 쏴요. 밸브는 이제 눈 감고도 찾아요.',
    riderSay: { daeheon: '음료 안 돼요? 캔으로 바꿔 가도 되나 물어볼게요!', taebeom: '탄산이 나갔어요? 호스부터 봐요. 대개 그거예요.' },
  },
  break_cone: {
    title: '콘 기계가 얼어붙었어요',
    notice: [
      '콘 기계 노즐이 꽝꽝 얼었어요. 고칠 때까지 아이스크림 콘을 못 내요.',
      '콘 기계가 또 얼었어요. 레버가 안 내려가요. 고칠 때까지 콘이 멈춰요.',
    ],
    hud: '콘 기계 고장',
    choices: REPAIR_CHOICES,
    say: { seongdo: '레버가 안 내려가요! 힘으로는 안 되네요…', minjun: '얼었어요. 녹여야 돼요.', gwangsik: '제일 잘 나가는 게 멈췄네요. 기사 불러요.', gwancheol: '손님, 콘은 조금 걸려요. 괜찮으세요?' },
    handoff: { seongdo: '따뜻한 행주면 되나요? 해 볼게요!', minjun: '해동 버튼 있어요. 누르고 기다려요.', gwangsik: '이건 전문가 일이죠. 제가 부릅니다.', gwancheol: '노즐만 녹이면 돼요. 저 주세요.' },
    done: { seongdo: '나와요! 첫 콘은 제가 먹으면 안 돼요?', minjun: '녹았어요. 콘 돼요.', gwangsik: '돌아가네요. 줄 선 분부터 받죠.', gwancheol: '예쁘게 올라오네요. 다행이에요.' },
    selfDone: '콘 기계가 다시 돌아가요. 해동 버튼이 어디 있는지 알았어요.',
    riderSay: { daeheon: '콘 기계요? 아, 저 이따 하나 먹으려고 했는데요!', taebeom: '그 기계는 원래 잘 삐져요. 살살 달래야 돼요.' },
  },
  equip_replace: {
    title: '{station}, 새것으로 바꿀까요?',
    notice: ['{station} · 같은 장비가 또 섰어요. 새것으로 바꾸면 더는 고장 나지 않아요.'],
    hud: '장비 교체',
    choices: {
      sign: { label: '결재한다', result: '새 장비가 들어와요.' },
      ask: { label: '점장님께 건의한다', result: '점장님이 본사에 올려요.' },
      later: { label: '다음에 한다', result: '당분간 그대로 써요.' },
    },
    boss: {
      ask: '오경숙 점장이 수리 내역서를 넘기다 멈춘다. "그 기계 또 섰다면서요. 매일 쓰는 사람이 보기엔 어때요?"',
      first: '점장이 볼펜 끝으로 결재판을 두드린다. "본사에 올려는 볼게요. 기대는 반만 해요."',
      done: '점장이 서류에 도장을 찍는다. "다음 주에 새것 들어와요. 포장 비닐은 내가 뜯을 거예요."',
    },
  },

  // ================= 결근과 돌아온 날 =================
  absent: {
    title: '크루 한 명이 못 나와요',
    notice: ['오늘 파트너 한 명이 못 나온대요. 다른 크루와 일할지, 혼자 해 볼지 정해요.'],
    hud: '결근',
    choices: {
      sub: { label: '다른 크루와 근무한다', result: '다른 파트너를 골라요.' },
      solo: { label: '혼자 해 본다', result: '바쁘지만 수당과 숙련이 붙어요.' },
    },
    boss: '윤정태 매니저가 스케줄표에서 눈도 안 떼고 말한다. "오늘 한 명 결근이요. 대타 쓸지 혼자 할지 정해서 알려 줘요."',
    call: {
      seongdo: '성도의 메시지. "후배가 대회장에서 쥐가 났대요! 응급 지원 다녀올게요. 돌아가면 두 배로 뛸게요!"',
      minjun: '민준의 메시지. "열 남. 38.2. 오늘 못 감." 삼 분 뒤에 한 줄이 더 온다. "미안."',
      gwangsik: '광식의 메시지. "세무서. 가게 정리 서류가 하나 남았어. 오늘 빈 만큼은 내가 메울게."',
      gwancheol: '관철의 메시지. "집에 물이 새요. 아래층까지 샜대요. 미안해요, 배관만 잡고 얼른 돌아갈게요."',
    },
    solo: {
      daeheon: '혼자예요? 배달 쪽은 제가 다 칠게요!',
      taebeom: '혼자라면서요. 포장은 천천히 줘도 돼요.',
    },
  },
  absent_return: {
    title: '쉬었던 크루가 돌아왔어요',
    scene: {
      seongdo: [
        { n: '성도가 크루룸 문을 열자마자 허리를 구십 도로 접는다.' },
        { s: 'seongdo', t: '저 빠진 날 진짜 미안했어요! 후배는 멀쩡해요. 쥐 난 다리로 삼 등 했어요.', tb: '나 빠진 날 진짜 미안했어! 후배는 멀쩡해. 쥐 난 다리로 삼 등 했어.', f: 'smile' },
        { s: 'seongdo', t: '대신 나와 준 분한테도 인사했어요. 조 다시 짜느라 고생했다면서요.', tb: '대신 나와 준 분한테도 인사했어. 조 다시 짜느라 고생했다며.', f: 'smile', ifnot: 'inc_absent_solo' },
        { n: '성도가 가방에서 프로틴바 한 상자를 꺼내 내민다.', if: 'inc_absent_solo' },
        { s: 'seongdo', t: '혼자 버텼다면서요. 이건 사과예요. 초코 맛이고, 단백질 이십 그램!', tb: '혼자 버텼다며. 이건 사과야. 초코 맛이고, 단백질 이십 그램!', f: 'happy', if: 'inc_absent_solo' },
        { s: 'seongdo', t: '오늘은 제가 두 배로 뛸게요. 약속했잖아요.', tb: '오늘은 내가 두 배로 뛸게. 약속했잖아.', f: 'smile' },
      ],
      minjun: [
        { n: '민준이 마스크를 턱에 건 채 사물함 앞에 서 있다. 체온계를 내밀어 보인다.' },
        { s: 'minjun', t: '36.5. 이제 나와도 돼.', f: 'neutral' },
        { s: 'minjun', t: '나 대신 들어온 사람, 그릴 안 태웠대? …안 태웠으면 됐어.', f: 'neutral', ifnot: 'inc_absent_solo' },
        { n: '민준이 편의점 봉지를 내려놓는다. 삼각김밥 두 개와 바나나우유 하나다.', if: 'inc_absent_solo' },
        { s: 'minjun', t: '혼자 했다며. 김밥은 반씩 나눠 먹는 거고, 우유는 네 거야.', f: 'shy', if: 'inc_absent_solo' },
        { s: 'minjun', t: '…고마워. 나 없던 날 거.', f: 'shy' },
      ],
      gwangsik: [
        { n: '광식이 서류 봉투를 사물함에 넣고 잠근다. 셔츠 깃에 넥타이 자국이 아직 남아 있다.' },
        { s: 'gwangsik', t: '세무서 일은 끝났어. 도장 세 개 찍는 데 네 시간 걸리더라.', f: 'neutral' },
        { s: 'gwangsik', t: '대타 구했다며. 판단 빨랐네. 그런 건 기억해 둬.', f: 'smile', ifnot: 'inc_absent_solo' },
        { n: '광식이 카운터에 종이 가방을 올려놓는다. 백화점 지하에서 파는 샌드위치다.', if: 'inc_absent_solo' },
        { s: 'gwangsik', t: '혼자 돌렸다며. 먹어. 빚지고는 못 사는 성격이라.', f: 'neutral', if: 'inc_absent_solo' },
        { s: 'gwangsik', t: '오늘 계산대는 내가 일찍 열게.', f: 'neutral' },
      ],
      gwancheol: [
        { n: '관철이 평소보다 삼십 분 일찍 나와 있다. 홀 의자가 벌써 다 내려져 있다.' },
        { s: 'gwancheol', t: '갑자기 빠져서 미안했어요. 물은 잡았어요. 아래층 어르신이 괜찮다고 하셔서, 반찬만 두 통 드리고 왔네요.', f: 'smile' },
        { s: 'gwancheol', t: '대신 나온 분한테는 제가 따로 커피 샀어요. {name} 씨도 한 잔 받아요.', f: 'smile', ifnot: 'inc_absent_solo' },
        { n: '관철이 보자기에 싼 반찬통을 내민다. 아직 따뜻하다.', if: 'inc_absent_solo' },
        { s: 'gwancheol', t: '혼자 했다는 얘기 듣고 잠이 안 와서요. 장조림이에요. 밥은 크루룸 밥솥에 해 놨어요.', f: 'shy', if: 'inc_absent_solo' },
        { s: 'gwancheol', t: '오늘은 제가 좀 더 뛸게요. 쉬엄쉬엄 해요.', f: 'smile' },
      ],
    },
  },

  // ================= 신메뉴 출시 주간 =================
  new_menu_week: {
    title: '신메뉴 출시 주간이에요',
    notice: ['이번 주는 시즌 메뉴가 새로 나와요. 주문이 늘고 하나 팔 때마다 팁이 붙어요. 30개를 채우면 수당이 나와요.'],
    hud: '신메뉴 주간',
    choices: {
      basic: { label: '기본 멘트로 권한다', result: '응대 숙련이 조금 올라요.' },
      askPartner: { label: '파트너에게 멘트를 묻는다', result: '파트너와 조금 가까워져요.' },
      taste: { label: '시식 의견을 낸다', result: '의견 수당 5,000원을 받아요.' },
    },
    boss: '오경숙 점장이 조회에서 판촉 포스터를 흔든다. "본사 목표가 서른 개예요. 서른한 개 팔면 내가 아이스크림 쏴요."',
    say: {
      seongdo: '신메뉴 어떠세요? 단백질도 꽤 들었어요!',
      minjun: '신메뉴 있어요. 맛있어요. 진짜예요.',
      gwangsik: '신메뉴 드시죠. 값에 비해 남는 장사예요.',
      gwancheol: '저도 먹어 봤는데요, 이건 진짜 괜찮아요.',
    },
    target: '신메뉴 30개 달성 수당',
  },

  // ================= 회식 =================
  hoesik: {
    title: '오늘은 회식이에요',
    notice: ['마감하고 다 같이 밥을 먹으러 가요. 옆자리에 앉은 크루와 더 가까워져요.'],
    hud: '회식',
    card: { go: '회식 가기', sub: '오늘은 다 같이', skip: '오늘은 먼저 들어가기' },
    choices: {
      seat: { label: '옆자리에 앉는다', result: '옆자리 크루와 가까워져요.' },
      second: { label: '2차 간다 (체력 -1)', result: '다 같이 가까워져요. 체력을 1 써요.' },
      secondTreat: { label: '2차는 내가 쏜다 (4만 원, 체력 -1)', result: '40,000원과 체력 1을 써요. 다들 좋아해요.' },
      home: { label: '먼저 들어간다', result: '오늘은 여기까지 해요.' },
    },
    // 기본 조각은 1편(고깃집). editions 는 세 편 전부: 겪은 횟수로 돌려 쓴다 (편마다 open, arrive, pair, second 가 다르다)
    loc: HOESIK_GOGI.loc, place: HOESIK_GOGI.place,
    open: HOESIK_GOGI.open, arrive: HOESIK_GOGI.arrive, pair: HOESIK_GOGI.pair, second: HOESIK_GOGI.second,
    ...HOESIK_SHARED,
    editions: [HOESIK_GOGI, HOESIK_HOF, HOESIK_GUKBAP],
    // 'inc.hoesik.scene' 은 여는 지문(1편). 나머지 조각은 위의 키로 찾는다
    scene: HOESIK_GOGI.open,
  },

  // ================= 진상 손님 =================
  jinsang_choco: {
    title: '초코콘을 내놓으래요',
    hud: '초코콘 손님',
    choices: JINSANG_CHOICES,
    customer: [
      '모자를 눌러쓴 손님이 메뉴판을 탁 친다. "초코콘 주세요. 뒤에 숨겨 둔 거 있잖아요. 작년 여름에 내가 여기서 먹었다니까요?"',
      '정장 입은 손님이 만 원짜리를 올려놓는다. "초코콘 하나에 만 원. 이래도 없어요? …그럼 바닐라에 케첩이라도 뿌려 줘요."',
    ],
    handoff: {
      seongdo: ['초코콘을 기억해 주시다니, 진짜 단골이시네요!', '바닐라는 제가 제일 예쁘게 올려 드릴게요!'],
      minjun: ['창고 보고 왔어요. 초코콘은 없고 양파는 있어요.', '없는 걸 숨길 수는 없어요. 바닐라 드릴게요.'],
      gwangsik: ['없는 걸 기다리시면 손님 시간만 손해입니다.', '바닐라는 지금 바로 나와요. 그쪽이 이득이죠.'],
      gwancheol: ['저도 그 맛이 그리워요. 참 맛있었는데요.', '오늘은 바닐라 드세요. 본사엔 또 적어 낼게요.'],
    },
    done: { seongdo: '방금 응대, 교본에 실어도 되겠어요!', minjun: '…잘하네요. 저는 그렇게 못 해요.', gwangsik: '시간 안 끌고 끝냈네요. 잘했어요.', gwancheol: '고생했어요. 물 한 잔 마셔요.' },
    firm: '손님이 헛기침을 하더니 지갑을 도로 넣는다. "…그럼 바닐라 하나요." 영수증은 얌전히 받아 간다.',
  },
  jinsang_banmal: {
    title: '반말하는 손님이 왔어요',
    hud: '반말 손님',
    choices: JINSANG_CHOICES,
    customer: [
      '선글라스를 낀 손님이 턱으로 메뉴판을 가리킨다. "야, 저거 하나 빨리. 내 말 안 들려? 알바가 대답이 느려."',
      '손님이 번호표를 툭 내려놓고 손가락을 까딱인다. "거기 너. 이거 언제 나와. 내가 너만 할 땐 뛰어다녔어."',
    ],
    handoff: {
      seongdo: ['목소리가 쩌렁쩌렁하시네요! 주문이 한 번에 들려요!', '금방 준비할게요. 번호는 제가 크게 불러 드려요!'],
      minjun: ['"야"는 메뉴에 없어요. 번호로 말해 주세요.', '…이름이 궁금하신 거면, 하민준이에요.'],
      gwangsik: ['반말은 값을 더 받습니다. 농담이고요.', '주문은 존댓말이 제일 빨리 나와요. 뭘로 하시죠?'],
      gwancheol: ['많이 기다리셨죠. 제가 바로 봐 드릴게요.', '저희 크루들한테는 조금만 살살 부탁드려요.'],
    },
    done: { seongdo: '멘탈 근육 좋네요! 그걸 버티다니요.', minjun: '화 안 났어요? …대단하네요.', gwangsik: '감정 안 섞은 거, 그게 실력이에요.', gwancheol: '속상했죠. 끝나고 따뜻한 거 사 줄게요.' },
    firm: '손님이 까딱이던 손가락을 슬그머니 접는다. "…세트 하나 주세요." 오늘 처음 나온 존댓말이다.',
  },
  jinsang_refund: {
    title: '다 먹고 환불해 달래요',
    hud: '환불 손님',
    choices: JINSANG_CHOICES,
    customer: [
      '손님이 빈 포장지를 반듯하게 펴서 올린다. "환불해 주세요. 마지막 한 입까지 확인했는데 역시 별로였어요."',
      '손님이 감자튀김 한 가닥이 남은 상자를 내민다. "전부 눅눅했어요. 이게 증거예요. 콜라는 괜찮았으니까 콜라값은 빼고 돌려줘요."',
    ],
    handoff: {
      seongdo: ['끝까지 드셔 주셔서 감사해요! 쉽지 않거든요.', '환불은 어렵지만 다음엔 갓 나온 걸로 드릴게요!'],
      minjun: ['포장지는 환불이 안 돼요. 안에 든 게 없어서요.', '…남기신 게 있으면 그건 바꿔 드릴 수 있어요.'],
      gwangsik: ['드신 만큼은 값을 치르신 겁니다.', '환불은 안 됩니다. 음료 쿠폰은 드리죠.'],
      gwancheol: ['입에 안 맞으셨군요. 그건 정말 죄송해요.', '규정상 환불은 어렵고요, 의견은 꼭 전할게요.'],
    },
    done: { seongdo: '끝까지 웃었네요. 그게 제일 어려운 거예요.', minjun: '빈 포장지… 저는 받을 뻔했어요.', gwangsik: '규정대로 잘 끊었어요. 손해도 없고요.', gwancheol: '애썼어요. 저런 날도 있는 거죠.' },
    firm: '손님이 내밀었던 걸 도로 집어 든다. "…맛은 있었어요, 사실." 문이 조용히 닫힌다.',
  },
  jinsang_rider: {
    title: '라이더를 무시하는 손님이에요',
    hud: '무례한 손님',
    choices: {
      stepIn: { label: '내가 나선다', result: '대헌이 오래 기억해요.' },
      handoff: { label: '파트너에게 넘긴다', result: '파트너가 정리해 줘요.' },
      manual: { label: '매뉴얼대로 응대한다', result: '응대 숙련이 올라요.' },
    },
    customer: '픽업대 앞 손님이 헬멧 쓴 대헌을 위아래로 훑는다. "배달하는 사람이 왜 손님 줄에 서 있어? 딸배가 말이 많네. 저쪽으로 비켜."',
    // rider.daeheon 과 rider.hold 는 같은 줄(꾹 참고 받는 말). rider.thanks 는 내가 나서 준 뒤.
    rider: {
      daeheon: '포장 확인 중입니다. 금방 비켜 드릴게요.',
      hold: '포장 확인 중입니다. 금방 비켜 드릴게요.',
      thanks: ['와, 방금 뭐예요? 속이 다 뻥 뚫렸어요!', '고마워요, 진짜로요. 오늘 콜은 날아다닐게요!'],
    },
    handoff: {
      seongdo: ['저희 라이더는 저희 매장 자랑이에요!', '손님 버거도 이분들이 제일 따뜻하게 들고 가요.'],
      minjun: ['이 사람, 육 년간 음식 한 번도 안 쏟았어요.', '저는 그렇게 못 해요. 그 말은 취소해 주세요.'],
      gwangsik: ['저 친구 덕에 저희 매출 삼 할이 나옵니다.', '그런 말씀은 손님 격만 깎아요. 주문 도와 드리죠.'],
      gwancheol: ['손님, 저희 식구한테 그런 말씀은 곤란해요.', '주문하신 건 제가 따뜻할 때 챙겨 드릴게요.'],
    },
    manual: '매뉴얼대로 사과하고 주문을 내보낸다. 대헌은 말없이 봉투를 받아 들고, 헬멧 턱끈을 한 번 세게 당긴다.',
  },

  // ================= 주문, 본사, 날씨, 분위기, 재고, 단골 =================
  group_order: {
    title: '단체 주문 전화가 왔어요',
    notice: ['주문표 3장이 첫 피크가 지난 뒤에 한꺼번에 들어와요. 넉넉히 기다려 주고 팁도 커요.'],
    hud: '단체 주문',
    choices: {
      accept: { label: '받는다', result: '첫 피크 뒤에 3장이 와요.' },
      decline: { label: '정중히 거절한다', result: '오늘은 평소대로 가요.' },
    },
    boss: [
      '오경숙 점장이 수화기를 막고 묻는다. "길 건너 사무실에서 단체 간식이래요. 버거 열두 개, 받을 수 있겠어요?"',
      '점장이 수화기를 든 채 눈썹을 올린다. "축구 동호회래요. 경기 끝나고 열두 명이 먹을 거라는데, 받을래요?"',
    ],
    say: { seongdo: '왔다, 세 장! 호흡 맞춰서 한 세트씩 가요!', minjun: '세 장이네요. 패티부터 깔게요.', gwangsik: '큰 건입니다. 하나도 빼먹지 마요.', gwancheol: '천천히 해요. 기다려 주신대요.' },
    done: { seongdo: '단체 세트 완료! 오늘 운동 끝이에요!', minjun: '다 나갔어요. 안 밀렸어요.', gwangsik: '객단가 좋네요. 이런 건 또 받죠.', gwancheol: '다 보냈네요. 손목 좀 풀어요.' },
    riderSay: { daeheon: '단체요? 봉투 무거워도 한 번에 갑니다!', taebeom: '열두 개요? 짐칸 정리해 놓을게요.' },
  },
  hq_inspection: {
    title: '본사 점검이 나와요',
    notice: ['오늘 본사 점검관이 손님인 척 다녀가요. 평가 A 이상이면 통과 수당이 나와요.'],
    hud: '본사 점검',
    choices: {
      calm: { label: '평소대로 한다', result: '파트너가 처음부터 도와요.' },
      check: { label: '점검표를 한 번 더 본다', result: '폐기 한 번은 봐줘요.' },
    },
    boss: '오경숙 점장이 손 소독제 통을 줄 맞춰 세우다 돌아본다. "오늘 점검이에요. 모자 똑바로 쓰고… 밥은 먹었어요?"',
    say: { seongdo: '저분이에요. 수첩 든 분. 자세 펴요!', minjun: '저 사람이에요. 영수증을 읽어요.', gwangsik: '왔네요. 평소대로만 해요.', gwancheol: '오셨어요. 괜찮아요, 하던 대로요.' },
    pass: '점장이 점검표를 두 번 접어 주머니에 넣는다. "A네요. 뭐, 당연한 거죠." 콧노래가 주방까지 들린다.',
    fail: '점장이 점검표를 내려놓는다. "이번엔 좀 아쉽네요. 다음엔 더 잘하면 돼요. 밥은 챙겨 먹고 가요."',
    done: { seongdo: '갔어요! 이제 숨 쉬어도 돼요!', minjun: '갔어요. …손이 좀 떨렸어요.', gwangsik: '갔네요. 결과는 숫자로 나오겠죠.', gwancheol: '가셨어요. 다들 애썼어요.' },
    riderSay: { daeheon: '점검이요? 저 오늘 헬멧 닦고 왔어요!', taebeom: '점검 날은 다들 얼굴이 굳네요. 숨 쉬어요.' },
  },
  rain: {
    title: '비가 와요',
    notice: ['비가 와서 배달 주문이 몰려요. 매장은 조금 한산하고, 배달 팁이 더 붙어요.'],
    hud: '비 오는 날',
    choices: {
      towel: { label: '수건을 챙겨 준다', result: '라이더가 고마워해요.' },
      umbrella: { label: '우산을 빌려준다', result: '라이더가 꼭 돌려준대요.' },
      none: { label: '그냥 일한다', result: '포장에 집중해요.' },
    },
    rider: {
      daeheon: ['비 오면 콜이 터져요! 오늘 대목이에요!', '와, 쏟아지네! 포장 두 겹으로 부탁해요!'],
      taebeom: ['비 오네요. 이런 날은 천천히 가는 게 빨라요.', '젖은 김에 느긋하게 가죠. 포장만 꼼꼼히요.'],
    },
    towel: { daeheon: '오, 수건! 센스 뭐예요? 잘 쓸게요!', taebeom: '고마워요. 수건에서 좋은 냄새 나네요.' },
    umbrella: {
      daeheon: '우산이요? 저 헬멧 있는데… 아, 걸어갈 때 쓰라고요? 잘 쓰고 말려서 가져올게요. 꼭이요!',
      taebeom: '우산까지 주네요. 받으면 꼭 갚는 성격인데. 살 하나 안 휘게 쓰고 돌려줄게요.',
    },
    say: { seongdo: '비 오네요. 바닥 미끄러우니까 보폭 줄여요!', minjun: '비 와요. 매트 깔아 둘게요.', gwangsik: '비 오면 배달이 남습니다. 포장 챙겨요.', gwancheol: '우산꽂이 내놨어요. 라이더들이 걱정이네요.' },
  },
  slow_day: {
    title: '오늘은 한가해요',
    notice: ['오늘은 손님이 뜸해요. 한가한 틈에 뭘 할지 정해요.'],
    hud: '한가한 날',
    choices: {
      stock: { label: '재고를 채워 둔다', result: '선반이 가득 차요.' },
      chat: { label: '수다를 떤다', result: '파트너가 말을 걸어요.' },
      practice: { label: '조립 연습을 한다', result: '조립 숙련이 올라요.' },
    },
    say: {
      seongdo: ['손님이 없네요. 이럴 때 스트레칭이죠!', '조용하네요. 우리 종아리 좀 풀어요!'],
      minjun: ['…조용하네요. 그릴 닦을게요.', '손님 없어요. 냉장고 소리만 나요.'],
      gwangsik: ['한가하군요. 인건비 생각이 나네요.', '이 시간에 이 매출이면… 말을 말죠.'],
      gwancheol: ['한가하네요. 다리 좀 쉬어요.', '이런 날도 있어야죠. 물 마셔요.'],
    },
    // 지금 STORY.chats 와 같은 형식: q 질문, a [[대답, 호감도, 반응], …]
    chat: {
      seongdo: [
        { q: '제일 좋아하는 운동이 뭐예요?', a: [['걷기요', 1, '좋죠! 걷기는 배신을 안 해요.'], ['스쿼트요', 2, '대박. 지금 자세 봐 드릴까요?']] },
        { q: '단 거 좋아해요?', a: [['엄청요', 2, '저도요! 운동하는 이유가 그거예요.'], ['별로요', 1, '오, 식단 체질이네요. 부러워요!']] },
      ],
      minjun: [
        { q: '패티 몇 초에 뒤집어요?', a: [['감으로요', 1, '…감이요. 저는 세요. 사십이 초요.'], ['세면서요', 2, '저도요. 몇까지 세요? 궁금해서요.']] },
        { q: '고양이 좋아해요?', a: [['좋아해요', 2, '뒷골목에 한 마리 있어요. 이따 봐요.'], ['개가 좋아요', 1, '…개도 괜찮죠. 크니까요.']] },
      ],
      gwangsik: [
        { q: '월급 받으면 뭐부터 해요?', a: [['저금해요', 2, '좋은 습관이에요. 이율은 따져 봤어요?'], ['먹는 데 써요', 1, '먹는 건 투자죠. 아깝다고 생각 말아요.']] },
        { q: '장사 해 볼 생각 있어요?', a: [['조금요', 2, '그럼 계산대부터 봐요. 거기 다 있어요.'], ['전혀요', 1, '현명하네요. 밤잠은 지키겠어요.']] },
      ],
      gwancheol: [
        { q: '집밥은 자주 먹어요?', a: [['거의 사 먹어요', 1, '그러면 안 되는데요. 반찬 좀 싸 올게요.'], ['해 먹어요', 2, '기특하네요. 뭐가 제일 자신 있어요?']] },
        { q: '잠은 잘 자요?', a: [['잘 자요', 1, '다행이에요. 그게 제일 큰 복이죠.'], ['좀 설쳐요', 2, '따뜻한 차가 좋아요. 다음에 가져올게요.']] },
      ],
    },
    riderSay: { daeheon: '오늘 콜이 없네요? 저 창문이라도 닦을까요!', taebeom: '한가하네요. 이런 날 바이크 손보기 딱 좋아요.' },
  },
  stock_short: {
    title: '피클이 모자라요',
    notice: ['피클이 덜 들어왔어요. 오늘은 피클을 뺀 주문으로 받아요. 손이 조금 더 가요.'],
    hud: '피클 부족',
    choices: {
      without: { label: '오늘은 피클 없이 간다', result: '조립 숙련이 조금 올라요.' },
      errand: { label: '파트너가 사 온다', result: '파트너가 30초쯤 비워요.' },
    },
    boss: '윤정태 매니저가 발주서를 보며 말한다. "피클 한 통이 0으로 찍혔네요. 제 실수예요. 오늘은 빼고 받아요."',
    say: { seongdo: '피클 빼고요! 오늘은 저염식 데이네요!', minjun: '피클 없어요. 순서 헷갈리지 마요.', gwangsik: '피클 값은 그대로 받네요. 남는 장사죠.', gwancheol: '피클 없다고 제가 미리 말씀드릴게요.' },
    // 사러 나가며(errand) / 돌아오며(errandBack)
    errand: { seongdo: '마트까지 뛰어갔다 올게요! 삼 분이면 돼요!', minjun: '사 올게요. 금방요.', gwangsik: '제 카드로 사 오죠. 영수증은 매니저 줘요.', gwancheol: '시장 쪽이 싸요. 얼른 다녀올게요.' },
    errandBack: { seongdo: '다녀왔어요! 피클이랑… 바나나도 샀어요.', minjun: '피클이요. 큰 통으로 샀어요.', gwangsik: '제일 좋은 걸로 샀습니다. 비싼 거예요.', gwancheol: '사 왔어요. 덤으로 오이도 주셨어요.' },
  },
  regular: {
    title: '단골이 왔어요',
    hud: '단골 손님',
    choices: {
      greet: { label: '반갑게 인사한다', result: '팁을 두둑이 주고 가요.' },
      treatCone: { label: '콘 하나를 서비스한다', result: '내 돈 1,000원으로 사 줘요.' },
    },
    customer: [
      '택시 기사님이 카운터에 팔꿈치를 올린다. "어, {name} 씨 오늘도 있네. 늘 먹던 걸로요. 여기 불 켜진 거 보면 한 바퀴 다 돌았구나 싶어요."',
      '근처 미용실 사장님이 앞치마를 두른 채 들어온다. "{name} 씨, 머리 좀 길었네? 세트 둘, 포장이요. 소금은 살살, 알죠?"',
      '운동 가방을 멘 대학생이 숨을 고른다. "{name} 형, 저 오늘 하체 했어요. 더블치즈번 하나만요. 시험 끝나면 여기 지원할 거예요!"',
    ],
    friend: '지난번에 콘을 받아 간 단골이 캔 커피를 올려놓는다. "그때 그 콘, 아직도 생각나요. 오늘은 내가 살 차례죠."',
    say: { seongdo: '이름까지 불러 주시네요. 인기 많네요!', minjun: '단골이네요. …조금 부럽네요.', gwangsik: '단골 한 명이 광고 열 번보다 낫죠.', gwancheol: '얼굴 기억해 주는 손님, 참 고맙죠.' },
  },
};

// =====================================================================================
const growth: Loose = {
  promote: {
    // 점장이 승진을 알린다 (지문)
    boss: {
      crew: '오경숙 점장이 새 명찰을 내민다. "수습 딱지 뗐어요. 오늘부터 정식 크루예요. 잃어버리면 재발급 삼천 원이고요. …축하해요."',
      senior: '점장이 근무표의 이름 옆에 별 스티커를 붙인다. "시니어 크루예요. 별은 본사 규정에 없는데 내가 붙이고 싶어서 붙였어요. 떼지 마요."',
      trainer: '점장이 교육 일지 한 권을 건넨다. "트레이너예요. 한성도 씨랑 같은 줄에 서는 거죠. 가르치다 보면 본인이 제일 많이 배워요."',
      swing: '점장이 매장 열쇠 꾸러미를 손바닥에 올려 준다. "스윙매니저예요. 열쇠가 무겁죠? 그 무게만큼 시급에 넣었어요."',
      assistant: '점장이 자기 책상 옆에 의자를 끌어다 놓는다. "부점장이에요. 처음엔 번도 거꾸로 덮던 사람이… 아니에요. 눈에 뭐가 들어갔어요."',
    },
    // 스윙매니저가 될 때 윤정태 매니저의 반응 (지문)
    jeongtae: { swing: '윤정태 매니저가 스케줄표에서 고개를 든다. "인수인계는 오 분 전까지요." 그러고는 아주 잠깐, 고개를 끄덕인다.' },
    // 크루의 축하 (근무 밖 말투)
    cheer: {
      seongdo: {
        crew: [{ s: 'seongdo', t: '정식 크루 축하해요! 제 교육생 중에 제일 빨랐어요. 이건 진짜예요!', tb: '정식 크루 축하해! 내 교육생 중에 제일 빨랐어. 이건 진짜야!', f: 'happy' }],
        senior: [{ s: 'seongdo', t: '시니어라니! 이제 제가 자세 봐 줄 게 없네요. …그래도 볼 거예요.', tb: '시니어라니! 이제 내가 자세 봐 줄 게 없네. …그래도 볼 거야.', f: 'smile' }],
        trainer: [{ s: 'seongdo', t: '이제 같은 직급이네요, 트레이너님! 교육 일지 쓰는 법은 제가 알려 줄게요.', tb: '이제 같은 직급이네, 트레이너님! 교육 일지 쓰는 법은 내가 알려 줄게.', f: 'happy' }],
        swing: [{ s: 'seongdo', t: '스윙매니저님! 이제 제가 보고해야 되네요. 한성도, 오늘도 컨디션 최상이에요!', tb: '스윙매니저님! 이제 내가 보고해야 되네. 한성도, 오늘도 컨디션 최상이야!', f: 'happy' }],
        assistant: [{ s: 'seongdo', t: '부점장님…. 처음 앞치마 끈 묶어 준 게 엊그제 같은데요. 저 좀 울어도 돼요?', tb: '부점장님…. 처음 앞치마 끈 묶어 준 게 엊그제 같은데. 나 좀 울어도 돼?', f: 'tears' }],
      },
      minjun: {
        crew: [{ s: 'minjun', t: '명찰 바뀌었네. …잘 어울려.', f: 'smile' }],
        senior: [{ s: 'minjun', t: '시니어. 그릴 순서는 이제 네가 정해. 나는 따를게.', f: 'neutral' }],
        trainer: [{ s: 'minjun', t: '트레이너면 응대도 가르쳐? …나부터 가르쳐 줘.', f: 'shy' }],
        swing: [{ s: 'minjun', t: '스윙매니저. 그럼 스케줄도 네가 짜? …같은 조로 짜.', f: 'neutral' }],
        assistant: [{ s: 'minjun', t: '부점장. …멀어진 건 아니지? 그릴 옆자리는 그대로 비워 둘게.', f: 'shy' }],
      },
      gwangsik: {
        crew: [{ s: 'gwangsik', t: '수습 뗐네. 시급 오른 만큼 값을 해. 넌 할 것 같긴 해.', f: 'neutral' }],
        senior: [{ s: 'gwangsik', t: '시니어. 내 예상보다 이 주 빨라. 계산이 틀린 건 오랜만이야.', f: 'smile' }],
        trainer: [{ s: 'gwangsik', t: '트레이너. 이제 너한테도 배워야 되네. 한 선생 하나로도 벅찬데.', f: 'neutral' }],
        swing: [{ s: 'gwangsik', t: '스윙매니저. 나보다 한참 어린 상사가 둘이 됐네. …너라면 지시받을 만해.', f: 'smile' }],
        assistant: [{ s: 'gwangsik', t: '부점장. 내 사람 보는 눈은 아직 안 죽었네. 처음부터 그럴 줄 알았어.', f: 'smile' }],
      },
      gwancheol: {
        crew: [{ s: 'gwancheol', t: '정식 크루 됐네요. 축하해요. 첫 명찰은 사진 찍어 둬요, 나중에 보면 좋아요.', f: 'smile' }],
        senior: [{ s: 'gwancheol', t: '시니어 크루라니, 든든하네요. 그래도 밥은 계속 챙겨 먹어요.', f: 'smile' }],
        trainer: [{ s: 'gwancheol', t: '이제 선생님이네요. 저도 잘 좀 가르쳐 줘요. 포스기가 아직 어려워요.', f: 'smile' }],
        swing: [{ s: 'gwancheol', t: '스윙매니저님. 하하, 불러 보니까 좋네요. 열쇠 무거우면 제가 들어 줄게요.', f: 'happy' }],
        assistant: [{ s: 'gwancheol', t: '부점장이라니…. 제 일처럼 기뻐요. 오늘 밥은 제가 차릴게요.', f: 'happy' }],
      },
      daeheon: {
        crew: [{ s: 'daeheon', t: '오, 정식 크루! 이제 진짜 식구네요! 축하해요!', tb: '오, 정식 크루! 이제 진짜 식구네! 축하한다!', f: 'happy' }],
        senior: [{ s: 'daeheon', t: '시니어요? 와, 빠르다! 포장만 빠른 줄 알았더니 승진도 빠르네요!', tb: '시니어? 와, 빠르다! 포장만 빠른 줄 알았더니 승진도 빠르네!', f: 'happy' }],
        trainer: [{ s: 'daeheon', t: '트레이너님! 저도 가르쳐 줘요. 봉투 묶는 거, 그게 맨날 풀려요!', tb: '트레이너님! 나도 가르쳐 줘. 봉투 묶는 거, 그게 맨날 풀려!', f: 'smile' }],
        swing: [{ s: 'daeheon', t: '스윙매니저! 이제 제 콜도 봐 줘요? 좋은 콜만 줘요, 좋은 콜!', tb: '스윙매니저! 이제 내 콜도 봐 줘? 좋은 콜만 줘, 좋은 콜!', f: 'happy' }],
        assistant: [{ s: 'daeheon', t: '부점장님! 와, 저 지금 소름 돋았어요! 오늘 배달은 제가 두 배로 뛸게요!', tb: '부점장님! 와, 나 지금 소름 돋았어! 오늘 배달은 내가 두 배로 뛴다!', f: 'happy' }],
      },
      taebeom: {
        crew: [{ s: 'taebeom', t: '명찰 새 거네요. 수습 때가 귀여웠는데, 지금도 뭐 나쁘지 않아요.', f: 'smile' }],
        senior: [{ s: 'taebeom', t: '시니어네요. 이제 내가 말 놓으면 안 되는 직급인가? 원래 안 놨지만.', f: 'smile' }],
        trainer: [{ s: 'taebeom', t: '트레이너님, 바이크 정비도 가르쳐요? 아, 그건 내가 가르쳐야 되나.', f: 'smile' }],
        swing: [{ s: 'taebeom', t: '열쇠 받았네요. 그 꾸러미 소리 나면 이제 다들 허리 펴겠네. 축하해요.', f: 'smile' }],
        assistant: [{ s: 'taebeom', t: '부점장님. 높은 사람한테 장난치는 게 더 재밌는데, 잘됐네요.', f: 'smile' }],
      },
    },
    // 열린 재량의 안내
    unlock: {
      shiftLength: '출근 전에 오늘 근무를 짧게 할지 골라요.',
      promoMenu: '오늘 밀어 줄 메뉴를 하나 정해요. 주문이 늘고 팁이 붙어요.',
      riderSay: '오늘의 라이더를 바꿔 달라고 건의해요.',
      tasteSay: '신메뉴 출시 주간에 시식 의견을 내요.',
      repairSign: '장비가 고장 나면 바로 수리 기사를 불러요.',
      weekFocus: '월요일마다 이번 주 매장의 중점을 정해요.',
      goalBoost: '오늘의 목표를 이루면 보상을 절반 더 받아요.',
    },
  },
  review: {
    fail: {
      work: '근무 점수가 조금 모자라요. 평가가 좋은 날일수록 많이 쌓여요.',
      grade: '평가 평균이 조금 모자라요. 다음 심사에서 다시 봐요.',
      mastery: '숙련이 조금 모자라요. 구역 하나만 더 익혀요.',
    },
    relief: '평가는 이번에 봐줬어요. 꾸준히 나온 덕분이에요.',
    // 어려운 난이도로 한 주를 A 평균 이상으로 마친 주급날, 점장의 한마디 (처음 한 번)
    honor: {
      hard: '점장이 평가표를 다시 넘겨 본다. "제일 붐비는 주였는데요. 이건 명찰에 적어도 돼요."',
      expert: '점장이 평가표를 접어 주머니에 넣는다. "본사에 보내려고요. 이런 주는 나도 처음 봐요."',
    },
  },
  v5hello: [
    { n: '오경숙 점장이 두꺼운 근무 기록철을 덮는다. "그동안 일한 걸로 직급을 매겼어요. 빠뜨린 날은 없을 거예요."' },
    { n: '새 명찰과 급여 명세서가 나란히 놓인다. "오늘부터는 급여도 명세서로 나가요."' },
    { s: 'seongdo', t: '기록철 정리는 제가 도왔어요! {name} 씨 근무일이 제일 깔끔하더라고요.', tb: '기록철 정리는 내가 도왔어! {name} 근무일이 제일 깔끔하더라.', f: 'smile' },
  ],
  // 특기를 쓰는 순간의 외침 (근무 중, 두 벌)
  specialty: {
    seongdo: ['하나만 더! 하나만 더 가요!', '지금이에요! 마지막 세트, 버텨요!'],
    minjun: ['몰아 구울게요. 비켜 있어요.', '한 번에 갈게요. 받기만 해요.'],
    gwangsik: ['단골로 만들어 드리죠. 보세요.', '이 줄은 제가 책임집니다.'],
    gwancheol: ['잠시만요, 손님. 금방 돼요.', '조금만 기다려 주실래요? 곧이에요.'],
    rest: { gwancheol: '오늘은 좀 살살 할게요. 사흘째라서요.' },
  },
  // 호흡이 오른 날 정산의 한 줄 (근무 직후, 존댓말)
  teamwork: {
    seongdo: { 1: '오늘 호흡 좋았어요! 눈만 봐도 알겠던데요?', 2: '이제 제가 말하기 전에 움직이네요. 소름이에요!', 3: '우리 이제 한 몸 같아요. 아, 일할 때요!' },
    minjun: { 1: '…오늘은 안 부딪혔네요.', 2: '말 안 해도 돼서 편해요.', 3: '이제 뒤를 안 봐요. 거기 있는 거 아니까요.' },
    gwangsik: { 1: '손발이 맞기 시작하네요. 늦은 감은 있지만요.', 2: '설명이 줄었어요. 그게 제일 큰 절약이죠.', 3: '같이 서면 계산이 맞아요. 드문 일입니다.' },
    gwancheol: { 1: '오늘 같이 하기 참 편했어요.', 2: '이제 눈빛만 봐도 뭐가 급한지 알겠어요.', 3: '오래 같이 일한 사람 같아요. 고마워요.' },
    daeheon: { 1: '오, 오늘 포장 타이밍 딱이었어요!', 2: '제가 문 열면 봉투가 나와 있네요? 이거 뭐예요!', 3: '이제 헬멧 벗을 틈이 없어요. 최고예요, 진짜로요!' },
    taebeom: { 1: '오늘은 기다린 시간이 없었네요.', 2: '내 박자를 아네요. 일하기 편해요.', 3: '이쯤 되면 한 팀이죠. 말 안 해도요.' },
  },
  rider: {
    style: {
      daeheon: '한 번에 한 건씩 들어와요. 여유 있게 보내면 급행 팁이 붙어요.',
      taebeom: '두 건씩 붙어서 들어와요. 같이 보내면 묶음 팁이 붙어요.',
    },
  },
  gift: {
    give: '가방에서 꺼낸 선물을 건넨다. 포장지 안은 {item}.',
    seongdo: {
      favorite: [
        { s: 'seongdo', t: '프로틴 쿠키! 이거 제가 제일 좋아하는… 어떻게 알았어요?', tb: '프로틴 쿠키! 이거 내가 제일 좋아하는… 어떻게 알았어?', f: 'surprised' },
        { s: 'seongdo', t: '아껴 먹을게요. 운동 끝나고 딱 하나씩만요. …두 개씩.', tb: '아껴 먹을게. 운동 끝나고 딱 하나씩만. …두 개씩.', f: 'happy' },
      ],
      liked: [{ s: 'seongdo', t: '와, 제 취향이에요! 관찰력 좋은데요? 트레이너 해도 되겠어요.', tb: '와, 내 취향이야! 관찰력 좋은데? 트레이너 해도 되겠어.', f: 'happy' }],
      plain: [{ s: 'seongdo', t: '저 주는 거예요? 고마워요! 잘 쓸게요, 진짜로요.', tb: '나 주는 거야? 고마워! 잘 쓸게, 진짜로.', f: 'smile' }],
      again: [{ s: 'seongdo', t: '또 이거예요? 좋아요, 저 이제 이거 부자예요!', tb: '또 이거야? 좋아, 나 이제 이거 부자야!', f: 'smile' }],
    },
    minjun: {
      favorite: [
        { s: 'minjun', t: '…이 작가. 신간이네. 서점에서 들었다 놨다 했던 거야.', f: 'surprised' },
        { s: 'minjun', t: '범인 알아도 말하지 마. 다 읽으면 내가 먼저 말할게.', f: 'smile' },
      ],
      liked: [{ s: 'minjun', t: '이거 쓸 만해. …고마워. 다음 근무부터 쓸게.', f: 'smile' }],
      plain: [{ s: 'minjun', t: '나한테? 응. 받을게. 고마워.', f: 'neutral' }],
      again: [{ s: 'minjun', t: '이거 지난번에도 받았어. 하나는 사물함에 둘게. 두 군데 있으면 편해.', f: 'neutral' }],
    },
    gwangsik: {
      favorite: [
        { s: 'gwangsik', t: '…이거 고르느라 꽤 썼겠네. 안목이 있어.', f: 'surprised' },
        { s: 'gwangsik', t: '혼자 따기엔 아까운 거야. 딸 때 부를 테니까 그날은 비워 둬.', f: 'smile' },
      ],
      liked: [{ s: 'gwangsik', t: '취향을 아네. 받은 건 기억해 두는 편이야.', f: 'smile' }],
      plain: [{ s: 'gwangsik', t: '선물이라. 받는 쪽은 익숙하지 않은데. …고맙다.', f: 'neutral' }],
      again: [{ s: 'gwangsik', t: '같은 걸 또. 나쁘지 않아. 검증된 데 다시 넣는 거니까.', f: 'smile' }],
    },
    gwancheol: {
      favorite: [
        { s: 'gwancheol', t: '유자차네요. 겨울마다 제가 담그는데, 담가 둔 건 벌써 떨어졌거든요. 어떻게 알았어요?', f: 'surprised' },
        { s: 'gwancheol', t: '첫 잔은 같이 마셔요. 물 올려놓을게요.', f: 'happy' },
      ],
      liked: [{ s: 'gwancheol', t: '이런 걸 다 챙겨 줘요. 집에 두고 잘 쓸게요.', f: 'smile' }],
      plain: [{ s: 'gwancheol', t: '저한테요? 받기만 해서 어쩌죠. 고마워요, 잘 쓸게요.', f: 'shy' }],
      again: [{ s: 'gwancheol', t: '하하, 또 주네요. 지난번 것도 아까워서 아직 아껴 쓰고 있어요.', f: 'smile' }],
    },
    daeheon: {
      favorite: [
        { s: 'daeheon', t: '어?! 이거 라이딩 장갑이잖아요! 제 거 다 해진 거 봤어요?', tb: '어?! 이거 라이딩 장갑이잖아! 내 거 다 해진 거 봤어?', f: 'surprised' },
        { s: 'daeheon', t: '와, 손에 딱 맞아요! 저 오늘 이거 끼고 잘래요. 농담 아니에요!', tb: '와, 손에 딱 맞아! 나 오늘 이거 끼고 잘 거야. 농담 아니야!', f: 'happy' },
      ],
      liked: [{ s: 'daeheon', t: '오, 이거 좋은데요! 잘 쓸게요, 고마워요!', tb: '오, 이거 좋은데! 잘 쓸게, 고맙다!', f: 'happy' }],
      plain: [{ s: 'daeheon', t: '저 주는 거예요? 와, 뭐든 좋아요! 고마워요!', tb: '나 주는 거야? 와, 뭐든 좋아! 고맙다!', f: 'smile' }],
      again: [{ s: 'daeheon', t: '또요? 하하, 저 이거 모으는 사람 됐네요!', tb: '또? 하하, 나 이거 모으는 사람 됐네!', f: 'smile' }],
    },
    taebeom: {
      favorite: [
        { s: 'taebeom', t: '원두네요. 향 좋다. 내가 아침마다 직접 내려 마시는 건 어떻게 알았어요?', f: 'surprised' },
        { s: 'taebeom', t: '다음 근무 때 보온병에 담아 올게요. 첫 잔은 준 사람 몫이에요.', f: 'smile' },
      ],
      liked: [{ s: 'taebeom', t: '이건 좀 반칙인데. 내 취향을 누가 알려 줬어요?', f: 'smile' }],
      plain: [{ s: 'taebeom', t: '나한테 선물이요? 받는 건 오랜만이네. 잘 쓸게요.', f: 'smile' }],
      again: [{ s: 'taebeom', t: '또 이거네요. 나 이거 좋아하는 걸로 소문났나 봐요.', f: 'smile' }],
    },
  },
  date: {
    // 약속에서 내 지갑이 모자라 그 크루가 낸 뒤
    treated: {
      seongdo: [{ s: 'seongdo', t: '오늘은 제가 낼게요! 대신 다음에 러닝 한 번 같이 뛰어 줘요.', tb: '오늘은 내가 낼게! 대신 다음에 러닝 한 번 같이 뛰어 줘.', f: 'smile' }],
      minjun: [{ s: 'minjun', t: '내가 냈어. 신경 쓰지 마. 다음에 또 오면 돼.', f: 'neutral' }],
      gwangsik: [{ s: 'gwangsik', t: '계산은 끝났어. 오늘 건 내 장부에 적어 둘게. 이자는 안 받아.', f: 'smile' }],
      gwancheol: [{ s: 'gwancheol', t: '제가 냈어요. 괜찮아요, 같이 와 준 게 더 고마워서요.', f: 'smile' }],
      daeheon: [{ s: 'daeheon', t: '아 괜찮아요, 제가 냈어요! 오늘 팁 잘 나왔거든요. 다음에 떡볶이 사 줘요!', tb: '아 괜찮아, 내가 냈어! 오늘 팁 잘 나왔거든. 다음에 떡볶이 사 줘!', f: 'smile' }],
      taebeom: [{ s: 'taebeom', t: '벌써 냈어요. 지갑 넣어요. 다음 커피는 신입이 사는 걸로 하죠.', f: 'smile' }],
    },
  },
  // 야식 쏘기를 한 날, 근무 전의 한마디
  treat: {
    seongdo: [{ s: 'seongdo', t: '야식 잘 먹을게요! 오늘 그만큼 뛰어서 갚을게요!', tb: '야식 잘 먹을게! 오늘 그만큼 뛰어서 갚을게!', f: 'happy' }],
    minjun: [{ s: 'minjun', t: '야식 네가 샀다며. …잘 먹을게. 포장지는 내가 치울게.', f: 'smile' }],
    gwangsik: [{ s: 'gwangsik', t: '네가 쏜다고. 받아먹는 건 어색한데. …다음엔 내가 두 배로 내.', f: 'neutral' }],
    gwancheol: [{ s: 'gwancheol', t: '이렇게 다 챙겨 주면 어떡해요. 잘 먹을게요. 고마워요.', f: 'smile' }],
    daeheon: [{ s: 'daeheon', t: '야식이요? 와, 신입 최고! 저 두 개 먹어도 돼요?', tb: '야식? 와, 너 최고다! 나 두 개 먹어도 돼?', f: 'happy' }],
    taebeom: [{ s: 'taebeom', t: '야식까지 사 주고. 이러면 오늘 장난은 못 치겠네요. 잘 먹을게요.', f: 'smile' }],
  },
  // 오늘의 목표 ({n} 개수, {won} 금액)
  goals: {
    fast: '빠른 제공 {n}건',
    noclaim: '클레임 없이 마감하기',
    nowaste: '폐기 없이 마감하기',
    perfect: '완벽 조리 {n}번',
    gradeA: '평가 A 이상 받기',
    sales: '매출 {won} 넘기기',
    help: '파트너 도움 {n}번 받기',
    delivery: '배달 {n}건 보내기',
    cone: '콘 {n}개 내기',
    promo: '프로모션 메뉴 {n}개 팔기',
    special: '특기 쓰고 A 이상 받기',
  },
  // 난이도 (이름과 설명)
  difficulty: {
    title: '난이도',
    note: '어느 쪽이든 게임오버는 없어요.',
    normal: { name: '보통', desc: '손님도 평가도 딱 기본이에요. 처음이라면 여기서 시작해요.' },
    hard: { name: '어려움', desc: '손님이 더 자주 오고 덜 기다려요. 평가 기준도 2점 높아요. 한 주 내내 평균 A면 전용 명찰 문구가 열려요.' },
    expert: { name: '아주 어려움', desc: '피크타임이 정말 바쁘고 평가 기준도 4점 높아요. 한 주 내내 평균 A면 더 귀한 명찰 문구가 열려요.' },
  },
  // 매점의 물건 (이름과 한 줄 설명. 값과 효과는 data/shop.json)
  shop: {
    gimbap: { name: '삼각김밥', desc: '출근 전에 하나. 체력이 1 올라요.' },
    lunchbox: { name: '든든한 도시락', desc: '제대로 한 끼. 체력이 2 올라요.' },
    share: { name: '크루 간식 돌리기', desc: '체력이 1 오르고, 오늘 같이 일하는 크루와 가까워져요. 한 주에 한 번.' },
    treat: { name: '야식 쏘기', desc: '크루 모두와 조금씩 가까워져요. 한 주에 한 번.' },
    dessert: { name: '편의점 디저트', desc: '퇴근길에 하나 집어 온 달콤한 것.' },
    cake: { name: '조각 케이크', desc: '상자째 들고 가면 받는 사람이 먼저 웃어요.' },
    keyring: { name: '바이크 키링', desc: '열쇠에 달면 짤랑 소리가 나요.' },
    handcream: { name: '핸드크림', desc: '손 씻을 일이 많은 사람에게.' },
    novel: { name: '추리 소설 한 권', desc: '범인은 마지막 장에 나와요.' },
    cookie: { name: '프로틴 쿠키 세트', desc: '운동하는 사람이 반기는 간식.' },
    towel: { name: '스포츠 타월', desc: '땀 흘리는 사람에게 쓸모 있는 선물.' },
    yuja: { name: '유자차 세트', desc: '따뜻한 물만 부으면 되는 겨울 맛.' },
    grip: { name: '손목 보호대', desc: '손목을 많이 쓰는 사람에게.' },
    beans: { name: '핸드드립 원두', desc: '갓 볶아서 향이 진해요.' },
    gloves: { name: '라이딩 장갑', desc: '바람을 막아 주는 튼튼한 장갑.' },
    whisky: { name: '위스키 미니어처 세트', desc: '작은 병에 담긴 어른의 취향.' },
    pen: { name: '만년필', desc: '서명할 일이 많은 사람에게 어울려요.' },
    notebook: { name: '메모 수첩', desc: '다음에 올릴 재료를 조립대를 닫아도 알려 줘요.' },
    umbrella: { name: '접이식 우산', desc: '비 오는 날 라이더에게 빌려줄 수 있어요.' },
    battery: { name: '보조 배터리', desc: '근무 중 잡담에 대답할 시간이 6초 늘어요.' },
    timer: { name: '손목 타이머', desc: '조립대나 콘 기계를 보고 있어도 다 된 곳을 알려 줘요.' },
    regulars: { name: '단골 수첩', desc: '한마디 건넨 손님이 팁을 300원 더 줘요.' },
    insole: { name: '쿠션 깔창', desc: '지쳤을 때도 조리가 덜 느려져요.' },
    tag_white: { name: '기본 명찰' }, tag_brand: { name: '버터 옐로 명찰' }, tag_mint: { name: '민트 명찰' }, tag_cherry: { name: '체리 명찰' }, tag_sky: { name: '하늘 명찰' },
    ph_safe: { name: '오늘도 안전 근무' }, ph_fries: { name: '감자튀김은 타이밍' }, ph_choco: { name: '초코콘은 단종입니다' }, ph_peak: { name: '피크타임 생존자' }, ph_bunny: { name: '버니가 보고 있다' },
    ph_hard: { name: '바쁠수록 잘하는 사람', desc: '한 주 내내 어려움으로 일하고 평균 A 이상이면 열려요.' }, ph_expert: { name: '피크타임이 무서워하는 사람', desc: '한 주 내내 아주 어려움으로 일하고 평균 A 이상이면 열려요.' },
    mg_none: { name: '자석 없음' }, mg_star: { name: '별 자석' }, mg_bolt: { name: '번개 자석' }, mg_coin: { name: '동전 자석' }, mg_pin: { name: '핀 자석' },
    sv_bed: { name: '새 매트리스', desc: '허리가 편해져요. 누가 물으면 자랑해도 돼요.', title: '잘 자는 사람' },
    sv_trip: { name: '크루 엠티 경비', desc: '다 모으면 주말에 여섯 명이랑 강가로 놀러 가요.', title: '엠티 총무' },
    sv_scooter: { name: '중고 스쿠터', desc: '출근길이 달라져요. 라이더들이 한마디씩 해요.', title: '초보 라이더' },
    sv_room: { name: '이사 보증금', desc: '가게 근처로 이사할 돈을 모아요.', title: '이태원 주민' },
    nest: { name: '비상금 통장', desc: '100만 원을 따로 떼어 둬요. 넣을 때마다 통장 단계가 올라요.' },
  },
  // 화면 글자
  ui: {
    brief: {
      title: '오늘의 브리핑', partner: '오늘의 파트너', rider: '오늘의 라이더', news: '오늘의 소식', noNews: '오늘은 특별한 소식이 없어요.',
      goals: '오늘의 목표', goalPick: '목표를 하나 골라요.', shift: '근무 길이', start: '출근하기',
    },
    me: {
      title: '내 정보', rank: '직급', wage: '시급', next: '다음 직급까지', mastery: '업무 숙련', perkLocked: '숙련 {n}단계에 열려요',
      teamwork: '크루와의 호흡', teamworkEmpty: '같이 일하면 호흡이 쌓여요.', tag: '명찰 꾸미기',
    },
    shop: {
      title: '매점', snacks: '간식', gifts: '선물', gear: '내 장비', cosmetics: '꾸미기', savings: '큰 목표', wallet: '내 지갑',
      empty: '지금은 살 수 있는 게 없어요.', buy: '사기', owned: '갖고 있어요', giveTo: '누구에게 줄까요?',
      short: '{n}원 모자라요', needRank: '{rank}부터 살 수 있어요', giftDone: '이번 주엔 줬어요', full: '지금은 배불러요', weekDone: '이번 주엔 이미 했어요',
    },
    pay: {
      title: '이번 주 급여', base: '기본급', bonus: '평가 수당', tips: '팁', extra: '추가 수당', total: '받은 돈',
      review: '승진 심사', reviewPass: '심사 통과! 직급이 올랐어요.', reviewWait: '다음 심사는 다음 주예요.',
    },
    day: {
      title: '오늘의 성장', xp: '숙련 경험치', levelUp: '{station} 숙련이 올랐어요!', perkOpen: '새 편의가 열렸어요: {perk}',
      goalDone: '목표 달성!', goalMiss: '목표는 다음 근무에 다시 해 봐요.', teamUp: '{who} · 호흡이 올랐어요!', none: '오늘은 조용히 지나갔어요.',
    },
    incident: { title: '오늘의 사건', locked: '아직 고를 수 없어요', needWallet: '{n}원 모자라요', needRank: '{rank}부터 고를 수 있어요' },
  },
};

/** 사건·성장의 문장. 'inc.<사건 id>.…' 은 INCIDENT_LINES.inc 아래, 'growth.…' 은 INCIDENT_LINES.growth 아래에 있다. */
export const INCIDENT_LINES: Loose = { inc: incidents, growth };
STORY.incidents = incidents;
STORY.growth = growth;
