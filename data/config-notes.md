# The values' notes

What `prototypes/golden-bun/config.js` said beside its values, kept here because `data/config.json`
holds no comments. The values themselves are in `data/config.json`.

- `seed`: every gameplay random call reads rng(), seeded from this (or ?seed= in the address)

---- 한 주와 하루 (초) ----
- `weekDays`: 한 주의 근무일
- `dayLen`: 1일차 근무 길이
- `dayLenGrow`: 그 주 안에서 하루마다 늘어나는 길이
- `peak1Start`: 첫 피크타임 시작
- `peak2Start`: 두 번째 피크타임 시작
- `peakLen`: 1일차 피크 길이
- `peakLenGrow`: 그 주 안에서 하루마다 늘어나는 피크 길이
- `clockRate`: 현실 1초에 흐르는 매장 시계 (분)

---- 메뉴가 열리는 날 (첫 출근부터 센 일수) ----
- `dayCone`: 아이스크림 콘
- `dayDouble`: 더블치즈번, 치즈, 케첩
- `dayDelivery`: 배달 주문 (라이더와 근무하면 첫날부터)
- `seasonWeek`: 시즌 메뉴가 시작되는 주
- `dayCustom`: '피클 빼기' 주문
- `recipeHintDays`: 이 날까지는 조립대에 레시피가 계속 보인다
- `recipePeek`: 그 뒤 '레시피 보기'를 누르면 보이는 시간 (초)

---- 손님 ----
- `spawnCalm`: 한산할 때 손님 간격 (초)
- `spawnPeak`: 피크타임 손님 간격 (초)
- `patienceCalm`: 한산할 때 인내심 (초)
- `patiencePeak`: 피크타임 인내심 (초)
- `patienceMin`: 인내심의 최저 (초)
- `fastFrac`: 인내심이 이만큼 남았으면 '빠른 제공'
- `gagChance`: 콘 주문이 초코콘 손님일 확률
- `bitChance`: 손님이 한마디 던질 확률
- `thanksChance`: 받아 간 손님이 한마디 남길 확률
- `customChance`: 골든번버거 주문이 '피클 빼기'일 확률
- `tutorialOrders`: 첫날에 손 안내를 해 주는 주문 수
- `guideIdle`: 첫날에 이만큼 손이 멈춰 있으면 다음에 누를 곳을 짚어 준다 (초). 연습을 한 사람도 받는다
주문 종류의 비중 (클수록 자주)
- `wBurger`: 골든번버거 단품
- `wSet`: 세트
- `wFries`: 감자튀김 단품
- `wCone`: 아이스크림 콘
- `wBurgerCone`: 버거 + 콘
- `wDouble`: 더블치즈번 단품
- `wDoubleSet`: 더블치즈번 세트
- `wSeason`: 시즌 메뉴 단품
- `wSeasonSet`: 시즌 메뉴 세트
배달 (라이더 두 명이 날마다 번갈아 맡는다)
- `riderPayMul`: 대헌이 맡은 날의 배달비 배율
- `riderAffPer`: 배달 이만큼마다 그날 라이더 호감도 +1
- `riderAffMax`: 하루에 배달로 오르는 라이더 호감도 한계
- `deliveryFee`: 배달 1건의 추가 매출 (원)

