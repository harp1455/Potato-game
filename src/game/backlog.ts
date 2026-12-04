// 대화 기록(백로그)의 순수 버퍼: 최근 대사를 정해진 줄 수까지만 들고 있다. 저장하지 않는다 (켜 둔 동안만, 메모리 상한 cap).
// 게임 상태(G.state) 밖에 둔다: 재생 지문과 무관하다. 줄마다 객체 하나를 만들고, 상한을 넘으면 가장 오래된 줄부터 버린다.

/** 기록 한 줄. line 대사 · narr 지문 · pick 고른 선택지 · scene 장면 경계(장소 이름). */
export interface LogLine {
  kind: 'line' | 'narr' | 'pick' | 'scene';
  /** 말한 크루 id (대사만). */
  who: string | null;
  text: string;
}

/**
 * 기록 버퍼를 만든다. cap 은 들고 있을 줄 수의 상한 (1 이상).
 * 예: const b = createBacklog(200); b.push({ kind: 'line', who: 'seongdo', text: '안녕' }); b.lines().length === 1.
 */
export function createBacklog(cap: number) {
  const max = Math.max(1, Math.floor(cap));
  let buf: LogLine[] = [], ver = 0;
  /** 한 줄을 더한다. 빈 글은 넣지 않는다. 같은 장면 경계가 연달아 오면 하나로 둔다. */
  function push(l: LogLine): void {
    if (!l || typeof l.text !== 'string' || !l.text) return;
    const last = buf[buf.length - 1];
    if (l.kind === 'scene' && last && last.kind === 'scene') buf[buf.length - 1] = l;
    else buf.push(l);
    if (buf.length > max) buf = buf.slice(buf.length - max);
    ver++;
  }
  /** 지금 들고 있는 줄 (오래된 것부터). 돌려준 배열은 고치지 않는다. */
  function lines(): readonly LogLine[] { return buf; }
  /** 비운다 (새 판, 시작 화면으로 돌아갔을 때). */
  function clear(): void { if (buf.length) { buf = []; ver++; } }
  /** 바뀔 때마다 오르는 수: 화면이 줄 배치를 다시 할지 정하는 데 쓴다. */
  function version(): number { return ver; }
  return { push, lines, clear, version, cap: max };
}
/** createBacklog 가 만드는 버퍼. */
export type Backlog = ReturnType<typeof createBacklog>;
