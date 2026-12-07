// 빌드할 때 정해지는 상수 (vite.config.ts 의 define)
/** 받은 일러스트(assets-private/)를 번들에 넣는 빌드인가. 공개 빌드(build:public, GB_PUBLIC=1)에서는 false. */
declare const __GB_PRIVATE__: boolean;
/** 배포(스토어) 빌드인가: vite build --mode release. true 면 점검용 창구(window.game, window.__gb, ?debug ?manual ?seed ?scene, 주입 시계·오디오)가 번들에서 빠진다. */
declare const __GB_RELEASE__: boolean;
/** package.json 의 version (빌드할 때 읽는다). Android versionName 도 같은 값이다 (tools/release/sync-version.mjs). */
declare const __GB_VERSION__: string;
/** 공개 배경음(assets/music/)을 넣는 빌드인가. 받은 배경음(assets-private/music/)이 있는 비공개 빌드에서는 false. */
declare const __GB_PUBLIC_MUSIC__: boolean;
