'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  BarChart3,
  CheckSquare,
  CreditCard,
  FileClock,
  Layers,
  LayoutDashboard,
  MessageSquareWarning,
  PackageCheck,
  Percent,
  Receipt,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Store,
  Users,
} from 'lucide-react';
import { DashboardShell, type DashboardNavItem } from '@/components/dashboard/dashboard-shell';
import { EmptyState } from '@/components/shared/empty-state';
import { Button } from '@/components/ui/button';
import { useAdminOverview, useCurrentUser } from '@/hooks/use-scentora-queries';
import { useAppStore } from '@/stores/use-app-store';

export function AdminShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const { data: user, isLoading } = useCurrentUser();
  const isAdmin = Boolean(user && user.role === 'ADMIN' && user.isProvisionedAdmin);
  const { data: overview } = useAdminOverview(isAdmin);

  if (!hasHydrated || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] text-sm text-muted-foreground">
        {t('common.loading')}
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-4 py-16">
        <div className="w-full max-w-xl">
          <EmptyState
            icon={<ShieldAlert className="size-6 text-rose-700" />}
            title={t('admin.accessDeniedTitle')}
            description={t('admin.accessDeniedDesc')}
            className="bg-card p-10 shadow-sm"
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Button className="bg-[#3B241B] text-[#FAF7F2]" render={<Link href="/login" />}>
                  {t('nav.signIn')}
                </Button>
                <Button variant="outline" render={<Link href="/" />}>
                  {t('nav.backToStorefront')}
                </Button>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  const navItems: DashboardNavItem[] = [
    { href: '/admin', label: t('admin.overview'), icon: LayoutDashboard },
    {
      href: '/admin/applications',
      label: t('admin.applications'),
      icon: CheckSquare,
      badge: overview?.metrics.pendingApplications,
    },
    { href: '/admin/vendors', label: t('admin.vendors'), icon: Store },
    { href: '/admin/customers', label: t('admin.customers'), icon: Users },
    {
      href: '/admin/products',
      label: t('admin.products'),
      icon: PackageCheck,
      badge: overview?.metrics.pendingProducts,
    },
    { href: '/admin/catalog-meta', label: t('admin.catalogMeta'), icon: Layers },
    { href: '/admin/orders', label: t('admin.orders'), icon: ShoppingBag },
    { href: '/admin/payments', label: t('admin.payments'), icon: CreditCard },
    { href: '/admin/commissions', label: t('admin.commissions'), icon: Percent },
    { href: '/admin/settlements', label: t('admin.settlements'), icon: Receipt },
    {
      href: '/admin/reviews',
      label: t('admin.reviews'),
      icon: MessageSquareWarning,
      badge: overview?.metrics.flaggedReviews,
    },
    { href: '/admin/analytics', label: t('admin.analytics'), icon: BarChart3 },
    { href: '/admin/audit-logs', label: t('admin.auditLogs'), icon: FileClock },
    { href: '/admin/settings', label: t('admin.settings'), icon: Settings },
  ];

  const banner = (
    <div className="flex items-center justify-center gap-2 bg-[#3B241B] px-4 py-1.5 text-[11px] text-[#E6C992]">
      <ShieldCheck className="size-3.5 shrink-0 text-[#C2A061]" />
      <span>{t('admin.prototypeBanner')}</span>
    </div>
  );

  return (
    <DashboardShell
      portalLabel={t('admin.consoleTitle')}
      portalSubtitle={`Governance · ${user?.fullName ?? 'Admin'}`}
      accentLabel="PROVISIONED"
      navItems={navItems}
      topBanner={banner}
    >
      {children}
    </DashboardShell>
  );
}
