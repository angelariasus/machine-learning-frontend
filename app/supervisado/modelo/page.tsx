import type { Metadata } from 'next';
import { AdoptadoView } from '@/components/modelos/Supervisado';

export const metadata: Metadata = { title: 'Modelo adoptado' };

export default function Page() {
  return <AdoptadoView />;
}
