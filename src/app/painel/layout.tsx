import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { BusinessProvider } from '@/contexts/BusinessContext';
import DashboardLayout from '@/views/dashboard/DashboardLayout';

export const metadata: Metadata = {
  title: 'Painel',
  robots: { index: false, follow: false },
};

export default function PainelLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <BusinessProvider>
        <DashboardLayout>{children}</DashboardLayout>
      </BusinessProvider>
    </ProtectedRoute>
  );
}
