// 대본 자동 검사 (tools/content/validate.ts): 실제 대본이 통과하는지, 그리고 검사기가 어긋난 대본을 잡는지.
import { describe, expect, it } from 'vitest';
import { MAX_OPT, MAX_T, STORY_COUNT, endsBanmal, engineFlags, unreadPerks, validateGrowthData, validateStory, type StoryData } from '../../tools/content/validate';
import { STORY } from '../../src/content/index';
import { BONDS, GROWTH } from '../../src/game/data';
import CONFIG_JSON from '../../data/config.json';
const CONFIG = CONFIG_JSON as Record<string, unknown>;

const story = STORY as StoryData;
/** check:content(validateProject) 와 같은 엔진 정보: 데이터·엔진이 세우는 표시, 직급, 관계 문. 없으면 inc_* 같은 표시를 '세우지 않는 표시' 로 본다. */
const ENGINE = { engineFlags: engineFlags(GROWTH, Object.keys(story.crew)), ranks: GROWTH.progression.ranks.map(r => r.id), gates: BONDS.gate };
type Opts = Parameters<typeof validateStory>[1];
/** 엔진 정보를 붙여 검사한다. */
const check = (s: StoryData, o: Opts = {}) => validateStory(s, { ...ENGINE, ...o });
/** 대본의 사본을 고쳐서 검사한다 (실제 대본은 그대로 둔다). */
function broken(edit: (s: StoryData) => void, final = true) {
  const s: StoryData = structuredClone(story);
  edit(s);
  return check(s, { final });
}
const WHO = Object.keys(story.crew)[0];
// 길이 기준이 적용되는 장면 (처음 쓴 장면들은 형식만 본다): 마지막 긴 이야기
const LAST = STORY_COUNT - 1;

describe('대본 검사: 실제 대본', () => {
  const report = check(story, { final: true });
  it('오류가 없다 (형식, 길이, 개수, 표시 정합)', () => expect(report.errors).toEqual([]));
  it('금칙어가 없다 (실제 브랜드, 번역투, 상투어, 줄표 등)', () => expect(report.banned).toEqual([]));
  it('크루마다 장면을 셌다', () => expect(Object.keys(report.summary)).toEqual(Object.keys(story.crew)));
  it('다른 경고는 막지 않고 보여 준다', () => {
    if (report.warnings.length) console.warn(report.warnings.join('\n'));
    expect(Array.isArray(report.warnings)).toBe(true);
  });
});

describe('화면 문구의 조사', () => {
  it('이름이 들어가는 자리 뒤에 조사를 박아 두지 않는다 (부르는 쪽이 pp · ppRo 로 받침에 맞춘다)', () => {
    const bad: string[] = [], walk = (x: unknown, at: string) => {
      if (typeof x === 'string') { if (/\{(name|station|who|partner|rider)\}(은|는|이|가|을|를|과|와|로|으로|예요|이에요)(?![가-힣])/.test(x)) bad.push(`${at}: ${x}`); }
      else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) walk(v, `${at}.${k}`);
    };
    walk((STORY as { growthUi: unknown }).growthUi, 'growthUi');
    expect(bad).toEqual([]);
  });
});

