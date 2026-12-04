# 3단계 성장·경제·사건 모의 (2026-12-04)

`node tools/qa/sim.mjs` 의 출력이다. 실제 영업을 돌린 것이 아니라 규칙 함수(src/game/)에 **가정한 영업 결과**(tools/qa/growth-sim.ts 의 MODEL: 등급별 하루 제공 수·팁·경험치 집계)를 넣어 계산한 값이다. 실제 플레이에서 잰 숫자가 아니다.

## node tools/qa/sim.mjs 16 --spend design

인자: 16주, 시드 7, 난이도 normal, 파트너 rotate, 등급 design, 지출 design, 선택 first

| 주 | 심사 뒤 직급 | 근무 점수 | 하루 제공 | 등급 | 기본급 | 평가 수당 | 팁 몫 | 사건·목표 수당 | 주급 | 바로 받은 돈 | 지출 | 산 것 | 지갑 | 숙련 합(구역별) | 사건 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 크루 ▲ | 50 | 24 | BABAB | 262,500 | 14,000 | 24,100 | 0 | 300,600 | 51,000 | 142,000 | 별 자석, 번개 자석, 동전 자석, 핀 자석, 감자튀김은 타이밍, 초코콘은 단종입니다, 피크타임 생존자, 버니가 보고 있다, 버터 옐로 명찰, 민트 명찰, 체리 명찰, 하늘 명찰, 메모 수첩, 접이식 우산, 보조 배터리 | 239,600 | 7 (1111111) | rain |
| 2 | 크루 | 100 | 26 | BABAB | 275,000 | 14,000 | 26,100 | 20,000 | 335,100 | 50,000 | 558,000 | 새 매트리스 | 66,700 | 14 (2222222) | new_menu_week, hoesik, regular |
| 3 | 시니어 크루 ▲ | 150 | 27 | AABAA | 275,000 | 18,000 | 26,800 | 0 | 319,800 | 84,000 | 217,000 | 손목 타이머 | 253,500 | 16 (2222233) | break_drink, rain, jinsang_refund |
| 4 | 시니어 크루 | 200 | 29 | AABAA | 295,000 | 18,000 | 29,000 | 0 | 342,000 | 45,000 | 108,000 | - | 532,500 | 21 (3333333) | stock_short, hoesik, jinsang_banmal |
| 5 | 시니어 크루 | 250 | 30 | AABAA | 295,000 | 18,000 | 30,100 | 0 | 343,100 | 40,000 | 168,000 | - | 747,600 | 23 (3333344) | break_grill, regular |
| 6 | 트레이너 ▲ | 300 | 31 | AABAA | 295,000 | 18,000 | 31,000 | 0 | 344,000 | 99,000 | 120,000 | 단골 수첩 | 1,070,600 | 24 (4333344) | break_drink, equip_replace, stock_short |
| 7 | 트레이너 | 350 | 32 | AABAA | 320,000 | 18,000 | 31,600 | 0 | 369,600 | 70,000 | 1,368,000 | 크루 엠티 경비 | 142,200 | 28 (4444444) | absent, absent_return, hoesik |
| 8 | 트레이너 | 400 | 30 | AABAA | 320,000 | 18,000 | 30,300 | 0 | 368,300 | 30,000 | 108,000 | - | 432,500 | 30 (4444455) | slow_day, break_grill, equip_replace |
| 9 | 트레이너 | 450 | 32 | AABAA | 320,000 | 18,000 | 32,000 | 0 | 370,000 | 15,000 | 168,000 | - | 649,500 | 31 (5444455) | stock_short |
| 10 | 스윙매니저 ▲ | 500 | 32 | AABAA | 320,000 | 18,000 | 32,000 | 0 | 370,000 | 126,000 | 153,000 | 쿠션 깔창 | 992,500 | 31 (5444455) | group_order, hq_inspection, break_fry |
| 11 | 스윙매니저 | 550 | 31 | AABAA | 355,000 | 18,000 | 30,900 | 0 | 403,900 | 31,000 | 168,000 | - | 1,259,400 | 32 (5445455) | slow_day, hoesik |
| 12 | 스윙매니저 | 600 | 32 | AABAA | 355,000 | 18,000 | 32,000 | 0 | 405,000 | 45,000 | 108,000 | - | 1,601,400 | 35 (5555555) | rain, break_drink, equip_replace |
| 13 | 스윙매니저 | 650 | 32 | AABAA | 355,000 | 18,000 | 31,500 | 10,000 | 414,500 | 51,000 | 1,968,000 | 중고 스쿠터 | 98,900 | 37 (5555566) | slow_day, hq_inspection |
| 14 | 스윙매니저 | 700 | 32 | AABAA | 355,000 | 18,000 | 32,000 | 0 | 405,000 | 20,000 | 108,000 | - | 415,900 | 37 (5555566) | break_fry, equip_replace, absent |
| 15 | 스윙매니저 | 750 | 32 | AABAA | 355,000 | 18,000 | 32,000 | 0 | 405,000 | 48,000 | 168,000 | - | 700,900 | 38 (6555566) | absent_return, jinsang_rider, break_cone |
| 16 | 부점장 ▲ | 800 | 32 | AABAA | 355,000 | 18,000 | 32,000 | 20,000 | 425,000 | 244,000 | 108,000 | - | 1,261,900 | 38 (6555566) | new_menu_week, jinsang_banmal |

