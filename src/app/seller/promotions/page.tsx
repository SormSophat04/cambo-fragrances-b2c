'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Pencil, Percent, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { PriceDisplay } from '@/components/shared/price-display';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  useDeletePromotionMutation,
  useSellerPromotions,
  useUpsertPromotionMutation,
} from '@/hooks/use-scentora-queries';
import { formatDate } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';
import type { Promotion, PromotionType } from '@/types/domain';

interface PromoDraft {
  id?: string;
  code: string;
  title: string;
  titleKm: string;
  type: PromotionType;
  value: number;
  minOrderUsd: number;
  maxDiscountUsd?: number;
  usageLimit?: number;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
}

const emptyPromo: PromoDraft = {
  code: '',
  title: '',
  titleKm: '',
  type: 'PERCENTAGE',
  value: 10,
  minOrderUsd: 80,
  maxDiscountUsd: 50,
  usageLimit: 100,
  startsAt: '2026-11-01',
  endsAt: '2026-12-31',
  isActive: true,
};

export default function SellerPromotionsPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data: promotions = [], isLoading } = useSellerPromotions();
  const upsertPromo = useUpsertPromotionMutation();
  const deletePromo = useDeletePromotionMutation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<PromoDraft>(emptyPromo);

  const openCreate = () => {
    setDraft(emptyPromo);
    setDialogOpen(true);
  };

  const openEdit = (p: Promotion) => {
    setDraft({
      id: p.id,
      code: p.code,
      title: p.title,
      titleKm: p.titleKm,
      type: p.type,
      value: p.value,
      minOrderUsd: p.minOrderUsd,
      maxDiscountUsd: p.maxDiscountUsd,
      usageLimit: p.usageLimit,
      startsAt: p.startsAt.slice(0, 10),
      endsAt: p.endsAt.slice(0, 10),
      isActive: p.isActive,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.code.trim() || !draft.title.trim()) {
      toast.error('Please enter promo code and campaign title.');
      return;
    }
    upsertPromo.mutate(
      {
        ...draft,
        startsAt: new Date(draft.startsAt).toISOString(),
        endsAt: new Date(`${draft.endsAt}T23:59:59.000Z`).toISOString(),
      },
      {
        onSuccess: (promo) => {
          toast.success(`Promotion ${promo.code} saved and ready in Storefront Cart.`);
          setDialogOpen(false);
        },
        onError: (err) => {
          toast.error(
            err instanceof Error && err.message === 'PROMO_CODE_TAKEN'
              ? 'Promo code already exists.'
              : 'Unable to save promotion.'
          );
        },
      }
    );
  };

  const toggleActive = (promo: Promotion, active: boolean) => {
    upsertPromo.mutate(
      {
        id: promo.id,
        code: promo.code,
        title: promo.title,
        titleKm: promo.titleKm,
        type: promo.type,
        value: promo.value,
        minOrderUsd: promo.minOrderUsd,
        maxDiscountUsd: promo.maxDiscountUsd,
        usageLimit: promo.usageLimit,
        startsAt: promo.startsAt,
        endsAt: promo.endsAt,
        isActive: active,
      },
      {
        onSuccess: () => toast.success(`Promo ${promo.code} ${active ? 'enabled' : 'paused'}.`),
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            CAMPAIGNS &amp; PRIVILEGES
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium">{t('seller.promotions')}</h1>
        </div>
        <Button className="bg-[#3B241B] text-[#FAF7F2]" onClick={openCreate}>
          <Plus className="size-4 text-[#C2A061]" />
          {t('seller.newPromotion')}
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : promotions.length === 0 ? (
        <EmptyState
          icon={<Percent className="size-6" />}
          title="No Promotions Yet"
          description="Create percentage or fixed-USD boutique privilege codes redeemable in the Scentora cart."
          action={
            <Button className="bg-[#3B241B] text-[#FAF7F2]" onClick={openCreate}>
              {t('seller.newPromotion')}
            </Button>
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Campaign</TableHead>
                  <TableHead>Benefit</TableHead>
                  <TableHead>Min Order</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead>Window</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead className="text-right">{t('common.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {promotions.map((promo) => (
                  <TableRow key={promo.id}>
                    <TableCell>
                      <Badge className="bg-[#3B241B] font-mono text-xs text-[#E6C992]">
                        {promo.code}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate font-medium">{promo.title}</TableCell>
                    <TableCell className="font-semibold text-[#9A7A3F]">
                      {promo.type === 'PERCENTAGE' ? `${promo.value}% OFF` : `$${promo.value} OFF`}
                    </TableCell>
                    <TableCell>
                      <PriceDisplay amountUsd={promo.minOrderUsd} />
                    </TableCell>
                    <TableCell className="text-xs tabular-nums">
                      {promo.usageCount}
                      {promo.usageLimit ? ` / ${promo.usageLimit}` : ''}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(promo.startsAt, locale)} – {formatDate(promo.endsAt, locale)}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={promo.isActive}
                        onCheckedChange={(checked) => toggleActive(promo, Boolean(checked))}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex gap-1">
                        <Button size="icon-sm" variant="ghost" onClick={() => openEdit(promo)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => {
                            deletePromo.mutate(promo.id, {
                              onSuccess: () => toast.success(`Deleted ${promo.code}.`),
                            });
                          }}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {draft.id ? 'Edit Promotion' : t('seller.newPromotion')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Promo Code</Label>
                <Input
                  value={draft.code}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                  placeholder="SCENT15"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Discount Type</Label>
                <Select
                  value={draft.type}
                  onValueChange={(v) =>
                    setDraft({ ...draft, type: (v as PromotionType) ?? 'PERCENTAGE' })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                    <SelectItem value="FIXED_USD">Fixed Amount ($ USD)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Campaign Title (EN)</Label>
                <Input
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>{draft.type === 'PERCENTAGE' ? 'Discount (%)' : 'Discount ($ USD)'}</Label>
                <Input
                  type="number"
                  min={1}
                  value={draft.value}
                  onChange={(e) => setDraft({ ...draft, value: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Minimum Order (USD)</Label>
                <Input
                  type="number"
                  min={0}
                  value={draft.minOrderUsd}
                  onChange={(e) => setDraft({ ...draft, minOrderUsd: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Starts On</Label>
                <Input
                  type="date"
                  value={draft.startsAt}
                  onChange={(e) => setDraft({ ...draft, startsAt: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Ends On</Label>
                <Input
                  type="date"
                  value={draft.endsAt}
                  onChange={(e) => setDraft({ ...draft, endsAt: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                disabled={upsertPromo.isPending}
                className="bg-[#3B241B] text-[#FAF7F2]"
              >
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
