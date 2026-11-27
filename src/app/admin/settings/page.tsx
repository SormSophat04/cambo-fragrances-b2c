'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import {
  usePlatformSettings,
  useResetPrototypeDataMutation,
  useUpdatePlatformSettingsMutation,
} from '@/hooks/use-scentora-queries';

const systemSettingsSchema = z.object({
  marketplaceName: z.string().min(2),
  supportEmail: z.string().email(),
  supportPhone: z.string().min(6),
  usdToKhrRate: z.number().min(3000).max(6000),
  defaultCommissionRate: z.number().min(0).max(50),
  defaultShippingUsd: z.number().min(0),
  freeShippingThresholdUsd: z.number().min(0),
  autoApproveProducts: z.boolean(),
  maintenanceBannerEnabled: z.boolean(),
  maintenanceBannerText: z.string(),
});

type SystemSettingsValues = z.infer<typeof systemSettingsSchema>;

export default function AdminSettingsPage() {
  const t = useTranslations();
  const { data: settings } = usePlatformSettings();
  const updateSettings = useUpdatePlatformSettingsMutation();
  const resetMutation = useResetPrototypeDataMutation();

  const form = useForm<SystemSettingsValues>({
    resolver: zodResolver(systemSettingsSchema),
    defaultValues: {
      marketplaceName: 'Scentora',
      supportEmail: 'concierge@scentora.kh',
      supportPhone: '+855 23 998 410',
      usdToKhrRate: 4100,
      defaultCommissionRate: 12,
      defaultShippingUsd: 3.5,
      freeShippingThresholdUsd: 120,
      autoApproveProducts: false,
      maintenanceBannerEnabled: false,
      maintenanceBannerText: '',
    },
  });
  const watched = useWatch({ control: form.control });

  useEffect(() => {
    if (settings) {
      form.reset({
        marketplaceName: settings.marketplaceName,
        supportEmail: settings.supportEmail,
        supportPhone: settings.supportPhone,
        usdToKhrRate: settings.usdToKhrRate,
        defaultCommissionRate: settings.defaultCommissionRate,
        defaultShippingUsd: settings.defaultShippingUsd,
        freeShippingThresholdUsd: settings.freeShippingThresholdUsd,
        autoApproveProducts: settings.autoApproveProducts,
        maintenanceBannerEnabled: settings.maintenanceBannerEnabled,
        maintenanceBannerText: settings.maintenanceBannerText,
      });
    }
  }, [settings, form]);

  const onSubmit = (values: SystemSettingsValues) => {
    updateSettings.mutate(values, {
      onSuccess: () => toast.success('System settings saved and applied live across Scentora.'),
      onError: () => toast.error('Unable to update system settings.'),
    });
  };

  const handleReset = () => {
    if (!window.confirm(t('admin.resetDemoConfirm'))) return;
    resetMutation.mutate(undefined, {
      onSuccess: () => toast.success('Prototype database restored to pristine initial seed data.'),
      onError: () => toast.error('Reset failed.'),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          GLOBAL CONFIGURATION
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium">{t('admin.settings')}</h1>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl font-medium">
              Marketplace Identity &amp; Cambodia Currency Rate
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Marketplace Name</Label>
              <Input {...form.register('marketplaceName')} />
            </div>
            <div className="space-y-1.5">
              <Label>USD → KHR Exchange Rate (៛)</Label>
              <Input
                type="number"
                value={watched.usdToKhrRate ?? 4100}
                onChange={(e) => form.setValue('usdToKhrRate', Number(e.target.value) || 4100)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Concierge Support Email</Label>
              <Input type="email" {...form.register('supportEmail')} />
            </div>
            <div className="space-y-1.5">
              <Label>Concierge Support Phone</Label>
              <Input {...form.register('supportPhone')} />
            </div>
            <div className="space-y-1.5">
              <Label>Default Shipping Fee (USD)</Label>
              <Input
                type="number"
                step="0.5"
                value={watched.defaultShippingUsd ?? 3.5}
                onChange={(e) => form.setValue('defaultShippingUsd', Number(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Complimentary Delivery Threshold (USD)</Label>
              <Input
                type="number"
                value={watched.freeShippingThresholdUsd ?? 120}
                onChange={(e) =>
                  form.setValue('freeShippingThresholdUsd', Number(e.target.value) || 0)
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl font-medium">
              Moderation &amp; Storefront Banner
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Auto-Approve New Seller Products</p>
                <p className="text-xs text-muted-foreground">
                  When disabled, newly created vendor fragrances require Admin moderation before
                  appearing in the Storefront.
                </p>
              </div>
              <Switch
                checked={Boolean(watched.autoApproveProducts)}
                onCheckedChange={(v) => form.setValue('autoApproveProducts', Boolean(v))}
              />
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Global Storefront Announcement Banner</p>
                  <p className="text-xs text-muted-foreground">
                    Displays a champagne-gold announcement bar across the top of the storefront.
                  </p>
                </div>
                <Switch
                  checked={Boolean(watched.maintenanceBannerEnabled)}
                  onCheckedChange={(v) => form.setValue('maintenanceBannerEnabled', Boolean(v))}
                />
              </div>
              <Input
                placeholder="e.g. Khmer New Year Express Courier Notice — Same-day Phnom Penh delivery active."
                {...form.register('maintenanceBannerText')}
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={updateSettings.isPending}
                className="bg-[#171615] text-[#FAF7F2]"
              >
                {t('common.save')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Reset Prototype Data */}
      <Card className="border-rose-200 bg-rose-50/40">
        <CardHeader>
          <CardTitle className="font-display text-2xl font-medium text-rose-950">
            Prototype Storage Management
          </CardTitle>
          <CardDescription className="text-rose-900">
            All prototype data is persisted in browser localStorage. Reset anytime to restore the
            initial Cambodia demo boutiques, applications, orders, and catalog.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            disabled={resetMutation.isPending}
            onClick={handleReset}
          >
            <RotateCcw className="size-4" />
            {t('admin.resetDemoData')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
