# 대본 형식 (4단계: 연애 길, 반응 조각, 크루끼리 장면)

작가가 장면을 쓸 때 보는 형식표다. 규칙의 근거는 `design/gdd/relationships.md`(축, 조건, 부록 A~C),
`design/gdd/romance-branches.md`(연애 길), `design/gdd/crew-ensemble.md`(크루끼리), 말투는 `voice-guide.md`.
옛 장면(events, daily, before, weekend, dates, chats)의 형식은 그대로다. 여기 적은 키는 **더할 수 있는 것**이다.

검사는 `npm run check:content`. 오류가 하나라도 있으면 실패, 경고는 보여 주기만 한다.

## 1. 어디에 쓰나

| 무엇 | 파일 | 목록 |
|---|---|---|
| 크루별 연애 길 | `src/content/<크루>-romance.ts` | `STORY.arc.<크루>` |
| 반응 조각 (누가 사귀기 시작했을 때 다른 크루) | 같은 파일 | `STORY.react.<크루>` |
| 크루끼리·다인 장면 | `src/content/ensemble.ts` | `STORY.ensemble` |
| 화면 문구 (경로 표시, 약속 지킴/어김 줄, 잠긴 약속 안내, 6판 첫 안내) | `src/content/arc-common.ts` | `STORY.arcUi` |

파일은 이미 등록돼 있다 (`src/content/index.ts`). 새 파일을 만들면 거기에 `import './새파일';` 을 더한다.

### 작성 대기 칸 바꾸기

지금 칸은 모두 이런 모양이다.

```ts
{ id: 'seongdo_rd1', slot: 'weekend', when: 'route=dating', once: true, pending: '요지…', nodes: [] },
```

- `pending` 이 있으면 게임은 건너뛰고, 검사기는 "작성 대기" 로 센다.
- 쓸 때는 `pending` 을 **지우고** `loc`, `place`, `nodes` 를 채운다. `id`, `slot`, `gate`, `when`, `once` 는 설계서의 조건을 옮긴 것이니 그대로 둔다 (바꾸려면 설계서와 같이).
- 연애 길의 긴 장면 id 는 설계서의 `d1~d5` 가 아니라 **`rd1~rd5`** 다. 옛 일상 장면 id `<크루>_d1…` 과 겹치지 않게 바꿨다.

## 2. 장면의 키

| 키 | 값 | 뜻 |
|---|---|---|
| `id` | `<크루>_<이름>` (연애 길), `react_<크루>_…`, `ens_…` | 전체에서 하나 |
| `slot` | `after` · `card` · `before` · `weekend` · `morning` · `hoesik` · `daily` · `date:<약속 종류>` | 어느 때 나오나 (아래). 두 자리에서 나올 수 있으면 배열로 적는다: `['date:drink', 'after']` |
| `gate` | `ans` · `blocked` · `conflict` · `anniv` | 엔진이 따로 계산하는 문 (연애 길만) |
| `when` | 조건식 (3절) | 이 장면이 나올 수 있는 조건 |
| `once` | `true` | 한 번만 |
| `gapDays` | 0 이상 정수 | 한 번 본 뒤 다시 나오기까지 근무일. `before`·`weekend`·`card` 자리의 연애 길 장면과 모든 다인 장면은 `once` 나 `gapDays` 중 하나가 있어야 한다 (없으면 반복 노출 경고) |
| `onShift` | `true` | 근무 중에 벌어지는 연애 길 장면 (모든 크루가 주인공에게 존댓말. 검사기가 근무 밖 반말 규칙을 적용하지 않는다) |
| `card` | `{ label: '…' }` (30자 이하) | `slot: 'card'` 일 때 퇴근 후 목록에 뜨는 문구 |
| `cast` | 크루 id 2~4명 | 크루끼리 장면에 나오는 크루. 화자는 이 안에서만 (C-8) |
| `castRule` | `top2heart` · `partner+2` · `partners` · `all` · `today+2` | cast 를 그날 엔진이 정한다 |
| `on` | `dating` · `dating-hi` · `dating-lo` · `held` · `friend` · `anniv` | 반응 조각이 붙는 사건 |
| `about` | 크루 id | 반응 조각이 특정 크루에 대한 것일 때 |
| `tail` | `true` | 다른 반응 조각 뒤에 한 줄로 붙는다 |
| `soon` | `true` | 다인 장면 사이의 간격(`ensembleEvery`)을 기다리지 않는다. 내가 산 엠티처럼 바로 이어져야 하는 장면 |
| `edition` | `hof` · `gogi` | 회식 장면(`slot: 'hoesik'`)이 벌어지는 가게를 못 박는다 |
| `second` | `{ <크루>: { f, t, … } }` | 그 회식의 2차에서 할 말. 없으면 회식 사건의 2차 대사 |
| `loc`, `place`, `nodes`, `bonus` | 옛 형식 그대로 | |

