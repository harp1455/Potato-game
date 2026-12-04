# 제3자 소프트웨어 (npm 의존성)

> 이 파일은 `node tools/release/third-party.mjs` (`npm run licenses`) 가 `package-lock.json` 과 `node_modules` 에서 만든다. 손으로 고치지 않는다.
> 폰트·그림·소리의 출처는 `assets/provenance.yaml`, 정책은 `docs/assets/ASSET-POLICY.md`.

## 앱에 들어가는 것 (dependencies) — 3개

웹 번들과 Android 앱에 실제로 실린다. 배포할 때 아래 라이선스 고지를 지킨다 (MIT: 저작권·허가 문구 포함).

| 패키지 | 버전 | 라이선스 |
|---|---|---|
| `@capacitor/app` | 8.1.2 | MIT |
| `@capacitor/core` | 8.6.2 | MIT |
| `tslib` | 2.9.1 | 0BSD |

라이선스별: MIT 2, 0BSD 1

Android 껍데기는 Capacitor(`@capacitor/android`, MIT)와 Gradle 이 받는 AndroidX 라이브러리(Apache-2.0)를 함께 싣는다. AndroidX 목록은 npm 밖이라 여기에 없다.

## 빌드·시험에만 쓰는 것 (devDependencies) — 192개

앱에 실리지 않는다.

