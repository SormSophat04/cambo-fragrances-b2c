'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowLeft } from 'lucide-react';
import { LocaleCurrencySwitcher } from '@/components/shared/locale-currency-switcher';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations();

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#FAF7F2] lg:grid-cols-12">
      {/* Left Luxury Editorial Panel */}
      <div className="relative hidden overflow-hidden bg-[#141312] text-[#FAF7F2] lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Image
          src="/images/perfumes/oud-noir.jpg"
          alt="Scentora Haute Parfumerie"
          fill
          loading="eager"
          sizes="(max-width: 1024px) 1px, 42vw"
          className="object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#141312]/80 via-[#141312]/50 to-[#141312]/95" />

        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="font-display text-2xl font-semibold tracking-[0.26em] text-[#FAF7F2]"
          >
            SCENTORA
          </Link>
          <span className="text-[11px] tracking-[0.2em] text-[#C2A061] uppercase">
            CAMBODIA
          </span>
        </div>

        <div className="relative z-10 space-y-4">
          <p className="text-xs tracking-[0.25em] text-[#C2A061] uppercase">
            {t('home.heroEyebrow')}
          </p>
          <h1 className="font-display text-4xl font-medium leading-tight text-[#FAF7F2]">
            {t('home.heroTitle')}
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-[#D8CFC2]">
            {t('home.heroSubtitle')}
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-6 text-xs text-[#BEB5A8]">
          <span>Phnom Penh · Siem Reap · Kampot</span>
          <span>EN / ខ្មែរ · USD / KHR</span>
        </div>
      </div>

      {/* Right Interactive Auth Content */}
      <div className="flex flex-col lg:col-span-7">
        <div className="flex items-center justify-between border-b border-border/70 px-6 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            {t('nav.backToStorefront')}
          </Link>
          <LocaleCurrencySwitcher compact />
        </div>
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-6 py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
