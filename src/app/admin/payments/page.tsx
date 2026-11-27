'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CreditCard, Search } from 'lucide-react';
import { toast } from 'sonner';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { PriceDisplay } from '@/components/shared/price-display';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useAdminPayments,
  useUpdatePaymentStatusMutation,
} from '@/hooks/use-scentora-queries';
import { formatDateTime } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';
import type { PaymentStatus } from '@/types/domain';

export default function AdminPaymentsPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data: payments = [], isLoading } = useAdminPayments();
  const updatePayment = useUpdatePaymentStatusMutation();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = payments.filter((p) => {
    const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.transactionRef.toLowerCase().includes(q) ||
      p.orderNumber.toLowerCase().includes(q) ||
      p.customerName.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const paidTotal = payments
    .filter((p) => p.status === 'PAID')
    .reduce((sum, p) => sum + p.amountUsd, 0);
  const pendingTotal = payments
    .filter((p) => p.status === 'PENDING')
    .reduce((sum, p) => sum + p.amountUsd, 0);
  const refundedTotal = payments
    .filter((p) => p.status === 'REFUNDED')
    .reduce((sum, p) => sum + p.amountUsd, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          SIMULATED PAYMENT LEDGER
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.payments')}</h1>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Captured (Simulated)"
          value={<PriceDisplay amountUsd={paidTotal} />}
          icon={CreditCard}
          highlight
        />
        <KpiCard
          label="Pending / COD"
          value={<PriceDisplay amountUsd={pendingTotal} />}
          icon={CreditCard}
        />
        <KpiCard
          label="Refunded"
          value={<PriceDisplay amountUsd={refundedTotal} />}
          icon={CreditCard}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transaction ref, order #..."
            className="bg-card pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? 'ALL')}>
          <SelectTrigger className="w-40 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('common.all')}</SelectItem>
            <SelectItem value="PAID">PAID</SelectItem>
            <SelectItem value="PENDING">PENDING</SelectItem>
            <SelectItem value="REFUNDED">REFUNDED</SelectItem>
            <SelectItem value="FAILED">FAILED</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Transaction Ref</TableHead>
                <TableHead>Order / Boutique</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Reconcile</TableHead>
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
                filtered.map((pay) => (
                  <TableRow key={pay.id}>
                    <TableCell>
                      <p className="font-mono text-xs font-semibold">{pay.transactionRef}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDateTime(pay.createdAt, locale)}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-mono text-xs">{pay.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">{pay.vendorName}</p>
                    </TableCell>
                    <TableCell className="text-sm">{pay.customerName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">
                        {pay.method.replaceAll('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <PriceDisplay amountUsd={pay.amountUsd} className="font-semibold" />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={pay.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Select
                        value={pay.status}
                        onValueChange={(v) =>
                          v &&
                          updatePayment.mutate(
                            { paymentId: pay.id, status: v as PaymentStatus },
                            {
                              onSuccess: () =>
                                toast.success(`Payment ${pay.transactionRef} marked ${v}.`),
                            }
                          )
                        }
                      >
                        <SelectTrigger className="ml-auto h-7 w-32 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PAID">PAID</SelectItem>
                          <SelectItem value="PENDING">PENDING</SelectItem>
                          <SelectItem value="REFUNDED">REFUNDED</SelectItem>
                          <SelectItem value="FAILED">FAILED</SelectItem>
                        </SelectContent>
                      </Select>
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
