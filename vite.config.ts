import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // The Three.js scene is a lazily loaded chunk (~600 kB minified, ~152 kB gzip).
    chunkSizeWarningLimit: 650,
  },
});
