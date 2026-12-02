'use client';

import { useTranslations } from 'next-intl';
import { CheckCircle2, PlusCircle } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardSkeleton } from '@/components/shared/loading-skeletons';
import { PriceDisplay } from '@/components/shared/price-display';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useAdminSettlements,
  useGenerateSettlementMutation,
  useMarkSettlementPaidMutation,
} from '@/hooks/use-scentora-queries';
import { formatDate } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';

export default function AdminSettlementsPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data, isLoading } = useAdminSettlements();
  const generateMutation = useGenerateSettlementMutation();
  const markPaidMutation = useMarkSettlementPaidMutation();

  if (isLoading || !data) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          VENDOR DISBURSEMENTS
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.settlements')}</h1>
      </div>

      {/* Pending Unsettled Balances */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-medium">
            Unsettled Delivered Orders by Boutique
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Boutique</TableHead>
                <TableHead>Delivered Orders</TableHead>
                <TableHead>Gross Sales</TableHead>
                <TableHead>Commission</TableHead>
                <TableHead>Net Payable</TableHead>
                <TableHead className="text-right">{t('common.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.pendingByVendor.map((row) => (
                <TableRow key={row.vendor.id}>
                  <TableCell>
                    <p className="font-medium">{row.vendor.shopName}</p>
                    <p className="text-xs text-muted-foreground">
                      {row.vendor.payoutBankName} · {row.vendor.payoutAccountNumber}
                    </p>
                  </TableCell>
                  <TableCell>{row.orderCount}</TableCell>
                  <TableCell>
                    <PriceDisplay amountUsd={row.grossSalesUsd} />
                  </TableCell>
                  <TableCell className="text-[#9A7A3F]">
                    <PriceDisplay amountUsd={row.commissionUsd} />
                  </TableCell>
                  <TableCell className="font-semibold text-emerald-700">
                    <PriceDisplay amountUsd={row.netPayoutUsd} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      disabled={row.orderCount === 0 || generateMutation.isPending}
                      className="bg-[#3B241B] text-[#FAF7F2]"
                      onClick={() =>
                        generateMutation.mutate(row.vendor.id, {
                          onSuccess: (stl) =>
                            toast.success(`Settlement batch ${stl.batchCode} generated.`),
                          onError: () => toast.error('No eligible delivered orders.'),
                        })
                      }
                    >
                      <PlusCircle className="size-3.5 text-[#C2A061]" />
                      {t('admin.generateSettlement')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Historical & Active Settlement Batches */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-medium">
            Settlement Batch Ledger
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Batch Code</TableHead>
                <TableHead>Boutique</TableHead>
                <TableHead>Gross / Fee</TableHead>
                <TableHead>Net Payout</TableHead>
                <TableHead>Payout Destination</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">{t('common.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.settlements.map((stl) => (
                <TableRow key={stl.id}>
                  <TableCell>
                    <p className="font-mono text-xs font-semibold">{stl.batchCode}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDate(stl.createdAt, locale)}
                    </p>
                  </TableCell>
                  <TableCell className="font-medium">{stl.vendorName}</TableCell>
                  <TableCell className="text-xs">
                    <PriceDisplay amountUsd={stl.grossSalesUsd} />
                    <span className="ml-1 text-muted-foreground">
                      (-${stl.commissionUsd.toFixed(2)})
                    </span>
                  </TableCell>
                  <TableCell className="font-semibold text-emerald-700">
                    <PriceDisplay amountUsd={stl.netPayoutUsd} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {stl.payoutMethod}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={stl.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    {stl.status !== 'PAID' ? (
                      <Button
                        size="sm"
                        className="bg-emerald-700 text-white hover:bg-emerald-800"
                        disabled={markPaidMutation.isPending}
                        onClick={() =>
                          markPaidMutation.mutate(stl.id, {
                            onSuccess: () =>
                              toast.success(`Batch ${stl.batchCode} marked as PAID.`),
                          })
                        }
                      >
                        <CheckCircle2 className="size-3.5" />
                        {t('admin.markPaid')}
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Paid {stl.paidAt ? formatDate(stl.paidAt, locale) : ''}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
