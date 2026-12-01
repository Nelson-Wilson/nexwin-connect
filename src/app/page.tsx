import type { Metadata } from 'next';
import LandingPage from '@/views/marketing/LandingPage';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return <LandingPage />;
}