describe('대본 검사: 어긋난 대본을 잡는다', () => {
  it('모르는 화자', () => {
    const r = broken(s => { s.events[WHO][LAST].nodes.find(n => n.s)!.s = 'nobody'; });
    expect(r.errors.some(e => e.includes('모르는 화자 nobody'))).toBe(true);
  });
  it('모르는 표정', () => {
    const r = broken(s => { s.events[WHO][LAST].nodes.find(n => n.s)!.f = 'grin'; });
    expect(r.errors.some(e => e.includes('모르는 표정 grin'))).toBe(true);
  });
  it('모르는 장소', () => {
    const r = broken(s => { s.events[WHO][LAST].loc = 'moon'; });
    expect(r.errors.some(e => e.includes('모르는 장소 loc=moon'))).toBe(true);
  });
  it('모르는 키', () => {
    const r = broken(s => { s.events[WHO][LAST].nodes[0].face = 'smile'; });
    expect(r.errors.some(e => e.includes('모르는 키 face'))).toBe(true);
  });
  it('대사 창을 넘는 긴 문장', () => {
    const r = broken(s => { const n = s.events[WHO][LAST].nodes.find(n => n.s)!; n.t = '가'.repeat(MAX_T + 1); });
    expect(r.errors.some(e => e.includes(`${MAX_T + 1}자 (최대 ${MAX_T}자)`))).toBe(true);
  });
  it('한도와 같은 길이는 통과한다', () => {
    const r = broken(s => { const n = s.events[WHO][LAST].nodes.find(n => n.s)!; n.t = '가'.repeat(MAX_T); });
    expect(r.errors).toEqual([]);
  });
  it('긴 선택지', () => {
    const r = broken(s => { s.events[WHO][LAST].nodes.find(n => n.c)!.c![0].t = '가'.repeat(MAX_OPT + 1); });
    expect(r.errors.some(e => e.includes(`최대 ${MAX_OPT}자`))).toBe(true);
  });
  it('빈 문장', () => {
    const r = broken(s => { s.events[WHO][LAST].nodes.find(n => n.s)!.t = ' '; });
    expect(r.errors.some(e => e.includes('빈 문장'))).toBe(true);
  });
  it('선택지가 하나뿐', () => {
    const r = broken(s => { const n = s.events[WHO][LAST].nodes.find(n => n.c)!; n.c = n.c!.slice(0, 1); });
    expect(r.errors.some(e => e.includes('선택지는 2~3개'))).toBe(true);
  });
  it('범위를 벗어난 호감도', () => {
    const r = broken(s => { s.events[WHO][LAST].nodes.find(n => n.c)!.c![0].aff = 9; });
    expect(r.errors.some(e => e.includes('aff 는 0~4'))).toBe(true);
  });
  it('{name} 말고 다른 중괄호', () => {
    const r = broken(s => { s.events[WHO][LAST].nodes.find(n => n.s)!.t = '{player} 씨'; });
    expect(r.errors.some(e => e.includes('다른 중괄호'))).toBe(true);
  });
  it('id 중복', () => {
    const r = broken(s => { s.daily[WHO][0].id = s.daily[WHO][1].id; });
    expect(r.errors.some(e => e.includes('id 중복'))).toBe(true);
  });
  it('어디서도 세우지 않는 표시를 읽는 줄', () => {
    const r = broken(s => { s.events[WHO][LAST].nodes[0].if = 'never_set_flag'; });
    expect(r.errors.some(e => e.includes('세우지 않는 표시 never_set_flag'))).toBe(true);
  });
  it('세운 표시는 다른 장면에서 읽어도 된다', () => {
    const r = broken(s => { s.events[WHO][0].nodes[0].set = 'new_flag'; s.events[WHO][LAST].nodes[0].if = 'new_flag'; });
    expect(r.errors).toEqual([]);
  });
  it('평가 A 이상 추가 장면(bonus)이 없는 긴 이야기', () => {
    const r = broken(s => { delete s.events[WHO][LAST].bonus; });
    expect(r.errors.some(e => e.includes('bonus'))).toBe(true);
  });
  it('긴 이야기가 모자라면 출시 기준에서는 오류, 작성 중에는 경고', () => {
    const cut = (s: StoryData) => { s.events[WHO].pop(); };
    expect(broken(cut, true).errors.some(e => e.includes(`긴 이야기 ${STORY_COUNT - 1}개`))).toBe(true);
    const draft = broken(cut, false);
    expect(draft.errors.filter(e => e.includes('긴 이야기'))).toEqual([]); // 잘린 9편이 세우던 표시를 읽는 줄의 오류는 이 시험의 것이 아니다
    expect(draft.warnings.some(e => e.includes(`긴 이야기 ${STORY_COUNT - 1}개`))).toBe(true);
  });
  it('금칙어: 실제 브랜드 이름과 줄표', () => {
    const r = broken(s => { const n = s.events[WHO][LAST].nodes.filter(n => n.s); n[0].t = '맥도날드 갈래요?'; n[1].t = '글쎄요 — 다음에요.'; });
    expect(r.banned.some(e => e.includes('실제 브랜드'))).toBe(true);
    expect(r.banned.some(e => e.includes('줄표'))).toBe(true);
  });
  it('새로 넣은 장면도 검사된다 (목록에 넣기만 하면)', () => {
    const r = broken(s => { s.daily[WHO].push({ id: 'brand_new_scene', loc: 'nowhere', place: '어딘가', nodes: [{ s: 'ghost', t: '안녕', f: 'smile' }] }); });
    expect(r.errors.some(e => e.includes('brand_new_scene') && e.includes('모르는 장소'))).toBe(true);
    expect(r.errors.some(e => e.includes('brand_new_scene') && e.includes('모르는 화자 ghost'))).toBe(true);
  });
  it('한 크루만 볼 수 있다', () => {
    const r = check(story, { only: WHO, final: true });
    expect(Object.keys(r.summary)).toEqual([WHO]);
    expect(r.errors).toEqual([]);
  });
});

