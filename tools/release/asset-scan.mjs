// check-assets.mjs 가 쓰는 순수 함수들. 파일·git 을 건드리지 않아서 단위 시험(tests/unit/asset-scan.test.ts)으로 확인한다.
import { createHash } from 'node:crypto';

export const MEDIA = /\.(png|jpe?g|webp|gif|avif|svg|woff2?|ttf|otf|mp3|ogg|wav|m4a|flac|mp4|webm)$/i;
/** 커밋하면 안 되는 것: 서명 키(JKS, PKCS12), 서명 설정, APK/AAB, Firebase 설정. */
export const SECRET = /(\.jks|\.keystore|\.p12|\.pfx|keystore\.properties|\.apk|\.aab|google-services\.json)$/i;

/** @param {Uint8Array} buf */
export const shaOf = (buf) => createHash('sha256').update(buf).digest('hex');

const DATA_URI = /data:((?:image|font|audio|video)\/[\w.+-]+|application\/(?:font-woff2?|x-font-\w+|octet-stream));base64,([A-Za-z0-9+/=]+)/g;

/**
 * 한 파일 빌드(html 이나 js 글자)에 base64 로 들어간 그림·글꼴·소리를 모두 꺼내 sha256 을 센다.
 * 이름은 보지 않는다: 이름은 바꿔 넣을 수 있고, 받은 그림과 이름만 같은 공개 그림도 있다.
 * @param {string} text
 * @returns {{ mime: string, bytes: number, sha256: string }[]}
 */
export function dataUriHashes(text) {
  const out = [];
  for (const m of text.matchAll(DATA_URI)) {
    const buf = Buffer.from(m[2], 'base64');
    out.push({ mime: m[1], bytes: buf.length, sha256: shaOf(buf) });
  }
  return out;
}

/**
 * 한 파일 빌드 검사. 넣어진 파일마다 받은 그림인지(privHash), 출처 목록에 있는지(provHash) 가른다.
 * @param {string} text
 * @param {Map<string, string>} privHash  sha256 -> 받은 그림 경로
 * @param {Map<string, string>} provHash  sha256 -> 출처 항목
 */
export function scanInlined(text, privHash, provHash) {
  const all = dataUriHashes(text);
  const priv = all.filter(e => privHash.has(e.sha256)).map(e => ({ ...e, path: privHash.get(e.sha256) }));
  const unknown = all.filter(e => !privHash.has(e.sha256) && !provHash.has(e.sha256));
  return { total: all.length, priv, unknown };
}

/**
 * 출처 목록의 해시 표. 받은 그림과 같은 내용은 어느 항목(예: 폴더째 적힌 assets/bg/) 밑에 있어도 출처로 치지 않는다.
 * @param {Iterable<[string, string]>} entries  [sha256, 출처 항목] 들
 * @param {Map<string, string>} privHash
 */
export function provenanceTable(entries, privHash) {
  const t = new Map();
  for (const [h, e] of entries) if (!privHash.has(h)) t.set(h, e);
  return t;
}