사건: 80일 가운데 40일 (주마다 2.50건), 가장 긴 연속 3일, 가장 긴 조용한 날 4일
종류별: hoesik 4, equip_replace 4, rain 3, break_drink 3, stock_short 3, slow_day 3, new_menu_week 2, regular 2, jinsang_banmal 2, break_grill 2, absent 2, absent_return 2, hq_inspection 2, break_fry 2, jinsang_refund 1, group_order 1, jinsang_rider 1, break_cone 1

## node tools/qa/sim.mjs 12 --spend none

인자: 12주, 시드 7, 난이도 normal, 파트너 rotate, 등급 design, 지출 none, 선택 first

| 주 | 심사 뒤 직급 | 근무 점수 | 하루 제공 | 등급 | 기본급 | 평가 수당 | 팁 몫 | 사건·목표 수당 | 주급 | 바로 받은 돈 | 지출 | 산 것 | 지갑 | 숙련 합(구역별) | 사건 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 크루 ▲ | 50 | 24 | BABAB | 262,500 | 14,000 | 24,100 | 0 | 300,600 | 51,000 | 0 | - | 381,600 | 7 (1111111) | rain |
| 2 | 크루 | 100 | 26 | BABAB | 275,000 | 14,000 | 26,100 | 20,000 | 335,100 | 50,000 | 0 | - | 766,700 | 14 (2222222) | new_menu_week, hoesik, regular |
| 3 | 시니어 크루 ▲ | 150 | 27 | AABAA | 275,000 | 18,000 | 26,800 | 0 | 319,800 | 84,000 | 0 | - | 1,170,500 | 16 (2222233) | break_drink, rain, jinsang_refund |
| 4 | 시니어 크루 | 200 | 29 | AABAA | 295,000 | 18,000 | 29,000 | 0 | 342,000 | 45,000 | 0 | - | 1,557,500 | 21 (3333333) | stock_short, hoesik, jinsang_banmal |
| 5 | 시니어 크루 | 250 | 30 | AABAA | 295,000 | 18,000 | 30,100 | 0 | 343,100 | 40,000 | 0 | - | 1,940,600 | 23 (3333344) | break_grill, regular |
| 6 | 트레이너 ▲ | 300 | 31 | AABAA | 295,000 | 18,000 | 31,000 | 0 | 344,000 | 99,000 | 0 | - | 2,383,600 | 24 (4333344) | break_drink, equip_replace, stock_short |
| 7 | 트레이너 | 350 | 32 | AABAA | 320,000 | 18,000 | 31,600 | 0 | 369,600 | 70,000 | 0 | - | 2,823,200 | 28 (4444444) | absent, absent_return, hoesik |
| 8 | 트레이너 | 400 | 30 | AABAA | 320,000 | 18,000 | 30,300 | 0 | 368,300 | 30,000 | 0 | - | 3,221,500 | 30 (4444455) | slow_day, break_grill, equip_replace |
| 9 | 트레이너 | 450 | 32 | AABAA | 320,000 | 18,000 | 32,000 | 0 | 370,000 | 15,000 | 0 | - | 3,606,500 | 31 (5444455) | stock_short |
| 10 | 스윙매니저 ▲ | 500 | 32 | AABAA | 320,000 | 18,000 | 32,000 | 0 | 370,000 | 126,000 | 0 | - | 4,102,500 | 31 (5444455) | group_order, hq_inspection, break_fry |
| 11 | 스윙매니저 | 550 | 31 | AABAA | 355,000 | 18,000 | 30,900 | 0 | 403,900 | 31,000 | 0 | - | 4,537,400 | 32 (5445455) | slow_day, hoesik |
| 12 | 스윙매니저 | 600 | 32 | AABAA | 355,000 | 18,000 | 32,000 | 0 | 405,000 | 45,000 | 0 | - | 4,987,400 | 35 (5555555) | rain, break_drink, equip_replace |

