import { cache } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { fromRow, fromRows } from '@/supabase/caseMapping';
import { TABLES } from '@/supabase/tables';
import type { Business } from '@/models/business.model';
import type { StoreCategory } from '@/models/category.model';
import type { StoreProduct } from '@/models/product.model';
import type {
  StoreBanner,
  StorePromotion,
  StoreTestimonial,
} from '@/models/marketing.model';

export interface PublicStoreData {
  business: Business;
  products: StoreProduct[];
  categories: StoreCategory[];
  banners: StoreBanner[];
  testimonials: StoreTestimonial[];
  promotions: StorePromotion[];
}

function createServerClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function assertResult<T>(result: { data: T | null; error: { message: string } | null }, context: string): T {
  if (result.error) {
    throw new Error(`Falha ao carregar ${context}: ${result.error.message}`);
  }
  return result.data as T;
}

/** Public business lookup by slug, deduplicated per request. */
export const getPublicBusiness = cache(async (slug: string): Promise<Business | null> => {
  const supabase = createServerClient();
  if (!supabase) return null;

  const result = await supabase
    .from(TABLES.BUSINESSES)
    .select('*')
    .eq('slug', slug)
    .eq('status', 'active')
    .is('deleted_at', null)
    .maybeSingle();

  return fromRow<Business>(assertResult(result, 'a loja'));
});

/** Full public store payload, rendered on the server for SEO and first paint. */
export const getPublicStore = cache(async (slug: string): Promise<PublicStoreData | null> => {
  const business = await getPublicBusiness(slug);
  if (!business || business.status !== 'active') return null;

  const supabase = createServerClient();
  if (!supabase) return null;

  const businessId = business.id;
  const [productsResult, categoriesResult, bannersResult, testimonialsResult, promotionsResult] =
    await Promise.all([
      supabase
        .from(TABLES.PRODUCTS)
        .select('*')
        .eq('business_id', businessId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false }),
      supabase
        .from(TABLES.CATEGORIES)
        .select('*')
        .eq('business_id', businessId)
        .is('deleted_at', null)
        .order('order'),
      supabase
        .from(TABLES.BANNERS)
        .select('*')
        .eq('business_id', businessId)
        .is('deleted_at', null)
        .order('order'),
      supabase
        .from(TABLES.TESTIMONIALS)
        .select('*')
        .eq('business_id', businessId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false }),
      supabase
        .from(TABLES.PROMOTIONS)
        .select('*')
        .eq('business_id', businessId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false }),
    ]);

  return {
    business,
    products: fromRows<StoreProduct>(assertResult(productsResult, 'os produtos')),
    categories: fromRows<StoreCategory>(assertResult(categoriesResult, 'as categorias')),
    banners: fromRows<StoreBanner>(assertResult(bannersResult, 'os banners')),
    testimonials: fromRows<StoreTestimonial>(assertResult(testimonialsResult, 'os depoimentos')),
    promotions: fromRows<StorePromotion>(assertResult(promotionsResult, 'as promoções')),
  };
});

/** Slugs of active stores for the sitemap. */
export const getActiveBusinessSlugs = cache(async (): Promise<string[]> => {
  const supabase = createServerClient();
  if (!supabase) return [];

  const result = await supabase
    .from(TABLES.BUSINESSES)
    .select('slug')
    .eq('status', 'active')
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  if (result.error) {
    console.error('Falha ao carregar slugs para o sitemap:', result.error.message);
    return [];
  }

  return (result.data ?? [])
    .map((row) => row.slug as string | null)
    .filter((slug): slug is string => Boolean(slug));
});
