'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PriceDisplay } from '@/components/shared/price-display';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useProductsByIds } from '@/hooks/use-scentora-queries';
import { getLocalizedField } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';

export function CartDrawer() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const cart = useAppStore((s) => s.cart);
  const open = useAppStore((s) => s.cartDrawerOpen);
  const setOpen = useAppStore((s) => s.setCartDrawerOpen);
  const updateQty = useAppStore((s) => s.updateCartQuantity);
  const removeFromCart = useAppStore((s) => s.removeFromCart);

  const productIds = Array.from(new Set(cart.map((c) => c.productId)));
  const { data: products = [], isLoading, isFetching } = useProductsByIds(productIds);

  const lines = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!product || !variant) return null;
      return { item, product, variant, lineTotalUsd: variant.priceUsd * item.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotalUsd = lines.reduce((sum, l) => sum + l.lineTotalUsd, 0);
  const isResolvingItems = cart.length > 0 && lines.length === 0 && (isLoading || isFetching);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className="flex flex-col bg-[#FAF7F2] p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
      >
        <SheetHeader className="border-b border-border px-5 py-4 text-left">
          <SheetTitle className="flex items-center gap-2 font-display text-2xl">
            <ShoppingBag className="size-5 text-[#9A7A3F]" />
            {t('cart.title')}
            <span className="text-sm font-sans font-normal text-muted-foreground">
              ({cart.reduce((s, c) => s + c.quantity, 0)})
            </span>
          </SheetTitle>
        </SheetHeader>

        {isResolvingItems ? (
          <div className="flex flex-1 items-center justify-center px-6 text-sm text-muted-foreground">
            {t('common.loading')}
          </div>
        ) : lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-[#F4ECDF] text-[#9A7A3F]">
              <ShoppingBag className="size-6" />
            </div>
            <p className="font-display text-2xl">{t('cart.emptyTitle')}</p>
            <p className="mt-2 text-sm text-muted-foreground">{t('cart.emptyDesc')}</p>
            <Button
              className="mt-6 bg-[#3B241B] text-[#FAF7F2]"
              onClick={() => setOpen(false)}
              render={<Link href="/catalog" />}
            >
              {t('cart.continueShopping')}
            </Button>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 px-5 py-4">
              <div className="space-y-4">
                {lines.map(({ item, product, variant, lineTotalUsd }) => (
                  <div
                    key={item.variantId}
                    className="flex gap-3.5 rounded-xl border border-border bg-card p-3"
                  >
                    <Link
                      href={`/products/${product.slug}`}
                      onClick={() => setOpen(false)}
                      className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-white"
                    >
                      <Image
                        src={product.images[0] ?? '/images/perfumes/lv-ombre-nomade-front.jpg'}
                        alt={product.name}
                        fill
                        className="object-contain p-1.5"
                        sizes="80px"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] tracking-wider text-[#9A7A3F] uppercase">
                            {product.brand.name}
                          </p>
                          <Link
                            href={`/products/${product.slug}`}
                            onClick={() => setOpen(false)}
                            className="line-clamp-1 font-medium text-foreground hover:text-[#9A7A3F]"
                          >
                            {getLocalizedField(product.name, product.nameKm, locale)}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {variant.sizeMl}ml · {product.vendor.shopName}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.variantId)}
                          className="text-muted-foreground transition-colors hover:text-destructive cursor-pointer"
                          aria-label={t('cart.remove')}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-md border border-border bg-background">
                          <button
                            type="button"
                            onClick={() =>
                              updateQty(item.variantId, item.quantity - 1, variant.stock)
                            }
                            className="px-2 py-1 hover:bg-accent cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="size-3" />
                          </button>
                          <span className="min-w-7 text-center text-xs font-medium">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const res = updateQty(
                                item.variantId,
                                item.quantity + 1,
                                variant.stock
                              );
                              if (res.capped) toast.info(t('cart.stockCapReached'));
                            }}
                            className="px-2 py-1 hover:bg-accent cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="size-3" />
                          </button>
                        </div>

                        <PriceDisplay amountUsd={lineTotalUsd} className="text-sm" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <SheetFooter className="border-t border-border bg-card p-5">
              <div className="w-full space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{t('cart.subtotal')}</span>
                  <PriceDisplay amountUsd={subtotalUsd} showSecondary className="text-base font-semibold" />
                </div>
                <Separator />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button
                    variant="outline"
                    className="h-10 w-full"
                    onClick={() => setOpen(false)}
                    render={<Link href="/cart" />}
                  >
                    {t('cart.title')}
                  </Button>
                  <Button
                    className="h-10 w-full bg-[#3B241B] text-[#FAF7F2] hover:bg-[#523428]"
                    onClick={() => setOpen(false)}
                    render={<Link href="/checkout" />}
                  >
                    {t('cart.proceedCheckout')}
                  </Button>
                </div>
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
