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
import { ROUTES, condRefs, flagMatch, parseCond, type Term } from '../../src/game/cond';
import { MIND_DAYS } from '../../src/game/bond';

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
export interface StoryChat { q: string; a: [string, number, string][]; rel?: number; when?: string }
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
  /** 4단계: 연애 길 장면 (crew id → 장면). */
  arc?: Record<string, StoryScene[]>;
  /** 4단계: 반응 조각. */
  react?: Record<string, StoryScene[]>;
  /** 4단계: 크루끼리(다인) 장면. */
  ensemble?: StoryScene[];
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
  /** 대본 검사: 듣는 사람 표시 to 를 쓴 대사 수 (script-format.md 4장). */
  toUses?: number;
}
/** 검사 옵션. */
export interface Options {
  /** 이 크루만 본다. */
  only?: string;
  /** 개수 미달도 오류로 본다 (아니면 경고). */
  final?: boolean;
  /** 엔진이 세우는 표시 (사건·상점·승진이 세우는 것). 대본의 if / ifnot 가 읽어도 된다. */
  engineFlags?: readonly string[];
  /** 사건·성장의 문장 키가 없으면 오류로 본다 (아니면 '작성 대기'로 센다). 4단계 장면 개수(C-15)도 이것을 따른다. */
  linesFinal?: boolean;
  /** 조건식이 아는 직급 id (data/progression.json). 없으면 직급 이름은 보지 않는다. */
  ranks?: readonly string[];
  /** 답 장면의 크루별 축 조건 (data/bonds.json gate). 조건 문법과 표시를 같이 본다. */
  gates?: Record<string, string>;
}

// ---- 4단계 검사 (design/gdd/relationships.md 부록 C) ----------------------------------------------
/** 노드에 더할 수 있는 4단계 키. to·onShift 는 검사기만 읽는 표시(C-9 듣는 사람, 근무 중 줄): 엔진은 모르는 키를 그대로 지나친다 (script-format.md 4장). */
export const NODE_KEYS_V4 = ['when', 'alt', 'vary', 'to', 'onShift'];
/** 선택지에 더할 수 있는 4단계 키. */
export const OPT_KEYS_V4 = ['when', 'ax', 'axTo', 'pairTo', 'promise', 'route', 'memo', 'go'];
/** 연애 길·다인 장면의 자리. */
export const SLOTS = ['after', 'card', 'before', 'weekend', 'morning', 'hoesik', 'daily'];
/** 엔진이 실제로 부르는 자리: 연애 길 (narrative/vn.ts pickArc, arc.ts afterCards, 일상 섞기) 과 다인 장면 (pickEns). */
export const ARC_SLOTS = ['after', 'card', 'before', 'weekend', 'daily'];
export const ENS_SLOTS = ['morning', 'hoesik', 'card', 'weekend'];
/** 엔진이 계산하는 문 (gate). */
export const GATES = ['ans', 'blocked', 'conflict', 'anniv'];
/** 그날 엔진이 정하는 다인 등장. */
export const CAST_RULES = ['top2heart', 'partner+2', 'partners', 'all', 'today+2'];
/** 반응 조각의 상황. */
export const REACT_ON = ['dating', 'dating-hi', 'dating-lo', 'held', 'friend', 'anniv'];
/** 카드 문구 한도. */
export const MAX_CARD = 30;
/** 대헌 말투 금칙 (voice-guide.md 4절, C-10): 대헌 화자 줄. 옛 줄은 경고, 새 장면은 오류. */
export const DAEHEON_BAN = /됐거든|됐냐|뭐요\?|뭘 봐|귀찮|주제에|짜증 나|아 왜 나까지|타기나 해/;
/** 대헌 → 태범 호칭은 "형님" (voice-guide.md 1장, 2026-12-04). 낱말 첫머리의 "형" 뒤에 "님"이 없으면 걸린다. 광식이·관철이·성도 형은 그대로라 뺀다. */
export const DAEHEON_HYUNG = /(?<![가-힣])(?<!(?:광식이?|관철이?|성도) )형(?![님광편식제태사])/;
/** 연애 길 수위 (C-14): BAN 의 수위 항목에 더한다. 새 장면은 오류. */
export const ARC_BAN = /안아 들|혀를|벗기|벗었|알몸|침대에 눕|신음|섹스|성관계|잠자리를/;
/** 가벼운 스킨십 낱말 (C-14): 사귄 뒤 첫 포옹·첫 입맞춤 장면(<크루>_rd6)에서만 쓴다 (romance-branches.md 3.0). 다른 장면은 오류. */
export const TOUCH_BAN = /키스|입을 맞|입 맞추|입맞춤|입술|허리를 감/;
/** 가벼운 스킨십을 쓸 수 있는 장면. */
export const TOUCH_SCENE = /_rd6$/;
/** 태범 🔒 단서 (C-14): 4단계 장면(arc·ens·react)의 모든 화자와 지문. 오류. */
export const TAEBEOM_BAN = /OFFSHIFT|구독|촬영|채널|성인|영상/;
/** 장면의 줄 수 기준 (romance-branches.md 3.0): [본줄기 최소, 최대, 선택 최소, 최대]. */
export const ARC_NEED: Record<string, [number, number, number, number]> = { long: [16, 22, 2, 2], mid: [12, 16, 1, 2], frag: [4, 8, 0, 1], ens: [9, 20, 1, 2], react: [1, 8, 0, 1] };
/** 크루마다 있어야 하는 연애 길 장면 (C-15). */
export const ARC_REQUIRED = ['q', 'ans', 'rd1', 'rd2', 'rd3', 'rd4', 'rd5', 'rd6', 'ts', 'care', 'life', 'h1', 'f1', 'f2', 'dl1', 'dl2', 'anniv', 'fl1']; // 설계서의 d1~d5 는 rd1~rd5 (일상 장면 id <크루>_d<n> 과 겹치지 않게). rd6 = 첫 포옹·입맞춤, ts = 서먹한 출근, care = 지친 날, life = 큰 물건을 산 뒤

