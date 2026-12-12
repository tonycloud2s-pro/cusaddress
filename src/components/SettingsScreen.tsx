import React, { useMemo, useRef } from 'react';
import {
  Bluetooth,
  BluetoothConnected,
  Download,
  FileSpreadsheet,
  Moon,
  Printer,
  ShieldCheck,
  Sun,
  Upload,
} from 'lucide-react';
import { th } from '../i18n/th';
import type { PrinterStatusSnapshot } from '../printer/blePrinter';
import type { AppSettings, Customer } from '../types';
import { formatThaiDateTime } from '../utils/time';
import { PWAInstallButton } from './PWAInstallButton';
import { SlipPreview } from './SlipPreview';

interface SettingsScreenProps {
  settings: AppSettings;
  printerStatus: PrinterStatusSnapshot;
  customerCount: number;
  isStoragePersisted: boolean;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onConnectPrinter: () => void;
  onDisconnectPrinter: () => void;
  onTestPrint: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onSelectImportFile: (file: File) => void;
}

const FONT_SCALE_PRESETS = [
  { label: th.settings.fontSmall, value: 0.85 },
  { label: th.settings.fontNormal, value: 1.0 },
  { label: th.settings.fontLarge, value: 1.18 },
  { label: th.settings.fontExtraLarge, value: 1.32 },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  printerStatus,
  customerCount,
  isStoragePersisted,
  onUpdateSettings,
  onConnectPrinter,
  onDisconnectPrinter,
  onTestPrint,
  onExportJson,
  onExportCsv,
  onSelectImportFile,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewCustomer = useMemo<Customer>(
    () => ({
      id: 'preview-sample',
      name: 'พี่ฝน บ้านหลังมุม',
      address: '128/45 ซอย 7\nเฟส 2 (หลังสีครีม รั้วขาว)',
      phone: '081-452-8891',
      note: 'แขวนหน้าประตูรั้วได้เลย ไม่ต้องกดกริ่ง',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      printCount: 14,
      lastPrintedAt: Date.now(),
    }),
    []
  );

  const isConnected = printerStatus.state === 'connected' || printerStatus.state === 'printing';

  return (
    <div className="w-full max-w-6xl mx-auto space-y-5 sm:space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-stone-900 dark:text-stone-100">
          {th.settings.title}
        </h2>
        <div className="sm:hidden">
          <PWAInstallButton compact />
        </div>
      </div>

      {/* 1. Bluetooth Thermal Printer */}
      <section className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 surface-3d border border-stone-200/80 dark:border-stone-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-2xl font-extrabold text-stone-900 dark:text-stone-100">
            {th.settings.printerSection}
          </h3>
          <span
            className={`text-lg font-bold inline-flex items-center gap-2 ${
              isConnected
                ? 'text-emerald-700 dark:text-emerald-400'
                : printerStatus.state === 'unsupported'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            {isConnected ? (
              <BluetoothConnected className="w-5 h-5 shrink-0" />
            ) : (
              <Bluetooth className="w-5 h-5 shrink-0" />
            )}
            <span>
              {isConnected
                ? `${th.printerStatus.connected}${printerStatus.deviceName ? ` (${printerStatus.deviceName})` : ''}`
                : printerStatus.state === 'unsupported'
                  ? th.printerStatus.unsupported
                  : th.printerStatus.disconnected}
            </span>
          </span>
        </div>

        {settings.lastPrinterName && (
          <p className="text-lg text-stone-600 dark:text-stone-300">
            {th.settings.rememberedDevice(settings.lastPrinterName)}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onConnectPrinter}
            disabled={printerStatus.state === 'connecting'}
            className="btn-3d-primary flex-1 min-h-[64px] px-5 rounded-2xl text-white font-extrabold text-xl inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
          >
            <Bluetooth className="w-6 h-6 shrink-0" />
            <span>{th.settings.printerConnectBtn}</span>
          </button>

          <button
            type="button"
            onClick={onTestPrint}
            className="btn-3d-secondary min-h-[64px] px-5 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-bold text-xl inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-6 h-6 text-orange-600 dark:text-orange-400 shrink-0" />
            <span>{th.settings.printerTestBtn}</span>
          </button>

          {isConnected && (
            <button
              type="button"
              onClick={onDisconnectPrinter}
              className="btn-3d-secondary min-h-[64px] px-5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 font-bold text-xl cursor-pointer whitespace-nowrap"
            >
              {th.settings.printerDisconnectBtn}
            </button>
          )}
        </div>

        <p className="text-lg text-stone-600 dark:text-stone-300 leading-relaxed">
          {th.settings.bleNote}
        </p>
      </section>

      {/* 2. Slip Layout + Live Preview */}
      <section className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 surface-3d border border-stone-200/80 dark:border-stone-800">
        <h3 className="text-2xl font-extrabold text-stone-900 dark:text-stone-100 mb-5">
          {th.settings.slipSection}
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            {/* Shop Name */}
            <div>
              <label
                htmlFor="shop-name"
                className="block text-xl font-extrabold text-stone-800 dark:text-stone-200 mb-2"
              >
                {th.settings.shopNameLabel}
              </label>
              <input
                id="shop-name"
                type="text"
                value={settings.shopName}
                onChange={(e) => onUpdateSettings({ shopName: e.target.value })}
                placeholder={th.settings.shopNamePlaceholder}
                className="w-full min-h-[62px] px-4 py-3 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-xl font-semibold text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            {/* Paper Width */}
            <div>
              <span className="block text-xl font-extrabold text-stone-800 dark:text-stone-200 mb-2">
                {th.settings.paperWidthLabel}
              </span>
              <div className="grid grid-cols-2 gap-3">
                {([58, 80] as const).map((w) => {
                  const active = settings.paperWidth === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onUpdateSettings({ paperWidth: w })}
                      className={`min-h-[60px] px-4 rounded-2xl font-extrabold text-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-orange-600 text-white border-orange-700 shadow-md'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 border-stone-200 dark:border-stone-700'
                      }`}
                    >
                      {w === 58 ? th.settings.paper58 : th.settings.paper80}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Font Scale */}
            <div>
              <span className="block text-xl font-extrabold text-stone-800 dark:text-stone-200 mb-2">
                {th.settings.fontScaleLabel}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {FONT_SCALE_PRESETS.map((preset) => {
                  const active = Math.abs(settings.fontScale - preset.value) < 0.05;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => onUpdateSettings({ fontScale: preset.value })}
                      className={`min-h-[56px] px-3 rounded-xl font-bold text-lg border transition-all cursor-pointer ${
                        active
                          ? 'bg-orange-600 text-white border-orange-700 shadow-sm'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 border-stone-200 dark:border-stone-700'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-3 pt-1">
              {[
                {
                  key: 'printPhone' as const,
                  label: th.settings.printPhoneLabel,
                  checked: settings.printPhone,
                },
                {
                  key: 'printNote' as const,
                  label: th.settings.printNoteLabel,
                  checked: settings.printNote,
                },
                {
                  key: 'autoCut' as const,
                  label: th.settings.autoCutLabel,
                  checked: settings.autoCut,
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-4 min-h-[64px] px-4 py-3.5 rounded-2xl bg-stone-50 dark:bg-stone-950/60 border border-stone-200/70 dark:border-stone-800 cursor-pointer"
                >
                  <span className="text-lg sm:text-xl font-bold text-stone-800 dark:text-stone-200 leading-snug">
                    {item.label}
                  </span>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                    className="w-7 h-7 accent-orange-600 rounded cursor-pointer shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <SlipPreview
              customer={previewCustomer}
              settings={settings}
              orderNote={th.slipPreview.orderNoteSample}
            />
          </div>
        </div>
      </section>

      {/* 3. Appearance & Install */}
      <section className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 surface-3d border border-stone-200/80 dark:border-stone-800 space-y-4">
        <h3 className="text-2xl font-extrabold text-stone-900 dark:text-stone-100">
          {th.settings.appearanceSection}
        </h3>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
            className="btn-3d-secondary flex-1 min-h-[64px] px-4 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-bold text-xl inline-flex items-center justify-between cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5">
              {settings.theme === 'dark' ? (
                <Moon className="w-6 h-6 text-amber-400 shrink-0" />
              ) : (
                <Sun className="w-6 h-6 text-orange-600 shrink-0" />
              )}
              <span>{th.settings.darkModeLabel}</span>
            </span>
            <span className="text-lg font-extrabold text-orange-600 dark:text-orange-400">
              {settings.theme === 'dark' ? 'เปิดอยู่' : 'ปิดอยู่'}
            </span>
          </button>

          <div className="sm:w-72">
            <PWAInstallButton />
          </div>
        </div>
      </section>

      {/* 4. Backup & Restore */}
      <section className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 surface-3d border border-stone-200/80 dark:border-stone-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-2xl font-extrabold text-stone-900 dark:text-stone-100">
            {th.settings.backupSection}
          </h3>
          <span className="text-lg font-bold text-stone-600 dark:text-stone-300 tabular-nums">
            {th.home.totalCustomers(customerCount)}
          </span>
        </div>

        <p className="text-lg sm:text-xl text-stone-600 dark:text-stone-300 tabular-nums">
          {settings.lastBackupAt
            ? th.settings.lastBackupLabel(formatThaiDateTime(settings.lastBackupAt))
            : th.settings.neverBackedUp}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={onExportJson}
            className="btn-3d-primary min-h-[64px] px-4 rounded-2xl text-white font-extrabold text-xl inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-6 h-6 shrink-0" />
            <span>{th.settings.exportJsonBtn}</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="btn-3d-secondary min-h-[64px] px-4 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-bold text-xl inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{th.settings.exportCsvBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-3d-secondary min-h-[64px] px-4 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-bold text-xl inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Upload className="w-6 h-6 text-orange-600 dark:text-orange-400 shrink-0" />
            <span>{th.settings.importBtn}</span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.csv,application/json,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onSelectImportFile(file);
            }
            e.target.value = '';
          }}
        />

        <div className="flex items-center gap-2.5 text-base sm:text-lg text-stone-600 dark:text-stone-300 pt-1">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            {isStoragePersisted
              ? th.settings.storagePersistActive
              : th.settings.storagePersistInactive}
          </span>
        </div>
      </section>
    </div>
  );
};
