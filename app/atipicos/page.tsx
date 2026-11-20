import type { Metadata } from 'next';
import { AtipicosView } from '@/components/atipicos/AtipicosView';

export const metadata: Metadata = { title: 'Atípicos (DBSCAN)' };

export default function Page() {
  return <AtipicosView />;
}
