import React from 'react';
import ReactDOM from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App';
import { hydrateKv } from './engine/kv';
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
    (window as Window & { __huaxiaMounted?: boolean }).__huaxiaMounted = true;
    try { sessionStorage.removeItem('huaxia_reload_once'); } catch { /* 忽略隐私模式 */ }
    ReactDOM.createRoot(root).render(
      <React.StrictMode>
        <App />
        {/* Vercel Web Analytics: website only, never in the offline Xiaohongshu package. */}
        {import.meta.env.MODE !== 'xhs' && <Analytics />}
      </React.StrictMode>
    );
  });
