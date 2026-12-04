// 대본 자동 검사: 형식, 길이, 개수, 말투 금칙어, 표시(flag) 정합.
// 엔진과 따로 돈다: 대본(STORY)만 받아서 보고, 브라우저 API 를 쓰지 않는다.
//   npm run check:content              전체 (개수 미달도 오류: 출시 기준)
//   node tools/content/check.mjs seongdo        한 크루만
//   node tools/content/check.mjs --draft        작성 중: 개수 미달은 경고
// tests/unit/content.test.ts 가 같은 검사를 단위 테스트로 돌린다 (CI 에서 막는다).
//   node tools/content/check.mjs --final        사건·성장의 문장 키가 빠진 것도 오류 (아니면 '작성 대기'로 센다)
// 3단계 데이터(data/progression.json, shop.json, incidents.json, difficulty.json, crew-skills.json)도 여기서 본다: validateGrowthData.
// 새 장면은 src/content/ 의 목록(events, daily, before, weekend, dates, chats)에 넣기만 하면 여기서 자동으로 검사된다.
import { EFFECT_KEYS, INCIDENT_KEYS, MOD_KEYS, NEED_KEYS, STATION_IDS, TIMINGS, UNLOCK_IDS, WHEN_KEYS } from '../../src/game/growth-types';
import type { GrowthData } from '../../src/game/data';
import { GOAL_STATS } from '../../src/game/goals';

/** 대본의 한 줄: 지문(n), 대사(s + t), 선택(c) 가운데 하나. */
export interface StoryNode {
  n?: string; s?: string; t?: string; tb?: string; f?: string;
  c?: StoryOption[];
  if?: string; ifnot?: string; set?: string;
  [key: string]: unknown;
}
/** 선택지 하나. */
export interface StoryOption { t: string; tb?: string; aff?: number; sta?: number; flag?: string; then: StoryNode[]; [key: string]: unknown }
/** 장면 하나. */
export interface StoryScene { id?: string; loc?: string; place?: string; rel?: number; max?: number; nodes: StoryNode[]; bonus?: StoryNode[]; ask?: string; askB?: string; [key: string]: unknown }
/** 근무 중 잡담: 질문과 대답 둘 ([대답, 호감도, 반응]). */
export interface StoryChat { q: string; a: [string, number, string][]; rel?: number }
/** 검사가 읽는 대본의 모양. */
export interface StoryData {
  crew: Record<string, { rider?: boolean }>;
  events: Record<string, StoryScene[]>;
  daily: Record<string, StoryScene[]>;
  before: Record<string, StoryScene[]>;
  weekend: Record<string, StoryScene[]>;
  dates: Record<string, Record<string, StoryScene>>;
  dateTypes: { id: string }[];
  chats: Record<string, StoryChat[]>;
}

/** 검사 결과. errors 가 하나라도 있으면 실패다. */
export interface Report {
  summary: Record<string, string>;
  errors: string[];
  warnings: string[];
  /** 경고 가운데 금칙어에 걸린 것 (warnings 에도 들어 있다). */
  banned: string[];
  /** 아직 쓰지 않은 사건·성장의 문장 키 (작성 대기). --final 이면 errors 에도 들어간다. */
  pending?: string[];
}
/** 검사 옵션. */
export interface Options {
  /** 이 크루만 본다. */
  only?: string;
  /** 개수 미달도 오류로 본다 (아니면 경고). */
  final?: boolean;
  /** 엔진이 세우는 표시 (사건·상점·승진이 세우는 것). 대본의 if / ifnot 가 읽어도 된다. */
  engineFlags?: readonly string[];
  /** 사건·성장의 문장 키가 없으면 오류로 본다 (아니면 '작성 대기'로 센다). */
  linesFinal?: boolean;
}

/** 쓸 수 있는 표정. */
export const FACES = ['neutral', 'smile', 'shy', 'surprised', 'flustered', 'happy', 'work', 'annoyed', 'angry', 'tears', 'scorn'];
/** 쓸 수 있는 장소 (배경 그림의 이름). */
export const LOCS = ['crewroom', 'alley', 'hall', 'grill', 'freezer', 'eaves', 'counter', 'street', 'cafe', 'bar', 'home', 'river', 'rooftop', 'car', 'park', 'cinema'];
/** 글자 수 한도: 대사와 지문, 선택지, 장소 이름, 약속을 청하는 말. 대사 창에 들어가는 길이다. */
export const MAX_T = 88, MAX_OPT = 30, MAX_PLACE = 9, MAX_ASK = 48;
/** 잡담의 글자 수 한도: 질문, 대답, 반응. */
export const MAX_CHAT_Q = 17, MAX_CHAT_A = 9, MAX_CHAT_RE = 40;
/** 금칙어: [찾는 것, 까닭]. 걸리면 경고다. */
export const BAN: [RegExp, string][] = [
  [/맥도날드|버거킹|롯데리아|맘스터치|KFC|빅맥|와퍼|불고기버거|해피밀|쉐이크쉑|서브웨이|스타벅스/, '실제 브랜드/메뉴 이름'],
  [/아이고|아이구|어이쿠|에구|허허|껄껄|자네|구먼|구만\b|하게나|일세\b|이라네|했다네|하오\b|이오\b|하시오|마시오|로군|이로다|겠소|했소|있소|없소|그렇소/, '아저씨 말투/하오체'],
  [/하였습니다|하십시오|입니다만|이지 말입니다/, '다나까/선언형(근무 밖)'],
  [/그것은|그녀|당신(?!들)|~에 대하여|에 의해|것으로 보인다|하지 않을 수 없|라고 할 수 있/, '번역투 의심'],
  [/숨을 삼켰|입꼬리가 올라|심장이 쿵|공기가 달라|시간이 멈춘|묘한 긴장|알 수 없는 감정|가슴이 뛰/, '상투어'],
  [/키스|입을 맞|입술을 포|혀를|혀가|혀로|벗기|벗었|알몸|침대에 눕|신음|섹스|성관계|잠자리를/, '수위(이번 범위 밖)'],
  [/—|–/, '줄표(—) 사용: 쉼표나 마침표, … 로'],
];
/** 장면 종류별 기준: [본줄기 최소, 최대(권장), 선택 최소, 최대]. */
export const NEED: Record<Kind, [number, number, number, number]> = { events: [14, 24, 2, 2], daily: [5, 12, 0, 1], before: [4, 10, 1, 1], weekend: [12, 24, 1, 2], dates: [8, 16, 1, 2] };
/** 크루마다 긴 이야기의 수. */
export const STORY_COUNT = 9;

type Kind = 'events' | 'daily' | 'before' | 'weekend' | 'dates';
type Stat = { id?: string; rel: number; max?: number; nodes: number; choices: number; old: boolean; bonus: boolean };

