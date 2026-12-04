// 빌드할 때 정해지는 상수 (vite.config.ts 의 define)
/** 받은 일러스트(assets-private/)를 번들에 넣는 빌드인가. 공개 빌드(build:public, GB_PUBLIC=1)에서는 false. */
declare const __GB_PRIVATE__: boolean;
