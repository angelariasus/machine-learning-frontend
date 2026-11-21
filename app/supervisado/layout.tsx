import type { ReactNode } from 'react';
import { Secciones } from '@/components/layout/Secciones';

export default function Layout({ children }: { children: ReactNode }) {
  return <Secciones base="/supervisado">{children}</Secciones>;
}
