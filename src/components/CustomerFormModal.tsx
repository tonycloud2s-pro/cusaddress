import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Printer, RotateCcw, Search, X } from 'lucide-react';
import {
  extractAddressParts,
  normalizeForSearch,
  normalizePhone,
} from '../db/customerDb';
import { th } from '../i18n/th';
import type { Customer, CustomerInput } from '../types';

interface CustomerFormModalProps {
  initialCustomer?: Customer | null;
  initialHousePrefill?: string;
  initialNamePrefill?: string;
  existingCustomers: Customer[];
  onSave: (input: CustomerInput, printAfterSave: boolean) => Promise<void>;
  onSwitchEditingCustomer?: (customer: Customer | null) => void;
  onSelectExisting?: (customer: Customer) => void;
  onCancel: () => void;
}

export const CustomerFormModal: React.FC<CustomerFormModalProps> = ({
  initialCustomer,
  initialHousePrefill = '',
  initialNamePrefill = '',
  existingCustomers,
  onSave,
  onSwitchEditingCustomer,
  onSelectExisting,
  onCancel,
}) => {
  const isEditing = Boolean(initialCustomer);
  const initialParts = useMemo(
    () =>
      initialCustomer
        ? extractAddressParts(initialCustomer)
        : { houseNumber: initialHousePrefill, villageName: '' },
    [initialCustomer, initialHousePrefill]
  );

  const [houseIndexQuery, setHouseIndexQuery] = useState('');
  const [houseNumber, setHouseNumber] = useState(initialParts.houseNumber);
  const [villageName, setVillageName] = useState(initialParts.villageName);
  const [name, setName] = useState(initialCustomer?.name ?? initialNamePrefill);
  const [phone, setPhone] = useState(initialCustomer?.phone ?? '');
  const [note, setNote] = useState(initialCustomer?.note ?? '');
  const [errors, setErrors] = useState<{ houseNumber?: string; name?: string }>({});
  const [duplicateMatch, setDuplicateMatch] = useState<Customer | null>(null);
  const [pendingPrintAfter, setPendingPrintAfter] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const parts = initialCustomer
      ? extractAddressParts(initialCustomer)
      : { houseNumber: initialHousePrefill, villageName: '' };
    setHouseNumber(parts.houseNumber);
    setVillageName(parts.villageName);
    setName(initialCustomer?.name ?? initialNamePrefill);
    setPhone(initialCustomer?.phone ?? '');
    setNote(initialCustomer?.note ?? '');
    setErrors({});
    setDuplicateMatch(null);
  }, [initialCustomer, initialHousePrefill, initialNamePrefill]);

  // Index lookup by house number (space-insensitive, prefix matches prioritized)
  const indexMatches = useMemo(() => {
    const q = normalizeForSearch(houseIndexQuery);
    if (!q) return [];

    const prefixMatches: Customer[] = [];
    const partialMatches: Customer[] = [];

    for (const c of existingCustomers) {
      const parts = extractAddressParts(c);
      const normHouse = normalizeForSearch(parts.houseNumber);
      if (normHouse.startsWith(q)) {
        prefixMatches.push(c);
      } else if (normHouse.includes(q)) {
        partialMatches.push(c);
      }
    }

    return [...prefixMatches, ...partialMatches].slice(0, 6);
  }, [existingCustomers, houseIndexQuery]);

  const validate = (): boolean => {
    const nextErrors: { houseNumber?: string; name?: string } = {};
    if (!houseNumber.trim()) nextErrors.houseNumber = th.form.houseNumberRequired;
    if (!name.trim()) nextErrors.name = th.form.nameRequired;
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const findDuplicatePhone = (): Customer | null => {
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || cleanPhone.length < 6) return null;
    return (
      existingCustomers.find(
        (c) => c.id !== initialCustomer?.id && normalizePhone(c.phone) === cleanPhone
      ) ?? null
    );
  };

  const handleSubmit = async (printAfterSave: boolean) => {
    if (!validate()) return;

    const dup = findDuplicatePhone();
    if (dup) {
      setPendingPrintAfter(printAfterSave);
      setDuplicateMatch(dup);
      return;
    }

    setSaving(true);
    try {
      await onSave({ houseNumber, villageName, name, phone, note }, printAfterSave);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDuplicate = async () => {
    setDuplicateMatch(null);
    setSaving(true);
    try {
      await onSave({ houseNumber, villageName, name, phone, note }, pendingPrintAfter);
    } finally {
      setSaving(false);
    }
  };

  const handlePickFromIndex = (customer: Customer) => {
    setHouseIndexQuery('');
    if (onSwitchEditingCustomer) {
      onSwitchEditingCustomer(customer);
    } else {
      const parts = extractAddressParts(customer);
      setHouseNumber(parts.houseNumber);
      setVillageName(parts.villageName);
      setName(customer.name);
      setPhone(customer.phone);
      setNote(customer.note);
    }
  };

  return (
    <div className="bg-white dark:bg-stone-900 rounded-3xl p-5 sm:p-6 surface-3d border border-stone-200/80 dark:border-stone-800 max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-stone-100 dark:border-stone-800">
        <h2 className="text-xl font-extrabold text-stone-900 dark:text-stone-100">
          {isEditing ? th.form.editTitle : th.form.addTitle}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="btn-3d-secondary min-h-[44px] min-w-[44px] rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center justify-center text-stone-600 dark:text-stone-300 cursor-pointer"
          aria-label={th.form.cancelBtn}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Requirement 1: House Number Index Lookup for loading/editing existing customers */}
      {existingCustomers.length > 0 && (
        <div className="mt-4 rounded-2xl bg-orange-50/70 dark:bg-orange-950/20 border border-orange-200/80 dark:border-orange-900/50 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="house-index-search"
              className="text-xs font-extrabold text-orange-900 dark:text-orange-200"
            >
              {th.form.indexSectionTitle}
            </label>
            {isEditing && onSwitchEditingCustomer && (
              <button
                type="button"
                onClick={() => {
                  setHouseIndexQuery('');
                  onSwitchEditingCustomer(null);
                }}
                className="text-xs font-bold text-orange-700 dark:text-orange-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>{th.form.indexResetToNew}</span>
              </button>
            )}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="house-index-search"
              type="search"
              value={houseIndexQuery}
              onChange={(e) => setHouseIndexQuery(e.target.value)}
              placeholder={th.form.indexPlaceholder}
              className="w-full min-h-[46px] pl-10 pr-10 py-2 rounded-xl bg-white dark:bg-stone-950 border border-orange-200 dark:border-stone-700 text-sm font-medium text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            {houseIndexQuery && (
              <button
                type="button"
                onClick={() => setHouseIndexQuery('')}
                aria-label={th.search.clear}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {!houseIndexQuery.trim() ? (
            <p className="text-xs text-stone-600 dark:text-stone-400">
              {isEditing && initialCustomer
                ? th.form.indexEditingBadge(extractAddressParts(initialCustomer).houseNumber)
                : th.form.indexHint}
            </p>
          ) : indexMatches.length === 0 ? (
            <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
              {th.form.indexNoMatch}
            </p>
          ) : (
            <div className="space-y-1.5 max-h-56 overflow-y-auto pt-0.5">
              {indexMatches.map((c) => {
                const parts = extractAddressParts(c);
                return (
                  <button
                    key={`idx-${c.id}`}
                    type="button"
                    onClick={() => handlePickFromIndex(c)}
                    className="w-full text-left rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 hover:border-orange-400 px-3.5 py-2.5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-extrabold text-orange-700 dark:text-orange-400">
                        {parts.houseNumber}
                      </span>
                      <span className="text-xs font-semibold text-stone-500 dark:text-stone-400 truncate">
                        {c.name}
                      </span>
                    </div>
                    {(parts.villageName || c.phone) && (
                      <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5 tabular-nums">
                        {[parts.villageName, c.phone].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Requirement 3: Strict top-to-bottom field order (3.1 -> 3.5) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit(false);
        }}
        className="mt-5 space-y-4"
        noValidate
      >
        {/* 3.1 บ้านเลขที่ */}
        <div>
          <label
            htmlFor="cust-house-number"
            className="block text-sm font-bold text-stone-800 dark:text-stone-200 mb-1.5"
          >
            {th.form.houseNumberLabel}
          </label>
          <input
            id="cust-house-number"
            type="text"
            value={houseNumber}
            onChange={(e) => {
              setHouseNumber(e.target.value);
              if (errors.houseNumber) setErrors((prev) => ({ ...prev, houseNumber: undefined }));
            }}
            placeholder={th.form.houseNumberPlaceholder}
            autoFocus={!isEditing}
            className="w-full min-h-[50px] px-4 py-3 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
          {errors.houseNumber && (
            <p className="mt-1.5 text-sm font-semibold text-red-600 dark:text-red-400">
              {errors.houseNumber}
            </p>
          )}
        </div>

        {/* 3.2 ชื่อหมู่บ้าน / โครงการ */}
        <div>
          <label
            htmlFor="cust-village-name"
            className="block text-sm font-bold text-stone-800 dark:text-stone-200 mb-1.5"
          >
            {th.form.villageNameLabel}
          </label>
          <input
            id="cust-village-name"
            type="text"
            value={villageName}
            onChange={(e) => setVillageName(e.target.value)}
            placeholder={th.form.villageNamePlaceholder}
            className="w-full min-h-[50px] px-4 py-3 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
        </div>

        {/* 3.3 ชื่อลูกค้า */}
        <div>
          <label
            htmlFor="cust-name"
            className="block text-sm font-bold text-stone-800 dark:text-stone-200 mb-1.5"
          >
            {th.form.nameLabel}
          </label>
          <input
            id="cust-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            placeholder={th.form.namePlaceholder}
            className="w-full min-h-[50px] px-4 py-3 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
          {errors.name && (
            <p className="mt-1.5 text-sm font-semibold text-red-600 dark:text-red-400">
              {errors.name}
            </p>
          )}
        </div>

        {/* 3.4 เบอร์โทร */}
        <div>
          <label
            htmlFor="cust-phone"
            className="block text-sm font-bold text-stone-800 dark:text-stone-200 mb-1.5"
          >
            {th.form.phoneLabel}
          </label>
          <input
            id="cust-phone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={th.form.phonePlaceholder}
            className="w-full min-h-[50px] px-4 py-3 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 tabular-nums"
          />
        </div>

        {/* 3.5 หมายเหตุ */}
        <div>
          <label
            htmlFor="cust-note"
            className="block text-sm font-bold text-stone-800 dark:text-stone-200 mb-1.5"
          >
            {th.form.noteLabel}
          </label>
          <input
            id="cust-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={th.form.notePlaceholder}
            className="w-full min-h-[50px] px-4 py-3 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
        </div>

        <div className="pt-3 flex flex-col sm:flex-row gap-3">
          <button
            type="submit"
            disabled={saving}
            className="btn-3d-primary flex-1 min-h-[52px] px-5 rounded-2xl text-white font-extrabold text-base inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Check className="w-5 h-5 shrink-0" />
            <span>{th.form.saveBtn}</span>
          </button>

          {!isEditing && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSubmit(true)}
              className="btn-3d-secondary flex-1 min-h-[52px] px-5 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-300 dark:border-orange-800 text-orange-800 dark:text-orange-200 font-extrabold text-base inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Printer className="w-5 h-5 shrink-0" />
              <span>{th.form.saveAndPrintBtn}</span>
            </button>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="btn-3d-secondary min-h-[52px] px-5 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 font-bold text-base cursor-pointer"
          >
            {th.form.cancelBtn}
          </button>
        </div>
      </form>

      {/* Duplicate phone confirmation modal */}
      {duplicateMatch && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-stone-900 p-6 surface-3d border border-stone-200 dark:border-stone-800">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-stone-900 dark:text-stone-100">
                  {th.form.duplicatePhoneTitle}
                </h3>
                <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {th.form.duplicatePhoneDesc(
                    duplicateMatch.name,
                    duplicateMatch.address.replace(/\n/g, ' ')
                  )}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleConfirmDuplicate}
                className="btn-3d-primary w-full min-h-[48px] rounded-2xl text-white font-bold text-base cursor-pointer"
              >
                {th.form.confirmSaveDuplicate}
              </button>
              {onSelectExisting && (
                <button
                  type="button"
                  onClick={() => {
                    const existing = duplicateMatch;
                    setDuplicateMatch(null);
                    onSelectExisting(existing);
                  }}
                  className="btn-3d-secondary w-full min-h-[48px] rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-bold text-base cursor-pointer"
                >
                  {th.form.openExisting}
                </button>
              )}
              <button
                type="button"
                onClick={() => setDuplicateMatch(null)}
                className="min-h-[44px] text-sm font-semibold text-stone-500 dark:text-stone-400 cursor-pointer"
              >
                {th.form.cancelBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
