'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import {
  useSellerAccessState,
  useUpdateSellerSettingsMutation,
} from '@/hooks/use-scentora-queries';

const settingsSchema = z.object({
  payoutBankName: z.string().min(2),
  payoutAccountName: z.string().min(2),
  payoutAccountNumber: z.string().min(4),
  lowStockThreshold: z.number().min(1).max(100),
  vacationMode: z.boolean(),
  notifyNewOrders: z.boolean(),
  notifyLowStock: z.boolean(),
  notifyReviews: z.boolean(),
});

type SettingsValues = z.infer<typeof settingsSchema>;

export default function SellerSettingsPage() {
  const t = useTranslations();
  const { data: access } = useSellerAccessState();
  const updateSettings = useUpdateSellerSettingsMutation();

  const form = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      payoutBankName: 'ABA Bank Cambodia',
      payoutAccountName: '',
      payoutAccountNumber: '',
      lowStockThreshold: 5,
      vacationMode: false,
      notifyNewOrders: true,
      notifyLowStock: true,
      notifyReviews: true,
    },
  });
  const watched = useWatch({ control: form.control });

  useEffect(() => {
    if (access?.vendor) {
      const v = access.vendor;
      form.reset({
        payoutBankName: v.payoutBankName,
        payoutAccountName: v.payoutAccountName,
        payoutAccountNumber: v.payoutAccountNumber,
        lowStockThreshold: v.lowStockThreshold,
        vacationMode: v.vacationMode,
        notifyNewOrders: v.notifyNewOrders,
        notifyLowStock: v.notifyLowStock,
        notifyReviews: v.notifyReviews,
      });
    }
  }, [access, form]);

  const onSubmit = (values: SettingsValues) => {
    updateSettings.mutate(values, {
      onSuccess: () => toast.success('Seller preferences and payout details saved.'),
      onError: () => toast.error('Unable to save seller settings.'),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          OPERATIONS &amp; BANKING
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium">{t('seller.settings')}</h1>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl font-medium">
              Cambodian Payout Account (Simulated)
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Bank Name</Label>
              <Select
                value={watched.payoutBankName ?? 'ABA Bank Cambodia'}
                onValueChange={(v) => form.setValue('payoutBankName', v ?? 'ABA Bank Cambodia')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ABA Bank Cambodia">ABA Bank Cambodia</SelectItem>
                  <SelectItem value="ACLEDA Bank Plc.">ACLEDA Bank Plc.</SelectItem>
                  <SelectItem value="Wing Bank (Cambodia)">Wing Bank (Cambodia)</SelectItem>
                  <SelectItem value="Canadia Bank Plc.">Canadia Bank Plc.</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Account Holder Name</Label>
              <Input {...form.register('payoutAccountName')} />
            </div>
            <div className="space-y-1.5">
              <Label>Account Number</Label>
              <Input {...form.register('payoutAccountNumber')} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl font-medium">
              Inventory &amp; Notification Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="max-w-xs space-y-1.5">
              <Label>Low Stock Alert Threshold (bottles)</Label>
              <Input
                type="number"
                min={1}
                max={100}
                value={watched.lowStockThreshold ?? 5}
                onChange={(e) => form.setValue('lowStockThreshold', Number(e.target.value) || 1)}
              />
            </div>

            <Separator />

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Boutique Vacation Mode</p>
                  <p className="text-xs text-muted-foreground">
                    Temporarily hides your fragrances from public storefront browsing while paused.
                  </p>
                </div>
                <Switch
                  checked={Boolean(watched.vacationMode)}
                  onCheckedChange={(checked) => form.setValue('vacationMode', Boolean(checked))}
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">New Order Alerts</p>
                  <p className="text-xs text-muted-foreground">
                    Receive notifications whenever a client places a boutique order.
                  </p>
                </div>
                <Switch
                  checked={Boolean(watched.notifyNewOrders)}
                  onCheckedChange={(checked) => form.setValue('notifyNewOrders', Boolean(checked))}
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Low Stock Alerts</p>
                  <p className="text-xs text-muted-foreground">
                    Flag variants when inventory drops below your threshold.
                  </p>
                </div>
                <Switch
                  checked={Boolean(watched.notifyLowStock)}
                  onCheckedChange={(checked) => form.setValue('notifyLowStock', Boolean(checked))}
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">New Client Review Alerts</p>
                  <p className="text-xs text-muted-foreground">
                    Alert when clients submit new ratings or impressions.
                  </p>
                </div>
                <Switch
                  checked={Boolean(watched.notifyReviews)}
                  onCheckedChange={(checked) => form.setValue('notifyReviews', Boolean(checked))}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={updateSettings.isPending}
                className="bg-[#3B241B] text-[#FAF7F2]"
              >
                {t('common.save')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
