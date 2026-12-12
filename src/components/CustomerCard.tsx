import React from 'react';
import { ChevronRight, MessageSquarePlus, Printer } from 'lucide-react';
import { extractAddressParts } from '../db/customerDb';
import { th } from '../i18n/th';
import type { Customer } from '../types';
import { formatRelativeTime } from '../utils/time';

interface CustomerCardProps {
  customer: Customer;
  isSelected?: boolean;
  isPrinting?: boolean;
  compact?: boolean;
  onSelect: (customer: Customer) => void;
  onQuickPrint: (customer: Customer) => void;
  onPrintWithNote: (customer: Customer) => void;
}

export const CustomerCard: React.FC<CustomerCardProps> = React.memo(
  ({
    customer,
    isSelected = false,
    isPrinting = false,
    compact = false,
    onSelect,
    onQuickPrint,
    onPrintWithNote,
  }) => {
    if (compact) {
      const { houseNumber, villageName } = extractAddressParts(customer);
      return (
        <article
          onClick={() => onSelect(customer)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(customer);
            }
          }}
          className={`group rounded-2xl px-4 py-4 min-h-[78px] flex items-center justify-between gap-2.5 transition-all duration-150 cursor-pointer select-none surface-3d border ${
            isSelected
              ? 'bg-orange-50/90 dark:bg-orange-950/25 border-orange-400 dark:border-orange-500 ring-2 ring-orange-500/20'
              : 'bg-white dark:bg-stone-900 border-stone-200/80 dark:border-stone-800 hover:-translate-y-0.5'
          }`}
        >
          <p className="min-w-0 flex-1 truncate text-[30px] sm:text-[36px] leading-snug">
            <span className="font-extrabold text-orange-700 dark:text-orange-400">
              {houseNumber}
            </span>
            {villageName && (
              <>
                <span className="text-stone-400 dark:text-stone-500 mx-1.5">·</span>
                <span className="font-bold text-stone-700 dark:text-stone-300">
                  {villageName}
                </span>
              </>
            )}
            <span className="text-stone-400 dark:text-stone-500 mx-1.5">·</span>
            <span className="font-extrabold text-stone-900 dark:text-stone-100">
              {customer.name}
            </span>
          </p>
          <ChevronRight className="w-8 h-8 text-stone-400 dark:text-stone-500 shrink-0" />
        </article>
      );
    }

    return (
      <article
        onClick={() => onSelect(customer)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(customer);
          }
        }}
        className={`group rounded-2xl p-4 sm:p-5 transition-all duration-150 cursor-pointer select-none surface-3d border ${
          isSelected
            ? 'bg-orange-50/90 dark:bg-orange-950/25 border-orange-400 dark:border-orange-500 ring-2 ring-orange-500/20'
            : 'bg-white dark:bg-stone-900 border-stone-200/80 dark:border-stone-800 hover:-translate-y-0.5'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-[42px] sm:text-[50px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight break-words">
              {customer.name}
            </h3>

            <p className="mt-2.5 text-[34px] sm:text-[42px] font-extrabold text-stone-800 dark:text-stone-200 whitespace-pre-line leading-snug break-words">
              {customer.address}
            </p>

            {customer.note.trim() && (
              <p className="mt-3 text-[28px] sm:text-[32px] text-amber-800 dark:text-amber-300 font-bold leading-snug break-words">
                {th.customerCard.noteLabel}: {customer.note}
              </p>
            )}

            {/* Clean unboxed metadata row with middot separators (Zero-pill discipline) */}
            <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[24px] sm:text-[28px] text-stone-600 dark:text-stone-300 tabular-nums font-bold">
              {customer.phone.trim() && (
                <>
                  <span className="font-extrabold">
                    {th.customerCard.callLabel} {customer.phone}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{th.customerCard.printedCount(customer.printCount)}</span>
              {customer.lastPrintedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{th.customerCard.lastPrinted(formatRelativeTime(customer.lastPrintedAt))}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* One-handed large tap action row */}
        <div
          className="mt-4 pt-4 border-t border-stone-100 dark:border-stone-800 flex items-center gap-3"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            disabled={isPrinting}
            onClick={() => onQuickPrint(customer)}
            className="btn-3d-primary flex-1 min-h-[82px] px-5 rounded-2xl text-white font-extrabold text-[36px] sm:text-[40px] inline-flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Printer className="w-10 h-10 shrink-0" />
            <span>{th.customerCard.printBtn}</span>
          </button>

          <button
            type="button"
            disabled={isPrinting}
            onClick={() => onPrintWithNote(customer)}
            title={th.customerCard.printWithNoteBtn}
            aria-label={th.customerCard.printWithNoteBtn}
            className="btn-3d-secondary min-h-[82px] min-w-[82px] px-4 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[26px] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <MessageSquarePlus className="w-8 h-8 text-orange-600 dark:text-orange-400 shrink-0" />
            <span className="hidden sm:inline">หมายเหตุ</span>
          </button>
        </div>
      </article>
    );
  }
);

CustomerCard.displayName = 'CustomerCard';
