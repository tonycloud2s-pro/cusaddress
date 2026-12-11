import { th } from '../i18n/th';

export function formatRelativeTime(timestamp: number | null): string {
  if (!timestamp) return th.customerCard.neverPrinted;
  const diffMs = Math.max(0, Date.now() - timestamp);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return th.time.justNow;
  if (mins < 60) return th.time.minutesAgo(mins);
  const hours = Math.floor(mins / 60);
  if (hours < 24) return th.time.hoursAgo(hours);
  const days = Math.floor(hours / 24);
  return th.time.daysAgo(days);
}

export function formatThaiDateTime(timestamp: number | null): string {
  if (!timestamp) return th.settings.neverBackedUp;
  try {
    return new Intl.DateTimeFormat('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}

export function isBackupOverdue(lastBackupAt: number | null, days = 7): boolean {
  if (!lastBackupAt) return true;
  return Date.now() - lastBackupAt > days * 24 * 60 * 60 * 1000;
}
