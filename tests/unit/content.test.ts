// 대본 자동 검사 (tools/content/validate.ts): 실제 대본이 통과하는지, 그리고 검사기가 어긋난 대본을 잡는지.
import { describe, expect, it } from 'vitest';
import { MAX_OPT, MAX_T, STORY_COUNT, validateStory, type StoryData } from '../../tools/content/validate';
import { STORY } from '../../src/content/index';

const story = STORY as StoryData;
/** 대본의 사본을 고쳐서 검사한다 (실제 대본은 그대로 둔다). */
function broken(edit: (s: StoryData) => void, final = true) {
  const s: StoryData = structuredClone(story);
  edit(s);
  return validateStory(s, { final });
}
const WHO = Object.keys(story.crew)[0];
// 길이 기준이 적용되는 장면 (처음 쓴 장면들은 형식만 본다): 마지막 긴 이야기
const LAST = STORY_COUNT - 1;

describe('대본 검사: 실제 대본', () => {
  const report = validateStory(story, { final: true });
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
    const r = validateStory(story, { only: WHO, final: true });
    expect(Object.keys(r.summary)).toEqual([WHO]);
    expect(r.errors).toEqual([]);
  });
});