// ---- 4단계 검사 (relationships.md 부록 C). 검사기를 보려는 고정 장면이라 대사는 뜻 없는 자리 문장이다.
type Scene = StoryData['events'][string][number];
/** 성도의 연애 길 조각 하나(seongdo_dl1)를 작성된 장면으로 바꾼 사본을 검사한다. */
function arcWith(edit: (e: Scene) => void, final = false) {
  return broken(s => {
    const list = s.arc!.seongdo, i = list.findIndex(e => e.id === 'seongdo_dl1');
    const e: Scene = { id: 'seongdo_dl1', slot: 'daily', when: 'route=dating', loc: 'crewroom', place: '휴게실', nodes: [
      { n: '검사용 자리 문장 하나.' }, { n: '검사용 자리 문장 둘.' }, { n: '검사용 자리 문장 셋.' }, { n: '검사용 자리 문장 넷.' },
      { c: [{ t: '고른다', aff: 2, ax: { close: 2 }, then: [{ n: '검사용 자리 문장 다섯.' }] }, { t: '안 고른다', aff: 1, ax: { trust: 1 }, then: [{ n: '검사용 자리 문장 여섯.' }] }] },
    ] };
    edit(e);
    list[i] = e;
  }, final);
}
/** cast 에 없는 크루 하나. */
const CAST_OUT = (cast: string[]) => Object.keys(story.crew).find(c => !cast.includes(c))!;
const has = (r: ReturnType<typeof validateStory>, s: string) => r.errors.some(e => e.includes(s));

