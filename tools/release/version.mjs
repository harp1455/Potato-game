// 버전 문자열 -> Android versionCode. sync-version.mjs 와 android/app/build.gradle 이 같은 식을 쓴다.
/**
 * 'x.y.z' -> versionCode (주*10000 + 부*100 + 수). 각 자리는 0~99, 주 버전은 0~2099.
 * 꼬리(-rc.1, -beta 등)는 받지 않는다: 꼬리를 버리면 0.5.0-rc.1 과 0.5.0 이 같은 versionCode 가 되어 스토어에 다시 올릴 수 없다.
 * 시험판은 수 자리를 올려 낸다 (0.5.1, 0.5.2 ...).
 */
export function versionCode(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v);
  if (!m) throw new Error(`버전 형식이 아니다 (x.y.z 만, 꼬리 없이): ${v}`);
  const [a, b, c] = m.slice(1).map(Number);
  if (b > 99 || c > 99 || a > 2099) throw new Error(`versionCode 로 바꿀 수 없다 (부·수는 99 까지): ${v}`);
  return a * 10000 + b * 100 + c;
}
