import type { Metadata } from 'next';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { BusinessProvider } from '@/contexts/BusinessContext';
import OnboardingWizard from '@/views/onboarding/OnboardingWizard';

export const metadata: Metadata = {
  title: 'Configurar loja',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <ProtectedRoute>
      <BusinessProvider>
        <OnboardingWizard />
      </BusinessProvider>
    </ProtectedRoute>
  );
}
