import React, { useEffect, useState } from 'react';
import { renderGrabOrderSlipCanvas, renderSlipCanvas } from '../printer/slipRenderer';
import { th } from '../i18n/th';
import type { AppSettings, Customer } from '../types';

interface SlipPreviewProps {
  customer?: Customer | null;
  grabOrderCode?: string;
  settings: AppSettings;
  orderNote?: string;
  compact?: boolean;
}

export const SlipPreview: React.FC<SlipPreviewProps> = ({
  customer,
  grabOrderCode,
  settings,
  orderNote,
  compact = false,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({ w: 384, h: 240 });

  useEffect(() => {
    let active = true;
    const renderPromise = grabOrderCode
      ? renderGrabOrderSlipCanvas(grabOrderCode, settings)
      : customer
        ? renderSlipCanvas({ customer, settings, orderNote })
        : null;

    if (!renderPromise) return;

    renderPromise
      .then((canvas) => {
        if (!active) return;
        setDimensions({ w: canvas.width, h: canvas.height });
        setDataUrl(canvas.toDataURL('image/png'));
      })
      .catch(() => {
        // Keep previous preview on transient error
      });

    return () => {
      active = false;
    };
  }, [
    grabOrderCode,
    customer?.houseNumber,
    customer?.villageName,
    customer?.name,
    customer?.address,
    customer?.phone,
    customer?.note,
    settings.shopName,
    settings.paperWidth,
    settings.fontScale,
    settings.printPhone,
    settings.printNote,
    orderNote,
  ]);

  const previewLabel = grabOrderCode || customer?.name || th.slipPreview.noShopName;

  return (
    <div className="flex flex-col items-center">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[34px] sm:text-[40px] text-stone-700 dark:text-stone-200 mb-3 px-1 leading-snug">
        <span className="font-extrabold">{th.slipPreview.title}</span>
        <span className="tabular-nums font-bold">
          {th.slipPreview.paperLabel(settings.paperWidth)} · {dimensions.w}×{dimensions.h} px
        </span>
      </div>

      {/* Thermal receipt paper frame */}
      <div
        className={`w-full rounded-2xl bg-stone-200/80 dark:bg-stone-950/70 p-3 sm:p-4 flex justify-center border border-stone-300/70 dark:border-stone-800 ${
          compact ? 'max-h-[480px] overflow-y-auto' : ''
        }`}
      >
        <div
          className="bg-white shadow-md rounded-sm overflow-hidden border border-stone-300"
          style={{
            width: settings.paperWidth === 80 ? 'min(100%, 420px)' : 'min(100%, 360px)',
          }}
        >
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`ตัวอย่างใบปะหน้า ${previewLabel}`}
              className="w-full h-auto block"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="h-48 flex items-center justify-center text-[36px] font-bold text-stone-500">
              กำลังสร้างตัวอย่าง...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
