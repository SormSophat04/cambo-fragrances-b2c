import { Suspense } from 'react';
import { ProductDetailView } from '@/components/storefront/product-detail-view';
import { Skeleton } from '@/components/ui/skeleton';

async function ProductSlugLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ProductDetailView slug={slug} />;
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Skeleton className="h-[520px] w-full rounded-2xl" />
        </div>
      }
    >
      <ProductSlugLoader params={params} />
    </Suspense>
  );
}
