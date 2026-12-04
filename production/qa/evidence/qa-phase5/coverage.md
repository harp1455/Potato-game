# 5단계 관계 단계·연애 길·사건 커버리지 (2026-12-04)

명령: `npm run qa:long` 의 B·C 묶음. 판마다 주인공 이름이 달라 사건·목표 순서가 판마다 다르다(이름이 시드의 바탕). 판마다 한 크루에 집중하는 봇(파트너로 고르고, 마감 후 그 크루의 카드·이야기·약속을 먼저 잡는다)이 24주를 돈다. 고백 답에서 사귐(dating) · 친구(friend) · 보류(held, 다음 답에서 사귐) 가운데 방침대로 고르고, 다른 크루의 답은 friend.
장면이 '열렸다' = 실제 게임 흐름에서 그 장면이 끝까지 재생되어 저장에 본 기록(arcSeen · ensSeen · seen)이 남았다. 강제로 연 장면은 세지 않는다.

## 관계 단계에 처음 닿은 날 (totalDay = 근무일 수, 집중한 판 기준)

| 크루 | 단계 1 | 단계 2 | 단계 3 | 이야기 9 본 날 | 이야기(1~9) 본 수 | 사귐 길 | 친구 길 | 보류 길 | 이야기 9 → 첫 답 (근무일, AC-R10) |
|---|---|---|---|---|---|---|---|---|---|
| 성도 | 1 | 2 | 4 | 23 | 9 / 9 | dating (26일) | friend (21일) | dating (27일) | 3 / 3 / 3 |
| 민준 | 1 | 2 | 3 | 18 | 9 / 9 | none | none | none | 세 판 모두 답 장면이 안 열림 |
| 광식 | 1 | 2 | 3 | 15 | 9 / 9 | dating (19일) | friend (20일) | dating (25일) | 4 / 3 / 3 |
| 관철 | 1 | 2 | 3 | 13 | 9 / 9 | dating (16일) | friend (21일) | dating (23일) | 3 / 4 / 3 |
| 대헌 | 3 | 5 | 9 | 23 | 9 / 9 | dating (27일) | friend (31일) | dating (37일) | 4 / 4 / 4 |
| 태범 | 4 | 6 | 12 | 28 | 9 / 9 | dating (32일) | friend (26일) | dating (30일) | 4 / 4 / 4 |

크루별 24주 끝의 축 (사귐 판): 성도 신뢰 606 · 친밀 384 · 설렘 414 (호감 1404), 민준 신뢰 276 · 친밀 394 · 설렘 817 (호감 1487), 광식 신뢰 616 · 친밀 281 · 설렘 523 (호감 1420), 관철 신뢰 379 · 친밀 649 · 설렘 429 (호감 1457), 대헌 신뢰 123 · 친밀 182 · 설렘 166 (호감 471), 태범 신뢰 97 · 친밀 228 · 설렘 180 (호감 505).

민준 '신뢰 고르기' 판 (집중한 크루의 장면에서 신뢰가 설렘+6 보다 낮으면 신뢰가 가장 많이 오르는 선택): 길 none, 본 연애 길 장면 minjun_q 1번, 24주 끝 신뢰 273 · 친밀 393 · 설렘 802, 고백 답 0번.

길 칸: 24주 끝의 route 값 (괄호는 그 길에 처음 들어선 날). 마지막 칸은 사귐 / 친구 / 보류 판 각각의 '이야기 9 를 본 날 → 그 크루의 고백 답 장면에서 처음 고른 날' (design/gdd/relationships.md AC-R10: 평균 12일 안, 모두 25일 이하). 보류 판은 처음 답에서 보류하고 다시 열린 답에서 사귐을 고른다.

## 연애 길 장면 (크루별, 세 판을 합친 것)

### 성도 (14장면)

| 장면 | 사귐 판 | 친구 판 | 보류 판 |
|---|---|---|---|
| seongdo_q | · | · | · |
| seongdo_ans | 1번 | 1번 | 2번 |
| seongdo_rd1 | 1번 | · | 1번 |
| seongdo_rd2 | 1번 | · | 1번 |
| seongdo_rd3 | 1번 | · | 1번 |
| seongdo_rd4 | 1번 | · | 1번 |
| seongdo_rd5 | 1번 | · | 1번 |
| seongdo_dl1 | 8번 | · | 8번 |
| seongdo_dl2 | 16번 | · | 16번 |
| seongdo_anniv | 4번 | · | 4번 |
| seongdo_h1 | · | · | 1번 |
| seongdo_f1 | · | 1번 | · |
| seongdo_f2 | · | 1번 | · |
| seongdo_fl1 | · | 8번 | · |

