// Android 껍데기 다리(src/platform/native.ts)와 버전 계산(tools/release/sync-version.mjs 와 같은 식).
// 껍데기는 게임 상태를 직접 만지지 않고 받은 hooks 만 부른다: 가짜 hooks 로 확인한다.
import { describe, expect, it } from 'vitest';
import { handleActive, handleBack, startNative } from '../../src/platform/native';
import type { BackAction, NativeHooks } from '../../src/platform/native';

function fake(back: BackAction, pauseKey: string | null = null) {
  const log: string[] = [];
  const h: NativeHooks = { back: () => back, press: c => log.push('press:' + c), flush: () => log.push('flush'), pauseKey: () => pauseKey };
  return { h, log };
}

describe('뒤로 가기 버튼', () => {
  it('presses Escape when the scene handles back itself', () => {
    const { h, log } = fake('key'); let left = false;
    const a = handleBack(h, () => { left = true; });
    expect(a).toBe('key'); expect(log).toEqual(['press:Escape']); expect(left).toBe(false);
  });
  it('flushes the save before leaving the app', () => {
    const { h, log } = fake('leave'); const order: string[] = [];
    handleBack(h, () => { order.push(...log, 'leave'); });
    expect(order).toEqual(['flush', 'leave']);
  });
});

describe('앱 상태 바뀜', () => {
  it('flushes and presses the pause key when going to the background during a shift', () => {
    const { h, log } = fake('key', 'KeyP');
    handleActive(h, false);
    expect(log).toEqual(['flush', 'press:KeyP']);
  });
  it('only flushes when there is nothing to pause', () => {
    const { h, log } = fake('key', null);
    handleActive(h, false);
    expect(log).toEqual(['flush']);
  });
  it('does nothing when coming back to the foreground', () => {
    const { h, log } = fake('key', 'KeyP');
    handleActive(h, true);
    expect(log).toEqual([]);
  });
});

describe('웹에서', () => {
  it('starts nothing outside the Android app', () => {
    const { h } = fake('key');
    expect(startNative(h)).toBe(false);
  });
});

describe('versionCode', () => {
  it('maps 0.5.0 to 500 and orders later versions higher', async () => {
    const { versionCode } = await import('../../tools/release/version.mjs');
    expect(versionCode('0.5.0')).toBe(500);
    expect(versionCode('0.5.1')).toBeGreaterThan(versionCode('0.5.0'));
    expect(versionCode('1.0.0')).toBeGreaterThan(versionCode('0.99.99'));
    expect(() => versionCode('0.100.0')).toThrow();
  });

  it('rejects a pre-release suffix because 0.5.0-rc.1 and 0.5.0 would share one code', async () => {
    const { versionCode } = await import('../../tools/release/version.mjs');
    expect(() => versionCode('0.5.0-rc.1')).toThrow();
    expect(() => versionCode('0.5.100')).toThrow();
  });
});
