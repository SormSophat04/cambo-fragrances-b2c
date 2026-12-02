'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PriceDisplay } from '@/components/shared/price-display';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  useBrands,
  useCategories,
  useDeleteSellerProductMutation,
  useSellerProducts,
  useUpsertSellerProductMutation,
} from '@/hooks/use-scentora-queries';
import type {
  Concentration,
  GenderProfile,
  ProductWithRelations,
  VariantSizeMl,
} from '@/types/domain';

const IMAGE_CHOICES = [
  { label: 'LV Ombre Nomade', src: '/images/perfumes/lv-ombre-nomade-front.jpg' },
  { label: 'LV Matière Noire', src: '/images/perfumes/lv-matiere-noire.jpg' },
  { label: 'LV Attrape-Rêves', src: '/images/perfumes/lv-attrape-reves.webp' },
  { label: 'LV Imagination', src: '/images/perfumes/lv-imagination.jpg' },
  { label: "LV L'Immensité", src: '/images/perfumes/lv-limmensite.jpg' },
  { label: 'LV Météore', src: '/images/perfumes/lv-meteore.webp' },
  { label: 'LV Les Sables Roses', src: '/images/perfumes/lv-les-sables-roses.jpg' },
  { label: 'LV Afternoon Swim', src: '/images/perfumes/lv-afternoon-swim-front.jpg' },
  { label: 'LV Fleur du Désert', src: '/images/perfumes/lv-fleur-du-desert.webp' },
  { label: 'LV Pacific Chill', src: '/images/perfumes/lv-pacific-chill.webp' },
];

interface VariantDraft {
  id?: string;
  sizeMl: VariantSizeMl;
  sku: string;
  priceUsd: number;
  compareAtPriceUsd?: number;
  stock: number;
  isActive: boolean;
}

interface ProductDraft {
  id?: string;
  brandId: string;
  categoryId: string;
  name: string;
  nameKm: string;
  subtitle: string;
  subtitleKm: string;
  description: string;
  descriptionKm: string;
  concentration: Concentration;
  gender: GenderProfile;
  topNotes: string;
  heartNotes: string;
  baseNotes: string;
  image: string;
  isPublished: boolean;
  variants: VariantDraft[];
}

function createEmptyDraft(defaultBrandId: string, defaultCategoryId: string): ProductDraft {
  return {
    brandId: defaultBrandId,
    categoryId: defaultCategoryId,
    name: '',
    nameKm: '',
    subtitle: 'Eau de Parfum',
    subtitleKm: 'អូ ដឺ ប៉ាហ្វ៊ូម',
    description: '',
    descriptionKm: '',
    concentration: 'EDP',
    gender: 'UNISEX',
    topNotes: 'Bergamot, Kampot Pepper',
    heartNotes: 'Jasmine, Rose',
    baseNotes: 'Sandalwood, Musk',
    image: '/images/perfumes/lv-ombre-nomade-front.jpg',
    isPublished: true,
    variants: [
      { sizeMl: 30, sku: 'NEW-030', priceUsd: 85, stock: 10, isActive: true },
      { sizeMl: 50, sku: 'NEW-050', priceUsd: 135, stock: 8, isActive: true },
      { sizeMl: 100, sku: 'NEW-100', priceUsd: 198, stock: 5, isActive: true },
    ],
  };
}

