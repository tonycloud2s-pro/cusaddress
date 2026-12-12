import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type Customer,
  type CustomerInput,
  type RestoreMode,
} from '../types';

const DB_NAME = 'delivery-address-printer-db';
const DB_VERSION = 2;

interface DeliveryPrinterDB extends DBSchema {
  customers: {
    key: string;
    value: Customer;
    indexes: {
      'by-updated': number;
      'by-print-count': number;
      'by-last-printed': number;
      'by-house-number': string;
    };
  };
  settings: {
    key: string;
    value: {
      key: string;
      data: AppSettings;
    };
  };
}

let dbPromise: Promise<IDBPDatabase<DeliveryPrinterDB>> | null = null;

function getDb(): Promise<IDBPDatabase<DeliveryPrinterDB>> {
  if (!dbPromise) {
    dbPromise = openDB<DeliveryPrinterDB>(DB_NAME, DB_VERSION, {
      upgrade(db, _oldVersion, _newVersion, transaction) {
        if (!db.objectStoreNames.contains('customers')) {
          const store = db.createObjectStore('customers', { keyPath: 'id' });
          store.createIndex('by-updated', 'updatedAt');
          store.createIndex('by-print-count', 'printCount');
          store.createIndex('by-last-printed', 'lastPrintedAt');
          store.createIndex('by-house-number', 'houseNumber');
        } else {
          const store = transaction.objectStore('customers');
          if (!store.indexNames.contains('by-house-number')) {
            store.createIndex('by-house-number', 'houseNumber');
          }
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `cust_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Normalize string for space-insensitive partial search.
 */
export function normalizeForSearch(value: string): string {
  return value.replace(/\s+/g, '').toLowerCase();
}

/**
 * Normalize phone number for duplicate checks and flexible phone search.
 */
export function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-().+]/g, '').trim();
}

/**
 * Compose single multi-line address string from houseNumber and villageName for slips & compatibility.
 */
export function composeAddress(houseNumber: string, villageName: string): string {
  return [houseNumber.trim(), villageName.trim()].filter(Boolean).join('\n');
}

/**
 * Extract houseNumber and villageName from a Customer (including legacy records with only address).
 */
export function extractAddressParts(customer: Pick<Customer, 'houseNumber' | 'villageName' | 'address'>): {
  houseNumber: string;
  villageName: string;
} {
  const explicitHouse = (customer.houseNumber ?? '').trim();
  const explicitVillage = (customer.villageName ?? '').trim();

  if (explicitHouse || explicitVillage) {
    return {
      houseNumber: explicitHouse,
      villageName: explicitVillage,
    };
  }

  const lines = customer.address.replace(/\r\n/g, '\n').split('\n');
  const first = (lines[0] ?? '').trim();
  const rest = lines.slice(1).join('\n').trim();
  return { houseNumber: first, villageName: rest };
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      const alreadyPersisted = await navigator.storage.persisted();
      if (alreadyPersisted) return true;
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore storage persistence errors on unsupported browsers
  }
  return false;
}

export async function isStoragePersisted(): Promise<boolean> {
  try {
    if (navigator.storage && typeof navigator.storage.persisted === 'function') {
      return await navigator.storage.persisted();
    }
  } catch {
    // ignore
  }
  return false;
}

export async function getAllCustomers(): Promise<Customer[]> {
  const db = await getDb();
  const list = await db.getAll('customers');
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function addCustomer(input: CustomerInput): Promise<Customer> {
  const db = await getDb();
  const now = Date.now();
  const houseNumber = input.houseNumber.trim();
  const villageName = input.villageName.trim();
  const customer: Customer = {
    id: generateId(),
    houseNumber,
    villageName,
    name: input.name.trim(),
    address: composeAddress(houseNumber, villageName),
    phone: input.phone.trim(),
    note: input.note.trim(),
    createdAt: now,
    updatedAt: now,
    printCount: 0,
    lastPrintedAt: null,
  };
  await db.put('customers', customer);
  return customer;
}

export async function updateCustomer(id: string, input: CustomerInput): Promise<Customer | null> {
  const db = await getDb();
  const existing = await db.get('customers', id);
  if (!existing) return null;

  const houseNumber = input.houseNumber.trim();
  const villageName = input.villageName.trim();
  const updated: Customer = {
    ...existing,
    houseNumber,
    villageName,
    name: input.name.trim(),
    address: composeAddress(houseNumber, villageName),
    phone: input.phone.trim(),
    note: input.note.trim(),
    updatedAt: Date.now(),
  };
  await db.put('customers', updated);
  return updated;
}

export async function deleteCustomer(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('customers', id);
}

export async function recordCustomerPrint(id: string): Promise<Customer | null> {
  const db = await getDb();
  const existing = await db.get('customers', id);
  if (!existing) return null;

  const updated: Customer = {
    ...existing,
    printCount: (existing.printCount || 0) + 1,
    lastPrintedAt: Date.now(),
  };
  await db.put('customers', updated);
  return updated;
}

export async function importCustomersBatch(
  incoming: Customer[],
  mode: RestoreMode
): Promise<Customer[]> {
  const db = await getDb();
  const tx = db.transaction('customers', 'readwrite');
  const store = tx.objectStore('customers');

  if (mode === 'replace') {
    await store.clear();
  }

  for (const item of incoming) {
    await store.put(item);
  }
  await tx.done;

  return getAllCustomers();
}

export async function getSettings(): Promise<AppSettings> {
  const db = await getDb();
  const record = await db.get('settings', 'app-settings');
  if (!record) return { ...DEFAULT_SETTINGS };
  return { ...DEFAULT_SETTINGS, ...record.data };
}

export async function saveSettings(partial: Partial<AppSettings>): Promise<AppSettings> {
  const db = await getDb();
  const current = await getSettings();
  const next: AppSettings = { ...current, ...partial };
  await db.put('settings', { key: 'app-settings', data: next });
  return next;
}

export function createSampleCustomers(): Customer[] {
  const now = Date.now();
  return [
    {
      id: generateId(),
      houseNumber: '128/45 ซอย 7',
      villageName: 'เฟส 2 (หลังสีครีม รั้วขาว)',
      name: 'พี่ฝน บ้านหลังมุม',
      address: '128/45 ซอย 7\nเฟส 2 (หลังสีครีม รั้วขาว)',
      phone: '081-452-8891',
      note: 'แขวนหน้าประตูรั้วได้เลย ไม่ต้องกดกริ่ง',
      createdAt: now - 86400000 * 6,
      updatedAt: now - 3600000 * 2,
      printCount: 14,
      lastPrintedAt: now - 3600000 * 2,
    },
    {
      id: generateId(),
      houseNumber: '89/112 ซอย 14',
      villageName: 'โครงการ 1 ตรงข้ามสวน',
      name: 'คุณสมชาย (ช่างแอร์)',
      address: '89/112 ซอย 14\nโครงการ 1 ตรงข้ามสวน',
      phone: '089-773-1204',
      note: 'โทรก่อนถึง 5 นาที',
      createdAt: now - 86400000 * 10,
      updatedAt: now - 3600000 * 5,
      printCount: 9,
      lastPrintedAt: now - 3600000 * 5,
    },
    {
      id: generateId(),
      houseNumber: '305/18 ซอยหลัก 2',
      villageName: 'เฟส 3 ใกล้ป้อมยามท้ายหมู่บ้าน',
      name: 'น้องมายด์ ตึก C',
      address: '305/18 ซอยหลัก 2\nเฟส 3 ใกล้ป้อมยามท้ายหมู่บ้าน',
      phone: '095-331-6740',
      note: 'ฝากป้อมยามหน้าซอยได้ถ้าไม่อยู่',
      createdAt: now - 86400000 * 4,
      updatedAt: now - 86400000,
      printCount: 6,
      lastPrintedAt: now - 86400000,
    },
    {
      id: generateId(),
      houseNumber: '54/9 ซอย 3',
      villageName: 'เฟส 1 ห้องแถวติดร้านขายยา',
      name: 'เจ๊หน่อย ร้านเสริมสวย',
      address: '54/9 ซอย 3\nเฟส 1 ห้องแถวติดร้านขายยา',
      phone: '086-908-4412',
      note: '',
      createdAt: now - 86400000 * 15,
      updatedAt: now - 86400000 * 2,
      printCount: 22,
      lastPrintedAt: now - 86400000 * 2,
    },
    {
      id: generateId(),
      houseNumber: '211/67 ซอย 19',
      villageName: 'เฟส 4 ซอยตันหลังที่ 3 ขวามือ',
      name: 'คุณเอก บ้านแฝด',
      address: '211/67 ซอย 19\nเฟส 4 ซอยตันหลังที่ 3 ขวามือ',
      phone: '092-514-9033',
      note: 'ระวังสุนัขหน้าบ้าน ให้เรียกหน้าประตู',
      createdAt: now - 86400000 * 2,
      updatedAt: now - 86400000 * 2,
      printCount: 3,
      lastPrintedAt: now - 86400000 * 2,
    },
  ];
}
