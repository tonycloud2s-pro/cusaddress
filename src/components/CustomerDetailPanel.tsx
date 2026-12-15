import React from 'react';
import {
  ArrowLeft,
  MessageSquarePlus,
  Pencil,
  Phone,
  Printer,
  Trash2,
} from 'lucide-react';
import { extractAddressParts } from '../db/customerDb';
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
              className="btn-3d-secondary min-h-[80px] min-w-[80px] rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center justify-center text-stone-700 dark:text-stone-200 cursor-pointer shrink-0"
              aria-label="กลับ"
            >
              <ArrowLeft className="w-10 h-10" />
            </button>
          )}
          <div className="min-w-0">
            <h2 className="text-[62px] sm:text-[72px] font-extrabold text-stone-900 dark:text-stone-100 break-words leading-none">
              {customer.name.trim() ||
                extractAddressParts(customer).villageName ||
                extractAddressParts(customer).houseNumber}
            </h2>
            <p className="text-[34px] sm:text-[40px] font-bold text-stone-600 dark:text-stone-300 tabular-nums mt-2 leading-snug">
              {th.customerCard.printedCount(customer.printCount)}
              {customer.lastPrintedAt && ` · ${th.customerCard.lastPrinted(formatRelativeTime(customer.lastPrintedAt))}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(customer)}
            className="btn-3d-secondary min-h-[82px] px-5 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[38px] inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
          >
            <Pencil className="w-8 h-8 shrink-0" />
            <span>{th.customerCard.editBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onDelete(customer)}
            className="btn-3d-secondary min-h-[82px] min-w-[82px] px-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 font-extrabold text-[38px] inline-flex items-center justify-center cursor-pointer"
            aria-label={th.customerCard.deleteBtn}
            title={th.customerCard.deleteBtn}
          >
            <Trash2 className="w-9 h-9 shrink-0" />
          </button>
        </div>
      </div>

      {/* Address & Contact details */}
      <div className="space-y-4 pt-4 border-t border-stone-100 dark:border-stone-800">
        <p className="text-[54px] sm:text-[64px] font-extrabold text-stone-900 dark:text-stone-100 whitespace-pre-line leading-tight break-words">
          {customer.address}
        </p>

        {customer.phone.trim() && (
          <a
            href={`tel:${customer.phone.replace(/\s+/g, '')}`}
            className="inline-flex items-center gap-3 text-[48px] sm:text-[54px] font-extrabold text-orange-700 dark:text-orange-400 hover:underline py-1"
          >
            <Phone className="w-10 h-10 shrink-0" />
            <span className="tabular-nums">{customer.phone}</span>
          </a>
        )}

        {customer.note.trim() && (
          <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 px-4 py-4 text-[42px] sm:text-[48px] font-extrabold text-amber-900 dark:text-amber-200 leading-snug whitespace-pre-line break-words">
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
          className="btn-3d-primary w-full min-h-[108px] px-5 rounded-2xl text-white font-extrabold text-[54px] sm:text-[62px] inline-flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
        >
          <Printer className="w-12 h-12 shrink-0" />
          <span>{th.customerCard.printBtn}</span>
        </button>

        <button
          type="button"
          disabled={isPrinting}
          onClick={() => onPrintWithNote(customer)}
          className="btn-3d-secondary w-full min-h-[96px] px-4 py-3 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[42px] sm:text-[46px] inline-flex items-center justify-center gap-3 text-center leading-snug cursor-pointer disabled:opacity-60"
        >
          <MessageSquarePlus className="w-10 h-10 text-orange-600 dark:text-orange-400 shrink-0" />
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
