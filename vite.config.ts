import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            return 'vendor';
          }
          if (id.includes('/src/data/famous.ts')) {
            return 'famous-core';
          }
          if (id.includes('/src/data/famousChunk2') || id.includes('/src/data/famousExtraAncient.ts') || id.includes('/src/data/famousExtraWeiTang') || id.includes('/src/data/famousExtraSongYuan') || id.includes('/src/data/famousExtraMing') || id.includes('/src/data/famousExtraQing') || id.includes('/src/data/famousExtraModern') || id.includes('/src/data/famousExtra800')) {
            return 'famous-c2';
          }
          if (id.includes('/src/data/famousChunk3') || id.includes('/src/data/famousExtra822') || id.includes('/src/data/famousExtra900') || id.includes('/src/data/famousExtraAncientRepl') || id.includes('/src/data/famousExtra950') || id.includes('/src/data/famousExtra1000') || id.includes('/src/data/famousExtra1040')) {
            return 'famous-c3';
          }
          if (id.includes('/src/data/famousChunk4') || id.includes('/src/data/famousExtraEmperors') || id.includes('/src/data/famousExtraAncient2')) {
            return 'famous-c4';
          }
        },
      },
    },
  },
});