describe('대본 검사: 4단계 장면 (부록 C)', () => {
  it('작성 대기 장면을 센다 (고정 사본: 장면 둘을 작성 대기로 바꾼다)', () => {
    const fx: StoryData = structuredClone(story);
    for (const id of ['seongdo_dl1', 'minjun_dl1']) { const c = id.split('_')[0], l = fx.arc![c], i = l.findIndex(e => e.id === id); l[i] = { id, slot: 'daily', when: 'route=dating', pending: '검사용 요지' } as unknown as Scene; }
    const r = check(fx, {});
    expect(r.pending!.filter(p => p.endsWith('작성 대기')).length).toBe(2);
    expect(check(story, {}).pending!.filter(p => p.endsWith('작성 대기')).length).toBe([...Object.values(story.arc!), ...Object.values(story.react!), story.ensemble!].flat().filter(e => e.pending !== undefined).length);
  });
  it('기준 장면은 seongdo_dl1 에 오류를 만들지 않는다', () => expect(arcWith(() => {}).errors.filter(e => e.includes('seongdo_dl1'))).toEqual([]));
  it('C-1 읽을 수 없는 when', () => expect(has(arcWith(e => { e.when = 'route=dating,love>=3'; }), '조건 오류')).toBe(true));
  it('C-2 어디서도 세우지 않는 표시', () => expect(has(arcWith(e => { e.when = 'route=dating,flag:never_set_xyz'; }), 'never_set_xyz')).toBe(true));
  it('C-3 없는 장면을 가리키는 seen', () => expect(has(arcWith(e => { e.when = 'route=dating,seen:seongdo_rd9'; }), '없는 장면 seongdo_rd9')).toBe(true));
  it('C-4 도달 불가 조건', () => expect(has(arcWith(e => { e.when = 'route=dating,route=friend'; }), '도달 불가')).toBe(true));
  it('C-6 route 는 답 장면에서만', () => expect(has(arcWith(e => { e.nodes[4].c![0].route = 'friend'; }), '답 장면(<크루>_ans)에서만')).toBe(true));
  it('C-7 양수 축 합이 4 초과', () => expect(has(arcWith(e => { e.nodes[4].c![0].ax = { trust: 3, close: 2 }; e.nodes[4].c![0].aff = 5; }), '양수 합 5')).toBe(true));
  it('C-7 aff 와 ax 의 양수 합이 다름', () => expect(has(arcWith(e => { e.nodes[4].c![0].aff = 3; }), 'aff 3 와 ax 양수 합 2')).toBe(true));
  it('C-8 cast 밖의 화자', () => {
    const r = broken(s => { const i = s.ensemble!.findIndex(e => Array.isArray(e.cast)); const e = s.ensemble![i]; s.ensemble![i] = { ...e, pending: undefined, loc: 'crewroom', place: '휴게실',
      nodes: [{ s: CAST_OUT(e.cast as string[]), f: 'neutral', t: '검사용 자리 문장이에요.' }, { n: '검사용 자리 문장.' }] };
      delete (s.ensemble![i] as Record<string, unknown>).pending; });
    expect(has(r, '가 cast 에 없음 (C-8)')).toBe(true);
  });
  it('C-11 {partner} 를 쓰는데 조건이 없음', () => expect(has(arcWith(e => { e.when = 'seen:seongdo_rd1'; e.nodes[0] = { n: '{partner}의 자리 문장.' }; }), 'C-11')).toBe(true));
  it('C-12 근무 중 칸에 연애 조건', () => {
    const c = Object.keys(story.chats).find(k => story.chats[k].length)!;
    expect(has(broken(s => { s.chats[c][0].when = 'route=dating'; }), 'C-12')).toBe(true);
    expect(has(broken(s => { s.chats[c][0].when = 'partner=me'; }), 'C-12')).toBe(true);
    expect(has(broken(s => { s.chats[c][0].when = 'rel>=1'; }), 'C-12')).toBe(false);
  });
  it('C-10 대헌 말투 금칙은 새 장면에서 오류', () => {
    const r = broken(s => { const l = s.arc!.daeheon, i = l.findIndex(e => e.id === 'daeheon_dl1'); l[i] = { id: 'daeheon_dl1', slot: 'daily', when: 'route=dating', loc: 'crewroom', place: '휴게실',
      nodes: [{ s: 'daeheon', f: 'neutral', t: '귀찮게 하네.' }, { n: '자리 문장 둘.' }, { n: '자리 문장 셋.' }, { n: '자리 문장 넷.' }] }; });
    expect(has(r, '대헌 말투 금칙 (C-10)')).toBe(true);
  });
  it('C-14 연애 길 수위는 오류', () => expect(has(arcWith(e => { e.nodes[0] = { n: '자리 문장 입술 자리.' }; }), 'C-14')).toBe(true));
  it('모르는 slot', () => expect(has(arcWith(e => { e.slot = 'lunch'; }), '모르는 slot lunch')).toBe(true));
  it('모르는 장면 키', () => expect(has(arcWith(e => { (e as Record<string, unknown>).mood = 'x'; }), '모르는 장면 키 mood')).toBe(true));
  it('C-15 개수 미달은 --final(linesFinal)일 때만 오류 (고정 사본: 장면 하나를 뺀다)', () => {
    const fx: StoryData = structuredClone(story);
    fx.arc!.seongdo = fx.arc!.seongdo.filter(e => e.id !== 'seongdo_fl1');
    expect(check(fx, {}).errors.some(e => e.includes('C-15'))).toBe(false);
    expect(check(fx, { linesFinal: true }).errors.some(e => e.includes('C-15'))).toBe(true);
    expect(check(story, { linesFinal: true }).errors.some(e => e.includes('C-15'))).toBe(false);
  });
  it('엔진이 읽지 않는 slot 은 오류 (다인 장면 weekend 는 읽고, daily 는 안 읽음)', () => {
    const r = broken(s => { const e = s.ensemble!.find(x => x.id === 'ens_picnic')!; e.slot = 'daily'; });
    expect(has(r, '엔진이 다인 장면에서 읽지 않는 slot daily')).toBe(true);
    expect(check(story, {}).errors.some(e => e.includes('읽지 않는 slot'))).toBe(false);
  });
  it('실제 브랜드·메뉴는 4단계 장면에서 오류', () => {
    const r = broken(s => { const n = s.ensemble!.find(x => x.id === 'ens_kube_night')!.nodes!.find(n => n.s === 'daeheon')!; n.t = '맥도날드 빅맥보다 낫다!'; });
    expect(has(r, '실제 브랜드')).toBe(true);
  });
  it('태범 정체 단서는 다른 크루가 말해도 오류', () => {
    const r = broken(s => { const n = s.ensemble!.find(x => x.id === 'ens_kube_night')!.nodes!.find(n => n.s === 'daeheon')!; n.t = '태범이 형 채널 구독했어?'; });
    expect(has(r, '태범 정체 단서')).toBe(true);
  });
  it('once·gapDays 없이 출근 전 자리에 다시 나오는 연애 길 장면은 경고', () => {
    const r = broken(s => { const e = s.arc!.daeheon.find(x => x.id === 'daeheon_dl2')!; delete (e as Record<string, unknown>).gapDays; });
    expect(r.warnings.some(w => w.includes('daeheon_dl2') && w.includes('반복 노출'))).toBe(true);
  });
  it('{name} 뒤에 조사를 고정하면 경고', () => {
    const r = broken(s => { const n = s.ensemble!.find(x => x.id === 'ens_kube_night')!.nodes!.find(n => n.s === 'daeheon')!; n.t = '{name}을 불렀어요!'; });
    expect(r.warnings.some(w => w.includes('조사를 고정'))).toBe(true);
  });
});

