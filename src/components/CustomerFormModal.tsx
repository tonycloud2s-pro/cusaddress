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
  const [duplicateMatch, setDuplicateMatch] = useState<{
    customer: Customer;
    reasons: string[];
  } | null>(null);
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

  const findDuplicateRecord = useMemo(() => {
    return (
      targetHouse: string,
      targetVillage: string,
      targetName: string,
      targetPhone: string
    ): { customer: Customer; reasons: string[] } | null => {
      const qHouse = normalizeForSearch(targetHouse);
      const qVillage = normalizeForSearch(targetVillage);
      const qName = normalizeForSearch(targetName);
      const qPhone = normalizePhone(targetPhone);

      let bestMatch: { customer: Customer; reasons: string[] } | null = null;

      for (const c of existingCustomers) {
        if (c.id === initialCustomer?.id) continue;

        const parts = extractAddressParts(c);
        const cHouse = normalizeForSearch(parts.houseNumber);
        const cVillage = normalizeForSearch(parts.villageName);
        const cName = normalizeForSearch(c.name);
        const cPhone = normalizePhone(c.phone);

        const reasons: string[] = [];

        // Check house number match (same village or village not specified)
        const villageCompatible =
          !qVillage || !cVillage || cVillage.includes(qVillage) || qVillage.includes(cVillage);
        if (qHouse && cHouse === qHouse && villageCompatible) {
          reasons.push(th.form.duplicateReasonHouse);
        }

        // Check phone match
        if (qPhone.length >= 6 && cPhone === qPhone) {
          reasons.push(th.form.duplicateReasonPhone);
        }

        // Check exact customer name match
        if (qName && cName === qName) {
          reasons.push(th.form.duplicateReasonName);
        }

        if (reasons.length > 0) {
          if (!bestMatch || reasons.length > bestMatch.reasons.length) {
            bestMatch = { customer: c, reasons };
          }
        }
      }

      return bestMatch;
    };
  }, [existingCustomers, initialCustomer?.id]);

  // Live duplicate preview while typing
  const liveDuplicate = useMemo(
    () => findDuplicateRecord(houseNumber, villageName, name, phone),
    [findDuplicateRecord, houseNumber, villageName, name, phone]
  );

  const handleSubmit = async (printAfterSave: boolean) => {
    if (!validate()) return;

    const dup = findDuplicateRecord(houseNumber, villageName, name, phone);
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
    <div className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 surface-3d border border-stone-200/80 dark:border-stone-800 w-full max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-stone-100 dark:border-stone-800">
        <h2 className="text-[52px] sm:text-[62px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
          {isEditing ? th.form.editTitle : th.form.addTitle}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="btn-3d-secondary min-h-[76px] min-w-[76px] rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex items-center justify-center text-stone-600 dark:text-stone-300 cursor-pointer shrink-0"
          aria-label={th.form.cancelBtn}
        >
          <X className="w-10 h-10" />
        </button>
      </div>

      {/* Requirement 1: House Number Index Lookup for loading/editing existing customers */}
      {existingCustomers.length > 0 && (
        <div className="mt-4 rounded-2xl bg-orange-50/70 dark:bg-orange-950/20 border border-orange-200/80 dark:border-orange-900/50 p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="house-index-search"
              className="text-[40px] sm:text-[46px] font-extrabold text-orange-900 dark:text-orange-200 leading-snug"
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
                className="text-[34px] sm:text-[38px] font-extrabold text-orange-700 dark:text-orange-300 hover:underline inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-8 h-8 shrink-0" />
                <span>{th.form.indexResetToNew}</span>
              </button>
            )}
          </div>

          <div className="relative">
            <Search className="w-11 h-11 sm:w-12 sm:h-12 text-orange-600 dark:text-orange-400 absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="house-index-search"
              type="search"
              value={houseIndexQuery}
              onChange={(e) => setHouseIndexQuery(e.target.value)}
              placeholder={th.form.indexPlaceholder}
              className="w-full min-h-[152px] sm:min-h-[172px] pl-18 sm:pl-20 pr-18 sm:pr-20 py-5 rounded-2xl bg-white dark:bg-stone-950 border-2 border-orange-300 dark:border-stone-700 text-[52px] sm:text-[64px] font-extrabold text-stone-900 dark:text-stone-100 placeholder:text-[32px] sm:placeholder:text-[38px] placeholder:font-bold placeholder:text-stone-400 focus:outline-none focus:ring-4 focus:ring-orange-500/30 focus:border-orange-500"
            />
            {houseIndexQuery && (
              <button
                type="button"
                onClick={() => setHouseIndexQuery('')}
                aria-label={th.search.clear}
                className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 min-h-[80px] min-w-[68px] rounded-xl flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
              >
                <X className="w-11 h-11" />
              </button>
            )}
          </div>

          {!houseIndexQuery.trim() ? (
            <p className="text-[34px] sm:text-[38px] text-stone-600 dark:text-stone-300 leading-snug font-medium">
              {isEditing && initialCustomer
                ? th.form.indexEditingBadge(extractAddressParts(initialCustomer).houseNumber)
                : th.form.indexHint}
            </p>
          ) : indexMatches.length === 0 ? (
            <p className="text-[34px] sm:text-[38px] font-bold text-stone-600 dark:text-stone-300 leading-snug">
              {th.form.indexNoMatch}
            </p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pt-0.5">
              {indexMatches.map((c) => {
                const parts = extractAddressParts(c);
                return (
                  <button
                    key={`idx-${c.id}`}
                    type="button"
                    onClick={() => handlePickFromIndex(c)}
                    className="w-full text-left rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 hover:border-orange-400 px-4 py-4 transition-colors cursor-pointer"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[44px] sm:text-[50px] font-extrabold text-orange-700 dark:text-orange-400">
                        {parts.houseNumber}
                      </span>
                      <span className="text-[38px] sm:text-[42px] font-extrabold text-stone-800 dark:text-stone-100 truncate">
                        {c.name}
                      </span>
                    </div>
                    {(parts.villageName || c.phone) && (
                      <p className="text-[32px] text-stone-600 dark:text-stone-300 truncate mt-1 tabular-nums font-medium">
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
        className="mt-6 space-y-6"
        noValidate
      >
        {/* 3.1 บ้านเลขที่ */}
        <div>
          <label
            htmlFor="cust-house-number"
            className="block text-[44px] sm:text-[52px] font-extrabold text-stone-800 dark:text-stone-200 mb-2 leading-tight"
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
            className="w-full min-h-[104px] px-4 py-5 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-[44px] sm:text-[52px] font-bold text-stone-900 dark:text-stone-100 placeholder:text-[32px] sm:placeholder:text-[38px] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
          {errors.houseNumber && (
            <p className="mt-2 text-[36px] font-extrabold text-red-600 dark:text-red-400">
              {errors.houseNumber}
            </p>
          )}
        </div>

        {/* 3.2 ชื่อหมู่บ้าน / โครงการ */}
        <div>
          <label
            htmlFor="cust-village-name"
            className="block text-[44px] sm:text-[52px] font-extrabold text-stone-800 dark:text-stone-200 mb-2 leading-tight"
          >
            {th.form.villageNameLabel}
          </label>
          <input
            id="cust-village-name"
            type="text"
            value={villageName}
            onChange={(e) => setVillageName(e.target.value)}
            placeholder={th.form.villageNamePlaceholder}
            className="w-full min-h-[104px] px-4 py-5 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-[44px] sm:text-[52px] font-bold text-stone-900 dark:text-stone-100 placeholder:text-[32px] sm:placeholder:text-[38px] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
        </div>

        {/* 3.3 ชื่อลูกค้า */}
        <div>
          <label
            htmlFor="cust-name"
            className="block text-[44px] sm:text-[52px] font-extrabold text-stone-800 dark:text-stone-200 mb-2 leading-tight"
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
            className="w-full min-h-[104px] px-4 py-5 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-[44px] sm:text-[52px] font-bold text-stone-900 dark:text-stone-100 placeholder:text-[32px] sm:placeholder:text-[38px] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
          {errors.name && (
            <p className="mt-2 text-[36px] font-extrabold text-red-600 dark:text-red-400">
              {errors.name}
            </p>
          )}
        </div>

        {/* 3.4 เบอร์โทร */}
        <div>
          <label
            htmlFor="cust-phone"
            className="block text-[44px] sm:text-[52px] font-extrabold text-stone-800 dark:text-stone-200 mb-2 leading-tight"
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
            className="w-full min-h-[104px] px-4 py-5 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-[44px] sm:text-[52px] font-bold text-stone-900 dark:text-stone-100 placeholder:text-[32px] sm:placeholder:text-[38px] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 tabular-nums"
          />
        </div>

        {/* 3.5 หมายเหตุ */}
        <div>
          <label
            htmlFor="cust-note"
            className="block text-[44px] sm:text-[52px] font-extrabold text-stone-800 dark:text-stone-200 mb-2 leading-tight"
          >
            {th.form.noteLabel}
          </label>
          <input
            id="cust-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={th.form.notePlaceholder}
            className="w-full min-h-[104px] px-4 py-5 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-[44px] sm:text-[52px] font-bold text-stone-900 dark:text-stone-100 placeholder:text-[32px] sm:placeholder:text-[38px] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
        </div>

        {/* Inline duplicate warning if already saved */}
        {liveDuplicate && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <AlertTriangle className="w-10 h-10 text-amber-600 dark:text-amber-400 shrink-0 mt-1" />
              <p className="text-[36px] sm:text-[42px] font-extrabold text-amber-900 dark:text-amber-200 leading-snug break-words">
                {th.form.duplicateInlineNotice(
                  liveDuplicate.reasons,
                  liveDuplicate.customer.name,
                  extractAddressParts(liveDuplicate.customer).houseNumber
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handlePickFromIndex(liveDuplicate.customer)}
              className="min-h-[82px] px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[36px] font-extrabold text-center shrink-0 cursor-pointer"
            >
              {th.form.editExistingBtn}
            </button>
          </div>
        )}

        <div className="pt-3 flex flex-col sm:flex-row gap-3">
          <button
            type="submit"
            disabled={saving}
            className="btn-3d-primary flex-1 min-h-[98px] px-5 py-4 rounded-2xl text-white font-extrabold text-[44px] sm:text-[50px] inline-flex items-center justify-center gap-3 text-center leading-snug cursor-pointer disabled:opacity-60"
          >
            <Check className="w-10 h-10 shrink-0" />
            <span>{th.form.saveBtn}</span>
          </button>

          {!isEditing && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSubmit(true)}
              className="btn-3d-secondary flex-1 min-h-[98px] px-5 py-4 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-300 dark:border-orange-800 text-orange-800 dark:text-orange-200 font-extrabold text-[44px] sm:text-[50px] inline-flex items-center justify-center gap-3 text-center leading-snug cursor-pointer disabled:opacity-60"
            >
              <Printer className="w-10 h-10 shrink-0" />
              <span>{th.form.saveAndPrintBtn}</span>
            </button>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="btn-3d-secondary min-h-[98px] px-5 py-4 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 font-extrabold text-[44px] sm:text-[50px] text-center cursor-pointer"
          >
            {th.form.cancelBtn}
          </button>
        </div>
      </form>

      {/* Duplicate record confirmation modal */}
      {duplicateMatch && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-stone-900 p-5 sm:p-6 surface-3d border border-stone-200 dark:border-stone-800 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-start gap-3">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-10 h-10" />
              </div>
              <div>
                <h3 className="text-[46px] sm:text-[54px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
                  {th.form.duplicateTitle}
                </h3>
                <p className="mt-2 text-[36px] sm:text-[42px] text-stone-600 dark:text-stone-300 leading-snug">
                  {th.form.duplicateDesc(
                    duplicateMatch.reasons,
                    duplicateMatch.customer.name,
                    duplicateMatch.customer.address.replace(/\n/g, ' '),
                    duplicateMatch.customer.phone
                  )}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  const existing = duplicateMatch.customer;
                  setDuplicateMatch(null);
                  handlePickFromIndex(existing);
                }}
                className="btn-3d-primary w-full min-h-[94px] px-4 py-3 rounded-2xl text-white font-extrabold text-[42px] sm:text-[48px] text-center leading-snug cursor-pointer"
              >
                {th.form.editExistingBtn}
              </button>
              {onSelectExisting && (
                <button
                  type="button"
                  onClick={() => {
                    const existing = duplicateMatch.customer;
                    setDuplicateMatch(null);
                    onSelectExisting(existing);
                  }}
                  className="btn-3d-secondary w-full min-h-[90px] px-4 py-3 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[40px] sm:text-[44px] text-center leading-snug cursor-pointer"
                >
                  {th.form.openExisting}
                </button>
              )}
              <button
                type="button"
                onClick={handleConfirmDuplicate}
                className="btn-3d-secondary w-full min-h-[90px] px-4 py-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-extrabold text-[38px] sm:text-[42px] text-center leading-snug cursor-pointer"
              >
                {th.form.confirmSaveDuplicate}
              </button>
              <button
                type="button"
                onClick={() => setDuplicateMatch(null)}
                className="min-h-[76px] text-[38px] font-bold text-stone-500 dark:text-stone-400 cursor-pointer"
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
