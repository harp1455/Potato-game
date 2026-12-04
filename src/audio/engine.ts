// 오디오 엔진: AudioContext 하나와 버스 셋(마스터 ← 효과음, 배경음). 음량 설정을 버스의 게인에 잇는다.
// 탭이 숨겨지면 멈추고 돌아오면 잇는다. 음마다 만든 노드는 끝나면 끊어서 쌓이지 않게 한다.
import { tune } from '../config';
import { audioContext } from '../hook';
import { getSettings, onSettings } from '../settings/index';
import type { Settings } from '../settings/index';
import type { Note } from './sounds';

/** 버스 셋. 효과음과 배경음은 마스터로, 마스터는 출력으로 간다. */
export interface Buses { master: GainNode; sfx: GainNode; bgm: GainNode }
/** 켜진 오디오. */
export interface Rig extends Buses { ac: AudioContext }

/** 켜진 오디오. 첫 입력(startAudio) 전에는 null. */
export let audio: Rig | null = null;
let resuming = false, live = 0;

/** 설정에서 버스의 게인을 계산한다. 음소거면 마스터가 0, 아니면 조정값 volume 에 전체 음량(0~100)을 곱한다. */
export function busLevels(s: Settings): { master: number; sfx: number; bgm: number } {
  return { master: s.muted ? 0 : tune.volume * (typeof s.master === 'number' ? s.master : 100) / 100, sfx: s.sfx / 100 * tune.sfxLevel, bgm: s.bgm / 100 * tune.bgmLevel };
}
/** 그 컨텍스트에 버스 셋을 만들어 설정의 음량을 건다 (실제 재생과 OfflineAudioContext 점검이 같은 것을 쓴다). */
export function makeBuses(ac: BaseAudioContext, s: Settings): Buses {
  const L = busLevels(s), master = ac.createGain(), sfx = ac.createGain(), bgm = ac.createGain();
  master.gain.value = L.master; sfx.gain.value = L.sfx; bgm.gain.value = L.bgm;
  sfx.connect(master); bgm.connect(master); master.connect(ac.destination);
  return { master, sfx, bgm };
}
function applyLevels() {
  if (!audio) return;
  const L = busLevels(getSettings());
  audio.master.gain.value = L.master; audio.sfx.gain.value = L.sfx; audio.bgm.gain.value = L.bgm;
}

const started: (() => void)[] = [];
/** 오디오가 처음 켜질 때 한 번 부를 것을 건다 (배경음). */
export function onAudioStart(fn: () => void) { if (audio) fn(); else started.push(fn); }

function wake() {
  if (!audio || document.visibilityState === 'hidden' || audio.ac.state === 'running' || audio.ac.state === 'closed' || resuming) return; // iOS 의 'interrupted' 에서도 다시 잇는다
  resuming = true;
  const done = () => { resuming = false; };
  try { audio.ac.resume().then(done, done); } catch (e) { resuming = false; }
}
/** 오디오를 켠다: 첫 입력에서 부른다(브라우저는 입력 전에 소리를 내지 못하게 한다). 여러 번 불러도 된다. */
export function startAudio() {
  if (!audio) {
    let ac: AudioContext;
    try { ac = audioContext(); } catch (e) { return; } // 오디오를 못 쓰는 곳: 소리 없이 계속한다
    audio = { ac, ...makeBuses(ac, getSettings()) };
    for (const fn of started.splice(0)) fn();
  }
  wake();
}
/** 지금 소리를 낼 수 있는가: 켜져 있고, 탭이 보이고, 음소거가 아니다. */
export function canPlay(): boolean {
  return !!audio && !getSettings().muted && document.visibilityState !== 'hidden' && (audio.ac.state === 'running' || resuming);
}
/** 지금 살아 있는 효과음 음의 수 (끝나면 줄어든다: 정리 점검용). */
export function voiceCount(): number { return live; }

/**
 * 음들을 dest 로 낸다. 음마다 오실레이터와 게인 하나씩: 끝나면 끊는다.
 * @param t0 시작 시각 (컨텍스트의 시간). 실제 재생과 점검용 렌더가 같이 쓴다.
 */
export function playNotes(ac: BaseAudioContext, dest: AudioNode, notes: Note[], t0: number, onEnd?: () => void) {
  for (const n of notes) {
    const t = t0 + (n.at || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = n.type || 'triangle'; o.frequency.setValueAtTime(n.f, t);
    if (n.to) o.frequency.exponentialRampToValueAtTime(n.to, t + n.d);
    // 4ms 동안 올라왔다가 길이만큼 잦아든다: 0 에서 시작해야 딸깍 소리가 나지 않는다
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(n.v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + n.d);
    o.connect(g); g.connect(dest);
    o.onended = () => { o.disconnect(); g.disconnect(); if (onEnd) onEnd(); };
    o.start(t); o.stop(t + n.d + 0.01);
  }
}
/** 효과음 버스로 음들을 낸다. 동시에 살아 있는 음이 tune.sfxVoices 를 넘으면 내지 않는다. */
export function voice(notes: Note[]) {
  if (!audio || !notes.length || live + notes.length > tune.sfxVoices) return;
  live += notes.length;
  playNotes(audio.ac, audio.sfx, notes, audio.ac.currentTime, () => { live--; });
}

onSettings(applyLevels);
addEventListener('tune', applyLevels); // 조정 패널이 음량 값을 바꿨다
// 탭이 숨겨지면 컨텍스트째 멈춘다(효과음도 배경음도). 돌아오면 잇는다
document.addEventListener('visibilitychange', () => {
  if (!audio) return;
  if (document.visibilityState === 'hidden') { if (audio.ac.state === 'running') { try { void audio.ac.suspend(); } catch (e) { /* 닫힌 컨텍스트 */ } } }
  else wake();
});
