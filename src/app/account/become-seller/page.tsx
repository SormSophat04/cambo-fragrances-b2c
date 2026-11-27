'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Store,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/shared/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Textarea } from '@/components/ui/textarea';
import {
  useCurrentUser,
  useSellerAccessState,
  useSubmitSellerApplicationMutation,
} from '@/hooks/use-scentora-queries';
import { formatDateTime } from '@/lib/format';
import { useAppStore } from '@/stores/use-app-store';
import { CAMBODIA_PROVINCES } from '@/types/domain';

const applicationSchema = z
  .object({
    shopName: z.string().min(3, 'Boutique name must be at least 3 characters'),
    businessRegistrationNo: z.string().optional(),
    phone: z.string().min(8, 'Valid Cambodian contact number required'),
    province: z.string().min(2),
    address: z.string().min(6, 'Full boutique address required'),
    tiktokUsername: z.string().trim().optional(),
    facebookUsername: z.string().trim().optional(),
    telegramUsername: z.string().trim().optional(),
    description: z.string().min(20, 'Please share at least 20 characters about your boutique'),
    authenticityPledgeAccepted: z.boolean().refine((v) => v === true, {
      message: 'You must accept the authenticity pledge',
    }),
  })
  .refine(
    (data) =>
      Boolean(data.tiktokUsername?.trim()) ||
      Boolean(data.facebookUsername?.trim()) ||
      Boolean(data.telegramUsername?.trim()),
    {
      path: ['telegramUsername'],
      message: 'Please provide at least one social username (TikTok, Facebook, or Telegram)',
    }
  );

type ApplicationFormValues = z.infer<typeof applicationSchema>;

