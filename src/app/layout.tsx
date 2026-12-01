import type { Metadata, Viewport } from 'next';
import {
  JetBrains_Mono,
  Playfair_Display,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';
import { Providers } from './providers';
import { PLATFORM_NAME, PLATFORM_TAGLINE, SITE_URL } from '@/config/platform';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
  preload: false,
});

const description =
  'Crie a sua loja online gratuitamente, personalize-a e venda pelo WhatsApp. A plataforma NexWin Connect ajuda pequenos e médios negócios de Moçambique a crescerem digitalmente, sem programação.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${PLATFORM_NAME} — ${PLATFORM_TAGLINE}`,
    template: `%s | ${PLATFORM_NAME}`,
  },
  description,
  keywords: [
    'criar loja online',
    'loja online moçambique',
    'vender pelo whatsapp',
    'plataforma e-commerce moçambique',
    'catálogo digital',
    'nexwin connect',
    'criar site sem programar',
  ],
  authors: [{ name: PLATFORM_NAME }],
  creator: PLATFORM_NAME,
  publisher: PLATFORM_NAME,
  openGraph: {
    type: 'website',
    locale: 'pt_MZ',
    url: SITE_URL,
    siteName: PLATFORM_NAME,
    title: `${PLATFORM_NAME} — ${PLATFORM_TAGLINE}`,
    description,
    images: [{ url: '/icons/icon-512.png', width: 512, height: 512, alt: PLATFORM_NAME }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${PLATFORM_NAME} — ${PLATFORM_TAGLINE}`,
    description,
    images: ['/icons/icon-512.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
  manifest: '/manifest.webmanifest',
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2563EB',
  colorScheme: 'light',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt"
      className={`${plusJakarta.variable} ${playfair.variable} ${jetbrains.variable}`}
    >
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