---- 구역 ----
- `grillTime`: 패티 굽는 시간 (초)
- `grillBatch`: 한 번에 굽는 패티 수
- `pattyMax`: 보관 가능한 패티
- `pattyStart`: 근무 시작 때 패티
- `fryTime`: 감자 튀기는 시간 (초)
- `fryBurn`: 다 튀겨진 뒤 타기까지 (초)
- `fryPerfect`: 다 튀겨진 뒤 이 안에 건지면 완벽 (초)
- `fryBatch`: 한 바구니 분량
- `friesMax`: 보관 가능한 감자튀김
- `drinkTime`: 음료 따르는 시간 (초)
- `drinkMax`: 보관 가능한 음료
- `partnerTask`: 파트너가 한 가지 일을 끝내는 시간 (초)
- `coopCook`: 파트너 담당 구역을 같이 쓸 때 내 조리 시간 배율 (담당이 옆에서 거들어 빨라진다)
- `coopRush`: 파트너가 하는 중인 일을 눌러 거들면 남은 시간에 곱하는 수
- `coopCone`: 콘 담당 파트너와 같이 콘을 쌓을 때 노즐 속도 배율
- `partnerPerfectEvery`: 파트너가 만든 감자튀김·콘 몇 번에 한 번이 완벽한가 (0 이면 없음)
파트너 도움 게이지: 차면 파트너를 터치해 가장 급한 주문의 메뉴를 받는다
- `helpCharge`: 게이지가 다 차는 시간 (초)
- `helpPeakMul`: 피크타임에 빨라지는 배율
- `helpItems`: 한 번에 만들어 주는 메뉴 수 (친근함부터 +1)
- `helpPatience`: 도와준 주문의 손님이 더 기다려 주는 시간 (초)
- `helpAuto`: 손님 인내심이 이 비율 아래면 파트너가 알아서 돕는다
- `eyeBefore`: 사귀는 크루와 근무하는 날, 피크 몇 초 전부터 눈이 마주치는가 (피크마다 한 번, `work.eye` 한마디)
- `eyeHelp`: 눈이 마주쳤을 때 차는 도움 게이지 (1 = 가득)
- `tenseHelpMul`: 다투는 중인 크루와 근무하는 날 도움 게이지가 차는 속도의 배율
- `tenseHelpLate`: 그날 파트너가 알아서 도우러 오는 것이 늦어지는 시간 (초)
- `autoDelay`: 파트너가 준비된 주문을 대신 내주기까지 (초)
- `stackMax`: 버거에 쌓을 수 있는 재료 수 (윗번 제외)
- `undoBase`: 누구나 쓰는 되돌리기 횟수 (근무마다). 조립 숙련 2단계의 횟수가 여기에 더해진다

---- 아이스크림 콘 (3단 쌓기) ----
- `coneSpeed`: 노즐이 1초에 왕복하는 횟수
- `coneTierUp`: 한 단 쌓을 때마다 빨라지는 비율
- `coneWeekUp`: 한 주 지날 때마다 빨라지는 비율
- `coneSpeedCap`: 노즐 속도 한계 (왕복/초)
- `coneAmp`: 노즐이 움직이는 폭 (px)
- `conePerfect`: 완벽 판정 폭 (px)
- `coneOk`: 성공 판정 폭 (px), 벗어나면 떨어진다
- `coneMax`: 보관 가능한 콘

---- 돈 (원) ----
- `setDiscount`: 세트 할인
- `tipFast`: 빠른 제공 팁
- `tipFries`: 완벽하게 건진 감자튀김 팁
- `tipCone`: 완벽한 콘 팁
- `wasteCost`: 폐기 1건 비용

---- 근무평가 (100점 만점) ----
- `perfectPts`: 완벽한 감자튀김·콘 한 번의 가산점
- `partnerPerfectMul`: 파트너가 만든 완벽한 것의 가산점 배율
- `perfectMax`: 완벽 가산점의 하루 상한 (점). `perfectPts` 1.5 면 내가 만든 것 다섯 개까지
- `wastePenalty`: 폐기 1건당 감점

---- 체력 ----
- `staminaStart`: 월요일 체력 (주말에 다 회복)
- `staminaDayCost`: 하루 근무로 닳는 체력
- `staminaSleep`: 자고 나면 회복
- `staminaLow`: 이 이하면 손이 느려짐
- `tiredSlow`: 지쳤을 때 조리 시간 배율
- `tiredHelpMul`: 지쳤을 때 도움 게이지가 차는 속도의 배율

---- 호감도 ----
- `affWork`: 같이 근무하면
- `affS`: 평가 S 보너스
- `affDaily`: 일상 장면 한 번
- `affWeekend`: 주말 약속 한 번 (호감 단계부터)
- `beforeRiderEvery`: 며칠에 한 번 출근 전 장면이 오늘의 라이더와의 장면이 되는가
근무 중 잡담과 퇴근 후 약속
- `chatAt`: 파트너가 말을 거는 시각 (근무 시작 뒤 초, 한산할 때만)
- `chatTime`: 대답을 기다려 주는 시간 (초)
- `affDate`: 처음 가 본 약속 한 번
- `affDateAgain`: 이미 가 본 약속 한 번
- `dateChance`: 신뢰 이상인 크루가 퇴근 후 먼저 청할 확률
- `dateStaMeal`: 같이 밥을 먹으면 체력
- `dateStaDrink`: 술을 마시면 체력
- `rel1`: 신뢰가 되는 호감도
- `rel2`: 친근함
- `rel3`: 호감
- `relRiderMul`: 라이더의 문턱(rel1~3, relR, friendBest)에 곱하는 수. 라이더는 만나는 자리가 적다

