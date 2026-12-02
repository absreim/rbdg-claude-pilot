import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  server: { port: 5173 },
  css: {
    preprocessorOptions: {
      // Bootstrap 5.3 has to be loaded with @import; its own deprecations aren't ours.
      scss: { quietDeps: true, silenceDeprecations: ['import'] },
    },
  },
});
