import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

export default defineConfig(async ({ mode }) => {
  const xhs = mode === 'xhs';
  // Local-only compatibility files may be absent in a fresh website checkout.
  // Resolve at runtime so Vite does not bundle this optional script into its config.
  const xhsCssPlugins = xhs
    ? [(await import(new URL('./scripts/xhs-css-compat.mjs', import.meta.url).href)).default()]
    : [];
  return {
    base: xhs ? './' : '/',
    publicDir: xhs ? false : 'public',
    // Vite library mode preserves process.env by default. This package runs in
    // a browser container, so React's environment switch must be compiled away.
    define: xhs ? {
      'process.env.NODE_ENV': JSON.stringify('production'),
      // Small original recordings are decoded from memory by Web Audio. This
      // needs neither fetch nor media URLs, and keeps the upload type whitelist.
      '__XHS_VOICE_BASE64__': JSON.stringify(Object.fromEntries(
        ['ssr', 'ur', 'foil'].map((key) => [key, readFileSync(new URL(`./public/audio/voice-${key}.mp3`, import.meta.url)).toString('base64')])
      ))
    } : undefined,
    css: xhs ? { postcss: { plugins: xhsCssPlugins } } : undefined,
    plugins: [react(), ...(xhs ? [{
      name: 'xhs-offline-entry',
      generateBundle() {
        // Reuse the actual cover's static intro instead of designing a new one.
        const stage = readFileSync(new URL('./src/components/PackStage.tsx', import.meta.url), 'utf8');
        const intro = stage.match(/<div className="intro">[\s\S]*?<\/div>/)?.[0].replace('{levelBar}', '');
        if (!intro || /[{}]/.test(intro)) throw new Error('Update the xhs static intro to match PackStage');
        const startup = `<div class="app-shell"><main id="homeView" aria-busy="true">${intro.replace(/className=/g, 'class=')}<p id="startup-status" class="intro-sub" role="status">正在加载…若长时间未就绪，请退出后重新打开。</p></main></div>`;
        const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
          // Browser sharing metadata and icons are not used by the offline container.
          .replace(/\s*<!-- web-sharing:start -->[\s\S]*?<!-- web-sharing:end -->/, '')
          .replace(/\s*<link[^>]+href="https:\/\/fonts\.[^>]+>/g, '')
          .replace('user-scalable=no', 'user-scalable=no, viewport-fit=cover')
          .replace('<div id="root"></div>', `<div id="root">${startup}</div>`)
          .replace('</head>', '  <link rel="stylesheet" href="./style.css" />\n</head>')
          .replace(/<script type="module"[^>]+><\/script>/,
            '<script defer src="./bootstrap.js"></script>\n  <script defer src="./app.js"></script>');
        this.emitFile({ type: 'asset', fileName: 'index.html', source: html });
        this.emitFile({ type: 'asset', fileName: 'bootstrap.js', source: readFileSync(new URL('./scripts/xhs-bootstrap.js', import.meta.url), 'utf8') });
      }
    }] : [])],
    build: xhs ? {
      outDir: 'dist-xhs',
      target: ['es2017', 'chrome61'],
      cssTarget: 'chrome61',
      sourcemap: false,
      lib: { entry: 'src/main-xhs.tsx', name: 'HuaxiaMiniTool', formats: ['iife'], fileName: () => 'app.js' },
      rollupOptions: { output: { assetFileNames: '[name][extname]' } }
    } : undefined
  };
});
