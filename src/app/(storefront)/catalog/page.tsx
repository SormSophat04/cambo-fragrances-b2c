'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { ProductGridSkeleton } from '@/components/shared/loading-skeletons';
import { ProductCard } from '@/components/storefront/product-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import {
  useActiveVendors,
  useBrands,
  useCategories,
  useStorefrontProducts,
} from '@/hooks/use-scentora-queries';
import { getLocalizedField } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';
import type { Concentration, GenderProfile, VariantSizeMl } from '@/types/domain';

function CatalogContent() {
  const t = useTranslations();
  const searchParams = useSearchParams();
  const locale = useAppStore((s) => s.locale);

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [categoryId, setCategoryId] = useState(searchParams.get('category') ?? 'ALL');
  const [brandId, setBrandId] = useState(searchParams.get('brand') ?? 'ALL');
  const [vendorId, setVendorId] = useState(searchParams.get('vendor') ?? 'ALL');
  const [gender, setGender] = useState<GenderProfile | 'ALL'>('ALL');
  const [concentration, setConcentration] = useState<Concentration | 'ALL'>('ALL');
  const [sizeMl, setSizeMl] = useState<VariantSizeMl | 'ALL'>('ALL');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating' | 'newest'>('featured');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const { data: brands = [] } = useBrands();
  const { data: categories = [] } = useCategories();
  const { data: vendors = [] } = useActiveVendors();

  const filters = useMemo(
    () => ({
      search,
      categoryId,
      brandId,
      vendorId,
      gender,
      concentration,
      sizeMl,
      minPriceUsd: minPrice ? Number(minPrice) : undefined,
      maxPriceUsd: maxPrice ? Number(maxPrice) : undefined,
      sortBy,
    }),
    [search, categoryId, brandId, vendorId, gender, concentration, sizeMl, minPrice, maxPrice, sortBy]
  );

  const { data: products = [], isLoading } = useStorefrontProducts(filters);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    categoryId !== 'ALL' ||
    brandId !== 'ALL' ||
    vendorId !== 'ALL' ||
    gender !== 'ALL' ||
    concentration !== 'ALL' ||
    sizeMl !== 'ALL' ||
    Boolean(minPrice) ||
    Boolean(maxPrice);

  const resetFilters = () => {
    setSearch('');
    setCategoryId('ALL');
    setBrandId('ALL');
    setVendorId('ALL');
    setGender('ALL');
    setConcentration('ALL');
    setSizeMl('ALL');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('featured');
  };

  const renderFilterControls = () => (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label>{t('common.search')}</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('catalog.searchPlaceholder')}
            className="bg-background pl-9"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t('catalog.category')}</Label>
        <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? 'ALL')}>
          <SelectTrigger className="w-full bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('common.all')}</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {getLocalizedField(c.name, c.nameKm, locale)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>{t('catalog.brand')}</Label>
        <Select value={brandId} onValueChange={(v) => setBrandId(v ?? 'ALL')}>
          <SelectTrigger className="w-full bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('common.all')}</SelectItem>
            {brands.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>{t('catalog.vendor')}</Label>
        <Select value={vendorId} onValueChange={(v) => setVendorId(v ?? 'ALL')}>
          <SelectTrigger className="w-full bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('common.all')}</SelectItem>
            {vendors.map((v) => (
              <SelectItem key={v.id} value={v.id}>
                {getLocalizedField(v.shopName, v.shopNameKm, locale)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>{t('catalog.size')}</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {(['ALL', 30, 50, 100] as const).map((sz) => (
            <button
              key={String(sz)}
              type="button"
              onClick={() => setSizeMl(sz)}
              className={`rounded-md border px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                sizeMl === sz
                  ? 'border-[#3B241B] bg-[#3B241B] text-[#FAF7F2]'
                  : 'border-border bg-background hover:bg-accent'
              }`}
            >
              {sz === 'ALL' ? t('common.all') : `${sz}ml`}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t('catalog.gender')}</Label>
        <div className="grid grid-cols-2 gap-1.5">
          {(['ALL', 'UNISEX', 'FEMININE', 'MASCULINE'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGender(g)}
              className={`rounded-md border px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                gender === g
                  ? 'border-[#3B241B] bg-[#3B241B] text-[#FAF7F2]'
                  : 'border-border bg-background hover:bg-accent'
              }`}
            >
              {g === 'ALL' ? t('common.all') : g}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t('catalog.concentration')}</Label>
        <Select
          value={concentration}
          onValueChange={(v) => setConcentration((v as Concentration | 'ALL') ?? 'ALL')}
        >
          <SelectTrigger className="w-full bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('common.all')}</SelectItem>
            <SelectItem value="EXTRAIT">Extrait de Parfum</SelectItem>
            <SelectItem value="PARFUM">Parfum</SelectItem>
            <SelectItem value="EDP">Eau de Parfum (EDP)</SelectItem>
            <SelectItem value="EDT">Eau de Toilette (EDT)</SelectItem>
            <SelectItem value="COLOGNE">Eau de Cologne</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>{t('catalog.priceRange')}</Label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder={t('catalog.minPrice')}
            className="bg-background"
          />
          <Input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder={t('catalog.maxPrice')}
            className="bg-background"
          />
        </div>
      </div>

      {hasActiveFilters && (
        <Button variant="outline" className="w-full" onClick={resetFilters}>
          <X className="size-4" />
          {t('catalog.clearFilters')}
        </Button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-border pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-[#9A7A3F] uppercase">
            SCENTORA COLLECTION
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium text-foreground">
            {t('catalog.title')}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{t('catalog.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Mobile filter button */}
          <Sheet open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
            <SheetTrigger
              render={
                <Button variant="outline" className="lg:hidden">
                  <SlidersHorizontal className="size-4" />
                  {t('catalog.filters')}
                </Button>
              }
            />
            <SheetContent side="left" className="w-80 overflow-y-auto bg-[#FAF7F2] p-5">
              <SheetHeader className="mb-4 px-0 text-left">
                <SheetTitle className="font-display text-2xl">{t('catalog.filters')}</SheetTitle>
              </SheetHeader>
              {renderFilterControls()}
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{t('catalog.sortBy')}:</span>
            <Select
              value={sortBy}
              onValueChange={(v) =>
                setSortBy(
                  (v as 'featured' | 'price_asc' | 'price_desc' | 'rating' | 'newest') ?? 'featured'
                )
              }
            >
              <SelectTrigger className="w-44 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="featured">{t('catalog.sortFeatured')}</SelectItem>
                <SelectItem value="price_asc">{t('catalog.sortPriceAsc')}</SelectItem>
                <SelectItem value="price_desc">{t('catalog.sortPriceDesc')}</SelectItem>
                <SelectItem value="rating">{t('catalog.sortRating')}</SelectItem>
                <SelectItem value="newest">{t('catalog.sortNewest')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-xl border border-border bg-card p-5">
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <SlidersHorizontal className="size-4 text-[#9A7A3F]" />
                {t('catalog.filters')}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs text-[#9A7A3F] hover:underline cursor-pointer"
                >
                  {t('common.reset')}
                </button>
              )}
            </div>
            {renderFilterControls()}
          </div>
        </aside>

        {/* Product Results */}
        <div className="lg:col-span-9">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {t('catalog.showingCount', { count: products.length })}
            </p>
            {hasActiveFilters && (
              <div className="flex flex-wrap gap-1.5">
                {search && (
                  <Badge variant="secondary" className="gap-1">
                    “{search}”
                    <button type="button" onClick={() => setSearch('')} className="cursor-pointer">
                      <X className="size-3" />
                    </button>
                  </Badge>
                )}
                {sizeMl !== 'ALL' && (
                  <Badge variant="secondary" className="gap-1">
                    {sizeMl}ml
                    <button
                      type="button"
                      onClick={() => setSizeMl('ALL')}
                      className="cursor-pointer"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                )}
              </div>
            )}
          </div>

          {isLoading ? (
            <ProductGridSkeleton count={6} />
          ) : products.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="size-6" />}
              title={t('catalog.emptyTitle')}
              description={t('catalog.emptyDesc')}
              action={
                <Button onClick={resetFilters} className="bg-[#3B241B] text-[#FAF7F2]">
                  {t('catalog.clearFilters')}
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <ProductGridSkeleton count={6} />
        </div>
      }
    >
      <CatalogContent />
    </Suspense>
  );
}