// 처음 쓴 장면들(길이 기준을 정하기 전의 것)은 형식만 본다
const OLD = (id: string) => /^(seongdo|minjun|gwangsik|gwancheol|daeheon|taebeom)[1-4]$/.test(id) || /_d[12]$/.test(id) || /_g[0-2]$/.test(id) || /^date_[a-z]+_(coffee|walk|meal|drink|home)$/.test(id);

/** 대본 전체를 검사한다. */
export function validateStory(S: StoryData, opts: Options = {}): Report {
  const only = opts.only, FINAL = !!opts.final;
  const errs: string[] = [], warns: string[] = [], banned: string[] = [];
  const ban = (m: string) => { warns.push(m); banned.push(m); };
  const CREW = Object.keys(S.crew), PARTNERS = CREW.filter(c => !S.crew[c].rider);
  const ids = new Set<string>(), flagsSet = new Set<string>(), flagsUsed: [string, string][] = [];
  function scanFlags(nodes?: StoryNode[]) { for (const n of nodes || []) { if (n.set) flagsSet.add(n.set); if (n.c) for (const o of n.c) { if (o.flag) flagsSet.add(o.flag); scanFlags(o.then); } } }
  function allScenes(fn: (e: StoryScene, c: string, kind: Kind, i: number | string) => void) {
    for (const c of CREW) {
      (S.events[c] || []).forEach((e, i) => fn(e, c, 'events', i));
      (S.daily[c] || []).forEach((e, i) => fn(e, c, 'daily', i));
      (S.before[c] || []).forEach((e, i) => fn(e, c, 'before', i));
      (S.weekend[c] || []).forEach((e, i) => fn(e, c, 'weekend', i));
      for (const t of S.dateTypes) { const d = S.dates[c] && S.dates[c][t.id]; if (d) fn({ ...d, id: `date_${c}_${t.id}` }, c, 'dates', t.id); }
    }
  }
  allScenes(e => { scanFlags(e.nodes); scanFlags(e.bonus); });
  flagsSet.add('banmal_seongdo'); flagsSet.add('banmal_daeheon');
  for (const f of opts.engineFlags || []) flagsSet.add(f);
  function checkText(where: string, s: unknown, max: number, isOld: boolean) {
    if (typeof s !== 'string' || !s.trim()) { errs.push(`${where}: 빈 문장`); return; }
    if (isOld) return;
    if (s.length > max) errs.push(`${where}: ${s.length}자 (최대 ${max}자) "${s.slice(0, 24)}…"`);
    for (const [re, why] of BAN) { const m = s.match(re); if (m) ban(`${where}: ${why} "${m[0]}" → "${s.slice(0, 40)}"`); }
    if (/\{(?!name\})/.test(s)) errs.push(`${where}: {name} 말고 다른 중괄호`);
  }
  function checkNodes(where: string, nodes: StoryNode[] | undefined, isOld: boolean, depth = 0) {
    let choices = 0, count = 0;
    if (!Array.isArray(nodes) || !nodes.length) { errs.push(`${where}: nodes 가 비었음`); return { choices, count }; }
    nodes.forEach((n, i) => {
      const w = `${where}[${i}]`, kinds = ['n', 's', 'c'].filter(k => n[k] !== undefined);
      if (kinds.length !== 1) { errs.push(`${w}: n / s+t / c 중 하나만 있어야 함 (${Object.keys(n).join(',')})`); return; }
      for (const k of Object.keys(n)) if (!['n', 's', 't', 'tb', 'f', 'c', 'if', 'ifnot', 'set'].includes(k)) errs.push(`${w}: 모르는 키 ${k}`);
      if (n.if) flagsUsed.push([w, n.if]); if (n.ifnot) flagsUsed.push([w, n.ifnot]);
      if (n.n !== undefined) { checkText(w, n.n, MAX_T, isOld); count++; }
      if (n.s !== undefined) {
        if (!CREW.includes(n.s)) errs.push(`${w}: 모르는 화자 ${n.s}`);
        checkText(w, n.t, MAX_T, isOld); if (n.tb !== undefined) checkText(w + '.tb', n.tb, MAX_T, isOld);
        if (n.f !== undefined && !FACES.includes(n.f)) errs.push(`${w}: 모르는 표정 ${n.f}`);
        if (!isOld && n.f === undefined) warns.push(`${w}: 표정(f) 없음`);
        count++;
      }
      if (n.c !== undefined) {
        choices++;
        if (depth > 0) errs.push(`${w}: 선택지 안의 선택지는 쓰지 않음`);
        if (!Array.isArray(n.c) || n.c.length < 2 || n.c.length > 3) errs.push(`${w}: 선택지는 2~3개`);
        (n.c || []).forEach((o, k) => {
          const ow = `${w}.c[${k}]`;
          for (const kk of Object.keys(o)) if (!['t', 'tb', 'aff', 'sta', 'flag', 'then'].includes(kk)) errs.push(`${ow}: 모르는 키 ${kk}`);
          checkText(ow, o.t, MAX_OPT, isOld); if (o.tb !== undefined) checkText(ow + '.tb', o.tb, MAX_OPT, isOld);
          if (o.aff !== undefined && !(Number.isInteger(o.aff) && o.aff >= 0 && o.aff <= 4)) errs.push(`${ow}: aff 는 0~4`);
          if (!isOld && o.aff === undefined) warns.push(`${ow}: aff 없음`);
          if (!Array.isArray(o.then) || !o.then.length) errs.push(`${ow}: then 이 비었음`); else checkNodes(ow + '.then', o.then, isOld, depth + 1);
        });
      }
    });
    return { choices, count };
  }
  const blank = () => ({ events: [], daily: [], before: [], weekend: [], dates: [] } as Record<Kind, Stat[]>);
  const stat: Record<string, Record<Kind, Stat[]>> = {};
  allScenes((e, c, kind, i) => {
    if (only && c !== only) return;
    const w = `${c}.${kind}.${e.id || i}`, isOld = OLD(e.id || '');
    if (!e.id) errs.push(`${w}: id 없음`); else if (ids.has(e.id)) errs.push(`${w}: id 중복`); else ids.add(e.id);
    if (!LOCS.includes(e.loc as string)) errs.push(`${w}: 모르는 장소 loc=${e.loc}`);
    if (typeof e.place !== 'string' || !e.place) errs.push(`${w}: place 없음`); else if (!isOld && e.place.length > MAX_PLACE) errs.push(`${w}: place ${e.place.length}자 (최대 ${MAX_PLACE}자)`);
    if (e.rel !== undefined && ![0, 1, 2, 3].includes(e.rel)) errs.push(`${w}: rel 은 0~3`);
    if (e.max !== undefined && (e.max < (e.rel || 0) || e.max > 3)) errs.push(`${w}: max 는 rel 이상 3 이하`);
    const r = checkNodes(w, e.nodes, isOld);
    if (e.bonus) checkNodes(w + '.bonus', e.bonus, isOld);
    if ((kind === 'weekend' || kind === 'dates')) { if (typeof e.ask !== 'string' || !e.ask) errs.push(`${w}: ask 없음`); else if (!isOld && e.ask.length > MAX_ASK) errs.push(`${w}: ask ${e.ask.length}자 (최대 ${MAX_ASK}자)`); if (e.askB !== undefined) checkText(w + '.askB', e.askB, MAX_ASK, isOld); }
    (stat[c] = stat[c] || blank())[kind].push({ id: e.id, rel: e.rel || 0, max: e.max, nodes: r.count, choices: r.choices, old: isOld, bonus: !!e.bonus });
    if (isOld) return;
    const need = NEED[kind];
    if (r.count < need[0] || r.count > need[1]) warns.push(`${w}: 본줄기 ${r.count}줄 (권장 ${need[0]}~${need[1]})`);
    if (r.choices < need[2] || r.choices > need[3]) errs.push(`${w}: 선택 ${r.choices}번 (${need[2]}~${need[3]}번이어야 함)`);
    if (kind === 'events' && !e.bonus) errs.push(`${w}: bonus(평가 A 이상 추가 장면) 없음`);
  });
  for (const [w, f] of flagsUsed) if (!flagsSet.has(f)) errs.push(`${w}: 쓰이지만 어디서도 세우지 않는 표시 ${f}`);
  // 개수와 순서
  const miss = FINAL ? errs : warns;
  for (const c of CREW) {
    if (only && c !== only) continue;
    const st = stat[c] || blank(), rider = !PARTNERS.includes(c);
    const ev = st.events;
    ev.forEach((e, i) => { if (e.id !== c + (i + 1)) errs.push(`${c}.events[${i}]: id 는 ${c}${i + 1} 이어야 함 (지금 ${e.id})`); if (i && e.rel < ev[i - 1].rel) errs.push(`${c}.events.${e.id}: rel 이 앞 이야기보다 낮음`); });
    if (ev.length !== STORY_COUNT) miss.push(`${c}: 긴 이야기 ${ev.length}개 (9개여야 함: 5~6은 rel 2, 7~9는 rel 3)`);
    else { [4, 5].forEach(i => { if (ev[i].rel !== 2) errs.push(`${c}.events.${ev[i].id}: rel 2 여야 함`); }); [6, 7, 8].forEach(i => { if (ev[i].rel !== 3) errs.push(`${c}.events.${ev[i].id}: rel 3 이어야 함`); }); }
    const nd = st.daily.filter(e => !e.old);
    if (nd.length < 4) miss.push(`${c}: 새 일상 ${nd.length}개 (4개 이상, 그중 rel 3 이 2개)`); else if (nd.filter(e => e.rel === 3).length < 2) miss.push(`${c}: 호감(rel 3) 일상이 2개 미만`);
    if (st.daily.filter(e => e.rel === 0).length < 2) errs.push(`${c}: rel 0 일상이 2개 미만 (누구나 볼 수 있는 일상이 있어야 함)`);
    const nb = st.before.filter(e => !e.old), want = rider ? [2, 1, 1, 2] : [2, 2, 2, 2];
    want.forEach((n, k) => { const have = nb.filter(e => e.rel === k).length; if (have < n) miss.push(`${c}: 출근 전 장면 rel ${k} 이 ${have}개 (${n}개 이상)`); });
    if (!st.before.some(e => e.rel === 0 && e.max === undefined) && nb.length) warns.push(`${c}: rel 0 이고 max 없는 출근 전 장면이 하나는 있어야 함 (어느 단계에서도 나올 수 있게)`);
    if (st.weekend.length < 2) miss.push(`${c}: 주말 약속 ${st.weekend.length}개 (2개 이상)`);
    for (const t of S.dateTypes) if (!(S.dates[c] && S.dates[c][t.id])) miss.push(`${c}: 약속 '${t.id}' 장면 없음`);
    if (!rider) {
      const ch = (S.chats[c] || []);
      if (ch.length < 12) miss.push(`${c}: 잡담 ${ch.length}개 (12개 이상: 새로 4개, 그중 rel 3 이 2개)`); else if (ch.filter(x => x.rel === 3).length < 2) miss.push(`${c}: 호감(rel 3) 잡담이 2개 미만`);
      ch.forEach((x, i) => {
        if (i < 8) return;
        if (typeof x.q !== 'string' || x.q.length > MAX_CHAT_Q) errs.push(`${c}.chats[${i}]: q ${String(x.q).length}자 (최대 ${MAX_CHAT_Q}자)`);
        if (!Array.isArray(x.a) || x.a.length !== 2) { errs.push(`${c}.chats[${i}]: a 는 2개`); return; }
        x.a.forEach((a, k) => { if (a[0].length > MAX_CHAT_A) errs.push(`${c}.chats[${i}].a[${k}]: 대답 ${a[0].length}자 (최대 ${MAX_CHAT_A}자)`); if (![1, 2].includes(a[1])) errs.push(`${c}.chats[${i}].a[${k}]: 호감도는 1 또는 2`); if (a[2].length > MAX_CHAT_RE) errs.push(`${c}.chats[${i}].a[${k}]: 반응 ${a[2].length}자 (최대 ${MAX_CHAT_RE}자)`); for (const [re, why] of BAN) if (re.test(a[2]) || re.test(x.q)) ban(`${c}.chats[${i}]: ${why}`); });
      });
    }
  }
  const summary = Object.fromEntries(Object.entries(stat).map(([c, s]) => [c, `이야기 ${s.events.length} · 일상 ${s.daily.length} · 출근 전 ${s.before.length} · 주말 ${s.weekend.length} · 약속 ${s.dates.length} · 잡담 ${(S.chats[c] || []).length}`]));
  return { summary, errors: errs, warnings: warns, banned };
}


