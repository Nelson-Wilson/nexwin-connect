/**
 * Marketing-related entities belonging to a business (tenant): banners,
 * testimonials and promotions. Each collection is scoped by `businessId`.
 *
 * Supabase tables: `banners`, `testimonials`, `promotions`.
 */

export interface StoreBanner {
  id: string;
  businessId: string;
  title: string;
  subtitle?: string | null;
  image: string;
  link?: string | null;
  active: boolean;
  order: number;
  createdAt: string;
}

export interface StoreTestimonial {
  id: string;
  businessId: string;
  name: string;
  role?: string | null;
  comment: string;
  rating: number;
  photo?: string | null;
  createdAt: string;
}

export interface StorePromotion {
  id: string;
  businessId: string;
  title: string;
  discount: string;
  description: string;
  bannerImage: string;
  code?: string | null;
  active: boolean;
  createdAt: string;
}

export type NewStoreBanner = Omit<StoreBanner, 'id' | 'createdAt'>;
export type NewStoreTestimonial = Omit<StoreTestimonial, 'id' | 'createdAt'>;
export type NewStorePromotion = Omit<StorePromotion, 'id' | 'createdAt'>;
