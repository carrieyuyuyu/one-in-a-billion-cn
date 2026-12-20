import React from 'react';
import ReactDOM from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App';
import { hydrateKv } from './engine/kv';
import { ensureFamousLoaded } from './engine/famousLoader';
import { SAVE_STORAGE_KEYS, resetLegacyStorageOnce } from './engine/storage';
import './styles/theme.css';

const root = document.getElementById('root')!;
const dbg = (msg: string) => {
  const fn = (window as Window & { __huaxiaDebugLog?: (m: string) => void }).__huaxiaDebugLog;
  if (typeof fn === 'function') fn(msg);
};
dbg('main.tsx module executed');

// 国内访问 Vercel 统计接口单次请求常需 18~23 秒，会挤占名人分片等资源的带宽，按大陆时区跳过。
const MAINLAND_TIMEZONES = ['Asia/Shanghai', 'Asia/Chongqing', 'Asia/Chungking', 'Asia/Harbin', 'Asia/Urumqi', 'Asia/Kashgar', 'PRC'];
const isMainlandVisitor = (() => {
  try {
    return MAINLAND_TIMEZONES.includes(Intl.DateTimeFormat().resolvedOptions().timeZone);
  } catch {
    return false;
  }
})();
const enableAnalytics = import.meta.env.MODE !== 'xhs' && !isMainlandVisitor;
dbg('analytics: ' + (enableAnalytics ? 'on' : 'off'));

// 网站构建里 CSS 以非阻塞方式加载（vite.config.ts 的 nonBlockingCss），渲染游戏前须等它就绪，避免无样式闪烁。
// 开发模式与小红书离线包没有 #app-css，直接放行。
const waitForAppCss = () =>
  new Promise<void>((resolve) => {
    const win = window as Window & { __huaxiaCssReady?: boolean };
    if (!document.getElementById('app-css') || win.__huaxiaCssReady) return resolve();
    dbg('waiting for css');
    document.addEventListener('huaxia-css', () => resolve(), { once: true });
  });

const hydrated = hydrateKv(SAVE_STORAGE_KEYS)
  .then(() => dbg('hydrateKv resolved'))
  .catch((err) => dbg('hydrateKv err: ' + String(err)));

Promise.all([hydrated, waitForAppCss()])
  .then(async () => {
    await resetLegacyStorageOnce().catch((err) => dbg('resetLegacy err: ' + String(err)));
    dbg('calling ReactDOM.render');
    const win = window as Window & { __huaxiaMounted?: boolean; __huaxiaMarkMounted?: () => void };
    if (typeof win.__huaxiaMarkMounted === 'function') win.__huaxiaMarkMounted();
    else win.__huaxiaMounted = true;
    ReactDOM.createRoot(root).render(
      <React.StrictMode>
        <App />
        {/* Vercel Web Analytics: website only, never in the offline Xiaohongshu package or for mainland visitors. */}
        {enableAnalytics && <Analytics />}
      </React.StrictMode>
    );
    // 首屏渲染完成后在后台静默加载历史名人分片（不阻塞首屏）
    void ensureFamousLoaded().catch(() => undefined);
  });
