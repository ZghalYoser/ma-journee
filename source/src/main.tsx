import { createRoot } from 'react-dom/client';
import '@fontsource/oooh-baby/latin-400.css';
import '@fontsource/amiri/arabic-400.css';
import './styles.css';
import { App } from './App.tsx';
import { CONFIGURED, DEMO, start } from './lib/store.ts';
try { sessionStorage.length; } catch { const m = new Map<string, string>(); Object.defineProperty(window, 'sessionStorage', { value: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } }); }
if (CONFIGURED) start();
createRoot(document.getElementById('root')!).render(<App configured={CONFIGURED} />);
if (!DEMO && 'serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => void navigator.serviceWorker.register('./sw.js'));
