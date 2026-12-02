'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { toast } from 'sonner';
import { PriceDisplay } from '@/components/shared/price-display';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCurrentUser, useToggleWishlistMutation } from '@/hooks/use-scentora-queries';
import { getLocalizedField } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/use-app-store';
import type { ProductWithRelations } from '@/types/domain';

export function ProductCard({ product }: { product: ProductWithRelations }) {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const addToCart = useAppStore((s) => s.addToCart);
  const setCartDrawerOpen = useAppStore((s) => s.setCartDrawerOpen);

  const { data: user } = useCurrentUser();
  const wishlistMutation = useToggleWishlistMutation();

  const isWishlisted = user?.wishlistProductIds.includes(product.id) ?? false;
  const preferredVariant =
    product.variants.find((v) => v.sizeMl === 50 && v.stock > 0) ??
    product.variants.find((v) => v.stock > 0) ??
    product.variants[0];

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!preferredVariant || preferredVariant.stock <= 0) {
      toast.error(t('common.outOfStock'));
      return;
    }
    const res = addToCart(
      {
        productId: product.id,
        variantId: preferredVariant.id,
        vendorId: product.vendorId,
        quantity: 1,
      },
      preferredVariant.stock
    );
    if (res.capped) {
      toast.info(t('cart.stockCapReached'));
      setCartDrawerOpen(true);
    } else {
      toast.success(
        `${getLocalizedField(product.name, product.nameKm, locale)} (${preferredVariant.sizeMl}ml)`,
        { description: t('product.addedToBag') }
      );
      setCartDrawerOpen(true);
    }
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info(t('checkout.signInRequired'));
      return;
    }
    wishlistMutation.mutate(product.id, {
      onSuccess: (nextList) => {
        const added = nextList.includes(product.id);
        toast.success(added ? t('product.removeFromWishlist') : t('common.save'));
      },
    });
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition-all duration-300 hover:border-[#C2A061]/60 hover:shadow-[0_12px_36px_-16px_rgba(59,36,27,0.18)]">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[3/4] w-full overflow-hidden border-b border-border/60 bg-white"
      >
        <Image
          src={product.images[0] ?? '/images/perfumes/lv-ombre-nomade-front.jpg'}
          alt={product.name}
          fill
          className="object-contain p-4 pt-9 pb-10 transition-transform duration-500 group-hover:scale-105 sm:p-5 sm:pt-10 sm:pb-11"
          sizes="(max-width: 1024px) 50vw, 33vw"
        />

        <div className="absolute top-2 left-2 flex flex-wrap gap-1 sm:top-3 sm:left-3 sm:gap-1.5">
          <Badge className="border-none bg-[#3B241B]/90 px-1.5 py-0.5 text-[9px] tracking-widest text-[#E8DFD1] backdrop-blur-sm sm:px-2 sm:text-[10px]">
            {product.concentration}
          </Badge>
          {product.totalStock <= 0 && (
            <Badge variant="destructive" className="px-1.5 py-0.5 text-[9px] sm:text-[10px]">
              {t('common.outOfStock')}
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={isWishlisted ? t('product.removeFromWishlist') : t('product.addToWishlist')}
          className={cn(
            'absolute top-2 right-2 flex size-7 items-center justify-center rounded-full border border-border/70 bg-white/95 text-[#3B241B] shadow-xs backdrop-blur-sm transition-transform hover:scale-105 cursor-pointer sm:top-3 sm:right-3 sm:size-8',
            isWishlisted && 'border-[#C2A061] bg-[#C2A061] text-[#3B241B]'
          )}
        >
          <Heart className={cn('size-3.5 sm:size-4', isWishlisted && 'fill-current')} />
        </button>

        {/* Volume pills over bottom edge */}
        <div className="absolute right-2 bottom-2 left-2 flex items-center justify-between gap-1 sm:right-3 sm:bottom-3 sm:left-3">
          <div className="flex flex-wrap gap-1">
            {product.variants.map((v) => (
              <span
                key={v.id}
                className={cn(
                  'rounded bg-[#3B241B]/85 px-1 py-0.5 text-[9px] font-medium text-[#FAF7F2] backdrop-blur-xs sm:px-1.5 sm:text-[10px]',
                  v.stock === 0 && 'opacity-45 line-through'
                )}
              >
                {v.sizeMl}ml
              </span>
            ))}
          </div>
          {product.ratingAverage > 0 && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-[#3B241B]/85 px-1 py-0.5 text-[10px] font-medium text-[#F5D99B] backdrop-blur-xs sm:gap-1 sm:px-1.5 sm:text-[11px]">
              <Star className="size-2.5 fill-current sm:size-3" />
              {product.ratingAverage.toFixed(1)}
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-2.5 sm:p-4">
        <div className="flex items-center justify-between gap-1.5 text-[10px] tracking-wider uppercase sm:gap-2 sm:text-[11px]">
          <span className="truncate font-semibold text-[#9A7A3F]">{product.brand.name}</span>
          <span className="hidden truncate text-muted-foreground sm:inline">
            {getLocalizedField(product.category.name, product.category.nameKm, locale)}
          </span>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-1 font-display text-base font-medium leading-snug text-foreground transition-colors hover:text-[#9A7A3F] sm:mt-1.5 sm:text-xl"
        >
          {getLocalizedField(product.name, product.nameKm, locale)}
        </Link>

        {/* <Link
          href={`/vendors/${product.vendor.slug}`}
          className="mt-1 truncate text-[11px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline sm:mt-1.5 sm:text-xs"
        >
          {getLocalizedField(product.vendor.shopName, product.vendor.shopNameKm, locale)}
        </Link> */}

        <div className="mt-auto flex flex-col gap-2.5 pt-3 sm:pt-4">
          <div className="min-w-0">
            <span className="block text-[9px] tracking-wider text-muted-foreground uppercase sm:text-[10px]">
              {t('catalog.fromPrice')}
            </span>
            <PriceDisplay
              amountUsd={product.minPriceUsd}
              className="text-sm font-semibold text-foreground sm:text-base"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={!preferredVariant || preferredVariant.stock <= 0}
            onClick={handleQuickAdd}
            className="h-8 w-full min-w-0 border-[#3B241B]/25 bg-background px-2.5 text-[11px] font-medium text-[#3B241B] hover:border-[#3B241B] hover:bg-[#3B241B] hover:text-[#FAF7F2] sm:h-9 sm:px-3 sm:text-xs"
          >
            <ShoppingBag className="size-3.5 shrink-0" />
            <span className="truncate">
              {!preferredVariant || preferredVariant.stock <= 0
                ? t('common.outOfStock')
                : t('catalog.quickAdd')}
            </span>
          </Button>
        </div>
      </div>
    </article>
  );
}