// ---- 3단계 데이터 검사 --------------------------------------------------------------------
/** 데이터 안의 글자 수 한도: 이름, 설명. */
export const MAX_NAME = 20, MAX_DESC = 64;
/** 사건의 대사가 나오는 자리. say · handoff · done 은 파트너마다, rider 는 라이더마다 한 줄씩 있어야 한다. */
export const REACTIONS = ['say', 'handoff', 'done', 'customer', 'boss', 'call', 'rider', 'scene'];
/** 열리는 메뉴·규칙. */
export const OPEN_KEYS = ['cone', 'double', 'custom', 'delivery'];
const AFF_WHO = ['partner', 'rider', 'cast', 'all', 'today'];
const PLACE = /^\{\w+\}$/;

/** 데이터 검사가 더 받는 것. */
export interface GrowthCheck {
  /** 크루 (대본의 crew). */
  crew: Record<string, { rider?: boolean }>;
  /** 약속의 종류 (대본의 dateTypes). */
  dateTypes: { id: string }[];
  /** data/config.json 의 키 (주문 가중치, 등급 문턱이 실제로 있는지 본다). */
  configKeys: readonly string[];
  /** 한 주의 영업일. */
  weekDays: number;
  /** 사건의 문장 (STORY.incidents). 아직 없으면 undefined. */
  incidentLines?: unknown;
  /** 성장의 문장 (STORY.growth). 아직 없으면 undefined. */
  growthLines?: unknown;
  linesFinal?: boolean;
}

