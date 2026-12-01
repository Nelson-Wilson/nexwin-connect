import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/config/platform';

/** Pure sitemap builder so the URL rules can be unit-tested without Supabase. */
export function buildSitemapEntries(
  storeSlugs: string[],
  lastModified: Date = new Date()
): MetadataRoute.Sitemap {
  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${SITE_URL}/catalogo`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];

  const uniqueSlugs = [...new Set(storeSlugs.filter((slug) => slug.trim().length > 0))];
  const storeEntries: MetadataRoute.Sitemap = uniqueSlugs.map((slug) => ({
    url: `${SITE_URL}/loja/${slug}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const seen = new Set<string>();
  return [...staticEntries, ...storeEntries].filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}
