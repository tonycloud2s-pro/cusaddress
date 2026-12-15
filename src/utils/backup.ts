import {
  composeAddress,
  extractAddressParts,
  generateId,
  normalizeForSearch,
  normalizePhone,
} from '../db/customerDb';
import type { Customer, RestoreAnalysis, RestoreMode } from '../types';

function getTodayDateSlug(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Share a file using Web Share API on mobile (e.g., send to LINE or Google Drive),
 * falling back cleanly to a browser file download.
 */
export async function shareOrDownloadFile(
  blob: Blob,
  filename: string,
  shareTitle?: string
): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });

  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };

  if (typeof nav.share === 'function' && typeof nav.canShare === 'function') {
    try {
      if (nav.canShare({ files: [file] })) {
        await nav.share({
          files: [file],
          title: shareTitle || filename,
        });
        return 'shared';
      }
    } catch (err) {
      // If user explicitly cancelled the share sheet, treat as handled without forcing download
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
      // Otherwise fall back to download
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  setTimeout(() => {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 1000);
  return 'downloaded';
}

export async function exportCustomersJson(customers: Customer[]): Promise<'shared' | 'downloaded'> {
  const payload = {
    app: 'Delivery Address Printer',
    version: 1,
    exportedAt: new Date().toISOString(),
    count: customers.length,
    customers,
  };
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const filename = `customers-backup-${getTodayDateSlug()}.json`;
  return shareOrDownloadFile(blob, filename, 'สำรองข้อมูลลูกค้า (JSON)');
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportCustomersCsv(customers: Customer[]): Promise<'shared' | 'downloaded'> {
  const headers = [
    'id',
    'houseNumber',
    'villageName',
    'name',
    'address',
    'phone',
    'note',
    'printCount',
    'lastPrintedAt',
    'createdAt',
    'updatedAt',
  ];

  const rows = customers.map((c) => {
    const parts = extractAddressParts(c);
    return [
      escapeCsvCell(c.id),
      escapeCsvCell(parts.houseNumber),
      escapeCsvCell(parts.villageName),
      escapeCsvCell(c.name),
      escapeCsvCell(c.address),
      escapeCsvCell(c.phone),
      escapeCsvCell(c.note),
      escapeCsvCell(c.printCount),
      escapeCsvCell(c.lastPrintedAt ? new Date(c.lastPrintedAt).toISOString() : ''),
      escapeCsvCell(new Date(c.createdAt).toISOString()),
      escapeCsvCell(new Date(c.updatedAt).toISOString()),
    ].join(',');
  });

  // UTF-8 BOM (\uFEFF) ensures Thai text opens cleanly in Microsoft Excel
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const filename = `customers-backup-${getTodayDateSlug()}.csv`;
  return shareOrDownloadFile(blob, filename, 'รายชื่อลูกค้า (CSV สำหรับ Excel)');
}

/**
 * RFC-4180 compliant CSV parser supporting multi-line quoted cells (addresses) and UTF-8 BOM.
 */
function parseCsvMatrix(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

function coerceTimestamp(val: unknown, fallback: number): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    const parsed = Date.parse(val);
    if (!Number.isNaN(parsed)) return parsed;
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return fallback;
}

function sanitizeCustomerRecord(raw: Record<string, unknown>): Customer | null {
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const rawHouse = typeof raw.houseNumber === 'string' ? raw.houseNumber.trim() : '';
  const rawVillage = typeof raw.villageName === 'string' ? raw.villageName.trim() : '';
  const rawAddress = typeof raw.address === 'string' ? raw.address.trim() : '';

  const address = rawAddress || composeAddress(rawHouse, rawVillage);
  if (!address && !name) return null;

  const derived = extractAddressParts({
    houseNumber: rawHouse || undefined,
    villageName: rawVillage || undefined,
    address,
  });

  const now = Date.now();
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId();
  const phone = typeof raw.phone === 'string' ? raw.phone.trim() : '';
  const note = typeof raw.note === 'string' ? raw.note.trim() : '';
  const printCountRaw = Number(raw.printCount);
  const printCount = Number.isFinite(printCountRaw) && printCountRaw >= 0 ? Math.floor(printCountRaw) : 0;

  let lastPrintedAt: number | null = null;
  if (raw.lastPrintedAt !== null && raw.lastPrintedAt !== undefined && raw.lastPrintedAt !== '') {
    const parsed = coerceTimestamp(raw.lastPrintedAt, 0);
    lastPrintedAt = parsed > 0 ? parsed : null;
  }

  return {
    id,
    houseNumber: derived.houseNumber,
    villageName: derived.villageName,
    name,
    address,
    phone,
    note,
    printCount,
    lastPrintedAt,
    createdAt: coerceTimestamp(raw.createdAt, now),
    updatedAt: coerceTimestamp(raw.updatedAt, now),
  };
}

export interface ParsedBackupResult {
  customers: Customer[];
  invalidRows: number;
  totalInFile: number;
}

export async function parseBackupFile(file: File): Promise<ParsedBackupResult> {
  const text = await file.text();
  const lowerName = file.name.toLowerCase();

  // Try JSON first if extension is .json or starts with { or [
  const trimmed = text.replace(/^\uFEFF/, '').trim();
  if (lowerName.endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed) as unknown;
    const rawArray = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { customers?: unknown[] }).customers)
        ? (parsed as { customers: unknown[] }).customers
        : null;

    if (!rawArray) {
      throw new Error('INVALID_BACKUP_FORMAT');
    }

    const customers: Customer[] = [];
    let invalidRows = 0;

    for (const item of rawArray) {
      if (item && typeof item === 'object') {
        const clean = sanitizeCustomerRecord(item as Record<string, unknown>);
        if (clean) {
          customers.push(clean);
        } else {
          invalidRows++;
        }
      } else {
        invalidRows++;
      }
    }

    return {
      customers,
      invalidRows,
      totalInFile: rawArray.length,
    };
  }

  // Otherwise parse CSV
  const matrix = parseCsvMatrix(text);
  if (matrix.length < 2) {
    throw new Error('INVALID_BACKUP_FORMAT');
  }

  const headerRow = matrix[0].map((h) => h.trim().toLowerCase());
  // Support both English headers and common Thai column names
  const findCol = (aliases: string[]) =>
    headerRow.findIndex((h) => aliases.some((a) => h === a || h.includes(a)));

  const idxId = findCol(['id']);
  const idxHouse = findCol(['housenumber', 'บ้านเลขที่']);
  const idxVillage = findCol(['villagename', 'หมู่บ้าน', 'โครงการ']);
  const idxName = findCol(['name', 'ชื่อ']);
  const idxAddress = findCol(['address', 'ที่อยู่']);
  const idxPhone = findCol(['phone', 'tel', 'เบอร์']);
  const idxNote = findCol(['note', 'หมายเหตุ']);
  const idxPrintCount = findCol(['printcount', 'จำนวนพิมพ์']);
  const idxLastPrinted = findCol(['lastprintedat']);
  const idxCreatedAt = findCol(['createdat']);
  const idxUpdatedAt = findCol(['updatedat']);

  if (idxAddress === -1 && idxHouse === -1 && idxName === -1) {
    throw new Error('INVALID_BACKUP_FORMAT');
  }

  const customers: Customer[] = [];
  let invalidRows = 0;

  for (let r = 1; r < matrix.length; r++) {
    const cols = matrix[r];
    const clean = sanitizeCustomerRecord({
      id: idxId >= 0 ? cols[idxId] : undefined,
      houseNumber: idxHouse >= 0 ? cols[idxHouse] : '',
      villageName: idxVillage >= 0 ? cols[idxVillage] : '',
      name: idxName >= 0 ? cols[idxName] : '',
      address: idxAddress >= 0 ? cols[idxAddress] : '',
      phone: idxPhone >= 0 ? cols[idxPhone] : '',
      note: idxNote >= 0 ? cols[idxNote] : '',
      printCount: idxPrintCount >= 0 ? cols[idxPrintCount] : 0,
      lastPrintedAt: idxLastPrinted >= 0 ? cols[idxLastPrinted] : null,
      createdAt: idxCreatedAt >= 0 ? cols[idxCreatedAt] : undefined,
      updatedAt: idxUpdatedAt >= 0 ? cols[idxUpdatedAt] : undefined,
    });

    if (clean) {
      customers.push(clean);
    } else {
      invalidRows++;
    }
  }

  return {
    customers,
    invalidRows,
    totalInFile: matrix.length - 1,
  };
}