// ---- C-9 말씨: 누구에게 하는 말인가 (voice-guide.md 1장 표, script-format.md 4장 `to`·`onShift`) ----
type Node = Scene['nodes'][number];
/** <크루>_dl1 연애 길 조각을 주어진 노드로 바꾼 사본을 검사하고, 그 장면의 C-9 경고만 돌려준다. */
function c9(crew: string, nodes: Node[]) {
  const id = `${crew}_dl1`;
  const r = broken(s => {
    const list = s.arc![crew], i = list.findIndex(e => e.id === id);
    list[i] = { id, slot: 'daily', when: 'route=dating', loc: 'crewroom', place: '휴게실', nodes: [...nodes, { n: '검사용 자리 문장 하나.' }, { n: '검사용 자리 문장 둘.' }] };
  }, false);
  return { warns: r.warnings.filter(w => w.startsWith(`arc.${crew}.${id}[`) && /C-9|해요체/.test(w)), errors: r.errors.filter(e => e.includes(id)) };
}
const tb = (t: string, x: Partial<Node> = {}): Node => ({ s: 'taebeom', f: 'smile', t, ...x });
const dh = (t: string, x: Partial<Node> = {}): Node => ({ s: 'daeheon', f: 'smile', t, ...x });
const CHOICE = (then: Node[]): Node => ({ c: [{ t: '고른다', aff: 1, ax: { close: 1 }, then }, { t: '안 고른다', aff: 1, ax: { close: 1 }, then: [{ n: '검사용 자리 문장 셋.' }] }] });