/** 자리({station}, {pick} …)를 채워 넣을 수 있는 값들로 표시 이름을 펼친다. */
function expandFlag(f: string, crew: readonly string[]): string[] {
  const m = f.match(/\{(\w+)\}/);
  if (!m) return [f];
  const vals = m[1] === 'station' ? ['grill', 'fry', 'drink', 'cone'] : crew;
  return vals.flatMap(v => expandFlag(f.replace(m[0], v), crew));
}

/** 엔진이 세우는 표시: 사건(inc_<id>, inc_<id>_<선택>, 결과의 flag 들), 상점, 선물, 약속, 승진. 대본의 if / ifnot 가 읽을 수 있다. */
export function engineFlags(data: GrowthData, crewIds: readonly string[]): string[] {
  const out = new Set<string>(['promo_party', 'v5_hello']);
  const add = (f: string) => { for (const x of expandFlag(f, crewIds)) out.add(x); };
  for (const d of data.incidents.incidents) {
    add(`inc_${d.id}`);
    if (d.skip) add(d.skip.flag);
    for (const m of [...d.mods, ...(d.fromStart || [])]) if (m.type === 'inspection') add(m.flagPass);
    const effects = [...d.choices.flatMap(c => c.effects), ...(d.auto || [])] as Record<string, unknown>[];
    for (const c of d.choices) add(`inc_${d.id}_${c.id}`);
    for (const e of effects) {
      if (typeof e.flag === 'string') add(e.flag);
      if (typeof e.flagCount === 'string') add(e.flagCount);
      if (typeof e.flagParam === 'string') add(e.flagParam);
      const st = e.flagStep as { first?: string; then?: string } | undefined;
      if (st) { if (st.first) add(st.first); if (st.then) add(st.then); }
    }
  }
  add(data.shop.treat.flag); add(data.shop.nestEgg.flagCount);
  for (const sv of data.shop.savings) add(sv.flag);
  for (const c of crewIds) { add(`gift_fav_${c}`); add(`treated_by_${c}`); }
  return [...out];
}

function at(root: unknown, path: string): unknown {
  let x = root;
  for (const k of path.split('.')) { if (typeof x !== 'object' || x === null) return undefined; x = (x as Record<string, unknown>)[k]; }
  return x;
}

/** 사건·성장에 있어야 하는 문장 키 (design/gdd/incident-lines.md). 'inc.' 은 STORY.incidents, 'growth.' 은 STORY.growth 아래. */
export function requiredLineKeys(data: GrowthData, crew: Record<string, { rider?: boolean }>): string[] {
  const ids = Object.keys(crew), partners = ids.filter(c => !crew[c].rider), riders = ids.filter(c => crew[c].rider), keys: string[] = [];
  for (const d of data.incidents.incidents) {
    keys.push(`inc.${d.id}.title`);
    for (const c of d.choices) keys.push(`inc.${d.id}.choices.${c.id}.label`);
    for (const r of d.reactions) {
      if (r === 'say' || r === 'handoff' || r === 'done') for (const p of partners) keys.push(`inc.${d.id}.${r}.${p}`);
      else if (r === 'rider') for (const p of d.when.rider || riders) keys.push(`inc.${d.id}.rider.${p}`);
      else keys.push(`inc.${d.id}.${r}`);
    }
  }
  const ranks = data.progression.ranks.slice(1).map(r => r.id);
  for (const r of ranks) { keys.push(`growth.promote.boss.${r}`); for (const c of ids) keys.push(`growth.promote.cheer.${c}.${r}`); }
  keys.push('growth.review.fail', 'growth.review.relief', 'growth.v5hello', 'growth.gift.give');
  for (const p of partners) keys.push(`growth.specialty.${p}`);
  for (const c of ids) {
    for (const lv of [1, 2, 3]) keys.push(`growth.teamwork.${c}.${lv}`);
    for (const k of ['favorite', 'liked', 'plain', 'again']) keys.push(`growth.gift.${c}.${k}`);
    keys.push(`growth.date.treated.${c}`, `growth.treat.${c}`);
  }
  return keys;
}

