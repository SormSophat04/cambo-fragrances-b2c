'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { MessageSquare, Star } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useReplyToReviewMutation, useSellerReviews } from '@/hooks/use-scentora-queries';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/use-app-store';

export default function SellerReviewsPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data: reviews = [], isLoading } = useSellerReviews();
  const replyMutation = useReplyToReviewMutation();

  const [ratingFilter, setRatingFilter] = useState('ALL');
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const filtered = reviews.filter(
    (r) => ratingFilter === 'ALL' || r.rating === Number(ratingFilter)
  );

  const submitReply = (reviewId: string) => {
    if (!replyText.trim()) return;
    replyMutation.mutate(
      { reviewId, reply: replyText },
      {
        onSuccess: () => {
          toast.success('Boutique response published.');
          setReplyingId(null);
          setReplyText('');
        },
        onError: () => toast.error('Unable to publish reply.'),
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            CLIENT FEEDBACK
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium">{t('seller.reviews')}</h1>
        </div>

        <Select value={ratingFilter} onValueChange={(v) => setRatingFilter(v ?? 'ALL')}>
          <SelectTrigger className="w-40 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Ratings</SelectItem>
            <SelectItem value="5">5 Stars</SelectItem>
            <SelectItem value="4">4 Stars</SelectItem>
            <SelectItem value="3">3 Stars</SelectItem>
            <SelectItem value="2">2 Stars</SelectItem>
            <SelectItem value="1">1 Star</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="size-6" />}
          title="No Reviews Matching Filter"
          description="Client impressions on your boutique fragrances will appear here."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((rev) => (
            <Card key={rev.id}>
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{rev.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {rev.customerName} · {formatDate(rev.createdAt, locale)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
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
                    <StatusBadge status={rev.status} />
                  </div>
                </div>

                <h3 className="text-sm font-medium">{rev.title}</h3>
                <p className="text-sm text-muted-foreground">{rev.comment}</p>

                {rev.sellerReply && replyingId !== rev.id && (
                  <div className="rounded-lg border-l-2 border-[#C2A061] bg-[#FAF7F2] p-3 text-xs">
                    <p className="font-semibold text-[#9A7A3F]">Your Boutique Reply</p>
                    <p className="mt-1 text-muted-foreground">{rev.sellerReply}</p>
                  </div>
                )}

                {replyingId === rev.id ? (
                  <div className="space-y-2 pt-2">
                    <Textarea
                      rows={3}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a warm, refined boutique reply..."
                    />
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => setReplyingId(null)}>
                        {t('common.cancel')}
                      </Button>
                      <Button
                        size="sm"
                        className="bg-[#3B241B] text-[#FAF7F2]"
                        disabled={replyMutation.isPending}
                        onClick={() => submitReply(rev.id)}
                      >
                        {t('seller.replyToReview')}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setReplyingId(rev.id);
                        setReplyText(rev.sellerReply ?? '');
                      }}
                    >
                      <MessageSquare className="size-3.5" />
                      {rev.sellerReply ? 'Edit Reply' : t('seller.replyToReview')}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
