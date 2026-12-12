import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'เกิดข้อผิดพลาดในการแสดงผล',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#FAF8F5] text-stone-900">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 border border-stone-200 shadow-lg text-center space-y-4">
            <h1 className="text-xl font-extrabold text-red-600">เกิดข้อผิดพลาดในการเปิดหน้าเว็บ</h1>
            <p className="text-sm text-stone-600 break-words">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] rounded-2xl bg-orange-600 text-white font-bold text-base cursor-pointer"
            >
              โหลดหน้าใหม่อีกครั้ง
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Safely register service worker for offline capability without ever blocking app boot
try {
  if ('serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }
  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        void registration.update().catch(() => {});
      }
    },
    onRegisterError() {
      // Ignore service worker registration errors in unsupported/restricted environments
    },
  });
} catch {
  // Ignore synchronous SW registration issues
}

const rootEl = document.getElementById('root')!;
rootEl.dataset.mounted = 'true';

createRoot(rootEl).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>
);
