import React, { useState } from 'react';
import {
  AlertTriangle,
  Bluetooth,
  FileDown,
  FileSpreadsheet,
  Printer,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { extractAddressParts } from '../db/customerDb';
import { th } from '../i18n/th';
import type { AppSettings, Customer, RestoreAnalysis, RestoreMode } from '../types';
import { SlipPreview } from './SlipPreview';

/* 1. Order Note Popup before Printing */
interface OrderNoteModalProps {
  customer: Customer;
  onConfirm: (orderNote: string) => void;
  onCancel: () => void;
}

export const OrderNoteModal: React.FC<OrderNoteModalProps> = ({
  customer,
  onConfirm,
  onCancel,
}) => {
  const [orderNote, setOrderNote] = useState('');

  const appendTag = (tag: string) => {
    setOrderNote((prev) => {
      const clean = prev.trim();
      if (!clean) return tag;
      if (clean.includes(tag)) return clean;
      return `${clean} · ${tag}`;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-stone-900 p-5 sm:p-6 surface-3d border border-stone-200 dark:border-stone-800 my-auto max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-[46px] sm:text-[54px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
              {th.orderNoteModal.title}
            </h3>
            <p className="text-[36px] sm:text-[42px] text-stone-600 dark:text-stone-300 mt-1.5 leading-snug">
              {customer.name.trim() || extractAddressParts(customer).houseNumber} · {th.orderNoteModal.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[68px] min-w-[68px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer shrink-0"
            aria-label={th.orderNoteModal.cancelBtn}
          >
            <X className="w-10 h-10" />
          </button>
        </div>

        <textarea
          rows={3}
          value={orderNote}
          onChange={(e) => setOrderNote(e.target.value)}
          placeholder={th.orderNoteModal.placeholder}
          autoFocus
          className="mt-4 w-full min-h-[150px] px-4 py-4 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-[42px] sm:text-[48px] font-bold text-stone-900 dark:text-stone-100 placeholder:text-[28px] sm:placeholder:text-[32px] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500 leading-snug resize-y"
        />

        {/* Interactive quick-fill buttons */}
        <div className="mt-3.5 flex flex-wrap gap-2.5">
          {th.orderNoteModal.quickTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => appendTag(tag)}
              className="min-h-[76px] px-4 py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-orange-100 dark:hover:bg-orange-950/50 border border-stone-200 dark:border-stone-700 text-[34px] sm:text-[38px] font-bold text-stone-700 dark:text-stone-200 cursor-pointer transition-colors"
            >
              + {tag}
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onConfirm(orderNote.trim())}
            className="btn-3d-primary w-full min-h-[96px] px-4 py-3 rounded-2xl text-white font-extrabold text-[44px] sm:text-[50px] inline-flex items-center justify-center gap-3 text-center leading-snug cursor-pointer"
          >
            <Printer className="w-10 h-10 shrink-0" />
            <span>{th.orderNoteModal.printNowBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onConfirm('')}
            className="btn-3d-secondary w-full min-h-[88px] px-4 py-3 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 font-extrabold text-[38px] sm:text-[42px] text-center leading-snug cursor-pointer"
          >
            {th.orderNoteModal.printWithoutNoteBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

/* 2. Delete Confirmation Modal */
interface DeleteConfirmModalProps {
  customer: Customer;
  onConfirm: () => void;
  onCancel: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  customer,
  onConfirm,
  onCancel,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-stone-900 p-5 sm:p-6 surface-3d border border-stone-200 dark:border-stone-800">
        <div className="flex items-start gap-3">
          <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <Trash2 className="w-10 h-10" />
          </div>
          <div>
            <h3 className="text-[46px] sm:text-[54px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
              {th.deleteModal.title}
            </h3>
            <p className="mt-2 text-[36px] sm:text-[42px] text-stone-600 dark:text-stone-300 leading-snug">
              {th.deleteModal.message(
                customer.name.trim() || extractAddressParts(customer).houseNumber || customer.address
              )}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="btn-3d-secondary flex-1 min-h-[92px] px-4 py-3 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[42px] sm:text-[46px] cursor-pointer"
          >
            {th.deleteModal.cancelBtn}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[92px] px-4 py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-[42px] sm:text-[46px] shadow-[0_4px_0_0_#991b1b] active:translate-y-0.5 cursor-pointer"
          >
            {th.deleteModal.confirmBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

/* 3. Print Fallback Modal (Unsupported BLE / Connection Failed / Not Connected) */
interface PrintFallbackModalProps {
  customer?: Customer | null;
  grabOrderCode?: string;
  settings: AppSettings;
  orderNote?: string;
  reasonType: 'unsupported' | 'not_connected' | 'ble_error';
  detailMessage?: string;
  onRetryBluetooth: () => void;
  onSystemPrint: () => void;
  onShareImage: () => void;
  onClose: () => void;
}

export const PrintFallbackModal: React.FC<PrintFallbackModalProps> = ({
  customer,
  grabOrderCode,
  settings,
  orderNote,
  reasonType,
  detailMessage,
  onRetryBluetooth,
  onSystemPrint,
  onShareImage,
  onClose,
}) => {
  const reasonText =
    reasonType === 'unsupported'
      ? th.printFlow.unsupportedReason
      : reasonType === 'not_connected'
        ? th.printFlow.noPrinterReason
        : th.printFlow.bleErrorReason;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-stone-900 p-5 sm:p-6 surface-3d border border-stone-200 dark:border-stone-800 my-auto max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-10 h-10" />
            </div>
            <div>
              <h3 className="text-[46px] sm:text-[54px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
                {th.printFlow.fallbackTitle}
              </h3>
              <p className="mt-2 text-[34px] sm:text-[38px] text-stone-600 dark:text-stone-300 leading-snug">
                {reasonText}
              </p>
              {detailMessage && (
                <p className="mt-1 text-[30px] text-stone-500 dark:text-stone-400">
                  ({detailMessage})
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[68px] min-w-[68px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer shrink-0"
            aria-label={th.printFlow.closeBtn}
          >
            <X className="w-10 h-10" />
          </button>
        </div>

        <div className="mt-4">
          <SlipPreview
            customer={customer}
            grabOrderCode={grabOrderCode}
            settings={settings}
            orderNote={orderNote}
            compact
          />
        </div>

        <div className="mt-5 flex flex-col gap-3">
          {reasonType !== 'unsupported' && (
            <button
              type="button"
              onClick={onRetryBluetooth}
              className="btn-3d-primary w-full min-h-[94px] px-4 py-3 rounded-2xl text-white font-extrabold text-[42px] sm:text-[48px] inline-flex items-center justify-center gap-3 text-center leading-snug cursor-pointer"
            >
              <Bluetooth className="w-9 h-9 shrink-0" />
              <span>{th.printFlow.retryConnectBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onShareImage}
            className="btn-3d-secondary w-full min-h-[92px] px-4 py-3 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-300 dark:border-orange-800 text-orange-800 dark:text-orange-200 font-extrabold text-[40px] sm:text-[44px] inline-flex items-center justify-center gap-3 text-center leading-snug cursor-pointer"
          >
            <Share2 className="w-9 h-9 shrink-0" />
            <span>{th.printFlow.shareImageBtn}</span>
          </button>

          <button
            type="button"
            onClick={onSystemPrint}
            className="btn-3d-secondary w-full min-h-[90px] px-4 py-3 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[38px] sm:text-[42px] inline-flex items-center justify-center gap-3 text-center leading-snug cursor-pointer"
          >
            <FileDown className="w-9 h-9 shrink-0" />
            <span>{th.printFlow.systemPrintBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* 4. Restore Confirmation Modal */
interface RestoreConfirmModalProps {
  filename: string;
  mode: RestoreMode;
  analysis: RestoreAnalysis;
  onModeChange: (mode: RestoreMode) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export const RestoreConfirmModal: React.FC<RestoreConfirmModalProps> = ({
  filename,
  mode,
  analysis,
  onModeChange,
  onConfirm,
  onCancel,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-stone-900 p-5 sm:p-6 surface-3d border border-stone-200 dark:border-stone-800 my-auto max-h-[92vh] overflow-y-auto">
        <div className="flex items-start gap-3">
          <div className="w-16 h-16 rounded-2xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-10 h-10" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[46px] sm:text-[54px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
              {th.settings.restoreModalTitle}
            </h3>
            <p className="text-[32px] text-stone-500 dark:text-stone-400 truncate mt-1">{filename}</p>
          </div>
        </div>

        <p className="mt-4 text-[34px] sm:text-[38px] font-bold text-stone-800 dark:text-stone-200 bg-stone-100 dark:bg-stone-800/70 rounded-2xl p-4 leading-snug tabular-nums">
          {th.settings.restoreSummary(
            analysis.totalInFile,
            analysis.addedCount,
            analysis.updatedCount,
            analysis.skippedCount
          )}
        </p>

        <div className="mt-4 space-y-3">
          <label className="flex items-start gap-3.5 p-4 rounded-2xl border border-stone-200 dark:border-stone-700 cursor-pointer hover:bg-stone-50 dark:hover:bg-stone-800/50">
            <input
              type="radio"
              name="restore-mode"
              checked={mode === 'merge'}
              onChange={() => onModeChange('merge')}
              className="mt-2 accent-orange-600 w-9 h-9 shrink-0"
            />
            <span className="text-[34px] sm:text-[38px] font-bold text-stone-800 dark:text-stone-200 leading-snug">
              {th.settings.restoreModeMerge}
            </span>
          </label>

          <label className="flex items-start gap-3.5 p-4 rounded-2xl border border-stone-200 dark:border-stone-700 cursor-pointer hover:bg-stone-50 dark:hover:bg-stone-800/50">
            <input
              type="radio"
              name="restore-mode"
              checked={mode === 'replace'}
              onChange={() => onModeChange('replace')}
              className="mt-2 accent-red-600 w-9 h-9 shrink-0"
            />
            <span className="text-[34px] sm:text-[38px] font-bold text-red-700 dark:text-red-300 leading-snug">
              {th.settings.restoreModeReplace}
            </span>
          </label>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="btn-3d-secondary flex-1 min-h-[92px] px-4 py-3 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[42px] cursor-pointer"
          >
            {th.form.cancelBtn}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="btn-3d-primary flex-1 min-h-[92px] px-4 py-3 rounded-2xl text-white font-extrabold text-[42px] text-center leading-snug cursor-pointer"
          >
            {th.settings.restoreConfirmBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
