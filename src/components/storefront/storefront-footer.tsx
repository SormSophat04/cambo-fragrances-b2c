'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { MapPin, Phone, Mail } from 'lucide-react';
import { usePlatformSettings } from '@/hooks/use-scentora-queries';

export function StorefrontFooter() {
  const t = useTranslations();
  const { data: settings } = usePlatformSettings();

  return (
    <footer className="mt-auto border-t border-[#523428] bg-[#2F1C15] text-[#E6DFD3]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          <div className="font-display text-2xl font-semibold tracking-[0.26em] text-[#FAF7F2]">
            SCENTORA
          </div>
          <p className="text-sm leading-relaxed text-[#A89F92]">
            {t('home.footerTagline')}
          </p>
          <div className="space-y-2 pt-2 text-xs text-[#A89F92]">
            <p className="flex items-center gap-2">
              <MapPin className="size-3.5 text-[#C2A061]" />
              Phnom Penh &amp; Siem Reap, Kingdom of Cambodia
            </p>
            <p className="flex items-center gap-2">
              <Phone className="size-3.5 text-[#C2A061]" />
              {settings?.supportPhone ?? '+855 23 998 410'}
            </p>
            <p className="flex items-center gap-2">
              <Mail className="size-3.5 text-[#C2A061]" />
              {settings?.supportEmail ?? 'concierge@scentora.kh'}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold tracking-[0.18em] text-[#C2A061] uppercase">
            {t('home.footerExplore')}
          </h3>
          <ul className="space-y-2 text-sm text-[#BDB4A7]">
            <li>
              <Link href="/catalog" className="hover:text-[#FAF7F2] transition-colors">
                {t('nav.catalog')}
              </Link>
            </li>
            <li>
              <Link href="/boutiques" className="hover:text-[#FAF7F2] transition-colors">
                {t('nav.boutiques')}
              </Link>
            </li>
            <li>
              <Link href="/catalog?category=cat-oud" className="hover:text-[#FAF7F2] transition-colors">
                Oud &amp; Wood
              </Link>
            </li>
            <li>
              <Link href="/catalog?category=cat-floral" className="hover:text-[#FAF7F2] transition-colors">
                Floral &amp; Jasmine
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold tracking-[0.18em] text-[#C2A061] uppercase">
            {t('home.footerAccount')}
          </h3>
          <ul className="space-y-2 text-sm text-[#BDB4A7]">
            <li>
              <Link href="/account" className="hover:text-[#FAF7F2] transition-colors">
                {t('account.profile')}
              </Link>
            </li>
            <li>
              <Link href="/account/orders" className="hover:text-[#FAF7F2] transition-colors">
                {t('account.orders')}
              </Link>
            </li>
            <li>
              <Link href="/account/wishlist" className="hover:text-[#FAF7F2] transition-colors">
                {t('account.wishlist')}
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-[#FAF7F2] transition-colors">
                {t('cart.title')}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold tracking-[0.18em] text-[#C2A061] uppercase">
            {t('home.footerGovernance')}
          </h3>
          <ul className="space-y-2 text-sm text-[#BDB4A7]">
            <li>
              <Link href="/account/become-seller" className="hover:text-[#FAF7F2] transition-colors">
                {t('nav.becomeSeller')}
              </Link>
            </li>
            <li>
              <Link href="/seller" className="hover:text-[#FAF7F2] transition-colors">
                {t('nav.sellerDashboard')}
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-[#FAF7F2] transition-colors">
                {t('nav.adminDashboard')}
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-[#FAF7F2] transition-colors">
                {t('nav.signIn')}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#4E3125]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-[#8E8579] sm:flex-row sm:px-6 lg:px-8">
          <p>© 2026 SCENTORA Cambodia. {t('home.footerRights')}</p>
          <p>1 USD ≈ {(settings?.usdToKhrRate ?? 4100).toLocaleString()} KHR · EN / ខ្មែរ</p>
        </div>
      </div>
    </footer>
  );
}
