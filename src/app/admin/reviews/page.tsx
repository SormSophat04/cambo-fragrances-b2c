'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, EyeOff, Flag, Star } from 'lucide-react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  useAdminReviews,
  useModerateReviewMutation,
} from '@/hooks/use-scentora-queries';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/use-app-store';
import type { ReviewModerationStatus } from '@/types/domain';

export default function AdminReviewsPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data: reviews = [], isLoading } = useAdminReviews();
  const moderateMutation = useModerateReviewMutation();

  const [filter, setFilter] = useState<'ALL' | ReviewModerationStatus>('ALL');

  const filtered = reviews.filter((r) => filter === 'ALL' || r.status === filter);

  const setStatus = (reviewId: string, status: ReviewModerationStatus) => {
    moderateMutation.mutate(
      { reviewId, status },
      {
        onSuccess: () => toast.success(`Review set to ${status}.`),
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            TRUST &amp; CONTENT SAFETY
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.reviews')}</h1>
        </div>

        <div className="flex gap-1 rounded-lg border border-border bg-card p-1 text-xs">
          {(['ALL', 'FLAGGED', 'PUBLISHED', 'HIDDEN'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                filter === st
                  ? 'bg-[#171615] text-[#FAF7F2]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {st} ({st === 'ALL' ? reviews.length : reviews.filter((r) => r.status === st).length})
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : (
        <div className="space-y-4">
          {filtered.map((rev) => (
            <Card key={rev.id}>
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{rev.productName}</span>
                      <StatusBadge status={rev.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      By {rev.customerName} · {formatDate(rev.createdAt, locale)}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          'size-3.5',
                          i < rev.rating ? 'fill-[#C2A061] text-[#C2A061]' : 'text-stone-300'
                        )}
                      />
                    ))}
                  </div>
                </div>

                {rev.flagReason && (
                  <p className="rounded-md bg-orange-50 px-3 py-1.5 text-xs text-orange-800">
                    Flagged Reason: {rev.flagReason}
                  </p>
                )}

                <div>
                  <p className="text-sm font-medium">{rev.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{rev.comment}</p>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                  {rev.status !== 'PUBLISHED' && (
                    <Button
                      size="sm"
                      className="bg-emerald-700 text-white hover:bg-emerald-800"
                      onClick={() => setStatus(rev.id, 'PUBLISHED')}
                    >
                      <Check className="size-3.5" />
                      Approve / Publish
                    </Button>
                  )}
                  {rev.status !== 'FLAGGED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setStatus(rev.id, 'FLAGGED')}
                    >
                      <Flag className="size-3.5" />
                      Flag
                    </Button>
                  )}
                  {rev.status !== 'HIDDEN' && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setStatus(rev.id, 'HIDDEN')}
                    >
                      <EyeOff className="size-3.5" />
                      Hide from Storefront
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
