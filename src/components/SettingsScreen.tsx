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
import type { AppSettings, BleChunkMode, Customer } from '../types';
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

const BLE_CHUNK_OPTIONS: Array<{ value: BleChunkMode; label: string }> = [
  { value: 'auto', label: th.settings.bleChunkAuto },
  { value: 20, label: '20 B' },
  { value: 64, label: '64 B' },
  { value: 128, label: '128 B' },
  { value: 240, label: '240 B' },
];

const BLE_DELAY_OPTIONS = [
  { value: 10, label: th.settings.bleDelayFast },
  { value: 18, label: th.settings.bleDelayNormal },
  { value: 30, label: th.settings.bleDelaySafe },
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
      houseNumber: '128/45 ซอย 7',
      villageName: 'หมู่บ้านพฤกษา เฟส 2 (หลังสีครีม รั้วขาว)',
      name: 'พี่ฝน บ้านหลังมุม',
      address: '128/45 ซอย 7\nหมู่บ้านพฤกษา เฟส 2 (หลังสีครีม รั้วขาว)',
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
        <h2 className="text-[52px] sm:text-[62px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
          {th.settings.title}
        </h2>
        <div className="sm:hidden w-full">
          <PWAInstallButton />
        </div>
      </div>

      {/* 1. Bluetooth Thermal Printer */}
      <section className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 surface-3d border border-stone-200/80 dark:border-stone-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[46px] sm:text-[54px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
            {th.settings.printerSection}
          </h3>
          <span
            className={`text-[36px] sm:text-[42px] font-extrabold inline-flex items-center gap-2.5 leading-snug ${
              isConnected
                ? 'text-emerald-700 dark:text-emerald-400'
                : printerStatus.state === 'unsupported'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            {isConnected ? (
              <BluetoothConnected className="w-9 h-9 shrink-0" />
            ) : (
              <Bluetooth className="w-9 h-9 shrink-0" />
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
          <p className="text-[34px] sm:text-[38px] text-stone-600 dark:text-stone-300 font-medium leading-snug">
            {th.settings.rememberedDevice(settings.lastPrinterName)}
          </p>
        )}

        <div className="flex flex-col sm:flex-row flex-wrap gap-3">
          <button
            type="button"
            onClick={onConnectPrinter}
            disabled={printerStatus.state === 'connecting'}
            className="btn-3d-primary flex-1 min-h-[96px] px-5 py-4 rounded-2xl text-white font-extrabold text-[42px] sm:text-[48px] inline-flex items-center justify-center gap-3 text-center leading-snug cursor-pointer disabled:opacity-60"
          >
            <Bluetooth className="w-10 h-10 shrink-0" />
            <span>{th.settings.printerConnectBtn}</span>
          </button>

          <button
            type="button"
            onClick={onTestPrint}
            className="btn-3d-secondary min-h-[96px] px-5 py-4 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[42px] sm:text-[48px] inline-flex items-center justify-center gap-3 text-center leading-snug cursor-pointer"
          >
            <Printer className="w-10 h-10 text-orange-600 dark:text-orange-400 shrink-0" />
            <span>{th.settings.printerTestBtn}</span>
          </button>

          {isConnected && (
            <button
              type="button"
              onClick={onDisconnectPrinter}
              className="btn-3d-secondary min-h-[96px] px-5 py-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 font-extrabold text-[42px] text-center leading-snug cursor-pointer"
            >
              {th.settings.printerDisconnectBtn}
            </button>
          )}
        </div>

        <p className="text-[32px] sm:text-[36px] text-stone-600 dark:text-stone-300 leading-snug font-medium">
          {th.settings.bleNote}
        </p>

        {/* Adaptive BLE Chunking & Printer Auto-Wake */}
        <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-[38px] sm:text-[44px] font-extrabold text-stone-900 dark:text-stone-100 leading-snug">
              {th.settings.bleTuningTitle}
            </h4>
            <span className="text-[32px] sm:text-[36px] font-extrabold text-orange-700 dark:text-orange-400 tabular-nums leading-snug">
              {th.settings.bleChunkActive(printerStatus.activeChunkSize)}
            </span>
          </div>

          {/* Chunk Size */}
          <div className="space-y-2.5">
            <span className="block text-[34px] sm:text-[38px] font-extrabold text-stone-800 dark:text-stone-200 leading-snug">
              {th.settings.bleChunkLabel}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
              {BLE_CHUNK_OPTIONS.map((opt) => {
                const active = settings.bleChunkSize === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => onUpdateSettings({ bleChunkSize: opt.value })}
                    className={`min-h-[88px] px-3 py-3 rounded-xl font-extrabold text-[32px] sm:text-[36px] border transition-all text-center leading-snug cursor-pointer ${
                      opt.value === 'auto' ? 'col-span-2 sm:col-span-2' : 'col-span-1 sm:col-span-1'
                    } ${
                      active
                        ? 'bg-orange-600 text-white border-orange-700 shadow-sm'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 border-stone-200 dark:border-stone-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[30px] sm:text-[34px] text-stone-600 dark:text-stone-300 leading-snug font-medium">
              {th.settings.bleChunkHint}
            </p>
          </div>

          {/* Packet Delay */}
          <div className="space-y-2.5">
            <span className="block text-[34px] sm:text-[38px] font-extrabold text-stone-800 dark:text-stone-200 leading-snug">
              {th.settings.bleDelayLabel}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {BLE_DELAY_OPTIONS.map((opt) => {
                const active = settings.bleChunkDelayMs === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdateSettings({ bleChunkDelayMs: opt.value })}
                    className={`min-h-[88px] px-3 py-3 rounded-xl font-extrabold text-[32px] sm:text-[36px] border transition-all text-center leading-snug cursor-pointer tabular-nums ${
                      active
                        ? 'bg-orange-600 text-white border-orange-700 shadow-sm'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 border-stone-200 dark:border-stone-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Auto-wake & reconnect between bills */}
          <label className="flex items-center justify-between gap-4 min-h-[96px] px-4 py-4 rounded-2xl bg-stone-50 dark:bg-stone-950/60 border border-stone-200/70 dark:border-stone-800 cursor-pointer">
            <div className="min-w-0 space-y-1">
              <span className="block text-[34px] sm:text-[38px] font-extrabold text-stone-800 dark:text-stone-200 leading-snug">
                {th.settings.bleKeepAwakeLabel}
              </span>
              <span className="block text-[28px] sm:text-[32px] text-stone-600 dark:text-stone-300 leading-snug font-medium">
                {th.settings.bleKeepAwakeHint}
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.bleKeepAwake}
              onChange={(e) => onUpdateSettings({ bleKeepAwake: e.target.checked })}
              className="w-11 h-11 accent-orange-600 rounded cursor-pointer shrink-0"
            />
          </label>
        </div>
      </section>

      {/* 2. Slip Layout + Live Preview */}
      <section className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 surface-3d border border-stone-200/80 dark:border-stone-800">
        <h3 className="text-[46px] sm:text-[54px] font-extrabold text-stone-900 dark:text-stone-100 mb-5 leading-tight">
          {th.settings.slipSection}
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            {/* Shop Name */}
            <div>
              <label
                htmlFor="shop-name"
                className="block text-[40px] sm:text-[46px] font-extrabold text-stone-800 dark:text-stone-200 mb-2 leading-snug"
              >
                {th.settings.shopNameLabel}
              </label>
              <input
                id="shop-name"
                type="text"
                value={settings.shopName}
                onChange={(e) => onUpdateSettings({ shopName: e.target.value })}
                placeholder={th.settings.shopNamePlaceholder}
                className="w-full min-h-[98px] px-4 py-4 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-[42px] sm:text-[48px] font-bold text-stone-900 dark:text-stone-100 placeholder:text-[30px] sm:placeholder:text-[34px] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            {/* Paper Width */}
            <div>
              <span className="block text-[40px] sm:text-[46px] font-extrabold text-stone-800 dark:text-stone-200 mb-2 leading-snug">
                {th.settings.paperWidthLabel}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {([58, 80] as const).map((w) => {
                  const active = settings.paperWidth === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onUpdateSettings({ paperWidth: w })}
                      className={`min-h-[92px] px-4 py-3.5 rounded-2xl font-extrabold text-[38px] sm:text-[44px] border transition-all text-center leading-snug cursor-pointer ${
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
              <span className="block text-[40px] sm:text-[46px] font-extrabold text-stone-800 dark:text-stone-200 mb-2 leading-snug">
                {th.settings.fontScaleLabel}
              </span>
              <div className="grid grid-cols-2 gap-3">
                {FONT_SCALE_PRESETS.map((preset) => {
                  const active = Math.abs(settings.fontScale - preset.value) < 0.05;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => onUpdateSettings({ fontScale: preset.value })}
                      className={`min-h-[88px] px-3 py-3 rounded-xl font-extrabold text-[34px] sm:text-[38px] border transition-all text-center leading-snug cursor-pointer ${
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
                  className="flex items-center justify-between gap-4 min-h-[96px] px-4 py-4 rounded-2xl bg-stone-50 dark:bg-stone-950/60 border border-stone-200/70 dark:border-stone-800 cursor-pointer"
                >
                  <span className="text-[36px] sm:text-[42px] font-bold text-stone-800 dark:text-stone-200 leading-snug">
                    {item.label}
                  </span>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                    className="w-11 h-11 accent-orange-600 rounded cursor-pointer shrink-0"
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
        <h3 className="text-[46px] sm:text-[54px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
          {th.settings.appearanceSection}
        </h3>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
            className="btn-3d-secondary flex-1 min-h-[96px] px-4 py-4 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[38px] sm:text-[44px] inline-flex items-center justify-between gap-3 cursor-pointer"
          >
            <span className="inline-flex items-center gap-3 text-left leading-snug">
              {settings.theme === 'dark' ? (
                <Moon className="w-10 h-10 text-amber-400 shrink-0" />
              ) : (
                <Sun className="w-10 h-10 text-orange-600 shrink-0" />
              )}
              <span>{th.settings.darkModeLabel}</span>
            </span>
            <span className="text-[36px] font-extrabold text-orange-600 dark:text-orange-400 shrink-0">
              {settings.theme === 'dark' ? 'เปิดอยู่' : 'ปิดอยู่'}
            </span>
          </button>

          <div className="sm:w-96">
            <PWAInstallButton />
          </div>
        </div>
      </section>

      {/* 4. Backup & Restore */}
      <section className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 surface-3d border border-stone-200/80 dark:border-stone-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[46px] sm:text-[54px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
            {th.settings.backupSection}
          </h3>
          <span className="text-[36px] sm:text-[40px] font-bold text-stone-600 dark:text-stone-300 tabular-nums">
            {th.home.totalCustomers(customerCount)}
          </span>
        </div>

        <p className="text-[34px] sm:text-[38px] text-stone-600 dark:text-stone-300 tabular-nums font-medium leading-snug">
          {settings.lastBackupAt
            ? th.settings.lastBackupLabel(formatThaiDateTime(settings.lastBackupAt))
            : th.settings.neverBackedUp}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={onExportJson}
            className="btn-3d-primary min-h-[96px] px-4 py-4 rounded-2xl text-white font-extrabold text-[38px] sm:text-[42px] inline-flex items-center justify-center gap-3 text-center leading-snug cursor-pointer"
          >
            <Download className="w-9 h-9 shrink-0" />
            <span>{th.settings.exportJsonBtn}</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="btn-3d-secondary min-h-[96px] px-4 py-4 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[38px] sm:text-[42px] inline-flex items-center justify-center gap-3 text-center leading-snug cursor-pointer"
          >
            <FileSpreadsheet className="w-9 h-9 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{th.settings.exportCsvBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-3d-secondary min-h-[96px] px-4 py-4 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[38px] sm:text-[42px] inline-flex items-center justify-center gap-3 text-center leading-snug cursor-pointer"
          >
            <Upload className="w-9 h-9 text-orange-600 dark:text-orange-400 shrink-0" />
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

        <div className="flex items-start gap-3 text-[32px] sm:text-[36px] text-stone-600 dark:text-stone-300 pt-1 leading-snug">
          <ShieldCheck className="w-9 h-9 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" />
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
