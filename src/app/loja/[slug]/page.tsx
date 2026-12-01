import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PublicStorePage from '@/views/store/PublicStorePage';
import { getPublicBusiness, getPublicStore } from '@/lib/supabase/server';
import { PLATFORM_NAME, SITE_URL, storePath, storeUrl } from '@/config/platform';

export const revalidate = 60;

type StorePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: StorePageProps): Promise<Metadata> {
  const { slug } = await params;
  const business = await getPublicBusiness(slug);

  if (!business || business.status !== 'active') {
    return {
      title: 'Loja não encontrada',
      robots: { index: false, follow: false },
    };
  }

  const description =
    business.description?.trim() ||
    `Visite ${business.name} e faça a sua encomenda directamente pelo WhatsApp.`;
  const image = business.banner || business.logo;

  return {
    title: business.name,
    description,
    alternates: { canonical: storePath(slug) },
    manifest: `${storePath(slug)}/manifest`,
    openGraph: {
      type: 'website',
      locale: 'pt_MZ',
      url: storeUrl(slug),
      siteName: PLATFORM_NAME,
      title: business.name,
      description,
      images: image ? [{ url: image, alt: business.name }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: business.name,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function StorePage({ params }: StorePageProps) {
  const { slug } = await params;
  const store = await getPublicStore(slug);

  if (!store) notFound();

  const { business } = store;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: business.name,
    description:
      business.description?.trim() ||
      `Loja online de ${business.name}. Encomendas pelo WhatsApp.`,
    url: storeUrl(slug),
    image: business.banner || business.logo || `${SITE_URL}/icons/icon-512.png`,
    telephone: business.whatsapp || undefined,
    address: business.address
      ? { '@type': 'PostalAddress', streetAddress: business.address }
      : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          // Evita que um nome/descrição com "</script>" quebre o bloco JSON-LD.
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <PublicStorePage store={store} />
    </>
  );
}