| 패키지 | 버전 | 라이선스 |
|---|---|---|
| `@capacitor/android` | 8.6.2 | MIT |
| `@capacitor/cli` | 8.6.2 | MIT |
| `@ionic/cli-framework-output` | 2.2.8 | MIT |
| `@ionic/utils-array` | 2.1.6 | MIT |
| `@ionic/utils-fs` | 3.1.7 | MIT |
| `fs-extra` | 9.1.0 | MIT |
| `@ionic/utils-object` | 2.1.6 | MIT |
| `@ionic/utils-process` | 2.1.12 | MIT |
| `@ionic/utils-stream` | 3.1.7 | MIT |
| `@ionic/utils-subprocess` | 3.0.1 | MIT |
| `@ionic/utils-terminal` | 2.3.5 | MIT |
| `@isaacs/fs-minipass` | 4.0.1 | ISC |
| `@isaacs/nonrecursive-glob-match` | 1.1.0 | BlueOak-1.0.0 |
| `@jridgewell/resolve-uri` | 3.1.2 | MIT |
| `@jridgewell/sourcemap-codec` | 1.6.0 | MIT |
| `@jridgewell/trace-mapping` | 0.3.31 | MIT |
| `@oxc-project/types` | 0.155.0 | MIT |
| `@playwright/test` | 1.64.1 | Apache-2.0 |
| `@rolldown/binding-android-arm-eabi` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-android-arm64` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-darwin-arm64` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-darwin-x64` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-freebsd-x64` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-linux-arm-gnueabihf` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-linux-arm64-gnu` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-linux-arm64-musl` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-linux-ppc64-gnu` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-linux-s390x-gnu` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-linux-x64-gnu` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-linux-x64-musl` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-openharmony-arm64` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-win32-arm64-msvc` (선택) | 1.2.15 | MIT |
| `@rolldown/binding-win32-x64-msvc` (선택) | 1.2.15 | MIT |
| `@rolldown/pluginutils` | 1.0.1 | MIT |
| `@types/chai` | 5.2.3 | MIT |
| `@types/deep-eql` | 4.0.2 | MIT |
| `@types/esrecurse` | 4.3.1 | MIT |
| `@types/estree` | 1.0.10 | MIT |
| `@types/fs-extra` | 8.1.5 | MIT |
| `@types/node` | 24.19.4 | MIT |
| `@types/slice-ansi` | 4.0.0 | MIT |
| `@typescript/typescript-aix-ppc64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-darwin-arm64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-darwin-x64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-freebsd-arm64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-freebsd-x64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-linux-arm` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-linux-arm64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-linux-loong64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-linux-mips64el` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-linux-ppc64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-linux-riscv64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-linux-s390x` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-linux-x64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-netbsd-arm64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-netbsd-x64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-openbsd-arm64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-openbsd-x64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-sunos-x64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-win32-arm64` (선택) | 7.0.2 | Apache-2.0 |
| `@typescript/typescript-win32-x64` (선택) | 7.0.2 | Apache-2.0 |
| `@vitest/mocker` | 5.0.5 | MIT |
| `@vitest/spy` | 5.0.5 | MIT |
| `@xmldom/xmldom` | 0.9.12 | MIT |
| `acorn` | 8.19.0 | MIT |
| `ansi-regex` | 5.0.1 | MIT |
| `ansi-styles` | 4.3.0 | MIT |
| `assertion-error` | 2.0.1 | MIT |
| `astral-regex` | 2.0.0 | MIT |
| `at-least-node` | 1.0.0 | ISC |
| `balanced-match` | 4.0.4 | MIT |
| `base64-js` | 1.5.1 | MIT |
| `big-integer` | 1.6.52 | Unlicense |
| `bplist-creator` | 0.1.0 | MIT |
| `bplist-parser` | 0.3.2 | MIT |
| `brace-expansion` | 5.1.2 | MIT |
| `braces` | 3.0.3 | MIT |
| `buffer-crc32` | 0.2.13 | MIT |
| `chai` | 6.3.0 | MIT |
| `chownr` | 3.0.0 | BlueOak-1.0.0 |
| `color-convert` | 2.0.1 | MIT |
| `color-name` | 1.1.4 | MIT |
| `commander` | 12.1.0 | MIT |
| `cross-spawn` | 7.1.2 | MIT |
| `debug` | 4.4.3 | MIT |
| `define-lazy-prop` | 2.0.0 | MIT |
| `detect-libc` | 2.1.2 | Apache-2.0 |
| `elementtree` | 0.1.7 | Apache-2.0 |
| `emoji-regex` | 8.0.0 | MIT |
| `env-paths` | 2.2.1 | MIT |
| `es-module-lexer` | 2.3.2 | MIT |
| `eslint-scope` | 9.1.2 | BSD-2-Clause |
| `esrecurse` | 4.3.0 | BSD-2-Clause |
| `estraverse` | 5.3.0 | BSD-2-Clause |
| `estree-walker` | 3.0.3 | MIT |
| `expect-type` | 1.4.0 | Apache-2.0 |
| `fd-slicer` | 1.1.0 | MIT |
| `fdir` | 6.5.0 | MIT |
| `fill-range` | 7.1.1 | MIT |
| `fs-extra` | 11.4.1 | MIT |
| `fsevents` (선택) | 2.3.3 | MIT |
| `glob` | 14.0.7 | BlueOak-1.0.0 |
| `graceful-fs` | 4.2.12 | BlueOak-1.0.0 |
| `inherits` | 2.0.4 | ISC |
| `ini` | 4.1.3 | ISC |
| `is-docker` | 2.2.1 | MIT |
| `is-fullwidth-code-point` | 3.0.0 | MIT |
| `is-number` | 7.0.0 | MIT |
| `is-wsl` | 2.2.0 | MIT |
| `isexe` | 2.0.0 | ISC |
| `jsonfile` | 6.2.1 | MIT |
| `kleur` | 4.1.5 | MIT |
| `lightningcss` | 1.33.0 | MPL-2.0 |
| `lightningcss-android-arm64` (선택) | 1.33.0 | MPL-2.0 |
| `lightningcss-darwin-arm64` (선택) | 1.33.0 | MPL-2.0 |
| `lightningcss-darwin-x64` (선택) | 1.33.0 | MPL-2.0 |
| `lightningcss-freebsd-x64` (선택) | 1.33.0 | MPL-2.0 |
| `lightningcss-linux-arm-gnueabihf` (선택) | 1.33.0 | MPL-2.0 |
| `lightningcss-linux-arm64-gnu` (선택) | 1.33.0 | MPL-2.0 |
| `lightningcss-linux-arm64-musl` (선택) | 1.33.0 | MPL-2.0 |
| `lightningcss-linux-x64-gnu` (선택) | 1.33.0 | MPL-2.0 |
| `lightningcss-linux-x64-musl` (선택) | 1.33.0 | MPL-2.0 |
| `lightningcss-win32-arm64-msvc` (선택) | 1.33.0 | MPL-2.0 |
| `lightningcss-win32-x64-msvc` (선택) | 1.33.0 | MPL-2.0 |
| `lru-cache` | 11.5.4 | BlueOak-1.0.0 |
| `magic-string` | 1.4.5 | MIT |
| `micromatch` | 4.0.8 | MIT |
| `picomatch` | 2.3.2 | MIT |
| `minimatch` | 11.0.10 | BlueOak-1.0.0 |
| `minipass` | 7.1.3 | BlueOak-1.0.0 |
| `minizlib` | 3.1.0 | MIT |
| `ms` | 2.1.3 | MIT |
| `nanoid` | 3.3.20 | MIT |
| `native-run` | 2.1.0 | MIT |
| `obug` | 3.0.0 | MIT |
| `open` | 8.4.2 | MIT |
| `package-json-from-dist` | 1.0.1 | BlueOak-1.0.0 |
| `path-key` | 3.1.1 | MIT |
| `path-scurry` | 3.0.3 | BlueOak-1.0.0 |
| `pend` | 1.2.0 | MIT |
| `picocolors` | 1.1.1 | ISC |
| `picomatch` | 4.0.7 | MIT |
| `playwright` | 1.64.1 | Apache-2.0 |
| `playwright-core` | 1.64.1 | Apache-2.0 |
| `plist` | 3.1.1 | MIT |
| `postcss` | 8.5.32 | MIT |
| `prompts` | 2.4.2 | MIT |
| `kleur` | 3.0.3 | MIT |
| `readable-stream` | 3.6.2 | MIT |
| `rimraf` | 6.1.4 | BlueOak-1.0.0 |
| `rolldown` | 1.2.15 | MIT |
| `safe-buffer` | 5.2.1 | MIT |
| `sax` | 1.1.4 | ISC |
| `semver` | 7.8.6 | ISC |
| `shebang-command` | 2.0.0 | MIT |
| `shebang-regex` | 3.0.0 | MIT |
| `signal-exit` | 3.0.7 | ISC |
| `simple-plist` | 1.3.1 | MIT |
| `bplist-parser` | 0.3.1 | MIT |
| `sisteransi` | 1.0.5 | MIT |
| `slice-ansi` | 4.0.0 | MIT |
| `source-map-js` | 1.2.2 | BSD-3-Clause |
| `split2` | 4.2.0 | ISC |
| `std-env` | 4.3.0 | MIT |
| `stream-buffers` | 2.2.0 | Unlicense |
| `string-width` | 4.2.3 | MIT |
| `string_decoder` | 1.4.0 | MIT |
| `strip-ansi` | 6.0.1 | MIT |
| `tar` | 7.5.24 | BlueOak-1.0.0 |
| `through2` | 4.0.2 | MIT |
| `tinybench` | 6.2.2 | MIT |
| `tinyexec` | 1.3.1 | MIT |
| `tinyglobby` | 0.2.17 | MIT |
| `to-regex-range` | 5.0.1 | MIT |
| `tree-kill` | 1.2.2 | MIT |
| `typescript` | 7.0.2 | Apache-2.0 |
| `undici-types` | 7.24.6 | MIT |
| `universalify` | 2.0.1 | MIT |
| `untildify` | 4.0.0 | MIT |
| `util-deprecate` | 1.0.2 | MIT |
| `vite` | 8.3.4 | MIT |
| `vite-plugin-singlefile` | 2.3.3 | MIT |
| `vitest` | 5.0.5 | MIT |
| `which` | 2.0.2 | ISC |
| `why-is-node-running` | 3.2.1 | MIT |
| `wrap-ansi` | 7.0.0 | MIT |
| `xcode` | 4.0.0 | Apache-2.0 |
| `xml2js` | 0.6.2 | MIT |
| `xmlbuilder` | 11.0.1 | MIT |
| `xmlbuilder` | 15.1.1 | MIT |
| `yallist` | 5.0.0 | BlueOak-1.0.0 |
| `yauzl` | 2.10.0 | MIT |

라이선스별: MIT 123, Apache-2.0 28, BlueOak-1.0.0 12, MPL-2.0 12, ISC 11, BSD-2-Clause 3, Unlicense 2, BSD-3-Clause 1