---- 읽기 ----
- `typeSpeed`: 글자가 나타나는 속도 (자/초)
---- 화면 연출 ----
- `uiPress`: 버튼이 눌렸다 돌아오는 시간 (초)
- `uiGap`: 목록이 차례로 나올 때의 간격 (초)
- `uiIn`: 요소 하나가 등장하는 시간 (초)
- `wipeTime`: 장면이 바뀔 때 가림막이 지나가는 시간 (초)
- `loadWait`: 시작 화면에서 그림과 폰트를 기다려 주는 최대 시간 (초). 지나면 덜 왔어도 진행한다
- `loadMin`: 불러오는 중 표시가 떠 있는 최소 시간 (초): 한 프레임만 번쩍이지 않게
- `titleLogoIn`: 시작 화면: 로고가 떨어져 앉는 시간 (초)
- `titleCrewIn`: 시작 화면: 크루 그림이 좌우에서 들어오는 시간 (초)
- `titleCrewSize`: 시작 화면에 서는 크루 그림의 한 변 (px)
- `settleStamp`: 정산: 등급 도장이 내려찍히는 시간 (초)
영업 화면의 연출 (보이기만 한다: 규칙과 판정에는 닿지 않는다)
- `fxPeakFade`: 피크타임에 위 표시줄이 체리색으로 바뀌는 시간 (초)
- `fxCoins`: 제공했을 때 매출 칸으로 날아가는 동전 수
- `fxStreakGap`: 이 시간 안에 이어서 제공하면 '연속' 으로 센다 (초). 표시만 한다
- `fxStreakMin`: '연속 N!' 태그가 뜨기 시작하는 횟수
- `fxStamp`: '완벽!' 도장이 떠 있는 시간 (초)
- `fxPlate`: 재료를 잘못 올렸을 때 접시가 흔들리는 시간 (초)
- `fxToastHold`: 나쁜 알림(폐기, 떠난 손님)을 다른 알림이 덮지 못하는 시간 (초). 그동안 온 알림은 뒤에 이어서 뜬다
- `cutinTime`: 도움과 특기 순간에 파트너 상반신이 화면을 가로지르는 시간 (초). 0 이면 없음
- `cutinCalm`: '흔들림·번쩍임 줄이기'를 켰을 때 제자리에서 떴다 사라지는 시간 (초). 0 이면 없음
- `rainLines`: 비 오는 날 창밖에 그리는 빗줄기의 수
- `playSmallW`: 무대 폭이 이보다 좁은 화면(CSS px)에서는 영업 화면의 작은 글자를 키운다
- `playSmallMul`: 그때 글자 크기에 곱하는 수
- `playChibiH`: 카운터에 선 파트너 치비의 키 (px). 크면 넷째 자리 손님을 가린다
대화 화면
- `vnCharSize`: 스탠딩 한 변의 길이 (px). 아래 끝은 대사 창이 덮는다
- `vnAutoWait`: '자동' 을 켰을 때 글자가 다 나온 뒤 다음 대사로 넘어가기까지 (초)
- `vnPickHold`: 고른 선택지가 브랜드색으로 채워지는 시간 (초). 그 뒤에 다음 대사가 나온다

