import type { Metadata } from 'next';
import { ModelosView } from '@/components/modelos/ModelosView';

export const metadata: Metadata = { title: 'Modelos' };

export default function Page() {
  return <ModelosView />;
}
