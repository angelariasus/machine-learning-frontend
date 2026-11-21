import type { Metadata } from 'next';
import { AtipicosView } from '@/components/atipicos/AtipicosView';

export const metadata: Metadata = { title: 'Meses atípicos' };

export default function Page() {
  return <AtipicosView />;
}
