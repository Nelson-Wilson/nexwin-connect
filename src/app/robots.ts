import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/config/platform';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/painel',
          '/login',
          '/registar',
          '/onboarding',
          '/recuperar-senha',
          '/redefinir-senha',
          '/api/',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