열리지 않은 장면: `seongdo_q`

### 민준 (14장면)

| 장면 | 사귐 판 | 친구 판 | 보류 판 |
|---|---|---|---|
| minjun_q | 1번 | 1번 | 1번 |
| minjun_ans | · | · | · |
| minjun_rd1 | · | · | · |
| minjun_rd2 | · | · | · |
| minjun_rd3 | · | · | · |
| minjun_rd4 | · | · | · |
| minjun_rd5 | · | · | · |
| minjun_dl1 | · | · | · |
| minjun_dl2 | · | · | · |
| minjun_anniv | · | · | · |
| minjun_h1 | · | · | · |
| minjun_f1 | · | · | · |
| minjun_f2 | · | · | · |
| minjun_fl1 | · | · | · |

열리지 않은 장면: `minjun_ans`, `minjun_rd1`, `minjun_rd2`, `minjun_rd3`, `minjun_rd4`, `minjun_rd5`, `minjun_dl1`, `minjun_dl2`, `minjun_anniv`, `minjun_h1`, `minjun_f1`, `minjun_f2`, `minjun_fl1`

### 광식 (14장면)

| 장면 | 사귐 판 | 친구 판 | 보류 판 |
|---|---|---|---|
| gwangsik_q | 1번 | · | · |
| gwangsik_ans | 1번 | 1번 | 2번 |
| gwangsik_rd1 | 1번 | · | 1번 |
| gwangsik_rd2 | 1번 | · | 1번 |
| gwangsik_rd3 | 1번 | · | 1번 |
| gwangsik_rd4 | 1번 | · | 1번 |
| gwangsik_rd5 | 1번 | · | 1번 |
| gwangsik_dl1 | 8번 | · | 7번 |
| gwangsik_dl2 | 17번 | · | 16번 |
| gwangsik_anniv | 5번 | · | 4번 |
| gwangsik_h1 | · | · | 1번 |
| gwangsik_f1 | · | 1번 | · |
| gwangsik_f2 | · | 1번 | · |
| gwangsik_fl1 | · | 6번 | · |

열리지 않은 장면: 없음

### 관철 (15장면)

| 장면 | 사귐 판 | 친구 판 | 보류 판 |
|---|---|---|---|
| gwancheol_q | · | · | · |
| gwancheol_pre | 1번 | 1번 | 1번 |
| gwancheol_ans | 1번 | 1번 | 2번 |
| gwancheol_rd1 | 1번 | · | 1번 |
| gwancheol_rd2 | 1번 | · | 1번 |
| gwancheol_rd3 | 1번 | · | 1번 |
| gwancheol_rd4 | 1번 | · | 1번 |
| gwancheol_rd5 | 1번 | · | 1번 |
| gwancheol_dl1 | 6번 | · | 7번 |
| gwancheol_dl2 | 17번 | · | 16번 |
| gwancheol_anniv | 5번 | · | 4번 |
| gwancheol_h1 | · | · | 1번 |
| gwancheol_f1 | · | 1번 | · |
| gwancheol_f2 | · | 1번 | · |
| gwancheol_fl1 | · | 9번 | · |

열리지 않은 장면: `gwancheol_q`

### 대헌 (14장면)

| 장면 | 사귐 판 | 친구 판 | 보류 판 |
|---|---|---|---|
| daeheon_q | · | · | · |
| daeheon_ans | 1번 | 1번 | 2번 |
| daeheon_rd1 | 1번 | · | 1번 |
| daeheon_rd2 | 1번 | · | 1번 |
| daeheon_rd3 | 1번 | · | 1번 |
| daeheon_rd4 | 1번 | · | 1번 |
| daeheon_rd5 | 1번 | · | 1번 |
| daeheon_dl1 | 3번 | · | 4번 |
| daeheon_dl2 | 15번 | · | 14번 |
| daeheon_anniv | 4번 | · | 4번 |
| daeheon_h1 | · | · | 1번 |
| daeheon_f1 | · | 1번 | · |
| daeheon_f2 | · | 1번 | · |
| daeheon_fl1 | · | 3번 | · |

열리지 않은 장면: `daeheon_q`

### 태범 (14장면)

