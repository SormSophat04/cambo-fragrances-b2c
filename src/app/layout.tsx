import type { Metadata } from 'next';
import { Fira_Sans, Koh_Santepheap } from 'next/font/google';
import { AppProviders } from '@/components/providers/app-providers';
import './globals.css';

const firaSans = Fira_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-fira-sans',
  display: 'swap',
});

const kohSantepheap = Koh_Santepheap({
  subsets: ['khmer'],
  weight: ['300', '400', '700', '900'],
  variable: '--font-khmer',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SCENTORA — Cambodia Luxury Fragrance Marketplace',
  description:
    'Multi-vendor luxury perfume marketplace curated for Cambodia. Explore authentic extraits, artisanal Khmer oud, and vetted fragrance houses.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${firaSans.variable} ${kohSantepheap.variable} h-full`}
      suppressHydrationWarning
    >
      <body
        className="min-h-full flex flex-col bg-background text-foreground"
        suppressHydrationWarning
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
