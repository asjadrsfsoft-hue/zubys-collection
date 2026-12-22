import { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, ShoppingBag } from 'lucide-react';
import SEO from '../../components/common/SEO';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import ProductCard from '../../components/products/ProductCard';
import ProductFilters from '../../components/products/ProductFilters';
import { ProductGridSkeleton } from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import { useStore } from '../../contexts/StoreContext';
import { api } from '../../services/api';

function filterPreloadedCatalog(allProducts, categories, filters) {
  if (!Array.isArray(allProducts) || allProducts.length === 0) return [];
  // Only use instant preview when no advanced search/price/size/brand query is active
  if (filters.q || filters.size || filters.minPrice || filters.maxPrice || filters.inStock || filters.page > 1) {
    return [];
  }
  let list = allProducts;
  if (filters.category) {
    const slug = filters.category;
    const matched = (categories || []).find((c) => c.slug === slug);
    const ids = new Set();
    if (matched) {
      ids.add(matched.id);
      (matched.children || []).forEach((ch) => ids.add(ch.id));
    }
    list = list.filter(
      (p) => p.category?.slug === slug || p.subcategory?.slug === slug || ids.has(p.categoryId) || ids.has(p.subcategoryId)
    );
  }
  if (filters.subcategory) {
    list = list.filter((p) => p.subcategory?.slug === filters.subcategory || p.category?.slug === filters.subcategory);
  }
  if (filters.brand) {
    list = list.filter((p) => p.brand?.slug === filters.brand);
  }
  if (filters.onSale === 'true') {
    list = list.filter((p) => (p.discountPercent || 0) > 0);
  }
  if (filters.newArrival === 'true') {
    list = list.filter((p) => p.isNewArrival);
  }
  return list.slice(0, 12);
}

