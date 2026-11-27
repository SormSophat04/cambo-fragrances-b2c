import type { Currency, Locale } from '@/types/domain';

export const DEFAULT_USD_TO_KHR = 4100;

export function formatCurrency(
  amountUsd: number,
  currency: Currency = 'USD',
  exchangeRate: number = DEFAULT_USD_TO_KHR
): string {
  const safeAmount = Number.isFinite(amountUsd) ? amountUsd : 0;
  if (currency === 'KHR') {
    const khr = Math.round((safeAmount * exchangeRate) / 100) * 100;
    return `${new Intl.NumberFormat('en-US').format(khr)} ៛`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export function formatDualPrice(
  amountUsd: number,
  primaryCurrency: Currency = 'USD',
  exchangeRate: number = DEFAULT_USD_TO_KHR
): { primary: string; secondary: string } {
  const usd = formatCurrency(amountUsd, 'USD', exchangeRate);
  const khr = formatCurrency(amountUsd, 'KHR', exchangeRate);
  return primaryCurrency === 'USD'
    ? { primary: usd, secondary: khr }
    : { primary: khr, secondary: usd };
}

export function formatDate(isoDate: string, locale: Locale = 'en'): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale === 'km' ? 'km-KH' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatDateTime(isoDate: string, locale: Locale = 'en'): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale === 'km' ? 'km-KH' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getLocalizedField(
  enValue: string,
  kmValue: string | undefined,
  locale: Locale
): string {
  if (locale === 'km' && kmValue && kmValue.trim().length > 0) {
    return kmValue;
  }
  return enValue;
}