slot:

| slot | 언제 |
|---|---|
| `after` | 퇴근 후 그 크루를 골랐을 때 (옛 이야기 다음 순서) |
| `card` | 퇴근 후 목록에 카드로 뜬다 (`card.label`) |
| `before` | 출근 전 (그날 파트너, 그다음 라이더) |
| `weekend` | 주말 (연애 길: 그 크루와의 주말 약속 자리. 다인 장면: 주말 메뉴 앞, 주급 화면 다음) |
| `morning` | 아침 브리핑 앞 (크루끼리) |
| `hoesik` | 회식 여는 장면 (크루끼리) |
| `daily` | 일상 장면 자리에 섞인다 (연애 길만) |

엔진이 읽는 자리는 연애 길이 `after`·`card`·`before`·`weekend`·`daily`·`date:<종류>`, 다인 장면이 `morning`·`hoesik`·`card`·`weekend` 다. 그 밖의 자리는 검사기가 오류로 잡는다.
| `date:<종류>` | 그 약속(`coffee`, `walk`, `meal`, `night`, `cinema` …)을 갔을 때 |

gate:

| gate | 열리는 때 |
|---|---|
| `ans` | 이야기 9 를 본 뒤 `ansDelay` 근무일, 호감도 `relR` 이상, 그 크루의 축 조건(`data/bonds.json` 의 `gate`)을 넘었을 때. 보류 뒤에는 `holdDays` 뒤 |
| `blocked` | 위와 같지만 축 조건을 못 넘었을 때 (막힘 조각) |
| `conflict` | 사귄 지 `conflictAfter` 일이 지나고 `<크루>_rd2` 를 봤거나, 서운함이 `conflictStrain` 이상 |
| `anniv` | 사귄 날부터 `anniversaryEvery` 일마다 |

크루별 축 조건은 대본이 아니라 `data/bonds.json` 의 `gate` 에 있다.

## 3. 조건식 `when`

쉼표는 **그리고**. `any(…)` 는 **또는** (안에 any 를 다시 넣거나 `!any` 는 안 된다).
주인 크루는 장면 주인 (연애 길은 그 크루, 크루끼리 장면은 없음). `@크루` 로 다른 크루를 본다.

