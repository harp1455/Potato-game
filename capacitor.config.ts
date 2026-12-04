// Android 앱(Capacitor) 설정. 웹 자산은 dist-android/ 에서 온다: npm run android:debug 는 시험용 웹 빌드(창구 있음),
// npm run android:release 는 배포 웹 빌드(vite build --mode release, 창구 없음)를 그 폴더에 만든 뒤 npx cap sync android 를 돌린다.
// cap sync 는 그 폴더를 android/app/src/main/assets/public/ 으로 복사한다. 거기에는 받은 그림이 들어가므로 git 이 무시한다.
import type { CapacitorConfig } from '@capacitor/cli';

/**
 * 웹뷰 원격 디버깅은 디버그 빌드에서만 켠다. tools/release/android.mjs debug 가 GB_ANDROID_DEBUG=1 로 알린다.
 * 환경 변수 없이 npx cap sync 를 직접 돌리면 꺼진 채로 나간다 (켜는 쪽이 기본이면 배포 AAB 에 켜진 채 들어갈 수 있다).
 * android/app/build.gradle 도 배포 빌드에서 이 값이 false 인지 다시 본다.
 */
const debug = process.env.GB_ANDROID_DEBUG === '1';

const config: CapacitorConfig = {
  appId: 'com.goldenbun.game',
  appName: '골든번',
  webDir: 'dist-android',
  android: {
    webContentsDebuggingEnabled: debug,
    allowMixedContent: false,
  },
  plugins: {
    // 화면 끝까지 그리고(index.html 의 viewport-fit=cover), 안전 영역은 env(safe-area-inset-*) 로 읽는다 (src/core/screen.ts).
    // 상태 표시줄과 내비게이션 막대는 숨겨서 전체 화면으로 쓴다.
    SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover', hidden: true },
  },
};

export default config;
