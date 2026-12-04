# 4단계 분기 장면 노출 확인표

날짜: 2026-12-04. 4단계 검증 지적을 고친 뒤 다시 돌린 결과다.

## 확인 방법

| 기호 | 방법 |
|---|---|
| **F** | 개발 서버(4542, `?debug=1`)에서 실제 엔진 함수를 돌렸다. 새 저장으로 시작해 `startEvent`/`startCard` 로 답 장면을 열고, 받기·보류·거절을 고른 뒤 날짜를 하루씩 넘기며 `pickArc` 가 고르는 장면을 기록했다. 스크립트는 4단계 기술 검증의 `flows.mjs` 이고, 포트와 출력 경로만 바꿨다. |
| **H** | 위와 같은 방식이다. 보류를 고른 뒤 날을 넘기며 `startEvent` 를 다시 불렀다(`held2.mjs`). |
| **E** | 개발 서버에서 `sceneOk` 와 `pickEns` 를 돌렸다. 새 게임 첫날, 그리고 조건을 맞춘 저장 두 가지로 봤다(`ens.mjs`). |
| **S** | 공개 빌드(`npm run build:public`, 4543)에서 `__gb.arc.startVN` 으로 장면을 실제로 열고 540x960, 432x960 으로 찍었다(`tools/qa/shots.mjs … p4-`). 파일 이름은 `<크기>_<번호>_<이름>.png` 이다. |
| **K** | 배포 빌드(dist, 4541)에서 키 입력으로 직접 들어갔다. |
| **T** | 자동 테스트로 확인했다. |

## 크루별 연애 길 (6명 공통 결과, F)

| 길 | 장면 id (크루 `<c>` 자리에 seongdo · minjun · gwangsik · gwancheol · daeheon · taebeom) | 결과 |
|---|---|---|
| 답 | `<c>_ans` | 6명 × 받기·보류·거절 18가지가 모두 열렸고, 고른 대로 길이 바뀌었다(dating / held / friend). F |
| 사귐 | `<c>_rd1` → `<c>_rd2` → `<c>_rd3`(갈등) → `<c>_rd4` → `<c>_rd5` → `<c>_anniv` | 6명 모두 18·19·26·27·31·36일째에 차례로 떴다. 두 번째 기념일은 56일째. F |
| 사귐 일상 | `<c>_dl2` (출근 전) | 6명 모두 20, 28, 34, 40, 46, 52, 58일째에 떴다. 6일 간격이다. 고치기 전에는 광식·관철·대헌·태범이 매일 떴다. F |
| 한 번에 한 사람 | 다른 크루 `setRoute(dating)` | 6명 모두 거부되고(`why: partner`) 그 크루는 friend 가 됐다. 다른 5명의 답 문은 friend 판으로 열린다. F |
| 반응 조각 | `react_*` | 사귀기 시작하면 6명 모두 반응 조각 5개가 쌓였다(`reactQ: 5`). F |
| 보류 | `<c>_h1` | 6명 모두 보류한 뒤 이 장면이 열렸다. F |
| 보류 뒤 다시 답 | `<c>_ans` (다시 열린 판) | 성도·태범(내가 먼저 꺼내는 카드)은 다시 열린 답에서 받기로 dating 이 됐다(F). 민준·광식·관철·대헌은 h1 → 일상 → 다시 열린 `<c>_ans` 순서로 와서 받기로 dating 이 됐다(H). |
| 거절 → 친구 | `<c>_f1` → `<c>_f2`(10일 뒤) → `<c>_fl1` | 6명 모두 18일째 f1, 28일째 f2, 29일째부터 fl1 이 떴다. 관계 이모지는 🙌 였다. F |

## 화면으로 본 장면 (S, `production/qa/evidence/narrative-phase4/`)