/** 3단계 데이터를 검사한다: 참조(크루, 구역, 재량, 사건 이어짐), 모르는 키, 범위, 글자, 문장 키. */
export function validateGrowthData(data: GrowthData, c: GrowthCheck): Report {
  const errs: string[] = [], warns: string[] = [], banned: string[] = [], pending: string[] = [];
  const P = data.progression, SH = data.shop, I = data.incidents, D = data.difficulty, C = data.crew;
  const crewIds = Object.keys(c.crew), partners = crewIds.filter(id => !c.crew[id].rider), riders = crewIds.filter(id => c.crew[id].rider);
  const stations: readonly string[] = STATION_IDS, unlockIds: readonly string[] = UNLOCK_IDS;
  const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  const inRange = (w: string, x: unknown, lo: number, hi: number, int = false) => { if (!num(x) || x < lo || x > hi || (int && !Number.isInteger(x))) errs.push(`${w}: ${String(x)} (${lo}~${hi}${int ? ' 정수' : ''})`); };
  const text = (w: string, s: unknown, max: number) => {
    if (typeof s !== 'string' || !s.trim()) { errs.push(`${w}: 빈 글자`); return; }
    if (s.length > max) errs.push(`${w}: ${s.length}자 (최대 ${max}자) "${s.slice(0, 20)}…"`);
    for (const [re, why] of BAN) { const m = s.match(re); if (m) { const msg = `${w}: ${why} "${m[0]}" → "${s.slice(0, 40)}"`; warns.push(msg); banned.push(msg); } }
  };
  const named = (w: string, x: { name?: unknown; desc?: unknown }) => { text(`${w}.name`, x.name, MAX_NAME); if (x.desc !== undefined) text(`${w}.desc`, x.desc, MAX_DESC); };
  const unique = (w: string, ids: string[]) => { const seen = new Set<string>(); for (const id of ids) { if (seen.has(id)) errs.push(`${w}: id 중복 ${id}`); seen.add(id); } };

  // -- 직급, 숙련, 급여, 목표 --
  if (P.stations.map(s => s.id).join() !== stations.join()) errs.push(`progression.stations: 구역은 ${stations.join(', ')} 순서여야 함`);
  P.stations.forEach(s => named(`progression.stations.${s.id}`, s));
  if (!P.ranks.length || P.ranks[0].need !== null) errs.push('progression.ranks[0]: 첫 직급은 need 가 null 이어야 함');
  unique('progression.ranks', P.ranks.map(r => r.id));
  P.ranks.forEach((r, i) => {
    const w = `progression.ranks.${r.id}`, prev = P.ranks[i - 1];
    named(w, r); inRange(`${w}.wage`, r.wage, 1, 100000);
    if (prev && r.wage <= prev.wage) errs.push(`${w}: 시급이 앞 직급보다 높아야 함`);
    for (const u of r.unlock) if (!unlockIds.includes(u)) errs.push(`${w}: 모르는 재량 ${u}`);
    if (i > 0) {
      if (!r.need) { errs.push(`${w}: need 없음`); return; }
      inRange(`${w}.need.workPts`, r.need.workPts, 1, 100000); inRange(`${w}.need.gradeAvg`, r.need.gradeAvg, 0, 4); inRange(`${w}.need.mastery`, r.need.mastery, 0, P.mastery.maxLevel * stations.length);
      if (prev && prev.need && (r.need.workPts <= prev.need.workPts || r.need.mastery < prev.need.mastery)) errs.push(`${w}: 근무·숙련 조건이 앞 직급보다 낮음`);
    }
  });
  for (const u of unlockIds) {
    if (P.ranks.filter(r => (r.unlock as string[]).includes(u)).length !== 1) errs.push(`progression.ranks: 재량 ${u} 는 한 직급에서만 열려야 함`);
    const def = (P.unlocks as Record<string, { name: string; desc: string }>)[u];
    if (!def) errs.push(`progression.unlocks: ${u} 없음`); else named(`progression.unlocks.${u}`, def);
  }
  if (P.promotionBonus.length !== P.ranks.length) errs.push('progression.promotionBonus: 직급 수와 같아야 함');
  for (const g of ['D', 'C', 'B', 'A', 'S']) { if (!num(P.gradePoints[g])) errs.push(`progression.gradePoints: ${g} 없음`); if (!num(P.pay.gradeBonus[g])) errs.push(`progression.pay.gradeBonus: ${g} 없음`); }
  inRange('progression.pay.tipShare', P.pay.tipShare, 0, 1); inRange('progression.pay.startWallet', P.pay.startWallet, 0, 1e7); inRange('progression.pay.overflowXpPer', P.pay.overflowXpPer, 1, 1e6);
  for (const k of ['normal', 'short'] as const) { const L = P.shift[k]; if (!L) { errs.push(`progression.shift: ${k} 없음`); continue; } named(`progression.shift.${k}`, L); inRange(`progression.shift.${k}.lenMul`, L.lenMul, 0.3, 1); inRange(`progression.shift.${k}.hours`, L.hours, 1, 12); inRange(`progression.shift.${k}.workPts`, L.workPts, 1, 100); if (L.xpMul !== undefined) inRange(`progression.shift.${k}.xpMul`, L.xpMul, 0.5, 2); }
  if (P.shift.normal && P.shift.normal.lenMul !== 1) errs.push('progression.shift.normal.lenMul: 보통 근무는 1 이어야 함 (기존 영업 시간 그대로)');
  for (const [k, f] of Object.entries(P.weekFocus)) { named(`progression.weekFocus.${k}`, f); for (const cat of Object.keys(f.incidentWeightMul || {})) if (!(cat in I.categories)) errs.push(`progression.weekFocus.${k}: 모르는 사건 범주 ${cat}`); }
  const M = P.mastery;
  if (M.levelXp.length !== M.maxLevel || M.levelXp.some((x, i) => !num(x) || x <= (i ? M.levelXp[i - 1] : 0))) errs.push('progression.mastery.levelXp: maxLevel 개의 커지는 수여야 함');
  inRange('progression.mastery.watchRate', M.watchRate, 0, 1); inRange('progression.mastery.synergyMul', M.synergyMul, 1, 3);
  for (const k of [...Object.keys(M.xp), ...Object.keys(M.perks)]) if (!stations.includes(k)) errs.push(`progression.mastery: 모르는 구역 ${k}`);
  for (const s of STATION_IDS) {
    if (!M.xp[s] || !Object.keys(M.xp[s]).length) errs.push(`progression.mastery.xp.${s}: 경험치가 쌓이는 행동이 없음`);
    else for (const [a, n] of Object.entries(M.xp[s])) inRange(`progression.mastery.xp.${s}.${a}`, n, 0, 100);
    const perks = M.perks[s] || [];
    unique(`progression.mastery.perks.${s}`, perks.map(p => p.id));
    for (const p of perks) { named(`progression.mastery.perks.${s}.${p.id}`, p); inRange(`progression.mastery.perks.${s}.${p.id}.level`, p.level, 1, M.maxLevel, true); }
  }
  unique('progression.goals', P.goals.list.map(g => g.id));
  inRange('progression.goals.offer', P.goals.offer, 1, 5, true);
  for (const g of P.goals.list) {
    const w = `progression.goals.${g.id}`;
    text(`${w}.name`, g.name, MAX_NAME);
    if (!GOAL_STATS.includes(g.stat) && !g.stat.startsWith('sold.')) errs.push(`${w}: 모르는 집계 ${g.stat}`);
    if (g.n === undefined && g.max === undefined && g.base === undefined) errs.push(`${w}: 기준(n, max, base) 없음`);
    const kinds = Object.keys(g.reward || {});
    if (kinds.length !== 1 || !['wallet', 'xp', 'aff'].includes(kinds[0])) errs.push(`${w}: 보상은 wallet / xp / aff 중 하나`);
    if (g.reward.xp && !stations.includes(g.reward.xp.station)) errs.push(`${w}: 모르는 구역 ${g.reward.xp.station}`);
    if (g.when && g.when.unlock && !unlockIds.includes(g.when.unlock)) errs.push(`${w}: 모르는 재량 ${g.when.unlock}`);
    if (g.when && g.when.open && !OPEN_KEYS.includes(g.when.open)) errs.push(`${w}: 모르는 메뉴 ${g.when.open}`);
  }

  // -- 난이도 --
  if (!D.order.includes(D.default)) errs.push('difficulty.default: order 에 없음');
  for (const id of D.order) {
    const L = D.levels[id];
    if (!L) { errs.push(`difficulty.levels: ${id} 없음`); continue; }
    named(`difficulty.levels.${id}`, L);
    for (const k of ['spawnMul', 'patienceMul'] as const) inRange(`difficulty.levels.${id}.${k}`, L[k], 0.7, 1);
    for (const k of ['complexMul', 'deliveryMul', 'customMul', 'coneSpeedMul', 'wageMul', 'xpMul'] as const) inRange(`difficulty.levels.${id}.${k}`, L[k], 1, 2);
    inRange(`difficulty.levels.${id}.gradeShift`, L.gradeShift, 0, 6);
  }
  const N = D.levels[D.default];
  if (N && (['spawnMul', 'patienceMul', 'complexMul', 'deliveryMul', 'customMul', 'coneSpeedMul', 'wageMul', 'xpMul'] as const).some(k => N[k] !== 1) || (N && N.gradeShift !== 0)) errs.push('difficulty: 기본 난이도는 모든 배율이 1, 문턱 변화가 0 이어야 함 (지금의 영업 그대로)');
  for (const k of [...D.complexKeys, ...Object.keys(D.gradeCap), ...Object.keys(D.chanceCap)]) if (!c.configKeys.includes(k)) errs.push(`difficulty: data/config.json 에 없는 키 ${k}`);

  // -- 크루 --
  for (const id of Object.keys(C.partners)) if (!partners.includes(id)) errs.push(`crew-skills.partners: 없는 크루 id ${id}`);
  for (const id of Object.keys(C.riders)) if (!riders.includes(id)) errs.push(`crew-skills.riders: 없는 라이더 id ${id}`);
  for (const id of partners) {
    const p = C.partners[id];
    if (!p) { errs.push(`crew-skills.partners: ${id} 없음`); continue; }
    named(`crew-skills.partners.${id}.specialty`, p.specialty); named(`crew-skills.partners.${id}.weakness`, p.weakness);
    for (const s of p.synergy) if (!stations.includes(s)) errs.push(`crew-skills.partners.${id}: 모르는 구역 ${s}`);
    const t = p.weakness.teamworkAt;
    if (t && (t.length !== C.teamwork.partnerAt.length || t.some((x, i) => i > 0 && x <= t[i - 1]))) errs.push(`crew-skills.partners.${id}.weakness.teamworkAt: 호흡 문턱 수가 다르거나 커지지 않음`);
    if (p.specialty.dur !== undefined) inRange(`crew-skills.partners.${id}.specialty.dur`, p.specialty.dur, 5, 30);
  }
  for (const id of riders) {
    const r = C.riders[id];
    if (!r) { errs.push(`crew-skills.riders: ${id} 없음`); continue; }
    named(`crew-skills.riders.${id}.style`, r.style);
    for (const s of r.synergy) if (!stations.includes(s)) errs.push(`crew-skills.riders.${id}: 모르는 구역 ${s}`);
  }
  for (const k of ['partnerAt', 'riderAt'] as const) if (C.teamwork[k].some((x, i) => i > 0 && x <= C.teamwork[k][i - 1])) errs.push(`crew-skills.teamwork.${k}: 커지는 수여야 함`);
  [...C.teamwork.partnerBonus, ...C.teamwork.riderBonus].forEach((b, i) => text(`crew-skills.teamwork.bonus[${i}].desc`, b.desc, MAX_DESC));

  // -- 상점 --
  const gearIds = SH.gear.map(g => g.id), giftIds = SH.gifts.items.map(g => g.id), tags = new Set(SH.gifts.items.flatMap(g => g.tags));
  const priced: { id: string; name: string; price: number; desc?: string }[] = [...SH.snacks.items, SH.treat, ...SH.gifts.items, ...SH.gear, ...SH.cosmetics.tag, ...SH.cosmetics.phrase, ...SH.cosmetics.magnet, ...SH.savings, SH.nestEgg];
  unique('shop', priced.map(x => x.id));
  for (const x of priced) { named(`shop.${x.id}`, x); inRange(`shop.${x.id}.price`, x.price, 0, 1e7, true); }
  for (const g of SH.gear) inRange(`shop.${g.id}.needRank`, g.needRank, 0, P.ranks.length - 1, true);
  for (const s of [...SH.snacks.items, SH.treat]) if (s.aff && !AFF_WHO.includes(s.aff.who) && !crewIds.includes(s.aff.who)) errs.push(`shop.${s.id}: 모르는 대상 ${s.aff.who}`);
  for (const id of Object.keys(SH.gifts.taste)) if (!crewIds.includes(id)) errs.push(`shop.gifts.taste: 없는 크루 id ${id}`);
  for (const id of crewIds) {
    const t = SH.gifts.taste[id];
    if (!t) { errs.push(`shop.gifts.taste: ${id} 없음`); continue; }
    if (!giftIds.includes(t.favorite)) errs.push(`shop.gifts.taste.${id}: 없는 선물 ${t.favorite}`);
    for (const l of t.likes) if (!tags.has(l)) errs.push(`shop.gifts.taste.${id}: 어느 선물에도 없는 성격 ${l}`);
  }
  for (const k of Object.keys(SH.dateCost)) if (k !== 'invitedShare' && !c.dateTypes.some(t => t.id === k)) errs.push(`shop.dateCost: 없는 약속 종류 ${k}`);
  for (const t of c.dateTypes) if (!num(SH.dateCost[t.id])) errs.push(`shop.dateCost: 약속 '${t.id}' 의 값이 없음`);
  for (const sv of SH.savings) text(`shop.${sv.id}.title`, sv.title, MAX_NAME);

  // -- 사건 --
  const R = I.rules, defs = I.incidents, ids = defs.map(d => d.id);
  inRange('incidents.rules.baseChance', R.baseChance, 0, 1); inRange('incidents.rules.afterIncidentChance', R.afterIncidentChance, 0, 1);
  inRange('incidents.rules.startDay', R.startDay, 1, 30, true); inRange('incidents.rules.maxStreakDays', R.maxStreakDays, 1, 10, true); inRange('incidents.rules.pityDays', R.pityDays, 1, 30, true); inRange('incidents.rules.sameCategoryGapDays', R.sameCategoryGapDays, 0, 30, true);
  for (const k of ['selfSec', 'partnerSec', 'techSec'] as const) inRange(`incidents.repair.${k}`, I.repair[k], 1, 60);
  const span = (w: string, x: unknown) => { if (!Array.isArray(x) || x.length !== 2 || !num(x[0]) || !num(x[1]) || x[0] < 0 || x[1] > 1 || x[0] > x[1]) errs.push(`${w}: [시작, 끝] 은 0~1 이고 시작 ≤ 끝`); };
  span('incidents.rules.shortShiftAt', R.shortShiftAt);
  unique('incidents', ids);
  const chained = new Set(defs.flatMap(d => (d.chain || []).map(x => x.id)));
  const checkMod = (w: string, m: Record<string, unknown>) => {
    const type = m.type as string, allowed = (MOD_KEYS as Record<string, readonly string[]>)[type];
    if (!allowed) { errs.push(`${w}: 모르는 수정자 ${type}`); return; }
    for (const k of Object.keys(m)) if (k !== 'type' && !allowed.includes(k)) errs.push(`${w}: ${type} 에 모르는 키 ${k}`);
    if (type === 'stationDown' && !['grill', 'fry', 'drink', 'cone'].includes(m.station as string)) errs.push(`${w}: 고장 날 수 없는 구역 ${String(m.station)}`);
    if (type === 'orderWeight') for (const k of (m.keys as string[]) || []) if (!c.configKeys.includes(k)) errs.push(`${w}: data/config.json 에 없는 가중치 ${k}`);
    if (type === 'absent' && m.who !== 'rollPartner' && !partners.includes(m.who as string)) errs.push(`${w}: 없는 크루 id ${String(m.who)}`);
    if ('mul' in m) inRange(`${w}.mul`, m.mul, 0.2, 4);
  };
  const checkEffect = (w: string, e: Record<string, unknown>, auto: boolean) => {
    const keys = Object.keys(e).filter(k => !(auto && k === 'ifChoice'));
    if (keys.length !== 1 || !(EFFECT_KEYS as readonly string[]).includes(keys[0])) { errs.push(`${w}: 모르는 효과 키 (${Object.keys(e).join(', ')})`); return; }
    const aff = e.aff as { who?: string; n?: number } | undefined, xp = e.xp as { station?: string; n?: number } | undefined;
    if (aff) { if (typeof aff.who !== 'string' || !(AFF_WHO.includes(aff.who) || crewIds.includes(aff.who) || PLACE.test(aff.who))) errs.push(`${w}: 없는 크루 id ${String(aff.who)}`); inRange(`${w}.aff.n`, aff.n, 1, 4, true); }
    if (xp) { if (!stations.includes(xp.station as string)) errs.push(`${w}: 모르는 구역 ${String(xp.station)}`); inRange(`${w}.xp.n`, xp.n, 1, 100, true); }
    if (e.mod) checkMod(`${w}.mod`, e.mod as Record<string, unknown>);
    if (e.repair !== undefined && !['self', 'partner', 'tech'].includes(e.repair as string)) errs.push(`${w}: 모르는 수리 ${String(e.repair)}`);
    if (e.stamina !== undefined) inRange(`${w}.stamina`, e.stamina, -2, 2, true);
    if (auto && e.ifChoice) for (const id of Object.keys(e.ifChoice as object)) { const d = defs.find(x => x.id === id); if (!d) errs.push(`${w}: 없는 사건 ${id}`); else if (!d.choices.some(x => x.id === (e.ifChoice as Record<string, string>)[id])) errs.push(`${w}: ${id} 에 없는 선택지`); }
  };
  for (const d of defs) {
    const w = `incidents.${d.id}`;
    for (const k of Object.keys(d)) if (!(INCIDENT_KEYS as readonly string[]).includes(k)) errs.push(`${w}: 모르는 키 ${k}`);
    if (!(d.category in I.categories)) errs.push(`${w}: 모르는 범주 ${d.category}`);
    if (!TIMINGS.includes(d.timing)) errs.push(`${w}: 모르는 자리 timing=${d.timing}`);
    inRange(`${w}.weight`, d.weight, 0, 20); inRange(`${w}.cooldownDays`, d.cooldownDays, 0, 60, true);
    if (d.weight === 0 && !chained.has(d.id)) errs.push(`${w}: 가중치가 0 인데 어느 사건도 이어 주지 않음`);
    const wh = (d.when || {}) as Record<string, unknown>;
    for (const k of Object.keys(wh)) if (!(WHEN_KEYS as readonly string[]).includes(k)) errs.push(`${w}.when: 모르는 조건 키 ${k}`);
    for (const r of d.when.rider || []) if (!riders.includes(r)) errs.push(`${w}.when.rider: 없는 라이더 id ${r}`);
    for (const o of d.when.open || []) if (!OPEN_KEYS.includes(o)) errs.push(`${w}.when.open: 모르는 메뉴 ${o}`);
    for (const x of d.when.weekdays || []) inRange(`${w}.when.weekdays`, x, 1, c.weekDays, true);
    if (d.when.minRank !== undefined) inRange(`${w}.when.minRank`, d.when.minRank, 0, P.ranks.length - 1, true);
    for (const ref of [d.when.after, d.when.count]) if (ref && !ids.includes(ref.id)) errs.push(`${w}.when: 없는 사건 ${ref.id}`);
    if (d.timing === 'shift') span(`${w}.shiftAt`, d.shiftAt); else if (d.shiftAt) errs.push(`${w}: 영업 중 사건이 아닌데 shiftAt 이 있음`);
    if (d.first) { inRange(`${w}.first.day`, d.first.day, 1, c.weekDays, true); inRange(`${w}.first.week`, d.first.week, 1, 99, true); }
    [...d.mods, ...(d.fromStart || [])].forEach((m, i) => checkMod(`${w}.mods[${i}]`, m as unknown as Record<string, unknown>));
    if (!Array.isArray(d.choices) || d.choices.length === 1 || d.choices.length > 4) errs.push(`${w}: 선택지는 2~4개 (자동 사건은 0개)`);
    if (!d.choices.length && !(d.auto && d.auto.length)) errs.push(`${w}: 선택지도 자동 결과도 없음`);
    unique(`${w}.choices`, d.choices.map(x => x.id));
    if (d.choices.length && !d.choices.some(x => !x.need)) warns.push(`${w}: 조건 없는 선택지가 하나는 있어야 늘 고를 것이 있음`);
    for (const ch of d.choices) {
      const cw = `${w}.choices.${ch.id}`;
      for (const k of Object.keys(ch)) if (!['id', 'need', 'pick', 'effects'].includes(k)) errs.push(`${cw}: 모르는 키 ${k}`);
      for (const k of Object.keys(ch.need || {})) if (!(NEED_KEYS as readonly string[]).includes(k)) errs.push(`${cw}.need: 모르는 키 ${k}`);
      const n = ch.need || {};
      for (const u of [n.unlock, n.noUnlock]) if (u && !unlockIds.includes(u)) errs.push(`${cw}.need: 모르는 재량 ${u}`);
      if (n.gear && !gearIds.includes(n.gear)) errs.push(`${cw}.need: 없는 장비 ${n.gear}`);
      if (n.open && !OPEN_KEYS.includes(n.open)) errs.push(`${cw}.need: 모르는 메뉴 ${n.open}`);
      if (ch.pick && !d.cast) errs.push(`${cw}: pick 이 있는데 참석자(cast)가 없음`);
      if (!Array.isArray(ch.effects)) errs.push(`${cw}: effects 없음`); else ch.effects.forEach((e, i) => checkEffect(`${cw}.effects[${i}]`, e as Record<string, unknown>, false));
    }
    (d.auto || []).forEach((e, i) => checkEffect(`${w}.auto[${i}]`, e as Record<string, unknown>, true));
    for (const ch of d.chain || []) {
      if (!ids.includes(ch.id)) errs.push(`${w}.chain: 없는 사건 ${ch.id}`);
      if (!Array.isArray(ch.inDays) || ch.inDays[0] < 1 || ch.inDays[0] > ch.inDays[1]) errs.push(`${w}.chain.${ch.id}: inDays 는 [1 이상, 그 이상]`);
    }
    for (const f of d.cast ? d.cast.fixed : []) if (!['partner', 'rider'].includes(f) && !crewIds.includes(f)) errs.push(`${w}.cast: 없는 크루 id ${f}`);
    if (!Array.isArray(d.reactions) || !d.reactions.length) errs.push(`${w}: reactions 없음`);
    else for (const r of d.reactions) if (!REACTIONS.includes(r)) errs.push(`${w}: 없는 대사 키 ${r}`);
  }
  // 범주마다 쓰이는 사건이 있는가, 뽑히는 사건의 가중치 합
  for (const cat of Object.keys(I.categories)) if (!defs.some(d => d.category === cat)) warns.push(`incidents.categories: 쓰이지 않는 범주 ${cat}`);

  // -- 문장 키 --
  const need = requiredLineKeys(data, c.crew);
  const polite = /(요|죠|니다|니까|세요|네요|군요|래요|까요|어요|아요|예요|에요)[.!?…~♪\s]*$/;
  let have = 0;
  const walk = (w: string, x: unknown, work: boolean) => {
    if (typeof x === 'string') { text(w, x, MAX_T); if (work && !polite.test(x.split(/(?<=[.!?…])\s+/).pop() || x)) warns.push(`${w}: 근무 중 대사는 존댓말 → "${x.slice(0, 30)}"`); }
    else if (Array.isArray(x)) x.forEach((v, i) => walk(`${w}[${i}]`, v, work));
  };
  for (const key of need) {
    const [root, ...rest] = key.split('.'), v = at(root === 'inc' ? c.incidentLines : c.growthLines, rest.join('.'));
    if (v === undefined || v === null || v === '') { pending.push(key); continue; }
    have++;
    const work = /\.(say|handoff|done)\.\w+$/.test(key) || key.startsWith('growth.specialty.');
    walk(key, v, work);
  }
  if (c.linesFinal) for (const k of pending) errs.push(`${k}: 문장 없음 (src/content/incidents.ts)`);
  const summary = {
    data: `직급 ${P.ranks.length} · 구역 ${P.stations.length} · 편의 ${STATION_IDS.reduce((a, s) => a + (M.perks[s] || []).length, 0)} · 목표 ${P.goals.list.length} · 사건 ${defs.length} · 살 것 ${priced.length}`,
    lines: `사건·성장 문장 키 ${need.length}개 중 ${have}개 작성, 작성 대기 ${pending.length}개`,
  };
  return { summary, errors: errs, warnings: warns, banned, pending };
}