| 항 | 예 | 뜻 |
|---|---|---|
| 값 비교 | `trust>=18`, `heart@daeheon>=14`, `strain<=4`, `aff>=44`, `rel>=3`, `close<10` | `trust` `close` `heart` `strain` `aff` `rel` |
| 차 | `diff(trust,heart)>=-6` | 두 값의 차 |
| 크루 전체 | `top2(heart)>=12`, `avg(aff)>=20` | 두 번째로 큰 값, 평균 |
| 표시 | `flag:dh_rest`, `!flag:tb_pried`, `flag:mj_*_kept` | `*` 는 아무 글자 |
| 약속 | `kept:mj_reply`, `broken:sd_plan` | `<id>_kept` / `<id>_broken` 표시 |
| 기억 | `mem:dh_defended<=14` | 그 표시를 세운 지 N 일 이내 (6판 이관 전 표시는 오래된 것으로 친다) |
| 본 장면 | `seen:daeheon9`, `!seen:x`, `ago:seongdo_f1>=10` | 이야기 n 은 `<크루>9` 처럼 |
| 길 | `route=dating`, `route!=friend`, `route@minjun=held` | `none` `held` `dating` `friend` |
| 연인 | `partner=me`, `partner=other`, `partner=none`, `partner!=none`, `partner=minjun` | |
| 사귄 날 | `since>=10` | 연인이 없으면 거짓 |
| 날짜 | `week>=2`, `day>=3`, `total>=20` | |
| 직급 | `rank>=senior` | `data/progression.json` 의 순서 |
| 크루 사이 | `bond(daeheon,minjun)>=12`, `rival(gwangsik,seongdo)>=3` | |
| 사건 횟수 | `inc:hoesik>=2` | |
| 근무조 | `shift=night`, `shift!=open` | `open` `middle` `close` `night` (마감 후 장면이면 방금 끝난 근무) |
| 계절 | `season=winter`, `season!=summer` | `spring` `summer` `autumn` `winter`. 4주마다 바뀌고 첫 달은 여름 |
| 체력 | `stamina<=2` | 내 체력 |
| 다투는 중 | `tense`, `!tense` | 주인 크루와 갈등(`_rd3`)을 봤고 화해 전, 또는 서운함이 크다 |

검사기가 잡는 것: 읽을 수 없는 식 (C-1), 어디서도 세우지 않는 표시 (C-2), 없는 장면 (C-3),
`route=dating,route=friend` 같은 모순 (C-4), 근무 중 칸(잡담)의 `route=dating`·`partner=me` (C-12).

## 4. 노드와 선택지에 더하는 키

옛 노드 (`n` 지문, `s`+`f`+`t`(+`tb`) 대사, `c` 선택지) 는 그대로다. 한 노드에는 그중 하나만.

### 노드

```ts
{ s: 'seongdo', f: 'smile', t: '…', when: 'partner=other' },            // 조건이 맞을 때만
{ s: 'daeheon', f: 'neutral', t: '기본 줄', alt: [                          // 위에서부터 첫 맞는 갈래
    { when: 'route=dating', t: '사귀는 중의 줄' },
    { when: 'mem:dh_defended<=14', t: '감싸 준 기억이 있을 때의 줄', f: 'shy' } ] },
{ n: '처음 볼 때의 지문', vary: [ { n: '두 번째' }, { n: '세 번째' } ] }, // 볼 때마다 돌아간다 (원래 → vary[0] → vary[1] → 원래 …)
{ s: 'minjun', f: 'neutral', t: '성도 씨는 안 하면 티 나요.', to: 'seongdo' },   // 듣는 사람 (검사기만 읽는다)
{ s: 'daeheon', f: 'flustered', t: '주문 맞죠? 감사합니다!', onShift: true },   // 근무 중에 하는 줄 (검사기만 읽는다)
{ s: 'gwangsik', f: 'smile', t: '정태한테는 말하지 마.', onShift: false },        // onShift 장면에서 근무가 끝난 뒤의 줄 (검사기만 읽는다)
```

**듣는 사람 `to`, 근무 중 줄 `onShift`** (2026-12-04, C-9). 둘 다 검사기만 읽는 표시다. 엔진(`src/narrative/arc.ts` `prepNodes`)은 노드를 펼쳐 복사할 뿐 모르는 키를 읽지 않으므로 화면·진행에 영향이 없다. 대사 노드(`s`)에만 쓴다.

