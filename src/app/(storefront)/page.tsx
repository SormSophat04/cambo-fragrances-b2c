'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowRight, Award, Coins, MapPin, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import { ProductGridSkeleton } from '@/components/shared/loading-skeletons';
import { ProductCard } from '@/components/storefront/product-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  useActiveVendors,
  useCategories,
  useStorefrontProducts,
} from '@/hooks/use-scentora-queries';
import { getLocalizedField } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';

export default function HomePage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);

  const { data: featuredProducts = [], isLoading: loadingProducts } = useStorefrontProducts({
    featuredOnly: true,
    sortBy: 'featured',
  });
  const { data: categories = [] } = useCategories();
  const { data: vendors = [] } = useActiveVendors();

  const categoryImages: Record<string, string> = {
    'cat-oud': '/images/perfumes/oud-noir.jpg',
    'cat-floral': '/images/perfumes/ivory-jasmine.jpg',
    'cat-rose': '/images/perfumes/rose-velours.jpg',
    'cat-citrus': '/images/perfumes/citrus-bergamot.jpg',
    'cat-amber': '/images/perfumes/amber-santal.jpg',
    'cat-vetiver': '/images/perfumes/vetiver-mist.jpg',
  };

  return (
    <div className="flex flex-col">
      {/* Luxury Editorial Hero */}
      <section className="relative overflow-hidden bg-[#141312] text-[#FAF7F2]">
        <div className="absolute inset-0">
          <Image
            src="/images/banners/hero.jpg"
            alt="Scentora Luxury Perfume Collection"
            fill
            loading="eager"
            className="object-cover object-center opacity-55"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#141312] via-[#141312]/80 to-[#141312]/25" />
        </div>

        <div className="relative mx-auto flex min-h-[540px] max-w-7xl flex-col justify-center px-4 py-20 sm:px-6 lg:min-h-[610px] lg:px-8">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C2A061]/40 bg-black/40 px-3.5 py-1 text-[11px] tracking-[0.22em] text-[#E6C992] uppercase backdrop-blur-xs">
              <Sparkles className="size-3.5 text-[#C2A061]" />
              {t('home.heroEyebrow')}
            </div>

            <h1 className="font-display text-4xl font-medium leading-[1.08] tracking-tight text-[#FAF7F2] sm:text-5xl lg:text-6xl">
              {t('home.heroTitle')}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#DDD5C9] sm:text-lg">
              {t('home.heroSubtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                size="lg"
                className="h-11 bg-[#C2A061] px-6 text-sm font-semibold text-[#171615] hover:bg-[#D2B275]"
                render={<Link href="/catalog" />}
              >
                {t('home.exploreCatalog')}
                <ArrowRight className="size-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-11 border-white/25 bg-white/5 px-6 text-sm text-[#FAF7F2] backdrop-blur-xs hover:bg-white/15 hover:text-white"
                render={<Link href="/account/become-seller" />}
              >
                {t('home.becomeVendorCta')}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Luxury Trust Pillars */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-border px-4 sm:px-6 md:grid-cols-3 md:divide-x md:divide-y-0 lg:px-8">
          <div className="flex items-start gap-4 py-7 md:pr-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#F4ECDF] text-[#9A7A3F]">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">{t('home.trustAuthentic')}</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t('home.trustAuthenticDesc')}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 py-7 md:px-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#F4ECDF] text-[#9A7A3F]">
              <Truck className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">{t('home.trustDelivery')}</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t('home.trustDeliveryDesc')}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 py-7 md:pl-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#F4ECDF] text-[#9A7A3F]">
              <Coins className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">{t('home.trustCurrency')}</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t('home.trustCurrencyDesc')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Olfactory Families */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.22em] text-[#9A7A3F] uppercase">
              LES FAMILLES OLFACTIVES
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-medium text-foreground sm:text-4xl">
              {t('home.familiesTitle')}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{t('home.familiesSubtitle')}</p>
          </div>
          <Button variant="outline" render={<Link href="/catalog" />}>
            {t('home.viewAll')}
            <ArrowRight className="size-4" />
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/catalog?category=${cat.id}`}
              className="group relative aspect-[3/4] overflow-hidden rounded-xl border border-border bg-[#171615]"
            >
              <Image
                src={categoryImages[cat.id] ?? '/images/perfumes/oud-noir.jpg'}
                alt={cat.name}
                fill
                className="object-cover opacity-80 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-95"
                sizes="(max-width: 768px) 50vw, 16vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute inset-x-3 bottom-3 text-left">
                <p className="font-display text-lg font-medium leading-tight text-[#FAF7F2]">
                  {getLocalizedField(cat.name, cat.nameKm, locale)}
                </p>
                <p className="mt-1 line-clamp-2 text-[11px] text-[#D8CFC2]">
                  {getLocalizedField(cat.description, cat.descriptionKm, locale)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Curated Editions */}
      <section className="border-y border-border/70 bg-[#F5F0E7]/65 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] text-[#9A7A3F] uppercase">
                SÉLECTION PRIVÉE
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-medium text-foreground sm:text-4xl">
                {t('home.featuredTitle')}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">{t('home.featuredSubtitle')}</p>
            </div>
            <Button
              className="bg-[#171615] text-[#FAF7F2] hover:bg-[#2C2926]"
              render={<Link href="/catalog" />}
            >
              {t('home.viewAll')}
              <ArrowRight className="size-4" />
            </Button>
          </div>

          {loadingProducts ? (
            <ProductGridSkeleton count={6} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
              {featuredProducts.slice(0, 6).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Approved Cambodian Fragrance Houses */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.22em] text-[#9A7A3F] uppercase">
              MAISONS PARTENAIRES
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-medium text-foreground sm:text-4xl">
              {t('home.boutiquesTitle')}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{t('home.boutiquesSubtitle')}</p>
          </div>
          <Button variant="outline" render={<Link href="/boutiques" />}>
            {t('nav.boutiques')}
            <ArrowRight className="size-4" />
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {vendors.map((vendor) => (
            <div
              key={vendor.id}
              className="group overflow-hidden rounded-2xl border border-border bg-card transition-all hover:border-[#C2A061]/60 hover:shadow-lg"
            >
              <div className="relative h-48 w-full overflow-hidden bg-[#171615]">
                <Image
                  src={vendor.bannerImage}
                  alt={vendor.shopName}
                  fill
                  className="object-cover opacity-75 transition-transform duration-700 group-hover:scale-105"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute top-4 left-4">
                  <Badge className="border-none bg-[#C2A061] text-[#171615]">
                    <Award className="mr-1 size-3" />
                    Verified Maison
                  </Badge>
                </div>
                <div className="absolute right-4 bottom-4 left-4 text-[#FAF7F2]">
                  <h3 className="font-display text-2xl font-medium">
                    {getLocalizedField(vendor.shopName, vendor.shopNameKm, locale)}
                  </h3>
                  <p className="text-xs text-[#DDD4C6]">
                    {getLocalizedField(vendor.tagline, vendor.taglineKm, locale)}
                  </p>
                </div>
              </div>
              <div className="space-y-4 p-6">
                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {getLocalizedField(vendor.description, vendor.descriptionKm, locale)}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3.5 text-[#9A7A3F]" />
                      {vendor.province}
                    </span>
                    <span className="flex items-center gap-1 font-medium text-foreground">
                      <Star className="size-3.5 fill-[#C2A061] text-[#C2A061]" />
                      {vendor.ratingAverage.toFixed(1)} ({vendor.ratingCount})
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    render={<Link href={`/vendors/${vendor.slug}`} />}
                  >
                    {t('home.visitBoutique')}
                    <ArrowRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Become a Seller Luxury Callout */}
      <section className="mx-auto mb-16 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-[#C2A061]/35 bg-[#141312] p-8 text-[#FAF7F2] sm:p-12 lg:p-16">
          <div className="luxury-grain pointer-events-none absolute inset-0 opacity-60" />
          <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <p className="text-xs font-semibold tracking-[0.22em] text-[#C2A061] uppercase">
                {t('home.sellerBannerEyebrow')}
              </p>
              <h2 className="font-display text-3xl font-medium sm:text-4xl">
                {t('home.sellerBannerTitle')}
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-[#CFC6B8] sm:text-base">
                {t('home.sellerBannerDesc')}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:justify-end">
              <Button
                size="lg"
                className="h-11 bg-[#C2A061] px-6 font-semibold text-[#171615] hover:bg-[#D2B275]"
                render={<Link href="/account/become-seller" />}
              >
                {t('home.sellerBannerCta')}
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
