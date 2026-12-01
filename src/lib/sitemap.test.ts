import { describe, expect, it } from 'vitest';
import { buildSitemapEntries } from './sitemap';
import { SITE_URL } from '@/config/platform';

describe('buildSitemapEntries', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  it('includes the marketing homepage and legacy catalogue', () => {
    const entries = buildSitemapEntries([], now);
    expect(entries.map((entry) => entry.url)).toEqual([
      `${SITE_URL}/`,
      `${SITE_URL}/catalogo`,
    ]);
  });

  it('adds one entry per active store slug', () => {
    const entries = buildSitemapEntries(['loja-azul', 'loja-verde'], now);
    expect(entries.map((entry) => entry.url)).toContain(`${SITE_URL}/loja/loja-azul`);
    expect(entries.map((entry) => entry.url)).toContain(`${SITE_URL}/loja/loja-verde`);
    expect(entries).toHaveLength(4);
  });

  it('does not emit duplicate URLs', () => {
    const entries = buildSitemapEntries(['loja-azul', 'loja-azul'], now);
    expect(new Set(entries.map((entry) => entry.url)).size).toBe(entries.length);
  });
});
