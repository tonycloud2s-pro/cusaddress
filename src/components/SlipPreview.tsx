import React, { useEffect, useState } from 'react';
import { renderSlipCanvas } from '../printer/slipRenderer';
import { th } from '../i18n/th';
import type { AppSettings, Customer } from '../types';

interface SlipPreviewProps {
  customer: Customer;
  settings: AppSettings;
  orderNote?: string;
  compact?: boolean;
}

export const SlipPreview: React.FC<SlipPreviewProps> = ({
  customer,
  settings,
  orderNote,
  compact = false,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({ w: 384, h: 240 });

  useEffect(() => {
    let active = true;
    renderSlipCanvas({ customer, settings, orderNote })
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
    customer.name,
    customer.address,
    customer.phone,
    customer.note,
    settings.shopName,
    settings.paperWidth,
    settings.fontScale,
    settings.printPhone,
    settings.printNote,
    orderNote,
  ]);

  return (
    <div className="flex flex-col items-center">
      <div className="w-full flex items-center justify-between text-sm text-stone-600 dark:text-stone-300 mb-2 px-1">
        <span className="font-bold">{th.slipPreview.title}</span>
        <span className="tabular-nums font-medium">
          {th.slipPreview.paperLabel(settings.paperWidth)} · {dimensions.w}×{dimensions.h} px
        </span>
      </div>

      {/* Thermal receipt paper frame */}
      <div
        className={`w-full rounded-2xl bg-stone-200/80 dark:bg-stone-950/70 p-3 sm:p-4 flex justify-center border border-stone-300/70 dark:border-stone-800 ${
          compact ? 'max-h-[400px] overflow-y-auto' : ''
        }`}
      >
        <div
          className="bg-white shadow-md rounded-sm overflow-hidden border border-stone-300"
          style={{
            width: settings.paperWidth === 80 ? 'min(100%, 380px)' : 'min(100%, 320px)',
          }}
        >
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`ตัวอย่างใบปะหน้า ${customer.name}`}
              className="w-full h-auto block"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="h-44 flex items-center justify-center text-sm text-stone-500">
              กำลังสร้างตัวอย่าง...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
