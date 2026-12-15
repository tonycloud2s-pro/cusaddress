import React, { useEffect, useRef } from 'react';
import { Printer, X } from 'lucide-react';
import { th } from '../i18n/th';

interface GrabFoodOrderPanelProps {
  orderInput: string;
  isActiveTarget: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  isPrinting: boolean;
  lastPrintedCode: string | null;
  onOrderInputChange: (next: string) => void;
  onSelectTarget: () => void;
  onPrintOrder: (orderCode: string) => void;
  onInputFocusChange?: (focused: boolean) => void;
}

export const GrabFoodOrderPanel: React.FC<GrabFoodOrderPanelProps> = ({
  orderInput,
  isActiveTarget,
  inputRef,
  isPrinting,
  lastPrintedCode,
  onOrderInputChange,
  onSelectTarget,
  onPrintOrder,
  onInputFocusChange,
}) => {
  const blurTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (blurTimerRef.current) {
        window.clearTimeout(blurTimerRef.current);
      }
    };
  }, []);

  const normalizedNumber = orderInput.trim().replace(/^gf-/i, '').trim();
  const formattedCode = normalizedNumber ? `GF-${normalizedNumber}` : '';

  const handleFocus = () => {
    if (blurTimerRef.current) {
      window.clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
    onSelectTarget();
    onInputFocusChange?.(true);
  };

  const handleBlur = () => {
    if (blurTimerRef.current) {
      window.clearTimeout(blurTimerRef.current);
    }
    blurTimerRef.current = window.setTimeout(() => {
      onInputFocusChange?.(false);
    }, 220);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!normalizedNumber) {
      onPrintOrder('');
      onSelectTarget();
      inputRef.current?.focus();
      return;
    }
    onPrintOrder(formattedCode);
  };

  return (
    <section
      aria-label={th.grabFood.title}
      onClick={onSelectTarget}
      className={`w-full rounded-3xl p-2.5 sm:p-4 surface-3d border-2 transition-colors flex flex-col gap-1.5 sm:gap-2 ${
        isActiveTarget
          ? 'bg-emerald-50/90 dark:bg-emerald-950/25 border-emerald-500 dark:border-emerald-500 ring-4 ring-emerald-500/20'
          : 'bg-white dark:bg-stone-900 border-emerald-300 dark:border-emerald-800'
      }`}
    >
      {/* Compact Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="font-extrabold text-[24px] sm:text-[30px] text-emerald-700 dark:text-emerald-400 leading-none shrink-0">
            {th.grabFood.title}
          </h2>
          <span className="text-[20px] sm:text-[24px] font-bold text-stone-600 dark:text-stone-300 truncate leading-none">
            · {th.grabFood.subtitle}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {lastPrintedCode && (
            <span className="text-[18px] sm:text-[22px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums leading-none">
              {th.grabFood.lastPrintedLabel(lastPrintedCode)}
            </span>
          )}
          {orderInput.length > 0 && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                onOrderInputChange('');
                onSelectTarget();
                inputRef.current?.focus();
              }}
              aria-label={th.grabFood.clearBtn}
              className="min-h-[44px] px-2.5 rounded-xl bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-200 font-bold text-[18px] sm:text-[22px] inline-flex items-center gap-1 cursor-pointer hover:bg-stone-300 dark:hover:bg-stone-700"
            >
              <X className="w-5 h-5 shrink-0" />
              <span>{th.grabFood.clearBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Row: GF- [เลข order] [พิมพ์] */}
      <form onSubmit={handleSubmit} noValidate className="flex items-center gap-2 sm:gap-3 w-full">
        <label
          htmlFor="grabfood-order-input"
          className="text-[30px] min-[400px]:text-[36px] sm:text-[44px] font-extrabold text-stone-900 dark:text-stone-100 shrink-0 select-none leading-none tracking-tight"
        >
          {th.grabFood.prefix}
        </label>

        <input
          ref={inputRef}
          id="grabfood-order-input"
          type="text"
          readOnly
          inputMode="none"
          autoCorrect="off"
          spellCheck={false}
          value={orderInput}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/^gf-/i, '');
            onOrderInputChange(cleaned);
          }}
          onKeyDown={(e) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (/^[0-9-]$/.test(e.key)) {
              e.preventDefault();
              onOrderInputChange(`${orderInput}${e.key}`);
            } else if (e.key === 'Backspace') {
              e.preventDefault();
              onOrderInputChange(orderInput.slice(0, -1));
            } else if (e.key === 'Escape') {
              e.preventDefault();
              onOrderInputChange('');
            } else if (e.key === 'Enter') {
              e.preventDefault();
              if (!normalizedNumber) {
                onPrintOrder('');
              } else {
                onPrintOrder(formattedCode);
              }
            }
          }}
          onClick={() => onSelectTarget()}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={th.grabFood.placeholder}
          aria-label={th.grabFood.placeholder}
          className="flex-1 min-w-0 min-h-[64px] sm:min-h-[82px] px-3 sm:px-4 rounded-2xl bg-stone-50 dark:bg-stone-950 border-2 border-emerald-300 dark:border-emerald-700 text-[32px] min-[400px]:text-[38px] sm:text-[46px] font-extrabold text-stone-900 dark:text-stone-100 placeholder:text-[22px] min-[400px]:placeholder:text-[26px] sm:placeholder:text-[32px] placeholder:font-bold placeholder:text-stone-400 tabular-nums caret-transparent cursor-pointer focus:outline-none focus:ring-4 focus:ring-emerald-500/30 focus:border-emerald-600 leading-none"
        />

        <button
          type="submit"
          disabled={isPrinting}
          onMouseDown={(e) => e.preventDefault()}
          className="shrink-0 min-h-[64px] sm:min-h-[82px] px-4 min-[400px]:px-5 sm:px-7 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:translate-y-0.5 text-white font-extrabold text-[28px] min-[400px]:text-[34px] sm:text-[40px] shadow-[0_4px_0_0_#065f46] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors leading-none"
        >
          <Printer className="hidden sm:block w-8 h-8 shrink-0" />
          <span>{th.grabFood.printBtn}</span>
        </button>
      </form>
    </section>
  );
};
