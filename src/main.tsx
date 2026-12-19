import React from 'react';
import ReactDOM from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App';
import { hydrateKv } from './engine/kv';
import { SAVE_STORAGE_KEYS, resetLegacyStorageOnce } from './engine/storage';
import './styles/theme.css';

const root = document.getElementById('root')!;

hydrateKv(SAVE_STORAGE_KEYS)
  .catch(() => undefined)
  .then(async () => {
    await resetLegacyStorageOnce().catch(() => undefined);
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
