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
        className={`btn-3d-secondary inline-flex items-center justify-center gap-2.5 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold cursor-pointer ${
          compact
            ? 'min-h-[52px] px-4 text-[22px] whitespace-nowrap shrink-0'
            : 'min-h-[76px] px-5 py-3 text-[28px] sm:text-[32px] w-full text-center leading-snug'
        }`}
      >
        <Download className="w-7 h-7 text-orange-600 dark:text-orange-400 shrink-0" />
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
          className={`btn-3d-secondary inline-flex items-center justify-center gap-2.5 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold cursor-pointer ${
            compact
              ? 'min-h-[52px] px-4 text-[22px] whitespace-nowrap shrink-0'
              : 'min-h-[76px] px-5 py-3 text-[28px] sm:text-[32px] w-full text-center leading-snug'
          }`}
        >
          <Smartphone className="w-7 h-7 text-orange-600 dark:text-orange-400 shrink-0" />
          <span>{th.pwa.iosBtn}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-4">
            <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-stone-900 p-5 sm:p-6 surface-3d border border-stone-200 dark:border-stone-800">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[32px] sm:text-[36px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
                  {th.pwa.iosTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[54px] min-w-[54px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer shrink-0"
                  aria-label={th.pwa.close}
                >
                  <X className="w-8 h-8" />
                </button>
              </div>
              <div className="mt-4 space-y-3 text-[24px] sm:text-[28px] text-stone-700 dark:text-stone-300 leading-relaxed font-medium">
                <p>{th.pwa.iosStep1}</p>
                <p>{th.pwa.iosStep2}</p>
                <p>{th.pwa.iosStep3}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-3d-primary mt-6 w-full min-h-[74px] rounded-2xl text-white font-extrabold text-[28px] sm:text-[32px] cursor-pointer"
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
    <div className="bg-stone-900 dark:bg-stone-800 text-amber-300 px-4 py-3 text-[22px] sm:text-[26px] font-extrabold flex items-center justify-center gap-2.5 border-b border-stone-700 text-center leading-snug">
      <WifiOff className="w-7 h-7 shrink-0" />
      <span>{th.pwa.offlineBanner}</span>
    </div>
  );
};
