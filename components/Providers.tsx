'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { useEffect, useState, type ReactNode } from 'react';
import { Toaster } from 'sonner';
import { obtenerDistritos, obtenerResumen } from '@/lib/api';

export function Providers({ children }: { children: ReactNode }) {
  // El cliente se crea una sola vez por sesión del navegador (no en cada render).
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { refetchOnWindowFocus: false } },
      }),
  );

  // Precarga: el resumen y la lista de distritos se usan en casi todas las vistas.
  useEffect(() => {
    void queryClient.prefetchQuery({
      queryKey: ['resumen'],
      queryFn: ({ signal }) => obtenerResumen(signal),
      staleTime: Infinity,
    });
    void queryClient.prefetchQuery({
      queryKey: ['distritos'],
      queryFn: ({ signal }) => obtenerDistritos(signal),
      staleTime: Infinity,
    });
  }, [queryClient]);

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
    >
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster position="bottom-right" closeButton />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
