'use client';

import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type StatusValue =
  | 'NOT_APPLIED'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'PENDING_REVIEW'
  | 'ARCHIVED'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'PAID'
  | 'FAILED'
  | 'REFUNDED'
  | 'PUBLISHED'
  | 'FLAGGED'
  | 'HIDDEN';

const STATUS_STYLES: Record<StatusValue, string> = {
  NOT_APPLIED: 'bg-stone-100 text-stone-700 border-stone-200',
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  PENDING_REVIEW: 'bg-amber-50 text-amber-800 border-amber-200',
  PROCESSING: 'bg-sky-50 text-sky-800 border-sky-200',
  CONFIRMED: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  SHIPPED: 'bg-blue-50 text-blue-800 border-blue-200',
  APPROVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  DELIVERED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  PAID: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  PUBLISHED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-800 border-rose-200',
  SUSPENDED: 'bg-rose-100 text-rose-900 border-rose-300',
  CANCELLED: 'bg-stone-100 text-stone-600 border-stone-200',
  FAILED: 'bg-rose-50 text-rose-800 border-rose-200',
  REFUNDED: 'bg-purple-50 text-purple-800 border-purple-200',
  FLAGGED: 'bg-orange-50 text-orange-800 border-orange-200',
  HIDDEN: 'bg-stone-200 text-stone-700 border-stone-300',
  ARCHIVED: 'bg-stone-100 text-stone-600 border-stone-200',
};

export function StatusBadge({
  status,
  className,
}: {
  status: StatusValue;
  className?: string;
}) {
  const t = useTranslations('status');
  return (
    <Badge
      variant="outline"
      className={cn(
        'text-[11px] font-medium tracking-wide px-2 py-0.5 border',
        STATUS_STYLES[status] ?? 'bg-stone-100 text-stone-700',
        className
      )}
    >
      {t(status)}
    </Badge>
  );
}
