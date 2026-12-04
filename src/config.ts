// 조정값 전부: data/config.json 에서 읽는다. 값마다 value, min, max, step 이 있다.
// 게임은 tune.<이름> 으로 지금 값을 읽는다. 조정 패널(src/dev/tune.ts)은 개발 서버에서만 뜬다: 빌드에는 들어가지 않는다.
import data from '../data/config.json';
import type { Loose } from './core/types';

/** data/config.json 그대로. 조정 패널이 value 를 바꾼다. */
export const CONFIG: Loose = data;
/** 지금 값: tune.speed 는 CONFIG.speed.value. */
export const tune: Record<string, Loose> = new Proxy({}, { get: (_, k: string) => CONFIG[k].value });
if (import.meta.env.DEV) await import('./dev/tune');
