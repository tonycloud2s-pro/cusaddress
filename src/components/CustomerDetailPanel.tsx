import React from 'react';
import {
  ArrowLeft,
  MessageSquarePlus,
  Pencil,
  Phone,
  Printer,
  Trash2,
} from 'lucide-react';
import { th } from '../i18n/th';
import type { AppSettings, Customer } from '../types';
import { formatRelativeTime } from '../utils/time';
import { SlipPreview } from './SlipPreview';

interface CustomerDetailPanelProps {
  customer: Customer;
  settings: AppSettings;
  isPrinting: boolean;
  onBack?: () => void;
  onQuickPrint: (customer: Customer) => void;
  onPrintWithNote: (customer: Customer) => void;
  onEdit: (customer: Customer) => void;
  onDelete: (customer: Customer) => void;
}

export const CustomerDetailPanel: React.FC<CustomerDetailPanelProps> = ({
  customer,
  settings,
  isPrinting,
  onBack,
  onQuickPrint,
  onPrintWithNote,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 surface-3d border border-stone-200/80 dark:border-stone-800 space-y-5">
      {/* Top row with optional mobile back button and edit/delete actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="btn-3d-secondary min-h-[54px] min-w-[54px] rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center justify-center text-stone-700 dark:text-stone-200 cursor-pointer shrink-0"
              aria-label="กลับ"
            >
              <ArrowLeft className="w-7 h-7" />
            </button>
          )}
          <div className="min-w-0">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 dark:text-stone-100 break-words leading-tight">
              {customer.name}
            </h2>
            <p className="text-base sm:text-lg font-semibold text-stone-600 dark:text-stone-300 tabular-nums mt-1">
              {th.customerCard.printedCount(customer.printCount)}
              {customer.lastPrintedAt && ` · ${th.customerCard.lastPrinted(formatRelativeTime(customer.lastPrintedAt))}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(customer)}
            className="btn-3d-secondary min-h-[54px] px-4 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-bold text-lg inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Pencil className="w-5 h-5 shrink-0" />
            <span>{th.customerCard.editBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onDelete(customer)}
            className="btn-3d-secondary min-h-[54px] min-w-[54px] px-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 font-bold text-lg inline-flex items-center justify-center cursor-pointer"
            aria-label={th.customerCard.deleteBtn}
            title={th.customerCard.deleteBtn}
          >
            <Trash2 className="w-6 h-6 shrink-0" />
          </button>
        </div>
      </div>

      {/* Address & Contact details */}
      <div className="space-y-3.5 pt-3 border-t border-stone-100 dark:border-stone-800">
        <p className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 whitespace-pre-line leading-relaxed break-words">
          {customer.address}
        </p>

        {customer.phone.trim() && (
          <a
            href={`tel:${customer.phone.replace(/\s+/g, '')}`}
            className="inline-flex items-center gap-2.5 text-2xl font-extrabold text-orange-700 dark:text-orange-400 hover:underline py-1"
          >
            <Phone className="w-6 h-6 shrink-0" />
            <span className="tabular-nums">{customer.phone}</span>
          </a>
        )}

        {customer.note.trim() && (
          <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 px-4 py-4 text-xl font-bold text-amber-900 dark:text-amber-200 leading-snug break-words">
            {th.customerCard.noteLabel}: {customer.note}
          </div>
        )}
      </div>

      {/* Primary Print CTA */}
      <div className="space-y-3">
        <button
          type="button"
          disabled={isPrinting}
          onClick={() => onQuickPrint(customer)}
          className="btn-3d-primary w-full min-h-[70px] rounded-2xl text-white font-extrabold text-2xl inline-flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
        >
          <Printer className="w-8 h-8 shrink-0" />
          <span>{th.customerCard.printBtn}</span>
        </button>

        <button
          type="button"
          disabled={isPrinting}
          onClick={() => onPrintWithNote(customer)}
          className="btn-3d-secondary w-full min-h-[60px] rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-bold text-xl inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
        >
          <MessageSquarePlus className="w-6 h-6 text-orange-600 dark:text-orange-400 shrink-0" />
          <span>{th.customerCard.printWithNoteBtn}</span>
        </button>
      </div>

      {/* Live Thermal Slip Preview */}
      <div className="pt-2 border-t border-stone-100 dark:border-stone-800">
        <SlipPreview customer={customer} settings={settings} compact />
      </div>
    </div>
  );
};
