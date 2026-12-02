'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Home, ShoppingBag, Sparkles, Store, User as UserIcon } from 'lucide-react';
import { UserAvatar } from '@/components/shared/user-avatar';
import { useCurrentUser, useSellerAccessState } from '@/hooks/use-scentora-queries';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/use-app-store';

function MobileBottomNavInner() {
  const t = useTranslations();
  const pathname = usePathname();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const cart = useAppStore((s) => s.cart);
  const setCartDrawerOpen = useAppStore((s) => s.setCartDrawerOpen);

  const { data: user } = useCurrentUser();
  const { data: sellerAccess } = useSellerAccessState();

  const cartCount = hasHydrated ? cart.reduce((sum, i) => sum + i.quantity, 0) : 0;
  const accountHref = user ? '/account' : '/login';

  const isHome = pathname === '/';
  const isCatalog = pathname.startsWith('/catalog') || pathname.startsWith('/products');
  const isBoutiques = pathname.startsWith('/boutiques') || pathname.startsWith('/vendors');
  const isBag = pathname === '/cart' || pathname === '/checkout';
  const isAccount = pathname.startsWith('/account') || pathname === '/login' || pathname === '/register';

  const tabClass = (active: boolean) =>
    cn(
      'relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium transition-colors',
      active ? 'text-[#3B241B] font-semibold' : 'text-muted-foreground hover:text-foreground'
    );

  const indicator = (active: boolean) =>
    active ? (
      <span className="absolute top-0 h-0.5 w-8 rounded-full bg-[#C2A061]" aria-hidden="true" />
    ) : null;

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/90 bg-[#FAF7F2]/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_-12px_rgba(59,36,27,0.18)] backdrop-blur-lg lg:hidden"
    >
      <div className="mx-auto flex h-16 max-w-lg items-stretch">
        <Link href="/" className={tabClass(isHome)}>
          {indicator(isHome)}
          <Home className={cn('size-5', isHome && 'text-[#9A7A3F]')} />
          <span className="truncate">{t('nav.home')}</span>
        </Link>

        <Link href="/catalog" className={tabClass(isCatalog)}>
          {indicator(isCatalog)}
          <Sparkles className={cn('size-5', isCatalog && 'text-[#9A7A3F]')} />
          <span className="truncate">{t('nav.catalog')}</span>
        </Link>

        <Link href="/boutiques" className={tabClass(isBoutiques)}>
          {indicator(isBoutiques)}
          <Store className={cn('size-5', isBoutiques && 'text-[#9A7A3F]')} />
          <span className="truncate">{t('nav.boutiques')}</span>
        </Link>

        <button
          type="button"
          onClick={() => setCartDrawerOpen(true)}
          className={cn(tabClass(isBag), 'cursor-pointer')}
        >
          {indicator(isBag)}
          <span className="relative">
            <ShoppingBag className={cn('size-5', isBag && 'text-[#9A7A3F]')} />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#3B241B] px-1 text-[9px] font-semibold text-[#E6C992]">
                {cartCount}
              </span>
            )}
          </span>
          <span className="truncate">{t('nav.cart')}</span>
        </button>

        <Link href={accountHref} className={tabClass(isAccount)}>
          {indicator(isAccount)}
          <span className="relative">
            {user?.avatarUrl ? (
              <UserAvatar
                fullName={user.fullName}
                initials={user.avatarInitials}
                avatarUrl={user.avatarUrl}
                size="xs"
                className={cn(isAccount && 'ring-2 ring-[#C2A061]')}
              />
            ) : (
              <UserIcon className={cn('size-5', isAccount && 'text-[#9A7A3F]')} />
            )}
            {(user?.role === 'ADMIN' || sellerAccess?.canAccessDashboard) && (
              <span
                className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-[#C2A061] ring-2 ring-[#FAF7F2]"
                aria-hidden="true"
              />
            )}
          </span>
          <span className="truncate">{user ? t('nav.account') : t('nav.signIn')}</span>
        </Link>
      </div>
    </nav>
  );
}

export function MobileBottomNav() {
  return (
    <Suspense fallback={null}>
      <MobileBottomNavInner />
    </Suspense>
  );
}
