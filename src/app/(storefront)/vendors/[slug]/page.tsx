import { Suspense } from 'react';
import { VendorBoutiqueView } from '@/components/storefront/vendor-boutique-view';
import { Skeleton } from '@/components/ui/skeleton';

async function VendorSlugLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <VendorBoutiqueView slug={slug} />;
}

export default function VendorPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      }
    >
      <VendorSlugLoader params={params} />
    </Suspense>
  );
}
