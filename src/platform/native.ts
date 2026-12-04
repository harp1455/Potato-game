// Android 앱(Capacitor) 껍데기와 잇는 곳: 뒤로 가기 버튼, 백그라운드 전환 때 저장.
// 브라우저(플레이 링크, 테스트)에서는 Capacitor.isNativePlatform() 이 false 라 아무것도 걸지 않는다.
// @capacitor/app 은 앱 안에서만 불러온다 (웹 번들의 첫 화면에는 들어가지 않는다).
import { Capacitor } from '@capacitor/core';

/** 뒤로 가기 버튼을 눌렀을 때 할 일: 'key' 는 Escape 를 누른 것처럼(장면마다 일시정지·이전 화면), 'leave' 는 앱을 뒤로 보낸다. */
export type BackAction = 'key' | 'leave';

/** 게임 쪽에서 받는 것. 껍데기는 게임 상태를 직접 만지지 않는다 (시험에서 가짜를 넣을 수 있게). */
export interface NativeHooks {
  /** 지금 장면에서 뒤로 가기를 어떻게 처리할지. */
  back(): BackAction;
  /** 키를 한 스텝 누른다 (input 의 hit). */
  press(code: string): void;
  /** 못 쓴 저장을 바로 쓴다. */
  flush(): unknown;
  /** 백그라운드로 갈 때 누를 키 (영업 중이면 일시정지). 없으면 누르지 않는다. */
  pauseKey?(): string | null;
}

/** 뒤로 가기 버튼 하나를 처리한다. 앱을 뒤로 보낼 때는 그 전에 저장을 쓴다. 시험용으로 따로 내보낸다. */
export function handleBack(h: NativeHooks, leave: () => void): BackAction {
  const a = h.back();
  if (a === 'key') h.press('Escape');
  else { h.flush(); leave(); }
  return a;
}

/** 앱 상태가 바뀌었을 때: 백그라운드로 가면 저장을 쓰고, 영업 중이면 일시정지 키를 누른다. */
export function handleActive(h: NativeHooks, active: boolean): void {
  if (active) return;
  h.flush();
  const k = h.pauseKey?.();
  if (k) h.press(k);
}

/** Android 앱 안이면 뒤로 가기와 앱 상태 사건을 건다. 웹에서는 false 를 돌려주고 아무 일도 하지 않는다. */
export function startNative(h: NativeHooks): boolean {
  if (!Capacitor.isNativePlatform()) return false;
  void import('@capacitor/app').then(({ App }) => {
    void App.addListener('backButton', () => { handleBack(h, () => { void App.minimizeApp(); }); });
    void App.addListener('appStateChange', s => handleActive(h, s.isActive));
    void App.addListener('pause', () => { h.flush(); });
  });
  return true;
}
