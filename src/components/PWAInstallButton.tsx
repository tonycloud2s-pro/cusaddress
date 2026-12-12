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
            ? 'min-h-[64px] px-4 text-[30px] whitespace-nowrap shrink-0'
            : 'min-h-[92px] px-5 py-3 text-[40px] sm:text-[46px] w-full text-center leading-snug'
        }`}
      >
        <Download className="w-8 h-8 text-orange-600 dark:text-orange-400 shrink-0" />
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
              ? 'min-h-[64px] px-4 text-[30px] whitespace-nowrap shrink-0'
              : 'min-h-[92px] px-5 py-3 text-[40px] sm:text-[46px] w-full text-center leading-snug'
          }`}
        >
          <Smartphone className="w-8 h-8 text-orange-600 dark:text-orange-400 shrink-0" />
          <span>{th.pwa.iosBtn}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-4">
            <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-stone-900 p-5 sm:p-6 surface-3d border border-stone-200 dark:border-stone-800">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[46px] sm:text-[54px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
                  {th.pwa.iosTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[68px] min-w-[68px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer shrink-0"
                  aria-label={th.pwa.close}
                >
                  <X className="w-10 h-10" />
                </button>
              </div>
              <div className="mt-4 space-y-3 text-[34px] sm:text-[38px] text-stone-700 dark:text-stone-300 leading-snug font-medium">
                <p>{th.pwa.iosStep1}</p>
                <p>{th.pwa.iosStep2}</p>
                <p>{th.pwa.iosStep3}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-3d-primary mt-6 w-full min-h-[92px] rounded-2xl text-white font-extrabold text-[42px] sm:text-[46px] cursor-pointer"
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
    <div className="bg-stone-900 dark:bg-stone-800 text-amber-300 px-4 py-3.5 text-[34px] sm:text-[38px] font-extrabold flex items-center justify-center gap-3 border-b border-stone-700 text-center leading-snug">
      <WifiOff className="w-9 h-9 shrink-0" />
      <span>{th.pwa.offlineBanner}</span>
    </div>
  );
};
