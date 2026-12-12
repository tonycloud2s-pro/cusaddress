import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Eye, Pencil, Printer, X } from 'lucide-react';
import {
  extractAddressParts,
  normalizeForSearch,
  normalizePhone,
} from '../db/customerDb';
import { th } from '../i18n/th';
import type { Customer, CustomerInput } from '../types';

const DEFAULT_NEW_CUSTOMER_NOTE = '.\n.\n.';

interface DuplicateMatch {
  customer: Customer;
  reasons: string[];
}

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

  const [houseNumber, setHouseNumber] = useState(initialParts.houseNumber);
  const [villageName, setVillageName] = useState(initialParts.villageName);
  const [name, setName] = useState(initialCustomer?.name ?? initialNamePrefill);
  const [phone, setPhone] = useState(initialCustomer?.phone ?? '');
  const [note, setNote] = useState(
    initialCustomer ? initialCustomer.note : DEFAULT_NEW_CUSTOMER_NOTE
  );
  const [errors, setErrors] = useState<{ houseNumber?: string; name?: string }>({});
  const [duplicateMatches, setDuplicateMatches] = useState<DuplicateMatch[]>([]);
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
    setNote(initialCustomer ? initialCustomer.note : DEFAULT_NEW_CUSTOMER_NOTE);
    setErrors({});
    setDuplicateMatches([]);
  }, [initialCustomer, initialHousePrefill, initialNamePrefill]);

  const validate = (): boolean => {
    const nextErrors: { houseNumber?: string; name?: string } = {};
    if (!houseNumber.trim()) nextErrors.houseNumber = th.form.houseNumberRequired;
    if (!name.trim()) nextErrors.name = th.form.nameRequired;
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const findDuplicateMatches = useMemo(() => {
    return (
      targetHouse: string,
      targetVillage: string,
      targetName: string,
      targetPhone: string
    ): DuplicateMatch[] => {
      const qHouse = normalizeForSearch(targetHouse);
      const qVillage = normalizeForSearch(targetVillage);
      const qName = normalizeForSearch(targetName);
      const qPhone = normalizePhone(targetPhone);

      const matches: DuplicateMatch[] = [];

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
          matches.push({ customer: c, reasons });
        }
      }

      return matches.sort((a, b) => b.reasons.length - a.reasons.length);
    };
  }, [existingCustomers, initialCustomer?.id]);

  // Live duplicate preview while typing
  const liveDuplicates = useMemo(
    () => findDuplicateMatches(houseNumber, villageName, name, phone),
    [findDuplicateMatches, houseNumber, villageName, name, phone]
  );

  const handleSubmit = async (printAfterSave: boolean) => {
    if (!validate()) return;

    const dups = findDuplicateMatches(houseNumber, villageName, name, phone);
    if (dups.length > 0) {
      setPendingPrintAfter(printAfterSave);
      setDuplicateMatches(dups);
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
    setDuplicateMatches([]);
    setSaving(true);
    try {
      await onSave({ houseNumber, villageName, name, phone, note }, pendingPrintAfter);
    } finally {
      setSaving(false);
    }
  };

  const handleEditExistingCustomer = (customer: Customer) => {
    setDuplicateMatches([]);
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

      {/* Strict top-to-bottom field order (3.1 -> 3.5) */}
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

        {/* 3.5 หมายเหตุ (Multiline textarea allowing manual Enter newlines anywhere) */}
        <div>
          <label
            htmlFor="cust-note"
            className="block text-[44px] sm:text-[52px] font-extrabold text-stone-800 dark:text-stone-200 mb-2 leading-tight"
          >
            {th.form.noteLabel}
          </label>
          <textarea
            id="cust-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={th.form.notePlaceholder}
            className="w-full min-h-[216px] px-4 py-5 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-[44px] sm:text-[52px] font-bold text-stone-900 dark:text-stone-100 placeholder:text-[32px] sm:placeholder:text-[38px] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 leading-snug resize-y"
          />
        </div>

        {/* Inline duplicate warning showing existing matching records so user can decide */}
        {liveDuplicates.length > 0 && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border-2 border-amber-400 dark:border-amber-700 p-4 sm:p-5 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-10 h-10 text-amber-600 dark:text-amber-400 shrink-0 mt-1" />
              <p className="text-[38px] sm:text-[44px] font-extrabold text-amber-900 dark:text-amber-200 leading-tight break-words">
                {th.form.duplicateInlineHeader(liveDuplicates.length)}
              </p>
            </div>

            <div className="space-y-3">
              {liveDuplicates.map(({ customer: existing, reasons }) => {
                const parts = extractAddressParts(existing);
                return (
                  <div
                    key={`dup-inline-${existing.id}`}
                    className="rounded-xl bg-white dark:bg-stone-900 border border-amber-300 dark:border-amber-800 p-4 space-y-2.5"
                  >
                    <p className="text-[30px] sm:text-[34px] font-extrabold text-amber-700 dark:text-amber-300 leading-snug">
                      {reasons.join(' · ')}
                    </p>
                    <p className="text-[40px] sm:text-[46px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight break-words">
                      {existing.name}
                    </p>
                    <p className="text-[34px] sm:text-[38px] font-bold text-stone-700 dark:text-stone-200 leading-snug break-words">
                      {[parts.houseNumber, parts.villageName].filter(Boolean).join(' · ')}
                    </p>
                    {existing.phone.trim() && (
                      <p className="text-[32px] sm:text-[36px] font-bold text-orange-700 dark:text-orange-400 tabular-nums">
                        {th.customerCard.callLabel} {existing.phone}
                      </p>
                    )}
                    {existing.note.trim() && (
                      <p className="text-[30px] sm:text-[34px] font-semibold text-amber-900 dark:text-amber-200 whitespace-pre-line break-words">
                        {th.customerCard.noteLabel}: {existing.note}
                      </p>
                    )}

                    <div className="pt-1 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleEditExistingCustomer(existing)}
                        className="min-h-[78px] px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[34px] font-extrabold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Pencil className="w-7 h-7 shrink-0" />
                        <span>{th.form.editExistingBtn}</span>
                      </button>

                      {onSelectExisting && (
                        <button
                          type="button"
                          onClick={() => onSelectExisting(existing)}
                          className="min-h-[78px] px-4 py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-100 text-[34px] font-extrabold inline-flex items-center gap-2 cursor-pointer"
                        >
                          <Eye className="w-7 h-7 shrink-0" />
                          <span>{th.form.openExisting}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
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

      {/* Duplicate record confirmation modal with full existing customer comparison list */}
      {duplicateMatches.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-stone-900 p-5 sm:p-6 surface-3d border border-stone-200 dark:border-stone-800 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-start gap-3">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-10 h-10" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[46px] sm:text-[54px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
                  {th.form.duplicateTitle}
                </h3>
                <p className="mt-2 text-[34px] sm:text-[40px] text-stone-600 dark:text-stone-300 leading-snug">
                  {th.form.duplicateModalSubtitle(duplicateMatches.length)}
                </p>
              </div>
            </div>

            {/* Existing duplicate customer details */}
            <div className="mt-4 space-y-3 max-h-[42vh] overflow-y-auto pr-1">
              {duplicateMatches.map(({ customer: existing, reasons }) => {
                const parts = extractAddressParts(existing);
                return (
                  <div
                    key={`dup-modal-${existing.id}`}
                    className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-800 p-4 space-y-2"
                  >
                    <p className="text-[30px] sm:text-[34px] font-extrabold text-amber-700 dark:text-amber-300 leading-snug">
                      {reasons.join(' · ')}
                    </p>
                    <p className="text-[42px] sm:text-[48px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight break-words">
                      {existing.name}
                    </p>
                    <p className="text-[36px] sm:text-[40px] font-bold text-stone-800 dark:text-stone-200 leading-snug break-words">
                      {[parts.houseNumber, parts.villageName].filter(Boolean).join(' · ')}
                    </p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[32px] sm:text-[36px] font-bold text-stone-600 dark:text-stone-300 tabular-nums">
                      {existing.phone.trim() && (
                        <span className="text-orange-700 dark:text-orange-400">
                          {th.customerCard.callLabel} {existing.phone}
                        </span>
                      )}
                      <span>{th.customerCard.printedCount(existing.printCount)}</span>
                    </div>
                    {existing.note.trim() && (
                      <p className="text-[30px] sm:text-[34px] font-semibold text-amber-900 dark:text-amber-200 whitespace-pre-line break-words">
                        {th.customerCard.noteLabel}: {existing.note}
                      </p>
                    )}

                    <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleEditExistingCustomer(existing)}
                        className="btn-3d-primary flex-1 min-h-[84px] px-4 py-2.5 rounded-xl text-white font-extrabold text-[36px] sm:text-[40px] inline-flex items-center justify-center gap-2 text-center leading-snug cursor-pointer"
                      >
                        <Pencil className="w-8 h-8 shrink-0" />
                        <span>{th.form.editExistingBtn}</span>
                      </button>

                      {onSelectExisting && (
                        <button
                          type="button"
                          onClick={() => {
                            setDuplicateMatches([]);
                            onSelectExisting(existing);
                          }}
                          className="btn-3d-secondary flex-1 min-h-[84px] px-4 py-2.5 rounded-xl bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[36px] sm:text-[40px] inline-flex items-center justify-center gap-2 text-center leading-snug cursor-pointer"
                        >
                          <Eye className="w-8 h-8 shrink-0" />
                          <span>{th.form.openExisting}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleConfirmDuplicate}
                className="btn-3d-secondary w-full min-h-[90px] px-4 py-3 rounded-2xl bg-amber-100 dark:bg-amber-950/40 border border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-200 font-extrabold text-[38px] sm:text-[42px] text-center leading-snug cursor-pointer"
              >
                {th.form.confirmSaveDuplicate}
              </button>
              <button
                type="button"
                onClick={() => setDuplicateMatches([])}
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
