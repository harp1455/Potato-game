// 화면의 논리 크기, 고정 스텝, 글꼴 이름 같은 바뀌지 않는 값
import { params } from '../hook';
import type { Loose } from './types';
export const STEP = 1 / 60;            // simulation step in seconds
export const W = 720, H = 1280;        // logical size: 세로 9:16
export const PIXEL = false;
export const FONT = '"Jua","Pretendard","SUIT","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif';
const TITLE = '골든번 이태원역점';
const CHEAP = params.get('render') === 'cheap';
export const events: unknown[] = []; // window.game.events
