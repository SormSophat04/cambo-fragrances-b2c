import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  highlight = false,
}: {
  label: string;
  value: ReactNode;
  subtext?: string;
  icon: LucideIcon;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border p-5 transition-colors',
        highlight
          ? 'border-[#C2A061]/60 bg-[#3B241B] text-[#FAF7F2]'
          : 'border-border bg-card text-foreground'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p
          className={cn(
            'text-xs font-medium tracking-wide uppercase',
            highlight ? 'text-[#CFC6B8]' : 'text-muted-foreground'
          )}
        >
          {label}
        </p>
        <div
          className={cn(
            'flex size-8 items-center justify-center rounded-lg',
            highlight ? 'bg-[#C2A061]/20 text-[#C2A061]' : 'bg-[#F4ECDF] text-[#9A7A3F]'
          )}
        >
          <Icon className="size-4" />
        </div>
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight">{value}</div>
      {subtext && (
        <p
          className={cn(
            'mt-1 text-xs',
            highlight ? 'text-[#B4AB9E]' : 'text-muted-foreground'
          )}
        >
          {subtext}
        </p>
      )}
    </div>
  );
}
