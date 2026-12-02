'use client';

import { Globe } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/use-app-store';

export function LocaleCurrencySwitcher({
  dark = false,
  compact = false,
}: {
  dark?: boolean;
  compact?: boolean;
}) {
  const locale = useAppStore((s) => s.locale);
  const currency = useAppStore((s) => s.currency);
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const setLocale = useAppStore((s) => s.setLocale);
  const setCurrency = useAppStore((s) => s.setCurrency);

  const activeLocale = hasHydrated ? locale : 'en';
  const activeCurrency = hasHydrated ? currency : 'USD';

  const pillContainer = dark
    ? 'border-white/15 bg-white/5 text-[#E8DFD1]'
    : 'border-border bg-card text-foreground';
  const activeClass = dark
    ? 'bg-[#C2A061] text-[#3B241B] font-semibold'
    : 'bg-[#3B241B] text-[#FAF7F2] font-semibold';
  const idleClass = dark ? 'hover:text-white text-white/70' : 'hover:text-foreground text-muted-foreground';

  return (
    <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
      <div
        className={cn(
          'inline-flex items-center rounded-md border p-0.5 text-[11px] sm:text-xs',
          pillContainer
        )}
        role="group"
        aria-label="Language switcher"
      >
        {!compact && <Globe className="mx-1.5 size-3 opacity-70" />}
        <button
          type="button"
          onClick={() => setLocale('en')}
          className={cn(
            'rounded px-1.5 py-0.5 transition-colors cursor-pointer',
            activeLocale === 'en' ? activeClass : idleClass
          )}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLocale('km')}
          className={cn(
            'rounded px-1.5 py-0.5 transition-colors cursor-pointer',
            activeLocale === 'km' ? activeClass : idleClass
          )}
        >
          ខ្មែរ
        </button>
      </div>

      <div
        className={cn(
          'inline-flex items-center rounded-md border p-0.5 text-[11px] sm:text-xs',
          pillContainer
        )}
        role="group"
        aria-label="Currency switcher"
      >
        <button
          type="button"
          onClick={() => setCurrency('USD')}
          aria-label="USD"
          className={cn(
            'rounded px-1.5 py-0.5 transition-colors cursor-pointer',
            activeCurrency === 'USD' ? activeClass : idleClass
          )}
        >
          <span>$</span>
          <span className="hidden sm:inline"> USD</span>
        </button>
        <button
          type="button"
          onClick={() => setCurrency('KHR')}
          aria-label="KHR"
          className={cn(
            'rounded px-1.5 py-0.5 transition-colors cursor-pointer',
            activeCurrency === 'KHR' ? activeClass : idleClass
          )}
        >
          <span>៛</span>
          <span className="hidden sm:inline"> KHR</span>
        </button>
      </div>
    </div>
  );
}
