'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  mode: 'editorial' | 'bottle';
  image: string;
  imageAlt: string;
  accentBg: string;
}

export function HeroSlider() {
  const t = useTranslations();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const slides: HeroSlide[] = [
    {
      id: 'slide-atelier',
      eyebrow: t('home.heroEyebrow'),
      title: t('home.heroTitle'),
      subtitle: t('home.heroSubtitle'),
      ctaLabel: t('home.exploreCatalog'),
      ctaHref: '/catalog',
      secondaryCtaLabel: t('home.becomeVendorCta'),
      secondaryCtaHref: '/account/become-seller',
      mode: 'editorial',
      image: '/images/banners/hero.jpg',
      imageAlt: 'Scentora Luxury Perfume Collection',
      accentBg: 'from-[#2F1C15] via-[#2F1C15]/85 to-[#2F1C15]/30',
    },
    {
      id: 'slide-ombre-nomade',
      eyebrow: t('home.slide2Eyebrow'),
      title: t('home.slide2Title'),
      subtitle: t('home.slide2Subtitle'),
      ctaLabel: t('home.slide2Cta'),
      ctaHref: '/products/lv-ombre-nomade',
      secondaryCtaLabel: t('home.exploreCatalog'),
      secondaryCtaHref: '/catalog?category=cat-oud',
      mode: 'bottle',
      image: '/images/perfumes/lv-ombre-nomade-front.jpg',
      imageAlt: 'Louis Vuitton Ombre Nomade',
      accentBg: 'from-[#2F1C15] via-[#3B241B] to-[#523428]',
    },
    {
      id: 'slide-imagination',
      eyebrow: t('home.slide3Eyebrow'),
      title: t('home.slide3Title'),
      subtitle: t('home.slide3Subtitle'),
      ctaLabel: t('home.slide3Cta'),
      ctaHref: '/products/lv-imagination',
      secondaryCtaLabel: t('home.exploreCatalog'),
      secondaryCtaHref: '/catalog?category=cat-citrus',
      mode: 'bottle',
      image: '/images/perfumes/lv-imagination.jpg',
      imageAlt: 'Louis Vuitton Imagination',
      accentBg: 'from-[#2F1C15] via-[#3B241B] to-[#4E3125]',
    },
    {
      id: 'slide-attrape-reves',
      eyebrow: t('home.slide4Eyebrow'),
      title: t('home.slide4Title'),
      subtitle: t('home.slide4Subtitle'),
      ctaLabel: t('home.slide4Cta'),
      ctaHref: '/products/lv-attrape-reves',
      secondaryCtaLabel: t('home.exploreCatalog'),
      secondaryCtaHref: '/catalog?category=cat-rose',
      mode: 'bottle',
      image: '/images/perfumes/lv-attrape-reves.webp',
      imageAlt: 'Louis Vuitton Attrape-Rêves',
      accentBg: 'from-[#2F1C15] via-[#3B241B] to-[#523428]',
    },
  ];

  const slideCount = slides.length;

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPaused, slideCount]);

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % slideCount);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = touchStartX.current - endX;
    touchStartX.current = null;
    if (Math.abs(delta) < 45) return;
    if (delta > 0) goNext();
    else goPrev();
  };

  return (
    <section
      aria-label="Featured fragrance highlights"
      className="mx-auto w-full max-w-7xl px-4 pt-4 pb-6 sm:px-6 sm:pt-6 lg:px-8"
    >
      <div
        className="group relative overflow-hidden rounded-2xl border border-border/80 bg-[#2F1C15] text-[#FAF7F2] shadow-md"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Slides Track */}
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              className={cn(
                'relative w-full shrink-0 overflow-hidden bg-gradient-to-r',
                slide.accentBg
              )}
            >
              {slide.mode === 'editorial' ? (
                <>
                  <div className="absolute inset-0">
                    <Image
                      src={slide.image}
                      alt={slide.imageAlt}
                      fill
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      className="object-cover object-center opacity-50"
                      sizes="(max-width: 1280px) 100vw, 1280px"
                    />
                    <div
                      className={cn(
                        'absolute inset-0 bg-gradient-to-r',
                        slide.accentBg
                      )}
                    />
                  </div>
                  <div className="relative flex min-h-[300px] items-center px-6 py-10 pb-14 sm:min-h-[340px] sm:px-10 md:px-14 lg:min-h-[380px]">
                    <div className="max-w-xl space-y-4">
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C2A061]/40 bg-black/35 px-3 py-1 text-[10px] tracking-[0.2em] text-[#E6C992] uppercase backdrop-blur-xs sm:text-[11px]">
                        <Sparkles className="size-3 text-[#C2A061]" />
                        <span className="truncate">{slide.eyebrow}</span>
                      </div>

                      <h1 className="font-display text-2xl font-medium leading-[1.12] tracking-tight text-[#FAF7F2] sm:text-4xl lg:text-[42px]">
                        {slide.title}
                      </h1>

                      <p className="line-clamp-2 max-w-lg text-xs leading-relaxed text-[#DDD4C6] sm:line-clamp-3 sm:text-sm lg:text-base">
                        {slide.subtitle}
                      </p>

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <Button
                          size="sm"
                          className="h-9 bg-[#C2A061] px-4 text-xs font-semibold text-[#3B241B] hover:bg-[#D2B275] sm:h-10 sm:px-5 sm:text-sm"
                          render={<Link href={slide.ctaHref} />}
                        >
                          {slide.ctaLabel}
                          <ArrowRight className="size-3.5 sm:size-4" />
                        </Button>
                        {slide.secondaryCtaLabel && slide.secondaryCtaHref && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-9 border-white/25 bg-white/8 px-4 text-xs text-[#FAF7F2] backdrop-blur-xs hover:bg-white/15 hover:text-white sm:h-10 sm:px-5 sm:text-sm"
                            render={<Link href={slide.secondaryCtaHref} />}
                          >
                            {slide.secondaryCtaLabel}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="luxury-grain relative grid min-h-[300px] grid-cols-1 items-center gap-6 px-6 py-8 pb-14 sm:min-h-[340px] sm:grid-cols-12 sm:px-10 md:px-14 lg:min-h-[380px]">
                  <div className="space-y-3.5 sm:col-span-7 lg:col-span-7">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C2A061]/40 bg-[#2F1C15]/70 px-3 py-1 text-[10px] tracking-[0.2em] text-[#E6C992] uppercase sm:text-[11px]">
                      <Sparkles className="size-3 text-[#C2A061]" />
                      <span>{slide.eyebrow}</span>
                    </div>

                    <h2 className="font-display text-2xl font-medium leading-[1.12] tracking-tight text-[#FAF7F2] sm:text-4xl lg:text-[42px]">
                      {slide.title}
                    </h2>

                    <p className="line-clamp-2 max-w-lg text-xs leading-relaxed text-[#DDD4C6] sm:line-clamp-3 sm:text-sm lg:text-base">
                      {slide.subtitle}
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <Button
                        size="sm"
                        className="h-9 bg-[#C2A061] px-4 text-xs font-semibold text-[#3B241B] hover:bg-[#D2B275] sm:h-10 sm:px-5 sm:text-sm"
                        render={<Link href={slide.ctaHref} />}
                      >
                        {slide.ctaLabel}
                        <ArrowRight className="size-3.5 sm:size-4" />
                      </Button>
                      {slide.secondaryCtaLabel && slide.secondaryCtaHref && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-9 border-white/25 bg-white/8 px-4 text-xs text-[#FAF7F2] hover:bg-white/15 hover:text-white sm:h-10 sm:px-5 sm:text-sm"
                          render={<Link href={slide.secondaryCtaHref} />}
                        >
                          {slide.secondaryCtaLabel}
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Crisp White Studio LV Bottle Pedestal */}
                  <div className="flex justify-center sm:col-span-5 sm:justify-end lg:col-span-5">
                    <Link
                      href={slide.ctaHref}
                      className="relative h-40 w-40 overflow-hidden rounded-2xl border border-[#C2A061]/40 bg-white p-3 shadow-xl transition-transform duration-500 hover:scale-[1.03] sm:h-56 sm:w-56 lg:h-64 lg:w-64"
                    >
                      <Image
                        src={slide.image}
                        alt={slide.imageAlt}
                        fill
                        className="object-contain p-3 sm:p-4"
                        sizes="(max-width: 640px) 160px, 256px"
                      />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Prev / Next Navigation Controls */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous slide"
          className="absolute top-1/2 left-3 z-10 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#2F1C15]/75 text-[#FAF7F2] backdrop-blur-sm transition-all hover:border-[#C2A061] hover:bg-[#3B241B] cursor-pointer sm:flex"
        >
          <ChevronLeft className="size-4.5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next slide"
          className="absolute top-1/2 right-3 z-10 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#2F1C15]/75 text-[#FAF7F2] backdrop-blur-sm transition-all hover:border-[#C2A061] hover:bg-[#3B241B] cursor-pointer sm:flex"
        >
          <ChevronRight className="size-4.5" />
        </button>

        {/* Bottom Indicator Dots */}
        <div
          className="absolute inset-x-0 bottom-3.5 z-10 flex items-center justify-center gap-2"
          role="tablist"
          aria-label="Hero slides"
        >
          {slides.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Slide ${idx + 1}: ${slide.title}`}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300 cursor-pointer',
                  active ? 'w-7 bg-[#C2A061]' : 'w-2 bg-white/35 hover:bg-white/60'
                )}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