사건: 60일 가운데 30일 (주마다 2.50건), 가장 긴 연속 3일, 가장 긴 조용한 날 4일
종류별: hoesik 4, rain 3, break_drink 3, stock_short 3, equip_replace 3, regular 2, break_grill 2, slow_day 2, new_menu_week 1, jinsang_refund 1, jinsang_banmal 1, absent 1, absent_return 1, group_order 1, hq_inspection 1, break_fry 1

## node tools/qa/sim.mjs 12 --grades S:1,A:5,B:3,C:1 --spend design --choice random

인자: 12주, 시드 7, 난이도 normal, 파트너 rotate, 등급 S:1,A:5,B:3,C:1, 지출 design, 선택 random

| 주 | 심사 뒤 직급 | 근무 점수 | 하루 제공 | 등급 | 기본급 | 평가 수당 | 팁 몫 | 사건·목표 수당 | 주급 | 바로 받은 돈 | 지출 | 산 것 | 지갑 | 숙련 합(구역별) | 사건 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 크루 ▲ | 50 | 24 | SBABA | 262,500 | 18,000 | 24,100 | 0 | 304,600 | 51,000 | 142,000 | 별 자석, 번개 자석, 동전 자석, 핀 자석, 감자튀김은 타이밍, 초코콘은 단종입니다, 피크타임 생존자, 버니가 보고 있다, 버터 옐로 명찰, 민트 명찰, 체리 명찰, 하늘 명찰, 메모 수첩, 접이식 우산, 보조 배터리 | 243,600 | 7 (1111111) | rain |
| 2 | 크루 | 100 | 26 | AAABB | 275,000 | 16,000 | 26,100 | 20,000 | 337,100 | 47,000 | 558,000 | 새 매트리스 | 69,700 | 14 (2222222) | new_menu_week, hoesik, regular |
| 3 | 시니어 크루 ▲ | 150 | 27 | BASAB | 275,000 | 18,000 | 26,800 | 0 | 319,800 | 84,000 | 217,000 | 손목 타이머 | 256,500 | 16 (2222233) | break_drink, rain, jinsang_refund |
| 4 | 시니어 크루 | 200 | 29 | AABBA | 295,000 | 16,000 | 29,000 | 0 | 340,000 | 45,000 | 108,000 | - | 533,500 | 21 (3333333) | stock_short, hoesik, jinsang_banmal |
| 5 | 시니어 크루 | 250 | 30 | CCSBA | 295,000 | 12,000 | 30,100 | 0 | 337,100 | 40,000 | 168,000 | - | 742,600 | 23 (3333344) | break_grill, regular |
| 6 | 트레이너 ▲ | 300 | 31 | BSBAA | 295,000 | 18,000 | 31,000 | 0 | 344,000 | 99,000 | 120,000 | 단골 수첩 | 1,065,600 | 24 (4333344) | break_drink, equip_replace, stock_short |
| 7 | 트레이너 | 350 | 30 | BCABC | 320,000 | 8,000 | 30,400 | 15,000 | 373,400 | 70,000 | 1,368,000 | 크루 엠티 경비 | 141,000 | 28 (4444444) | absent, absent_return, hoesik |
| 8 | 트레이너 | 400 | 30 | CBAAS | 320,000 | 16,000 | 30,300 | 0 | 366,300 | 30,000 | 108,000 | - | 429,300 | 30 (4444455) | slow_day, break_grill, equip_replace |
| 9 | 트레이너 | 450 | 32 | ASABA | 320,000 | 20,000 | 32,000 | 0 | 372,000 | 15,000 | 168,000 | - | 648,300 | 31 (5444455) | stock_short |
| 10 | 트레이너 | 500 | 32 | ASBCB | 320,000 | 14,000 | 32,000 | 0 | 366,000 | 14,000 | 108,000 | - | 920,300 | 31 (5444455) | group_order, hq_inspection, break_fry |
| 11 | 트레이너 | 550 | 31 | AACAB | 320,000 | 14,000 | 30,900 | 0 | 364,900 | 31,000 | 168,000 | - | 1,148,200 | 32 (5445455) | slow_day, break_drink |
| 12 | 스윙매니저 ▲ | 600 | 32 | BABSB | 320,000 | 16,000 | 32,000 | 0 | 368,000 | 165,000 | 153,000 | 쿠션 깔창 | 1,528,200 | 35 (5555555) | equip_replace, break_grill, equip_replace |

