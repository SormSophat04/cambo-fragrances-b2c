'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { PriceDisplay } from '@/components/shared/price-display';
import { ProductCard } from '@/components/storefront/product-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  useCurrentUser,
  usePlatformSettings,
  useProductDetail,
  useProductReviews,
  useStorefrontProducts,
  useSubmitReviewMutation,
  useToggleWishlistMutation,
} from '@/hooks/use-scentora-queries';
import { formatCurrency, formatDate, getLocalizedField } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/use-app-store';

const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  title: z.string().min(3, 'Please add a short headline'),
  comment: z.string().min(10, 'Please share at least 10 characters'),
});

type ReviewFormValues = z.infer<typeof reviewSchema>;

export function ProductDetailView({ slug }: { slug: string }) {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const currency = useAppStore((s) => s.currency);
  const addToCart = useAppStore((s) => s.addToCart);
  const setCartDrawerOpen = useAppStore((s) => s.setCartDrawerOpen);

  const { data: product, isLoading } = useProductDetail(slug);
  const { data: reviews = [] } = useProductReviews(product?.id ?? '');
  const { data: related = [] } = useStorefrontProducts({
    categoryId: product?.categoryId,
  });
  const { data: user } = useCurrentUser();
  const { data: settings } = usePlatformSettings();
  const wishlistMutation = useToggleWishlistMutation();
  const submitReviewMutation = useSubmitReviewMutation(product?.id ?? '');

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, title: '', comment: '' },
  });
  const watchedRating = useWatch({ control: form.control, name: 'rating' });

  if (isLoading) {
    return (
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
        <Skeleton className="aspect-[3/4] rounded-2xl lg:col-span-6" />
        <div className="space-y-4 lg:col-span-6">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          icon={<Sparkles className="size-6" />}
          title={t('product.notFound')}
          description={t('product.notFoundDesc')}
          action={
            <Button className="bg-[#3B241B] text-[#FAF7F2]" render={<Link href="/catalog" />}>
              {t('cart.continueShopping')}
            </Button>
          }
        />
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants.find((v) => v.sizeMl === 50) ??
    product.variants[0];

  const isWishlisted = user?.wishlistProductIds.includes(product.id) ?? false;
  const thresholdFormatted = formatCurrency(
    settings?.freeShippingThresholdUsd ?? 120,
    currency,
    settings?.usdToKhrRate ?? 4100
  );

  const handleAddToBag = () => {
    if (!activeVariant || activeVariant.stock <= 0) {
      toast.error(t('common.outOfStock'));
      return;
    }
    const res = addToCart(
      {
        productId: product.id,
        variantId: activeVariant.id,
        vendorId: product.vendorId,
        quantity,
      },
      activeVariant.stock
    );
    if (res.capped) {
      toast.info(t('cart.stockCapReached'));
      setCartDrawerOpen(true);
    } else {
      toast.success(
        `${getLocalizedField(product.name, product.nameKm, locale)} (${activeVariant.sizeMl}ml)`,
        { description: t('product.addedToBag') }
      );
      setCartDrawerOpen(true);
    }
  };

  const onSubmitReview = (values: ReviewFormValues) => {
    submitReviewMutation.mutate(values, {
      onSuccess: () => {
        toast.success(t('product.submitReview'));
        form.reset({ rating: 5, title: '', comment: '' });
      },
      onError: () => toast.error('Unable to submit review'),
    });
  };

  const relatedFiltered = related.filter((p) => p.id !== product.id).slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          {t('nav.home')}
        </Link>
        <span>/</span>
        <Link href="/catalog" className="hover:text-foreground">
          {t('nav.catalog')}
        </Link>
        <span>/</span>
        <span className="text-foreground">
          {getLocalizedField(product.name, product.nameKm, locale)}
        </span>
      </nav>

      {/* Main Split View */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Imagery */}
        <div className="space-y-4 lg:col-span-6">
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-white">
            <Image
              src={product.images[selectedImageIdx] ?? product.images[0] ?? '/images/perfumes/lv-ombre-nomade-front.jpg'}
              alt={product.name}
              fill
              loading="eager"
              className="object-contain p-6 sm:p-10"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={img + idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={cn(
                    'relative h-20 w-16 overflow-hidden rounded-lg border-2 bg-white transition-all cursor-pointer',
                    selectedImageIdx === idx
                      ? 'border-[#C2A061] ring-2 ring-[#C2A061]/30'
                      : 'border-border opacity-75 hover:opacity-100'
                  )}
                >
                  <Image src={img} alt="" fill className="object-contain p-1" sizes="64px" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Variant Purchase */}
        <div className="flex flex-col space-y-6 lg:col-span-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
                {product.brand.name}
              </span>
              <Badge variant="outline">{product.concentration}</Badge>
              <Badge variant="secondary">{product.gender}</Badge>
            </div>

            <h1 className="font-display text-4xl font-medium text-foreground sm:text-5xl">
              {getLocalizedField(product.name, product.nameKm, locale)}
            </h1>
            <p className="text-sm text-muted-foreground">
              {getLocalizedField(product.subtitle, product.subtitleKm, locale)}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
              <span className="inline-flex items-center gap-1 font-medium">
                <Star className="size-4 fill-[#C2A061] text-[#C2A061]" />
                {product.ratingAverage > 0 ? product.ratingAverage.toFixed(1) : 'New'}
                <span className="text-xs font-normal text-muted-foreground">
                  ({product.reviewCount})
                </span>
              </span>
              <span className="text-border">|</span>
              <Link
                href={`/vendors/${product.vendor.slug}`}
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <Store className="size-3.5 text-[#9A7A3F]" />
                {t('product.soldBy')}:{' '}
                <strong className="font-medium text-foreground">
                  {getLocalizedField(product.vendor.shopName, product.vendor.shopNameKm, locale)}
                </strong>
              </Link>
            </div>
          </div>

          <Separator />

          {/* Active Variant Price */}
          {activeVariant && (
            <div className="space-y-1">
              <PriceDisplay
                amountUsd={activeVariant.priceUsd}
                compareAtUsd={activeVariant.compareAtPriceUsd}
                showSecondary
                className="text-3xl font-semibold text-foreground"
              />
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>
                  {t('product.sku')}: {activeVariant.sku}
                </span>
                <span>·</span>
                {activeVariant.stock > 0 ? (
                  <span className="font-medium text-emerald-700">
                    {t('product.stockAvailable', { count: activeVariant.stock })}
                  </span>
                ) : (
                  <span className="font-medium text-destructive">{t('common.outOfStock')}</span>
                )}
              </div>
            </div>
          )}

          {/* 30ml / 50ml / 100ml Variant Selector */}
          <div className="space-y-2.5">
            <Label className="text-xs tracking-wider uppercase">{t('product.selectSize')}</Label>
            <div className="grid grid-cols-3 gap-3">
              {product.variants.map((variant) => {
                const selected = activeVariant?.id === variant.id;
                const soldOut = variant.stock <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setQuantity(1);
                    }}
                    className={cn(
                      'flex flex-col items-center rounded-xl border p-3 text-center transition-all cursor-pointer',
                      selected
                        ? 'border-[#3B241B] bg-[#3B241B] text-[#FAF7F2] shadow-sm'
                        : 'border-border bg-card hover:border-[#C2A061]',
                      soldOut && 'opacity-55'
                    )}
                  >
                    <span className="text-base font-semibold">{variant.sizeMl}ml</span>
                    <PriceDisplay
                      amountUsd={variant.priceUsd}
                      className={cn('mt-0.5 text-xs', selected ? 'text-[#E6C992]' : 'text-muted-foreground')}
                    />
                    {soldOut && (
                      <span className="mt-1 text-[10px] text-rose-400">{t('common.outOfStock')}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex h-11 items-center justify-between rounded-lg border border-border bg-card px-2 sm:w-32">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2 hover:text-[#9A7A3F] cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="size-4" />
              </button>
              <span className="text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) => Math.min(activeVariant?.stock ?? 1, q + 1))
                }
                className="p-2 hover:text-[#9A7A3F] cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="size-4" />
              </button>
            </div>

            <Button
              type="button"
              size="lg"
              disabled={!activeVariant || activeVariant.stock <= 0}
              onClick={handleAddToBag}
              className="h-11 w-full bg-[#3B241B] text-sm font-semibold text-[#FAF7F2] hover:bg-[#523428] sm:w-auto sm:flex-1"
            >
              <ShoppingBag className="size-4 text-[#C2A061]" />
              {!activeVariant || activeVariant.stock <= 0
                ? t('common.outOfStock')
                : t('product.addToBag')}
            </Button>

            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                if (!user) {
                  toast.info(t('checkout.signInRequired'));
                  return;
                }
                wishlistMutation.mutate(product.id);
              }}
              className={cn('h-11', isWishlisted && 'border-[#C2A061] bg-[#F4ECDF]')}
            >
              <Heart className={cn('size-4', isWishlisted && 'fill-[#C2A061] text-[#C2A061]')} />
            </Button>
          </div>

          <p className="text-sm leading-relaxed text-muted-foreground">
            {getLocalizedField(product.description, product.descriptionKm, locale)}
          </p>

          {/* Guarantees */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 text-xs">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#9A7A3F]" />
              <span>{t('product.authenticityGuarantee')}</span>
            </div>
            <div className="flex items-start gap-2.5 text-xs">
              <Truck className="mt-0.5 size-4 shrink-0 text-[#9A7A3F]" />
              <span>{t('product.shippingNote', { threshold: thresholdFormatted })}</span>
            </div>
          </div>

          {/* Olfactory Pyramid */}
          <div className="space-y-3 rounded-xl border border-border bg-[#F5F0E7]/70 p-5">
            <h2 className="font-display text-2xl font-medium">{t('product.fragrancePyramid')}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#9A7A3F] uppercase">
                  {t('product.topNotes')}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {product.topNotes.map((n) => (
                    <Badge key={n} variant="secondary" className="bg-card text-xs">
                      {n}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#9A7A3F] uppercase">
                  {t('product.heartNotes')}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {product.heartNotes.map((n) => (
                    <Badge key={n} variant="secondary" className="bg-card text-xs">
                      {n}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#9A7A3F] uppercase">
                  {t('product.baseNotes')}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {product.baseNotes.map((n) => (
                    <Badge key={n} variant="secondary" className="bg-card text-xs">
                      {n}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews & Write a Review */}
      <section className="grid grid-cols-1 gap-8 border-t border-border pt-12 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <h2 className="font-display text-3xl font-medium">{t('product.reviewsTitle')}</h2>

          {reviews.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border bg-card/60 p-8 text-sm text-muted-foreground">
              {t('product.noReviews')}
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="space-y-3 rounded-xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{rev.customerName}</span>
                      {rev.verifiedPurchase && (
                        <Badge variant="outline" className="gap-1 border-emerald-200 bg-emerald-50 text-[10px] text-emerald-800">
                          <CheckCircle2 className="size-3" />
                          {t('product.verifiedPurchase')}
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(rev.createdAt, locale)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          'size-3.5',
                          i < rev.rating ? 'fill-[#C2A061] text-[#C2A061]' : 'text-stone-300'
                        )}
                      />
                    ))}
                  </div>
                  <h3 className="text-sm font-semibold">{rev.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{rev.comment}</p>

                  {rev.sellerReply && (
                    <div className="rounded-lg border-l-2 border-[#C2A061] bg-[#FAF7F2] p-3.5 text-xs">
                      <p className="font-semibold text-[#9A7A3F]">{t('product.sellerResponse')}</p>
                      <p className="mt-1 text-muted-foreground">{rev.sellerReply}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Review Submission Form */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="font-display text-2xl font-medium">{t('product.writeReview')}</h3>
            {!user ? (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-muted-foreground">{t('product.signInToReview')}</p>
                <Button variant="outline" render={<Link href="/login" />}>
                  {t('nav.signIn')}
                </Button>
              </div>
            ) : (
              <form onSubmit={form.handleSubmit(onSubmitReview)} className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <Label>{t('product.reviewRating')}</Label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => form.setValue('rating', star)}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={cn(
                            'size-5 transition-colors',
                            star <= (watchedRating ?? 5)
                              ? 'fill-[#C2A061] text-[#C2A061]'
                              : 'text-stone-300'
                          )}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rev-title">{t('product.reviewTitle')}</Label>
                  <Input id="rev-title" {...form.register('title')} />
                  {form.formState.errors.title && (
                    <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rev-comment">{t('product.reviewComment')}</Label>
                  <Textarea id="rev-comment" rows={4} {...form.register('comment')} />
                  {form.formState.errors.comment && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.comment.message}
                    </p>
                  )}
                </div>
                <Button
                  type="submit"
                  disabled={submitReviewMutation.isPending}
                  className="w-full bg-[#3B241B] text-[#FAF7F2]"
                >
                  {t('product.submitReview')}
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Related Fragrances */}
      {relatedFiltered.length > 0 && (
        <section className="space-y-6 border-t border-border pt-12">
          <h2 className="font-display text-3xl font-medium">{t('product.relatedTitle')}</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {relatedFiltered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
