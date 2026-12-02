'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Info } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRegisterMutation } from '@/hooks/use-scentora-queries';

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required'),
    email: z.string().email('Enter a valid email address'),
    phone: z.string().min(8, 'Enter a valid Cambodian phone number'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const t = useTranslations();
  const router = useRouter();
  const registerMutation = useRegisterMutation();

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '+855 ',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = (values: RegisterFormValues) => {
    registerMutation.mutate(
      {
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
        password: values.password,
      },
      {
        onSuccess: (user) => {
          toast.success(`Welcome to Scentora, ${user.fullName}`);
          router.push('/account');
        },
        onError: (err) => {
          const msg = err instanceof Error ? err.message : '';
          toast.error(
            msg === 'EMAIL_ALREADY_EXISTS'
              ? 'An account with this email already exists.'
              : 'Unable to create account'
          );
        },
      }
    );
  };

  return (
    <div className="w-full max-w-lg space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          NEW CLIENT MEMBERSHIP
        </p>
        <h1 className="font-display text-4xl font-medium text-foreground">
          {t('auth.registerTitle')}
        </h1>
        <p className="text-sm text-muted-foreground">{t('auth.registerSubtitle')}</p>
      </div>

      <Alert className="border-[#C2A061]/50 bg-[#F4ECDF]/70">
        <Info className="size-4 text-[#9A7A3F]" />
        <AlertDescription className="text-xs text-[#4A2E23]">
          {t('auth.customerNote')}
        </AlertDescription>
      </Alert>

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-xs"
      >
        <div className="space-y-1.5">
          <Label htmlFor="reg-name">{t('auth.fullName')}</Label>
          <Input id="reg-name" placeholder="Sokha Chan" {...form.register('fullName')} />
          {form.formState.errors.fullName && (
            <p className="text-xs text-destructive">{form.formState.errors.fullName.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="reg-email">{t('auth.email')}</Label>
            <Input
              id="reg-email"
              type="email"
              placeholder="client@example.kh"
              {...form.register('email')}
            />
            {form.formState.errors.email && (
              <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-phone">{t('auth.phone')}</Label>
            <Input id="reg-phone" {...form.register('phone')} />
            {form.formState.errors.phone && (
              <p className="text-xs text-destructive">{form.formState.errors.phone.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="reg-pass">{t('auth.password')}</Label>
            <Input id="reg-pass" type="password" {...form.register('password')} />
            {form.formState.errors.password && (
              <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-confirm">{t('auth.confirmPassword')}</Label>
            <Input id="reg-confirm" type="password" {...form.register('confirmPassword')} />
            {form.formState.errors.confirmPassword && (
              <p className="text-xs text-destructive">
                {form.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={registerMutation.isPending}
          className="h-10 w-full bg-[#3B241B] text-[#FAF7F2] hover:bg-[#523428]"
        >
          {t('auth.registerButton')}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          {t('auth.haveAccount')}{' '}
          <Link href="/login" className="font-medium text-[#9A7A3F] hover:underline">
            {t('nav.signIn')}
          </Link>
        </p>
      </form>
    </div>
  );
}
