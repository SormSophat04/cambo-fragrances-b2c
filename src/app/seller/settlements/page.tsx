'use client';

import { useTranslations } from 'next-intl';
import { Download, Percent, Receipt, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { KpiCard } from '@/components/dashboard/kpi-card';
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
import { useSellerSettlements } from '@/hooks/use-scentora-queries';
import { formatDate } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';

export default function SellerSettlementsPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data, isLoading } = useSellerSettlements();

  if (isLoading || !data) {
    return <DashboardSkeleton />;
  }

  const totalPaidOut = data.settlements
    .filter((s) => s.status === 'PAID')
    .reduce((sum, s) => sum + s.netPayoutUsd, 0);
  const unsettledNet = data.unsettledOrders.reduce((sum, o) => sum + o.vendorNetUsd, 0);

  const exportCsv = () => {
    const headers = ['Batch Code', 'Period', 'Gross USD', 'Commission USD', 'Net Payout USD', 'Status', 'Paid Date'];
    const rows = data.settlements.map((s) => [
      s.batchCode,
      s.periodLabel,
      s.grossSalesUsd.toFixed(2),
      s.commissionUsd.toFixed(2),
      s.netPayoutUsd.toFixed(2),
      s.status,
      s.paidAt ?? 'Pending',
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scentora-settlements.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Settlement ledger exported to CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            FINANCE &amp; PAYOUTS
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium">{t('seller.settlements')}</h1>
        </div>
        <Button variant="outline" onClick={exportCsv}>
          <Download className="size-4" />
          {t('seller.exportCsv')}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Total Paid Payouts"
          value={<PriceDisplay amountUsd={totalPaidOut} />}
          icon={Wallet}
          highlight
        />
        <KpiCard
          label={t('seller.kpiPendingPayout')}
          value={<PriceDisplay amountUsd={unsettledNet} />}
          subtext={`${data.unsettledOrders.length} delivered order(s) ready`}
          icon={Receipt}
        />
        <KpiCard
          label="Boutique Commission Rate"
          value={`${data.commissionRate}%`}
          subtext="Set by Scentora Admin governance"
          icon={Percent}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-medium">Settlement Batches</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Batch Code</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Gross Sales</TableHead>
                <TableHead>Commission</TableHead>
                <TableHead>Net Payout</TableHead>
                <TableHead>Bank Method</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.settlements.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                    No settlement batches generated yet.
                  </TableCell>
                </TableRow>
              ) : (
                data.settlements.map((stl) => (
                  <TableRow key={stl.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {stl.batchCode}
                    </TableCell>
                    <TableCell>{stl.periodLabel}</TableCell>
                    <TableCell>
                      <PriceDisplay amountUsd={stl.grossSalesUsd} />
                    </TableCell>
                    <TableCell className="text-rose-700">
                      -<PriceDisplay amountUsd={stl.commissionUsd} />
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
                    <TableCell className="text-xs text-muted-foreground">
                      {stl.paidAt ? formatDate(stl.paidAt, locale) : formatDate(stl.createdAt, locale)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {data.unsettledOrders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl font-medium">
              Unsettled Delivered Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Delivered</TableHead>
                  <TableHead>Gross</TableHead>
                  <TableHead>Commission</TableHead>
                  <TableHead>Net Receivable</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.unsettledOrders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs font-semibold">{o.orderNumber}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(o.updatedAt, locale)}
                    </TableCell>
                    <TableCell>
                      <PriceDisplay amountUsd={o.totalUsd} />
                    </TableCell>
                    <TableCell className="text-rose-700">
                      -<PriceDisplay amountUsd={o.commissionUsd} /> ({o.commissionRate}%)
                    </TableCell>
                    <TableCell className="font-semibold">
                      <PriceDisplay amountUsd={o.vendorNetUsd} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