- 검사기는 대사마다 **누구에게 하는 말인가**를 이 순서로 정한다 (2026-12-04 독립 검증 뒤 좁힘): ① `to` ② 대사 안에서 **부르는 자리**에 있는 부르는 말(이름 + `아/야`, 또는 이름·호칭 바로 뒤 문장부호: "대헌아", "형님,", "광식 씨.", "하민준,", 주인공은 "{name}," "{name} 씨," "신입,"). 부르는 자리는 줄·문장의 첫머리("아," "그리고" 같은 감탄사·이음말 뒤 포함)이거나 쉼표 뒤에서 문장을 끝맺는 자리("고마워요, 형님.")다. 줄 가운데 인용한 이름("어제 대헌아 하고 불렀더니")은 부르는 말이 아니다. 대헌의 "형님"은 문장 첫머리면 문장부호 없이도 태범을 부르는 말이지만, 바로 뒤에 조사가 붙거나("형님이·형님한테·형님 탓") 다음 어절이 조사로 끝나면("형님 바이크는") 가리키는 말로 본다("형님은요?"는 부르는 말). 한 줄에 부르는 말이 여럿이면 부르는 말마다 그 뒤 몫의 듣는 사람이 바뀌고, 몫마다 말끝을 따로 본다("대헌아, 비켜. {name} 씨, 이거 먹어." 의 뒤 몫은 주인공에게 하는 반말이라 경고) ③ 바로 앞 줄이 부르는 말(또는 `to`)로 이 화자를 불렀으면 그 사람에게 하는 **대답 한 줄**. 대답은 한 줄뿐이다: 그다음 줄은 누가 말하든 다시 ④로 간다. 대답 줄에 주인공을 가리키는 말(너·네가·니가·널·{name}·신입)이 있으면 주인공에게 하는 말로 본다 ④ 그 밖에는 주인공.
- 주인공에게 하는 말만 "주인공에게" 말씨 규칙(C-9)에 걸린다. 크루끼리 하는 말은 voice-guide.md 1장 크루끼리 표를 따르고, 검사기는 그중 **대헌 → 태범 반말 어미**만 경고한다. 줄 끝의 따옴표 인용("다음엔 그분이랑 같이 와.")은 화자의 말끝이 아니라서 인용 앞의 말끝을 본다. 태범의 "~네." 예외는 그 문장에 주인공을 가리키는 말이 없을 때만 쓴다("너 오늘 잘했네."는 경고).
- `to` 는 ②·③으로 판별이 안 되는 줄에만 적는다: "성도 씨는…", "형님이 언제…"처럼 호칭 뒤에 조사가 붙어(2인칭 대명사처럼 쓴 호칭 포함) 부르는 말로 안 잡히는 줄, 부르지 않은 채 이어지는 크루끼리 주고받기의 둘째 줄부터, 대답인데 "신입"을 3인칭으로 가리켜 주인공 표시에 걸리는 줄. 값은 다른 크루 id 또는 `'me'`(주인공. 부르는 말이 있어도 주인공에게 하는 말로 고정). 여럿에게 하는 말이면 **가장 높여야 할 사람**(예: 대헌이 태범과 주인공 둘에게 하는 말 → `'taebeom'`, 해요체). `to` 를 적은 줄도 부르는 줄처럼 다음 한 줄의 대답을 연다.
- `to` 는 판별을 끄는 스위치라 아래는 **오류**다: 장면에 없는 크루(cast·장면 주인·어느 줄의 화자·대사나 지문에 나오는 이름 어디에도 없음), 줄 안에 주인공을 부르는 말("신입," "{name} 씨,")이 있는데 다른 크루를 적은 것. `check:content` 요약의 `voiceTo` 에 `to` 를 쓴 줄 수가 나온다: 늘면 판별 규칙을 손볼 때다.
- `onShift: true` 는 근무 밖 장면 안에서 근무 중에 하는 줄 하나에 쓴다(예: 마감 십 분 전 픽업대에서 손님 응대하듯 하는 말). 장면 전체가 근무 중이면 장면 키 `onShift` 를 쓴다. 근무 중 줄(장면이든 줄이든)은 **모든 크루**가 주인공에게 반말 어미를 쓰면 경고다("근무 중 대사는 존댓말").
- `onShift: false` 는 장면 키 `onShift` 가 있는 장면에서 **근무가 끝난 뒤**의 줄에 쓴다(예: "마감이 끝난다." 지문 뒤의 줄, 평가 뒤 `bonus`). 그 줄은 근무 밖 규칙으로 본다. 장면이 `onShift` 가 아닌데 `false` 를 적으면 오류다.
- 틀린 값(모르는 크루, 자기 자신, 지문·선택지 노드에 붙임, `onShift` 가 true/false 가 아님)은 오류다.

