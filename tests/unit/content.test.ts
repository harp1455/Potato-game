// 대본 자동 검사 (tools/content/validate.ts): 실제 대본이 통과하는지, 그리고 검사기가 어긋난 대본을 잡는지.
import { describe, expect, it } from 'vitest';
import { MAX_OPT, MAX_T, STORY_COUNT, engineFlags, validateStory, type StoryData } from '../../tools/content/validate';
import { STORY } from '../../src/content/index';
import { BONDS, GROWTH } from '../../src/game/data';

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
    expect(draft.errors).toEqual([]);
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
