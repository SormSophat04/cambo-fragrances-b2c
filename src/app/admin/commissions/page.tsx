'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  useAdminCatalogMeta,
  useAdminVendors,
  usePlatformSettings,
  useUpdateCommissionConfigMutation,
} from '@/hooks/use-scentora-queries';

export default function AdminCommissionsPage() {
  const t = useTranslations();
  const { data: settings } = usePlatformSettings();
  const { data: vendorRows = [] } = useAdminVendors();
  const { data: catalogMeta } = useAdminCatalogMeta();
  const updateCommission = useUpdateCommissionConfigMutation();

  const [defaultRateDraft, setDefaultRateDraft] = useState<number | null>(null);
  const [vendorDrafts, setVendorDrafts] = useState<Record<string, string>>({});
  const [categoryDrafts, setCategoryDrafts] = useState<Record<string, string>>({});

  const effectiveDefaultRate = defaultRateDraft ?? settings?.defaultCommissionRate ?? 12;

  const getVendorValue = (vendorId: string, existing?: number): string => {
    if (vendorId in vendorDrafts) return vendorDrafts[vendorId];
    return typeof existing === 'number' ? String(existing) : '';
  };

  const getCategoryValue = (catId: string): string => {
    if (catId in categoryDrafts) return categoryDrafts[catId];
    const saved = settings?.categoryCommissionOverrides[catId];
    return typeof saved === 'number' ? String(saved) : '';
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedVendors: Record<string, number | undefined> = {};
    for (const { vendor } of vendorRows) {
      const raw = getVendorValue(vendor.id, vendor.commissionRateOverride);
      parsedVendors[vendor.id] = raw.trim() === '' ? undefined : Number(raw);
    }

    const parsedCats: Record<string, number> = {};
    for (const cat of catalogMeta?.categories ?? []) {
      const raw = getCategoryValue(cat.id);
      if (raw.trim() !== '' && Number.isFinite(Number(raw))) {
        parsedCats[cat.id] = Number(raw);
      }
    }

    updateCommission.mutate(
      {
        defaultCommissionRate: Number(effectiveDefaultRate),
        vendorOverrides: parsedVendors,
        categoryOverrides: parsedCats,
      },
      {
        onSuccess: () => {
          setDefaultRateDraft(null);
          setVendorDrafts({});
          setCategoryDrafts({});
          toast.success('Marketplace commission tiers updated & audited.');
        },
        onError: () => toast.error('Unable to update commissions.'),
      }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          REVENUE SHARE POLICY
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.commissions')}</h1>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl font-medium">
              Global Default Marketplace Rate
            </CardTitle>
          </CardHeader>
          <CardContent className="max-w-xs space-y-2">
            <Label>Default Commission (%)</Label>
            <Input
              type="number"
              min={0}
              max={50}
              step="0.5"
              value={effectiveDefaultRate}
              onChange={(e) => setDefaultRateDraft(Number(e.target.value))}
            />
            <p className="text-xs text-muted-foreground">
              Applies to orders when no vendor or olfactory category override is configured.
            </p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-2xl font-medium">
                Boutique-Specific Overrides
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {vendorRows.map(({ vendor }) => (
                <div key={vendor.id} className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium">{vendor.shopName}</p>
                    <p className="text-xs text-muted-foreground">{vendor.province}</p>
                  </div>
                  <div className="flex w-32 items-center gap-1.5">
                    <Input
                      type="number"
                      min={0}
                      max={50}
                      step="0.5"
                      placeholder={`${effectiveDefaultRate}`}
                      value={getVendorValue(vendor.id, vendor.commissionRateOverride)}
                      onChange={(e) =>
                        setVendorDrafts({ ...vendorDrafts, [vendor.id]: e.target.value })
                      }
                    />
                    <span className="text-xs text-muted-foreground">%</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-display text-2xl font-medium">
                Olfactory Family Tiers
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(catalogMeta?.categories ?? []).map((cat) => (
                <div key={cat.id} className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">{cat.nameKm}</p>
                  </div>
                  <div className="flex w-32 items-center gap-1.5">
                    <Input
                      type="number"
                      min={0}
                      max={50}
                      step="0.5"
                      placeholder={`${effectiveDefaultRate}`}
                      value={getCategoryValue(cat.id)}
                      onChange={(e) =>
                        setCategoryDrafts({ ...categoryDrafts, [cat.id]: e.target.value })
                      }
                    />
                    <span className="text-xs text-muted-foreground">%</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={updateCommission.isPending}
            className="bg-[#3B241B] text-[#FAF7F2]"
          >
            {t('common.save')}
          </Button>
        </div>
      </form>
    </div>
  );
}
