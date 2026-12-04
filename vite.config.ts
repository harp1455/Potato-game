// npm run build        -> dist/: the folder build, for shipping (itch.io, a website)
// npm run build:single -> dist-single/index.html: one file with everything
//                         inlined, which every check opens from disk
// npm run build:public -> dist-public/: the folder build without assets-private/
//                         (the received art). GB_PUBLIC=1 does the same to any
//                         build; with build:single it writes dist-public-single/.
// Vitest reads the test block; Playwright has its own config.
import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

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
      if (!id.replace(/\\/g, '/').endsWith('/src/assets/art.ts')) return null;
      const n = (code.match(GLOB) || []).length;
      if (n !== 2) this.error(`src/assets/art.ts: expected 2 "__GB_PRIVATE__ ? import.meta.glob(...)" calls, found ${n}`);
      return { code: code.replace(GLOB, '__GB_PRIVATE__ ? ({})'), map: null };
    },
    load(id) {
      if (id.replace(/\\/g, '/').includes('/assets-private/')) this.error(`public build must not load ${id}`);
      return null;
    },
  };
}

export default defineConfig(({ mode }) => {
  const isPublic = mode === 'public' || process.env.GB_PUBLIC === '1';
  return {
  // src/assets/art.ts reads assets-private/ only where this is true: false turns
  // its import.meta.glob calls into dead code, so no received art is bundled.
  define: { __GB_PRIVATE__: JSON.stringify(!isPublic) },
  // Relative paths, so the build works from any folder, itch.io included.
  base: './',
  // Assets are imported in the code (new URL('../assets/x.png', import.meta.url)),
  // so Vite hashes them and the single file inlines them. A public folder would
  // not be inlined, so there is none.
  publicDir: false,
  plugins: [...(isPublic ? [dropPrivateArt()] : []), ...(mode === 'single' ? [viteSingleFile()] : [])],
  // The game's page only: other pages in the project (one-shots in prototypes/)
  // are not scanned for packages.
  optimizeDeps: { entries: ['index.html'] },
  build: {
    outDir: mode === 'single' ? (isPublic ? 'dist-public-single' : 'dist-single') : isPublic ? 'dist-public' : 'dist',
    emptyOutDir: true,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
  };
});