사건: 60일 가운데 30일 (주마다 2.50건), 가장 긴 연속 3일, 가장 긴 조용한 날 4일
종류별: equip_replace 4, hoesik 3, break_drink 3, stock_short 3, break_grill 3, rain 2, regular 2, slow_day 2, new_menu_week 1, jinsang_refund 1, jinsang_banmal 1, absent 1, absent_return 1, group_order 1, hq_inspection 1, break_fry 1

## node tools/qa/sim.mjs 12 --diff hard --spend design

인자: 12주, 시드 7, 난이도 hard, 파트너 rotate, 등급 design, 지출 design, 선택 first

| 주 | 심사 뒤 직급 | 근무 점수 | 하루 제공 | 등급 | 기본급 | 평가 수당 | 팁 몫 | 사건·목표 수당 | 주급 | 바로 받은 돈 | 지출 | 산 것 | 지갑 | 숙련 합(구역별) | 사건 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 크루 ▲ | 50 | 27 | BABAB | 302,000 | 16,100 | 27,300 | 0 | 345,400 | 57,000 | 142,000 | 별 자석, 번개 자석, 동전 자석, 핀 자석, 감자튀김은 타이밍, 초코콘은 단종입니다, 피크타임 생존자, 버니가 보고 있다, 버터 옐로 명찰, 민트 명찰, 체리 명찰, 하늘 명찰, 메모 수첩, 접이식 우산, 보조 배터리 | 290,400 | 8 (1111121) | rain |
| 2 | 크루 | 100 | 30 | BABAB | 316,000 | 16,100 | 29,600 | 20,000 | 381,700 | 44,000 | 558,000 | 새 매트리스 | 158,100 | 14 (2222222) | new_menu_week, hoesik, regular |
| 3 | 시니어 크루 ▲ | 150 | 30 | AABAA | 316,000 | 20,700 | 29,700 | 0 | 366,400 | 111,000 | 217,000 | 손목 타이머 | 418,500 | 19 (3323233) | break_drink, rain, jinsang_refund |
| 4 | 시니어 크루 | 200 | 31 | AABAA | 339,500 | 20,700 | 31,300 | 0 | 391,500 | 42,000 | 108,000 | - | 744,000 | 23 (3333344) | stock_short, hoesik, jinsang_banmal |
| 5 | 시니어 크루 | 250 | 32 | AABAA | 339,500 | 20,700 | 31,800 | 0 | 392,000 | 28,000 | 168,000 | - | 996,000 | 24 (4333344) | break_grill, regular |
| 6 | 트레이너 ▲ | 300 | 32 | AABAA | 339,500 | 20,700 | 32,000 | 0 | 392,200 | 150,000 | 1,320,000 | 단골 수첩, 크루 엠티 경비 | 218,200 | 29 (4444445) | break_drink, equip_replace, stock_short |
| 7 | 트레이너 | 350 | 32 | AABAA | 368,000 | 20,700 | 32,000 | 0 | 420,700 | 37,000 | 168,000 | - | 507,900 | 30 (4444455) | absent, absent_return, hoesik |
| 8 | 트레이너 | 400 | 31 | AABAA | 368,000 | 20,700 | 31,100 | 0 | 419,800 | 15,000 | 108,000 | - | 834,700 | 31 (5444455) | slow_day, break_grill, equip_replace |
| 9 | 트레이너 | 450 | 32 | AABAA | 368,000 | 20,700 | 32,000 | 0 | 420,700 | 33,000 | 168,000 | - | 1,120,400 | 33 (5445456) | stock_short |
| 10 | 스윙매니저 ▲ | 500 | 32 | AABAA | 368,000 | 20,700 | 32,000 | 0 | 420,700 | 179,000 | 153,000 | 쿠션 깔창 | 1,567,100 | 36 (5555556) | group_order, hq_inspection, break_fry |
| 11 | 스윙매니저 | 550 | 32 | AABAA | 408,500 | 20,700 | 31,600 | 0 | 460,800 | 48,000 | 1,968,000 | 중고 스쿠터 | 107,900 | 37 (5555566) | slow_day, hoesik |
| 12 | 스윙매니저 | 600 | 32 | AABAA | 408,500 | 20,700 | 32,000 | 0 | 461,200 | 36,000 | 108,000 | - | 497,100 | 38 (6555566) | rain, break_drink, equip_replace |

