'use client';

import { startTransition, useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { messagesByLocale } from '@/i18n/messages';
import { useAppStore } from '@/stores/use-app-store';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  const storeLocale = useAppStore((s) => s.locale);
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const activeLocale = hasHydrated ? storeLocale : 'en';

  // Defer persisted localStorage rehydration into a post-hydration macrotask
  // so streamed Suspense boundaries always finish hydrating against the SSR locale first.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      startTransition(() => {
        void useAppStore.persist.rehydrate();
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = activeLocale;
    }
  }, [activeLocale]);

  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider
        locale={activeLocale}
        messages={messagesByLocale[activeLocale]}
        timeZone="Asia/Phnom_Penh"
      >
        <TooltipProvider>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              classNames: {
                toast:
                  'bg-[#3B241B] text-[#FAF7F2] border border-[#C2A061]/30 shadow-xl rounded-lg',
                description: 'text-[#D8CFC2]',
                actionButton: 'bg-[#C2A061] text-[#3B241B]',
              },
            }}
          />
        </TooltipProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
