export type PaperWidth = 58 | 80;

export type ThemeMode = 'light' | 'dark';

export interface Customer {
  id: string;
  houseNumber?: string;
  villageName?: string;
  name: string;
  address: string;
  phone: string;
  note: string;
  createdAt: number;
  updatedAt: number;
  printCount: number;
  lastPrintedAt: number | null;
}

export type CustomerInput = {
  houseNumber: string;
  villageName: string;
  name: string;
  phone: string;
  note: string;
};

export interface AppSettings {
  shopName: string;
  paperWidth: PaperWidth;
  fontScale: number;
  printPhone: boolean;
  printNote: boolean;
  autoCut: boolean;
  theme: ThemeMode;
  lastPrinterId: string | null;
  lastPrinterName: string | null;
  lastBackupAt: number | null;
}

export const DEFAULT_SETTINGS: AppSettings = {
  shopName: '',
  paperWidth: 58,
  fontScale: 1.0,
  printPhone: true,
  printNote: true,
  autoCut: true,
  theme: 'light',
  lastPrinterId: null,
  lastPrinterName: null,
  lastBackupAt: null,
};

export type PrinterConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'reconnecting'
  | 'connected'
  | 'printing'
  | 'unsupported';

export interface PrintSlipOptions {
  customer: Customer;
  settings: AppSettings;
  orderNote?: string;
}

export type RestoreMode = 'merge' | 'replace';

export interface RestoreAnalysis {
  validCustomers: Customer[];
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
  invalidRows: number;
  totalInFile: number;
}
