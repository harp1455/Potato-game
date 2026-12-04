// 조정값 전부: data/config.json 에서 읽는다. 값마다 value, min, max, step 이 있다.
// 게임은 tune.<이름> 으로 지금 값을 읽는다. 조정 패널(src/dev/tune.ts)은 개발 서버에서만 뜬다: 빌드에는 들어가지 않는다.
import data from '../data/config.json';
import type { Loose } from './core/types';

/** data/config.json 그대로. 조정 패널이 value 를 바꾼다. */
export const CONFIG: Loose = data;
/** 지금 값: tune.speed 는 CONFIG.speed.value. */
export const tune: Record<string, Loose> = new Proxy({}, { get: (_, k: string) => CONFIG[k].value });
// 조정 패널은 기다리지 않고 부른다 (최상위 await 를 쓰면 이 모듈을 가져오는 모든 모듈이 비동기가 된다).
// 패널이 이 브라우저에 저장된 값을 되살린 뒤 'tune' 을 한 번 알려서, 값을 한 번만 읽는 곳(화면 맞춤, 음량)이 다시 읽게 한다.
if (import.meta.env.DEV) void import('./dev/tune').then(() => dispatchEvent(new CustomEvent('tune', { detail: { key: '*' } })));
