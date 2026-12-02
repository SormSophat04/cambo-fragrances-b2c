'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowDownRight, ArrowUpRight, Minus, Plus, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardSkeleton } from '@/components/shared/loading-skeletons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAdjustStockMutation, useSellerInventory } from '@/hooks/use-scentora-queries';
import { formatDateTime } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';

export default function SellerInventoryPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data, isLoading } = useSellerInventory();
  const adjustMutation = useAdjustStockMutation();

  const [filterMode, setFilterMode] = useState<'ALL' | 'LOW' | 'OUT'>('ALL');
  const [customTarget, setCustomTarget] = useState<{
    variantId: string;
    label: string;
    currentStock: number;
  } | null>(null);
  const [deltaInput, setDeltaInput] = useState('10');
  const [reasonInput, setReasonInput] = useState('New boutique shipment received');

  if (isLoading || !data) {
    return <DashboardSkeleton />;
  }

  const filteredRows = data.rows.filter((r) => {
    if (filterMode === 'LOW') return r.lowStock && r.variant.stock > 0;
    if (filterMode === 'OUT') return r.variant.stock === 0;
    return true;
  });

  const quickAdjust = (variantId: string, delta: number, reason: string) => {
    adjustMutation.mutate(
      { variantId, delta, reason },
      {
        onSuccess: () => toast.success(`Stock adjusted (${delta > 0 ? `+${delta}` : delta}).`),
        onError: () => toast.error('Unable to adjust stock.'),
      }
    );
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTarget) return;
    const delta = Number(deltaInput);
    if (!Number.isFinite(delta) || delta === 0) {
      toast.error('Enter a non-zero quantity change.');
      return;
    }
    quickAdjust(customTarget.variantId, delta, reasonInput);
    setCustomTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            STOCK &amp; REPLENISHMENT
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium">{t('seller.inventory')}</h1>
        </div>

        <div className="flex gap-1 rounded-lg border border-border bg-card p-1 text-xs">
          {(
            [
              { id: 'ALL', label: `All (${data.rows.length})` },
              {
                id: 'LOW',
                label: `Low Stock (${data.rows.filter((r) => r.lowStock && r.variant.stock > 0).length})`,
              },
              {
                id: 'OUT',
                label: `Out (${data.rows.filter((r) => r.variant.stock === 0).length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-[#3B241B] text-[#FAF7F2]'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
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
                <TableHead>Size / SKU</TableHead>
                <TableHead>Stock Level</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Quick Adjustment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.map(({ variant, product, lowStock }) => (
                <TableRow key={variant.id}>
                  <TableCell className="font-medium">{product.name}</TableCell>
                  <TableCell>
                    <span className="font-semibold">{variant.sizeMl}ml</span>
                    <span className="ml-2 font-mono text-xs text-muted-foreground">
                      {variant.sku}
                    </span>
                  </TableCell>
                  <TableCell className="text-base font-semibold tabular-nums">
                    {variant.stock}
                  </TableCell>
                  <TableCell>
                    {variant.stock === 0 ? (
                      <Badge variant="destructive">{t('common.outOfStock')}</Badge>
                    ) : lowStock ? (
                      <Badge
                        variant="outline"
                        className="border-amber-300 bg-amber-50 text-amber-800"
                      >
                        {t('common.lowStock')} (≤{data.lowStockThreshold})
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="border-emerald-200 bg-emerald-50 text-emerald-800"
                      >
                        {t('common.inStock')}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        size="icon-sm"
                        variant="outline"
                        disabled={variant.stock <= 0 || adjustMutation.isPending}
                        onClick={() => quickAdjust(variant.id, -1, 'Quick -1 stock count')}
                      >
                        <Minus className="size-3.5" />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        disabled={adjustMutation.isPending}
                        onClick={() => quickAdjust(variant.id, 1, 'Quick +1 bottle restock')}
                      >
                        <Plus className="size-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setCustomTarget({
                            variantId: variant.id,
                            label: `${product.name} (${variant.sizeMl}ml)`,
                            currentStock: variant.stock,
                          });
                          setDeltaInput('5');
                          setReasonInput('Batch replenishment');
                        }}
                      >
                        <SlidersHorizontal className="size-3.5" />
                        {t('seller.adjustStock')}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Inventory Movement Log */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-medium">
            Stock Movement Ledger
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Product &amp; Variant</TableHead>
                <TableHead>Change</TableHead>
                <TableHead>Before → After</TableHead>
                <TableHead>Reason</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.logs.slice(0, 12).map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(log.createdAt, locale)}
                  </TableCell>
                  <TableCell className="text-sm font-medium">
                    {log.productName} ({log.sizeMl}ml)
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center gap-0.5 text-xs font-semibold ${
                        log.delta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {log.delta >= 0 ? (
                        <ArrowUpRight className="size-3.5" />
                      ) : (
                        <ArrowDownRight className="size-3.5" />
                      )}
                      {log.delta > 0 ? `+${log.delta}` : log.delta}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs tabular-nums">
                    {log.previousStock} → <strong>{log.newStock}</strong>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{log.reason}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(customTarget)} onOpenChange={(o) => !o && setCustomTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {t('seller.adjustStock')}
            </DialogTitle>
          </DialogHeader>
          {customTarget && (
            <form onSubmit={handleCustomSubmit} className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {customTarget.label} — Current Stock: <strong>{customTarget.currentStock}</strong>
              </p>
              <div className="space-y-1.5">
                <Label>Quantity Delta (positive to add, negative to deduct)</Label>
                <Input
                  type="number"
                  value={deltaInput}
                  onChange={(e) => setDeltaInput(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t('seller.stockReason')}</Label>
                <Input
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  required
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCustomTarget(null)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" className="bg-[#3B241B] text-[#FAF7F2]">
                  {t('common.confirm')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