### 선택지

```ts
{ t: '…', aff: 3, ax: { trust: 2, heart: 1 }, then: [ … ] },   // aff 는 ax 양수 합과 같아야 한다 (C-7)
{ t: '…', ax: { close: 1, strain: 1 }, then: [ … ] },          // strain 은 서운함 (호감도에 안 들어간다)
{ t: '…', axTo: { minjun: { trust: 1 } }, then: [ … ] },        // 다른 크루의 축
{ t: '…', pairTo: { 'daeheon|minjun': { bond: 1 } }, then: [ … ] }, // 크루 사이 값. 키는 사전순 'a|b'
{ t: '…', promise: { id: 'mj_reply', keep: 'pick:minjun', days: 5, memo: '…' }, then: [ … ] },
{ t: '…', when: 'partner=none', route: 'dating', then: [ … ] }, // 답 장면(<크루>_ans)에서만
{ t: '…', go: 'seongdo_rd2', then: [ … ] },                     // 이 장면 뒤에 이어서 볼 장면
```

- 축 값은 −4~4 정수, 한 선택지의 양수 합은 4 이하.
- `promise.keep`: `pick:<크루>` (출근 파트너로 고름), `after:<크루>` (퇴근 후 고름), `date:<크루>[:<종류>]` (퇴근 후 약속). 주말(`weekend`)은 쓰지 않는다: 주말 장면은 한 번씩만 나와서 지킬 길이 없을 수 있다. `days` 1~30. 지키면 신뢰 `promiseKeepTrust` 와 `<id>_kept`, 기한을 넘기면 서운함 +1 과 `<id>_broken`.
- `route`: `dating` 에는 `when: 'partner=none'`, `held` 에는 `when: 'route=none'` (보류는 크루당 한 번). 답 장면에는 받기(dating)와 거절(friend)이 둘 다 있어야 한다. 거절은 사이를 깨지 않는다: 동료·친구 길로 이어진다.
- 연인은 한 번에 한 사람. 엔진이 지킨다 (연인이 있는데 다른 크루가 dating 을 고르면 friend 가 된다).

### 치환

`{name}` (주인공. 조사가 바로 붙으면 `{name이}` `{name을}` `{name과}` `{name은}` 꼴로 써야 받침에 맞는다. `{name}이` 처럼 고정하면 경고), `{partner}` (지금 연인 이름. 조사는 `{partner이}` `{partner을}` `{partner과}` `{partner은}` 꼴로 쓰면 받침에 맞춘다), `{weeks}` (사귄 주 수. 오늘 끝난 주는 `{weeksDone}`).
`{partner…}` 를 쓰는 노드·장면은 조건에 `partner=other` 나 `partner=me` 가 있어야 한다 (C-11).

## 5. 말투와 수위 (검사기가 보는 것)

- 근무 중 대사는 전원 존댓말. 근무 밖: 민준·광식 반말, 관철·태범 존댓말(태범의 "~네." 끝맺음은 그대로 둔다), 성도·대헌은 `banmal_seongdo`/`banmal_daeheon` 뒤 반말이고 **자기** 연애 길 장면의 `t` 는 반말로 쓴다. 남의 연애 길에서 성도·대헌의 존댓말 `t` 는 플래그 전일 수 있어 괜찮지만 `tb` 나 `alt: [{ when: 'flag:banmal_<화자>', t: 반말 }]` 갈래가 있어야 한다 (C-9, 경고). 이 규칙은 주인공에게 하는 말에만 건다: 듣는 사람 판별은 4장 `to`. 대헌이 태범에게 반말 어미를 쓰면 경고.
- 사건 문장 키는 `inc.<사건>.say|handoff|done.<크루>` 대사만 근무 중 존댓말을 본다. `inc.<사건>.choices.<id>.label` 은 선택지 이름(주인공의 행동 서술)이라 보지 않는다.
- 대헌 말투 금칙어 (C-10): 옛 줄은 경고, 새 장면은 오류. 대헌은 무뚝뚝해도 날이 서지 않게.
- 수위 (C-14, 오류): 입맞춤·성적 묘사 금지, 신체 접촉은 손·어깨·머리카락·옷깃까지. 예외는 `<크루>_rd6`(첫 포옹·첫 입맞춤) 하나이고, 거기서도 짧고 담백하게만. 태범의 근무 밖 일에 대한 단서 금지.
- 같은 장면 안 같은 문장, 크루별 새 장면끼리 같은 대사 (C-13, 경고).

