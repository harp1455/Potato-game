// 5단계(추억·대화 기록·설정) 화면의 글자. 엔진(scenes/memories.ts, scenes/backlog.ts, scenes/settings.ts)은 여기 글자를 읽기만 한다.
// 안내체("~해요", "~돼요")만 쓴다. 캐릭터의 말은 여기 두지 않는다.
import { STORY } from './story';

STORY.p5Ui = {
  memories: {
    title: '추억',
    together: '함께',
    sections: { story: '이야기', moment: '순간 장면', arc: '연애 길', inc: '사건 장면', ens: '크루끼리' },
    story: '이야기 {n}',
    date: '약속 · {type}',
    count: '{open} / {all}',
    none: '아직 본 장면이 없어요. 같이 일하고 이야기를 나누면 여기에 하나씩 남아요.',
    note: '다시 보는 동안의 선택은 저장과 관계에 남지 않아요',
    review: '출시 전 검수 모드: 안 본 장면도 모두 열려 있어요', unseen: '안 본 장면',
    noStore: '이 브라우저에서는 추억 기록이 남지 않아요',
    axes: { trust: '신뢰', close: '친밀', heart: '설렘' },
    axesNone: '게임을 이어 하면 크루와 쌓인 사이가 여기에 보여요',
    back: '뒤로',
    replay: '다시보기',
    quit: '나가기',
    replayNote: '다시보기라 고른 답은 기록에 남지 않아요',
    keys: 'PC: ←→ 크루 · ↑↓ 넘기기 · Esc 뒤로',
  },
  backlog: { title: '대화 기록', empty: '아직 나눈 대화가 없어요', picked: '고른 답', close: '닫기', button: '기록', hint: 'PC: ↑↓ · 휠로 넘기기 · Esc 닫기' },
  settings: {
    title: '설정', back: '뒤로', reset: '기본값으로', resetDone: '기본값으로 되돌렸어요',
    sound: '소리', master: '전체 음량', sfx: '효과음', bgm: '배경음', muted: '음소거',
    talk: '대화', textSize: '글자 크기', textSpeed: '대사 속도', auto: '대사 자동 넘김', autoSpeed: '자동 넘김 속도',
    music: '음악', screen: '화면', screenHaptic: '화면과 진동', calm: '흔들림·번쩍임 줄이기', contrast: '색 대비 높이기', haptics: '진동',
    sizes: { normal: '보통', large: '크게', xlarge: '아주 크게' },
    speeds: { slow: '느림', normal: '보통', fast: '빠름', instant: '즉시' },
    autos: { slow: '느리게', normal: '보통', fast: '빠르게' },
    saved: '설정은 이 기기에 남아요',
    notSaved: '이 브라우저에서는 설정이 저장되지 않아요. 켜 둔 동안에만 유지돼요',
    keys: 'PC: ↑↓ 고르기 · ←→ 바꾸기 · Esc 뒤로 · M 음소거',
  },
  title: { memories: '추억' },
  pause: { memories: '추억' },
};
