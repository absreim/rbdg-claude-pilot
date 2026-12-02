import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Library build: ESM-only, React/Bootstrap left external. The stylesheet is not
// imported from JS (that breaks SSR/RSC and leaks into .d.ts); `npm run build`
// copies it to dist/styles.css and consumers import it next to Bootstrap's CSS.
export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: () => 'index.js',
    },
    sourcemap: true,
    minify: false,
    emptyOutDir: true,
    rolldownOptions: {
      external: [/^react($|\/)/, /^react-dom($|\/)/, /^bootstrap($|\/)/],
      output: {
        // Required by React Server Components frameworks (Next.js App Router):
        // the grid uses hooks, so every import of it must be a client boundary.
        banner: "'use client';",
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.{ts,tsx}'],
    css: false,
  },
});