## 6. 분량 (경고, `--final` 이면 오류)

| 크기 | 해당 id | 본줄기 | 선택 |
|---|---|---|---|
| 긴 장면 | `ans`, `rd1~rd5` | 16~22줄 | 2번 |
| 중간 | `h1`, `f1`, `f2`, `pre` | 12~16줄 | 1~2번 |
| 조각 | 그 밖의 연애 길 | 4~8줄 | 0~1번 |
| 크루끼리 | `ens_*` | 9~20줄 | 1~2번 |
| 반응 조각 | `react_*` | 1~8줄 | 0~1번 |

선택지는 한 번에 2~3개. 크루마다 연애 길 14칸(`q`, `ans`, `rd1~rd5`, `h1`, `f1`, `f2`, `dl1`, `dl2`, `anniv`, `fl1`), 반응 조각 `dating-hi`·`dating-lo`, 크루끼리 장면 12개 이상 (그중 3인 이상 8개).

## 7. 엔진이 세워 주지 않아 장면이 세워야 하는 표시

축 조건이 읽지만 지금은 아무 장면도 세우지 않는 표시다. 해당 장면을 쓸 때 선택지의 `flag` 나 `promise` 로 세운다.

- `tb_pried` (태범의 밤일을 캐물음)
- `mj_reply`, `mj_open` 약속 (`kept:` 로 읽힌다)
- `gs_refuse2`

## 8. 2026-12-24 에 더한 규칙

- **근무 중 장면이 시각과 계절을 말하면 조건을 단다.** 지문에 시각("새벽 여섯 시"), 불 켜진 간판, 눈, 땀이 있으면 `shift`·`season` 조건이나 `alt` 갈래로 맞춘다. 출근 전 장면은 네 근무조 어디에서나 열린다.
- **같은 장면에서 고른 답의 표시를 바깥 줄이 읽지 않는다.** 노드의 `if`·`ifnot`·`when` 은 장면이 시작될 때 한 번 계산된다. 방금 고른 답에 이어지는 줄은 그 선택지의 `then` 안에 쓰고, `then` 안의 갈래는 `if` 가 아니라 `when` 으로 건다. 검사기가 오류로 잡는다(`gate`·`gapDays`·`once: false` 장면은 다시 볼 수 있어 뺀다).
- **친구로 정한 뒤의 갈래.** 설레는 장면은 `route!=friend` 로 막거나, 같은 자리에 `route=friend` 줄을 둔다. 약속 장면(`STORY.dates`)은 막을 수 없으므로 반드시 갈래를 둔다.
- **짧은 말의 형식과 길이(utf-16).** 근무 중 한마디 42자, 속마음 34자, 주간 평가 한 줄 72자, 답이 막혔을 때의 귀띔 44자까지. 한마디는 `{ base, r1, r2, r3, dating, tense }` 로 나눠 쓸 수 있고, 없는 판은 아래 단계로 내려간다. 다투는 동안에는 `tense` 만 쓴다.
- **크루마다 더 있는 장면**: `_rd6`(첫 포옹·첫 입맞춤), `_ts`(다투는 동안), `_care`(내가 지친 날), `_life`(큰 목표를 산 뒤), `minjun_past`(민준의 지난 일). 분량은 `_rd6` 만 중간 크기이고 나머지는 조각이다.
