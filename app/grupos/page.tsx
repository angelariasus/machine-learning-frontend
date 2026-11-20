import type { Metadata } from 'next';
import { GruposView } from '@/components/grupos/GruposView';

export const metadata: Metadata = { title: 'Grupos (k-means)' };

export default function Page() {
  return <GruposView />;
}