사건: 60일 가운데 30일 (주마다 2.50건), 가장 긴 연속 3일, 가장 긴 조용한 날 4일
종류별: hoesik 4, rain 3, break_drink 3, stock_short 3, equip_replace 3, regular 2, break_grill 2, slow_day 2, new_menu_week 1, jinsang_refund 1, jinsang_banmal 1, absent 1, absent_return 1, group_order 1, hq_inspection 1, break_fry 1

## node tools/qa/sim.mjs 12 --diff easy --spend design

인자: 12주, 시드 7, 난이도 easy, 파트너 rotate, 등급 design, 지출 design, 선택 first

| 주 | 심사 뒤 직급 | 근무 점수 | 하루 제공 | 등급 | 기본급 | 평가 수당 | 팁 몫 | 사건·목표 수당 | 주급 | 바로 받은 돈 | 지출 | 산 것 | 지갑 | 숙련 합(구역별) | 사건 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 크루 ▲ | 50 | 24 | BABAB | 262,500 | 14,000 | 24,100 | 0 | 300,600 | 51,000 | 142,000 | 별 자석, 번개 자석, 동전 자석, 핀 자석, 감자튀김은 타이밍, 초코콘은 단종입니다, 피크타임 생존자, 버니가 보고 있다, 버터 옐로 명찰, 민트 명찰, 체리 명찰, 하늘 명찰, 메모 수첩, 접이식 우산, 보조 배터리 | 239,600 | 7 (1111111) | rain |
| 2 | 크루 | 100 | 26 | BABAB | 275,000 | 14,000 | 26,100 | 20,000 | 335,100 | 50,000 | 558,000 | 새 매트리스 | 66,700 | 14 (2222222) | new_menu_week, hoesik, regular |
| 3 | 시니어 크루 ▲ | 150 | 27 | AABAA | 275,000 | 18,000 | 26,800 | 0 | 319,800 | 84,000 | 217,000 | 손목 타이머 | 253,500 | 16 (2222233) | break_drink, rain, jinsang_refund |
| 4 | 시니어 크루 | 200 | 29 | AABAA | 295,000 | 18,000 | 29,000 | 0 | 342,000 | 45,000 | 108,000 | - | 532,500 | 21 (3333333) | stock_short, hoesik, jinsang_banmal |
| 5 | 시니어 크루 | 250 | 30 | AABAA | 295,000 | 18,000 | 30,100 | 0 | 343,100 | 40,000 | 168,000 | - | 747,600 | 23 (3333344) | break_grill, regular |
| 6 | 트레이너 ▲ | 300 | 31 | AABAA | 295,000 | 18,000 | 31,000 | 0 | 344,000 | 99,000 | 120,000 | 단골 수첩 | 1,070,600 | 24 (4333344) | break_drink, equip_replace, stock_short |
| 7 | 트레이너 | 350 | 32 | AABAA | 320,000 | 18,000 | 31,600 | 0 | 369,600 | 70,000 | 1,368,000 | 크루 엠티 경비 | 142,200 | 28 (4444444) | absent, absent_return, hoesik |
| 8 | 트레이너 | 400 | 30 | AABAA | 320,000 | 18,000 | 30,300 | 0 | 368,300 | 30,000 | 108,000 | - | 432,500 | 30 (4444455) | slow_day, break_grill, equip_replace |
| 9 | 트레이너 | 450 | 32 | AABAA | 320,000 | 18,000 | 32,000 | 0 | 370,000 | 15,000 | 168,000 | - | 649,500 | 31 (5444455) | stock_short |
| 10 | 스윙매니저 ▲ | 500 | 32 | AABAA | 320,000 | 18,000 | 32,000 | 0 | 370,000 | 126,000 | 153,000 | 쿠션 깔창 | 992,500 | 31 (5444455) | group_order, hq_inspection, break_fry |
| 11 | 스윙매니저 | 550 | 31 | AABAA | 355,000 | 18,000 | 30,900 | 0 | 403,900 | 31,000 | 168,000 | - | 1,259,400 | 32 (5445455) | slow_day, hoesik |
| 12 | 스윙매니저 | 600 | 32 | AABAA | 355,000 | 18,000 | 32,000 | 0 | 405,000 | 45,000 | 108,000 | - | 1,601,400 | 35 (5555555) | rain, break_drink, equip_replace |

