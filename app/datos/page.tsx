import type { Metadata } from 'next';
import { DatosView } from '@/components/datos/DatosView';

export const metadata: Metadata = { title: 'Datos y preprocesamiento' };

export default function Page() {
  return <DatosView />;
}