export default function SellerProductsPage() {
  const t = useTranslations();
  const { data: products = [], isLoading } = useSellerProducts();
  const { data: brands = [] } = useBrands();
  const { data: categories = [] } = useCategories();
  const upsertMutation = useUpsertSellerProductMutation();
  const deleteMutation = useDeleteSellerProductMutation();

  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<ProductDraft | null>(null);

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.name.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setDraft(createEmptyDraft(brands[0]?.id ?? 'brand-1', categories[0]?.id ?? 'cat-oud'));
    setDialogOpen(true);
  };

  const openEdit = (product: ProductWithRelations) => {
    const sizes: VariantSizeMl[] = [30, 50, 100];
    const variants: VariantDraft[] = sizes.map((sz) => {
      const existing = product.variants.find((v) => v.sizeMl === sz);
      return (
        existing ?? {
          sizeMl: sz,
          sku: `${product.slug.slice(0, 6).toUpperCase()}-${sz}`,
          priceUsd: sz === 30 ? 85 : sz === 50 ? 130 : 190,
          stock: 0,
          isActive: false,
        }
      );
    });
    setDraft({
      id: product.id,
      brandId: product.brandId,
      categoryId: product.categoryId,
      name: product.name,
      nameKm: product.nameKm,
      subtitle: product.subtitle,
      subtitleKm: product.subtitleKm,
      description: product.description,
      descriptionKm: product.descriptionKm,
      concentration: product.concentration,
      gender: product.gender,
      topNotes: product.topNotes.join(', '),
      heartNotes: product.heartNotes.join(', '),
      baseNotes: product.baseNotes.join(', '),
      image: product.images[0] ?? '/images/perfumes/lv-ombre-nomade-front.jpg',
      isPublished: product.isPublished,
      variants,
    });
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!draft.name.trim() || !draft.description.trim()) {
      toast.error('Please enter product name and description.');
      return;
    }

    const splitNotes = (raw: string) =>
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    upsertMutation.mutate(
      {
        id: draft.id,
        brandId: draft.brandId,
        categoryId: draft.categoryId,
        name: draft.name,
        nameKm: draft.nameKm,
        subtitle: draft.subtitle,
        subtitleKm: draft.subtitleKm,
        description: draft.description,
        descriptionKm: draft.descriptionKm,
        concentration: draft.concentration,
        gender: draft.gender,
        topNotes: splitNotes(draft.topNotes),
        heartNotes: splitNotes(draft.heartNotes),
        baseNotes: splitNotes(draft.baseNotes),
        images: [draft.image],
        isPublished: draft.isPublished,
        variants: draft.variants,
      },
      {
        onSuccess: () => {
          toast.success(
            draft.id
              ? 'Fragrance updated.'
              : 'Fragrance created and queued for Admin moderation.'
          );
          setDialogOpen(false);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Save failed'),
      }
    );
  };

  const handleDelete = (product: ProductWithRelations) => {
    if (!window.confirm(`Delete "${product.name}" and its 30ml/50ml/100ml variants?`)) return;
    deleteMutation.mutate(product.id, {
      onSuccess: () => toast.success('Fragrance removed.'),
      onError: () => toast.error('Unable to delete fragrance.'),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
            CATALOG &amp; VARIANTS
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium">{t('seller.products')}</h1>
        </div>
        <Button className="bg-[#3B241B] text-[#FAF7F2]" onClick={openCreate}>
          <Plus className="size-4 text-[#C2A061]" />
          {t('seller.addProduct')}
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search your boutique catalog..."
          className="bg-card pl-9"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fragrance</TableHead>
                <TableHead>Variants (30 / 50 / 100ml)</TableHead>
                <TableHead>Price Range</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Moderation</TableHead>
                <TableHead className="text-right">{t('common.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    {t('common.loading')}
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    {t('common.noResults')}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded border border-border/60 bg-white">
                          <Image
                            src={product.images[0] ?? '/images/perfumes/lv-ombre-nomade-front.jpg'}
                            alt={product.name}
                            fill
                            className="object-contain p-0.5"
                            sizes="40px"
                          />
                        </div>
                        <div>
                          <p className="font-medium">{product.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {product.brand.name} · {product.concentration}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {product.variants.map((v) => (
                          <Badge key={v.id} variant="secondary" className="text-[10px]">
                            {v.sizeMl}ml: ${v.priceUsd} ({v.stock})
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <PriceDisplay amountUsd={product.minPriceUsd} /> –{' '}
                      <PriceDisplay amountUsd={product.maxPriceUsd} />
                    </TableCell>
                    <TableCell className="font-medium">{product.totalStock}</TableCell>
                    <TableCell>
                      <StatusBadge status={product.moderationStatus} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => openEdit(product)}
                          aria-label={t('common.edit')}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => handleDelete(product)}
                          aria-label={t('common.delete')}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Product + 30/50/100ml Variant CRUD Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {draft?.id ? t('seller.editProduct') : t('seller.addProduct')}
            </DialogTitle>
          </DialogHeader>

          {draft && (
            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Name (EN)</Label>
                  <Input
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Name (ខ្មែរ)</Label>
                  <Input
                    value={draft.nameKm}
                    onChange={(e) => setDraft({ ...draft, nameKm: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Brand</Label>
                  <Select
                    value={draft.brandId}
                    onValueChange={(v) => setDraft({ ...draft, brandId: v ?? draft.brandId })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {brands.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Olfactory Family</Label>
                  <Select
                    value={draft.categoryId}
                    onValueChange={(v) => setDraft({ ...draft, categoryId: v ?? draft.categoryId })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Concentration</Label>
                  <Select
                    value={draft.concentration}
                    onValueChange={(v) =>
                      setDraft({ ...draft, concentration: (v as Concentration) ?? 'EDP' })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EXTRAIT">Extrait de Parfum</SelectItem>
                      <SelectItem value="PARFUM">Parfum</SelectItem>
                      <SelectItem value="EDP">EDP</SelectItem>
                      <SelectItem value="EDT">EDT</SelectItem>
                      <SelectItem value="COLOGNE">Cologne</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Profile</Label>
                  <Select
                    value={draft.gender}
                    onValueChange={(v) =>
                      setDraft({ ...draft, gender: (v as GenderProfile) ?? 'UNISEX' })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UNISEX">UNISEX</SelectItem>
                      <SelectItem value="FEMININE">FEMININE</SelectItem>
                      <SelectItem value="MASCULINE">MASCULINE</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Subtitle</Label>
                  <Input
                    value={draft.subtitle}
                    onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Description</Label>
                  <Textarea
                    rows={3}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Top Notes (comma-separated)</Label>
                  <Input
                    value={draft.topNotes}
                    onChange={(e) => setDraft({ ...draft, topNotes: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Heart Notes</Label>
                  <Input
                    value={draft.heartNotes}
                    onChange={(e) => setDraft({ ...draft, heartNotes: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Base Notes</Label>
                  <Input
                    value={draft.baseNotes}
                    onChange={(e) => setDraft({ ...draft, baseNotes: e.target.value })}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <Label>Published on Storefront</Label>
                  <Switch
                    checked={draft.isPublished}
                    onCheckedChange={(checked) => setDraft({ ...draft, isPublished: Boolean(checked) })}
                  />
                </div>
              </div>

              {/* Photography Picker */}
              <div className="space-y-2">
                <Label>Bottle Photography</Label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {IMAGE_CHOICES.map((img) => (
                    <button
                      key={img.src}
                      type="button"
                      onClick={() => setDraft({ ...draft, image: img.src })}
                      className={`relative aspect-[3/4] overflow-hidden rounded-lg border-2 cursor-pointer ${
                        draft.image === img.src ? 'border-[#C2A061]' : 'border-transparent'
                      }`}
                    >
                      <Image
                        src={img.src}
                        alt={img.label}
                        fill
                        sizes="(max-width: 640px) 33vw, 120px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Variants Editor */}
              <div className="space-y-3 rounded-xl border border-border bg-[#FAF7F2] p-4">
                <h3 className="text-sm font-semibold">{t('seller.variantsHeading')}</h3>
                <div className="space-y-3">
                  {draft.variants.map((v, idx) => (
                    <div
                      key={v.sizeMl}
                      className="grid grid-cols-2 items-end gap-2 rounded-lg border border-border bg-card p-3 sm:grid-cols-5"
                    >
                      <div>
                        <span className="text-xs font-semibold text-[#9A7A3F]">{v.sizeMl}ml</span>
                        <div className="mt-1 flex items-center gap-2">
                          <Switch
                            size="sm"
                            checked={v.isActive}
                            onCheckedChange={(checked) => {
                              const next = [...draft.variants];
                              next[idx] = { ...v, isActive: Boolean(checked) };
                              setDraft({ ...draft, variants: next });
                            }}
                          />
                          <span className="text-[11px] text-muted-foreground">Active</span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">SKU</Label>
                        <Input
                          value={v.sku}
                          onChange={(e) => {
                            const next = [...draft.variants];
                            next[idx] = { ...v, sku: e.target.value };
                            setDraft({ ...draft, variants: next });
                          }}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">Price (USD)</Label>
                        <Input
                          type="number"
                          min={1}
                          step="0.5"
                          value={v.priceUsd}
                          onChange={(e) => {
                            const next = [...draft.variants];
                            next[idx] = { ...v, priceUsd: Number(e.target.value) };
                            setDraft({ ...draft, variants: next });
                          }}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">Compare At</Label>
                        <Input
                          type="number"
                          min={0}
                          value={v.compareAtPriceUsd ?? ''}
                          placeholder="Optional"
                          onChange={(e) => {
                            const next = [...draft.variants];
                            next[idx] = {
                              ...v,
                              compareAtPriceUsd: e.target.value ? Number(e.target.value) : undefined,
                            };
                            setDraft({ ...draft, variants: next });
                          }}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px]">Stock</Label>
                        <Input
                          type="number"
                          min={0}
                          value={v.stock}
                          onChange={(e) => {
                            const next = [...draft.variants];
                            next[idx] = { ...v, stock: Number(e.target.value) };
                            setDraft({ ...draft, variants: next });
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button
                  type="submit"
                  disabled={upsertMutation.isPending}
                  className="bg-[#3B241B] text-[#FAF7F2]"
                >
                  {t('common.save')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
