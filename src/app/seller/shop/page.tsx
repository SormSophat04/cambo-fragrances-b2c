'use client';

import { useEffect } from 'react';
import Image from 'next/image';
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
import { Textarea } from '@/components/ui/textarea';
import {
  useSellerAccessState,
  useUpdateSellerShopMutation,
} from '@/hooks/use-scentora-queries';
import { CAMBODIA_PROVINCES } from '@/types/domain';

const BANNER_OPTIONS = [
  { label: 'Atelier Gold & Espresso', src: '/images/banners/hero.jpg' },
  { label: 'LV Ombre Nomade', src: '/images/perfumes/lv-ombre-nomade-front.jpg' },
  { label: 'LV Imagination', src: '/images/perfumes/lv-imagination.jpg' },
  { label: 'LV Afternoon Swim', src: '/images/perfumes/lv-afternoon-swim-front.jpg' },
];

const shopSchema = z.object({
  shopName: z.string().min(3),
  shopNameKm: z.string(),
  tagline: z.string().min(3),
  taglineKm: z.string(),
  description: z.string().min(10),
  descriptionKm: z.string(),
  province: z.string().min(2),
  address: z.string().min(5),
  phone: z.string().min(8),
  email: z.string().email(),
  bannerImage: z.string(),
});

type ShopFormValues = z.infer<typeof shopSchema>;

export default function SellerShopProfilePage() {
  const t = useTranslations();
  const { data: access } = useSellerAccessState();
  const updateShop = useUpdateSellerShopMutation();

  const form = useForm<ShopFormValues>({
    resolver: zodResolver(shopSchema),
    defaultValues: {
      shopName: '',
      shopNameKm: '',
      tagline: '',
      taglineKm: '',
      description: '',
      descriptionKm: '',
      province: 'Phnom Penh',
      address: '',
      phone: '',
      email: '',
      bannerImage: '/images/banners/hero.jpg',
    },
  });
  const watchedBannerImage = useWatch({ control: form.control, name: 'bannerImage' });
  const watchedShopName = useWatch({ control: form.control, name: 'shopName' });
  const watchedTagline = useWatch({ control: form.control, name: 'tagline' });
  const watchedProvince = useWatch({ control: form.control, name: 'province' });

  useEffect(() => {
    if (access?.vendor) {
      const v = access.vendor;
      form.reset({
        shopName: v.shopName,
        shopNameKm: v.shopNameKm,
        tagline: v.tagline,
        taglineKm: v.taglineKm,
        description: v.description,
        descriptionKm: v.descriptionKm,
        province: v.province,
        address: v.address,
        phone: v.phone,
        email: v.email,
        bannerImage: v.bannerImage,
      });
    }
  }, [access, form]);

  const onSubmit = (values: ShopFormValues) => {
    updateShop.mutate(values, {
      onSuccess: () => toast.success('Boutique profile updated on Scentora storefront.'),
      onError: () => toast.error('Unable to update shop profile'),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          BOUTIQUE IDENTITY
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium">{t('seller.shopProfile')}</h1>
      </div>

      {/* Live Banner Preview */}
      <div className="relative h-48 overflow-hidden rounded-2xl border border-border bg-[#3B241B] text-[#FAF7F2]">
        <Image
          src={watchedBannerImage || '/images/banners/hero.jpg'}
          alt="Banner preview"
          fill
          loading="eager"
          sizes="(max-width: 1024px) 100vw, 1024px"
          className="object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        <div className="absolute right-6 bottom-5 left-6">
          <p className="font-display text-3xl font-medium">{watchedShopName || 'Your Boutique'}</p>
          <p className="text-xs text-[#E6C992]">{watchedTagline}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl font-medium">
            Storefront Details (English &amp; Khmer)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Shop Name (EN)</Label>
                <Input {...form.register('shopName')} />
              </div>
              <div className="space-y-1.5">
                <Label>Shop Name (ខ្មែរ)</Label>
                <Input {...form.register('shopNameKm')} />
              </div>
              <div className="space-y-1.5">
                <Label>Tagline (EN)</Label>
                <Input {...form.register('tagline')} />
              </div>
              <div className="space-y-1.5">
                <Label>Tagline (ខ្មែរ)</Label>
                <Input {...form.register('taglineKm')} />
              </div>
              <div className="space-y-1.5">
                <Label>Description (EN)</Label>
                <Textarea rows={3} {...form.register('description')} />
              </div>
              <div className="space-y-1.5">
                <Label>Description (ខ្មែរ)</Label>
                <Textarea rows={3} {...form.register('descriptionKm')} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('account.province')}</Label>
                <Select
                  value={watchedProvince ?? 'Phnom Penh'}
                  onValueChange={(v) => form.setValue('province', v ?? 'Phnom Penh')}
                >
                  <SelectTrigger className="w-full bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CAMBODIA_PROVINCES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Contact Phone</Label>
                <Input {...form.register('phone')} />
              </div>
              <div className="space-y-1.5">
                <Label>Boutique Email</Label>
                <Input type="email" {...form.register('email')} />
              </div>
              <div className="space-y-1.5">
                <Label>Boutique Address</Label>
                <Input {...form.register('address')} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Boutique Cover Photography</Label>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {BANNER_OPTIONS.map((opt) => (
                  <button
                    key={opt.src}
                    type="button"
                    onClick={() => form.setValue('bannerImage', opt.src)}
                    className={`group relative h-20 overflow-hidden rounded-lg border-2 text-left cursor-pointer ${
                      watchedBannerImage === opt.src
                        ? 'border-[#C2A061] ring-2 ring-[#C2A061]/30'
                        : 'border-border'
                    }`}
                  >
                    <Image
                      src={opt.src}
                      alt={opt.label}
                      fill
                      sizes="(max-width: 640px) 50vw, 25vw"
                      className="object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-black/70 px-2 py-0.5 text-[10px] text-white">
                      {opt.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={updateShop.isPending}
                className="bg-[#3B241B] text-[#FAF7F2]"
              >
                {t('common.save')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
