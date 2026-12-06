// 화면의 논리 크기, 고정 스텝, 글꼴 이름 같은 바뀌지 않는 값
import { params } from '../hook';
import type { Loose } from './types';
export const STEP = 1 / 60;            // simulation step in seconds
export const W = 720, H = 1280;        // logical size: 세로 9:16
export const PIXEL = false;
/** 손가락으로 쓰는 기기인가 (pointer: coarse). 키보드 안내 줄과 키 번호 배지를 숨길 때 본다. 보이는 것에만 쓴다. */
export const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** 본문 글꼴: 런드리고딕(받은 빌드에만 있다, src/assets/fonts.ts). 없으면 기기 글꼴로 내려간다. */
export const FONT = '"GB Body","Pretendard","SUIT","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif';
/** 제목·큰 버튼 글꼴: 베이글팻 (assets/fonts/BagelFatOne-subset.woff2). 없는 글자는 본문 글꼴로. */
export const FONT_DISPLAY = '"GB Display",' + FONT;
/** 숫자 글꼴: 파셜산스 (assets/fonts/PartialSansKR-subset.woff2). 없는 글자는 본문 글꼴로. */
export const FONT_NUM = '"GB Number",' + FONT;
const TITLE = '골든번 이태원역점';
const CHEAP = params.get('render') === 'cheap';
/** events 에 남기는 최근 기록의 수. 점검 스크립트는 읽고 나서 비우므로 이만큼이면 넉넉하고, 실제 플레이에서는 끝없이 늘지 않는다. */
export const EVENTS_MAX = 256;
/** window.game.events: 핵심 루프의 기록(serve, peak, dayend:A …). 최근 EVENTS_MAX 개만 남는다. */
export const events: unknown[] = [];
events.push = function (...items: unknown[]): number { // 넣는 쪽은 그대로 push 만 한다: 넘치면 오래된 것부터 버린다
  Array.prototype.push.apply(events, items);
  if (events.length > EVENTS_MAX) events.splice(0, events.length - EVENTS_MAX);
  return events.length;
};
