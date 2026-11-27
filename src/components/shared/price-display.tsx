'use client';

import { usePlatformSettings } from '@/hooks/use-scentora-queries';
import { DEFAULT_USD_TO_KHR, formatCurrency, formatDualPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/use-app-store';

interface PriceDisplayProps {
  amountUsd: number;
  compareAtUsd?: number;
  showSecondary?: boolean;
  className?: string;
  secondaryClassName?: string;
}

export function PriceDisplay({
  amountUsd,
  compareAtUsd,
  showSecondary = false,
  className,
  secondaryClassName,
}: PriceDisplayProps) {
  const currency = useAppStore((s) => s.currency);
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const { data: settings } = usePlatformSettings();

  const activeCurrency = hasHydrated ? currency : 'USD';
  const rate = settings?.usdToKhrRate ?? DEFAULT_USD_TO_KHR;
  const dual = formatDualPrice(amountUsd, activeCurrency, rate);

  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={cn('font-medium tabular-nums', className)}>{dual.primary}</span>
      {compareAtUsd && compareAtUsd > amountUsd && (
        <span className="text-xs text-muted-foreground line-through tabular-nums">
          {formatCurrency(compareAtUsd, activeCurrency, rate)}
        </span>
      )}
      {showSecondary && (
        <span className={cn('text-xs text-muted-foreground tabular-nums', secondaryClassName)}>
          ({dual.secondary})
        </span>
      )}
    </span>
  );
}
