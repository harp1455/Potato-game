#!/bin/sh
# 이관을 처음부터 다시 돌린다: 프로토타입 -> src/ (손으로 쓴 src/hook.ts, config.ts, core/types.ts, core/globals.ts, assets/art.ts, dev/tune.ts 는 건드리지 않는다)
set -e
if [ "$PORT_FORCE" != "1" ]; then echo "src/ 를 프로토타입에서 다시 만들어 덮어쓴다(이관 뒤에 고친 것이 사라진다). 정말이면 PORT_FORCE=1 을 붙인다."; exit 1; fi
cd "$(dirname "$0")/../.."
node tools/port/port.mjs
npx tsc --noEmit | node tools/port/fix-implicit.mjs
node tools/port/fix-types.mjs
npx tsc --noEmit
