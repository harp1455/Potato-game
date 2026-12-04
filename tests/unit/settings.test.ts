// 설정 저장소(src/settings/store.ts): 기본값, 검증, 왕복, 막힌 저장소, 버전, 알림, 값 옮기기.
// 저장소는 메모리 구현으로 준다: 브라우저 없이 돈다.
import { describe, expect, it } from 'vitest';
import {
  SETTINGS_KEY, SETTINGS_V, TEXT_SPEEDS, VOLUME_STEP, clampVolume, createSettingsStore, defaultSettings, parseSettings, sanitize, serializeSettings,
  stepTextSpeed, stepVolume, stepIn, TEXT_SIZES, AUTO_SPEEDS,
} from '../../src/settings/store';
import type { Settings } from '../../src/settings/store';
import type { StorageLike } from '../../src/save/store';
import { slotKey } from '../../src/save/store';

/** 메모리 저장소. broken 이면 읽기와 쓰기가 모두 던진다(사생활 보호 모드), full 이면 쓰기만 던진다. */
class MemStorage implements StorageLike {
  map = new Map<string, string>();
  broken = false; full = false; writes = 0;
  getItem(k: string) { if (this.broken) throw new Error('denied'); return this.map.has(k) ? this.map.get(k)! : null; }
  setItem(k: string, v: string) { if (this.broken || this.full) throw new Error('quota'); this.writes++; this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
}
const BASE = defaultSettings();
const VOL_MAX = 100, VOL_MIN = 0;
/** 기본값과 전부 다른 설정 한 벌. */
const OTHER: Settings = { master: BASE.master - VOLUME_STEP, sfx: BASE.sfx - VOLUME_STEP, bgm: BASE.bgm + VOLUME_STEP, muted: !BASE.muted, haptics: !BASE.haptics, calm: !BASE.calm, textSpeed: 'fast', auto: !BASE.auto, autoSpeed: 'slow', textSize: 'xlarge', contrast: !BASE.contrast };
function setup(storage: StorageLike | null = new MemStorage()) {
  const store = createSettingsStore({ storage, defaults: BASE });
  store.load();
  return store;
}

describe('기본값', () => {
  it('게임이 지금과 같게 도는 값이다: 음소거 아님, 대사 보통, 자동 넘김과 큰 글자 꺼짐, 연출 그대로', () => {
    expect(BASE).toMatchObject({ muted: false, textSpeed: 'normal', auto: false, textSize: 'normal', calm: false, autoSpeed: 'normal', contrast: false, master: VOL_MAX });
    expect(BASE.sfx).toBeGreaterThan(VOL_MIN); expect(BASE.sfx).toBeLessThanOrEqual(VOL_MAX);
    expect(BASE.bgm).toBeLessThan(BASE.sfx); // 배경음은 효과음보다 작게 시작한다
  });
  it('기기가 움직임 줄이기를 켜 두었으면 연출 줄이기가 켜진 채로 시작한다', () => {
    expect(defaultSettings({ reducedMotion: true }).calm).toBe(true);
  });
  it('슬라이더가 기본값에 정확히 설 수 있다', () => {
    expect(BASE.sfx % VOLUME_STEP).toBe(0); expect(BASE.bgm % VOLUME_STEP).toBe(0);
  });
});

describe('검증', () => {
  it('음량은 0~100 의 정수로 맞춘다', () => {
    expect(clampVolume(VOL_MAX + 50, BASE.sfx)).toBe(VOL_MAX);
    expect(clampVolume(VOL_MIN - 3, BASE.sfx)).toBe(VOL_MIN);
    expect(clampVolume(41.6, BASE.sfx)).toBe(42);
    for (const bad of [NaN, Infinity, '50', null, undefined, {}]) expect(clampVolume(bad, BASE.sfx)).toBe(BASE.sfx);
  });
  it('틀린 항목만 기본값으로 두고 나머지는 살린다', () => {
    const got = sanitize({ sfx: 'loud', bgm: 15, muted: 1, textSpeed: 'warp', auto: true, extra: 'x' }, BASE);
    expect(got).toEqual({ ...BASE, bgm: 15, auto: true });
    expect('extra' in got).toBe(false);
  });
  it('객체가 아닌 것은 전부 기본값', () => {
    for (const raw of [null, undefined, 3, 'x', [1, 2]]) expect(sanitize(raw, BASE)).toEqual(BASE);
  });
  it('JSON 이 아니거나 버전 표시가 없으면 기본값', () => {
    for (const t of [null, '', '{', 'null', '[]', '{"sfx":10}', '{"v":0,"sfx":10}', '{"v":"1","sfx":10}']) expect(parseSettings(t, BASE)).toEqual(BASE);
  });
  it('더 새 버전의 설정은 아는 항목만 읽는다', () => {
    const text = JSON.stringify({ v: SETTINGS_V + 1, ...OTHER, future: { deep: true } });
    expect(parseSettings(text, BASE)).toEqual(OTHER);
  });
  it('쓴 것을 그대로 읽는다', () => {
    expect(parseSettings(serializeSettings(OTHER), BASE)).toEqual(OTHER);
    expect(JSON.parse(serializeSettings(OTHER)).v).toBe(SETTINGS_V);
  });
});

describe('저장소', () => {
  it('바꾼 값이 남고, 새로 만든 창구가 다시 읽는다 (새로 고침)', () => {
    const mem = new MemStorage();
    setup(mem).set(OTHER);
    expect(setup(mem).get()).toEqual(OTHER);
  });
  it('저장 슬롯과 다른 키를 쓴다', () => {
    const mem = new MemStorage();
    setup(mem).set({ muted: true });
    expect([...mem.map.keys()]).toEqual([SETTINGS_KEY]);
    for (const slot of [1, 2, 3]) expect(slotKey(slot)).not.toBe(SETTINGS_KEY);
  });
  it('저장소가 없어도 이번 실행 동안은 동작한다', () => {
    const s = setup(null);
    expect(s.get()).toEqual(BASE);
    expect(s.set({ muted: true }).muted).toBe(true);
    expect(s.get().muted).toBe(true);
    expect(s.persistent()).toBe(false);
  });
  it('읽기와 쓰기가 던져도 던지지 않고, 값은 메모리에 남는다', () => {
    const mem = new MemStorage(); mem.broken = true;
    const s = setup(mem);
    expect(s.get()).toEqual(BASE);
    expect(() => s.set({ bgm: VOL_MIN })).not.toThrow();
    expect(s.get().bgm).toBe(VOL_MIN);
    expect(s.persistent()).toBe(false);
  });
  it('쓰기가 막혔다가 풀리면 다음 flush 에 남는다', () => {
    const mem = new MemStorage(); mem.full = true;
    const s = setup(mem);
    s.set({ calm: true });
    expect(mem.map.size).toBe(0);
    mem.full = false;
    expect(s.flush()).toBe(true);
    expect(setup(mem).get().calm).toBe(true);
  });
  it('save 를 미루면 flush 때 한 번만 쓴다 (슬라이더를 끄는 동안)', () => {
    const mem = new MemStorage(), s = setup(mem);
    for (const v of [10, 20, 30]) s.set({ sfx: v }, false);
    expect(mem.writes).toBe(0);
    s.flush(); s.flush();
    expect(mem.writes).toBe(1);
    expect(setup(mem).get().sfx).toBe(30);
  });
  it('set 은 값을 검증한다', () => {
    const s = setup();
    expect(s.set({ sfx: VOL_MAX * 3, textSpeed: 'warp' as Settings['textSpeed'] })).toMatchObject({ sfx: VOL_MAX, textSpeed: BASE.textSpeed });
  });
  it('바뀔 때만 알리고, 끊으면 더는 알리지 않는다', () => {
    const s = setup(), seen: boolean[] = [];
    const off = s.subscribe(x => seen.push(x.muted));
    s.set({ muted: true }); s.set({ muted: true }); s.set({ muted: false });
    off(); s.set({ muted: true });
    expect(seen).toEqual([true, false]);
  });
  it('기본값으로 되돌리면 저장소에도 기본값이 남는다', () => {
    const mem = new MemStorage(), s = setup(mem);
    s.set(OTHER);
    expect(s.reset()).toEqual(BASE);
    expect(setup(mem).get()).toEqual(BASE);
  });
  it('저장소에 깨진 값이 있으면 기본값으로 시작하고, 다음 저장이 그것을 덮는다', () => {
    const mem = new MemStorage(); mem.map.set(SETTINGS_KEY, '{{{');
    const s = setup(mem);
    expect(s.get()).toEqual(BASE);
    s.set({ auto: true });
    expect(setup(mem).get().auto).toBe(true);
  });
});

describe('값 옮기기', () => {
  it('음량은 한 칸씩 움직이고 끝에서 멈춘다', () => {
    expect(stepVolume(BASE.sfx, 1)).toBe(BASE.sfx + VOLUME_STEP);
    expect(stepVolume(BASE.sfx, -1)).toBe(BASE.sfx - VOLUME_STEP);
    expect(stepVolume(VOL_MAX, 1)).toBe(VOL_MAX);
    expect(stepVolume(VOL_MIN, -1)).toBe(VOL_MIN);
  });
  it('칸 사이에 있던 값은 가까운 칸에서 움직인다', () => {
    expect(stepVolume(VOLUME_STEP * 4 + 1, 1) % VOLUME_STEP).toBe(0);
  });
  it('대사 속도는 순서대로 움직이고 끝에서 멈춘다', () => {
    expect(TEXT_SPEEDS).toEqual(['slow', 'normal', 'fast', 'instant']);
    expect(stepTextSpeed('normal', 1)).toBe('fast');
    expect(stepTextSpeed('slow', -1)).toBe('slow');
    expect(stepTextSpeed('instant', 1)).toBe('instant');
  });
});

describe('5단계 항목 (전체 음량, 글자 크기 세 단계, 자동 넘김 속도, 색 대비)', () => {
  it('v1 설정의 큰 글자(bigText 켜짐)는 글자 크기 크게로 옮기고, 나머지 새 항목은 기본값', () => {
    const v1 = JSON.stringify({ v: 1, sfx: 35, bgm: 20, muted: false, haptics: true, calm: true, textSpeed: 'fast', auto: true, bigText: true });
    expect(parseSettings(v1, BASE)).toEqual({ ...BASE, sfx: 35, bgm: 20, calm: true, textSpeed: 'fast', auto: true, textSize: 'large' });
  });
  it('v1 설정의 큰 글자가 꺼져 있으면 글자 크기 보통', () => {
    const v1 = JSON.stringify({ v: 1, bigText: false });
    expect(parseSettings(v1, { ...BASE, textSize: 'xlarge' }).textSize).toBe('normal');
  });
  it('글자 크기가 이미 있으면 옛 bigText 는 읽지 않는다', () => {
    expect(sanitize({ textSize: 'xlarge', bigText: false }, BASE).textSize).toBe('xlarge');
  });
  it('새로 쓰는 설정에는 버전 2 와 새 항목이 들어가고 bigText 는 없다', () => {
    const out = JSON.parse(serializeSettings(OTHER));
    expect(SETTINGS_V).toBe(2);
    expect(out).toMatchObject({ v: 2, master: OTHER.master, textSize: 'xlarge', autoSpeed: 'slow', contrast: true });
    expect('bigText' in out).toBe(false);
  });
  it('모르는 글자 크기 · 자동 속도 · 틀린 전체 음량은 그 항목만 기본값', () => {
    expect(sanitize({ textSize: 'huge', autoSpeed: 'warp', master: 'x', contrast: 1 }, BASE)).toEqual(BASE);
    expect(sanitize({ master: VOL_MAX * 2 }, BASE).master).toBe(VOL_MAX);
  });
  it('목록 값은 순서대로 움직이고 끝에서 멈춘다', () => {
    expect(TEXT_SIZES).toEqual(['normal', 'large', 'xlarge']);
    expect(AUTO_SPEEDS).toEqual(['slow', 'normal', 'fast']);
    expect(stepIn(TEXT_SIZES, 'normal', 1)).toBe('large');
    expect(stepIn(TEXT_SIZES, 'xlarge', 1)).toBe('xlarge');
    expect(stepIn(AUTO_SPEEDS, 'slow', -1)).toBe('slow');
  });
});
