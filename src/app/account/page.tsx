'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { MapPin, Pencil } from 'lucide-react';
import { toast } from 'sonner';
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
import { Separator } from '@/components/ui/separator';
import { useCurrentUser, useUpdateProfileMutation } from '@/hooks/use-scentora-queries';
import { CAMBODIA_PROVINCES, type Currency, type Locale } from '@/types/domain';

const profileSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(8),
  preferredLocale: z.enum(['en', 'km']),
  preferredCurrency: z.enum(['USD', 'KHR']),
  province: z.string().min(2),
  district: z.string(),
  streetAddress: z.string(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function AccountProfilePage() {
  const t = useTranslations();
  const { data: user } = useCurrentUser();
  const updateProfile = useUpdateProfileMutation();
  const [editingLocationOverride, setEditingLocationOverride] = useState<boolean | null>(null);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    shouldUnregister: false,
    defaultValues: {
      fullName: '',
      phone: '',
      preferredLocale: 'en',
      preferredCurrency: 'USD',
      province: 'Phnom Penh',
      district: '',
      streetAddress: '',
    },
  });
  const watchedLocale = useWatch({ control: form.control, name: 'preferredLocale' });
  const watchedCurrency = useWatch({ control: form.control, name: 'preferredCurrency' });
  const watchedProvince = useWatch({ control: form.control, name: 'province' });
  const watchedDistrict = useWatch({ control: form.control, name: 'district' });
  const watchedStreet = useWatch({ control: form.control, name: 'streetAddress' });

  const hasSavedLocation = Boolean(
    user?.defaultAddress &&
      (user.defaultAddress.streetAddress?.trim() || user.defaultAddress.district?.trim())
  );
  const isEditingLocation =
    editingLocationOverride !== null ? editingLocationOverride : !hasSavedLocation;

  useEffect(() => {
    if (user) {
      form.reset({
        fullName: user.fullName,
        phone: user.phone,
        preferredLocale: user.preferredLocale,
        preferredCurrency: user.preferredCurrency,
        province: user.defaultAddress?.province ?? 'Phnom Penh',
        district: user.defaultAddress?.district ?? '',
        streetAddress: user.defaultAddress?.streetAddress ?? '',
      });
    }
  }, [user, form]);

  const onSubmit = (values: ProfileFormValues) => {
    updateProfile.mutate(
      {
        fullName: values.fullName,
        phone: values.phone,
        preferredLocale: values.preferredLocale,
        preferredCurrency: values.preferredCurrency,
        defaultAddress: {
          fullName: values.fullName,
          phone: values.phone,
          province: values.province,
          district: values.district,
          streetAddress: values.streetAddress,
        },
      },
      {
        onSuccess: () => {
          setEditingLocationOverride(null);
          toast.success(t('account.savedSuccess'));
        },
        onError: () => toast.error('Unable to update profile'),
      }
    );
  };

  return (
    <div className="space-y-6 rounded-xl border border-border bg-card p-6 sm:p-8">
      <div>
        <h1 className="font-display text-3xl font-medium">{t('account.profileTitle')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('account.profileSubtitle')}</p>
      </div>

      <Separator />

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="prof-name">{t('auth.fullName')}</Label>
            <Input id="prof-name" {...form.register('fullName')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="prof-phone">{t('auth.phone')}</Label>
            <Input id="prof-phone" {...form.register('phone')} />
          </div>
          <div className="space-y-1.5">
            <Label>{t('common.language')}</Label>
            <Select
              value={watchedLocale ?? 'en'}
              onValueChange={(v) => form.setValue('preferredLocale', (v as Locale) ?? 'en')}
            >
              <SelectTrigger className="w-full bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">{t('common.english')}</SelectItem>
                <SelectItem value="km">{t('common.khmer')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t('common.currency')}</Label>
            <Select
              value={watchedCurrency ?? 'USD'}
              onValueChange={(v) => form.setValue('preferredCurrency', (v as Currency) ?? 'USD')}
            >
              <SelectTrigger className="w-full bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">US Dollar ($ USD)</SelectItem>
                <SelectItem value="KHR">Khmer Riel (៛ KHR)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Separator />

        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-medium">{t('checkout.shippingTitle')}</h2>
          {!isEditingLocation ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingLocationOverride(true)}
              className="gap-1.5 border-[#C2A061]/50 text-xs hover:border-[#171615] hover:bg-[#171615] hover:text-[#FAF7F2]"
            >
              <Pencil className="size-3.5" />
              {t('checkout.changeLocation')}
            </Button>
          ) : (
            hasSavedLocation && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  form.setValue('province', user?.defaultAddress?.province ?? 'Phnom Penh');
                  form.setValue('district', user?.defaultAddress?.district ?? '');
                  form.setValue('streetAddress', user?.defaultAddress?.streetAddress ?? '');
                  setEditingLocationOverride(false);
                }}
              >
                {t('common.cancel')}
              </Button>
            )
          )}
        </div>

        {!isEditingLocation ? (
          <div className="rounded-xl border border-[#C2A061]/40 bg-[#FAF7F2] p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F4ECDF] text-[#9A7A3F]">
                <MapPin className="size-4.5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <Badge
                  variant="outline"
                  className="border-[#C2A061]/50 bg-[#F4ECDF] text-[10px] tracking-wider text-[#7A5E2B] uppercase"
                >
                  {t('checkout.defaultLocation')}
                </Badge>
                <p className="text-sm text-foreground">
                  {[
                    watchedStreet || user?.defaultAddress?.streetAddress,
                    watchedDistrict || user?.defaultAddress?.district,
                    watchedProvince || user?.defaultAddress?.province,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t('checkout.province')}</Label>
              <Select
                value={watchedProvince ?? 'Phnom Penh'}
                onValueChange={(v) => form.setValue('province', v ?? 'Phnom Penh')}
              >
                <SelectTrigger className="w-full bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CAMBODIA_PROVINCES.map((prov) => (
                    <SelectItem key={prov} value={prov}>
                      {prov}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prof-district">{t('checkout.district')}</Label>
              <Input id="prof-district" {...form.register('district')} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="prof-street">{t('checkout.streetAddress')}</Label>
              <Input id="prof-street" {...form.register('streetAddress')} />
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            disabled={updateProfile.isPending}
            className="bg-[#171615] text-[#FAF7F2] hover:bg-[#2C2926]"
          >
            {t('common.save')}
          </Button>
        </div>
      </form>
    </div>
  );
}
