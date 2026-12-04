// 불러오는 중 상태: 시작 화면이 그림과 폰트를 기다린다
import { imgs } from '../assets/images';
// 고정 간격 루프, 장면 전환과 화면 효과의 연결, 불러오는 중 표시, 점검용 창구, 시작
// ---- 불러오는 중: 시작 화면에서 그림과 폰트가 다 올 때까지 버튼 자리에 막대를 보여 준다 ----------
// boot.done 이 false 인 동안 시작 화면은 버튼 대신 drawLoading() 을 그린다. tune.loadWait 초가 지나면 덜 왔어도 진행한다.
export const boot = { done: false, t: 0, frac: 0, fonts: 0, fontsGot: 0, drawn: false };
export function bootFrac() { // 지금까지 온 그림과 폰트의 비율 0~1 (받다가 실패한 것도 온 것으로 센다)
  let n = boot.fonts, got = boot.fontsGot;
  for (const k in imgs) { n++; if (imgs[k].complete) got++; }
  return n ? got / n : 1;
}