/**
 * Analyze merge/replace outcome before applying to IndexedDB so user sees a clear summary.
 */
export function analyzeRestore(
  existing: Customer[],
  parsed: ParsedBackupResult,
  mode: RestoreMode
): RestoreAnalysis {
  if (mode === 'replace') {
    return {
      validCustomers: parsed.customers,
      addedCount: parsed.customers.length,
      updatedCount: 0,
      skippedCount: parsed.invalidRows,
      invalidRows: parsed.invalidRows,
      totalInFile: parsed.totalInFile,
    };
  }

  const byId = new Map<string, Customer>();
  const bySignature = new Map<string, Customer>();

  for (const c of existing) {
    byId.set(c.id, c);
    const sig = `${normalizeForSearch(c.name)}|${normalizePhone(c.phone) || normalizeForSearch(c.address)}`;
    bySignature.set(sig, c);
  }

  const toWrite: Customer[] = [];
  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = parsed.invalidRows;

  for (const incoming of parsed.customers) {
    const sig = `${normalizeForSearch(incoming.name)}|${normalizePhone(incoming.phone) || normalizeForSearch(incoming.address)}`;
    const match = byId.get(incoming.id) || bySignature.get(sig);

    if (!match) {
      toWrite.push(incoming);
      addedCount++;
    } else {
      // Check if incoming actually changes anything or is newer
      const sameFields =
        match.name === incoming.name &&
        match.address === incoming.address &&
        match.phone === incoming.phone &&
        match.note === incoming.note;

      if (sameFields && match.printCount >= incoming.printCount) {
        skippedCount++;
      } else {
        toWrite.push({
          ...incoming,
          id: match.id,
          createdAt: Math.min(match.createdAt, incoming.createdAt),
          updatedAt: Math.max(match.updatedAt, incoming.updatedAt),
          printCount: Math.max(match.printCount, incoming.printCount),
          lastPrintedAt:
            match.lastPrintedAt && incoming.lastPrintedAt
              ? Math.max(match.lastPrintedAt, incoming.lastPrintedAt)
              : match.lastPrintedAt ?? incoming.lastPrintedAt,
        });
        updatedCount++;
      }
    }
  }

  return {
    validCustomers: toWrite,
    addedCount,
    updatedCount,
    skippedCount,
    invalidRows: parsed.invalidRows,
    totalInFile: parsed.totalInFile,
  };
}
