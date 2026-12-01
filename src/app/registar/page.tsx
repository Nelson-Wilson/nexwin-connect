import type { Metadata } from 'next';
import SignupPage from '@/views/auth/SignupPage';

export const metadata: Metadata = {
  title: 'Criar conta',
  description: 'Crie a sua loja online gratuitamente e comece a vender pelo WhatsApp.',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <SignupPage />;
}
