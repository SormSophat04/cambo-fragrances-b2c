'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Check, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { PriceDisplay } from '@/components/shared/price-display';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useAdminProducts,
  useModerateProductMutation,
} from '@/hooks/use-scentora-queries';
import type { ProductModerationStatus, ProductWithRelations } from '@/types/domain';

export default function AdminProductModerationPage() {
  const t = useTranslations();
  const { data: products = [], isLoading } = useAdminProducts();
  const moderateMutation = useModerateProductMutation();

  const [statusFilter, setStatusFilter] = useState<'ALL' | ProductModerationStatus>('ALL');

  const filtered = products.filter(
    (p) => statusFilter === 'ALL' || p.moderationStatus === statusFilter
  );

  const moderate = (
    product: ProductWithRelations,
    status: ProductModerationStatus,
    isFeatured?: boolean
  ) => {
    moderateMutation.mutate(
      { productId: product.id, status, isFeatured },
      {
        onSuccess: () => toast.success(`"${product.name}" set to ${status}.`),
        onError: () => toast.error('Moderation update failed.'),
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            CURATION &amp; AUTHENTICITY
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.products')}</h1>
        </div>

        <div className="flex gap-1 rounded-lg border border-border bg-card p-1 text-xs">
          {(['ALL', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'ARCHIVED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-2.5 py-1.5 font-medium transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#3B241B] text-[#FAF7F2]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {st.replace('_', ' ')} (
              {st === 'ALL'
                ? products.length
                : products.filter((p) => p.moderationStatus === st).length}
              )
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fragrance</TableHead>
                <TableHead>Boutique</TableHead>
                <TableHead>Price Range</TableHead>
                <TableHead>Featured</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">{t('common.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    {t('common.loading')}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded border border-border/60 bg-white">
                          <Image
                            src={product.images[0] ?? '/images/perfumes/lv-ombre-nomade-front.jpg'}
                            alt={product.name}
                            fill
                            className="object-contain p-0.5"
                            sizes="40px"
                          />
                        </div>
                        <div>
                          <p className="font-medium">{product.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {product.brand.name} · {product.category.name} · {product.concentration}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{product.vendor.shopName}</TableCell>
                    <TableCell className="text-sm">
                      <PriceDisplay amountUsd={product.minPriceUsd} /> –{' '}
                      <PriceDisplay amountUsd={product.maxPriceUsd} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Switch
                          size="sm"
                          checked={product.isFeatured}
                          onCheckedChange={(checked) =>
                            moderate(product, product.moderationStatus, Boolean(checked))
                          }
                        />
                        {product.isFeatured && <Sparkles className="size-3.5 text-[#C2A061]" />}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={product.moderationStatus} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex gap-1.5">
                        {product.moderationStatus !== 'APPROVED' && (
                          <Button
                            size="sm"
                            className="bg-emerald-700 text-white hover:bg-emerald-800"
                            onClick={() => moderate(product, 'APPROVED')}
                          >
                            <Check className="size-3.5" />
                            {t('admin.approve')}
                          </Button>
                        )}
                        {product.moderationStatus !== 'REJECTED' && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => moderate(product, 'REJECTED')}
                          >
                            <X className="size-3.5" />
                            {t('admin.reject')}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
