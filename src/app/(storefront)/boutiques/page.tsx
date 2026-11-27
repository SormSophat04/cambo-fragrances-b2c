'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowRight, Award, MapPin, Phone, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useActiveVendors } from '@/hooks/use-scentora-queries';
import { getLocalizedField } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';

export default function BoutiquesPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data: vendors = [], isLoading } = useActiveVendors();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-2xl">
        <p className="text-xs font-semibold tracking-[0.22em] text-[#9A7A3F] uppercase">
          SCENTORA MAISONS
        </p>
        <h1 className="mt-1 font-display text-4xl font-medium text-foreground">
          {t('home.boutiquesTitle')}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{t('home.boutiquesSubtitle')}</p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : (
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {vendors.map((vendor) => (
            <div
              key={vendor.id}
              className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all hover:border-[#C2A061]/60"
            >
              <div className="relative h-56 w-full bg-[#171615]">
                <Image
                  src={vendor.bannerImage}
                  alt={vendor.shopName}
                  fill
                  className="object-cover opacity-75"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute top-4 left-4">
                  <Badge className="border-none bg-[#C2A061] text-[#171615]">
                    <Award className="mr-1 size-3" />
                    Verified Boutique
                  </Badge>
                </div>
                <div className="absolute right-5 bottom-5 left-5 text-[#FAF7F2]">
                  <h2 className="font-display text-3xl font-medium">
                    {getLocalizedField(vendor.shopName, vendor.shopNameKm, locale)}
                  </h2>
                  <p className="text-xs text-[#DDD4C6]">
                    {getLocalizedField(vendor.tagline, vendor.taglineKm, locale)}
                  </p>
                </div>
              </div>
              <div className="space-y-4 p-6">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {getLocalizedField(vendor.description, vendor.descriptionKm, locale)}
                </p>
                <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-[#9A7A3F]" />
                    {vendor.address}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Phone className="size-3.5 text-[#9A7A3F]" />
                    {vendor.phone}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-4">
                  <span className="inline-flex items-center gap-1 text-sm font-medium">
                    <Star className="size-4 fill-[#C2A061] text-[#C2A061]" />
                    {vendor.ratingAverage.toFixed(1)} ({vendor.ratingCount})
                  </span>
                  <Button
                    className="bg-[#171615] text-[#FAF7F2]"
                    render={<Link href={`/vendors/${vendor.slug}`} />}
                  >
                    {t('home.visitBoutique')}
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
