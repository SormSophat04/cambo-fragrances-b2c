import enMessages from '@/messages/en.json';
import kmMessages from '@/messages/km.json';
import type { Locale } from '@/types/domain';

export const messagesByLocale: Record<Locale, typeof enMessages> = {
  en: enMessages,
  km: kmMessages,
};
