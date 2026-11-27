'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  Heart,
  LogOut,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  User as UserIcon,
  X,
} from 'lucide-react';
import { LocaleCurrencySwitcher } from '@/components/shared/locale-currency-switcher';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  useCurrentUser,
  usePlatformSettings,
  useSellerAccessState,
} from '@/hooks/use-scentora-queries';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/use-app-store';

interface NavLinkItem {
  href: string;
  label: string;
}

function DesktopNavLinks({ items }: { items: NavLinkItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-6 lg:flex" aria-label="Main navigation">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            'relative py-1 text-sm font-medium transition-colors',
            pathname === item.href
              ? 'text-[#171615] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-[#C2A061]'
              : 'text-muted-foreground hover:text-[#171615]'
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function StorefrontHeader() {
  const t = useTranslations();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const cart = useAppStore((s) => s.cart);
  const setCartDrawerOpen = useAppStore((s) => s.setCartDrawerOpen);
  const setCurrentUserId = useAppStore((s) => s.setCurrentUserId);

  const { data: user } = useCurrentUser();
  const { data: sellerAccess } = useSellerAccessState();
  const { data: settings } = usePlatformSettings();

  const cartCount = hasHydrated ? cart.reduce((sum, i) => sum + i.quantity, 0) : 0;
  const wishlistCount = user?.wishlistProductIds.length ?? 0;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setMobileSearchOpen(false);
    router.push(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog');
  };

  const handleSignOut = () => {
    setCurrentUserId(null);
    router.push('/');
  };

  const navItems: NavLinkItem[] = [
    { href: '/', label: t('nav.home') },
    { href: '/catalog', label: t('nav.catalog') },
    { href: '/boutiques', label: t('nav.boutiques') },
    {
      href: sellerAccess?.canAccessDashboard ? '/seller' : '/account/become-seller',
      label: sellerAccess?.canAccessDashboard ? t('nav.sellerDashboard') : t('nav.becomeSeller'),
    },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-[#FAF7F2]/95 backdrop-blur-md">
      {settings?.maintenanceBannerEnabled && settings.maintenanceBannerText && (
        <div className="bg-[#C2A061] px-4 py-1.5 text-center text-xs font-medium text-[#171615]">
          {settings.maintenanceBannerText}
        </div>
      )}

      {/* Top Luxury Utility Strip */}
      <div className="border-b border-[#2C2926] bg-[#171615] text-[#E8DFD1]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-1.5 text-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <Sparkles className="size-3.5 shrink-0 text-[#C2A061]" />
            <span className="truncate tracking-wide text-[#DDD4C6]">
              {t('common.prototypeNotice')}
            </span>
          </div>
          <div className="shrink-0">
            <LocaleCurrencySwitcher dark compact />
          </div>
        </div>
      </div>

      {/* Primary Storefront Navigation */}
      <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6 lg:gap-8">
          {/* Brand Wordmark */}
          <Link href="/" className="group flex flex-col">
            <span className="font-display text-xl font-semibold tracking-[0.22em] text-[#171615] transition-colors group-hover:text-[#9A7A3F] sm:text-2xl sm:tracking-[0.24em]">
              SCENTORA
            </span>
            <span className="hidden text-[9px] tracking-[0.28em] text-muted-foreground uppercase sm:block">
              PHNOM PENH · HAUTE PARFUMERIE
            </span>
          </Link>

          {/* Desktop Links (mobile uses native app-style bottom navbar) */}
          <Suspense
            fallback={
              <nav className="hidden items-center gap-6 lg:flex" aria-label="Main navigation">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="py-1 text-sm font-medium text-muted-foreground"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            }
          >
            <DesktopNavLinks items={navItems} />
          </Suspense>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* Desktop Search */}
          <form onSubmit={handleSearchSubmit} className="relative hidden md:block md:w-56 lg:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('nav.searchPlaceholder')}
              className="h-9 rounded-full border-border bg-card/90 pl-9 text-xs"
            />
          </form>

          {/* Mobile Search Toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileSearchOpen((o) => !o)}
            aria-label={t('common.search')}
          >
            {mobileSearchOpen ? <X className="size-4.5" /> : <Search className="size-4.5" />}
          </Button>

          {user?.role === 'ADMIN' && (
            <Button
              variant="outline"
              size="sm"
              className="hidden border-[#C2A061]/60 bg-[#F4ECDF] text-[#171615] hover:bg-[#C2A061]/20 xl:inline-flex"
              render={<Link href="/admin" />}
            >
              <ShieldCheck className="size-3.5 text-[#9A7A3F]" />
              {t('nav.adminDashboard')}
            </Button>
          )}
          {sellerAccess?.canAccessDashboard && (
            <Button
              variant="outline"
              size="sm"
              className="hidden border-[#C2A061]/60 bg-[#171615] text-[#FAF7F2] hover:bg-[#2A2826] hover:text-white xl:inline-flex"
              render={<Link href="/seller" />}
            >
              <Store className="size-3.5 text-[#C2A061]" />
              {t('nav.sellerDashboard')}
            </Button>
          )}

          {/* Wishlist */}
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            aria-label={t('nav.wishlist')}
            render={<Link href="/account/wishlist" />}
          >
            <Heart className="size-4.5" />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-[#C2A061] text-[10px] font-semibold text-[#171615]">
                {wishlistCount}
              </span>
            )}
          </Button>

          {/* Cart Drawer Trigger (desktop; mobile has Bag tab on bottom bar) */}
          <Button
            variant="ghost"
            size="icon"
            className="relative hidden lg:inline-flex"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={t('nav.cart')}
          >
            <ShoppingBag className="size-4.5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-[#171615] text-[10px] font-semibold text-[#FAF7F2]">
                {cartCount}
              </span>
            )}
          </Button>

          {/* User Account Menu */}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 rounded-full border-border bg-card px-2 sm:px-2.5"
                  />
                }
              >
                <span className="flex size-6 items-center justify-center rounded-full bg-[#171615] text-[10px] font-semibold text-[#C2A061]">
                  {user.avatarInitials}
                </span>
                <span className="hidden max-w-28 truncate text-xs font-medium sm:inline">
                  {user.fullName}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-foreground">{user.fullName}</span>
                      <Badge variant="outline" className="text-[10px]">
                        {user.role === 'ADMIN'
                          ? 'ADMIN'
                          : sellerAccess?.vendorStatus === 'SUSPENDED'
                            ? 'SUSPENDED'
                            : user.sellerStatus === 'APPROVED'
                              ? 'SELLER'
                              : 'CLIENT'}
                      </Badge>
                    </div>
                    <p className="truncate text-xs font-normal text-muted-foreground">
                      {user.email}
                    </p>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => router.push('/account')}>
                    <UserIcon className="size-4" />
                    {t('nav.account')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/account/orders')}>
                    <Package className="size-4" />
                    {t('nav.orders')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/account/wishlist')}>
                    <Heart className="size-4" />
                    {t('nav.wishlist')}
                  </DropdownMenuItem>
                  {user.role !== 'ADMIN' && (
                    <DropdownMenuItem onClick={() => router.push('/account/become-seller')}>
                      <Store className="size-4" />
                      {t('nav.becomeSeller')}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuGroup>
                {(sellerAccess?.canAccessDashboard || user.role === 'ADMIN') && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      {sellerAccess?.canAccessDashboard && (
                        <DropdownMenuItem onClick={() => router.push('/seller')}>
                          <Store className="size-4 text-[#9A7A3F]" />
                          {t('nav.sellerDashboard')}
                        </DropdownMenuItem>
                      )}
                      {user.role === 'ADMIN' && (
                        <DropdownMenuItem onClick={() => router.push('/admin')}>
                          <ShieldCheck className="size-4 text-[#9A7A3F]" />
                          {t('nav.adminDashboard')}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuGroup>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
                  <LogOut className="size-4" />
                  {t('nav.signOut')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-1.5 lg:flex">
              <Button variant="ghost" size="sm" render={<Link href="/login" />}>
                {t('nav.signIn')}
              </Button>
              <Button
                size="sm"
                className="bg-[#171615] text-[#FAF7F2] hover:bg-[#2C2926]"
                render={<Link href="/register" />}
              >
                {t('nav.register')}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Expandable Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="border-t border-border bg-[#FAF7F2] px-4 py-2.5 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('nav.searchPlaceholder')}
              className="h-9 rounded-full bg-card pl-9 text-sm"
            />
          </form>
        </div>
      )}
    </header>
  );
}
