// 본문 글꼴(런드리고딕)의 등록. 런드리고딕은 라이선스가 글꼴 파일의 수정·재배포를 막으므로 저장소에 두지 않고
// assets-private/fonts/ 에 배포처의 웹폰트 파일(.woff) 그대로 둔다 (docs/assets/ASSET-POLICY.md).
// 공개 빌드(__GB_PRIVATE__ false)이거나 파일이 없으면 아무것도 등록하지 않고, 본문은 env.ts 의 FONT 에 있는 기기 글꼴로 그린다.
const files = __GB_PRIVATE__ ? import.meta.glob('../../assets-private/fonts/*.woff', { eager: true, query: '?url', import: 'default' }) as Record<string, string> : {};

/** 'GB Body' 의 두 굵기: Regular 는 100~600, Bold 는 700~900 에 맞는다 (보통 500, 굵게 800 으로 부른다). */
const FACES: { file: string; weight: string }[] = [
  { file: 'LaundryGothic-Regular.woff', weight: '100 600' },
  { file: 'LaundryGothic-Bold.woff', weight: '700 900' },
];

/**
 * 받은 본문 글꼴을 document.fonts 에 올린다. 캔버스와 이름 입력 칸이 같이 쓴다.
 * @returns 올린 글꼴의 load() 약속들 (불러오는 중 막대가 기다린다). 올린 것이 없으면 빈 배열.
 */
export function registerBodyFont(): Promise<unknown>[] {
  if (typeof FontFace !== 'function' || !document.fonts) return [];
  const out: Promise<unknown>[] = [];
  for (const f of FACES) {
    const url = files['../../assets-private/fonts/' + f.file];
    if (!url) continue;
    const face = new FontFace('GB Body', `url(${url}) format('woff')`, { weight: f.weight, display: 'swap' });
    document.fonts.add(face);
    out.push(face.load());
  }
  return out;
}
