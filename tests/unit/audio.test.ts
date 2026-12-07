// 효과음과 배경음의 악보(src/audio/sounds.ts, music.ts): 브라우저 없이 볼 수 있는 것. 실제 소리의 세기는 통합 테스트와 tools/qa/audio-check.mjs 가 잰다.
import { describe, expect, it } from 'vitest';
import { SOUNDS, allowAt, blipNotes, dropNotes, notesEnd } from '../../src/audio/sounds';
import type { Note } from '../../src/audio/sounds';
import { LOOPS, MUSIC, MUSIC_PRIVATE, MUSIC_TERMS, loopFrames, loopSeconds, midiHz, musicCredit, publicSlot, trackFor } from '../../src/audio/music';

const ALL: Record<string, Note[]> = SOUNDS;
const HEAR_LO = 60, HEAR_HI = 4000, FULL = 1, RATE = 22050, A4 = 440, A4_MIDI = 69, OCTAVE = 12;

describe('효과음', () => {
  it('음마다 세기는 0~1, 길이는 0 보다 길고, 높이는 들리는 범위다', () => {
    for (const [name, notes] of Object.entries(ALL)) for (const n of notes) {
      expect(n.v, name).toBeGreaterThan(0); expect(n.v, name).toBeLessThanOrEqual(FULL);
      expect(n.d, name).toBeGreaterThan(0);
      for (const f of [n.f, n.to ?? n.f]) { expect(f, name).toBeGreaterThanOrEqual(HEAR_LO); expect(f, name).toBeLessThanOrEqual(HEAR_HI); }
    }
  });
  it('한 소리의 음을 다 더해도 1 을 넘지 않는다 (혼자서는 찌그러지지 않는다)', () => {
    for (const [name, notes] of Object.entries(ALL)) expect(notes.reduce((a, n) => a + n.v, 0), name).toBeLessThanOrEqual(FULL);
  });
  it('톱니파와 사각파는 쓰지 않는다 (귀에 거슬린다)', () => {
    for (const notes of Object.values(ALL)) for (const n of notes) expect(['sine', 'triangle', undefined]).toContain(n.type);
  });
  it('화면 조작음은 반 초 안에 끝난다', () => {
    for (const k of ['tap', 'confirm', 'cancel', 'slide'] as const) expect(notesEnd(SOUNDS[k])).toBeLessThan(0.5);
  });
  it('재료를 쌓을수록 높아지되 끝없이 높아지지는 않는다', () => {
    expect(dropNotes(3)[0].f).toBeGreaterThan(dropNotes(1)[0].f);
    expect(dropNotes(1e6)[0].f).toBeLessThanOrEqual(HEAR_HI);
    expect(dropNotes(-5)[0].f).toBe(dropNotes(0)[0].f);
  });
  it('대사 소리는 세기가 0 이면 없다', () => {
    expect(blipNotes('seongdo', 0)).toEqual([]);
    expect(blipNotes('seongdo', 0.03)).toHaveLength(1);
    expect(blipNotes('모르는 사람', 0.03)[0].f).toBeGreaterThan(0);
  });
  it('같은 소리는 간격 안에 다시 내지 않는다', () => {
    const GAP = 0.03;
    expect(allowAt(undefined, 0, GAP)).toBe(true);
    expect(allowAt(1, 1, GAP)).toBe(false);          // 같은 프레임
    expect(allowAt(1, 1 + GAP / 2, GAP)).toBe(false);
    expect(allowAt(1, 1 + GAP, GAP)).toBe(true);
    expect(allowAt(5, 1, GAP)).toBe(true);           // 시계가 되돌아갔다(컨텍스트가 바뀌었다): 막지 않는다
  });
});

