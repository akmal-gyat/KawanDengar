import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

if (import.meta.env.PROD && window.isSecureContext && 'serviceWorker' in navigator) {
  const scope = new URL(import.meta.env.BASE_URL, window.location.href);
  void navigator.serviceWorker.register(new URL('sw.js', scope), { scope: scope.href }).catch(() => {
    // Embedded or restricted context may block SW; app still works normally.
  });
}