/** 말끝이 존댓말인가 (C-9, 단순 규칙: 마지막 어절의 요·니다·세요·죠). */
export function endsPolite(t: string): boolean {
  const s = t.replace(/[\s.…!?~,"'”“)(ㅋㅎ]+$/u, '');
  return /(요|니다|니까|세요|죠|시죠|십시오)$/.test(s);
}
/** 반말로 끝나는가 (C-9, 확실한 것만). */
export function endsBanmal(t: string): boolean {
  const s = t.replace(/[\s.…!?~,"'”“)(ㅋㅎ]+$/u, '');
  if (endsPolite(t) || /까지$/.test(s)) return false; // "~때까지!" 같은 조사 꼬리말은 어미가 아니다
  if (/(야|어|아|지|해|냐|니|래|자|거든|잖아|했어|있어|없어|할게|줄게|볼게|갈게|이야|거야|구나|더라|네|와|봐|줘|워|돼|마|는데|인데)$/.test(s)) return true; // "이리 와" "가 봐" "고마워" "하지 마" "꺼 놨는데"
  const c = s.charCodeAt(s.length - 2) - 0xac00;
  return /게$/.test(s) && c >= 0 && c < 11172 && c % 28 === 8; // ㄹ받침 + 게: "맞힐게" "올게"
}
/** 문장마다 나눈다 (C-9: 마지막 문장, 갈래의 모든 문장을 볼 때). */
export function sentences(t: string): string[] {
  return t.split(/(?<=[.!?…~])\s+/).map(x => x.trim()).filter(Boolean);
}
/** 모든 문장이 존댓말로 끝나지 않는가 (반말 갈래 tb·alt 확인: "오, 진짜? 그럼 나 공깃밥 추가!" 같은 명사 끝도 받는다). */
export function noPoliteSentence(t: string): boolean {
  return sentences(t).every(x => !endsPolite(x));
}
/** 태범의 혼잣말 같은 "~네." 끝맺음 (voice-guide.md 2.1 말끝 열: "~요." "~네." "~죠?"). 주인공에게 해도 반말로 치지 않는다. */
export function endsNe(t: string): boolean {
  return /네$/.test(t.replace(/[\s.…!?~,"'”“)(ㅋㅎ]+$/u, ''));
}
/** 주인공을 가리키는 2인칭 표시 (C-9): 너·네가·니가·널·{name}·신입 (부르는 문장부호 없이도). 주고받기의 대답 줄에 있으면 주인공에게 하는 말로 보고, 태범의 "~네" 예외를 쓰지 않는다. "너무"는 빼려고 "너" 뒤에는 조사·띄어쓰기·문장부호만 받는다. */
export const ME_MARK = /(?<![가-힣])(?:너(?=[는가를랑도한의희]|[\s,.!?…~]|$)|네가|니가|널(?![가-힣])|\{name\}|신입)/;
/** 부르는 말 (C-9 듣는 사람 판별): 이름 + 호격 조사(아·야), 또는 이름·호칭 바로 뒤에 문장부호. 'me' 는 주인공. "성도 씨는"처럼 조사가 붙으면 부르는 말로 보지 않는다 (그런 줄은 노드에 to 를 적는다). 부르는 자리여야 한다 (addressAt). */
export const VOCATIVE: Record<string, RegExp> = {
  me: /\{name\}(?: 씨)?(?=[,.!?…~])|신입(?=[,.!?…~])/g,
  seongdo: /성도야|(?:성도 씨|한 선생|성도 형)(?=[,.!?…~])/g,
  minjun: /민준아|(?:하민준|민준 씨|민준이)(?=[,.!?…~])/g,
  gwangsik: /(?:광식 씨|광식이 형|광식 형)(?=[,.!?…~])/g,
  gwancheol: /(?:관철 씨|관철이 형|관철 형)(?=[,.!?…~])/g,
  daeheon: /대헌아|(?:대헌 씨|대헌이)(?=[,.!?…~])/g,
  taebeom: /(?:태범 씨|태범이? 형님|태범 형|형님)(?=[,.!?…~])/g,
};
/** 문장 첫머리 앞에 와도 되는 감탄사·이음말 ("아, 형님" "그리고 형님"). */
const LEAD = '(?:…+|아|어|야|에이|자|그리고|그럼|근데|아니|잠깐만요?|저기요?)[,\\s]\\s*';
const AT_START = new RegExp(`(?:^|[.!?…~]\\s*)(?:${LEAD})*$`);
/** 부르는 자리인가: 줄이나 문장의 첫머리(감탄사 뒤 포함), 또는 쉼표 뒤에서 문장을 끝맺는 자리("고마워요, 형님."). 줄 가운데 인용한 이름("어제 대헌아 하고")은 부르는 말이 아니다. */
export function addressAt(t: string, i: number, len: number): boolean {
  const pre = t.slice(0, i), post = t.slice(i + len);
  return AT_START.test(pre) || (/,\s*$/.test(pre) && /^[.!?…~]+(?:\s|$)/.test(post));
}
/** 대헌이 문장부호 없이 부르는 "형님": 문장 첫머리이고, 바로 뒤에 조사가 붙지 않고("형님이·형님한테·형님 탓"은 가리키는 말), 다음 어절이 조사로 끝나지 않을 때("형님 바이크는" 은 가리키는 말). "형님은요?"처럼 되묻는 짧은 문장은 부르는 말이다. */
const DH_HYUNGNIM_BARE = /형님(?:(?=\s+(?!(?:제가|내가|저는|나는|저도|나도|이건|그건|이거|그거)(?![가-힣]))[가-힣]*[^은는이가을를의도에와과랑\s,.!?…~](?:[\s,.!?…~]|$))|은요?(?=\?))/g;
/** 대사 안에서 부르는 말 전부 (부르는 자리에 있는 것만, 앞에서부터). 대헌의 "형님"은 태범에게만 쓰는 호칭이라 문장 첫머리면 문장부호 없이도 태범을 부르는 말이다 ("태범이 형님"은 주인공에게 태범을 가리키는 말이라 뺀다). */
export function vocativesOf(speaker: string, t: string): { i: number; who: string }[] {
  const out: { i: number; who: string }[] = [];
  const scan = (re: RegExp, who: string) => { re.lastIndex = 0; for (let m = re.exec(t); m; m = re.exec(t)) { if (addressAt(t, m.index, m[0].length) && !out.some(o => o.i === m!.index)) out.push({ i: m.index, who }); if (!m[0].length) re.lastIndex++; } };
  for (const [who, re] of Object.entries(VOCATIVE)) if (who !== speaker) scan(re, who);
  if (speaker === 'daeheon') scan(DH_HYUNGNIM_BARE, 'taebeom');
  return out.sort((a, b) => a.i - b.i);
}
/** 대사 안에서 처음 부르는 사람 (없으면 null). */
export function vocativeOf(speaker: string, t: string): string | null {
  return vocativesOf(speaker, t)[0]?.who ?? null;
}

/** 쓸 수 있는 표정. */
export const FACES = ['neutral', 'smile', 'shy', 'surprised', 'flustered', 'happy', 'work', 'annoyed', 'angry', 'tears', 'scorn'];
/** 쓸 수 있는 장소 (배경 그림의 이름). */
export const LOCS = ['crewroom', 'alley', 'hall', 'grill', 'freezer', 'eaves', 'counter', 'street', 'cafe', 'bar', 'home', 'river', 'rooftop', 'car', 'park', 'cinema'];
/** 글자 수 한도: 대사와 지문, 선택지, 장소 이름, 약속을 청하는 말. 대사 창에 들어가는 길이다. */
export const MAX_T = 88, MAX_OPT = 30, MAX_PLACE = 9, MAX_ASK = 48;
/** 잡담의 글자 수 한도: 질문, 대답, 반응. */
export const MAX_CHAT_Q = 17, MAX_CHAT_A = 9, MAX_CHAT_RE = 40;
/** 근무 중 한마디(말풍선 두 줄), 속마음, 주간 평가, 막힌 까닭 귀띔의 글자 수 한도. */
export const MAX_WORK = 42, MAX_MIND = 34, MAX_WEEKLY = 72, MAX_HINT = 44;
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
/** 장면의 자리 목록 (slot 은 하나이거나 목록). */
export function slotsOf(ev: object): string[] { const e = ev as { slot?: unknown }; return Array.isArray(e.slot) ? e.slot.map(String) : e.slot ? [String(e.slot)] : []; }
const OLD = (id: string) => /^(seongdo|minjun|gwangsik|gwancheol|daeheon|taebeom)[1-4]$/.test(id) || /_d[12]$/.test(id) || /_g[0-2]$/.test(id) || /^date_[a-z]+_(coffee|walk|meal|drink|home)$/.test(id);

/** 대본 전체를 검사한다. */
export function validateStory(S: StoryData, opts: Options = {}): Report {
  const only = opts.only, FINAL = !!opts.final;
  const errs: string[] = [], warns: string[] = [], banned: string[] = [];
  const ban = (m: string) => { warns.push(m); banned.push(m); };
  const CREW = Object.keys(S.crew), PARTNERS = CREW.filter(c => !S.crew[c].rider);
  const ids = new Set<string>(), flagsSet = new Set<string>(), flagsUsed: [string, string][] = [];
  function scanFlags(nodes?: StoryNode[]) {
    for (const n of nodes || []) {
      if (n.set) flagsSet.add(n.set);
      if (n.c) for (const o of n.c) {
        if (o.flag) flagsSet.add(o.flag);
        const pr = o.promise as { id?: string } | undefined;
        if (pr && typeof pr.id === 'string') { flagsSet.add(pr.id + '_kept'); flagsSet.add(pr.id + '_broken'); } // 약속 결과는 엔진이 세운다
        scanFlags(o.then);
      }
    }
  }
  /** 태범이 cast 에 있거나 화자로 나오는 장면인가 (대헌 → 태범 호칭 검사용). */
  const hasTaebeom = (e: StoryScene) => (Array.isArray(e.cast) && (e.cast as string[]).includes('taebeom')) || /"s":"taebeom"/.test(JSON.stringify(e));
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
  const arcLists: [string, string, StoryScene[]][] = []; // [종류, 주인 크루, 장면들]
  for (const c of CREW) { arcLists.push(['arc', c, (S.arc && S.arc[c]) || []]); arcLists.push(['react', c, (S.react && S.react[c]) || []]); }
  arcLists.push(['ens', '', S.ensemble || []]);
  for (const [, , list] of arcLists) for (const e of list) { scanFlags(e.nodes); scanFlags(e.bonus); }
  flagsSet.add('banmal_seongdo'); flagsSet.add('banmal_daeheon');
  // 4단계 엔진이 세우는 표시: 연애 길(route_<크루>_<길>), 이관 안내, 다인 장면을 본 것(ens_<id>)
  for (const c of CREW) for (const r of ROUTES) flagsSet.add(`route_${c}_${r}`);
  flagsSet.add('v6_migrated'); flagsSet.add('v6_hello');
  for (const e of S.ensemble || []) if (e.id) flagsSet.add(e.id);
  const RANKS = opts.ranks, NAMES = { crew: CREW, ranks: RANKS };
  const sceneIds = new Set<string>(); // 조건이 가리킬 수 있는 장면 id
  allScenes(e => { if (e.id) sceneIds.add(e.id); });
  for (const [, , list] of arcLists) for (const e of list) if (e.id) sceneIds.add(e.id);
  const sceneRefs: [string, string][] = [], softFlags: [string, string][] = [];
  let cur: { id: string; kind: string; crew: string; pending: boolean; conds: string[]; cast: string[] | null; newer: boolean; slot?: string; onShift?: boolean; tb?: boolean; present?: string[] } = { id: '', kind: '', crew: '', pending: false, conds: [], cast: null, newer: false };
  /** 지금 주고받는 두 크루 (C-9 듣는 사람 판별). 한쪽이 다른 쪽을 부르면 생기고, 지문·선택지·주인공을 부르는 줄에서 끊긴다. */
  let talk: { from: string; to: string } | null = null;
  /** to 표시를 쓴 대사 수 (check:content 요약에 보인다: 늘면 판별 규칙을 손볼 때다). */
  let toUses = 0;
  /** 장면에 나오는 크루 (to 가 가리킬 수 있는 사람): cast, 장면 주인, 어딘가의 화자, 대사·지문에 이름이 나오는 크루. */
  const presentIn = (e: unknown, owner: string, cast: string[] | null): string[] => { const j = JSON.stringify(e); return CREW.filter(c => c === owner || cast?.includes(c) || j.includes(`"s":"${c}"`) || ((S.crew[c] as { name?: string }).name && j.includes((S.crew[c] as { name?: string }).name as string))); };
  /** when 조건 하나를 읽는다 (C-1), 읽는 표시·장면을 모은다 (C-2, C-3), 기호로 모순인지 본다 (C-4). */
  function checkWhen(where: string, src: unknown, soft = false): Term[] {
    if (typeof src !== 'string') { errs.push(`${where}: when 은 문자열`); return []; }
    const p = parseCond(src, NAMES);
    if (!p.ok) { errs.push(`${where}: 조건 오류 "${src}": ${p.error}`); return []; }
    const r = condRefs(p.terms);
    for (const f of r.flags) (soft || cur.pending ? softFlags : flagsUsed).push([where, f]);
    for (const id of r.scenes) sceneRefs.push([where, id]);
    const top = p.terms, eqRoute = new Map<string, string>(), neRoute = new Set<string>(), flagPos = new Set<string>(), flagNeg = new Set<string>(), seenPos = new Set<string>(), seenNeg = new Set<string>();
    let partner: string | null = null;
    for (const t of top) {
      if (t.k === 'route' && t.op === '=') { const c = t.crew || cur.crew, k = c; if (eqRoute.has(k) && eqRoute.get(k) !== t.route) errs.push(`${where}: 도달 불가 조건 (길이 ${eqRoute.get(k)} 이면서 ${t.route})`); eqRoute.set(k, t.route); }
      if (t.k === 'route' && t.op === '!=') neRoute.add((t.crew || cur.crew) + ':' + t.route);
      if (t.k === 'flag') (t.not ? flagNeg : flagPos).add(t.name);
      if (t.k === 'seen') (t.not ? seenNeg : seenPos).add(t.id);
      if (t.k === 'partner' && t.op === '=') { if (partner && partner !== t.who) errs.push(`${where}: 도달 불가 조건 (partner=${partner} 이면서 partner=${t.who})`); partner = t.who; }
    }
    for (const [c, r2] of eqRoute) if (neRoute.has(c + ':' + r2)) errs.push(`${where}: 도달 불가 조건 (route=${r2} 이면서 route!=${r2})`);
    for (const f of flagPos) if (flagNeg.has(f)) errs.push(`${where}: 도달 불가 조건 (flag:${f} 이면서 !flag:${f})`);
    for (const f of seenPos) if (seenNeg.has(f)) errs.push(`${where}: 도달 불가 조건 (seen:${f} 이면서 !seen:${f})`);
    if (partner === 'me' && eqRoute.has(cur.crew) && eqRoute.get(cur.crew) !== 'dating') errs.push(`${where}: 도달 불가 조건 (partner=me 인데 route=${eqRoute.get(cur.crew)})`);
    if (cur.kind === 'work' && top.some(t => (t.k === 'route' && t.route === 'dating' && t.op === '=') || (t.k === 'partner' && t.who === 'me' && t.op === '='))) errs.push(`${where}: 근무 중 칸에 연애 조건 (C-12)`);
    return p.terms;
  }
  for (const f of opts.engineFlags || []) flagsSet.add(f);
  function checkText(where: string, s: unknown, max: number, isOld: boolean) {
    if (typeof s !== 'string' || !s.trim()) { errs.push(`${where}: 빈 문장`); return; }
    if (isOld) return;
    if (s.length > max) errs.push(`${where}: ${s.length}자 (최대 ${max}자) "${s.slice(0, 24)}…"`);
    for (const [re, why] of BAN) { const m = s.match(re); if (m && !(TOUCH_SCENE.test(cur.id) && /^수위/.test(why) && !ARC_BAN.test(s))) { const msg = `${where}: ${why} "${m[0]}" → "${s.slice(0, 40)}"`; if (cur.newer && re === BAN[0][0]) errs.push(msg); else ban(msg); } } // 실제 브랜드·메뉴는 4단계 장면(arc·ens·react)에서 오류
    if (/\{name\}(이|가|을|를|과|와|은|는)(?=[\s,.!?…])/.test(s)) warns.push(`${where}: {name} 뒤 조사를 고정함. {name을} 처럼 붙여 써야 받침에 맞음 "${s.slice(0, 30)}"`);
    if (/\{(?!name(이|가|을|를|과|와|은|는)?\}|partner(이|가|을|를|과|와|은|는)?\}|weeks\}|weeksDone\})/.test(s)) errs.push(`${where}: {name} · {partner} · {weeks} · {weeksDone} 말고 다른 중괄호`);
    if (/\{partner/.test(s) && !cur.conds.some(w => /partner=(other|me)/.test(w))) errs.push(`${where}: {partner} 를 쓰는데 조건에 partner=other 또는 partner=me 가 없음 (C-11)`);
  }
  function checkNodes(where: string, nodes: StoryNode[] | undefined, isOld: boolean, depth = 0) {
    let choices = 0, count = 0;
    if (!Array.isArray(nodes) || !nodes.length) { errs.push(`${where}: nodes 가 비었음`); return { choices, count }; }
    talk = null; // 장면(또는 선택지 갈래)의 처음: 주고받기 없음
    nodes.forEach((n, i) => {
      const w = `${where}[${i}]`, kinds = ['n', 's', 'c'].filter(k => n[k] !== undefined);
      if (kinds.length !== 1) { errs.push(`${w}: n / s+t / c 중 하나만 있어야 함 (${Object.keys(n).join(',')})`); return; }
      for (const k of Object.keys(n)) if (!['n', 's', 't', 'tb', 'f', 'c', 'if', 'ifnot', 'set', ...NODE_KEYS_V4].includes(k)) errs.push(`${w}: 모르는 키 ${k}`);
      if (n.to !== undefined && (n.s === undefined || !(n.to === 'me' || (CREW.includes(n.to as string) && n.to !== n.s)))) errs.push(`${w}: to 는 대사 노드에만, 다른 크루 id 또는 'me' (script-format.md 4장)`);
      else if (n.to !== undefined) {
        toUses++;
        if (n.to !== 'me' && cur.present && !cur.present.includes(n.to as string)) errs.push(`${w}: to '${n.to}' 는 장면에 없는 크루 (cast·화자·대사·지문 어디에도 없음, script-format.md 4장)`);
        if (n.to !== 'me' && typeof n.t === 'string' && vocativesOf(n.s as string, n.t).some(v => v.who === 'me')) errs.push(`${w}: to '${n.to}' 인데 줄 안에 주인공을 부르는 말이 있음 (script-format.md 4장)`);
      }
      if (n.onShift !== undefined && (n.s === undefined || typeof n.onShift !== 'boolean' || (n.onShift === false && !cur.onShift))) errs.push(`${w}: onShift 는 대사 노드에만, true (근무 중 줄) 또는 장면이 onShift 일 때만 false (근무가 끝난 뒤 줄) (script-format.md 4장)`);
      if (n.if) flagsUsed.push([w, n.if]); if (n.ifnot) flagsUsed.push([w, n.ifnot]);
      const pushed = n.when !== undefined;
      if (pushed) { checkWhen(w + '.when', n.when); cur.conds.push(String(n.when)); }
      if (n.alt !== undefined) { // 줄 갈래 (A.2)
        if (!Array.isArray(n.alt) || !n.alt.length || n.c !== undefined) errs.push(`${w}: alt 는 대사·지문 노드의 빈 아닌 목록`);
        else (n.alt as Record<string, unknown>[]).forEach((a, k) => {
          const aw = `${w}.alt[${k}]`;
          for (const kk of Object.keys(a)) if (!['when', 't', 'n', 'tb', 'f'].includes(kk)) errs.push(`${aw}: 모르는 키 ${kk}`);
          if (a.when === undefined) errs.push(`${aw}: when 없음`); else { checkWhen(aw + '.when', a.when); cur.conds.push(String(a.when)); }
          checkText(aw, a.t !== undefined ? a.t : a.n, MAX_T, false); if (a.tb !== undefined) checkText(aw + '.tb', a.tb, MAX_T, false);
          if (a.f !== undefined && !FACES.includes(a.f as string)) errs.push(`${aw}: 모르는 표정 ${a.f}`);
          if (a.when !== undefined) cur.conds.pop();
        });
      }
      if (n.vary !== undefined) { // 반복 변주 (A.2)
        if (!Array.isArray(n.vary) || !n.vary.length || n.c !== undefined) errs.push(`${w}: vary 는 대사·지문 노드의 빈 아닌 목록`);
        else (n.vary as Record<string, unknown>[]).forEach((a, k) => {
          const aw = `${w}.vary[${k}]`;
          for (const kk of Object.keys(a)) if (!['t', 'n', 'tb', 'f'].includes(kk)) errs.push(`${aw}: 모르는 키 ${kk}`);
          checkText(aw, a.t !== undefined ? a.t : a.n, MAX_T, false);
          if (a.f !== undefined && !FACES.includes(a.f as string)) errs.push(`${aw}: 모르는 표정 ${a.f}`);
        });
      }
      voice(w, n);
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
          for (const kk of Object.keys(o)) if (!['t', 'tb', 'aff', 'sta', 'flag', 'then', ...OPT_KEYS_V4].includes(kk)) errs.push(`${ow}: 모르는 키 ${kk}`);
          checkText(ow, o.t, MAX_OPT, isOld); if (o.tb !== undefined) checkText(ow + '.tb', o.tb, MAX_OPT, isOld);
          if (o.aff !== undefined && !(Number.isInteger(o.aff) && o.aff >= 0 && o.aff <= 4)) errs.push(`${ow}: aff 는 0~4`);
          if (!isOld && o.aff === undefined) warns.push(`${ow}: aff 없음`);
          checkOpt(ow, o);
          if (o.when !== undefined) cur.conds.push(String(o.when));
          if (!Array.isArray(o.then) || !o.then.length) errs.push(`${ow}: then 이 비었음`); else checkNodes(ow + '.then', o.then, isOld, depth + 1);
          if (o.when !== undefined) cur.conds.pop();
        });
        talk = null; // 선택지는 주인공의 말: 크루끼리 주고받기가 끊긴다
        const visible = (n.c || []).filter(o => o.when === undefined).length;
        if (Array.isArray(n.c) && n.c.length >= 2 && visible < 1) warns.push(`${w}: 모든 선택지에 when 이 있음: 조건에 따라 선택지가 2개 미만이 될 수 있음`);
      }
      if (pushed) cur.conds.pop();
    });
    return { choices, count };
  }
  /** 선택지의 4단계 키 (C-6, C-7). */
  function checkOpt(ow: string, o: StoryOption) {
    if (o.when !== undefined) checkWhen(ow + '.when', o.when);
    const axOk = (ax: unknown, at: string) => {
      if (typeof ax !== 'object' || ax === null) { errs.push(`${at}: 축은 객체`); return 0; }
      let pos = 0;
      for (const [k, v] of Object.entries(ax as Record<string, unknown>)) {
        if (!['trust', 'close', 'heart', 'strain'].includes(k)) errs.push(`${at}: 모르는 축 ${k}`);
        if (!Number.isInteger(v) || (v as number) < -4 || (v as number) > 4) errs.push(`${at}.${k}: −4~4 정수`);
        else if (k !== 'strain' && (v as number) > 0) pos += v as number;
      }
      if (pos > 4) errs.push(`${at}: 양수 합 ${pos} (최대 4)`);
      return pos;
    };
    if (o.ax !== undefined) { const pos = axOk(o.ax, ow + '.ax'); if (o.aff !== undefined && o.aff !== pos) errs.push(`${ow}: aff ${o.aff} 와 ax 양수 합 ${pos} 가 다름 (4.2)`); }
    if (o.axTo !== undefined) { if (typeof o.axTo !== 'object' || o.axTo === null) errs.push(`${ow}.axTo: 객체`); else for (const [c, ax] of Object.entries(o.axTo as Record<string, unknown>)) { if (!CREW.includes(c)) errs.push(`${ow}.axTo: 모르는 크루 ${c}`); axOk(ax, `${ow}.axTo.${c}`); } }
    if (o.pairTo !== undefined) {
      if (typeof o.pairTo !== 'object' || o.pairTo === null) errs.push(`${ow}.pairTo: 객체`);
      else for (const [k, v] of Object.entries(o.pairTo as Record<string, Record<string, unknown>>)) {
        const [a, b] = k.split('|');
        if (!CREW.includes(a) || !CREW.includes(b) || !(a < b)) errs.push(`${ow}.pairTo: 쌍 키 '${k}' 는 사전순 'a|b' 의 크루 id`);
        for (const [kk, n] of Object.entries(v || {})) if (!['bond', 'rival'].includes(kk) || !Number.isInteger(n) || Math.abs(n as number) > 4) errs.push(`${ow}.pairTo.${k}.${kk}: bond/rival −4~4`);
      }
    }
    if (o.promise !== undefined) {
      const pr = o.promise as Record<string, unknown>;
      if (typeof pr.id !== 'string' || !/^[a-z0-9_]+$/.test(pr.id)) errs.push(`${ow}.promise: id 는 영문 소문자·숫자·_`);
      if (pr.crew !== undefined && !CREW.includes(pr.crew as string)) errs.push(`${ow}.promise: 모르는 크루 ${pr.crew}`);
      const kp = typeof pr.keep === 'string' ? pr.keep.split(':') : [];
      if (!['pick', 'after', 'date'].includes(kp[0]) || !CREW.includes(kp[1])) errs.push(`${ow}.promise: keep 은 pick|after|date:<크루>[:<종류>]. weekend 는 쓰지 않는다: 주말 장면은 한 번씩만 나와서 지킬 길이 없을 수 있다`);
      if (kp[0] === 'date' && kp[2] && !S.dateTypes.some(t => t.id === kp[2])) errs.push(`${ow}.promise: 모르는 약속 종류 ${kp[2]}`);
      if (!Number.isInteger(pr.days) || (pr.days as number) < 1 || (pr.days as number) > 30) errs.push(`${ow}.promise: days 는 1~30`);
      if (pr.memo !== undefined) checkText(ow + '.promise.memo', pr.memo, MAX_OPT, false);
    }
    if (o.route !== undefined) {
      if (!['dating', 'held', 'friend'].includes(o.route as string)) errs.push(`${ow}: route 는 dating / held / friend`);
      if (!/_ans$/.test(cur.id)) errs.push(`${ow}: route 는 답 장면(<크루>_ans)에서만 (C-6)`);
      if (o.route === 'dating' && !(typeof o.when === 'string' && /partner=none/.test(o.when))) errs.push(`${ow}: 받기 선택지에 when 'partner=none' 이 있어야 함 (C-6)`);
      if (o.route === 'held' && !(typeof o.when === 'string' && /route!=held|route=none/.test(o.when))) errs.push(`${ow}: 보류 선택지에 when 'route=none' 이 있어야 함 (보류는 크루당 한 번, E-06)`);
    }
    if (o.go !== undefined) { if (typeof o.go !== 'string') errs.push(`${ow}.go: 장면 id`); else { sceneRefs.push([ow + '.go', o.go]); goEdges.push([cur.id, o.go]); } }
    if (o.memo !== undefined) checkText(ow + '.memo', o.memo, MAX_OPT, false);
  }
  /** 화자 규칙 (C-8 cast, C-9 말끝, C-10 대헌 금칙, C-14 수위·태범). */
  function voice(w: string, n: StoryNode) {
    const texts = [n.t, n.tb, n.n].filter((x): x is string => typeof x === 'string');
    if (cur.newer) for (const t of texts) { if (ARC_BAN.test(t) || (TOUCH_BAN.test(t) && !TOUCH_SCENE.test(cur.id))) errs.push(`${w}: 연애 길 수위 (C-14) "${t.slice(0, 30)}"`); if (TAEBEOM_BAN.test(t)) errs.push(`${w}: 태범 정체 단서 (C-14) "${t.slice(0, 30)}"`); }
    if (!n.s) { talk = null; return; } // 지문·선택지: 주고받기가 끊긴다
    if (cur.cast && !cur.cast.includes(n.s)) errs.push(`${w}: 화자 ${n.s} 가 cast 에 없음 (C-8)`);
    if (n.s === 'daeheon' && typeof n.t === 'string' && DAEHEON_BAN.test(n.t)) (cur.newer ? errs : warns).push(`${w}: 대헌 말투 금칙 (C-10) "${n.t.slice(0, 40)}"`);
    if (n.s === 'daeheon' && cur.tb) { // 태범이 나오는 장면: 대헌이 태범을 "형"으로 부르면 경고 ("형님"으로). "형님"을 부르는 줄은 태범에게 하는 말이라 아래 C-9 에서 듣는 사람이 태범이 된다 (vocativeOf)
      const more = [...(Array.isArray(n.alt) ? n.alt : []), ...(Array.isArray(n.vary) ? n.vary : [])] as Record<string, unknown>[];
      for (const t of [n.t, n.tb, ...more.flatMap(a => [a.t, a.tb])]) if (typeof t === 'string' && DAEHEON_HYUNG.test(t)) warns.push(`${w}: 대헌 → 태범은 "형님" "${t.slice(0, 40)}"`);
    }
    // 듣는 사람 (C-9): 노드의 to > 대사 안에서 부르는 말(부르는 자리마다 그 뒤 몫의 듣는 사람이 바뀐다) > 바로 앞 줄이 부른 사람의 대답 한 줄 > 주인공
    const t0 = typeof n.t === 'string' ? n.t : '';
    const vocs = typeof n.to === 'string' ? [] : vocativesOf(n.s, t0);
    let lead: string; // 부르는 말이 없는 줄의 듣는 사람
    if (typeof n.to === 'string') lead = n.to;
    else if (talk && talk.to === n.s && !ME_MARK.test(t0)) lead = talk.from; // 대답은 한 줄만. 주인공 표시(너·{name}·신입)가 있으면 주인공에게
    else lead = 'me';
    const segs: { to: string; t: string }[] = vocs.length ? vocs.map((v, k) => ({ to: v.who, t: t0.slice(k ? v.i : 0, vocs[k + 1]?.i ?? t0.length) })) : [{ to: lead, t: t0 }];
    const last = segs[segs.length - 1].to;
    talk = (typeof n.to === 'string' || vocs.length) && last !== 'me' && last !== n.s ? { from: n.s, to: last } : null; // 부른 줄(또는 to 를 적은 줄)만 대답 한 줄을 연다
    if (!cur.newer || typeof n.t !== 'string') return; // 말끝 규칙은 4단계 장면만 본다 (옛 장면은 목록이 너무 길어 작가 확인 몫: voice-guide.md 3.3)
    const onShift = n.onShift === false ? false : cur.kind === 'work' || !!cur.onShift || n.onShift === true; // 근무 중에 벌어지는 장면·줄: 모두 주인공에게 존댓말. 줄의 onShift:false 는 근무 장면에서 근무가 끝난 뒤의 줄
    segs.forEach(({ to, t }, k) => rule(w, n, to, t.trim(), onShift, k === segs.length - 1));
  }
  /** 한 몫(부르는 말 하나가 맡는 부분)의 말끝 규칙. whole: 줄 끝을 맡는 몫 (tb·alt 갈래 규칙은 줄 끝에만 건다). */
  function rule(w: string, n: StoryNode, to: string, t: string, onShift: boolean, whole: boolean) {
    const s = n.s as string;
    t = t.replace(/\s*["“][^"“”]*["”][.!?…~]*$/u, '').trim() || t; // 줄 끝의 따옴표 인용("다음엔 그분이랑 같이 와.")은 화자의 말끝이 아니다
    if (!t) return;
    if (s === 'daeheon' && to === 'taebeom' && endsBanmal(t)) warns.push(`${w}: 대헌 → 태범은 "형님" + 해요체 (C-9) "${t.slice(0, 30)}"`);
    if (to !== 'me') return; // 크루끼리 하는 말: 주인공에게 하는 말씨 규칙은 걸지 않는다 (voice-guide.md 1장 크루끼리 표)
    const ne = s === 'taebeom' && endsNe(t) && !ME_MARK.test(sentences(t).pop() || ''); // 태범의 혼잣말 같은 "~네" (그 문장에 주인공을 가리키는 말이 있으면 예외 아님)
    if (onShift) { if (endsBanmal(t) && !ne) warns.push(`${w}: ${s} 근무 중 대사는 존댓말 (C-9) "${t.slice(0, 30)}"`); return; }
    if (['minjun', 'gwangsik'].includes(s) && endsPolite(t) && !cur.cast) warns.push(`${w}: ${s} 는 근무 밖에 반말 (C-9) "${t.slice(0, 30)}"`);
    if (['gwancheol', 'taebeom'].includes(s) && endsBanmal(t) && !ne && !cur.cast) warns.push(`${w}: ${s} 는 주인공에게 존댓말 (C-9) "${t.slice(0, 30)}"`);
    if (cur.kind === 'arc' && ['seongdo', 'daeheon'].includes(s) && endsPolite(t) && cur.slot !== 'before') {
      // 자기 연애 길에서는 t 자체가 반말. 남의 연애 길에서는 banmal_<화자> 전일 수 있어 존댓말 t 가 되지만, 뒤를 위한 반말 갈래(tb 또는 alt 의 긍정 조건 flag:banmal_<화자>)가 있어야 한다
      const flag = 'banmal_' + s, alts = Array.isArray(n.alt) ? n.alt as Record<string, unknown>[] : [];
      const afterFlag = (src: unknown) => { if (typeof src !== 'string') return false; const p = parseCond(src, NAMES); return p.ok && p.terms.some(x => x.k === 'flag' && !x.not && x.name === flag); };
      const later = (typeof n.tb === 'string' && noPoliteSentence(n.tb)) || alts.some(a => afterFlag(a.when) && typeof a.t === 'string' && noPoliteSentence(a.t));
      if (cur.crew === s) warns.push(`${w}: 연애 길 장면의 ${s} 는 반말 (C-9) "${t.slice(0, 30)}"`);
      else if (whole && !later) warns.push(`${w}: ${s} 의 존댓말 줄에 banmal_${s} 뒤 반말 갈래(tb 또는 alt 'flag:${flag}')가 없음 (C-9) "${t.slice(0, 30)}"`);
    }
  }
  const goEdges: [string, string][] = [];
  const blank = () => ({ events: [], daily: [], before: [], weekend: [], dates: [] } as Record<Kind, Stat[]>);
  const stat: Record<string, Record<Kind, Stat[]>> = {};
  allScenes((e, c, kind, i) => {
    if (only && c !== only) return;
    const w = `${c}.${kind}.${e.id || i}`, isOld = OLD(e.id || '');
    cur = { id: e.id || '', kind: 'old', crew: c, pending: false, conds: e.when ? [String(e.when)] : [], cast: null, newer: false, tb: hasTaebeom(e) }; cur.present = presentIn(e, c, null);
    if (e.when !== undefined) checkWhen(w + '.when', e.when); // 옛 장면에도 when 을 붙일 수 있다 (거절한 크루의 연애 기색 장면: route!=friend)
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
  // ---- 4단계 장면: 연애 길, 반응 조각, 다인 (부록 C) ----
  const pending: string[] = [], arcStat: Record<string, { written: number; pending: number }> = {}, seenText = new Map<string, string>();
  for (const [kind, c, list] of arcLists) {
    if (only && c && c !== only) continue;
    if (!Array.isArray(list)) { errs.push(`${kind}.${c}: 목록이 아님`); continue; }
    for (const [i, e] of list.entries()) {
      const w = `${kind}${c ? '.' + c : ''}.${e.id || i}`, isPending = e.pending !== undefined;
      cur = { id: e.id || '', kind, crew: c, pending: isPending, conds: e.when ? [String(e.when)] : [], cast: kind === 'ens' && Array.isArray(e.cast) ? (e.cast as string[]) : kind === 'ens' ? CREW : null, newer: true, slot: String(slotsOf(e)[0] || ''), onShift: e.onShift === true, tb: hasTaebeom(e) }; cur.present = presentIn(e, c, cur.cast === CREW ? null : cur.cast);
      if (!e.id) errs.push(`${w}: id 없음`); else if (ids.has(e.id)) errs.push(`${w}: id 중복`); else ids.add(e.id);
      const st = arcStat[c || 'ensemble'] = arcStat[c || 'ensemble'] || { written: 0, pending: 0 };
      const allowed = ['id', 'slot', 'gate', 'when', 'once', 'gapDays', 'onShift', 'memo', 'card', 'cast', 'castRule', 'soon', 'owner', 'pending', 'loc', 'place', 'nodes', 'bonus', 'rel', 'max', 'on', 'about', 'tail', ...(kind === 'ens' && slotsOf(e).includes('hoesik') ? ['edition', 'second'] : []), ...(kind === 'arc' && slotsOf(e).includes('weekend') ? ['ask'] : [])];
      for (const k of Object.keys(e)) if (!allowed.includes(k)) errs.push(`${w}: 모르는 장면 키 ${k}`);
      if (kind === 'arc' && e.id && !e.id.startsWith(c + '_')) errs.push(`${w}: 연애 길 장면 id 는 ${c}_ 로 시작`);
      if (kind !== 'react') {
        const slots = slotsOf(e);
        if (!slots.length) errs.push(`${w}: slot 없음`);
        for (const slot of slots) { // 자리가 여럿인 장면(첫 데이트: 약속과 주말)은 자리마다 본다
        if (!(SLOTS.includes(slot) || (/^date:/.test(slot) && S.dateTypes.some(t => 'date:' + t.id === slot)))) errs.push(`${w}: 모르는 slot ${e.slot}`);
        else if (!(kind === 'ens' ? ENS_SLOTS : ARC_SLOTS).includes(slot) && !/^date:/.test(slot) || (kind === 'ens' && /^date:/.test(slot))) errs.push(`${w}: 엔진이 ${kind === 'ens' ? '다인 장면' : '연애 길 장면'}에서 읽지 않는 slot ${slot}`);
        if (kind === 'arc' && !e.once && e.gapDays === undefined && !e.gate && ['before', 'weekend', 'card'].includes(slot)) warns.push(`${w}: once 도 gapDays 도 없이 다시 나오는 연애 길 장면 (반복 노출)`);
        if (kind === 'ens' && !e.once && e.gapDays === undefined) warns.push(`${w}: once 도 gapDays 도 없이 다시 나오는 다인 장면 (반복 노출)`);
        if (e.gate !== undefined && (kind !== 'arc' || !GATES.includes(e.gate as string))) errs.push(`${w}: gate 는 연애 길 장면의 ${GATES.join('/')}`);
        if (kind === 'arc' && slot === 'weekend' && !isPending) { if (typeof e.ask !== 'string' || !e.ask) errs.push(`${w}: ask 없음 (주말 화면의 카드에 뜨는 청하는 말)`); else if (e.ask.length > MAX_ASK) errs.push(`${w}: ask ${e.ask.length}자 (최대 ${MAX_ASK}자)`); }
        if (slot === 'card') { const cd = e.card as { label?: string } | undefined; if (!cd || typeof cd.label !== 'string' || !cd.label || cd.label.length > MAX_CARD) errs.push(`${w}: card.label (1~${MAX_CARD}자)`); }
        }
      } else {
        if (!REACT_ON.includes(e.on as string)) errs.push(`${w}: on 은 ${REACT_ON.join('/')}`);
        if (e.about !== undefined && !CREW.includes(e.about as string)) errs.push(`${w}: 모르는 크루 about=${e.about}`);
      }
      if (kind === 'ens') {
        if (e.cast !== undefined) { const cs = e.cast as string[]; if (!Array.isArray(cs) || cs.length < 2 || cs.length > 4 || cs.some(x => !CREW.includes(x))) errs.push(`${w}: cast 는 크루 2~4명 (C-8)`); }
        else if (!CAST_RULES.includes(e.castRule as string)) errs.push(`${w}: cast 또는 castRule(${CAST_RULES.join('/')}) 이 있어야 함`);
      }
      if (e.when !== undefined) checkWhen(w + '.when', e.when);
      if (e.gapDays !== undefined && !(Number.isInteger(e.gapDays) && (e.gapDays as number) >= 0)) errs.push(`${w}: gapDays 는 0 이상 정수`);
      if (isPending) { st.pending++; pending.push(`${w}: 작성 대기`); if (typeof e.pending !== 'string') errs.push(`${w}: pending 은 요지 문자열`); continue; }
      st.written++;
      if (!LOCS.includes(e.loc as string)) errs.push(`${w}: 모르는 장소 loc=${e.loc}`);
      if (typeof e.place !== 'string' || !e.place) errs.push(`${w}: place 없음`); else if (e.place.length > MAX_PLACE) errs.push(`${w}: place ${e.place.length}자 (최대 ${MAX_PLACE}자)`);
      const r = checkNodes(w, e.nodes, false);
      if (e.bonus) checkNodes(w + '.bonus', e.bonus, false);
      if (kind === 'ens') { // 회식 장면: 가게(edition)는 회식 편의 id, 2차 대사(second)는 크루마다
        const hs = e as StoryScene & { edition?: string; second?: Record<string, StoryNode[]> }, eds = ((S as { incidents?: { hoesik?: { editions?: { id: string }[] } } }).incidents?.hoesik?.editions || []).map(x => x.id);
        if (hs.edition !== undefined && eds.length && !eds.includes(hs.edition)) errs.push(`${w}: 모르는 회식 편 edition=${hs.edition} (${eds.join('/')})`);
        for (const k of Object.keys(hs.second || {})) if (!CREW.includes(k)) errs.push(`${w}.second: 모르는 크루 ${k}`); else checkNodes(`${w}.second.${k}`, hs.second![k], false);
      }
      const sfx = (e.id || '').replace(/^[a-z]+_/, ''), size = kind === 'ens' ? 'ens' : kind === 'react' ? 'react' : /^(ans|rd[1-6])$/.test(sfx) ? 'long' : /^(h1|f1|f2|pre|past)$/.test(sfx) ? 'mid' : 'frag';
      const need = ARC_NEED[size];
      if (r.count < need[0] || r.count > need[1]) warns.push(`${w}: 본줄기 ${r.count}줄 (권장 ${need[0]}~${need[1]})`);
      if (r.choices < need[2] || r.choices > need[3]) errs.push(`${w}: 선택 ${r.choices}번 (${need[2]}~${need[3]}번이어야 함)`);
      if (/_ans$/.test(e.id || '')) checkAns(w, e);
      // C-13: 같은 장면 안의 같은 문장, 새 장면들 사이의 같은 대사
      const local = new Set<string>();
      const walk = (ns: StoryNode[] | undefined) => { for (const n of ns || []) { const t = typeof n.t === 'string' ? n.t : typeof n.n === 'string' ? n.n : null; if (t) { const k = t.replace(/[\s.,!?…~'"]/g, ''); if (k.length >= 6) { if (local.has(k)) warns.push(`${w}: 같은 장면에 같은 문장 두 번 (C-13) "${t.slice(0, 30)}"`); local.add(k); const o = seenText.get(k); if (o && o !== e.id) warns.push(`${w}: ${o} 와 같은 대사 (C-13) "${t.slice(0, 30)}"`); else seenText.set(k, e.id || ''); } } if (n.c) for (const o of n.c) walk(o.then); } };
      walk(e.nodes);
    }
  }
  // 5단계: v5 저장을 처음 이어 할 때 한 번 나오는 안내 장면 (STORY.arcUi.v6hello, E-01). 비어 있으면 장면 없이 넘어가 안내가 빠진다
  if (!only) {
    const hello = (S as { arcUi?: { v6hello?: StoryNode[] } }).arcUi?.v6hello;
    cur = { id: 'v6_hello', kind: 'arc', crew: 'seongdo', pending: false, conds: [], cast: null, newer: true, onShift: true }; cur.present = presentIn(hello, 'seongdo', null); // 출근 직후 크루룸: 근무 중 말투
    checkNodes('arcUi.v6hello', hello, false);
  }
  /** 답 장면 규칙 (C-6): 받기·보류·거절, 다시 열린 답은 받기·거절, 친구판은 friend 둘. */
  function checkAns(w: string, e: StoryScene) {
    const opts: StoryOption[] = [];
    const walk = (ns: StoryNode[] | undefined) => { for (const n of ns || []) if (n.c) for (const o of n.c) { if (o.route) opts.push(o); walk(o.then); } };
    walk(e.nodes);
    const has = (r: string) => opts.some(o => o.route === r);
    if (!has('dating') || !has('friend')) errs.push(`${w}: 답 장면에 받기(route dating)와 거절(route friend) 선택지가 있어야 함 (C-6)`);
    if (!has('held')) warns.push(`${w}: 답 장면에 보류(route held) 선택지가 없음`);
    const friendOnly = opts.filter(o => o.route === 'friend' && typeof o.when === 'string' && /partner=other/.test(o.when as string));
    if (friendOnly.length && friendOnly.length < 2) warns.push(`${w}: 친구판(partner=other) 선택지는 friend 둘 (C-6)`);
  }
  // C-3: 조건·go 가 가리키는 장면
  for (const [w, id] of sceneRefs) if (!sceneIds.has(id)) errs.push(`${w}: 없는 장면 ${id}`);
  // C-5: 연애 길 그래프. 답 → (seen:/ago: 로 이어진) 장면들이 연인 장기(dl, anniv)와 친구 장기(fl)에 닿는가, go 가 순환하지 않는가
  for (const c of CREW) {
    if (only && c !== only) continue;
    const list = (S.arc && S.arc[c]) || [], byId = new Map(list.map(e => [e.id as string, e]));
    if (!list.length) continue;
    const reach = new Set<string>(), ans = c + '_ans';
    if (byId.has(ans)) reach.add(ans);
    let grew = true;
    while (grew) {
      grew = false;
      for (const e of list) {
        if (!e.id || reach.has(e.id) || e.id === ans) continue;
        const p = typeof e.when === 'string' ? parseCond(e.when) : { ok: true as const, terms: [] as Term[] };
        if (!p.ok) continue;
        const refs = condRefs(p.terms).scenes.filter(id => byId.has(id)), routeTerm = p.terms.some(t => t.k === 'route' && t.op === '=' && t.route !== 'none');
        const ok = refs.length ? refs.every(id => reach.has(id)) : routeTerm || e.gate === 'conflict' || e.gate === 'anniv' ? reach.has(ans) : true;
        if (ok) { reach.add(e.id); grew = true; }
      }
    }
    for (const e of list) if (e.id && !reach.has(e.id)) errs.push(`arc.${c}.${e.id}: 답 장면에서 닿지 않는 장면 (C-5)`);
    const longDating = list.some(e => /_(dl\d|anniv)$/.test(e.id || '') && reach.has(e.id as string)), longFriend = list.some(e => /_fl\d$/.test(e.id || '') && reach.has(e.id as string));
    if (byId.has(ans) && (!longDating || !longFriend)) errs.push(`arc.${c}: 연애 길이 장기 판(연인 일상·기념일 / 친구 일상)에 닿지 않음 (C-5)`);
  }
  { // go 순환
    const next = new Map<string, string[]>();
    for (const [a, b] of goEdges) next.set(a, [...(next.get(a) || []), b]);
    const seenGo = new Set<string>(), stack = new Set<string>();
    const dfs = (x: string): boolean => { if (stack.has(x)) return true; if (seenGo.has(x)) return false; seenGo.add(x); stack.add(x); for (const y of next.get(x) || []) if (dfs(y)) return true; stack.delete(x); return false; };
    for (const a of next.keys()) if (dfs(a)) { errs.push(`${a}: go 가 순환함 (C-5)`); break; }
  }
  // C-15: 개수 (작성된 것만 센다). --final 이면 오류
  const missArc = opts.linesFinal ? errs : warns;
  for (const c of CREW) {
    if (only && c !== only) continue;
    const list = (S.arc && S.arc[c]) || [], have = new Set(list.filter(e => e.pending === undefined).map(e => (e.id || '').replace(c + '_', '')));
    const lack = ARC_REQUIRED.filter(k => !have.has(k));
    if (lack.length) missArc.push(`${c}: 연애 길 작성 ${ARC_REQUIRED.length - lack.length}/${ARC_REQUIRED.length} (대기: ${lack.join(', ')}) (C-15)`);
    const rs = ((S.react && S.react[c]) || []).filter(e => e.pending === undefined);
    if (!rs.some(e => e.on === 'dating-hi') || !rs.some(e => e.on === 'dating-lo')) missArc.push(`${c}: 반응 조각 dating-hi·dating-lo 작성 전 (C-15)`);
  }
  const ensW = (S.ensemble || []).filter(e => e.pending === undefined).length;
  if (!only && ensW < 12) missArc.push(`ensemble: 다인 장면 작성 ${ensW}개 (12개 이상) (C-15)`);
  if (!only) { const three = (S.ensemble || []).filter(e => e.pending === undefined && (e.castRule || (Array.isArray(e.cast) && e.cast.length >= 3))).length; if (three < 8) warns.push(`ensemble: 3인 이상 다인 장면 작성 ${three}개 (목표 8) (C-8)`); }
  // 답 장면 조건 (data/bonds.json gate): 문법과 표시. 표시는 장면이 아직 대기라 경고로
  for (const [c, g] of Object.entries(opts.gates || {})) { cur = { id: c + '_gate', kind: 'gate', crew: c, pending: true, conds: [], cast: null, newer: false }; checkWhen(`bonds.gate.${c}`, g, true); }
  // 상태에 따라 달라지는 짧은 말 (<크루>-lines.ts): 근무 중 한마디, 라이더의 콜·인사, 속마음, 주간 평가, 막힌 까닭 귀띔
  const LINE_KEYS = ['base', 'r1', 'r2', 'r3', 'dating', 'tense'], MIND_ROADS = ['held', 'dating', 'friend', 'strain'];
  const arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : x === undefined || x === null ? [] : [x]);
  for (const c of CREW) {
    if (only && c !== only) continue;
    const cr = S.crew[c] as Record<string, unknown>, rider = !PARTNERS.includes(c);
    cur = { id: c + '_lines', kind: 'lines', crew: c, pending: false, conds: [], cast: null, newer: true };
    const line = (w: string, t: unknown, max: number, polite: boolean) => { checkText(w, t, max, false); if (typeof t !== 'string') return; if (ARC_BAN.test(t) || TOUCH_BAN.test(t)) errs.push(`${w}: 수위 (C-14) "${t}"`); if (c === 'daeheon' && DAEHEON_BAN.test(t)) errs.push(`${w}: 대헌 말투 금칙 (C-10) "${t}"`); if (polite && noPoliteSentence(t) && endsBanmal(t) && !(c === 'taebeom' && endsNe(t)) && !/시네[.!~…]*$/.test(t)) errs.push(`${w}: 근무 중 대사는 존댓말 (C-9, C-12) "${t}"`); };
    const set = (w: string, x: unknown, max: number, polite: boolean) => { // 한 줄 · 목록 · { base, r1, r2, r3, dating, tense }
      if (typeof x === 'object' && x !== null && !Array.isArray(x)) { for (const [k, v] of Object.entries(x)) { if (!LINE_KEYS.includes(k)) errs.push(`${w}: 모르는 판 ${k} (${LINE_KEYS.join('/')})`); arr(v).forEach((t, i) => line(`${w}.${k}[${i}]`, t, max, polite)); } if (!arr((x as Record<string, unknown>).base).length) errs.push(`${w}: base 가 비었음 (처음부터 쓸 줄)`); return; }
      arr(x).forEach((t, i) => line(`${w}[${i}]`, t, max, polite));
    };
    for (const [k, v] of Object.entries((cr.work || {}) as Record<string, unknown>)) set(`${c}.work.${k}`, v, MAX_WORK, true);
    if (rider) { set(`${c}.call`, cr.call, MAX_WORK, true); for (const [k, v] of Object.entries((cr.helloR || {}) as Record<string, unknown>)) { if (!['dating', 'tense'].includes(k)) errs.push(`${c}.helloR: 모르는 판 ${k}`); set(`${c}.helloR.${k}`, v, MAX_T, true); } }
    arr(cr.mind).forEach((x, i) => arr(x).forEach((t, k) => line(`${c}.mind[${i}][${k}]`, t, MAX_MIND, false)));
    for (const [k, v] of Object.entries((cr.mindR || {}) as Record<string, unknown>)) { if (!MIND_ROADS.includes(k)) errs.push(`${c}.mindR: 모르는 판 ${k}`); arr(v).forEach((t, i) => line(`${c}.mindR.${k}[${i}]`, t, MAX_MIND, false)); }
    for (const [k, v] of Object.entries((cr.mindDay || {}) as Record<string, unknown>)) { if (!(MIND_DAYS as readonly string[]).includes(k)) errs.push(`${c}.mindDay: 모르는 날 ${k} (${MIND_DAYS.join('/')})`); arr(v).forEach((t, i) => line(`${c}.mindDay.${k}[${i}]`, t, MAX_MIND, false)); }
    for (const [i, x] of arr(cr.weekly).entries()) arr(x).forEach((t, k) => line(`${c}.weekly[${i}][${k}]`, t, MAX_WEEKLY, false));
    for (const [k, v] of Object.entries((cr.weeklyR || {}) as Record<string, unknown>)) arr(v).forEach((t, i) => line(`${c}.weeklyR.${k}[${i}]`, t, MAX_WEEKLY, false));
    const hints = ((S as { arcUi?: { gateHint?: Record<string, { when?: string; t?: string }[]> } }).arcUi?.gateHint || {})[c] || [];
    hints.forEach((h, i) => { checkText(`arcUi.gateHint.${c}[${i}]`, h.t, MAX_HINT, false); if (h.when !== undefined) checkWhen(`arcUi.gateHint.${c}[${i}].when`, h.when, true); });
    if (hints.length && hints[hints.length - 1].when !== undefined) errs.push(`arcUi.gateHint.${c}: 마지막 귀띔에는 when 이 없어야 함 (어느 까닭에도 한 줄은 나오게)`);
    // 개수 (24번, 10번): 부족하면 경고, --final 이면 오류
    if (arr(cr.mind).some(x => arr(x).length < 3)) missArc.push(`${c}: 단계 속마음이 단계마다 3줄 미만`);
    if (MIND_DAYS.some(k => !arr((cr.mindDay as Record<string, unknown> | undefined)?.[k]).length)) missArc.push(`${c}: 특별한 날 속마음(mindDay)이 비어 있는 날이 있음`);
    if (!hints.length) missArc.push(`${c}: 막힌 까닭 귀띔(arcUi.gateHint) 없음`);
  }
  const setHas = (f: string) => (f.includes('*') ? [...flagsSet].some(x => flagMatch(f, x)) : flagsSet.has(f));
  for (const [w, f] of softFlags) if (!setHas(f)) warns.push(`${w}: 아직 아무도 세우지 않는 표시 ${f} (작성 대기 장면이 세울 것)`);
  for (const [w, f] of flagsUsed) if (!setHas(f)) errs.push(`${w}: 쓰이지만 어디서도 세우지 않는 표시 ${f}`);
  // 같은 장면에서 고른 답의 표시를 바깥 줄의 if·when 으로 읽으면 절대 안 나온다: 조건은 장면이 시작될 때 한 번만 본다. 답의 then 안에 두어야 한다
  const flagHome = new Map<string, Set<string>>(), everyScene: StoryScene[] = [];
  allScenes(e => { everyScene.push(e); });
  for (const [, , list] of arcLists) everyScene.push(...list);
  const setIn = (ns: StoryNode[] | undefined, id: string): void => { for (const n of ns || []) for (const f of [n.set, ...(n.c || []).map(o => o.flag)]) { if (typeof f === 'string') flagHome.set(f, (flagHome.get(f) || new Set()).add(id)); } for (const n of ns || []) for (const o of n.c || []) setIn(o.then, id); };
  for (const e of everyScene) { setIn(e.nodes, e.id || ''); setIn(e.bonus, e.id || ''); }
  for (const e of everyScene) for (const n of e.nodes || []) {
    const p = typeof n.when === 'string' ? parseCond(n.when, NAMES) : null, reads = [n.if, ...(p && p.ok ? p.terms : []).map(t => (t.k === 'flag' && !t.not ? t.name : undefined))];
    for (const f of reads) if (typeof f === 'string' && e.once !== false) { const home = flagHome.get(f); if (home && home.size === 1 && home.has(e.id || '') && !e.gate && e.gapDays === undefined) errs.push(`${e.id}: 이 장면에서 고른 답의 표시 ${f} 를 같은 장면의 바깥 줄이 읽음 (절대 안 나온다. then 안에 둘 것)`); }
  }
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
        if (x.when !== undefined) { cur = { id: `${c}.chats[${i}]`, kind: 'work', crew: c, pending: false, conds: [String(x.when)], cast: null, newer: true }; checkWhen(`${c}.chats[${i}].when`, x.when, true); warns.push(`${c}.chats[${i}]: 잡담의 when 은 엔진이 아직 읽지 않음`); } // 근무 중 칸 (C-12)
        if (i < 8) return;
        if (typeof x.q !== 'string' || x.q.length > MAX_CHAT_Q) errs.push(`${c}.chats[${i}]: q ${String(x.q).length}자 (최대 ${MAX_CHAT_Q}자)`);
        if (!Array.isArray(x.a) || x.a.length !== 2) { errs.push(`${c}.chats[${i}]: a 는 2개`); return; }
        x.a.forEach((a, k) => { if (a[0].length > MAX_CHAT_A) errs.push(`${c}.chats[${i}].a[${k}]: 대답 ${a[0].length}자 (최대 ${MAX_CHAT_A}자)`); if (![1, 2].includes(a[1])) errs.push(`${c}.chats[${i}].a[${k}]: 호감도는 1 또는 2`); if (a[2].length > MAX_CHAT_RE) errs.push(`${c}.chats[${i}].a[${k}]: 반응 ${a[2].length}자 (최대 ${MAX_CHAT_RE}자)`); for (const [re, why] of BAN) if (re.test(a[2]) || re.test(x.q)) ban(`${c}.chats[${i}]: ${why}`); });
      });
    }
  }
  const arcText = (c: string) => (arcStat[c] ? ` · 연애 길 작성 ${arcStat[c].written} · 대기 ${arcStat[c].pending}` : '');
  const summary = Object.fromEntries(Object.entries(stat).map(([c, s]) => [c, `이야기 ${s.events.length} · 일상 ${s.daily.length} · 출근 전 ${s.before.length} · 주말 ${s.weekend.length} · 약속 ${s.dates.length} · 잡담 ${(S.chats[c] || []).length}` + arcText(c)]));
  return { summary, errors: errs, warnings: warns, banned, pending, toUses };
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
  for (const f of Object.values(data.difficulty.weekHonor.flags)) add(f); // 어려운 난이도의 칭호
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
  ['D', 'C', 'B', 'A', 'S'].forEach((g, i, all) => { const k = P.gradeWork[g]; if (!num(k) || k <= 0 || (i > 0 && k <= P.gradeWork[all[i - 1]])) errs.push(`progression.gradeWork: ${g} 는 0 보다 크고 아래 등급보다 커야 함`); });
  inRange('progression.unlocks.goalBoost.mul', P.unlocks.goalBoost.mul, 1, 3);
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
  const H = D.weekHonor, honorFlags = Object.values(H.flags);
  inRange('difficulty.weekHonor.days', H.days, 1, c.weekDays, true); inRange('difficulty.weekHonor.gradeAvg', H.gradeAvg, 0, 4);
  for (const id of Object.keys(H.flags)) if (!(D.order as readonly string[]).includes(id) || id === D.default) errs.push(`difficulty.weekHonor.flags: ${id} 는 기본이 아닌 난이도여야 함`);
  for (const f of honorFlags) if (!Object.values(SH.cosmetics).some(l => l.some(x => x.needFlag === f))) errs.push(`difficulty.weekHonor.flags: ${f} 로 얻는 꾸미기가 data/shop.json 에 없음`);
  for (const x of Object.values(SH.cosmetics).flat()) if (x.needFlag && (!honorFlags.includes(x.needFlag) || x.price !== 0 || !x.desc)) errs.push(`shop.${x.id}: 표시로 얻는 꾸미기는 값이 0 이고, 얻는 법(desc)과 난이도의 표시가 있어야 함`);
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
    const work = /^inc\.[^.]+\.(say|handoff|done)\.[^.]+$/.test(key) || key.startsWith('growth.specialty.'); // inc.<사건>.choices.<id>.label 은 선택지 이름(주인공의 행동 서술)이라 대사가 아니다: 선택지 id 가 handoff 여도 뺀다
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

/** 숙련 편의 가운데 코드가 읽지 않는 것 (`구역.id`). 코드는 perk('구역', 'id') · uses('구역', 'id') 로 읽는다. 설명만 있고 효과가 없는 편의를 막는다. */
export function unreadPerks(perks: Record<string, { id: string }[]>, code: string): string[] {
  return Object.entries(perks).flatMap(([s, list]) => list.filter(p => !new RegExp(`\\(\\s*'${s}'\\s*,\\s*'${p.id}'`).test(code)).map(p => `${s}.${p.id}`));
}

/** 프로젝트의 대본(src/content)과 3단계 데이터(data/*.json)를 검사한다. */
export async function validateProject(opts: Options = {}): Promise<Report> {
  const { STORY } = await import('../../src/content/index');
  const { GROWTH } = await import('../../src/game/data');
  const config = (await import('../../data/config.json')).default as Record<string, unknown>;
  const story = STORY as StoryData & { incidents?: unknown; growth?: unknown };
  const { BONDS } = await import('../../src/game/data');
  const a = validateStory(story, { ...opts, engineFlags: engineFlags(GROWTH, Object.keys(story.crew)), ranks: GROWTH.progression.ranks.map(r => r.id), gates: BONDS.gate });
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
  wireErrs.push(...unreadPerks(GROWTH.progression.mastery.perks, code).map(k => `progression.mastery.perks.${k}: 설명만 있고 코드가 읽지 않는 숙련 편의`));
  const summary2 = { wiring: `코드가 읽지 않는 문장 키 ${u.unread.length}개 · 일부러 남긴 것 ${Object.keys(UNWIRED_LINE_KEYS).length}개`, voiceTo: `듣는 사람 표시 to ${a.toUses ?? 0}줄 (C-9, script-format.md 4장)` };
  return { summary: { ...a.summary, ...b.summary, ...summary2 }, errors: [...a.errors, ...b.errors, ...wireErrs], warnings: [...a.warnings, ...b.warnings], banned: [...a.banned, ...b.banned], pending: [...(a.pending || []), ...(b.pending || [])] };
}
