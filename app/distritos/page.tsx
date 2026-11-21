import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DistritosView } from '@/components/distritos/DistritosView';

export const metadata: Metadata = { title: 'Pronóstico por distrito' };

/** useSearchParams exige un límite de Suspense para la generación estática. */
export default function Page() {
  return (
    <Suspense>
      <DistritosView />
    </Suspense>
  );
}
