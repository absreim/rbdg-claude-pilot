import { NodePackageImporter } from 'sass';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  css: {
    preprocessorOptions: {
      scss: {
        // Enables the `pkg:` URLs that src/theme-pkg.scss uses.
        importers: [new NodePackageImporter()],
        quietDeps: true,
        silenceDeprecations: ['import'],
      },
    },
  },
});