describe('대본 검사: C-9 말씨는 듣는 사람을 보고 판정한다', () => {
  it('실제 대본에 C-9 말씨 경고가 없다', () => expect(check(story, {}).warnings.filter(w => w.includes('C-9'))).toEqual([]));
  it('태범이 주인공에게 반말하면 여전히 경고한다', () => expect(c9('taebeom', [tb('오늘 일 잘했잖아.')]).warns.length).toBe(1));
  it('태범이 "대헌아" 하고 부른 줄은 대헌에게 하는 말이라 경고하지 않는다', () => expect(c9('taebeom', [tb('대헌아, 손 치워. 기름 묻잖아.')]).warns).toEqual([]));
  it('대헌이 "형님" 하고 물은 바로 다음 태범 줄은 대헌에게 하는 대답이다', () => expect(c9('taebeom', [dh('형님, 어디 아파요?'), tb('놀릴 게 없었어.')]).warns).toEqual([]));
  it('지문이 끼면 주고받기가 끊겨 다시 주인공에게 하는 말로 본다', () => expect(c9('taebeom', [dh('형님, 어디 아파요?'), { n: '대헌이 나간다.' }, tb('놀릴 게 없었어.')]).warns.length).toBe(1));
  it('선택지(주인공의 말)가 끼면 주고받기가 끊긴다', () => expect(c9('taebeom', [dh('형님, 어디 아파요?'), CHOICE([tb('놀릴 게 없었어.')])]).warns.length).toBe(1));
  it('주인공을 부르면("신입,") 크루끼리 주고받기 중이어도 주인공에게 하는 말이다', () => expect(c9('taebeom', [dh('형님, 어디 아파요?'), tb('신입, 오늘 일 잘했잖아.')]).warns.length).toBe(1));
  it('to 로 듣는 사람을 적으면 그대로 따른다', () => {
    expect(c9('taebeom', [tb('둘이 짜고 치네. 오늘은 속아 줄게.', { to: 'daeheon' })]).warns).toEqual([]);
    expect(c9('taebeom', [tb('대헌아, 오늘은 속아 줄게.', { to: 'me' })]).warns.length).toBe(1);
  });
  it('to 에 모르는 사람을 적으면 오류', () => expect(c9('taebeom', [tb('오늘은 속아 줄게요.', { to: 'boss' })]).errors.some(e => e.includes('to 는 대사 노드에만'))).toBe(true));
  it('태범의 "~네" 끝맺음(voice-guide 2.1)은 존댓말 규칙에 걸리지 않는다', () => expect(c9('taebeom', [tb('신입이요? 그건 생각 못 했네.')]).warns).toEqual([]));
  it('대헌은 자기 연애 길에서 주인공에게 존댓말을 쓰면 경고', () => expect(c9('daeheon', [dh('오늘 같이 가요.')]).warns.length).toBe(1));
  it('줄에 onShift 를 적으면 근무 중 말이라 존댓말이 맞다', () => expect(c9('daeheon', [dh('오늘 같이 가요.', { onShift: true })]).warns).toEqual([]));
  it('대헌이 남의 연애 길에서 존댓말을 쓰면 banmal_daeheon 반말 갈래(alt)가 있어야 한다', () => {
    expect(c9('taebeom', [dh('오늘 같이 가요.')]).warns.length).toBe(1);
    expect(c9('taebeom', [dh('오늘 같이 가요.', { alt: [{ when: 'flag:banmal_daeheon', t: '오늘 같이 가자.' }] })]).warns).toEqual([]);
  });
  it('"~까지"(조사)로 끝나는 꼬리말은 반말 어미 "~지"로 치지 않는다', () => {
    expect(endsBanmal('광 나게 해 드릴게요. 형님 얼굴 비칠 때까지!')).toBe(false);
    expect(endsBanmal('그건 아니지.')).toBe(true);
  });
  it('대헌이 태범에게 반말 어미를 쓰면 경고 (형님 + 해요체)', () => {
    expect(c9('taebeom', [dh('형님, 그거 내가 할게!')]).warns.length).toBe(1);
    expect(c9('taebeom', [dh('형님, 그거 제가 할게요!')]).warns).toEqual([]);
  });
  it('민준이 성도를 부르며 하는 존댓말은 근무 밖이어도 괜찮고, 주인공에게 하는 존댓말은 경고', () => {
    expect(c9('seongdo', [{ s: 'minjun', f: 'neutral', t: '성도 씨, 그건 티 나요.' }]).warns).toEqual([]);
    expect(c9('seongdo', [{ s: 'minjun', f: 'neutral', t: '그건 티 나요.' }]).warns.length).toBe(1);
  });
});

