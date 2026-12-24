// 대사 치환의 순수 부분: {name}(+조사), {partner}(+조사 이·가·을·를·과·와·은·는), {weeks}(지금 몇 주째), {weeksDone}(다 채운 주 수). 게임 쪽 연결은 narrative/text.ts.
/** 받침이 있으면 a, 없으면 b 를 붙인다. */
function josa(word: string, a: string, b: string): string { const c = word.charCodeAt(word.length - 1) - 0xAC00; return word + (c >= 0 && c < 11172 && c % 28 ? a : b); }
const PAIRS: Record<string, [string, string]> = { 이: ['이', '가'], 가: ['이', '가'], 을: ['을', '를'], 를: ['을', '를'], 과: ['과', '와'], 와: ['과', '와'], 은: ['은', '는'], 는: ['은', '는'] };

/** 크루 이름을 채운다: {name}(+조사)만. 화면 글자(결과 줄, 안내)에 쓴다. */
export function josaTo(s: string, name: string): string { return s.replace(/\{name(이|가|을|를|과|와|은|는)?\}/g, (_m, j: string | undefined) => (j ? josa(name, PAIRS[j][0], PAIRS[j][1]) : name)); }

/**
 * 순수 치환. {name을} 처럼 조사를 붙여 쓰면 이름의 받침에 맞춘다. partner 가 null 이면 {partner…} 는 빈 칸 없이 '그 사람' 으로 둔다 (검사기 C-11 이 조건을 요구하므로 실제로는 나오지 않는다).
 * @param weeks 사귄 지 몇 주째인가 (1 부터): "3주째", "3주 차" 처럼 쓴다.
 * @param weeksDone 다 채운 주 수: "3주", "3주 축하해" 처럼 쓴다. 안 주면 weeks − 1 (적어도 1).
 */
export function fillWith(s: string, name: string, partner: string | null, weeks: number, weeksDone = Math.max(1, weeks - 1)): string {
  return s.replace(/\{name(이|가|을|를|과|와|은|는)?\}/g, (_m, j: string | undefined) => (j ? josa(name, PAIRS[j][0], PAIRS[j][1]) : name))
    .replace(/\{partner(이|가|을|를|과|와|은|는)?\}/g, (_m, j: string | undefined) => { const w = partner || '그 사람'; return j ? josa(w, PAIRS[j][0], PAIRS[j][1]) : w; })
    .replace(/\{weeks\}/g, String(weeks)).replace(/\{weeksDone\}/g, String(weeksDone));
}

