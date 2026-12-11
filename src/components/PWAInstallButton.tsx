import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { th } from '../i18n/th';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`btn-3d-secondary inline-flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'min-h-[40px] px-3 text-xs' : 'min-h-[48px] px-4 py-2.5 text-sm w-full'
        }`}
      >
        <Download className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
        <span>{th.pwa.installBtn}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`btn-3d-secondary inline-flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'min-h-[40px] px-3 text-xs' : 'min-h-[48px] px-4 py-2.5 text-sm w-full'
          }`}
        >
          <Smartphone className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
          <span>{th.pwa.iosBtn}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-3xl bg-white dark:bg-stone-900 p-6 surface-3d border border-stone-200 dark:border-stone-800">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                  {th.pwa.iosTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                  aria-label={th.pwa.close}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="mt-4 space-y-3 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                <p>{th.pwa.iosStep1}</p>
                <p>{th.pwa.iosStep2}</p>
                <p>{th.pwa.iosStep3}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-3d-primary mt-6 w-full min-h-[48px] rounded-2xl text-white font-bold text-base cursor-pointer"
              >
                {th.pwa.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="bg-stone-900 dark:bg-stone-800 text-amber-300 px-4 py-1.5 text-xs font-medium flex items-center justify-center gap-2 border-b border-stone-700">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{th.pwa.offlineBanner}</span>
    </div>
  );
};
