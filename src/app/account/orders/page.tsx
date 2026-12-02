'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Package } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { PriceDisplay } from '@/components/shared/price-display';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  useCancelCustomerOrderMutation,
  useCustomerOrders,
} from '@/hooks/use-scentora-queries';
import { formatDate } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';

export default function AccountOrdersPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data: orders = [], isLoading } = useCustomerOrders();
  const cancelMutation = useCancelCustomerOrderMutation();

  const handleCancel = (orderId: string) => {
    cancelMutation.mutate(orderId, {
      onSuccess: () => toast.success('Order cancelled and stock restored.'),
      onError: () => toast.error('This order can no longer be cancelled.'),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">{t('account.ordersTitle')}</h1>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Package className="size-6" />}
          title={t('account.ordersEmpty')}
          action={
            <Button className="bg-[#3B241B] text-[#FAF7F2]" render={<Link href="/catalog" />}>
              {t('cart.continueShopping')}
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="space-y-4 rounded-xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold">{order.orderNumber}</span>
                    <StatusBadge status={order.status} />
                    <StatusBadge status={order.paymentStatus} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t('account.orderDate')} {formatDate(order.createdAt, locale)} · {order.vendorName}
                  </p>
                </div>
                <div className="text-right">
                  <PriceDisplay amountUsd={order.totalUsd} showSecondary className="text-base font-semibold" />
                  <p className="text-[11px] text-muted-foreground">{order.paymentMethod.replaceAll('_', ' ')}</p>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-14 w-12 overflow-hidden rounded-md border border-border/60 bg-white">
                        <Image src={item.image} alt={item.productName} fill className="object-contain p-1" sizes="48px" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{item.productName}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.brandName} · {item.sizeMl}ml × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <PriceDisplay amountUsd={item.lineTotalUsd} className="text-sm" />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
                <span>
                  Deliver to: {order.shippingAddress.streetAddress}, {order.shippingAddress.district},{' '}
                  {order.shippingAddress.province}
                </span>
                {(order.status === 'PENDING' || order.status === 'CONFIRMED') && (
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={cancelMutation.isPending}
                    onClick={() => handleCancel(order.id)}
                  >
                    {t('account.cancelOrder')}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
