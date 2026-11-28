import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import type { ReactNode } from 'react';
import { I18nProvider } from '@/i18n';
import { TooltipProvider } from '@/components/ui/overlays';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <TooltipProvider delayDuration={250}>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              classNames: {
                toast: '!rounded-tight !border-line-strong !bg-paper !text-ink',
                title: '!text-sm !font-semibold',
                description: '!text-caption !text-muted',
              },
            }}
          />
        </TooltipProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