/**
 * 화면에 연결되지 않은 문장 키 (설계: 3단계 검증 지적 '대사 연결'). 일부러 남겨 둔 것과 그 까닭.
 * 키는 'inc.<사건>.<키>' 또는 'growth.<키>[.<키>]'. 여기 있는 키를 코드가 읽기 시작하면 오류로 알려 목록에서 빼게 한다.
 */
export const UNWIRED_LINE_KEYS: Record<string, string> = {
  'growth.ui': 'src/content/growth-ui.ts 의 화면 글자와 같은 내용의 초안이다. 화면은 growth-ui.ts 를 읽는다.',
};
/** 사건·성장 문장의 키 가운데 코드(src/content 밖)가 읽지 않는 것. code 는 src 의 코드 글자 전부(src/content 제외). */
export function unreadLineKeys(incLines: unknown, growthLines: unknown, code: string): { unread: string[]; staleAllow: string[] } {
  const reads = (k: string) => new RegExp('[\'"`.]' + k + '\\b').test(code); // 'key' · .key 로 읽는 곳이 있는가 (객체 글자의 key: 는 세지 않는다)
  const keys: string[] = [];
  if (incLines && typeof incLines === 'object') for (const [id, v] of Object.entries(incLines as Record<string, unknown>)) if (v && typeof v === 'object') for (const k of Object.keys(v)) keys.push(`inc.${id}.${k}`);
  const NESTED = ['rider.style', 'date.treated', 'review.fail', 'review.relief', 'difficulty.note', 'specialty.rest', 'gift.give'];
  if (growthLines && typeof growthLines === 'object') { for (const k of Object.keys(growthLines)) keys.push(`growth.${k}`); for (const n of NESTED) if (at(growthLines, n) !== undefined) keys.push(`growth.${n}`); }
  const unread = keys.filter(key => !(key in UNWIRED_LINE_KEYS) && !reads(key.split('.').pop() as string));
  const staleAllow = Object.keys(UNWIRED_LINE_KEYS).filter(key => keys.includes(key) && key !== 'growth.ui' && reads(key.split('.').pop() as string));
  return { unread, staleAllow };
}