describe('대본 검사: C-9 예외를 악용한 줄은 여전히 잡는다 (2026-12-04 독립 검증 지적)', () => {
  it('주고받기는 부른 줄 바로 다음 대답 한 줄만: 같은 사람이 또 말하면 주인공에게 하는 말이다', () => {
    expect(c9('taebeom', [dh('형님, 어디 아파요?'), tb('응. 괜찮아.'), tb('너도 오늘 고생했어.')]).warns.length).toBeGreaterThanOrEqual(1);
    expect(c9('taebeom', [dh('형님!'), tb('왜.'), dh('아니에요.'), tb('오늘 일 진짜 잘했잖아.')]).warns.some(w => w.includes('taebeom 는 주인공에게 존댓말'))).toBe(true);
  });
  it('대답 줄에 주인공 표시(너·{name}·신입)가 있으면 주인공에게 하는 말이다', () => {
    expect(c9('taebeom', [dh('형님, 어디 아파요?'), tb('너 오늘 일 잘했잖아.')]).warns.length).toBe(1);
  });
  it('대헌이 줄 가운데서 "형님이·형님한테"로 태범을 가리키면 부르는 말이 아니다', () => {
    expect(c9('daeheon', [dh('형님이 그러는데 오늘 쉬는 날이래요?')]).warns.length).toBe(1);
    expect(c9('daeheon', [dh('형님한테는 비밀이에요. 우리 둘만 알아요.')]).warns.length).toBe(1);
    expect(c9('daeheon', [dh('오늘 코스는 형님이 추천해 줬어요.')]).warns.length).toBe(1);
    expect(c9('daeheon', [dh('형님 바이크는 시트가 딱딱해요.')]).warns.length).toBe(1);
  });
  it('대헌이 줄 첫머리나 문장 끝에서 "형님" 하고 부르면 여전히 태범에게 하는 말이다', () => {
    expect(c9('daeheon', [dh('형님, 그거 제가 할게요.')]).warns).toEqual([]);
    expect(c9('daeheon', [dh('그거 제가 할게요, 형님.')]).warns).toEqual([]);
    expect(c9('daeheon', [dh('…형님 진짜 너무해요.')]).warns).toEqual([]);
  });
  it('근무 중(onShift) 줄도 주인공에게 반말이면 경고한다', () => {
    expect(c9('daeheon', [dh('야, 주문 확인해. 빨리 해.', { onShift: true })]).warns.some(w => w.includes('근무 중'))).toBe(true);
    expect(c9('daeheon', [{ s: 'minjun', f: 'neutral', t: '주문 확인해 줘. 빨리 해.', onShift: true }]).warns.some(w => w.includes('근무 중'))).toBe(true);
  });
  it('크루를 먼저 부르고 주인공을 부른 줄은 주인공 몫을 따로 본다', () => {
    expect(c9('taebeom', [tb('대헌아, 비켜. {name} 씨, 이거 먹어.')]).warns.length).toBe(1);
    expect(c9('taebeom', [tb('대헌아 저리 가 봐. 신입, 너 이리 와.')]).warns.length).toBe(1);
    expect(c9('taebeom', [tb('대헌아, 비켜. {name} 씨, 이거 드세요.')]).warns).toEqual([]);
  });
  it('줄 가운데 인용한 "대헌아"는 부르는 말이 아니다', () => {
    expect(c9('taebeom', [tb('어제 대헌아 하고 불렀더니 도망갔어.')]).warns.length).toBe(1);
  });
  it('장면에 없는 크루를 to 로 적으면 오류', () => {
    expect(c9('taebeom', [tb('오늘 일 잘했잖아.', { to: 'gwangsik' })]).errors.some(e => e.includes('장면에 없는'))).toBe(true);
    expect(c9('taebeom', [dh('형님, 왔어요?'), tb('응. 오늘 일 잘했잖아.', { to: 'daeheon' })]).errors).toEqual([]);
  });
  it('to 가 줄 안의 주인공 부르는 말과 어긋나면 오류', () => {
    expect(c9('taebeom', [dh('형님, 왔어요?'), tb('신입, 오늘 잘했잖아.', { to: 'daeheon' })]).errors.some(e => e.includes('주인공을 부르는'))).toBe(true);
  });
  it('to 를 쓴 수를 센다', () => expect(check(story).toUses).toBeGreaterThanOrEqual(0));
  it('남의 연애 길 반말 갈래는 긍정 조건 flag:banmal_<화자> 이고 반말이어야 한다', () => {
    expect(c9('taebeom', [dh('오늘 같이 가요.', { alt: [{ when: '!flag:banmal_daeheon', t: '오늘 같이 가.' }] })]).warns.length).toBe(1);
    expect(c9('taebeom', [dh('오늘 같이 가요.', { alt: [{ when: 'flag:banmal_daeheon', t: '알았어요. 오늘 같이 가.' }] })]).warns.length).toBe(1);
  });
  it('줄 끝의 따옴표 인용은 화자의 말끝으로 보지 않는다 (인용 앞 말끝은 본다)', () => {
    expect(c9('taebeom', [{ s: 'gwancheol', f: 'smile', t: '아들이 그러더라고요. "다음엔 같이 와."' }]).warns).toEqual([]);
    expect(c9('taebeom', [{ s: 'gwancheol', f: 'smile', t: '아들이 그러더라. "다음엔 같이 와요."' }]).warns.length).toBe(1);
  });
  it('근무 장면(onShift)에서 줄에 onShift:false 를 적으면 근무 밖 규칙으로 본다, 근무 장면이 아니면 오류', () => {
    expect(c9('gwangsik', [{ s: 'gwangsik', f: 'smile', t: '정태한테는 말하지 마.', onShift: false }]).errors.some(e => e.includes('onShift'))).toBe(true);
  });
  it('태범의 "~네" 예외는 주인공을 가리키는 말(너·{name}·신입)이 있으면 쓰지 않는다', () => {
    expect(c9('taebeom', [tb('너 오늘 진짜 잘했네.')]).warns.length).toBe(1);
    expect(c9('taebeom', [tb('생각 못 했네.')]).warns).toEqual([]);
  });
});

