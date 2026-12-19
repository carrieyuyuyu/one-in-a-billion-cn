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

hydrateKv(SAVE_STORAGE_KEYS)
  .then(() => dbg('hydrateKv resolved'))
  .catch((err) => dbg('hydrateKv err: ' + String(err)))
  .then(async () => {
    await resetLegacyStorageOnce().catch((err) => dbg('resetLegacy err: ' + String(err)));
    dbg('calling ReactDOM.render');
    const win = window as Window & { __huaxiaMounted?: boolean; __huaxiaMarkMounted?: () => void };
    if (typeof win.__huaxiaMarkMounted === 'function') win.__huaxiaMarkMounted();
    else win.__huaxiaMounted = true;
    ReactDOM.createRoot(root).render(
      <React.StrictMode>
        <App />
        {/* Vercel Web Analytics: website only, never in the offline Xiaohongshu package. */}
        {import.meta.env.MODE !== 'xhs' && <Analytics />}
      </React.StrictMode>
    );
    // 首屏渲染完成后在后台静默加载历史名人分片（不阻塞首屏）
    void ensureFamousLoaded().catch(() => undefined);
  });
