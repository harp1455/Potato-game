// 대본 자동 검사: 형식, 길이, 개수, 말투 금칙어, 표시(flag) 정합.
// 엔진과 따로 돈다: 대본(STORY)만 받아서 보고, 브라우저 API 를 쓰지 않는다.
//   npm run check:content              전체 (개수 미달도 오류: 출시 기준)
//   node tools/content/check.mjs seongdo        한 크루만
//   node tools/content/check.mjs --draft        작성 중: 개수 미달은 경고
// tests/unit/content.test.ts 가 같은 검사를 단위 테스트로 돌린다 (CI 에서 막는다).
// 새 장면은 src/content/ 의 목록(events, daily, before, weekend, dates, chats)에 넣기만 하면 여기서 자동으로 검사된다.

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
}
/** 검사 옵션. */
export interface Options {
  /** 이 크루만 본다. */
  only?: string;
  /** 개수 미달도 오류로 본다 (아니면 경고). */
  final?: boolean;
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

/** 프로젝트의 대본(src/content)을 검사한다. */
export async function validateProject(opts: Options = {}): Promise<Report> {
  const { STORY } = await import('../../src/content/index');
  return validateStory(STORY as StoryData, opts);
}
