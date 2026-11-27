'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { RotateCcw, ShieldBan, Star } from 'lucide-react';
import { toast } from 'sonner';
import { PriceDisplay } from '@/components/shared/price-display';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  useAdminVendors,
  useReinstateVendorMutation,
  useSuspendVendorMutation,
} from '@/hooks/use-scentora-queries';
import type { Vendor } from '@/types/domain';

export default function AdminVendorsPage() {
  const t = useTranslations();
  const { data: rows = [], isLoading } = useAdminVendors();
  const suspendMutation = useSuspendVendorMutation();
  const reinstateMutation = useReinstateVendorMutation();

  const [suspendTarget, setSuspendTarget] = useState<Vendor | null>(null);
  const [suspendReason, setSuspendReason] = useState('');

  const handleSuspend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendTarget || !suspendReason.trim()) {
      toast.error('Please enter a suspension reason.');
      return;
    }
    suspendMutation.mutate(
      { vendorId: suspendTarget.id, reason: suspendReason },
      {
        onSuccess: () => {
          toast.success(
            `${suspendTarget.shopName} suspended. Seller Studio access immediately revoked.`
          );
          setSuspendTarget(null);
          setSuspendReason('');
        },
        onError: () => toast.error('Unable to suspend vendor.'),
      }
    );
  };

  const handleReinstate = (vendor: Vendor) => {
    reinstateMutation.mutate(vendor.id, {
      onSuccess: () => toast.success(`${vendor.shopName} reinstated to ACTIVE status.`),
      onError: () => toast.error('Unable to reinstate vendor.'),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          BOUTIQUE COMPLIANCE
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.vendors')}</h1>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Boutique</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Catalog</TableHead>
                <TableHead>GMV / Orders</TableHead>
                <TableHead>Commission</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">{t('common.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                    {t('common.loading')}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map(({ vendor, ownerName, ownerEmail, productCount, orderCount, gmvUsd }) => (
                  <TableRow key={vendor.id}>
                    <TableCell>
                      <p className="font-medium">{vendor.shopName}</p>
                      <p className="text-xs text-muted-foreground">
                        {vendor.province} ·{' '}
                        <span className="inline-flex items-center gap-0.5">
                          <Star className="size-3 fill-[#C2A061] text-[#C2A061]" />
                          {vendor.ratingAverage.toFixed(1)}
                        </span>
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm">{ownerName}</p>
                      <p className="text-xs text-muted-foreground">{ownerEmail}</p>
                    </TableCell>
                    <TableCell className="text-sm">{productCount} fragrances</TableCell>
                    <TableCell>
                      <PriceDisplay amountUsd={gmvUsd} className="font-semibold" />
                      <p className="text-xs text-muted-foreground">{orderCount} orders</p>
                    </TableCell>
                    <TableCell className="text-xs">
                      {vendor.commissionRateOverride !== undefined
                        ? `${vendor.commissionRateOverride}% (Custom)`
                        : 'Platform Default'}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={vendor.status} />
                      {vendor.status === 'SUSPENDED' && vendor.suspensionReason && (
                        <p className="mt-1 max-w-48 truncate text-[11px] text-rose-700">
                          {vendor.suspensionReason}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {vendor.status === 'ACTIVE' ? (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            setSuspendTarget(vendor);
                            setSuspendReason('');
                          }}
                        >
                          <ShieldBan className="size-3.5" />
                          {t('admin.suspend')}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          className="bg-emerald-700 text-white hover:bg-emerald-800"
                          disabled={reinstateMutation.isPending}
                          onClick={() => handleReinstate(vendor)}
                        >
                          <RotateCcw className="size-3.5" />
                          {t('admin.reinstate')}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(suspendTarget)} onOpenChange={(o) => !o && setSuspendTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              Suspend {suspendTarget?.shopName}
            </DialogTitle>
            <DialogDescription>{t('admin.suspensionReasonPrompt')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSuspend} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Suspension Reason</Label>
              <Textarea
                rows={4}
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="State compliance or authenticity audit findings..."
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSuspendTarget(null)}>
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={suspendMutation.isPending}
              >
                Confirm Suspension
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