export default function BecomeSellerPage() {
  const t = useTranslations();
  const locale = useAppStore((s) => s.locale);
  const { data: user } = useCurrentUser();
  const { data: sellerAccess, isLoading } = useSellerAccessState();
  const submitMutation = useSubmitSellerApplicationMutation();

  const [reapplying, setReapplying] = useState(false);

  const form = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      shopName: '',
      businessRegistrationNo: '',
      phone: user?.phone ?? '+855 ',
      province: user?.defaultAddress?.province ?? 'Phnom Penh',
      address: user?.defaultAddress?.streetAddress ?? '',
      tiktokUsername: '',
      facebookUsername: '',
      telegramUsername: '',
      description: '',
      authenticityPledgeAccepted: false,
    },
  });
  const watchedProvince = useWatch({ control: form.control, name: 'province' });
  const watchedPledge = useWatch({ control: form.control, name: 'authenticityPledgeAccepted' });

  useEffect(() => {
    if (sellerAccess?.application && reapplying) {
      const app = sellerAccess.application;
      form.reset({
        shopName: app.shopName,
        businessRegistrationNo: app.businessRegistrationNo ?? '',
        phone: app.phone,
        province: app.province,
        address: app.address,
        tiktokUsername: app.tiktokUsername ?? '',
        facebookUsername: app.facebookUsername ?? '',
        telegramUsername: app.telegramUsername ?? '',
        description: app.description,
        authenticityPledgeAccepted: true,
      });
    }
  }, [sellerAccess, reapplying, form]);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">{t('common.loading')}</p>;
  }

  if (user?.role === 'ADMIN') {
    return (
      <div className="space-y-4 rounded-xl border border-border bg-card p-8">
        <h1 className="font-display text-3xl font-medium">Provisioned Administrator Account</h1>
        <p className="text-sm text-muted-foreground">
          Provisioned Admin accounts govern seller applications and marketplace compliance in the
          Admin Console rather than applying as vendors.
        </p>
        <Button className="bg-[#171615] text-[#FAF7F2]" render={<Link href="/admin/applications" />}>
          Review Seller Applications
          <ArrowRight className="size-4" />
        </Button>
      </div>
    );
  }

  const stateCode = sellerAccess?.reasonCode ?? 'NOT_APPLIED';
  const app = sellerAccess?.application;

  const onSubmit = (values: ApplicationFormValues) => {
    submitMutation.mutate(values, {
      onSuccess: () => {
        setReapplying(false);
        toast.success('Seller application submitted for Admin review.');
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Unable to submit application');
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & State Machine Progress */}
      <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
              SELLER ONBOARDING WORKFLOW
            </p>
            <h1 className="mt-1 font-display text-3xl font-medium">{t('account.sellerTitle')}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t('account.sellerSubtitle')}</p>
          </div>
          {stateCode === 'SUSPENDED' ? (
            <StatusBadge status="SUSPENDED" className="text-xs px-3 py-1" />
          ) : (
            <StatusBadge
              status={sellerAccess?.sellerStatus ?? 'NOT_APPLIED'}
              className="text-xs px-3 py-1"
            />
          )}
        </div>

        {/* Visual State Machine Strip */}
        <div className="mt-6 grid grid-cols-1 gap-3 border-t border-border pt-6 sm:grid-cols-3">
          {[
            {
              step: '1',
              label: 'Application Submitted',
              done: stateCode !== 'NOT_APPLIED',
              active: stateCode === 'NOT_APPLIED' || reapplying,
            },
            {
              step: '2',
              label: 'Admin Verification',
              done: stateCode === 'OK' || stateCode === 'SUSPENDED',
              active: stateCode === 'PENDING',
            },
            {
              step: '3',
              label: stateCode === 'REJECTED' ? 'Revision Requested' : 'Approved Boutique',
              done: stateCode === 'OK',
              active: stateCode === 'REJECTED' || stateCode === 'SUSPENDED',
            },
          ].map((s) => (
            <div
              key={s.step}
              className={`flex items-center gap-3 rounded-lg border p-3 ${
                s.done
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : s.active
                    ? 'border-[#C2A061] bg-[#F4ECDF]/70'
                    : 'border-border bg-background'
              }`}
            >
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  s.done
                    ? 'bg-emerald-700 text-white'
                    : s.active
                      ? 'bg-[#171615] text-[#C2A061]'
                      : 'bg-muted text-muted-foreground'
                }`}
              >
                {s.step}
              </span>
              <span className="text-xs font-medium">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* SUSPENDED STATE */}
      {stateCode === 'SUSPENDED' && (
        <Alert variant="destructive" className="border-rose-300 bg-rose-50 text-rose-950 p-6">
          <ShieldAlert className="size-5" />
          <AlertTitle className="font-display text-2xl">{t('account.suspendedTitle')}</AlertTitle>
          <AlertDescription className="mt-2 space-y-3 text-sm text-rose-900">
            <p>{t('account.suspendedDesc')}</p>
            {sellerAccess?.suspensionReason && (
              <div className="rounded-lg border border-rose-200 bg-white/80 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">
                  {t('account.suspensionReason')}
                </p>
                <p className="mt-1">{sellerAccess.suspensionReason}</p>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* APPROVED & ACTIVE STATE */}
      {stateCode === 'OK' && sellerAccess?.vendor && (
        <div className="space-y-5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white">
              <CheckCircle2 className="size-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-3xl font-medium text-emerald-950">
                {t('account.approvedTitle')}
              </h2>
              <p className="text-sm text-emerald-900">{t('account.approvedDesc')}</p>
              <p className="text-xs text-emerald-800">
                Boutique: <strong>{sellerAccess.vendor.shopName}</strong> ({sellerAccess.vendor.province})
              </p>
            </div>
          </div>
          <Button
            size="lg"
            className="bg-[#171615] text-[#FAF7F2] hover:bg-[#2C2926]"
            render={<Link href="/seller" />}
          >
            <Store className="size-4 text-[#C2A061]" />
            {t('account.openSellerStudio')}
            <ArrowRight className="size-4" />
          </Button>
        </div>
      )}

      {/* PENDING STATE */}
      {stateCode === 'PENDING' && app && (
        <div className="space-y-5 rounded-xl border border-[#C2A061]/50 bg-card p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#F4ECDF] text-[#9A7A3F]">
              <Clock className="size-6" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-3xl font-medium">{t('account.pendingTitle')}</h2>
              <p className="text-sm text-muted-foreground">{t('account.pendingDesc')}</p>
            </div>
          </div>

          <Separator />

          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">{t('account.shopName')}</dt>
              <dd className="font-medium">{app.shopName}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('account.province')}</dt>
              <dd className="font-medium">{app.province}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('auth.phone')}</dt>
              <dd className="font-medium">{app.phone}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Submitted</dt>
              <dd className="font-medium">{formatDateTime(app.submittedAt, locale)}</dd>
            </div>
            {(app.tiktokUsername || app.facebookUsername || app.telegramUsername) && (
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-[#FAF7F2] p-3.5 sm:col-span-2 sm:grid-cols-3">
                <div>
                  <dt className="text-[11px] text-muted-foreground">{t('account.tiktokUsername')}</dt>
                  <dd className="font-mono text-xs font-medium">{app.tiktokUsername || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">{t('account.facebookUsername')}</dt>
                  <dd className="font-mono text-xs font-medium">{app.facebookUsername || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">{t('account.telegramUsername')}</dt>
                  <dd className="font-mono text-xs font-medium">{app.telegramUsername || '—'}</dd>
                </div>
              </div>
            )}
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted-foreground">{t('account.shopDescription')}</dt>
              <dd className="mt-1 text-muted-foreground">{app.description}</dd>
            </div>
          </dl>

          <Alert className="border-border bg-[#FAF7F2]">
            <AlertTriangle className="size-4 text-[#9A7A3F]" />
            <AlertDescription className="text-xs text-muted-foreground">
              Prototype Tip: Switch to the Provisioned Admin account (<code>admin@scentora.kh</code>)
              under <Link href="/login" className="underline text-foreground">Sign In</Link> to
              approve or reject this application and watch Seller Studio unlock live.
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* REJECTED STATE */}
      {stateCode === 'REJECTED' && app && !reapplying && (
        <div className="space-y-5 rounded-xl border border-rose-200 bg-rose-50/50 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-700">
              <XCircle className="size-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-3xl font-medium text-rose-950">
                {t('account.rejectedTitle')}
              </h2>
              <p className="text-sm text-rose-900">{t('account.rejectedDesc')}</p>
            </div>
          </div>

          <div className="rounded-xl border border-rose-200 bg-white p-4">
            <p className="text-xs font-semibold tracking-wider text-rose-700 uppercase">
              {t('account.rejectionReason')}
            </p>
            <p className="mt-1.5 text-sm text-foreground">
              {app.rejectionReason ?? 'No reason provided.'}
            </p>
            {app.reviewedAt && (
              <p className="mt-2 text-xs text-muted-foreground">
                Reviewed {formatDateTime(app.reviewedAt, locale)}
              </p>
            )}
          </div>

          <Button
            className="bg-[#171615] text-[#FAF7F2]"
            onClick={() => setReapplying(true)}
          >
            {t('account.reapplyButton')}
          </Button>
        </div>
      )}

      {/* APPLICATION FORM (NOT_APPLIED or REAPPLYING FROM REJECTED) */}
      {(stateCode === 'NOT_APPLIED' || reapplying) && (
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6 rounded-xl border border-border bg-card p-6 sm:p-8"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-medium">
              {reapplying ? t('account.reapplyButton') : 'Boutique Application Form'}
            </h2>
            {reapplying && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setReapplying(false)}>
                {t('common.cancel')}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="shopName">{t('account.shopName')}</Label>
              <Input
                id="shopName"
                placeholder="e.g. Bassac Parfumerie Phnom Penh"
                {...form.register('shopName')}
              />
              {form.formState.errors.shopName && (
                <p className="text-xs text-destructive">{form.formState.errors.shopName.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bizReg">{t('account.businessReg')}</Label>
              <Input
                id="bizReg"
                placeholder="KH-MOC-2026-XXXXX"
                {...form.register('businessRegistrationNo')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="appPhone">{t('auth.phone')}</Label>
              <Input id="appPhone" {...form.register('phone')} />
              {form.formState.errors.phone && (
                <p className="text-xs text-destructive">{form.formState.errors.phone.message}</p>
              )}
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
                  {CAMBODIA_PROVINCES.map((prov) => (
                    <SelectItem key={prov} value={prov}>
                      {prov}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="appAddress">{t('account.address')}</Label>
              <Input
                id="appAddress"
                placeholder="Street, Khan/District, Building"
                {...form.register('address')}
              />
              {form.formState.errors.address && (
                <p className="text-xs text-destructive">{form.formState.errors.address.message}</p>
              )}
            </div>

            {/* Social Media Usernames (TikTok, Facebook, Telegram) */}
            <div className="space-y-3 rounded-xl border border-border bg-[#FAF7F2]/80 p-4 sm:col-span-2">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#9A7A3F] uppercase">
                  {t('account.socialChannels')}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Share your boutique&apos;s official social handles for verification and client trust.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="tiktokUsername">{t('account.tiktokUsername')}</Label>
                  <Input
                    id="tiktokUsername"
                    placeholder="@yourboutique"
                    className="bg-card"
                    {...form.register('tiktokUsername')}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="facebookUsername">{t('account.facebookUsername')}</Label>
                  <Input
                    id="facebookUsername"
                    placeholder="yourboutique.kh"
                    className="bg-card"
                    {...form.register('facebookUsername')}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="telegramUsername">{t('account.telegramUsername')}</Label>
                  <Input
                    id="telegramUsername"
                    placeholder="@yourboutique_kh"
                    className="bg-card"
                    {...form.register('telegramUsername')}
                  />
                </div>
              </div>
              {form.formState.errors.telegramUsername && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.telegramUsername.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="appDesc">{t('account.shopDescription')}</Label>
              <Textarea
                id="appDesc"
                rows={4}
                placeholder="Describe your fragrance houses, sourcing channels, and customer experience..."
                {...form.register('description')}
              />
              {form.formState.errors.description && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.description.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-border bg-[#FAF7F2] p-4">
            <Checkbox
              id="pledge"
              checked={Boolean(watchedPledge)}
              onCheckedChange={(checked) =>
                form.setValue('authenticityPledgeAccepted', Boolean(checked), {
                  shouldValidate: true,
                })
              }
            />
            <div className="space-y-1">
              <Label htmlFor="pledge" className="cursor-pointer text-xs leading-relaxed">
                {t('account.authenticityPledge')}
              </Label>
              {form.formState.errors.authenticityPledgeAccepted && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.authenticityPledgeAccepted.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              size="lg"
              disabled={submitMutation.isPending}
              className="bg-[#171615] text-[#FAF7F2] hover:bg-[#2C2926]"
            >
              {t('account.submitApplication')}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
