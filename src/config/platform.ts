/**
 * Single source of truth for platform branding and public URLs.
 * Override the canonical URL with NEXT_PUBLIC_SITE_URL in production.
 */
export const PLATFORM_NAME = 'NexWin Connect';
export const PLATFORM_TAGLINE = 'Crie a sua loja online em minutos';

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const SITE_URL = (configuredSiteUrl || 'https://nexwinconnect.com').replace(
  /\/+$/,
  ''
);

export const PLATFORM_DOMAIN = SITE_URL.replace(/^https?:\/\//, '');

export function storePath(slug: string): string {
  return `/loja/${slug}`;
}

export function storeUrl(slug: string): string {
  return `${SITE_URL}${storePath(slug)}`;
}