---- 성도의 연습 교실 (새 게임에서 파트너를 고르기 전의 연습) ----
- `tutDim`: 스포트라이트 바깥을 덮는 남색의 진하기
- `tutDimSay`: 짚을 곳 없이 설명만 할 때의 진하기
- `tutMove`: 스포트라이트와 말풍선이 다음 자리로 옮겨 가는 시간 (초)
- `tutSayLock`: 설명이 뜬 뒤 이 시간 동안은 터치해도 넘어가지 않는다 (초)
- `tutCheer`: 칭찬 한마디가 떠 있는 시간 (초)
- `tutHelpFill`: 도움 게이지를 채워서 보여 주는 시간 (초)
- `tutFryHold`: 연습의 음료 단계: 음료를 누르기 전에는 감자튀김이 이만큼 덜 익은 채로 기다린다 (초)
- `tutSkipConfirm`: '건너뛰기'를 누른 뒤 한 번 더 눌러야 하는 시간 (초). 0 이면 바로 건너뛴다

---- 렌더링과 그림 메모리 (보이는 것과 성능에만 닿는다) ----
- `renderScaleMax`: 캔버스 해상도의 상한. 무대(720×1280)의 몇 배까지 (1.5 = 1080×1920). 그리는 비용은 픽셀 수에 비례한다
- `bleedDim`: 무대 밖 띠에 배경 그림을 넓혀 깔 때 덮는 어두운 겹의 세기
- `figCacheMax`: 코드로 그린 그림을 구워 둔 화면 밖 캔버스의 최대 수 (넘으면 오래 안 쓴 것부터 버린다)
- `measureCacheMax`: 기억해 두는 글자 폭의 수 (한 세대)
- `wrapCacheMax`: 기억해 두는 줄바꿈 결과의 수 (한 세대)
- `imgBudgetMB`: 풀어 쥐고 있을 그림의 크기 상한 (가로×세로×4 바이트로 센다)
- `imgIdleSec`: 상한을 넘었을 때, 이 시간 넘게 안 쓴 그림부터 풀어 준다
- `imgFadeIn`: 빈 자리로 보였던 그림이 도착해 나타나는 시간 (초)

---- 소리, 진동, 설정 화면 (규칙에는 닿지 않는다) ----
- `sfxLevel`: 효과음 버스의 세기. 설정의 효과음 음량(0~100)에 곱한다: 기본 음량 80 × 1.25 = 1 (예전과 같은 크기)
- `sfxGap`: 같은 효과음을 다시 낼 수 있는 가장 짧은 간격 (초). 한 프레임에 겹쳐 터지지 않게 한다
- `sfxVoices`: 동시에 살아 있을 수 있는 효과음 음의 수. 넘으면 새 소리를 내지 않는다
- `blipVol`: 대사 글자가 나올 때의 소리 세기. 0 이면 소리 없음
- `blipGap`: 대사 소리 사이의 가장 짧은 간격 (초)
- `bgmLevel`: 배경음 버스의 세기. 설정의 배경음 음량(0~100)에 곱한다. 0 이면 배경음을 아예 틀지 않는다
- `bgmFade`: 장면이 바뀔 때 배경음이 사라지고 나타나는 시간 (초)
- `hapticTap`: 확인 진동의 길이 (ms). 0 이면 없음
- `hapticOk`: 제공 성공·도장 진동의 길이 (ms)
- `hapticBad`: 실패 진동 한 번의 길이 (ms). 두 번 울린다
- `hapticGap`: 진동 사이의 가장 짧은 간격 (초)
- `textSlow`: 대사 속도 '느림'의 배율 (`typeSpeed` 에 곱한다. '보통'은 1)
- `textFast`: 대사 속도 '빠름'의 배율
- `vnBigText`: '대사 글자 크게'를 켰을 때 대사의 글자 크기 (지문은 2 작게). 36 까지는 가장 긴 대사도 세 줄 안에 든다
- `vnBigLine`: 그때의 줄 간격
- `setRepeatWait`: 설정 화면에서 좌우 키를 누르고 있을 때 이어서 움직이기 시작하는 시간 (초)
- `setRepeatGap`: 그 뒤 한 칸씩 움직이는 간격 (초). 슬라이더 확인음의 간격이기도 하다

