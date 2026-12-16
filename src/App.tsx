import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bluetooth,
  BluetoothConnected,
  CheckCircle2,
  Flame,
  Loader2,
  Plus,
  Search,
  Settings as SettingsIcon,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { CustomerCard } from './components/CustomerCard';
import { CustomerDetailPanel } from './components/CustomerDetailPanel';
import { CustomerFormModal } from './components/CustomerFormModal';
import { GrabFoodOrderPanel } from './components/GrabFoodOrderPanel';
import { NumericKeypad, type NumericKeypadTarget } from './components/NumericKeypad';
import {
  DeleteConfirmModal,
  OrderNoteModal,
  PrintFallbackModal,
  RestoreConfirmModal,
} from './components/Modals';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { SettingsScreen } from './components/SettingsScreen';
import { ThermalPrintSheet } from './components/ThermalPrintSheet';
import {
  addCustomer,
  createSampleCustomers,
  deleteCustomer,
  extractAddressParts,
  getAllCustomers,
  getSettings,
  importCustomersBatch,
  isStoragePersisted,
  normalizeForSearch,
  normalizePhone,
  recordCustomerPrint,
  requestPersistentStorage,
  saveSettings,
  updateCustomer,
} from './db/customerDb';
import { th } from './i18n/th';
import { blePrinter, PrinterError, type PrinterStatusSnapshot } from './printer/blePrinter';
import { canvasToEscPosRaster } from './printer/escPos';
import {
  canvasToPngBlob,
  renderGrabOrderSlipCanvas,
  renderSlipCanvas,
  renderTestSlipCanvas,
} from './printer/slipRenderer';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type Customer,
  type CustomerInput,
  type RestoreMode,
} from './types';
import {
  analyzeRestore,
  exportCustomersCsv,
  exportCustomersJson,
  parseBackupFile,
  shareOrDownloadFile,
  type ParsedBackupResult,
} from './utils/backup';
import { isBackupOverdue } from './utils/time';

type ActiveTab = 'customers' | 'add' | 'settings';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface PendingPrintJob {
  customer?: Customer;
  grabOrderCode?: string;
  orderNote: string;
  isTest?: boolean;
}

interface FallbackModalState {
  job: PendingPrintJob;
  reasonType: 'unsupported' | 'not_connected' | 'ble_error';
  detailMessage?: string;
}

const PAGE_SIZE = 50;
const LAST_PRINTER_STORAGE_KEY = 'dap_last_printer_id';
const LAST_PRINTER_NAME_STORAGE_KEY = 'dap_last_printer_name';

function readCachedStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeCachedStorage(key: string, value: string | null): void {
  try {
    if (value) {
      window.localStorage.setItem(key, value);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('customers');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loadingDb, setLoadingDb] = useState(true);
  const [storagePersisted, setStoragePersisted] = useState(false);

  // Search & pagination
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  // Selection & mobile detail sheet
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  // Modals
  const [orderNoteTarget, setOrderNoteTarget] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [fallbackState, setFallbackState] = useState<FallbackModalState | null>(null);
  const [systemPrintJob, setSystemPrintJob] = useState<PendingPrintJob | null>(null);

  // Restore flow
  const [restoreDraft, setRestoreDraft] = useState<{
    filename: string;
    parsed: ParsedBackupResult;
    mode: RestoreMode;
  } | null>(null);

  // Backup reminder dismissal & optional toggles
  const [reminderDismissed, setReminderDismissed] = useState(false);
  const [showRecentQuickList, setShowRecentQuickList] = useState(false);
  const [showAllCustomers, setShowAllCustomers] = useState(false);

  // Printer status & toast
  const [printerStatus, setPrinterStatus] = useState<PrinterStatusSnapshot>(blePrinter.getSnapshot());
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const grabInputRef = useRef<HTMLInputElement>(null);
  const mainScrollRef = useRef<HTMLElement>(null);
  const lastPrinterIdRef = useRef<string | null>(readCachedStorage(LAST_PRINTER_STORAGE_KEY));
  const lastPrinterNameRef = useRef<string | null>(readCachedStorage(LAST_PRINTER_NAME_STORAGE_KEY));
  const [lockedShellHeight, setLockedShellHeight] = useState<number | null>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [lastPrintedGrabCode, setLastPrintedGrabCode] = useState<string | null>(null);
  const [grabOrderInput, setGrabOrderInput] = useState('');
  const [activeNumericTarget, setActiveNumericTarget] = useState<NumericKeypadTarget>('search');
  const [searchSystemKeyboard, setSearchSystemKeyboard] = useState(false);
  const [grabInputFocused, setGrabInputFocused] = useState(false);
  const baseViewportHeightRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerHeight : 0
  );

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = Date.now();
    setToast({ id, message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Keep refs and localStorage cache synced with saved printer ID & name
  useEffect(() => {
    if (settings.lastPrinterId || settings.lastPrinterName) {
      if (settings.lastPrinterId) {
        lastPrinterIdRef.current = settings.lastPrinterId;
        writeCachedStorage(LAST_PRINTER_STORAGE_KEY, settings.lastPrinterId);
      }
      if (settings.lastPrinterName) {
        lastPrinterNameRef.current = settings.lastPrinterName;
        writeCachedStorage(LAST_PRINTER_NAME_STORAGE_KEY, settings.lastPrinterName);
      }
      blePrinter.setRememberedDevice(lastPrinterIdRef.current, lastPrinterNameRef.current);
    }
  }, [settings.lastPrinterId, settings.lastPrinterName]);

  // Sync adaptive BLE transfer & auto-wake configuration with printer manager
  useEffect(() => {
    blePrinter.configureTransfer({
      chunkSizeMode: settings.bleChunkSize,
      chunkDelayMs: settings.bleChunkDelayMs,
      keepAwake: settings.bleKeepAwake,
    });
  }, [settings.bleChunkSize, settings.bleChunkDelayMs, settings.bleKeepAwake]);

  // Subscribe to BLE printer status + trigger immediate & lifecycle auto-reconnect
  useEffect(() => {
    const unsub = blePrinter.subscribe(setPrinterStatus);
    blePrinter.setRememberedDevice(lastPrinterIdRef.current, lastPrinterNameRef.current);
    void blePrinter.tryAutoReconnect(lastPrinterIdRef.current, {
      deviceName: lastPrinterNameRef.current,
    });

    const handleResumeReconnect = () => {
      blePrinter.onAppForegrounded(lastPrinterIdRef.current, lastPrinterNameRef.current);
    };

    const handleBeforeUnload = () => {
      blePrinter.closeConnectionOnExit();
    };

    window.addEventListener('focus', handleResumeReconnect);
    window.addEventListener('pageshow', handleResumeReconnect);
    window.addEventListener('online', handleResumeReconnect);
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleResumeReconnect);
    document.addEventListener('resume', handleResumeReconnect);

    return () => {
      unsub();
      window.removeEventListener('focus', handleResumeReconnect);
      window.removeEventListener('pageshow', handleResumeReconnect);
      window.removeEventListener('online', handleResumeReconnect);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleResumeReconnect);
      document.removeEventListener('resume', handleResumeReconnect);
    };
  }, []);

  // Initial IndexedDB load + persistent storage request + silent BLE auto-reconnect
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [loadedCustomers, loadedSettings, persisted] = await Promise.all([
          getAllCustomers(),
          getSettings(),
          requestPersistentStorage(),
        ]);

        if (!mounted) return;
        blePrinter.configureTransfer({
          chunkSizeMode: loadedSettings.bleChunkSize,
          chunkDelayMs: loadedSettings.bleChunkDelayMs,
          keepAwake: loadedSettings.bleKeepAwake,
        });
        setCustomers(loadedCustomers);
        setSettings(loadedSettings);
        setStoragePersisted(persisted || (await isStoragePersisted()));

        if (loadedSettings.lastPrinterId || loadedSettings.lastPrinterName) {
          if (loadedSettings.lastPrinterId) {
            lastPrinterIdRef.current = loadedSettings.lastPrinterId;
            writeCachedStorage(LAST_PRINTER_STORAGE_KEY, loadedSettings.lastPrinterId);
          }
          if (loadedSettings.lastPrinterName) {
            lastPrinterNameRef.current = loadedSettings.lastPrinterName;
            writeCachedStorage(LAST_PRINTER_NAME_STORAGE_KEY, loadedSettings.lastPrinterName);
          }
          blePrinter.setRememberedDevice(
            loadedSettings.lastPrinterId,
            loadedSettings.lastPrinterName
          );
          void blePrinter.tryAutoReconnect(loadedSettings.lastPrinterId, {
            deviceName: loadedSettings.lastPrinterName,
          });
        }
      } catch {
        // Proceed gracefully with empty list / default settings if storage is restricted
      } finally {
        if (mounted) setLoadingDb(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Scroll main container to top on tab or detail switch
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [activeTab, mobileDetailOpen]);

  // Keep bottom navigation locked in place even when virtual keyboard opens on mobile
  useEffect(() => {
    const isEditableFocused = () => {
      const el = document.activeElement;
      return el?.tagName === 'INPUT' || el?.tagName === 'TEXTAREA' || el?.tagName === 'SELECT';
    };

    const syncViewportLock = () => {
      const winH = window.innerHeight;
      const vvH = window.visualViewport?.height ?? winH;

      if (!isEditableFocused()) {
        baseViewportHeightRef.current = Math.max(winH, vvH);
        setLockedShellHeight(null);
        setKeyboardInset(0);
        return;
      }

      if (winH > baseViewportHeightRef.current) {
        baseViewportHeightRef.current = winH;
      }

      const inset = Math.max(0, baseViewportHeightRef.current - vvH);
      if (inset > 120) {
        setLockedShellHeight(baseViewportHeightRef.current);
        setKeyboardInset(inset);
      } else {
        setLockedShellHeight(null);
        setKeyboardInset(0);
      }
    };

    const handleOrientationReset = () => {
      window.setTimeout(() => {
        baseViewportHeightRef.current = window.innerHeight;
        syncViewportLock();
      }, 250);
    };

    const handleFocusOut = () => {
      window.setTimeout(syncViewportLock, 120);
    };

    window.addEventListener('resize', syncViewportLock);
    window.addEventListener('orientationchange', handleOrientationReset);
    window.visualViewport?.addEventListener('resize', syncViewportLock);
    document.addEventListener('focusin', syncViewportLock);
    document.addEventListener('focusout', handleFocusOut);

    return () => {
      window.removeEventListener('resize', syncViewportLock);
      window.removeEventListener('orientationchange', handleOrientationReset);
      window.visualViewport?.removeEventListener('resize', syncViewportLock);
      document.removeEventListener('focusin', syncViewportLock);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  // Debounce search query (90ms for instant feel without lag on 5000+ rows)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setVisibleLimit(PAGE_SIZE);
    }, 90);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Precompute normalized search strings (with houseNumber + digits prioritized) for thousands of customers
  const searchableCustomers = useMemo(() => {
    return customers.map((c) => {
      const parts = extractAddressParts(c);
      const normHouse = normalizeForSearch(parts.houseNumber);
      const normAddress = normalizeForSearch(c.address);
      return {
        customer: c,
        normHouse,
        normHouseDigits: normHouse.replace(/\D/g, ''),
        normVillage: normalizeForSearch(parts.villageName),
        normName: normalizeForSearch(c.name),
        normAddress,
        normAddressDigits: normAddress.replace(/\D/g, ''),
        normPhone: normalizePhone(c.phone),
        normNote: normalizeForSearch(c.note),
      };
    });
  }, [customers]);

  const hasSearchQuery = normalizeForSearch(debouncedSearch).length > 0;

  const filteredCustomers = useMemo(() => {
    const q = normalizeForSearch(debouncedSearch);
    if (!q) return [];
    const qPhone = normalizePhone(debouncedSearch);
    const qDigits = q.replace(/\D/g, '');
    const isDigitsOnlyQuery = qDigits.length > 0 && qDigits === q;

    const housePrefixMatches: Customer[] = [];
    const otherMatches: Customer[] = [];

    for (const entry of searchableCustomers) {
      if (
        entry.normHouse.startsWith(q) ||
        (isDigitsOnlyQuery && entry.normHouseDigits.startsWith(qDigits))
      ) {
        housePrefixMatches.push(entry.customer);
      } else if (
        entry.normHouse.includes(q) ||
        entry.normVillage.includes(q) ||
        entry.normName.includes(q) ||
        entry.normAddress.includes(q) ||
        entry.normNote.includes(q) ||
        (isDigitsOnlyQuery &&
          (entry.normHouseDigits.includes(qDigits) ||
            entry.normAddressDigits.includes(qDigits))) ||
        (qPhone && entry.normPhone.includes(qPhone))
      ) {
        otherMatches.push(entry.customer);
      }
    }
    return [...housePrefixMatches, ...otherMatches];
  }, [searchableCustomers, debouncedSearch]);

  const visibleCustomers = useMemo(
    () => filteredCustomers.slice(0, visibleLimit),
    [filteredCustomers, visibleLimit]
  );

  // Frequent / Recently printed quick-access customers (top 4)
  const frequentCustomers = useMemo(() => {
    return [...customers]
      .filter((c) => c.printCount > 0 || c.lastPrintedAt !== null)
      .sort((a, b) => {
        const timeA = a.lastPrintedAt ?? 0;
        const timeB = b.lastPrintedAt ?? 0;
        if (timeB !== timeA) return timeB - timeA;
        return b.printCount - a.printCount;
      })
      .slice(0, 4);
  }, [customers]);

  // All customers sorted ascending (smallest to largest) by house number, village, then name
  const sortedAllCustomers = useMemo(() => {
    const collator = new Intl.Collator('th', { numeric: true, sensitivity: 'base' });
    return [...customers].sort((a, b) => {
      const pa = extractAddressParts(a);
      const pb = extractAddressParts(b);
      const houseCmp = collator.compare(pa.houseNumber, pb.houseNumber);
      if (houseCmp !== 0) return houseCmp;
      const villageCmp = collator.compare(pa.villageName, pb.villageName);
      if (villageCmp !== 0) return villageCmp;
      return collator.compare(a.name, b.name);
    });
  }, [customers]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) ?? null,
    [customers, selectedCustomerId]
  );

  const handleUpdateSettings = useCallback(async (partial: Partial<AppSettings>) => {
    const next = await saveSettings(partial);
    setSettings(next);
  }, []);

  const handleConnectPrinter = useCallback(async (): Promise<boolean> => {
    try {
      const device = await blePrinter.connect();
      lastPrinterIdRef.current = device.id;
      lastPrinterNameRef.current = device.name;
      writeCachedStorage(LAST_PRINTER_STORAGE_KEY, device.id);
      writeCachedStorage(LAST_PRINTER_NAME_STORAGE_KEY, device.name);
      await handleUpdateSettings({
        lastPrinterId: device.id,
        lastPrinterName: device.name,
      });
      showToast(`${th.printerStatus.connected} (${device.name})`, 'success');
      return true;
    } catch (err) {
      if (err instanceof PrinterError && err.code === 'CANCELLED') {
        return false;
      }
      if (err instanceof PrinterError && err.code === 'UNSUPPORTED') {
        showToast(th.printerStatus.unsupported, 'error');
        return false;
      }
      showToast(th.printFlow.bleErrorReason, 'error');
      return false;
    }
  }, [handleUpdateSettings, showToast]);

  const executePrintJob = useCallback(
    async (job: PendingPrintJob) => {
      if (!blePrinter.isBluetoothSupported()) {
        setFallbackState({ job, reasonType: 'unsupported' });
        return;
      }

      const ready = await blePrinter.ensureConnected(
        settings.lastPrinterId ?? lastPrinterIdRef.current,
        settings.lastPrinterName ?? lastPrinterNameRef.current
      );
      if (!ready) {
        if (settings.lastPrinterId || lastPrinterIdRef.current) {
          const manualConnected = await handleConnectPrinter();
          if (!manualConnected) {
            setFallbackState({ job, reasonType: 'not_connected' });
            return;
          }
        } else {
          setFallbackState({ job, reasonType: 'not_connected' });
          return;
        }
      }

      try {
        const canvas = job.grabOrderCode
          ? await renderGrabOrderSlipCanvas(job.grabOrderCode, settings)
          : job.isTest
            ? await renderTestSlipCanvas(settings)
            : job.customer
              ? await renderSlipCanvas({
                  customer: job.customer,
                  settings,
                  orderNote: job.orderNote,
                })
              : (() => {
                  throw new Error('Missing print target');
                })();

        const bytes = canvasToEscPosRaster(canvas, {
          autoCut: settings.autoCut,
          feedLines: 1,
        });

        await blePrinter.sendBytes(bytes);

        if (job.grabOrderCode) {
          setLastPrintedGrabCode(job.grabOrderCode);
          showToast(th.grabFood.printedToast(job.grabOrderCode), 'success');
        } else if (!job.isTest && job.customer) {
          const updated = await recordCustomerPrint(job.customer.id);
          if (updated) {
            setCustomers((prev) =>
              prev.map((c) => (c.id === updated.id ? updated : c))
            );
          }
          const displayName =
            job.customer.name.trim() ||
            extractAddressParts(job.customer).houseNumber ||
            job.customer.address;
          showToast(th.printFlow.successToast(displayName), 'success');
        } else {
          showToast(th.printFlow.testSuccessToast, 'success');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : undefined;
        setFallbackState({
          job,
          reasonType: err instanceof PrinterError && err.code === 'UNSUPPORTED' ? 'unsupported' : 'ble_error',
          detailMessage: msg,
        });
      }
    },
    [handleConnectPrinter, settings, showToast]
  );

  const handleQuickPrint = useCallback(
    (customer: Customer) => {
      void executePrintJob({ customer, orderNote: '' });
    },
    [executePrintJob]
  );

  const handlePrintGrabOrder = useCallback(
    (orderCode: string) => {
      const clean = orderCode.trim();
      if (!clean) {
        showToast(th.grabFood.emptyOrderToast, 'error');
        return;
      }
      void executePrintJob({ grabOrderCode: clean, orderNote: '' });
    },
    [executePrintJob, showToast]
  );

  const handleKeypadSelectTarget = useCallback((target: NumericKeypadTarget) => {
    setActiveNumericTarget(target);
    if (target === 'grab') {
      setSearchSystemKeyboard(false);
      searchInputRef.current?.blur();
      grabInputRef.current?.focus();
    } else {
      searchInputRef.current?.focus();
    }
  }, []);

  const handleKeypadKeyPress = useCallback(
    (char: string) => {
      setSearchSystemKeyboard(false);
      if (activeNumericTarget === 'grab') {
        if (char === '/') return;
        setGrabOrderInput((prev) => prev + char);
        grabInputRef.current?.focus();
      } else {
        setSearchInput((prev) => prev + char);
        searchInputRef.current?.focus();
      }
    },
    [activeNumericTarget]
  );

  const handleKeypadBackspace = useCallback(() => {
    if (activeNumericTarget === 'grab') {
      setGrabOrderInput((prev) => prev.slice(0, -1));
      grabInputRef.current?.focus();
    } else {
      setSearchInput((prev) => prev.slice(0, -1));
      searchInputRef.current?.focus();
    }
  }, [activeNumericTarget]);

  const handleKeypadClearActive = useCallback(() => {
    if (activeNumericTarget === 'grab') {
      setGrabOrderInput('');
      grabInputRef.current?.focus();
    } else {
      setSearchInput('');
      setDebouncedSearch('');
      setVisibleLimit(PAGE_SIZE);
      searchInputRef.current?.focus();
    }
  }, [activeNumericTarget]);

  const handleToggleSystemKeyboard = useCallback(() => {
    setSearchSystemKeyboard((prev) => {
      const next = !prev;
      if (next) {
        setActiveNumericTarget('search');
        window.setTimeout(() => {
          searchInputRef.current?.focus();
        }, 30);
      }
      return next;
    });
  }, []);

  const handleKeypadPrintGrab = useCallback(() => {
    const normalized = grabOrderInput.trim().replace(/^gf-/i, '').trim();
    if (!normalized) {
      handlePrintGrabOrder('');
      return;
    }
    handlePrintGrabOrder(`GF-${normalized}`);
  }, [grabOrderInput, handlePrintGrabOrder]);

  const handleTestPrint = useCallback(() => {
    const testCustomer: Customer = {
      id: 'test-print',
      houseNumber: '99/123 ซอย 5',
      villageName: 'หมู่บ้านตัวอย่าง เฟส 1',
      name: 'ทดสอบเครื่องพิมพ์ (Test)',
      address: '99/123 ซอย 5\nหมู่บ้านตัวอย่าง เฟส 1',
      phone: '081-234-5678',
      note: 'วางหน้าประตูได้เลย',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      printCount: 1,
      lastPrintedAt: Date.now(),
    };
    void executePrintJob({
      customer: testCustomer,
      orderNote: '2 กล่อง · จ่ายเงินแล้ว',
      isTest: true,
    });
  }, [executePrintJob]);

  const handleRetryFromFallback = useCallback(async () => {
    if (!fallbackState) return;
    const job = fallbackState.job;
    const ok = await handleConnectPrinter();
    if (ok) {
      setFallbackState(null);
      await executePrintJob(job);
    }
  }, [fallbackState, handleConnectPrinter, executePrintJob]);

  const handleSystemPrintFallback = useCallback(async () => {
    if (!fallbackState) return;
    const job = fallbackState.job;
    setSystemPrintJob(job);

    if (!job.isTest && !job.grabOrderCode && job.customer) {
      const updated = await recordCustomerPrint(job.customer.id);
      if (updated) {
        setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      }
    }

    setTimeout(() => {
      window.print();
    }, 120);
  }, [fallbackState]);

  const handleShareImageFallback = useCallback(async () => {
    if (!fallbackState) return;
    const job = fallbackState.job;
    const canvas = job.grabOrderCode
      ? await renderGrabOrderSlipCanvas(job.grabOrderCode, settings)
      : job.isTest
        ? await renderTestSlipCanvas(settings)
        : job.customer
          ? await renderSlipCanvas({
              customer: job.customer,
              settings,
              orderNote: job.orderNote,
            })
          : (() => {
              throw new Error('Missing print target');
            })();
    const blob = await canvasToPngBlob(canvas);
    const baseLabel =
      job.grabOrderCode ||
      job.customer?.name.trim() ||
      (job.customer ? extractAddressParts(job.customer).houseNumber : '') ||
      'slip';
    const safeName = baseLabel.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 32) || 'slip';
    const filePrefix = job.grabOrderCode ? 'grab' : 'address';
    await shareOrDownloadFile(blob, `${filePrefix}-${safeName}.png`, baseLabel);
    showToast(th.printFlow.imageSavedToast, 'success');
  }, [fallbackState, settings, showToast]);

  const handleSaveCustomer = useCallback(
    async (input: CustomerInput, printAfterSave: boolean) => {
      if (editingCustomer) {
        const updated = await updateCustomer(editingCustomer.id, input);
        if (updated) {
          setCustomers((prev) =>
            prev.map((c) => (c.id === updated.id ? updated : c))
          );
          setSelectedCustomerId(updated.id);
          showToast(th.form.updatedToast, 'success');
        }
        setEditingCustomer(null);
        setActiveTab('customers');
      } else {
        const created = await addCustomer(input);
        setCustomers((prev) => [created, ...prev]);
        setSelectedCustomerId(created.id);
        const query = created.houseNumber || created.name;
        setSearchInput(query);
        setDebouncedSearch(query);
        showToast(th.form.savedToast, 'success');
        setActiveTab('customers');
        if (printAfterSave) {
          void executePrintJob({ customer: created, orderNote: '' });
        }
      }
    },
    [editingCustomer, executePrintJob, showToast]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    await deleteCustomer(targetId);
    setCustomers((prev) => {
      const next = prev.filter((c) => c.id !== targetId);
      if (selectedCustomerId === targetId) {
        setSelectedCustomerId(null);
        setMobileDetailOpen(false);
      }
      return next;
    });
    setDeleteTarget(null);
    showToast(th.deleteModal.deletedToast, 'info');
  }, [deleteTarget, selectedCustomerId, showToast]);

  const handleLoadSamples = useCallback(async () => {
    const samples = createSampleCustomers();
    const merged = await importCustomersBatch(samples, 'merge');
    setCustomers(merged);
    showToast(th.emptyState.sampleLoadedToast, 'success');
  }, [showToast]);

  const handleExportJson = useCallback(async () => {
    await exportCustomersJson(customers);
    await handleUpdateSettings({ lastBackupAt: Date.now() });
    showToast('ส่งออกไฟล์สำรองข้อมูล (.JSON) แล้ว', 'success');
  }, [customers, handleUpdateSettings, showToast]);

  const handleExportCsv = useCallback(async () => {
    await exportCustomersCsv(customers);
    await handleUpdateSettings({ lastBackupAt: Date.now() });
    showToast('ส่งออกไฟล์ Excel (.CSV) แล้ว', 'success');
  }, [customers, handleUpdateSettings, showToast]);

  const handleSelectImportFile = useCallback(
    async (file: File) => {
      try {
        const parsed = await parseBackupFile(file);
        if (parsed.customers.length === 0) {
          showToast(th.settings.restoreInvalidFile, 'error');
          return;
        }
        setRestoreDraft({
          filename: file.name,
          parsed,
          mode: 'merge',
        });
      } catch {
        showToast(th.settings.restoreInvalidFile, 'error');
      }
    },
    [showToast]
  );

  const restoreAnalysis = useMemo(() => {
    if (!restoreDraft) return null;
    return analyzeRestore(customers, restoreDraft.parsed, restoreDraft.mode);
  }, [restoreDraft, customers]);

  const handleConfirmRestore = useCallback(async () => {
    if (!restoreDraft || !restoreAnalysis) return;
    const nextList = await importCustomersBatch(restoreAnalysis.validCustomers, restoreDraft.mode);
    setCustomers(nextList);
    setSelectedCustomerId(null);
    const count = restoreAnalysis.validCustomers.length;
    setRestoreDraft(null);
    setActiveTab('customers');
    showToast(th.settings.restoreSuccessToast(count), 'success');
  }, [restoreDraft, restoreAnalysis, showToast]);

  const isPrinterReady = printerStatus.state === 'connected' || printerStatus.state === 'printing';
  const showBackupReminder =
    !loadingDb &&
    customers.length > 0 &&
    !reminderDismissed &&
    isBackupOverdue(settings.lastBackupAt, 7);

  return (
    <div
      style={lockedShellHeight ? { height: `${lockedShellHeight}px` } : undefined}
      className="h-full w-full flex flex-col overflow-hidden bg-[#FAF8F5] dark:bg-[#141210] text-stone-900 dark:text-stone-100"
    >
      <OfflineIndicator />

      {/* Locked Top Bar */}
      <header className="shrink-0 z-30 min-h-[76px] py-2.5 w-full bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800 px-3 sm:px-6 lg:px-8">
        <div className="w-full h-full flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-4">
          {/* Zone 1: Brand */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('customers');
              setMobileDetailOpen(false);
            }}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <span className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Flame className="w-7 h-7" />
            </span>
            <span className="text-[32px] sm:text-[38px] font-extrabold tracking-tight truncate whitespace-nowrap">
              {th.appName}
            </span>
          </button>

          {/* Zone 2: Desktop/Tablet Navigation */}
          <nav className="hidden lg:flex items-center gap-2">
            {(
              [
                { id: 'customers', label: th.nav.customers, icon: Users },
                { id: 'add', label: th.nav.add, icon: UserPlus },
                { id: 'settings', label: th.nav.settings, icon: SettingsIcon },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'add') setEditingCustomer(null);
                    setActiveTab(item.id);
                    setMobileDetailOpen(false);
                  }}
                  className={`min-h-[60px] px-5 rounded-xl text-[28px] font-extrabold inline-flex items-center gap-2.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-orange-600 text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                  }`}
                >
                  <Icon className="w-7 h-7 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Real Bluetooth Status + Optional Install */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>

            <button
              type="button"
              onClick={() => {
                if (isPrinterReady) {
                  setActiveTab('settings');
                } else {
                  void handleConnectPrinter();
                }
              }}
              className={`min-h-[62px] px-4 rounded-xl border text-[26px] sm:text-[30px] font-extrabold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isPrinterReady
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : printerStatus.state === 'connecting' || printerStatus.state === 'reconnecting'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                    : 'bg-stone-100 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-orange-50 dark:hover:bg-orange-950/30'
              }`}
            >
              {printerStatus.state === 'connecting' ||
              printerStatus.state === 'reconnecting' ||
              printerStatus.state === 'printing' ? (
                <Loader2 className="w-7 h-7 animate-spin shrink-0" />
              ) : isPrinterReady ? (
                <BluetoothConnected className="w-7 h-7 shrink-0" />
              ) : (
                <Bluetooth className="w-7 h-7 shrink-0" />
              )}
              <span className="max-w-full sm:max-w-[260px] truncate">
                {printerStatus.state === 'printing'
                  ? th.printerStatus.printing
                  : printerStatus.state === 'reconnecting'
                    ? th.printerStatus.reconnecting
                    : printerStatus.state === 'connecting'
                      ? th.printerStatus.connecting
                      : isPrinterReady
                        ? printerStatus.deviceName || th.printerStatus.connected
                        : printerStatus.state === 'unsupported'
                          ? th.printerStatus.unsupported
                          : th.printerStatus.connectAction}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Workspace: Scrollable Main App above + Permanent Numeric Keypad docked at bottom */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Upper Scrollable Customer Address Print Card + Attached GrabFood Card */}
        <main
          ref={mainScrollRef}
          style={
            keyboardInset > 0 && !grabInputFocused
              ? { paddingBottom: `${Math.max(24, keyboardInset - 140)}px` }
              : undefined
          }
          onFocusCapture={(e) => {
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
              window.setTimeout(() => {
                target.scrollIntoView({ block: 'center', behavior: 'smooth' });
              }, 150);
            }
          }}
          className="flex-1 min-h-0 w-full overflow-y-auto overscroll-y-contain px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-4 pb-4"
        >
        {activeTab === 'customers' && (
          <>
            {/* Mobile Detail Full View */}
            {mobileDetailOpen && selectedCustomer ? (
              <div className="lg:hidden">
                <CustomerDetailPanel
                  customer={selectedCustomer}
                  settings={settings}
                  isPrinting={printerStatus.state === 'printing'}
                  onBack={() => setMobileDetailOpen(false)}
                  onQuickPrint={handleQuickPrint}
                  onPrintWithNote={(c) => setOrderNoteTarget(c)}
                  onEdit={(c) => {
                    setEditingCustomer(c);
                    setActiveTab('add');
                  }}
                  onDelete={(c) => setDeleteTarget(c)}
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
                {/* Left Column: Customer Address Print Card + GrabFood Card attached below */}
                <div className="lg:col-span-7 space-y-3 sm:space-y-4">
                  {/* Card 1: Customer Address Search & Print Card */}
                  <section
                    aria-label={th.home.customerCardTitle}
                    onClick={() => setActiveNumericTarget('search')}
                    className={`rounded-3xl p-4 sm:p-6 surface-3d border-2 transition-colors space-y-3 sm:space-y-4 ${
                      activeNumericTarget === 'search'
                        ? 'bg-white dark:bg-stone-900 border-orange-400 dark:border-orange-500 ring-4 ring-orange-500/15'
                        : 'bg-white dark:bg-stone-900 border-stone-200/80 dark:border-stone-800'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="text-[28px] sm:text-[34px] font-extrabold text-orange-700 dark:text-orange-400 leading-none">
                        {th.home.customerCardTitle}
                      </h2>
                      {!loadingDb && (
                        <span className="text-[22px] sm:text-[26px] font-bold text-stone-500 dark:text-stone-400 tabular-nums leading-none">
                          {th.home.totalCustomers(customers.length)}
                        </span>
                      )}
                    </div>

                    {/* Search Bar + Clear ("ลบ") button */}
                    <div className="flex items-stretch gap-2.5 sm:gap-3.5">
                      <div className="relative flex-1 min-w-0">
                        <Search className="w-10 h-10 sm:w-11 sm:h-11 text-orange-600 dark:text-orange-400 absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          readOnly={!searchSystemKeyboard}
                          inputMode={searchSystemKeyboard ? 'text' : 'none'}
                          enterKeyHint={searchSystemKeyboard ? 'search' : undefined}
                          value={searchInput}
                          onChange={(e) => setSearchInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (searchSystemKeyboard || e.ctrlKey || e.metaKey || e.altKey) return;
                            if (/^[0-9/-]$/.test(e.key)) {
                              e.preventDefault();
                              setSearchInput((prev) => `${prev}${e.key}`);
                            } else if (e.key === 'Backspace') {
                              e.preventDefault();
                              setSearchInput((prev) => prev.slice(0, -1));
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              setSearchInput('');
                              setDebouncedSearch('');
                              setVisibleLimit(PAGE_SIZE);
                            }
                          }}
                          onFocus={() => setActiveNumericTarget('search')}
                          onBlur={() => setSearchSystemKeyboard(false)}
                          placeholder={th.search.placeholder}
                          aria-label={th.search.placeholder}
                          className={`w-full min-h-[96px] sm:min-h-[112px] pl-15 sm:pl-18 pr-4 py-3.5 rounded-2xl bg-stone-50 dark:bg-stone-950 border-2 border-orange-300 dark:border-stone-700 text-[40px] min-[400px]:text-[46px] sm:text-[56px] font-extrabold text-stone-900 dark:text-stone-100 placeholder:text-[26px] min-[400px]:placeholder:text-[30px] sm:placeholder:text-[34px] placeholder:font-bold placeholder:text-stone-400 focus:outline-none focus:ring-4 focus:ring-orange-500/30 focus:border-orange-500 leading-none ${
                            searchSystemKeyboard ? '' : 'caret-transparent cursor-pointer'
                          }`}
                        />
                      </div>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSearchInput('');
                          setDebouncedSearch('');
                          setVisibleLimit(PAGE_SIZE);
                          setActiveNumericTarget('search');
                          searchInputRef.current?.focus();
                        }}
                        aria-label={th.search.clear}
                        title={th.search.clear}
                        className={`shrink-0 min-h-[96px] sm:min-h-[112px] px-4.5 sm:px-6 rounded-2xl border-2 font-extrabold text-[28px] sm:text-[34px] inline-flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                          searchInput
                            ? 'bg-red-600 hover:bg-red-700 border-red-700 text-white shadow-sm'
                            : 'bg-stone-100 dark:bg-stone-800 border-stone-300 dark:border-stone-700 text-stone-500 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
                        }`}
                      >
                        <X className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
                        <span className="leading-none">ลบ</span>
                      </button>
                    </div>

                    {/* Compact quick list buttons right inside Customer Print Card */}
                    {!loadingDb && customers.length > 0 && !hasSearchQuery && (
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowAllCustomers((prev) => {
                              const next = !prev;
                              if (next) {
                                setShowRecentQuickList(false);
                                setVisibleLimit(PAGE_SIZE);
                              }
                              return next;
                            });
                          }}
                          className="btn-3d-secondary flex-1 min-w-[160px] min-h-[56px] sm:min-h-[64px] px-4 py-2 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 text-[24px] sm:text-[28px] font-extrabold inline-flex items-center justify-center gap-2 text-center leading-tight cursor-pointer"
                        >
                          <Users className="w-6 h-6 text-orange-600 dark:text-orange-400 shrink-0" />
                          <span className="truncate">
                            {showAllCustomers
                              ? th.search.hideAllBtn
                              : th.search.showAllBtn(customers.length)}
                          </span>
                        </button>

                        {frequentCustomers.length > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowRecentQuickList((prev) => {
                                const next = !prev;
                                if (next) setShowAllCustomers(false);
                                return next;
                              });
                            }}
                            className={`min-h-[56px] sm:min-h-[64px] px-4 py-2 rounded-xl border text-[24px] sm:text-[28px] font-extrabold text-center leading-tight cursor-pointer transition-colors ${
                              showRecentQuickList
                                ? 'bg-orange-100 dark:bg-orange-950/50 border-orange-400 text-orange-800 dark:text-orange-300'
                                : 'bg-stone-50 dark:bg-stone-800/60 border-stone-200 dark:border-stone-700 text-orange-700 dark:text-orange-400 hover:bg-orange-50'
                            }`}
                          >
                            {showRecentQuickList ? th.search.hideRecentBtn : th.search.showRecentBtn}
                          </button>
                        )}
                      </div>
                    )}
                  </section>

                  {/* 7-Day Backup Reminder Banner */}
                  {showBackupReminder && !debouncedSearch && (
                    <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="w-8 h-8 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-[26px] sm:text-[30px] font-extrabold text-amber-900 dark:text-amber-200 leading-tight">
                            {th.home.backupReminderTitle}
                          </p>
                          <p className="text-[22px] sm:text-[26px] text-amber-800 dark:text-amber-300/90 mt-1 leading-snug">
                            {th.home.backupReminderDesc}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setActiveTab('settings')}
                          className="min-h-[56px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[24px] sm:text-[28px] font-extrabold text-center leading-snug cursor-pointer"
                        >
                          {th.home.backupNow}
                        </button>
                        <button
                          type="button"
                          onClick={() => setReminderDismissed(true)}
                          className="min-h-[56px] px-3 py-2 text-[24px] sm:text-[28px] font-bold text-amber-800 dark:text-amber-300 text-center leading-snug cursor-pointer"
                        >
                          {th.home.dismissReminder}
                        </button>
                      </div>
                    </div>
                  )}

                  {loadingDb ? (
                    <div className="bg-white dark:bg-stone-900 rounded-3xl p-8 text-center surface-3d border border-stone-200/80 dark:border-stone-800">
                      <Loader2 className="w-12 h-12 animate-spin text-orange-600 mx-auto" />
                    </div>
                  ) : customers.length === 0 ? (
                    /* Helpful First-Time Empty State */
                    <div className="bg-white dark:bg-stone-900 rounded-3xl p-5 sm:p-6 text-center surface-3d border border-stone-200/80 dark:border-stone-800 space-y-4">
                      <h3 className="text-[36px] sm:text-[44px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
                        {th.emptyState.title}
                      </h3>
                      <p className="text-[26px] sm:text-[32px] text-stone-600 dark:text-stone-300 max-w-xl mx-auto leading-snug">
                        {th.emptyState.description}
                      </p>
                      <div className="pt-1 flex flex-col sm:flex-row gap-3 justify-center">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCustomer(null);
                            setActiveTab('add');
                          }}
                          className="btn-3d-primary min-h-[72px] px-5 py-3 rounded-2xl text-white font-extrabold text-[28px] sm:text-[34px] inline-flex items-center justify-center gap-2 text-center leading-snug cursor-pointer"
                        >
                          <Plus className="w-8 h-8 shrink-0" />
                          <span>{th.emptyState.addFirstBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleLoadSamples()}
                          className="btn-3d-secondary min-h-[72px] px-5 py-3 rounded-2xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-bold text-[26px] sm:text-[32px] text-center leading-snug cursor-pointer"
                        >
                          {th.emptyState.loadSampleBtn}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {!hasSearchQuery ? (
                        <>
                          {showAllCustomers && (
                            <section className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                                <h2 className="text-[32px] sm:text-[38px] font-extrabold text-stone-700 dark:text-stone-200 leading-tight">
                                  {th.home.allCustomersTitle} · {th.home.totalCustomers(customers.length)}
                                </h2>
                                <button
                                  type="button"
                                  onClick={() => setShowAllCustomers(false)}
                                  className="min-h-[48px] px-2 text-[26px] sm:text-[30px] font-bold text-stone-500 dark:text-stone-400 hover:underline cursor-pointer"
                                >
                                  {th.search.hideAllBtn}
                                </button>
                              </div>

                              <div className="space-y-2.5">
                                {sortedAllCustomers.slice(0, visibleLimit).map((customer) => (
                                  <CustomerCard
                                    key={`all-${customer.id}`}
                                    customer={customer}
                                    compact
                                    isSelected={customer.id === selectedCustomerId}
                                    isPrinting={printerStatus.state === 'printing'}
                                    onSelect={(c) => {
                                      setSelectedCustomerId(c.id);
                                      if (window.innerWidth < 1024) {
                                        setMobileDetailOpen(true);
                                      }
                                    }}
                                    onQuickPrint={handleQuickPrint}
                                    onPrintWithNote={(c) => setOrderNoteTarget(c)}
                                  />
                                ))}

                                {sortedAllCustomers.length > visibleLimit && (
                                  <button
                                    type="button"
                                    onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                                    className="btn-3d-secondary w-full min-h-[76px] px-4 py-3 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[32px] sm:text-[38px] text-center leading-snug cursor-pointer"
                                  >
                                    {th.search.loadMore(sortedAllCustomers.length - visibleLimit)}
                                  </button>
                                )}
                              </div>
                            </section>
                          )}

                          {showRecentQuickList && frequentCustomers.length > 0 && (
                            <section className="space-y-3">
                              <h2 className="text-[32px] sm:text-[38px] font-extrabold text-stone-700 dark:text-stone-200 px-1 leading-tight">
                                {th.home.frequentTitle}
                              </h2>
                              <div className="space-y-3">
                                {frequentCustomers.map((customer) => (
                                  <CustomerCard
                                    key={`recent-${customer.id}`}
                                    customer={customer}
                                    isSelected={customer.id === selectedCustomerId}
                                    isPrinting={printerStatus.state === 'printing'}
                                    onSelect={(c) => {
                                      setSelectedCustomerId(c.id);
                                      if (window.innerWidth < 1024) {
                                        setMobileDetailOpen(true);
                                      }
                                    }}
                                    onQuickPrint={handleQuickPrint}
                                    onPrintWithNote={(c) => setOrderNoteTarget(c)}
                                  />
                                ))}
                              </div>
                            </section>
                          )}
                        </>
                      ) : (
                        <>
                          {/* Search Count Header */}
                          <div className="flex items-center justify-between px-1">
                            <h2 className="text-[30px] sm:text-[36px] font-extrabold text-stone-700 dark:text-stone-200 leading-tight">
                              {th.search.resultsCount(visibleCustomers.length, filteredCustomers.length)}
                            </h2>
                          </div>

                          {filteredCustomers.length === 0 ? (
                            <div className="bg-white dark:bg-stone-900 rounded-3xl p-5 text-center surface-3d border border-stone-200/80 dark:border-stone-800 space-y-3">
                              <h3 className="text-[36px] sm:text-[42px] font-extrabold text-stone-900 dark:text-stone-100 leading-tight">
                                {th.search.noResultsTitle}
                              </h3>
                              <p className="text-[26px] sm:text-[30px] text-stone-600 dark:text-stone-300 leading-snug">
                                {th.search.noResultsDesc}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCustomer(null);
                                  setActiveTab('add');
                                }}
                                className="btn-3d-primary min-h-[76px] px-5 py-3 rounded-2xl text-white font-extrabold text-[30px] sm:text-[36px] inline-flex items-center justify-center gap-2.5 text-center leading-snug cursor-pointer break-words"
                              >
                                <UserPlus className="w-8 h-8 shrink-0" />
                                <span>{th.search.addWithSearchName(debouncedSearch.trim())}</span>
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {visibleCustomers.map((customer) => (
                                <CustomerCard
                                  key={customer.id}
                                  customer={customer}
                                  isSelected={customer.id === selectedCustomerId}
                                  isPrinting={printerStatus.state === 'printing'}
                                  onSelect={(c) => {
                                    setSelectedCustomerId(c.id);
                                    if (window.innerWidth < 1024) {
                                      setMobileDetailOpen(true);
                                    }
                                  }}
                                  onQuickPrint={handleQuickPrint}
                                  onPrintWithNote={(c) => setOrderNoteTarget(c)}
                                />
                              ))}

                              {filteredCustomers.length > visibleLimit && (
                                <button
                                  type="button"
                                  onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                                  className="btn-3d-secondary w-full min-h-[76px] px-4 py-3 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 font-extrabold text-[32px] sm:text-[38px] text-center leading-snug cursor-pointer"
                                >
                                  {th.search.loadMore(filteredCustomers.length - visibleLimit)}
                                </button>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </>
                  )}

                  {/* 1-Line Gap + Card 2: GrabFood Order Number Printer below Customer Card */}
                  <div className="pt-5 sm:pt-7">
                    <GrabFoodOrderPanel
                      orderInput={grabOrderInput}
                      isActiveTarget={activeNumericTarget === 'grab'}
                      inputRef={grabInputRef}
                      isPrinting={printerStatus.state === 'printing'}
                      lastPrintedCode={lastPrintedGrabCode}
                      onOrderInputChange={setGrabOrderInput}
                      onSelectTarget={() => {
                        setSearchSystemKeyboard(false);
                        setActiveNumericTarget('grab');
                      }}
                      onPrintOrder={handlePrintGrabOrder}
                      onInputFocusChange={setGrabInputFocused}
                    />
                  </div>
                </div>

                {/* Right Column (Tablet / Desktop 2-column layout): Detail + Permanent Numeric Keypad */}
                <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-2 space-y-4">
                  {selectedCustomer ? (
                    <CustomerDetailPanel
                      customer={selectedCustomer}
                      settings={settings}
                      isPrinting={printerStatus.state === 'printing'}
                      onQuickPrint={handleQuickPrint}
                      onPrintWithNote={(c) => setOrderNoteTarget(c)}
                      onEdit={(c) => {
                        setEditingCustomer(c);
                        setActiveTab('add');
                      }}
                      onDelete={(c) => setDeleteTarget(c)}
                    />
                  ) : (
                    <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 text-center surface-3d border border-stone-200/80 dark:border-stone-800 text-[30px] font-semibold text-stone-500 dark:text-stone-400 leading-relaxed">
                      {th.home.selectCustomerHint}
                    </div>
                  )}

                  <div className="h-[420px] rounded-3xl p-3 bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 surface-3d">
                    <NumericKeypad
                      activeTarget={activeNumericTarget}
                      useSystemKeyboard={searchSystemKeyboard}
                      canPrintGrab={grabOrderInput.trim().replace(/^gf-/i, '').trim().length > 0}
                      isPrinting={printerStatus.state === 'printing'}
                      onSelectTarget={handleKeypadSelectTarget}
                      onKeyPress={handleKeypadKeyPress}
                      onBackspace={handleKeypadBackspace}
                      onClearActive={handleKeypadClearActive}
                      onToggleSystemKeyboard={handleToggleSystemKeyboard}
                      onPrintGrabOrder={handleKeypadPrintGrab}
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'add' && (
          <CustomerFormModal
            initialCustomer={editingCustomer}
            initialHousePrefill={
              !editingCustomer && /\d/.test(debouncedSearch) ? debouncedSearch.trim() : ''
            }
            initialNamePrefill={
              !editingCustomer && !/\d/.test(debouncedSearch) ? debouncedSearch.trim() : ''
            }
            existingCustomers={customers}
            onSave={handleSaveCustomer}
            onSwitchEditingCustomer={(target) => setEditingCustomer(target)}
            onSelectExisting={(existing) => {
              setEditingCustomer(null);
              setSelectedCustomerId(existing.id);
              setActiveTab('customers');
              if (window.innerWidth < 1024) {
                setMobileDetailOpen(true);
              }
            }}
            onCancel={() => {
              setEditingCustomer(null);
              setActiveTab('customers');
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsScreen
            settings={settings}
            printerStatus={printerStatus}
            customerCount={customers.length}
            isStoragePersisted={storagePersisted}
            onUpdateSettings={handleUpdateSettings}
            onConnectPrinter={() => void handleConnectPrinter()}
            onDisconnectPrinter={() => blePrinter.disconnect()}
            onTestPrint={handleTestPrint}
            onExportJson={() => void handleExportJson()}
            onExportCsv={() => void handleExportCsv()}
            onSelectImportFile={(f) => void handleSelectImportFile(f)}
          />
        )}
        </main>

        {/* Permanent Half-Screen Bottom Numeric Keypad (shown on Home/Print view on Mobile & Tablet) */}
        {activeTab === 'customers' && !mobileDetailOpen && (
          <div className="lg:hidden shrink-0 w-full h-[48dvh] min-h-[270px] max-h-[calc(100%-210px)] flex flex-col border-t-2 border-stone-300 dark:border-stone-700 bg-stone-100/95 dark:bg-stone-950/95 backdrop-blur-md px-2.5 sm:px-6 py-2.5 shadow-[0_-6px_20px_-6px_rgba(0,0,0,0.08)]">
            <NumericKeypad
              activeTarget={activeNumericTarget}
              useSystemKeyboard={searchSystemKeyboard}
              canPrintGrab={grabOrderInput.trim().replace(/^gf-/i, '').trim().length > 0}
              isPrinting={printerStatus.state === 'printing'}
              onSelectTarget={handleKeypadSelectTarget}
              onKeyPress={handleKeypadKeyPress}
              onBackspace={handleKeypadBackspace}
              onClearActive={handleKeypadClearActive}
              onToggleSystemKeyboard={handleToggleSystemKeyboard}
              onPrintGrabOrder={handleKeypadPrintGrab}
            />
          </div>
        )}
      </div>

      {/* Locked Mobile Bottom Navigation Bar */}
      <nav
        aria-label="เมนูหลัก"
        className="lg:hidden shrink-0 z-40 w-full bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-t border-stone-200 dark:border-stone-800 pb-safe"
      >
        <div className="grid grid-cols-3 h-[84px]">
          {(
            [
              { id: 'customers', label: th.nav.customers, icon: Users },
              { id: 'add', label: th.nav.add, icon: UserPlus },
              { id: 'settings', label: th.nav.settings, icon: SettingsIcon },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'add') setEditingCustomer(null);
                  setActiveTab(item.id);
                  setMobileDetailOpen(false);
                }}
                className={`flex flex-col items-center justify-center gap-1 min-h-[68px] px-1 cursor-pointer transition-colors ${
                  active
                    ? 'text-orange-600 dark:text-orange-400 font-extrabold'
                    : 'text-stone-600 dark:text-stone-400 font-bold'
                }`}
              >
                <Icon className={`w-8 h-8 ${active ? 'stroke-[2.5]' : ''}`} />
                <span className="text-[24px] min-[400px]:text-[28px] sm:text-[32px] leading-none whitespace-nowrap truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      {orderNoteTarget && (
        <OrderNoteModal
          customer={orderNoteTarget}
          onConfirm={(note) => {
            const target = orderNoteTarget;
            setOrderNoteTarget(null);
            void executePrintJob({ customer: target, orderNote: note });
          }}
          onCancel={() => setOrderNoteTarget(null)}
        />
      )}

      {deleteTarget && (
        <DeleteConfirmModal
          customer={deleteTarget}
          onConfirm={() => void handleConfirmDelete()}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {fallbackState && (
        <PrintFallbackModal
          customer={fallbackState.job.customer}
          grabOrderCode={fallbackState.job.grabOrderCode}
          settings={settings}
          orderNote={fallbackState.job.orderNote}
          reasonType={fallbackState.reasonType}
          detailMessage={fallbackState.detailMessage}
          onRetryBluetooth={() => void handleRetryFromFallback()}
          onSystemPrint={() => void handleSystemPrintFallback()}
          onShareImage={() => void handleShareImageFallback()}
          onClose={() => setFallbackState(null)}
        />
      )}

      {restoreDraft && restoreAnalysis && (
        <RestoreConfirmModal
          filename={restoreDraft.filename}
          mode={restoreDraft.mode}
          analysis={restoreAnalysis}
          onModeChange={(mode) =>
            setRestoreDraft((prev) => (prev ? { ...prev, mode } : null))
          }
          onConfirm={() => void handleConfirmRestore()}
          onCancel={() => setRestoreDraft(null)}
        />
      )}

      {/* Hidden Print Fallback Sheet for window.print() */}
      <ThermalPrintSheet
        customer={systemPrintJob?.customer ?? null}
        grabOrderCode={systemPrintJob?.grabOrderCode}
        settings={settings}
        orderNote={systemPrintJob?.orderNote}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-24 left-1/2 -translate-x-1/2 z-50 px-6 py-4 rounded-2xl shadow-xl border text-[34px] sm:text-[40px] font-extrabold flex items-center gap-3 max-w-[94vw] ${
            toast.tone === 'error'
              ? 'bg-red-600 text-white border-red-700'
              : toast.tone === 'info'
                ? 'bg-stone-800 text-white border-stone-700'
                : 'bg-emerald-600 text-white border-emerald-700'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-9 h-9 shrink-0" />
          ) : (
            <CheckCircle2 className="w-9 h-9 shrink-0" />
          )}
          <span className="break-words">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
