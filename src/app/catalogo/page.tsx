import type { Metadata } from 'next';
import LegacyApp from '@/App';

export const metadata: Metadata = {
  title: 'Catálogo',
  description: 'Catálogo digital com encomendas directas pelo WhatsApp.',
  alternates: { canonical: '/catalogo' },
};

export default function CatalogoPage() {
  return <LegacyApp />;
}
