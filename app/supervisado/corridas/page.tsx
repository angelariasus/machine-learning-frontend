import type { Metadata } from 'next';
import { CorridasView } from '@/components/modelos/Supervisado';

export const metadata: Metadata = { title: 'Corridas y validación' };

export default function Page() {
  return <CorridasView />;
}
