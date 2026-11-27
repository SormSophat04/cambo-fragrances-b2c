'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  BarChart3,
  Boxes,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Package,
  Percent,
  Receipt,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { DashboardShell, type DashboardNavItem } from '@/components/dashboard/dashboard-shell';
import { EmptyState } from '@/components/shared/empty-state';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { useSellerAccessState } from '@/hooks/use-scentora-queries';
import { useAppStore } from '@/stores/use-app-store';

export function SellerShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const { data: access, isLoading } = useSellerAccessState();

  if (!hasHydrated || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] text-sm text-muted-foreground">
        {t('common.loading')}
      </div>
    );
  }

  if (!access || !access.canAccessDashboard || !access.vendor) {
    const isSuspended = access?.reasonCode === 'SUSPENDED';
    const isUnauth = access?.reasonCode === 'UNAUTHENTICATED';
    const desc = isSuspended
      ? t('seller.accessDeniedSuspended')
      : access?.reasonCode === 'PENDING'
        ? t('seller.accessDeniedPending')
        : access?.reasonCode === 'REJECTED'
          ? t('seller.accessDeniedRejected')
          : t('seller.accessDeniedNotApplied');

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-4 py-16">
        <div className="w-full max-w-xl">
          <EmptyState
            icon={
              isSuspended ? (
                <ShieldAlert className="size-6 text-rose-700" />
              ) : (
                <Lock className="size-6" />
              )
            }
            title={t('seller.accessDeniedTitle')}
            description={desc}
            className="bg-card p-10 shadow-sm"
            action={
              <div className="flex flex-col items-center gap-4">
                {access && !isUnauth && (
                  <StatusBadge
                    status={isSuspended ? 'SUSPENDED' : access.sellerStatus}
                    className="px-3 py-1 text-xs"
                  />
                )}
                {isSuspended && access?.suspensionReason && (
                  <div className="w-full rounded-lg border border-rose-200 bg-rose-50 p-4 text-left text-xs text-rose-900">
                    <p className="font-semibold uppercase tracking-wider text-rose-700">
                      {t('account.suspensionReason')}
                    </p>
                    <p className="mt-1">{access.suspensionReason}</p>
                  </div>
                )}
                <div className="flex flex-wrap justify-center gap-3">
                  {isUnauth ? (
                    <Button className="bg-[#171615] text-[#FAF7F2]" render={<Link href="/login" />}>
                      {t('nav.signIn')}
                    </Button>
                  ) : (
                    <Button
                      className="bg-[#171615] text-[#FAF7F2]"
                      render={<Link href="/account/become-seller" />}
                    >
                      {t('seller.goToApplication')}
                    </Button>
                  )}
                  <Button variant="outline" render={<Link href="/" />}>
                    {t('nav.backToStorefront')}
                  </Button>
                </div>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  const navItems: DashboardNavItem[] = [
    { href: '/seller', label: t('seller.overview'), icon: LayoutDashboard },
    { href: '/seller/shop', label: t('seller.shopProfile'), icon: Store },
    { href: '/seller/products', label: t('seller.products'), icon: Package },
    { href: '/seller/inventory', label: t('seller.inventory'), icon: Boxes },
    { href: '/seller/orders', label: t('seller.orders'), icon: ShoppingBag },
    { href: '/seller/promotions', label: t('seller.promotions'), icon: Percent },
    { href: '/seller/reviews', label: t('seller.reviews'), icon: MessageSquare },
    { href: '/seller/analytics', label: t('seller.analytics'), icon: BarChart3 },
    { href: '/seller/settlements', label: t('seller.settlements'), icon: Receipt },
    { href: '/seller/settings', label: t('seller.settings'), icon: Settings },
  ];

  return (
    <DashboardShell
      portalLabel={t('seller.studioTitle')}
      portalSubtitle={access.vendor.shopName}
      accentLabel="VERIFIED"
      navItems={navItems}
    >
      {children}
    </DashboardShell>
  );
}
