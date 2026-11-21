import type { Metadata } from 'next';
import { PorModeloView } from '@/components/modelos/PorModelo';

export const metadata: Metadata = { title: 'Modelo por modelo' };

export default function Page() {
  return <PorModeloView />;
}
