import type { Metadata } from 'next';
import ResetPasswordPage from '@/views/auth/ResetPasswordPage';

export const metadata: Metadata = {
  title: 'Definir nova senha',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ResetPasswordPage />;
}
