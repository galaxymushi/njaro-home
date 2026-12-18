import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { handleGoogleRedirect } from './lib/googleAuth'
import { installSupabaseApi } from './lib/realApi'

installSupabaseApi();

// Remove any data left behind by the old demo mode.
try {
  localStorage.removeItem('njaro-home-demo-session-v1');
  localStorage.removeItem('njaro-home-demo-db-v1');
} catch { /* ignore */ }

handleGoogleRedirect();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
