'use client';

import { Suspense, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ArrowLeft, LayoutGrid, LogOut, type LucideIcon } from 'lucide-react';
import { LocaleCurrencySwitcher } from '@/components/shared/locale-currency-switcher';
import { UserAvatar } from '@/components/shared/user-avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useCurrentUser } from '@/hooks/use-scentora-queries';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/use-app-store';

export interface DashboardNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface DashboardShellProps {
  portalLabel: string;
  portalSubtitle: string;
  accentLabel?: string;
  navItems: DashboardNavItem[];
  topBanner?: ReactNode;
  children: ReactNode;
}

function isNavItemActive(pathname: string, href: string): boolean {
  const isRoot = href === '/seller' || href === '/admin';
  return isRoot ? pathname === href : pathname.startsWith(href);
}

function DashboardSidebarNav({
  navItems,
  onNavigate,
}: {
  navItems: DashboardNavItem[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav className="space-y-1 px-3 py-4" aria-label="Dashboard navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isNavItemActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'flex items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
              active
                ? 'bg-[#C2A061] text-[#2F1C15] font-semibold'
                : 'text-[#CFC6B8] hover:bg-white/8 hover:text-[#FAF7F2]'
            )}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Icon className={cn('size-4 shrink-0', active ? 'text-[#2F1C15]' : 'text-[#C2A061]')} />
              <span className="truncate">{item.label}</span>
            </span>
            {typeof item.badge === 'number' && item.badge > 0 && (
              <Badge
                className={cn(
                  'h-5 min-w-5 justify-center px-1.5 text-[10px]',
                  active
                    ? 'bg-[#2F1C15] text-[#E6C992]'
                    : 'bg-[#C2A061]/20 text-[#E6C992]'
                )}
              >
                {item.badge}
              </Badge>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function DashboardMobileBottomBar({
  navItems,
  moreLabel,
  onOpenMore,
}: {
  navItems: DashboardNavItem[];
  moreLabel: string;
  onOpenMore: () => void;
}) {
  const pathname = usePathname();
  const primaryTabs = navItems.slice(0, 4);
  const overflowTabs = navItems.slice(4);
  const overflowActive = overflowTabs.some((item) => isNavItemActive(pathname, item.href));
  const overflowBadgeTotal = overflowTabs.reduce((sum, i) => sum + (i.badge ?? 0), 0);

  return (
    <nav
      aria-label="Mobile dashboard navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#523428] bg-[#2F1C15]/95 pb-[env(safe-area-inset-bottom)] text-[#CFC6B8] shadow-[0_-6px_24px_-12px_rgba(0,0,0,0.45)] backdrop-blur-lg lg:hidden"
    >
      <div className="mx-auto flex h-16 max-w-lg items-stretch">
        {primaryTabs.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium transition-colors',
                active ? 'text-[#FAF7F2] font-semibold' : 'text-[#9C9386] hover:text-[#FAF7F2]'
              )}
            >
              {active && (
                <span
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-[#C2A061]"
                  aria-hidden="true"
                />
              )}
              <span className="relative">
                <Icon className={cn('size-5', active && 'text-[#C2A061]')} />
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C2A061] px-1 text-[9px] font-semibold text-[#2F1C15]">
                    {item.badge}
                  </span>
                )}
              </span>
              <span className="max-w-full truncate">{item.label}</span>
            </Link>
          );
        })}

        {overflowTabs.length > 0 && (
          <button
            type="button"
            onClick={onOpenMore}
            className={cn(
              'relative flex flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium transition-colors cursor-pointer',
              overflowActive ? 'text-[#FAF7F2] font-semibold' : 'text-[#9C9386] hover:text-[#FAF7F2]'
            )}
          >
            {overflowActive && (
              <span
                className="absolute top-0 h-0.5 w-8 rounded-full bg-[#C2A061]"
                aria-hidden="true"
              />
            )}
            <span className="relative">
              <LayoutGrid className={cn('size-5', overflowActive && 'text-[#C2A061]')} />
              {overflowBadgeTotal > 0 && (
                <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C2A061] px-1 text-[9px] font-semibold text-[#2F1C15]">
                  {overflowBadgeTotal}
                </span>
              )}
            </span>
            <span className="truncate">{moreLabel}</span>
          </button>
        )}
      </div>
    </nav>
  );
}

export function DashboardShell({
  portalLabel,
  portalSubtitle,
  accentLabel,
  navItems,
  topBanner,
  children,
}: DashboardShellProps) {
  const t = useTranslations();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const { data: user } = useCurrentUser();
  const setCurrentUserId = useAppStore((s) => s.setCurrentUserId);

  const handleSignOut = () => {
    setCurrentUserId(null);
    router.push('/login');
  };

  const sidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-[#2F1C15] text-[#FAF7F2]">
      <div className="border-b border-white/10 px-5 py-5">
        <Link href="/" className="font-display text-xl font-semibold tracking-[0.24em]">
          SCENTORA
        </Link>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-xs font-semibold text-[#C2A061]">{portalLabel}</span>
          {accentLabel && (
            <Badge
              variant="outline"
              className="border-[#C2A061]/40 bg-[#C2A061]/10 text-[10px] text-[#E6C992]"
            >
              {accentLabel}
            </Badge>
          )}
        </div>
        <p className="mt-1 truncate text-xs text-[#9C9386]">{portalSubtitle}</p>
      </div>

      <ScrollArea className="flex-1">
        <Suspense fallback={<div className="p-4 text-xs text-white/50">...</div>}>
          <DashboardSidebarNav navItems={navItems} onNavigate={onNavigate} />
        </Suspense>
      </ScrollArea>

      <div className="space-y-2 border-t border-white/10 p-4">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#CFC6B8] transition-colors hover:bg-white/8 hover:text-white"
        >
          <ArrowLeft className="size-3.5 text-[#C2A061]" />
          {t('nav.backToStorefront')}
        </Link>
        {user && (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <UserAvatar
                fullName={user.fullName}
                initials={user.avatarInitials}
                avatarUrl={user.avatarUrl}
                size="md"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[#FAF7F2]">{user.fullName}</p>
                <p className="truncate text-[10px] text-[#9C9386]">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label={t('nav.signOut')}
              className="rounded p-1.5 text-[#CFC6B8] hover:bg-white/10 hover:text-rose-300 cursor-pointer"
            >
              <LogOut className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF7F2]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#4E3125] lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent()}
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {topBanner}

        <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="font-display text-lg font-semibold tracking-[0.2em] text-[#3B241B] lg:hidden"
            >
              SCENTORA
            </Link>
            <span className="text-border lg:hidden">|</span>
            <p className="truncate text-sm font-semibold text-foreground">{portalSubtitle}</p>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <LocaleCurrencySwitcher compact />
            <Button variant="outline" size="sm" className="hidden sm:inline-flex" render={<Link href="/" />}>
              {t('nav.backToStorefront')}
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile App-Style Bottom Navigation Bar */}
      <Suspense fallback={null}>
        <DashboardMobileBottomBar
          navItems={navItems}
          moreLabel={t('nav.more')}
          onOpenMore={() => setMoreOpen(true)}
        />
      </Suspense>

      {/* Bottom App Sheet for Additional Dashboard Tabs on Mobile */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[82vh] rounded-t-2xl border-t-[#523428] bg-[#2F1C15] p-0 text-[#FAF7F2]"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>{portalLabel}</SheetTitle>
          </SheetHeader>
          <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20" />
          <div className="max-h-[76vh] overflow-y-auto">{sidebarContent(() => setMoreOpen(false))}</div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
