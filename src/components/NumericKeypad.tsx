import React from 'react';
import { ArrowRight, Delete, Keyboard, Printer } from 'lucide-react';
import { th } from '../i18n/th';

export type NumericKeypadTarget = 'search' | 'grab';

interface NumericKeypadProps {
  activeTarget: NumericKeypadTarget;
  useSystemKeyboard: boolean;
  canPrintGrab: boolean;
  isPrinting: boolean;
  onSelectTarget: (target: NumericKeypadTarget) => void;
  onKeyPress: (char: string) => void;
  onBackspace: () => void;
  onClearActive: () => void;
  onToggleSystemKeyboard: () => void;
  onPrintGrabOrder: () => void;
}

const DIGIT_BTN_BASE =
  'btn-3d-secondary h-full w-full min-h-[54px] rounded-2xl bg-white dark:bg-stone-800 border-2 border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 font-extrabold text-[44px] min-[400px]:text-[52px] sm:text-[58px] tabular-nums leading-none flex items-center justify-center select-none touch-manipulation cursor-pointer active:translate-y-0.5 transition-colors hover:bg-stone-50 dark:hover:bg-stone-700';

export const NumericKeypad: React.FC<NumericKeypadProps> = ({
  activeTarget,
  useSystemKeyboard,
  canPrintGrab,
  isPrinting,
  onSelectTarget,
  onKeyPress,
  onBackspace,
  onClearActive,
  onToggleSystemKeyboard,
  onPrintGrabOrder,
}) => {
  const preventFocusSteal = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
  };

  return (
    <section
      aria-label={th.keypad.ariaLabel}
      className="w-full h-full max-w-5xl mx-auto flex flex-col gap-2 sm:gap-2.5 min-h-0"
    >
      {/* Target Switcher + Thai Keyboard Toggle */}
      <div className="shrink-0 flex items-center gap-1.5 sm:gap-2">
        <div className="flex-1 grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-stone-200/90 dark:bg-stone-800/90">
          <button
            type="button"
            onMouseDown={preventFocusSteal}
            onClick={() => onSelectTarget('search')}
            className={`min-h-[46px] sm:min-h-[56px] px-2 rounded-xl font-extrabold text-[20px] min-[400px]:text-[24px] sm:text-[28px] whitespace-nowrap truncate touch-manipulation transition-colors cursor-pointer ${
              activeTarget === 'search'
                ? 'bg-orange-600 text-white shadow-sm'
                : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            {th.keypad.targetSearch}
          </button>
          <button
            type="button"
            onMouseDown={preventFocusSteal}
            onClick={() => onSelectTarget('grab')}
            className={`min-h-[46px] sm:min-h-[56px] px-2 rounded-xl font-extrabold text-[20px] min-[400px]:text-[24px] sm:text-[28px] whitespace-nowrap truncate touch-manipulation transition-colors cursor-pointer ${
              activeTarget === 'grab'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            {th.keypad.targetGrab}
          </button>
        </div>

        <button
          type="button"
          onMouseDown={preventFocusSteal}
          onClick={onToggleSystemKeyboard}
          aria-pressed={useSystemKeyboard}
          className={`shrink-0 min-h-[52px] sm:min-h-[62px] px-2.5 sm:px-4 rounded-2xl border-2 font-extrabold text-[20px] min-[400px]:text-[24px] sm:text-[28px] inline-flex items-center gap-1.5 whitespace-nowrap touch-manipulation cursor-pointer transition-colors ${
            useSystemKeyboard
              ? 'bg-orange-100 dark:bg-orange-950/60 border-orange-500 text-orange-800 dark:text-orange-300'
              : 'bg-white dark:bg-stone-800 border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-700'
          }`}
        >
          <Keyboard className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
          <span>{useSystemKeyboard ? th.keypad.numKeyboard : th.keypad.thaiKeyboard}</span>
        </button>
      </div>

      {/* Full-Height 4x4 Numeric Keypad Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-4 grid-rows-4 gap-2 sm:gap-2.5">
        {/* Row 1: 1, 2, 3, Backspace */}
        {['1', '2', '3'].map((digit) => (
          <button
            key={digit}
            type="button"
            onMouseDown={preventFocusSteal}
            onClick={() => onKeyPress(digit)}
            className={DIGIT_BTN_BASE}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={preventFocusSteal}
          onClick={onBackspace}
          aria-label={th.keypad.backspace}
          className="btn-3d-secondary h-full w-full min-h-[52px] rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-300 font-extrabold flex items-center justify-center select-none touch-manipulation cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/50"
        >
          <Delete className="w-9 h-9 sm:w-12 sm:h-12 shrink-0" strokeWidth={2.5} />
        </button>

        {/* Row 2: 4, 5, 6, Clear */}
        {['4', '5', '6'].map((digit) => (
          <button
            key={digit}
            type="button"
            onMouseDown={preventFocusSteal}
            onClick={() => onKeyPress(digit)}
            className={DIGIT_BTN_BASE}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={preventFocusSteal}
          onClick={onClearActive}
          className="btn-3d-secondary h-full w-full min-h-[52px] rounded-2xl bg-red-50 dark:bg-red-950/40 border-2 border-red-300 dark:border-red-900/60 text-red-700 dark:text-red-300 font-extrabold text-[24px] min-[400px]:text-[30px] sm:text-[36px] leading-none flex items-center justify-center select-none touch-manipulation cursor-pointer hover:bg-red-100 dark:hover:bg-red-900/50"
        >
          {th.keypad.clear}
        </button>

        {/* Row 3: 7, 8, 9, Slash (/) */}
        {['7', '8', '9'].map((digit) => (
          <button
            key={digit}
            type="button"
            onMouseDown={preventFocusSteal}
            onClick={() => onKeyPress(digit)}
            className={DIGIT_BTN_BASE}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={preventFocusSteal}
          onClick={() => onKeyPress('/')}
          disabled={activeTarget === 'grab'}
          className={`${DIGIT_BTN_BASE} disabled:opacity-35 disabled:cursor-not-allowed`}
        >
          /
        </button>

        {/* Row 4: -, 0, Quick Action (Print GF- or Switch to GF-) */}
        <button
          type="button"
          onMouseDown={preventFocusSteal}
          onClick={() => onKeyPress('-')}
          className={DIGIT_BTN_BASE}
        >
          -
        </button>
        <button
          type="button"
          onMouseDown={preventFocusSteal}
          onClick={() => onKeyPress('0')}
          className={DIGIT_BTN_BASE}
        >
          0
        </button>
        {activeTarget === 'grab' ? (
          <button
            type="button"
            disabled={isPrinting || !canPrintGrab}
            onMouseDown={preventFocusSteal}
            onClick={onPrintGrabOrder}
            className="col-span-2 h-full w-full min-h-[52px] px-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:translate-y-0.5 text-white font-extrabold text-[24px] min-[400px]:text-[30px] sm:text-[36px] shadow-[0_4px_0_0_#065f46] inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors leading-none"
          >
            <Printer className="w-7 h-7 sm:w-9 sm:h-9 shrink-0" />
            <span>{th.keypad.printGrab}</span>
          </button>
        ) : (
          <button
            type="button"
            onMouseDown={preventFocusSteal}
            onClick={() => onSelectTarget('grab')}
            className="col-span-2 h-full w-full min-h-[52px] px-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-500 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 font-extrabold text-[24px] min-[400px]:text-[30px] sm:text-[36px] inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors leading-none"
          >
            <span>{th.keypad.switchToGrab}</span>
            <ArrowRight className="w-7 h-7 sm:w-9 sm:h-9 shrink-0" />
          </button>
        )}
      </div>
    </section>
  );
};
