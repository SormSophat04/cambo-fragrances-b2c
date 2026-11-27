'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ShieldCheck, Sparkles, Store, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useDemoAccounts, useLoginMutation } from '@/hooks/use-scentora-queries';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(4, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const t = useTranslations();
  const router = useRouter();
  const loginMutation = useLoginMutation();
  const { data: demoAccounts = [] } = useDemoAccounts();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const redirectAfterLogin = (user: { role: string; sellerStatus: string }) => {
    if (user.role === 'ADMIN') {
      router.push('/admin');
    } else if (user.sellerStatus === 'APPROVED') {
      router.push('/seller');
    } else {
      router.push('/account');
    }
  };

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate(values, {
      onSuccess: (user) => {
        toast.success(`Welcome back, ${user.fullName}`);
        redirectAfterLogin(user);
      },
      onError: () => {
        toast.error(t('auth.invalidCredentials'));
      },
    });
  };

  const quickLogin = (email: string, password: string) => {
    loginMutation.mutate(
      { email, password },
      {
        onSuccess: (user) => {
          toast.success(`Signed in as ${user.fullName}`);
          redirectAfterLogin(user);
        },
        onError: () => toast.error(t('auth.invalidCredentials')),
      }
    );
  };

  return (
    <div className="w-full max-w-xl space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#9A7A3F] uppercase">
          SCENTORA ACCESS
        </p>
        <h1 className="font-display text-4xl font-medium text-foreground">
          {t('auth.loginTitle')}
        </h1>
        <p className="text-sm text-muted-foreground">{t('auth.loginSubtitle')}</p>
      </div>

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-xs"
      >
        <div className="space-y-1.5">
          <Label htmlFor="email">{t('auth.email')}</Label>
          <Input
            id="email"
            type="email"
            placeholder="sophea@scentora.kh"
            {...form.register('email')}
          />
          {form.formState.errors.email && (
            <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">{t('auth.password')}</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            {...form.register('password')}
          />
          {form.formState.errors.password && (
            <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={loginMutation.isPending}
          className="h-10 w-full bg-[#171615] text-[#FAF7F2] hover:bg-[#2C2926]"
        >
          {t('auth.signInButton')}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          {t('auth.noAccount')}{' '}
          <Link href="/register" className="font-medium text-[#9A7A3F] hover:underline">
            {t('nav.register')}
          </Link>
        </p>
      </form>

      {/* One-Click Prototype Role Switcher */}
      <div className="space-y-3 rounded-xl border border-[#C2A061]/40 bg-[#F5F0E7]/80 p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-[#9A7A3F]" />
          <h2 className="text-sm font-semibold">{t('auth.demoAccountsTitle')}</h2>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t('auth.demoAccountsDesc')}
        </p>
        <Separator />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {demoAccounts.map((acc) => {
            const Icon =
              acc.role === 'ADMIN'
                ? ShieldCheck
                : acc.sellerStatus === 'APPROVED'
                  ? Store
                  : UserIcon;
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => quickLogin(acc.email, acc.password)}
                className="flex flex-col items-start gap-1 rounded-lg border border-border bg-card p-3 text-left transition-all hover:border-[#C2A061] hover:shadow-xs cursor-pointer"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Icon className="size-3.5 text-[#9A7A3F]" />
                    {acc.fullName}
                  </span>
                  <Badge
                    variant="outline"
                    className={
                      acc.role === 'ADMIN'
                        ? 'border-[#C2A061] bg-[#171615] text-[10px] text-[#E6C992]'
                        : acc.vendorStatus === 'SUSPENDED'
                          ? 'border-rose-300 bg-rose-50 text-[10px] text-rose-800'
                          : 'text-[10px]'
                    }
                  >
                    {acc.badgeLabel}
                  </Badge>
                </div>
                <span className="text-[11px] text-muted-foreground">{acc.email}</span>
                {acc.shopName && (
                  <span className="text-[10px] text-[#9A7A3F]">{acc.shopName}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
