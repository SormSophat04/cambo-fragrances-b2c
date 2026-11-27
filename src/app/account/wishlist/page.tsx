'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Heart } from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { ProductGridSkeleton } from '@/components/shared/loading-skeletons';
import { ProductCard } from '@/components/storefront/product-card';
import { Button } from '@/components/ui/button';
import { useCurrentUser, useProductsByIds } from '@/hooks/use-scentora-queries';

export default function AccountWishlistPage() {
  const t = useTranslations();
  const { data: user } = useCurrentUser();
  const ids = user?.wishlistProductIds ?? [];
  const { data: products = [], isLoading } = useProductsByIds(ids);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium">
          {t('account.wishlistTitle')} ({ids.length})
        </h1>
      </div>

      {isLoading ? (
        <ProductGridSkeleton count={3} />
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Heart className="size-6" />}
          title={t('account.wishlistEmpty')}
          action={
            <Button className="bg-[#171615] text-[#FAF7F2]" render={<Link href="/catalog" />}>
              {t('cart.continueShopping')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
