'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/shared/status-badge';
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
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  useAdminCatalogMeta,
  useDeleteBrandMutation,
  useDeleteCategoryMutation,
  useUpsertBrandMutation,
  useUpsertCategoryMutation,
} from '@/hooks/use-scentora-queries';

export default function AdminCatalogMetaPage() {
  const t = useTranslations();
  const { data } = useAdminCatalogMeta();
  const upsertBrand = useUpsertBrandMutation();
  const deleteBrand = useDeleteBrandMutation();
  const upsertCategory = useUpsertCategoryMutation();
  const deleteCategory = useDeleteCategoryMutation();

  const [brandDialog, setBrandDialog] = useState<{
    id?: string;
    name: string;
    country: string;
    description: string;
    descriptionKm: string;
    isActive: boolean;
    featured: boolean;
  } | null>(null);

  const [catDialog, setCatDialog] = useState<{
    id?: string;
    name: string;
    nameKm: string;
    description: string;
    descriptionKm: string;
    isActive: boolean;
  } | null>(null);

  const saveBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandDialog) return;
    upsertBrand.mutate(brandDialog, {
      onSuccess: () => {
        toast.success('Brand saved.');
        setBrandDialog(null);
      },
      onError: () => toast.error('Unable to save brand.'),
    });
  };

  const saveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catDialog) return;
    upsertCategory.mutate(catDialog, {
      onSuccess: () => {
        toast.success('Olfactory category saved.');
        setCatDialog(null);
      },
      onError: () => toast.error('Unable to save category.'),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          TAXONOMY MANAGEMENT
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.catalogMeta')}</h1>
      </div>

      <Tabs defaultValue="brands">
        <TabsList>
          <TabsTrigger value="brands">Brands ({data?.brands.length ?? 0})</TabsTrigger>
          <TabsTrigger value="categories">
            Olfactory Categories ({data?.categories.length ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="brands" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button
              className="bg-[#171615] text-[#FAF7F2]"
              onClick={() =>
                setBrandDialog({
                  name: '',
                  country: 'Cambodia',
                  description: '',
                  descriptionKm: '',
                  isActive: true,
                  featured: false,
                })
              }
            >
              <Plus className="size-4 text-[#C2A061]" />
              Add Brand
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Brand</TableHead>
                    <TableHead>Origin</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">{t('common.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data?.brands ?? []).map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="font-medium">{b.name}</TableCell>
                      <TableCell className="text-xs">{b.country}</TableCell>
                      <TableCell className="max-w-sm truncate text-xs text-muted-foreground">
                        {b.description}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={b.isActive ? 'ACTIVE' : 'ARCHIVED'} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex gap-1">
                          <Button size="icon-sm" variant="ghost" onClick={() => setBrandDialog(b)}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            onClick={() =>
                              deleteBrand.mutate(b.id, {
                                onSuccess: () => toast.success('Brand deleted.'),
                                onError: () =>
                                  toast.error('Cannot delete a brand currently used by products.'),
                              })
                            }
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Button
              className="bg-[#171615] text-[#FAF7F2]"
              onClick={() =>
                setCatDialog({
                  name: '',
                  nameKm: '',
                  description: '',
                  descriptionKm: '',
                  isActive: true,
                })
              }
            >
              <Plus className="size-4 text-[#C2A061]" />
              Add Olfactory Family
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name (EN)</TableHead>
                    <TableHead>Name (ខ្មែរ)</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">{t('common.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data?.categories ?? []).map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell className="text-sm">{c.nameKm}</TableCell>
                      <TableCell className="max-w-sm truncate text-xs text-muted-foreground">
                        {c.description}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={c.isActive ? 'ACTIVE' : 'ARCHIVED'} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex gap-1">
                          <Button size="icon-sm" variant="ghost" onClick={() => setCatDialog(c)}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            onClick={() =>
                              deleteCategory.mutate(c.id, {
                                onSuccess: () => toast.success('Category deleted.'),
                                onError: () =>
                                  toast.error('Cannot delete a category with active fragrances.'),
                              })
                            }
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Brand Dialog */}
      <Dialog open={Boolean(brandDialog)} onOpenChange={(o) => !o && setBrandDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {brandDialog?.id ? 'Edit Brand' : 'Add Brand'}
            </DialogTitle>
          </DialogHeader>
          {brandDialog && (
            <form onSubmit={saveBrand} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Brand Name</Label>
                <Input
                  value={brandDialog.name}
                  onChange={(e) => setBrandDialog({ ...brandDialog, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Country of Origin</Label>
                <Input
                  value={brandDialog.country}
                  onChange={(e) => setBrandDialog({ ...brandDialog, country: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Description (EN)</Label>
                <Textarea
                  rows={2}
                  value={brandDialog.description}
                  onChange={(e) => setBrandDialog({ ...brandDialog, description: e.target.value })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label>Active</Label>
                <Switch
                  checked={brandDialog.isActive}
                  onCheckedChange={(v) => setBrandDialog({ ...brandDialog, isActive: Boolean(v) })}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setBrandDialog(null)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" className="bg-[#171615] text-[#FAF7F2]">
                  {t('common.save')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Category Dialog */}
      <Dialog open={Boolean(catDialog)} onOpenChange={(o) => !o && setCatDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {catDialog?.id ? 'Edit Olfactory Family' : 'Add Olfactory Family'}
            </DialogTitle>
          </DialogHeader>
          {catDialog && (
            <form onSubmit={saveCategory} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Name (EN)</Label>
                <Input
                  value={catDialog.name}
                  onChange={(e) => setCatDialog({ ...catDialog, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Name (ខ្មែរ)</Label>
                <Input
                  value={catDialog.nameKm}
                  onChange={(e) => setCatDialog({ ...catDialog, nameKm: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Description (EN)</Label>
                <Textarea
                  rows={2}
                  value={catDialog.description}
                  onChange={(e) => setCatDialog({ ...catDialog, description: e.target.value })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label>Active</Label>
                <Switch
                  checked={catDialog.isActive}
                  onCheckedChange={(v) => setCatDialog({ ...catDialog, isActive: Boolean(v) })}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCatDialog(null)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" className="bg-[#171615] text-[#FAF7F2]">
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