| 장면 | 사귐 판 | 친구 판 | 보류 판 |
|---|---|---|---|
| taebeom_q | · | · | · |
| taebeom_ans | 1번 | 1번 | 2번 |
| taebeom_rd1 | 1번 | · | 1번 |
| taebeom_rd2 | 1번 | · | 1번 |
| taebeom_rd3 | 1번 | · | 1번 |
| taebeom_rd4 | 1번 | · | 1번 |
| taebeom_rd5 | 1번 | · | 1번 |
| taebeom_dl1 | 3번 | · | 3번 |
| taebeom_dl2 | 14번 | · | 14번 |
| taebeom_anniv | 4번 | · | 4번 |
| taebeom_h1 | · | · | 1번 |
| taebeom_f1 | · | 1번 | · |
| taebeom_f2 | · | 1번 | · |
| taebeom_fl1 | · | 5번 | · |

열리지 않은 장면: `taebeom_q`

## 다인 장면 (모든 판 합산, 17장면)

| 장면 | 본 횟수 |
|---|---|
| ens_kube_night | 10 |
| ens_old_boss | 13 |
| ens_old_trainee | 7 |
| ens_rider_bet | 11 |
| ens_service_class | 8 |
| ens_tease_minjun | 259 |
| ens_money_pride | 3 |
| ens_dad_rider | 7 |
| ens_seat_war | 3 |
| ens_rumor | 4 |
| ens_week_bet | 60 |
| ens_picnic | 22 |
| ens_blackout_after | 23 |
| ens_karaoke | 1 |
| ens_rivals_friends | · |
| ens_sorry_ten_years | · |
| ens_quit_smoking_pt | 3 |

열리지 않은 다인 장면: `ens_rivals_friends`, `ens_sorry_ten_years`

## 사건 19종

| 사건 | 자연히 일어난 횟수 (A·B 22판 합) | 지정해 돌린 판 (C): 일어난 횟수 |
|---|---|---|
| break_grill | 47 | 1 |
| break_fry | 41 | 2 |
| break_drink | 40 | 1 |
| break_cone | 38 | 1 |
| equip_replace | 81 | 1 |
| absent | 80 | 1 |
| absent_return | 80 | 1 |
| new_menu_week | 48 | 1 |
| hoesik | 130 | 2 |
| jinsang_choco | 50 | 1 |
| jinsang_banmal | 37 | 1 |
| jinsang_refund | 42 | 1 |
| jinsang_rider | 17 | 1 |
| group_order | 79 | 2 |
| hq_inspection | 62 | 1 |
| rain | 117 | 2 |
| slow_day | 78 | 1 |
| stock_short | 58 | 1 |
| regular | 67 | 1 |

자연히 한 번도 안 일어난 사건: 없음. 지정 판(C)에서도 안 일어난 사건: 없음. C 판의 오류 0건, 멈춤 0건.

## 고백 답에서 고른 것 (판마다 처음 3개)

- cov-seongdo-dating: 26일 seongdo → dating [dating/held/friend]
- cov-seongdo-friend: 21일 seongdo → friend [dating/held/friend]
- cov-seongdo-held: 22일 seongdo → held [dating/held/friend]; 27일 seongdo → dating [dating/friend]
- cov-minjun-dating: 답 장면이 나오지 않았다
- cov-minjun-friend: 답 장면이 나오지 않았다
- cov-minjun-held: 답 장면이 나오지 않았다
- cov-gwangsik-dating: 19일 gwangsik → dating [dating/held/friend]
- cov-gwangsik-friend: 20일 gwangsik → friend [dating/held/friend]
- cov-gwangsik-held: 20일 gwangsik → held [dating/held/friend]; 25일 gwangsik → dating [dating/friend]
- cov-gwancheol-dating: 16일 gwancheol → dating [dating/held/friend]
- cov-gwancheol-friend: 21일 gwancheol → friend [dating/held/friend]
- cov-gwancheol-held: 16일 gwancheol → held [dating/held/friend]; 23일 gwancheol → dating [dating/friend]
- cov-daeheon-dating: 27일 daeheon → dating [dating/held/friend]; 66일 gwangsik → friend [friend]; 68일 taebeom → friend [friend]
- cov-daeheon-friend: 31일 daeheon → friend [dating/held/friend]; 72일 taebeom → friend [dating/held/friend]
- cov-daeheon-held: 29일 daeheon → held [dating/held/friend]; 37일 daeheon → dating [dating/friend]; 66일 gwangsik → friend [friend]
- cov-taebeom-dating: 27일 daeheon → friend [dating/held/friend]; 32일 taebeom → dating [dating/held/friend]
- cov-taebeom-friend: 25일 daeheon → friend [dating/held/friend]; 26일 taebeom → friend [dating/held/friend]
- cov-taebeom-held: 24일 taebeom → held [dating/held/friend]; 25일 daeheon → friend [dating/held/friend]; 30일 taebeom → dating [dating/friend]
- cov-minjun-steer: 답 장면이 나오지 않았다
