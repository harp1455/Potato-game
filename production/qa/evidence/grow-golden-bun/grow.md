# 골든번: 정식 웹 프로젝트로 옮긴 기록

출발 커밋: `1bf3651` (iteration 11). 프로토타입 `prototypes/golden-bun/`은 고치지 않았다.

| 단계 | 결과 |
|---|---|
| 1 기준 재생 | 프레임워크 재생기는 `file://`의 캔버스 제한으로 title→event까지만 닿음(`reference.tsv`). 대신 http 재생기 `tools/qa/replay.mjs`로 3일치 1356줄을 기록(`replay-reference.tsv`), 프로토타입 두 번 = exact |
| 2 복사 | `one-shot-grow.sh copy`: Vite 8.3.4, `data/config.json` 146개 |
| 3 TypeScript | 스크립트 30개 → `src/` ES 모듈. tsc 오류 0. 같은 시드 재생이 기준과 `cmp` 일치(받은 그림 있음/없음 둘 다). 화면 13장 픽셀 동일, 시작 화면만 "저장 슬롯" 버튼만큼 다름 |
| 4 규칙 테스트 | `src/game/` 순수 규칙, Vitest 225개 통과, Playwright 8개 통과, `npm run check:content` 오류 0 |
| 5 기록 | `engine.name: Web`, `npm run build`·`test-run.sh web`(web:pass, 233)·`npm run smoke`(3) 통과 |

화면 대조는 `typescript.png` 대신 통합 검증의 14장 캔버스 해시 비교로 했다(받은 일러스트가 찍혀 저장소에는 두지 않음).

NOT ASSESSED: 주말·연습 다시 하기·일시정지·2주차 이후·시즌 메뉴·약속 장면의 재생 일치, 실기기(터치, 고주사율, 백그라운드 전환, 강제 종료), GitHub에서의 CI 실제 실행, 파일로 내보내기·가져오기.

아직 `Loose`(= any): `src/`에 621곳. 많은 순서로 `render/figures.ts`, `render/art.ts`, `scenes/tutor.ts`, `shop/day.ts`, `scenes/play.ts`, `narrative/vn.ts`. `src/game/`과 `src/save/`는 0.
