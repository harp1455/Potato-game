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
| `slot` | `after` · `card` · `before` · `weekend` · `morning` · `hoesik` · `daily` · `date:<약속 종류>` | 어느 때 나오나 (아래) |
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
```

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
- `promise.keep`: `pick:<크루>` (출근 파트너로 고름), `after:<크루>` (퇴근 후 고름), `date:<크루>[:<종류>]`, `weekend:<크루>`. `days` 1~30. 지키면 신뢰 `promiseKeepTrust` 와 `<id>_kept`, 기한을 넘기면 서운함 +1 과 `<id>_broken`.
- `route`: `dating` 에는 `when: 'partner=none'`, `held` 에는 `when: 'route=none'` (보류는 크루당 한 번). 답 장면에는 받기(dating)와 거절(friend)이 둘 다 있어야 한다. 거절은 사이를 깨지 않는다: 동료·친구 길로 이어진다.
- 연인은 한 번에 한 사람. 엔진이 지킨다 (연인이 있는데 다른 크루가 dating 을 고르면 friend 가 된다).

### 치환

`{name}` (주인공. 조사가 바로 붙으면 `{name이}` `{name을}` `{name과}` `{name은}` 꼴로 써야 받침에 맞는다. `{name}이` 처럼 고정하면 경고), `{partner}` (지금 연인 이름. 조사는 `{partner이}` `{partner을}` `{partner과}` `{partner은}` 꼴로 쓰면 받침에 맞춘다), `{weeks}` (사귄 주 수).
`{partner…}` 를 쓰는 노드·장면은 조건에 `partner=other` 나 `partner=me` 가 있어야 한다 (C-11).

## 5. 말투와 수위 (검사기가 보는 것)

- 근무 중 대사는 전원 존댓말. 근무 밖: 민준·광식 반말, 관철·태범 존댓말, 성도·대헌은 `banmal_seongdo`/`banmal_daeheon` 뒤 반말이고 연애 길 장면의 `t` 는 반말로 쓴다 (C-9, 경고).
- 대헌 말투 금칙어 (C-10): 옛 줄은 경고, 새 장면은 오류. 대헌은 무뚝뚝해도 날이 서지 않게.
- 수위 (C-14, 오류): 입맞춤·성적 묘사 금지, 신체 접촉은 손·어깨·머리카락·옷깃까지. 태범의 근무 밖 일에 대한 단서 금지.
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