/** 프로젝트의 대본(src/content)과 3단계 데이터(data/*.json)를 검사한다. */
export async function validateProject(opts: Options = {}): Promise<Report> {
  const { STORY } = await import('../../src/content/index');
  const { GROWTH } = await import('../../src/game/data');
  const config = (await import('../../data/config.json')).default as Record<string, unknown>;
  const story = STORY as StoryData & { incidents?: unknown; growth?: unknown };
  const a = validateStory(story, { ...opts, engineFlags: engineFlags(GROWTH, Object.keys(story.crew)) });
  const weekDays = (config.weekDays as { value: number }).value;
  const b = validateGrowthData(GROWTH, { crew: story.crew, dateTypes: story.dateTypes, configKeys: Object.keys(config), weekDays, incidentLines: story.incidents, growthLines: story.growth, linesFinal: opts.linesFinal });
  // 코드가 읽지 않는 문장 키: 작성은 됐는데 화면에 안 나오는 대사 (check:content 가 키의 존재만 보던 빈틈)
  const { readFileSync, readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const root = new URL('../../src/', import.meta.url).pathname, files: string[] = [];
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (f !== 'content') walk(p); } else if (/\.ts$/.test(f)) files.push(p); } };
  walk(root);
  const code = files.map(f => readFileSync(f, 'utf8')).join('\n');
  const u = unreadLineKeys(story.incidents, story.growth, code);
  const wireErrs = [...u.unread.map(k => `${k}: 작성된 문장인데 코드가 읽지 않음 (화면에 안 나옴). 연결하거나 UNWIRED_LINE_KEYS 에 까닭과 함께 적기`), ...u.staleAllow.map(k => `${k}: 코드가 읽는데 UNWIRED_LINE_KEYS 에 남아 있음`)];
  const summary2 = { wiring: `코드가 읽지 않는 문장 키 ${u.unread.length}개 · 일부러 남긴 것 ${Object.keys(UNWIRED_LINE_KEYS).length}개` };
  return { summary: { ...a.summary, ...b.summary, ...summary2 }, errors: [...a.errors, ...b.errors, ...wireErrs], warnings: [...a.warnings, ...b.warnings], banned: [...a.banned, ...b.banned], pending: b.pending };
}