사건: 60일 가운데 30일 (주마다 2.50건), 가장 긴 연속 3일, 가장 긴 조용한 날 4일
종류별: hoesik 4, rain 3, break_drink 3, stock_short 3, equip_replace 3, regular 2, break_grill 2, slow_day 2, new_menu_week 1, jinsang_refund 1, jinsang_banmal 1, absent 1, absent_return 1, group_order 1, hq_inspection 1, break_fry 1

## 사건 빈도 (200주 = 1,000일)

### --seed 7 --choice random --grades S:1,A:5,B:3,C:1


사건: 1000일 가운데 448일 (주마다 2.24건), 가장 긴 연속 3일, 가장 긴 조용한 날 4일
종류별: rain 53, slow_day 44, group_order 43, absent 39, absent_return 39, regular 33, stock_short 29, hq_inspection 27, hoesik 25, jinsang_banmal 21, jinsang_refund 20, jinsang_choco 18, equip_replace 14, jinsang_rider 14, new_menu_week 11, break_fry 8, break_grill 4, break_drink 3, break_cone 3

### --seed 11 --choice random --grades S:1,A:5,B:3,C:1


사건: 1000일 가운데 444일 (주마다 2.22건), 가장 긴 연속 4일, 가장 긴 조용한 날 4일
종류별: absent 48, absent_return 48, rain 47, slow_day 40, group_order 36, regular 35, stock_short 33, hq_inspection 29, jinsang_choco 25, hoesik 22, jinsang_banmal 22, jinsang_refund 16, jinsang_rider 12, new_menu_week 11, equip_replace 8, break_cone 4, break_drink 4, break_grill 2, break_fry 2

### --seed 23 --choice random --grades S:1,A:5,B:3,C:1


사건: 1000일 가운데 443일 (주마다 2.21건), 가장 긴 연속 3일, 가장 긴 조용한 날 4일
종류별: rain 48, absent 47, absent_return 47, group_order 42, slow_day 42, regular 33, stock_short 32, hoesik 27, hq_inspection 26, jinsang_refund 22, jinsang_choco 21, jinsang_banmal 19, new_menu_week 13, jinsang_rider 8, equip_replace 6, break_fry 4, break_grill 2, break_drink 2, break_cone 2

