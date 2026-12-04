// 에셋 검사(tools/release/check-assets.mjs)의 한 파일 빌드 대조. 5단계 검증에서 나온 두 경우를 남긴다:
//  1) 받은 그림과 이름만 같은 공개 그림이 한 파일 빌드에 있으면 통과해야 한다 (예전에는 이름으로 찾아 엉뚱하게 실패했다)
//  2) 받은 그림을 다른 이름 밑에 base64 로 넣으면 잡아야 한다 (예전에는 이름이 없어서 놓쳤다)
import { describe, expect, it } from 'vitest';

import { dataUriHashes, provenanceTable, scanInlined, SECRET, shaOf } from '../../tools/release/asset-scan.mjs';

const PRIVATE_BYTES = Buffer.from('RIFF....WEBPVP8 received-art-fixture');
const PUBLIC_BYTES = Buffer.from('RIFF....WEBPVP8 public-placeholder-fixture');
const b64 = (b: Buffer) => b.toString('base64');
const privHash = new Map([[shaOf(PRIVATE_BYTES), 'bg/alley.webp']]);
const provHash = new Map([[shaOf(PUBLIC_BYTES), 'assets/bg/']]);

describe('한 파일 빌드의 base64 대조', () => {
  it('받은 그림과 이름이 같은 공개 그림은 통과한다', () => {
    const html = `{"../../assets/bg/alley.webp":"data:image/webp;base64,${b64(PUBLIC_BYTES)}"}`;
    const r = scanInlined(html, privHash, provHash);
    expect(r.total).toBe(1);
    expect(r.priv).toEqual([]);
    expect(r.unknown).toEqual([]);
  });

  it('이름 없이 다른 키 밑에 넣은 받은 그림을 해시로 잡는다', () => {
    const html = `{"../../assets/foo/a.webp":"data:image/webp;base64,${b64(PRIVATE_BYTES)}"}`;
    const r = scanInlined(html, privHash, provHash);
    expect(r.priv.map(e => e.path)).toEqual(['bg/alley.webp']);
  });

  it('출처 목록에 없는 파일은 unknown 으로 나온다', () => {
    const html = `url(data:font/woff2;base64,${b64(Buffer.from('woff2-unknown-fixture'))})`;
    const r = scanInlined(html, privHash, provHash);
    expect(r.unknown).toHaveLength(1);
    expect(r.unknown[0]!.mime).toBe('font/woff2');
  });

  it('여러 개를 모두 꺼내고 바이트 수를 센다', () => {
    const html = `a data:image/png;base64,${b64(PUBLIC_BYTES)} b data:audio/ogg;base64,${b64(PRIVATE_BYTES)}`;
    const all = dataUriHashes(html);
    expect(all.map(e => e.bytes)).toEqual([PUBLIC_BYTES.length, PRIVATE_BYTES.length]);
  });
});

describe('출처 목록 표', () => {
  it('폴더째 적힌 항목 밑에 있는 받은 그림 사본은 출처로 치지 않는다', () => {
    const t = provenanceTable([[shaOf(PRIVATE_BYTES), 'assets/bg/'], [shaOf(PUBLIC_BYTES), 'assets/bg/']], privHash);
    expect(t.has(shaOf(PRIVATE_BYTES))).toBe(false);
    expect(t.get(shaOf(PUBLIC_BYTES))).toBe('assets/bg/');
  });
});

describe('커밋하면 안 되는 파일', () => {
  it.each(['android/app/upload.p12', 'x/key.PFX', 'release.jks', 'a.keystore', 'android/keystore.properties', 'out/app.aab', 'app.apk'])('%s', p => {
    expect(SECRET.test(p)).toBe(true);
  });
  it('보통 파일은 아니다', () => {
    expect(SECRET.test('src/main.ts')).toBe(false);
  });
});
