'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Heart, Lock, Package, ShieldCheck, Store, User as UserIcon } from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { StatusBadge } from '@/components/shared/status-badge';
import { CartDrawer } from '@/components/storefront/cart-drawer';
import { MobileBottomNav } from '@/components/storefront/mobile-bottom-nav';
import { StorefrontFooter } from '@/components/storefront/storefront-footer';
import { StorefrontHeader } from '@/components/storefront/storefront-header';
import { Button } from '@/components/ui/button';
import { useCurrentUser, useSellerAccessState } from '@/hooks/use-scentora-queries';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/use-app-store';

function AccountShellInner({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const pathname = usePathname();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const { data: user, isLoading } = useCurrentUser();
  const { data: sellerAccess } = useSellerAccessState();

  const navLinks = [
    { href: '/account', label: t('account.profile'), icon: UserIcon },
    { href: '/account/orders', label: t('account.orders'), icon: Package },
    { href: '/account/wishlist', label: t('account.wishlist'), icon: Heart },
    { href: '/account/become-seller', label: t('account.becomeSeller'), icon: Store },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      {!hasHydrated || isLoading ? (
        <div className="py-20 text-center text-sm text-muted-foreground">
          {t('common.loading')}
        </div>
      ) : !user ? (
        <EmptyState
          icon={<Lock className="size-6" />}
          title={t('nav.signIn')}
          description={t('checkout.signInRequired')}
          action={
            <div className="flex gap-3">
              <Button className="bg-[#171615] text-[#FAF7F2]" render={<Link href="/login" />}>
                {t('nav.signIn')}
              </Button>
              <Button variant="outline" render={<Link href="/register" />}>
                {t('nav.register')}
              </Button>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="space-y-4 lg:col-span-3">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-full bg-[#171615] font-semibold text-[#C2A061]">
                  {user.avatarInitials}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{user.fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                {user.role === 'ADMIN' ? (
                  <StatusBadge status="ACTIVE" />
                ) : sellerAccess?.vendorStatus === 'SUSPENDED' ? (
                  <StatusBadge status="SUSPENDED" />
                ) : (
                  <StatusBadge status={user.sellerStatus} />
                )}
              </div>

              {sellerAccess?.canAccessDashboard && (
                <Button
                  size="sm"
                  className="mt-3 w-full bg-[#171615] text-[#FAF7F2] hover:bg-[#2C2926]"
                  render={<Link href="/seller" />}
                >
                  <Store className="size-4 text-[#C2A061]" />
                  {t('account.openSellerStudio')}
                </Button>
              )}

              {user.role === 'ADMIN' && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3 w-full border-[#C2A061]/60"
                  render={<Link href="/admin" />}
                >
                  <ShieldCheck className="size-4 text-[#9A7A3F]" />
                  {t('nav.adminDashboard')}
                </Button>
              )}
            </div>

            <nav className="flex flex-row gap-1 overflow-x-auto rounded-xl border border-border bg-card p-2 lg:flex-col">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors',
                      active
                        ? 'bg-[#171615] text-[#FAF7F2]'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    <Icon className={cn('size-4', active && 'text-[#C2A061]')} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>

          <section className="lg:col-span-9">{children}</section>
        </div>
      )}
    </main>
  );
}

export function AccountShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background pb-16 lg:pb-0">
      <StorefrontHeader />
      <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12" />}>
        <AccountShellInner>{children}</AccountShellInner>
      </Suspense>
      <StorefrontFooter />
      <MobileBottomNav />
      <CartDrawer />
    </div>
  );
}
