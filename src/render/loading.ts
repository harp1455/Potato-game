// 불러오는 중 막대
import { UI, text, uiBar } from './art';
import { boot } from '../core/boot';
import { FS } from './tokens';
// drawLoading(cx, y, w): 진행 막대(높이 14) + "불러오는 중…". (cx, y) = 막대의 가운데 위. 시작 화면이 버튼 자리에 부른다
export function drawLoading(cx = 360, y = 940, w = 360) {
  boot.drawn = true;
  uiBar(cx - w / 2, y, w, 14, boot.frac, UI.cherry);
  text('불러오는 중…', cx, y + 46, FS.sm, UI.ink2, 'center');
}
