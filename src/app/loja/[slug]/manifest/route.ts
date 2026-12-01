import { NextResponse } from 'next/server';
import { getPublicBusiness } from '@/lib/supabase/server';
import { PLATFORM_NAME } from '@/config/platform';

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const { slug } = await params;
  const business = await getPublicBusiness(slug);

  if (!business || business.status !== 'active') {
    return new NextResponse('Loja não encontrada.', { status: 404 });
  }

  const manifest = {
    name: business.name,
    short_name: business.name.slice(0, 20),
    description:
      business.description || `Loja online de ${business.name}. Peça pelo WhatsApp.`,
    start_url: `/loja/${slug}`,
    scope: `/loja/${slug}`,
    display: 'standalone',
    background_color: '#0F172A',
    theme_color: business.primaryColor || '#2563EB',
    lang: 'pt-MZ',
    icons: business.logo
      ? [
          { src: business.logo, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: business.logo, sizes: '512x512', type: 'image/png', purpose: 'any' },
        ]
      : [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        ],
  };

  return new NextResponse(JSON.stringify(manifest), {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      'X-Manifest-Owner': PLATFORM_NAME,
    },
  });
}