| 장면 id | 무엇을 봤나 | 파일 |
|---|---|---|
| `daeheon_ans` | 답 장면 첫머리 | `*_56_p4-ans-daeheon.png` |
| `daeheon_ans` | 받기 · 보류 · 거절 세 선택지 | `*_57_p4-ans-route.png` |
| `taebeom_ans` (partner=other 친구판) | 성도와 사귀는 중에 연 친구판. 바꾼 줄 "오늘은 내가 먼저 말할게요" | `*_58_p4-ans-friendver.png` |
| `gwangsik_rd2` (onShift) | 그릴 마감 근무 중의 선택지와 존댓말 줄 | `*_59_p4-rd2-onshift.png` |
| `seongdo_rd5` | 고친 위기 설정("저녁 수업까지 맡아 달래", "근무를 줄여야 돼") | `*_60_p4-rd5-seongdo.png` |
| `daeheon_f1` | 거절 다음 날 친구 길 | `*_61_p4-f1-friend.png` |
| `ens_rider_bet` | 대헌→태범 존댓말 + 형 | `*_62_p4-ens-rider.png` |
| `ens_dad_rider` | 관철 장면 뒤에 더한 대헌의 진지한 줄 바로 앞 | `*_63_p4-ens-dad.png` |
| `ens_kube_night` | 다인 장면 선택지 | `*_64_p4-ens-kube-choice.png` |
| `ens_picnic` | 주말 다인 장면(새로 연결함) | `*_65_p4-ens-picnic.png` |

## 다인 장면 (E, 일부 K·T)

| 장면 id | slot | 뜸 확인 | 다시 뜨나 |
|---|---|---|---|
| (새 게임 첫날) | morning / card | `pickEns('morning')` 은 null, 첫날 카드도 없음. 고치기 전에는 `ens_tease_minjun` 과 `ens_old_trainee` 가 떴다. E, T(flow.spec 첫 테스트) | — |
| `ens_kube_night` | card | 뜸. E, S | once |
| `ens_old_boss` | card | 3주차 새 저장에서 `sceneOk` true, 1주차에서는 false. E(`oldboss.mjs`) | once |
| `ens_old_trainee` | card | 뜸(2주차 이후). E | once |
| `ens_rider_bet` | card | 뜸. E, S | once |
| `ens_service_class` | card | 뜸. E | once |
| `ens_tease_minjun` | morning | 뜸(2주차 이후). E | 10일 뒤 다시 뜸 |
| `ens_money_pride` | card | 뜸. E | once |
| `ens_dad_rider` | card | 뜸. E, S | once |
| `ens_seat_war` | hoesik | 조건 맞춤(`sceneOk` true). E | once |
| `ens_rumor` | card | 사귀는 중 조건에서 뜸. E | once |
| `ens_week_bet` | card | 뜸. E | 10일 뒤 다시 뜸 |
| `ens_picnic` | weekend | 고치기 전에는 엔진이 이 slot 을 읽지 않았다. 이제 주급 화면 → 주말 사이에 뜬다. 배포 빌드에서 결과 → 주급 → Enter 로 열렸고, 끝까지 넘기면 주말 메뉴로 갔다. K(`picnic.mjs`), S | once |
| `ens_blackout_after` | morning | 뜸. E | once |
| `ens_karaoke` | hoesik | 조건 맞춤. E | 10일 뒤 다시 뜸 |
| `ens_rivals_friends` | card | 뜸. E | once |
| `ens_sorry_ten_years` | card | 뜸. E | once |
| `ens_quit_smoking_pt` | morning | 뜸. E | once |
| 회식 (`inc_hoesik`) | — | 배포 빌드(dist-single)에서 영업 → 정산 → 마감 후 → Digit1 로 열렸고 끝까지 가면 하루가 닫혔다. 고치기 전 코드에서는 이 테스트가 `TypeError: a.pickEns is not a function` 으로 실패하는 것을 봤다. T(growth.spec (f)) | — |

## 확인 못 한 것

- `ens_seat_war` 와 `ens_karaoke` 는 `sceneOk` 와 회식 열기를 따로 확인했다. 실제 회식에서 이 두 장면이 여는 장면으로 붙어 나오는 화면은 찍지 않았다.
- `*_fl1`(slot daily)은 F 에서 매일 골랐다. F 가 daily 자리를 단독으로 부르기 때문이다. 실제 게임에서는 일상 장면 묶음에 섞여 덜 본 것부터 나온다. 그 섞인 비율은 재지 않았다.
