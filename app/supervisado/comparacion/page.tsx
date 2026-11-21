import type { Metadata } from 'next';
import { ComparacionView } from '@/components/modelos/Supervisado';

export const metadata: Metadata = { title: 'Comparación de modelos' };

export default function Page() {
  return <ComparacionView />;
}