export default function CatalogPage({
  title = 'Shop All',
  subtitle = "Explore Zuby's Collection complete curated catalog.",
  presetFilters = {},
  breadcrumbs = [{ label: 'Shop' }],
  hideCategory = false,
  isSearchPage = false,
}) {
  const { catalogProducts, categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = isSearchPage ? (searchParams.get('q') || '') : '';
  const presetKey = `${presetFilters.category || ''}|${presetFilters.subcategory || ''}|${presetFilters.brand || ''}|${presetFilters.onSale || ''}|${presetFilters.newArrival || ''}|${urlQuery}`;

  const [filters, setFilters] = useState(() => ({
    category: presetFilters.category || '',
    subcategory: presetFilters.subcategory || '',
    brand: presetFilters.brand || '',
    size: '',
    minPrice: '',
    maxPrice: '',
    onSale: presetFilters.onSale || '',
    newArrival: presetFilters.newArrival || '',
    inStock: '',
    sort: 'newest',
    q: urlQuery,
    page: 1,
  }));

  const [products, setProducts] = useState(() =>
    filterPreloadedCatalog(catalogProducts, categories, {
      category: presetFilters.category || '',
      subcategory: presetFilters.subcategory || '',
      brand: presetFilters.brand || '',
      onSale: presetFilters.onSale || '',
      newArrival: presetFilters.newArrival || '',
      q: urlQuery,
      page: 1,
    })
  );
  const [pagination, setPagination] = useState(() => ({
    total: products.length,
    page: 1,
    totalPages: 1,
  }));
  const [loading, setLoading] = useState(() => products.length === 0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const prevPresetKeyRef = useRef(presetKey);

  // Sync preset filters ONLY when switching routes or search query actually changes
  useEffect(() => {
    if (prevPresetKeyRef.current === presetKey) return;
    prevPresetKeyRef.current = presetKey;
    const nextFilters = {
      category: presetFilters.category || '',
      subcategory: presetFilters.subcategory || '',
      brand: presetFilters.brand || '',
      size: '',
      minPrice: '',
      maxPrice: '',
      onSale: presetFilters.onSale || '',
      newArrival: presetFilters.newArrival || '',
      inStock: '',
      sort: 'newest',
      q: urlQuery,
      page: 1,
    };
    setFilters(nextFilters);
    const instant = filterPreloadedCatalog(catalogProducts, categories, nextFilters);
    if (instant.length > 0) {
      setProducts(instant);
      setPagination({ total: instant.length, page: 1, totalPages: 1 });
      setLoading(false);
    }
  }, [presetKey, presetFilters.category, presetFilters.subcategory, presetFilters.brand, presetFilters.onSale, presetFilters.newArrival, urlQuery, catalogProducts, categories]);

  const fetchProducts = useCallback(async () => {
    const instant = filterPreloadedCatalog(catalogProducts, categories, filters);
    if (instant.length > 0 && filters.sort === 'newest') {
      setProducts(instant);
      setPagination((prev) => (prev.total > instant.length ? prev : { total: instant.length, page: 1, totalPages: 1 }));
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const params = new URLSearchParams();
      if (filters.q) params.set('q', filters.q);
      if (filters.category) params.set('category', filters.category);
      if (filters.subcategory) params.set('subcategory', filters.subcategory);
      if (filters.brand) params.set('brand', filters.brand);
      if (filters.size) params.set('size', filters.size);
      if (filters.minPrice) params.set('minPrice', filters.minPrice);
      if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
      if (filters.onSale) params.set('onSale', filters.onSale);
      if (filters.newArrival) params.set('newArrival', filters.newArrival);
      if (filters.inStock) params.set('inStock', filters.inStock);
      params.set('sort', filters.sort || 'newest');
      params.set('page', String(filters.page || 1));
      params.set('limit', '12');

      const data = await api.get(`/products?${params.toString()}`);
      setProducts(data.products || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      console.error('Catalog load error:', err);
    } finally {
      setLoading(false);
    }
  }, [filters, catalogProducts, categories]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const resetFilters = () => {
    setFilters({
      category: presetFilters.category || '',
      subcategory: presetFilters.subcategory || '',
      brand: presetFilters.brand || '',
      size: '',
      minPrice: '',
      maxPrice: '',
      onSale: presetFilters.onSale || '',
      newArrival: presetFilters.newArrival || '',
      inStock: '',
      sort: 'newest',
      q: isSearchPage ? (searchParams.get('q') || '') : '',
      page: 1,
    });
  };

  const pageHeading = isSearchPage
    ? filters.q
      ? `Search Results for "${filters.q}"`
      : 'Search Collection'
    : title;

  return (
    <>
      <SEO title={pageHeading} description={subtitle} />

      {/* Editorial Collection Header */}
      <div className="bg-white border-b border-softgray">
        <div className="container-luxury py-8 sm:py-11">
          <Breadcrumbs items={breadcrumbs} />
          <div className="mt-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-charcoal">
                {pageHeading}
              </h1>
              <p className="text-sm text-neutral-500 mt-1.5 max-w-2xl">{subtitle}</p>
            </div>
            {isSearchPage && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = e.currentTarget.elements.q.value.trim();
                  setSearchParams(val ? { q: val } : {});
                }}
                className="flex w-full md:w-80"
              >
                <input
                  name="q"
                  defaultValue={filters.q}
                  placeholder="Search products, fabrics, SKU..."
                  className="input-luxury py-2.5 text-sm"
                />
                <button type="submit" className="btn-primary py-2.5 px-5 shrink-0">
                  Go
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container-luxury py-8 sm:py-10">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-softgray">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 border border-softgray bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-charcoal"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
            </button>
            <p className="text-xs sm:text-sm text-neutral-500">
              Showing <strong className="text-charcoal">{products.length}</strong> of{' '}
              <strong className="text-charcoal">{pagination.total}</strong> pieces
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor="sort-select" className="text-xs uppercase tracking-wider text-neutral-500 hidden sm:inline">
              Sort By:
            </label>
            <select
              id="sort-select"
              value={filters.sort}
              onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value, page: 1 }))}
              className="border border-softgray bg-white px-3.5 py-2 text-xs font-medium text-charcoal focus:border-burgundy focus:outline-none"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="bestseller">Bestsellers</option>
              <option value="discount">Biggest Discounts</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Alphabetical (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="bg-white border border-softgray p-6 sticky top-24">
              <ProductFilters
                filters={filters}
                onChange={setFilters}
                onReset={resetFilters}
                hideCategory={hideCategory}
              />
            </div>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {loading ? (
              <ProductGridSkeleton count={8} />
            ) : products.length === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="No matching pieces found"
                description="Try adjusting your size, price range, or filters to explore more items from Zuby's Collection."
                actionLabel="Reset Filters"
                onAction={resetFilters}
              />
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-2">
                    {Array.from({ length: pagination.totalPages }).map((_, i) => {
                      const p = i + 1;
                      const active = p === pagination.page;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            setFilters((f) => ({ ...f, page: p }));
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`w-10 h-10 text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-burgundy text-white border-burgundy'
                              : 'bg-white text-charcoal border-softgray hover:border-charcoal'
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div onClick={() => setMobileFiltersOpen(false)} className="fixed inset-0 bg-black/50" />
          <div className="relative w-80 max-w-[85vw] bg-white h-full p-6 overflow-y-auto z-10 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-sm font-bold uppercase tracking-wider">Filters</h2>
              <button type="button" onClick={() => setMobileFiltersOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <ProductFilters
              filters={filters}
              onChange={(next) => {
                setFilters(next);
              }}
              onReset={resetFilters}
              hideCategory={hideCategory}
            />
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="btn-primary w-full mt-6"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}
    </>
  );
}
