import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Silence benign Vite HMR / WebSocket connection errors in remote preview environments
if (typeof window !== 'undefined') {
  const isWebsocketError = (msg: string | null | undefined) => {
    if (!msg) return false;
    const lower = msg.toLowerCase();
    return lower.includes('websocket') || lower.includes('closed without opened') || lower.includes('vite');
  };

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const errorMsg = reason ? (reason.message || String(reason)) : '';
    if (isWebsocketError(errorMsg)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });

  window.addEventListener('error', (event) => {
    const message = event.message;
    const errorMsg = event.error ? (event.error.message || String(event.error)) : '';
    if (isWebsocketError(message) || isWebsocketError(errorMsg)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

