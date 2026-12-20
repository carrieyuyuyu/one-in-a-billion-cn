import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// 国内直连 Vercel 时 CSS 可能要 5~25 秒，普通 <link rel="stylesheet"> 会让浏览器在此期间整屏不绘制（暗色模式即黑屏）。
// 改为高优先级 preload + 加载后切换为样式表：首屏加载提示只靠 index.html 内联样式即可立刻显示，
// main.tsx 会等 CSS 就绪（huaxia-css 事件）后再渲染游戏，避免无样式闪烁。
function nonBlockingCss(): Plugin {
  return {
    name: 'huaxia-non-blocking-css',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const re = /<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+\.css)">/g;
        const matches = html.match(re) || [];
        if (matches.length !== 1) throw new Error(`nonBlockingCss: expected 1 stylesheet link, found ${matches.length}`);
        return html.replace(
          re,
          `<link rel="preload" as="style" crossorigin href="$1" id="app-css" onload="window.__huaxiaCssLoaded(this)" onerror="window.__huaxiaCssFailed(this)">`
        );
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), nonBlockingCss()],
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
