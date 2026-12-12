import React, { useRef, useState } from 'react';
import { Printer, X } from 'lucide-react';
import { th } from '../i18n/th';

interface GrabFoodOrderPanelProps {
  isPrinting: boolean;
  lastPrintedCode: string | null;
  onPrintOrder: (orderCode: string) => void;
  onInputFocusChange?: (focused: boolean) => void;
}

export const GrabFoodOrderPanel: React.FC<GrabFoodOrderPanelProps> = ({
  isPrinting,
  lastPrintedCode,
  onPrintOrder,
  onInputFocusChange,
}) => {
  const [orderInput, setOrderInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const blurTimerRef = useRef<number | null>(null);

  const normalizedNumber = orderInput.trim().replace(/^gf-/i, '').trim();
  const formattedCode = normalizedNumber ? `GF-${normalizedNumber}` : '';

  const handleFocus = () => {
    if (blurTimerRef.current) {
      window.clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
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
      inputRef.current?.focus();
      return;
    }
    onPrintOrder(formattedCode);
  };

  return (
    <section
      aria-label={th.grabFood.title}
      className="w-full max-w-4xl mx-auto flex flex-col gap-3 sm:gap-4"
    >
      {/* Compact Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="px-3 py-1 rounded-xl bg-emerald-600 text-white font-extrabold text-[28px] sm:text-[34px] leading-none shrink-0 shadow-sm">
            {th.grabFood.title}
          </span>
          <span className="text-[28px] sm:text-[34px] font-bold text-stone-700 dark:text-stone-300 truncate leading-none">
            {th.grabFood.subtitle}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {lastPrintedCode && (
            <span className="text-[24px] sm:text-[28px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums leading-none">
              {th.grabFood.lastPrintedLabel(lastPrintedCode)}
            </span>
          )}
          {orderInput.length > 0 && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setOrderInput('');
                inputRef.current?.focus();
              }}
              aria-label={th.grabFood.clearBtn}
              className="min-h-[48px] px-3 rounded-xl bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-200 font-bold text-[24px] sm:text-[28px] inline-flex items-center gap-1 cursor-pointer hover:bg-stone-300 dark:hover:bg-stone-700"
            >
              <X className="w-5 h-5 shrink-0" />
              <span>{th.grabFood.clearBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Sketch Row: GF- [เลข order] [พิมพ์] */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 sm:gap-3 w-full">
        <label
          htmlFor="grabfood-order-input"
          className="text-[36px] min-[400px]:text-[44px] sm:text-[54px] font-extrabold text-stone-900 dark:text-stone-100 shrink-0 select-none leading-none tracking-tight"
        >
          {th.grabFood.prefix}
        </label>

        <input
          ref={inputRef}
          id="grabfood-order-input"
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          value={orderInput}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/^gf-/i, '');
            setOrderInput(cleaned);
          }}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={th.grabFood.placeholder}
          aria-label={th.grabFood.placeholder}
          className="flex-1 min-w-0 min-h-[108px] sm:min-h-[124px] px-3 sm:px-4 rounded-2xl bg-white dark:bg-stone-900 border-2 border-emerald-400 dark:border-emerald-700 text-[40px] min-[400px]:text-[48px] sm:text-[58px] font-extrabold text-stone-900 dark:text-stone-100 placeholder:text-[26px] min-[400px]:placeholder:text-[32px] sm:placeholder:text-[38px] placeholder:font-bold placeholder:text-stone-400 tabular-nums surface-3d focus:outline-none focus:ring-4 focus:ring-emerald-500/30 focus:border-emerald-600 leading-none"
        />

        <button
          type="submit"
          disabled={isPrinting}
          onMouseDown={(e) => e.preventDefault()}
          className="shrink-0 min-h-[108px] sm:min-h-[124px] px-4 min-[400px]:px-5 sm:px-7 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:translate-y-0.5 text-white font-extrabold text-[34px] min-[400px]:text-[40px] sm:text-[48px] shadow-[0_4px_0_0_#065f46] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors leading-none"
        >
          <Printer className="hidden sm:block w-10 h-10 shrink-0" />
          <span>{th.grabFood.printBtn}</span>
        </button>
      </form>

      {/* Compact Thermal Preview Strip matching printed receipt output */}
      <div className="rounded-2xl bg-white dark:bg-stone-900 border border-emerald-200 dark:border-stone-800 px-4 py-3 flex items-center justify-between gap-4 shadow-xs">
        <div className="min-w-0 text-black dark:text-stone-100 leading-tight">
          <div className="text-[26px] sm:text-[32px] font-bold">GrabFood</div>
          <div className="text-[40px] sm:text-[48px] font-extrabold tabular-nums truncate">
            {formattedCode || 'GF-___'}
          </div>
        </div>
        <span className="text-[22px] sm:text-[26px] font-bold text-stone-400 dark:text-stone-500 shrink-0">
          ตัวอย่างพิมพ์
        </span>
      </div>
    </section>
  );
};
