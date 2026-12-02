'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { PriceDisplay } from '@/components/shared/price-display';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { usePlatformSettings, useProductsByIds } from '@/hooks/use-scentora-queries';
import { getLocalizedField } from '@/lib/format';
import { catalogService } from '@/services/catalog.service';
import { useAppStore } from '@/stores/use-app-store';

export default function CartPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const cart = useAppStore((s) => s.cart);
  const appliedPromoCode = useAppStore((s) => s.appliedPromoCode);
  const setAppliedPromoCode = useAppStore((s) => s.setAppliedPromoCode);
  const updateQty = useAppStore((s) => s.updateCartQuantity);
  const removeFromCart = useAppStore((s) => s.removeFromCart);
  const clearCart = useAppStore((s) => s.clearCart);

  const [promoInput, setPromoInput] = useState(appliedPromoCode ?? '');
  const [promoLoading, setPromoLoading] = useState(false);

  const productIds = Array.from(new Set(cart.map((c) => c.productId)));
  const { data: products = [] } = useProductsByIds(productIds);
  const { data: settings } = usePlatformSettings();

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

  const { data: activePromoEval } = useQuery({
    queryKey: ['cartPromoEval', appliedPromoCode, vendorSubtotals],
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

  const promoDiscountUsd = activePromoEval?.discountUsd ?? 0;
  const freeThreshold = settings?.freeShippingThresholdUsd ?? 120;
  const defaultShipping = settings?.defaultShippingUsd ?? 3.5;
  const netMerchandise = Math.max(0, subtotalUsd - promoDiscountUsd);
  const shippingUsd = netMerchandise >= freeThreshold || lines.length === 0 ? 0 : defaultShipping;
  const totalUsd = Number((netMerchandise + shippingUsd).toFixed(2));

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    try {
      const res = await catalogService.validatePromoCode(promoInput, vendorSubtotals);
      setAppliedPromoCode(res.promotion.code);
      toast.success(`Promo ${res.promotion.code} applied!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid promo code';
      if (msg.startsWith('PROMO_MIN_ORDER:')) {
        toast.error(`Minimum order for this code is $${msg.split(':')[1]}`);
      } else if (msg === 'PROMO_VENDOR_MISMATCH') {
        toast.error('This promo code applies to items from another boutique.');
      } else {
        toast.error('Promo code is invalid or expired. Try PHNOM10, ANGKOR25, or OUD15.');
      }
      setAppliedPromoCode(null);
    } finally {
      setPromoLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          icon={<ShoppingBag className="size-6" />}
          title={t('cart.emptyTitle')}
          description={t('cart.emptyDesc')}
          action={
            <Button className="bg-[#3B241B] text-[#FAF7F2]" render={<Link href="/catalog" />}>
              {t('cart.continueShopping')}
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            SCENTORA BAG
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium">{t('cart.title')}</h1>
        </div>
        <Button variant="ghost" size="sm" onClick={clearCart} className="text-muted-foreground">
          <Trash2 className="size-4" />
          {t('cart.clearBag')}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Line Items */}
        <div className="space-y-4 lg:col-span-8">
          {lines.map(({ item, product, variant, lineTotalUsd }) => (
            <div
              key={item.variantId}
              className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center"
            >
              <Link
                href={`/products/${product.slug}`}
                className="relative h-28 w-24 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-white"
              >
                <Image
                  src={product.images[0] ?? '/images/perfumes/lv-ombre-nomade-front.jpg'}
                  alt={product.name}
                  fill
                  className="object-contain p-1.5"
                  sizes="96px"
                />
              </Link>

              <div className="flex flex-1 flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold tracking-wider text-[#9A7A3F] uppercase">
                    {product.brand.name}
                  </span>
                  <Badge variant="outline" className="text-[10px]">
                    {variant.sizeMl}ml
                  </Badge>
                </div>
                <Link
                  href={`/products/${product.slug}`}
                  className="font-display text-xl font-medium hover:text-[#9A7A3F]"
                >
                  {getLocalizedField(product.name, product.nameKm, locale)}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {t('product.soldBy')}: {product.vendor.shopName} · SKU {variant.sku}
                </p>
                <PriceDisplay amountUsd={variant.priceUsd} className="mt-1 text-xs text-muted-foreground" />
              </div>

              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <PriceDisplay amountUsd={lineTotalUsd} showSecondary className="text-base font-semibold" />

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center rounded-md border border-border bg-background">
                    <button
                      type="button"
                      onClick={() => updateQty(item.variantId, item.quantity - 1, variant.stock)}
                      className="px-2.5 py-1.5 hover:bg-accent cursor-pointer"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="min-w-8 text-center text-xs font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const res = updateQty(item.variantId, item.quantity + 1, variant.stock);
                        if (res.capped) toast.info(t('cart.stockCapReached'));
                      }}
                      className="px-2.5 py-1.5 hover:bg-accent cursor-pointer"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeFromCart(item.variantId)}
                    aria-label={t('cart.remove')}
                  >
                    <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary & Promo */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-5 rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl font-medium">{t('checkout.orderSummary')}</h2>

            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Tag className="size-3.5 text-[#9A7A3F]" />
                {t('cart.promoCode')}
              </p>
              <div className="flex gap-2">
                <Input
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder={t('cart.promoPlaceholder')}
                  className="bg-background uppercase"
                />
                <Button
                  variant="outline"
                  disabled={promoLoading}
                  onClick={handleApplyPromo}
                >
                  {t('cart.applyPromo')}
                </Button>
              </div>
              {appliedPromoCode && (
                <div className="flex items-center justify-between rounded-md bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800">
                  <span>
                    Code <strong>{appliedPromoCode}</strong> active
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedPromoCode(null);
                      setPromoInput('');
                    }}
                    className="cursor-pointer hover:text-emerald-950"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              )}
              <p className="text-[11px] text-muted-foreground">
                Try demo boutique codes: <code className="font-mono">PHNOM10</code>,{' '}
                <code className="font-mono">ANGKOR25</code>, <code className="font-mono">OUD15</code>
              </p>
            </div>

            <Separator />

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('cart.subtotal')}</span>
                <PriceDisplay amountUsd={subtotalUsd} />
              </div>
              {promoDiscountUsd > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{t('cart.discount')}</span>
                  <span>
                    -<PriceDisplay amountUsd={promoDiscountUsd} className="text-emerald-700" />
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('cart.shipping')}</span>
                {shippingUsd === 0 ? (
                  <span className="font-medium text-emerald-700">{t('cart.freeShipping')}</span>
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
              size="lg"
              className="h-11 w-full bg-[#3B241B] text-sm font-semibold text-[#FAF7F2] hover:bg-[#523428]"
              render={<Link href="/checkout" />}
            >
              {t('cart.proceedCheckout')}
              <ArrowRight className="size-4 text-[#C2A061]" />
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