---- 화면 부품과 연출 (보이는 것에만 닿는다. 규칙은 design/ui/design-system.md) ----
- `uiFast`: 눌림과 사라짐의 시간 (초)
- `uiPop`: 강조할 때 한 번 튀는 시간 (초)
- `uiCount`: 숫자가 굴러 올라가는 시간 (초)
- `fadeTime`: 대화 장면에 들어가고 나올 때 남색에서 밝아지는 시간 (초)
- `popFrom`: 팝업이 뜰 때 처음 줄어 있는 폭 (0.06 = 94% 크기에서 시작)
- `pillAlpha`: 그림 위에 얹는 어두운 알약(장소, 관계, 자동·넘기기, 뜨는 글자)의 불투명도
- `vnBoxAlpha`: 대사 창의 불투명도. 낮추면 스탠딩이 더 비친다
- `vnBandTop`, `vnBandBottom`: 대화 화면 위·아래에 까는 남색 띠의 세기. 배경 위 글자가 안 읽히면 올린다
- `vnSpeakScale`: 말하는 동안 스탠딩이 커지는 폭 (0.012 = 1.2%)
- `vnNarrDim`: 지문이 나오는 동안 스탠딩을 남색으로 덮는 세기
- `chibiBreath`, `chibiBreathSec`: 치비가 숨쉴 때 세로로 늘어나는 폭과 한 번 숨쉬는 시간 (초)
- `chibiWorkSec`, `chibiWorkTilt`: 일하는 치비가 까딱이는 주기 (초)와 기울기 (라디안)
- `chibiHop`: 치비가 폴짝 뛰는 높이 (px)
- `figLine`: 코드로 그린 그림(손님, 음식, 가게)의 선 굵기 배율. 받은 치비의 굵은 선과 맞출 때 올린다
- `chibiSat`: 받은 치비의 채도 배율. 1 이면 그대로, 낮추면 코드로 그린 그림 쪽으로 가라앉는다
- `custArrive`: 손님이 들어설 때 커졌다 돌아오는 폭
- `serveRing`: 제공 성공(민트)·손님이 떠남(체리)을 알리는 고리의 반지름. 0 이면 없음


---- 4단계 관계 (design/gdd/relationships.md 7절, 표 데이터는 data/bonds.json) ----
- `relR`: 고백 답 장면이 열리는 호감도
- `ansDelay`: 이야기 9 뒤 답 장면까지 근무일. 그 뒤에 다녀온 약속 한 종류마다 하루씩 줄고, 하루는 남는다
- `holdDays`: 보류 뒤 답 장면이 다시 열리기까지 근무일
- `heartHigh`: 질투·마음 접기 반응의 설렘 문턱
- `friendBest`: 친구 길에서 🙌 → 🤝 가 되는 친밀
- `strainMax`: 서운함 상한
- `strainDecayEvery`: 같이 근무한 날 몇 번에 서운함 1 이 주나
- `strainEmoji`: 관계 이모지 🤨 가 뜨는 서운함
- `strainMind`: 속마음이 서운함 판으로 바뀌는 서운함
- `missEvery`: 연인이 근무한 날 다른 크루를 고른 횟수 몇 번마다 서운함 +1
- `conflictAfter`, `conflictStrain`: 갈등 장면이 열리는 사귄 날 수, 서운함
- `promiseKeepTrust`: 약속을 지켰을 때 신뢰(호감도도 같이)
- `promiseMax`: 열린 약속 상한(크루당 1개)
- `anniversaryEvery`: 연인 기념일 조각 간격(근무일)
- `dayScenesMax`: 하루 크루 장면(마감 후 + 출근 전 + 반응 조각) 한도
- `ensembleEvery`: 다인 카드가 뜨는 최소 간격(근무일)
- `pairBondMax`, `pairRivalMax`: 크루 사이 우정·경쟁 상한
- `lineCap`: 근무 중 같은 한마디가 한 근무에 나오는 횟수
- `vnCardHold`: '오늘부터 1일' 화면이 멈춰 있는 시간 (초). 그동안은 눌러도 안 넘어간다
- `vnCardDim`: '오늘부터 1일' 화면에서 배경이 가라앉는 세기 (사람은 그대로 밝다)
- `seasonLen`, `seasonStart`: 창밖의 계절이 바뀌는 주 수, 첫 주의 계절 (0 봄, 1 여름, 2 가을, 3 겨울). 시즌 메뉴와는 따로다
- `gapScale`: 재등장 간격(data/bonds.json gap)에 곱하는 수. 0 이면 간격 규칙을 끈다(3단계와 같은 장면 고르기)