describe('배경음', () => {
  it('음 번호를 주파수로', () => {
    expect(midiHz(A4_MIDI)).toBeCloseTo(A4);
    expect(midiHz(A4_MIDI + OCTAVE)).toBeCloseTo(A4 * 2);
  });
  it('루프마다 세기가 작고, 다 겹쳐도 1 을 넘지 않는다', () => {
    for (const [name, L] of Object.entries(LOOPS)) {
      const chord = Math.max(...L.chords.map(c => c.length));
      // 화음 둘이 겹치는 순간(앞 마디의 여운) + 얹는 음 전부
      expect(chord * 2 * L.pad * 1.35 + L.top.length * L.topVol, name).toBeLessThan(FULL);
      expect(L.pad, name).toBeLessThanOrEqual(0.06);
    }
  });
  it('루프의 길이는 마디 수와 빠르기에서 나오고, 표본 수는 정수다', () => {
    for (const L of Object.values(LOOPS)) {
      expect(loopSeconds(L)).toBeCloseTo(L.chords.length * 4 * 60 / L.bpm);
      expect(Number.isInteger(loopFrames(L, RATE))).toBe(true);
      expect(loopSeconds(L)).toBeGreaterThanOrEqual(12); // 너무 짧으면 되풀이가 귀에 걸린다
    }
  });
  it('얹는 음은 화음 안의 음을 가리킨다', () => {
    for (const L of Object.values(LOOPS)) for (const [at, k] of L.top) { expect(at).toBeGreaterThanOrEqual(0); expect(at).toBeLessThan(4); expect(k).toBeLessThan(L.chords[0].length); }
  });
  it('장면마다 곡이 정해진다: 설정 화면은 틀던 것을 그대로 둔다', () => {
    expect(trackFor('title')).toBe('title');
    for (const s of ['play', 'pause']) expect(trackFor(s)).toBe('shop');
    for (const s of ['play', 'pause']) expect(trackFor(s, true)).toBe('peak'); // 피크타임에는 영업 곡이 바뀐다
    expect(trackFor('tutor')).toBe('tutor'); // 연습
    expect(trackFor('play', false, true)).toBe('tutor'); // 첫날 가르치는 영업
    expect(trackFor('play', true, true)).toBe('peak'); // 그래도 피크타임은 피크 곡
    expect(trackFor('event', true)).toBe('talk');
    for (const s of ['event', 'pick', 'results']) expect(trackFor(s)).toBe('talk');
    expect(trackFor('settings')).toBeUndefined();
    expect(trackFor('figures')).toBeNull();
  });
});
describe('곡 파일', () => {
  it('칸마다 파일 하나, 이름이 겹치지 않고, 출처와 라이선스가 적혀 있다 (받은 곡, 공개 곡)', () => {
    for (const table of [MUSIC_PRIVATE, MUSIC] as Record<string, { file: string; title: string; artist: string; url: string; licence: string; credit: string }>[]) {
      const files = Object.values(table).map(m => m.file);
      expect(new Set(files).size).toBe(files.length);
      for (const [t, m] of Object.entries(table)) { expect(LOOPS).toHaveProperty(t); expect(m.file).toMatch(/^[a-z]+\.mp3$/); expect(m.artist && m.title && m.url && m.licence && m.credit).toBeTruthy(); }
    }
    expect(Object.keys(MUSIC_PRIVATE).sort()).toEqual(Object.keys(LOOPS).sort());
    expect(publicSlot('tutor')).toBe('shop');
  });
  it('출처 표시: 트는 곡만, 같은 곡은 한 번. CC BY 곡이면 라이선스 줄, OpenTracks 곡이면 이용약관', () => {
    expect(musicCredit(() => null)).toEqual([]);
    const pub = musicCredit(t => MUSIC[publicSlot(t)]);
    expect(pub).toHaveLength(Object.keys(MUSIC).length + 1); // 튜토리얼은 영업 곡과 같아 한 번만
    expect(pub[pub.length - 1]).toMatch(/Attribution 4\.0/);
    const priv = musicCredit(t => MUSIC_PRIVATE[t]);
    expect(priv).toEqual([...Object.values(MUSIC_PRIVATE).map(m => m.credit).sort((a, b) => priv.indexOf(a) - priv.indexOf(b)), ...MUSIC_TERMS]);
    expect(priv.join(' ')).toContain('추출');
    expect(musicCredit(t => (t === 'peak' ? MUSIC.peak : null))[0]).toContain(MUSIC.peak.title);
  });
});
