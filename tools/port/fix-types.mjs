// 옮긴 뒤의 손질: 타입만 붙이는 글자 바꾸기와 부팅(main.ts)의 창구 연결. 동작은 바꾸지 않는다.
// port.mjs -> fix-implicit.mjs 뒤에 한 번 돌린다. 찾을 글은 그 파일에 정확히 한 번(또는 적힌 횟수만큼) 나와야 한다.
import { readFileSync, writeFileSync } from 'node:fs';
const SRC = new URL('../../src/', import.meta.url).pathname;
const FIX = {
  'core/screen': [
    ["document.getElementById('game');", "document.getElementById('game') as HTMLCanvasElement;"],
    ["document.getElementById('nm');", "document.getElementById('nm') as HTMLInputElement;"],
  ],
  'audio/sfx': [
    ["import { tune } from '../config';", "import { tune } from '../config';\nimport { audioContext } from '../hook';"],
    ['const ac = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)();', 'const ac = audioContext();'],
    ['tone({ minjun: 190, gwangsik: 150, gwancheol: 220, daeheon: 300, taebeom: 170, seongdo: 330 }[who]', 'tone(({ minjun: 190, gwangsik: 150, gwancheol: 220, daeheon: 300, taebeom: 170, seongdo: 330 } as Record<string, number>)[who]'],
  ],
  'render/art': [
    ["  const L = {\n    crewroom:", "  const L = ({\n    crewroom:"],
    ["  }[loc] || ['#eee', '#ddd'];", "  } as Record<string, string[]>)[loc] || ['#eee', '#ddd'];"],

    ['ctx.rotate({ left: Math.PI, up: -Math.PI / 2, down: Math.PI / 2 }[name]', 'ctx.rotate(({ left: Math.PI, up: -Math.PI / 2, down: Math.PI / 2 } as Record<string, number>)[name]'],
    ['function vgrad(y0: number, y1: number, c1: Loose)', 'function vgrad(y0: number, y1: number, c1: Loose, _c2?: Loose)'],
  ],
  'render/figures': [
    ["[['#ffffff', 9], [FIG.cherry, 4.8]])", "[['#ffffff', 9], [FIG.cherry, 4.8]] as [string, number][])"],
    ["[['#b9c3d0', 10], ['#ffffff', 6.4]])", "[['#b9c3d0', 10], ['#ffffff', 6.4]] as [string, number][])"],

    ['list.forEach(([x, y, r]) =>', 'list.forEach(([x, y, r]: number[]) =>'],
    ["[42, 44, '#ffd766'], [27, 50, '#ffd766']])", "[42, 44, '#ffd766'], [27, 50, '#ffd766']] as [number, number, string][])"],
  ],
  'render/fx': [['const p = { k, x, y, t: 0,', 'const p: Loose = { k, x, y, t: 0,']],
  'save/save': [
    ["import type { Loose } from '../core/types';", "import type { Loose, SaveData } from '../core/types';"],
    ['export function newSave(name: Loose) {', 'export function newSave(name: string): SaveData {'],
    ['export function loadSave() {', 'export function loadSave(): SaveData | null {'],
    ['JSON.parse(localStorage.getItem(SAVE_KEY));', 'JSON.parse(localStorage.getItem(SAVE_KEY) as string);'],
  ],
  'scenes/vn': [["[[UI.navy, 9], ['#ffffff', 5]])", "[[UI.navy, 9], ['#ffffff', 5]] as [string, number][])"]],
  'narrative/vn': [['export function afterActs() {', 'export function afterActs(): Loose[] {']],
  'shop/day': [['bit, say: null };', 'bit, say: null as Loose };'], ['const need = {};', 'const need: Record<string, number> = {};']],
  'scenes/tutor': [
    ['const need = {};', 'const need: Record<string, number> = {};'],
    ["({ '': 'open_burger', wrong: 'trash', nopatty: 'grill' })[s]", "({ '': 'open_burger', wrong: 'trash', nopatty: 'grill' } as Record<string, string>)[s]"],
    ["({ '': ['open_burger'], wrong: ['trash'], nopatty: ['grill'], grilling: [] })[s]", "({ '': ['open_burger'], wrong: ['trash'], nopatty: ['grill'], grilling: [] } as Record<string, string[]>)[s]"],
    [".filter(([, id]) => !['pause', 'esc', 'conedrop'].includes(id))", ".filter(([, id]) => !['pause', 'esc', 'conedrop'].includes(id as string))"],
  ],
  'scenes/play': [
    ["[['#ffffff', 10], [UI.cherry, 5.5]])", "[['#ffffff', 10], [UI.cherry, 5.5]] as [string, number][])"],

    [".forEach(a => zone(a[0], a[1], 752, 92, 84));", ".forEach((a: Loose) => zone(a[0], a[1], 752, 92, 84));"],
    ['.forEach(([id, x, y, label, c, icon, key], i) => {', '.forEach(([id, x, y, label, c, icon, key]: Loose, i) => {'],
    ["const SHORT = {", "const SHORT: Record<string, string> = {"],
    ['dot = { bad: UI.cherry, good: UI.mint, info: UI.brand }[d.toast.kind]', 'dot = ({ bad: UI.cherry, good: UI.mint, info: UI.brand } as Record<string, string>)[d.toast.kind]'],
  ],
  'main': [
    ["import type { Loose } from './core/types';", "import type { Loose } from './core/types';\nimport type { GameHook } from './hook';"],
    ['const p = taps.shift();', 'const p = taps.shift()!;'],

    ["import { clock, params } from './hook';", "import { clock, install, params } from './hook';\nimport { CONFIG } from './config';\nimport { STORY } from './content/index';\nimport { rng } from './core/rng';\nimport { imgs } from './assets/images';\nimport { loadSave, newSave, persist, wipeSave } from './save/save';\nimport { relIdx, relOf } from './relationship/rel';\nimport { startDay } from './shop/day';"],
    ['window.game = {\n', 'install({\n'],
    ['  press(code: Loose) {', '  press(code: string) {'],
    ['  hold(code: Loose, on: Loose) { on ? down.add(code) : down.delete(code); },', '  hold(code: string, on: boolean) { if (on) down.add(code); else down.delete(code); },'],
    ["    if (draw) { ALPHA = alpha; drawFrame(); }\n  },\n};\n", "    if (draw) { ALPHA = alpha; drawFrame(); }\n  },\n} as GameHook);\n// 개발·점검용: 모듈 안의 것들을 콘솔과 점검 스크립트에서 볼 수 있게 한다. 개발 서버이거나 주소에 ?debug=1 이 있을 때만.\nif (import.meta.env.DEV || params.get('debug') === '1') {\n  (window as Loose).__gb = { G, scenes, STORY, tune, CONFIG, ART, imgs, boot, reset, rng, step, drawFrame, startDay, newSave, loadSave, persist, wipeSave, relIdx, relOf };\n}\n"],
  ],
};
for (const mod in FIX) {
  const file = SRC + mod + '.ts'; let text = readFileSync(file, 'utf8');
  for (const [a, b, n = 1] of FIX[mod]) { if (text.split(a).length - 1 !== n) throw new Error(`${mod}: expected ${n} of: ${a.slice(0, 70)} (found ${text.split(a).length - 1})`); text = text.split(a).join(b); }
  writeFileSync(file, text);
}
// 화면 밖 캔버스의 2d 컨텍스트는 언제나 있다 (타입만 좁힌다)
for (const mod of ['core/screen', 'render/widgets', 'scenes/vn', 'render/figures', 'scenes/play', 'scenes/day', 'scenes/result', 'scenes/title', 'scenes/tutor', 'render/art']) {
  const file = SRC + mod + '.ts', text = readFileSync(file, 'utf8'), next = text.replace(/\.getContext\('2d'\)(?!!)/g, ".getContext('2d')!");
  if (next !== text) writeFileSync(file, next);
}
console.log('fix-types ok');