describe('문장 키 검사: 근무 중 존댓말은 대사에만 건다', () => {
  const base = () => ({ crew: story.crew, dateTypes: story.dateTypes, configKeys: Object.keys(CONFIG), weekDays: (CONFIG.weekDays as { value: number }).value, growthLines: (story as unknown as Record<string, unknown>).growth });
  const inc = () => structuredClone((story as unknown as Record<string, unknown>).incidents) as Record<string, Record<string, unknown>>;
  const jin = () => GROWTH.incidents.incidents.find(d => d.choices.some(c => c.id === 'handoff') && d.reactions.includes('handoff'))!;
  it('선택지 이름(choices.handoff.label)은 행동 서술이라 존댓말 경고를 하지 않는다', () => {
    const r = validateGrowthData(GROWTH, { ...base(), incidentLines: inc() });
    expect(r.warnings.filter(w => w.includes('.choices.') && w.includes('존댓말'))).toEqual([]);
  });
  it('넘겨받은 크루의 대사(handoff.<크루>)가 반말이면 여전히 경고한다', () => {
    const lines = inc(), d = jin(), p = Object.keys(story.crew).find(c => !story.crew[c].rider)!;
    (lines[d.id].handoff as Record<string, unknown>)[p] = '내가 할게. 비켜 봐.';
    const r = validateGrowthData(GROWTH, { ...base(), incidentLines: lines });
    expect(r.warnings.some(w => w.startsWith(`inc.${d.id}.handoff.${p}`) && w.includes('존댓말'))).toBe(true);
  });
});

describe('숙련 편의: 설명만 있고 효과가 없는 것을 잡는다', () => {
  it('코드가 구역과 id 로 읽는 편의는 통과하고, 읽지 않거나 다른 구역에서만 읽는 편의는 이름을 돌려준다', () => {
    const perks = { grill: [{ id: 'queue1' }, { id: 'lowAlert' }], drink: [{ id: 'twoCups' }] };
    const code = "const a = perk('grill', 'queue1'), b = uses('grill', 'twoCups'), lowAlert = 1;";
    expect(unreadPerks(perks, code)).toEqual(['grill.lowAlert', 'drink.twoCups']);
  });
});

describe('주말 화면의 청하는 말', () => {
  it('주말에 나오는 연애 길 장면에 ask 가 없으면 오류다 (카드에 "undefined" 가 뜨던 문제)', () => {
    const r = broken(s => { for (const list of Object.values(s.arc!)) for (const e of list) if ([e.slot].flat().includes('weekend')) delete (e as { ask?: string }).ask; }, false);
    const bad = r.errors.filter(e => e.includes('ask 없음')), all = Object.values(story.arc!).flat().filter(e => [e.slot].flat().includes('weekend'));
    expect(all.length).toBeGreaterThan(0);
    expect(bad.length).toBe(all.length);
  });
  it('실제 대본의 주말 장면에는 모두 청하는 말이 있다', () => expect(check(story, {}).errors.filter(e => e.includes('ask'))).toEqual([]));
});
