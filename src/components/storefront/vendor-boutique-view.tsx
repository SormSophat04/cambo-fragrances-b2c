'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Award, Mail, MapPin, Phone, Star, Store } from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { ProductGridSkeleton } from '@/components/shared/loading-skeletons';
import { ProductCard } from '@/components/storefront/product-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useVendorDetail } from '@/hooks/use-scentora-queries';
import { getLocalizedField } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';

export function VendorBoutiqueView({ slug }: { slug: string }) {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data, isLoading } = useVendorDetail(slug);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ProductGridSkeleton count={3} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          icon={<Store className="size-6" />}
          title="Boutique Unavailable"
          description="This fragrance house is either suspended or does not exist."
          action={
            <Button className="bg-[#3B241B] text-[#FAF7F2]" render={<Link href="/boutiques" />}>
              {t('nav.boutiques')}
            </Button>
          }
        />
      </div>
    );
  }

  const { vendor, products } = data;

  return (
    <div className="flex flex-col">
      <section className="relative overflow-hidden bg-[#2F1C15] text-[#FAF7F2]">
        <Image
          src={vendor.bannerImage}
          alt={vendor.shopName}
          fill
          loading="eager"
          sizes="100vw"
          className="object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#2F1C15] via-[#2F1C15]/70 to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Badge className="mb-4 border-none bg-[#C2A061] text-[#3B241B]">
            <Award className="mr-1 size-3.5" />
            Verified Scentora Maison
          </Badge>
          <h1 className="font-display text-4xl font-medium sm:text-5xl">
            {getLocalizedField(vendor.shopName, vendor.shopNameKm, locale)}
          </h1>
          <p className="mt-2 text-base text-[#E6C992]">
            {getLocalizedField(vendor.tagline, vendor.taglineKm, locale)}
          </p>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#D8CFC2]">
            {getLocalizedField(vendor.description, vendor.descriptionKm, locale)}
          </p>
          <div className="mt-6 flex flex-wrap gap-5 text-xs text-[#CFC6B8]">
            <span className="flex items-center gap-1.5">
              <MapPin className="size-3.5 text-[#C2A061]" />
              {vendor.address}
            </span>
            <span className="flex items-center gap-1.5">
              <Phone className="size-3.5 text-[#C2A061]" />
              {vendor.phone}
            </span>
            <span className="flex items-center gap-1.5">
              <Mail className="size-3.5 text-[#C2A061]" />
              {vendor.email}
            </span>
            <span className="flex items-center gap-1 font-semibold text-[#F5D99B]">
              <Star className="size-3.5 fill-current" />
              {vendor.ratingAverage.toFixed(1)} ({vendor.ratingCount})
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="mb-6 font-display text-3xl font-medium">
          {t('nav.catalog')} ({products.length})
        </h2>
        {products.length === 0 ? (
          <EmptyState title={t('common.noResults')} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
