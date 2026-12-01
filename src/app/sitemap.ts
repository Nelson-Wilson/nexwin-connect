import type { MetadataRoute } from 'next';
import { getActiveBusinessSlugs } from '@/lib/supabase/server';
import { buildSitemapEntries } from '@/lib/sitemap';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getActiveBusinessSlugs().catch((error) => {
    console.error('Sitemap: falha ao carregar lojas activas.', error);
    return [];
  });

  return buildSitemapEntries(slugs);
}
