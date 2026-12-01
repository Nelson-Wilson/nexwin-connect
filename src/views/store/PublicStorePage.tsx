'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PublicStoreData } from '@/lib/supabase/server';
import type { StoreProduct } from '@/models/product.model';
import { THEME_COLORS } from '@/models/business.model';

import { StoreContext, type StoreContextValue } from './context/StoreContext';
import StoreHeader from './components/StoreHeader';
import StoreHero from './components/StoreHero';
import StoreBanners from './components/StoreBanners';
import StoreCategories from './components/StoreCategories';
import StoreCatalogue from './components/StoreCatalogue';
import StoreFeatured from './components/StoreFeatured';
import StorePromotions from './components/StorePromotions';
import StoreTestimonials from './components/StoreTestimonials';
import StoreContact from './components/StoreContact';
import StoreFooter from './components/StoreFooter';
import StoreProductModal from './components/StoreProductModal';
import StoreWhatsAppFab from './components/StoreWhatsAppFab';
import StoreOwnerReturnBar from './components/StoreOwnerReturnBar';

export default function PublicStorePage({ store }: { store: PublicStoreData }) {
  const { business, products, categories, banners, testimonials, promotions } = store;
  const accent = business.primaryColor ?? THEME_COLORS[business.theme].primary;

  const [selectedCategory, setSelectedCategory] = useState('todos');
  const [searchText, setSearchText] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);

  // Deep link support: ?prod=ID opens the product modal directly.
  useEffect(() => {
    const prodId = new URLSearchParams(window.location.search).get('prod');
    if (!prodId) return;
    const match = products.find((product) => product.id === prodId);
    if (match) setSelectedProduct(match);
  }, [products]);

  const openProduct = useCallback((product: StoreProduct) => {
    setSelectedProduct(product);
    const url = new URL(window.location.href);
    url.searchParams.set('prod', product.id);
    window.history.replaceState({}, '', url.toString());
  }, []);

  const closeProduct = useCallback(() => {
    setSelectedProduct(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('prod');
    window.history.replaceState({}, '', url.toString());
  }, []);

  const whatsappLink = useCallback(
    (message: string): string | null => {
      if (!business.whatsapp) return null;
      const digits = business.whatsapp.replace(/\D/g, '');
      if (!digits) return null;
      return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
    },
    [business.whatsapp]
  );

  const storeValue: StoreContextValue = useMemo(() => {
    const accentSoft = business.secondaryColor ?? THEME_COLORS[business.theme].secondary;
    return {
      business,
      accent,
      accentSoft,
      products,
      categories,
      banners,
      testimonials,
      promotions,
      whatsappLink,
      openProduct,
    };
  }, [business, accent, products, categories, banners, testimonials, promotions, whatsappLink, openProduct]);

  const handleExplore = () => document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <StoreContext.Provider value={storeValue}>
      <div className="bg-slate-50 min-h-screen text-slate-800 font-sans selection:bg-blue-600 selection:text-white">
        <StoreOwnerReturnBar businessId={business.id} />
        <StoreHeader
          searchValue={searchText}
          onSearchChange={setSearchText}
          activeCategory={selectedCategory}
          onCategorySelect={setSelectedCategory}
        />

        <StoreHero onExploreClick={handleExplore} />
        <StoreCategories onCategorySelect={setSelectedCategory} />
        <StoreBanners />
        <StoreCatalogue
          selectedCategory={selectedCategory}
          onCategorySelect={setSelectedCategory}
          searchText={searchText}
        />
        <StoreFeatured />
        <StorePromotions />
        <StoreTestimonials />
        <StoreContact />

        <StoreFooter />
        {selectedProduct && (
          <StoreProductModal product={selectedProduct} onClose={closeProduct} />
        )}
        <StoreWhatsAppFab />
      </div>
    </StoreContext.Provider>
  );
}
