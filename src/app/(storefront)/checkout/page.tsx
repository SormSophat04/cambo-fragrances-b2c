'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Info,
  Lock,
  QrCode,
  ShoppingBag,
  Smartphone,
} from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { PriceDisplay } from '@/components/shared/price-display';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import {
  useCheckoutMutation,
  useCurrentUser,
  usePlatformSettings,
  useProductsByIds,
} from '@/hooks/use-scentora-queries';
import { cn } from '@/lib/utils';
import { catalogService } from '@/services/catalog.service';
import { useAppStore } from '@/stores/use-app-store';
import { CAMBODIA_PROVINCES, type Order, type PaymentMethod } from '@/types/domain';

const checkoutSchema = z.object({
  fullName: z.string().min(2, 'Recipient name is required'),
  phone: z.string().min(8, 'Valid Cambodian phone is required'),
  province: z.string().min(2, 'Province is required'),
  district: z.string().min(2, 'Khan / District is required'),
  streetAddress: z.string().min(4, 'Street address is required'),
  notes: z.string().optional(),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export default function CheckoutPage() {
  const t = useTranslations();
  const cart = useAppStore((s) => s.cart);
  const currency = useAppStore((s) => s.currency);
  const appliedPromoCode = useAppStore((s) => s.appliedPromoCode);

  const { data: user } = useCurrentUser();
  const { data: settings } = usePlatformSettings();
  const productIds = Array.from(new Set(cart.map((c) => c.productId)));
  const { data: products = [] } = useProductsByIds(productIds);
  const checkoutMutation = useCheckoutMutation();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('ABA_KHQR');
  const [placedOrders, setPlacedOrders] = useState<Order[] | null>(null);

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      province: 'Phnom Penh',
      district: '',
      streetAddress: '',
      notes: '',
    },
  });
  const watchedProvince = useWatch({ control: form.control, name: 'province' });

  useEffect(() => {
    if (user) {
      form.reset({
        fullName: user.defaultAddress?.fullName ?? user.fullName,
        phone: user.defaultAddress?.phone ?? user.phone,
        province: user.defaultAddress?.province ?? 'Phnom Penh',
        district: user.defaultAddress?.district ?? '',
        streetAddress: user.defaultAddress?.streetAddress ?? '',
        notes: user.defaultAddress?.notes ?? '',
      });
    }
  }, [user, form]);

  const lines = useMemo(
    () =>
      cart
        .map((item) => {
          const product = products.find((p) => p.id === item.productId);
          const variant = product?.variants.find((v) => v.id === item.variantId);
          if (!product || !variant) return null;
          return {
            item,
            product,
            variant,
            lineTotalUsd: Number((variant.priceUsd * item.quantity).toFixed(2)),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [cart, products]
  );

  const subtotalUsd = lines.reduce((sum, l) => sum + l.lineTotalUsd, 0);
  const vendorSubtotals = useMemo(() => {
    const map: Record<string, number> = {};
    for (const l of lines) {
      map[l.product.vendorId] = Number(((map[l.product.vendorId] ?? 0) + l.lineTotalUsd).toFixed(2));
    }
    return map;
  }, [lines]);

  const { data: promoEval } = useQuery({
    queryKey: ['checkoutPromoEval', appliedPromoCode, vendorSubtotals],
    queryFn: async () => {
      if (!appliedPromoCode) return null;
      try {
        return await catalogService.validatePromoCode(appliedPromoCode, vendorSubtotals);
      } catch {
        return null;
      }
    },
    enabled: Boolean(appliedPromoCode) && lines.length > 0,
  });

  const discountUsd = promoEval?.discountUsd ?? 0;
  const freeThreshold = settings?.freeShippingThresholdUsd ?? 120;
  const defaultShipping = settings?.defaultShippingUsd ?? 3.5;
  const netMerchandise = Math.max(0, subtotalUsd - discountUsd);
  const shippingUsd = netMerchandise >= freeThreshold || lines.length === 0 ? 0 : defaultShipping;
  const totalUsd = Number((netMerchandise + shippingUsd).toFixed(2));

  const paymentOptions: Array<{
    id: PaymentMethod;
    title: string;
    desc: string;
    icon: typeof QrCode;
  }> = [
    { id: 'ABA_KHQR', title: t('checkout.payAba'), desc: t('checkout.payAbaDesc'), icon: QrCode },
    { id: 'WING_PAY', title: t('checkout.payWing'), desc: t('checkout.payWingDesc'), icon: Smartphone },
    { id: 'CARD_SIM', title: t('checkout.payCard'), desc: t('checkout.payCardDesc'), icon: CreditCard },
    { id: 'CASH_ON_DELIVERY', title: t('checkout.payCod'), desc: t('checkout.payCodDesc'), icon: Banknote },
  ];

  const onSubmit = (values: CheckoutFormValues) => {
    checkoutMutation.mutate(
      {
        items: cart,
        shippingAddress: values,
        paymentMethod,
        currencyDisplayed: currency,
        promoCode: appliedPromoCode ?? undefined,
      },
      {
        onSuccess: (orders) => {
          setPlacedOrders(orders);
          toast.success(t('checkout.successTitle'));
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : 'Checkout failed');
        },
      }
    );
  };

  if (placedOrders) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="space-y-6 rounded-2xl border border-[#C2A061]/50 bg-card p-8 text-center shadow-sm">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="size-9" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-4xl font-medium">{t('checkout.successTitle')}</h1>
            <p className="text-sm text-muted-foreground">{t('checkout.successDesc')}</p>
          </div>
          <div className="space-y-2 rounded-xl border border-border bg-[#FAF7F2] p-4 text-left">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {t('checkout.orderNumbers')}
            </p>
            {placedOrders.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between border-t border-border/60 pt-2 text-sm first:border-t-0 first:pt-0"
              >
                <div>
                  <span className="font-mono font-semibold">{order.orderNumber}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{order.vendorName}</span>
                </div>
                <PriceDisplay amountUsd={order.totalUsd} className="font-semibold" />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button className="bg-[#171615] text-[#FAF7F2]" render={<Link href="/account/orders" />}>
              {t('checkout.viewOrders')}
            </Button>
            <Button variant="outline" render={<Link href="/catalog" />}>
              {t('cart.continueShopping')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<Lock className="size-6" />}
          title={t('checkout.title')}
          description={t('checkout.signInRequired')}
          action={
            <Button className="bg-[#171615] text-[#FAF7F2]" render={<Link href="/login" />}>
              {t('nav.signIn')}
            </Button>
          }
        />
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<ShoppingBag className="size-6" />}
          title={t('cart.emptyTitle')}
          description={t('cart.emptyDesc')}
          action={
            <Button className="bg-[#171615] text-[#FAF7F2]" render={<Link href="/catalog" />}>
              {t('cart.continueShopping')}
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          SCENTORA CONCIERGE CHECKOUT
        </p>
        <h1 className="mt-1 font-display text-4xl font-medium">{t('checkout.title')}</h1>
      </div>

      <Alert className="mb-8 border-[#C2A061]/50 bg-[#F4ECDF]/70">
        <Info className="size-4 text-[#9A7A3F]" />
        <AlertDescription className="text-xs text-[#3F3931]">
          {t('checkout.simulationBanner')}
        </AlertDescription>
      </Alert>

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        <div className="space-y-8 lg:col-span-7">
          {/* Delivery Details */}
          <div className="space-y-5 rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl font-medium">{t('checkout.shippingTitle')}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fullName">{t('checkout.fullName')}</Label>
                <Input id="fullName" {...form.register('fullName')} />
                {form.formState.errors.fullName && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.fullName.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">{t('checkout.phone')}</Label>
                <Input id="phone" placeholder="+855 12 345 678" {...form.register('phone')} />
                {form.formState.errors.phone && (
                  <p className="text-xs text-destructive">{form.formState.errors.phone.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>{t('checkout.province')}</Label>
                <Select
                  value={watchedProvince ?? 'Phnom Penh'}
                  onValueChange={(v) => form.setValue('province', v ?? 'Phnom Penh')}
                >
                  <SelectTrigger className="w-full bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CAMBODIA_PROVINCES.map((prov) => (
                      <SelectItem key={prov} value={prov}>
                        {prov}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="district">{t('checkout.district')}</Label>
                <Input id="district" placeholder="BKK1 / Daun Penh" {...form.register('district')} />
                {form.formState.errors.district && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.district.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="streetAddress">{t('checkout.streetAddress')}</Label>
                <Input id="streetAddress" {...form.register('streetAddress')} />
                {form.formState.errors.streetAddress && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.streetAddress.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="notes">{t('checkout.notes')}</Label>
                <Textarea id="notes" rows={2} {...form.register('notes')} />
              </div>
            </div>
          </div>

          {/* Payment Simulation Method */}
          <div className="space-y-4 rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl font-medium">{t('checkout.paymentTitle')}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {paymentOptions.map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    className={cn(
                      'flex items-start gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer',
                      active
                        ? 'border-[#171615] bg-[#171615] text-[#FAF7F2]'
                        : 'border-border bg-background hover:border-[#C2A061]'
                    )}
                  >
                    <Icon className={cn('mt-0.5 size-5 shrink-0', active ? 'text-[#C2A061]' : 'text-[#9A7A3F]')} />
                    <div>
                      <p className="text-sm font-semibold">{opt.title}</p>
                      <p className={cn('mt-0.5 text-xs', active ? 'text-[#CFC6B8]' : 'text-muted-foreground')}>
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-5 rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl font-medium">{t('checkout.orderSummary')}</h2>
            <div className="space-y-3">
              {lines.map(({ item, product, variant, lineTotalUsd }) => (
                <div key={item.variantId} className="flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {variant.sizeMl}ml × {item.quantity} · {product.vendor.shopName}
                    </p>
                  </div>
                  <PriceDisplay amountUsd={lineTotalUsd} className="shrink-0" />
                </div>
              ))}
            </div>
            {appliedPromoCode && (
              <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                Promo code <strong>{appliedPromoCode}</strong> will apply to eligible boutique items.
              </div>
            )}
            <Separator />
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('cart.subtotal')}</span>
                <PriceDisplay amountUsd={subtotalUsd} />
              </div>
              {discountUsd > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{t('cart.discount')}</span>
                  <span>
                    -<PriceDisplay amountUsd={discountUsd} className="text-emerald-700" />
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('cart.shipping')}</span>
                {shippingUsd === 0 ? (
                  <span className="text-emerald-700">{t('cart.freeShipping')}</span>
                ) : (
                  <PriceDisplay amountUsd={shippingUsd} />
                )}
              </div>
              <Separator />
              <div className="flex items-baseline justify-between pt-1">
                <span className="font-semibold">{t('cart.total')}</span>
                <PriceDisplay amountUsd={totalUsd} showSecondary className="text-xl font-semibold" />
              </div>
            </div>
            <Button
              type="submit"
              size="lg"
              disabled={checkoutMutation.isPending}
              className="h-11 w-full bg-[#171615] text-sm font-semibold text-[#FAF7F2] hover:bg-[#2C2926]"
            >
              {checkoutMutation.isPending ? t('checkout.placingOrder') : t('checkout.placeOrder')}
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}
