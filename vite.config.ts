// npm run build        -> dist/: the folder build, for shipping (itch.io, a website)
// npm run build:single -> dist-single/index.html: one file with everything
//                         inlined, which every check opens from disk
// npm run build:release -> dist-release/: the store build. __GB_RELEASE__ is true, so
//                         window.game, window.__gb, ?debug ?manual ?seed ?scene and the
//                         injected clock/audio are dropped as dead code; tools/release/
//                         check-release.mjs proves it on the bundle.
// npm run build:public -> dist-public/: the folder build without assets-private/
//                         (the received art). GB_PUBLIC=1 does the same to any
//                         build; with build:single it writes dist-public-single/.
// Vitest reads the test block; Playwright has its own config.
import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'node:fs';

import type { Plugin } from 'vite';

// The public build: a constant alone is not enough, because Vite expands
// import.meta.glob and emits the files it matches before dead code is dropped.
// So the glob calls behind __GB_PRIVATE__ are cut out of the source first, and
// the build stops if anything under assets-private/ is loaded all the same.
function dropPrivateArt(): Plugin {
  const GLOB = /__GB_PRIVATE__ \? import\.meta\.glob\([^\n]*?\}\s*\)/g;
  return {
    name: 'gb-drop-private-art',
    enforce: 'pre',
    transform(code, id) {
      // art.ts: 받은 그림 (목록과 파일), fonts.ts: 받은 본문 글꼴 (src/assets/fonts.ts)
      const f = id.replace(/\\/g, '/'), want = f.endsWith('/src/assets/art.ts') ? 2 : f.endsWith('/src/assets/fonts.ts') ? 1 : 0;
      if (!want) return null;
      const n = (code.match(GLOB) || []).length;
      if (n !== want) this.error(`${f}: expected ${want} "__GB_PRIVATE__ ? import.meta.glob(...)" calls, found ${n}`);
      return { code: code.replace(GLOB, '__GB_PRIVATE__ ? ({})'), map: null };
    },
    load(id) {
      if (id.replace(/\\/g, '/').includes('/assets-private/')) this.error(`public build must not load ${id}`);
      return null;
    },
  };
}

// The store build: address options are for checks only. Every params.get('x') / params.has('x')
// under src/ becomes null / false before bundling, so the branches behind them (?manual, ?seed,
// ?scene, ?debug, ...) are dropped as dead code, whichever file they sit in.
function dropAddressOptions(): Plugin {
  const GET = /\bparams\.get\(\s*(['"`])[\w-]+\1\s*\)/g, HAS = /\bparams\.has\(\s*(['"`])[\w-]+\1\s*\)/g;
  return {
    name: 'gb-drop-address-options',
    enforce: 'pre',
    transform(code, id) {
      const f = id.replace(/\\/g, '/');
      if (!f.includes('/src/') || !/\.ts$/.test(f) || !/\bparams\.(get|has)\(/.test(code)) return null;
      return { code: code.replace(GET, '(null as string | null)').replace(HAS, 'false'), map: null };
    },
  };
}

export default defineConfig(({ mode }) => {
  const isPublic = mode === 'public' || process.env.GB_PUBLIC === '1';
  // The store build (vite build --mode release): no test hooks in the bundle.
  const isRelease = mode === 'release';
  const version = (JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }).version;
  return {
  // src/assets/art.ts and src/assets/fonts.ts read assets-private/ only where this is true: false turns
  // its import.meta.glob calls into dead code, so no received art is bundled.
  define: { __GB_PRIVATE__: JSON.stringify(!isPublic), __GB_RELEASE__: JSON.stringify(isRelease), __GB_VERSION__: JSON.stringify(version) },
  // Relative paths, so the build works from any folder, itch.io included.
  base: './',
  // Assets are imported in the code (new URL('../assets/x.png', import.meta.url)),
  // so Vite hashes them and the single file inlines them. A public folder would
  // not be inlined, so there is none.
  publicDir: false,
  plugins: [...(isPublic ? [dropPrivateArt()] : []), ...(isRelease ? [dropAddressOptions()] : []), ...(mode === 'single' ? [viteSingleFile()] : [])],
  // The game's page only: other pages in the project (one-shots in prototypes/)
  // are not scanned for packages.
  optimizeDeps: { entries: ['index.html'] },
  build: {
    outDir: mode === 'single' ? (isPublic ? 'dist-public-single' : 'dist-single') : isPublic ? 'dist-public' : isRelease ? 'dist-release' : 'dist',
    emptyOutDir: true,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
  };
});
