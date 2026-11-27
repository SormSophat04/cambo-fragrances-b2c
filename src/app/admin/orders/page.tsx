'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Eye, Search } from 'lucide-react';
import { toast } from 'sonner';
import { PriceDisplay } from '@/components/shared/price-display';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useAdminOrders,
  useAdminUpdateOrderStatusMutation,
} from '@/hooks/use-scentora-queries';
import { formatDateTime } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';
import type { Order, OrderStatus } from '@/types/domain';

const STATUSES: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
];

export default function AdminOrdersPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data: orders = [], isLoading } = useAdminOrders();
  const updateStatus = useAdminUpdateOrderStatusMutation();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState<Order | null>(null);

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === 'ALL' || o.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.vendorName.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          MARKETPLACE FULFILLMENT
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.orders')}</h1>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, boutique, client..."
            className="bg-card pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? 'ALL')}>
          <SelectTrigger className="w-44 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('common.all')}</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Boutique</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Total / Commission</TableHead>
                <TableHead>Payment</TableHead>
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
                filtered.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <p className="font-mono text-xs font-semibold">{order.orderNumber}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDateTime(order.createdAt, locale)}
                      </p>
                    </TableCell>
                    <TableCell className="font-medium">{order.vendorName}</TableCell>
                    <TableCell>
                      <p className="text-sm">{order.customerName}</p>
                      <p className="text-xs text-muted-foreground">
                        {order.shippingAddress.province}
                      </p>
                    </TableCell>
                    <TableCell>
                      <PriceDisplay amountUsd={order.totalUsd} className="font-semibold" />
                      <p className="text-[11px] text-[#9A7A3F]">
                        Fee: <PriceDisplay amountUsd={order.commissionUsd} className="text-[11px]" /> (
                        {order.commissionRate}%)
                      </p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={order.paymentStatus} />
                    </TableCell>
                    <TableCell>
                      <Select
                        value={order.status}
                        onValueChange={(v) =>
                          v &&
                          updateStatus.mutate(
                            { orderId: order.id, status: v as OrderStatus },
                            {
                              onSuccess: () =>
                                toast.success(`Order ${order.orderNumber} set to ${v}.`),
                            }
                          )
                        }
                      >
                        <SelectTrigger className="h-7 w-36 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" onClick={() => setSelected(order)}>
                        <Eye className="size-4" />
                        {t('common.view')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              Order {selected?.orderNumber}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={selected.status} />
                <StatusBadge status={selected.paymentStatus} />
              </div>
              <p className="text-xs text-muted-foreground">
                Boutique: <strong className="text-foreground">{selected.vendorName}</strong> ·
                Client: <strong className="text-foreground">{selected.customerName}</strong>
              </p>
              <div className="space-y-2 rounded-lg bg-[#FAF7F2] p-3 text-xs">
                {selected.items.map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span>
                      {item.productName} ({item.sizeMl}ml) × {item.quantity}
                    </span>
                    <PriceDisplay amountUsd={item.lineTotalUsd} />
                  </div>
                ))}
              </div>
              <Separator />
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span>Order Total</span>
                  <PriceDisplay amountUsd={selected.totalUsd} showSecondary />
                </div>
                <div className="flex justify-between text-[#9A7A3F]">
                  <span>Platform Commission ({selected.commissionRate}%)</span>
                  <PriceDisplay amountUsd={selected.commissionUsd} />
                </div>
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>Vendor Net Settlement</span>
                  <PriceDisplay amountUsd={selected.vendorNetUsd} />
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
