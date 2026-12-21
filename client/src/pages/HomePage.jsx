import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  FiCamera,
  FiFilter,
  FiGrid,
  FiHeadphones,
  FiHome,
  FiList,
  FiMonitor,
  FiSmartphone,
  FiTv,
  FiWatch,
  FiX,
  FiZap,
} from 'react-icons/fi';
import api from '../services/axios.js';
import HeroSlider from '../components/HeroSlider.jsx';
import FilterSidebar from '../components/FilterSidebar.jsx';
import ProductCard from '../components/ProductCard.jsx';
import ProductCardSkeleton from '../components/ProductCardSkeleton.jsx';
import FlashSaleTimer from '../components/FlashSaleTimer.jsx';
import Pagination from '../components/Pagination.jsx';
import { formatBDT } from '../utils/currency.js';
import { useRecentlyViewedStore } from '../store/recentlyViewedStore.js';

const CATEGORY_ICON_MAP = {
  mobile: FiSmartphone,
  laptop: FiMonitor,
  tv: FiTv,
  camera: FiCamera,
  audio: FiHeadphones,
  'smart-watch': FiWatch,
  accessories: FiZap,
  'home-appliances': FiHome,
};

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(
    () => ({
      q: searchParams.get('q') || searchParams.get('search') || '',
      category: searchParams.get('category') || '',
      brand: searchParams.get('brand') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      rating: searchParams.get('rating') || '',
      inStock: searchParams.get('inStock') || '',
      discount: searchParams.get('discount') || '',
      warranty: searchParams.get('warranty') || '',
      sort: searchParams.get('sort') || 'newest',
      page: Number(searchParams.get('page')) || 1,
    }),
    [searchParams]
  );

  const hasActiveFilterOrSearch = Boolean(
    filters.q ||
      filters.category ||
      filters.brand ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.rating ||
      filters.inStock ||
      filters.discount ||
      filters.warranty
  );

  const [homeData, setHomeData] = useState({
    banners: [],
    dealsOfTheDay: [],
    newArrivals: [],
  });
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingHome, setLoadingHome] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const recentlyViewed = useRecentlyViewedStore((s) => s.items);

  // Load initial home sections, category tree, and brands
  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/home'),
      api.get('/categories'),
      api.get('/brands'),
    ])
      .then(([homeRes, catRes, brandRes]) => {
        if (!active) return;
        setHomeData({
          banners: homeRes.data.banners || [],
          dealsOfTheDay: homeRes.data.dealsOfTheDay || [],
          newArrivals: homeRes.data.newArrivals || [],
        });
        setCategories(catRes.data.categories || []);
        setBrands(brandRes.data.brands || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingHome(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Fetch filtered/paginated products whenever URL query params change
  useEffect(() => {
    let active = true;
    setLoadingProducts(true);

    const apiParams = {
      page: filters.page,
      limit: 12,
      sort: filters.sort,
    };
    if (filters.q) apiParams.search = filters.q;
    if (filters.category) apiParams.category = filters.category;
    if (filters.brand) apiParams.brand = filters.brand;
    if (filters.minPrice) apiParams.minPrice = filters.minPrice;
    if (filters.maxPrice) apiParams.maxPrice = filters.maxPrice;
    if (filters.rating) apiParams.rating = filters.rating;
    if (filters.inStock) apiParams.inStock = filters.inStock;
    if (filters.discount) apiParams.discount = filters.discount;
    if (filters.warranty) apiParams.warranty = filters.warranty;

    api
      .get('/products', { params: apiParams })
      .then(({ data }) => {
        if (!active) return;
        setProducts(data.products || []);
        setPagination(
          data.pagination || { page: 1, limit: 12, total: 0, totalPages: 1 }
        );
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, [filters]);

  const updateFilters = (updates) => {
    const next = new URLSearchParams(searchParams);
    // Reset to page 1 on filter change unless page is explicitly updated
    if (!('page' in updates)) {
      next.delete('page');
    }

    Object.entries(updates).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined) {
        next.delete(key);
        if (key === 'q') next.delete('search');
      } else {
        next.set(key, String(value));
      }
    });

    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
    setMobileFilterOpen(false);
  };

  const activeChips = [];
  if (filters.q) {
    activeChips.push({
      key: 'q',
      label: `Search: "${filters.q}"`,
      onRemove: () => updateFilters({ q: '' }),
    });
  }
  if (filters.category) {
    activeChips.push({
      key: 'category',
      label: `Category: ${filters.category}`,
      onRemove: () => updateFilters({ category: '' }),
    });
  }
  if (filters.brand) {
    filters.brand
      .split(',')
      .filter(Boolean)
      .forEach((b) => {
        activeChips.push({
          key: `brand-${b}`,
          label: `Brand: ${b}`,
          onRemove: () => {
            const remaining = filters.brand
              .split(',')
              .filter((item) => item && item !== b);
            updateFilters({ brand: remaining.join(',') });
          },
        });
      });
  }
  if (filters.minPrice || filters.maxPrice) {
    activeChips.push({
      key: 'price',
      label: `Price: ${filters.minPrice ? formatBDT(filters.minPrice) : 'BDT 0'} - ${
        filters.maxPrice ? formatBDT(filters.maxPrice) : 'Any'
      }`,
      onRemove: () => updateFilters({ minPrice: '', maxPrice: '' }),
    });
  }
  if (filters.rating) {
    activeChips.push({
      key: 'rating',
      label: `${filters.rating}★ & Up`,
      onRemove: () => updateFilters({ rating: '' }),
    });
  }
  if (filters.inStock === 'true') {
    activeChips.push({
      key: 'inStock',
      label: 'In Stock Only',
      onRemove: () => updateFilters({ inStock: '' }),
    });
  }
  if (filters.discount === 'true') {
    activeChips.push({
      key: 'discount',
      label: 'On Sale',
      onRemove: () => updateFilters({ discount: '' }),
    });
  }
  if (filters.warranty) {
    activeChips.push({
      key: 'warranty',
      label: `${filters.warranty}+ Months Warranty`,
      onRemove: () => updateFilters({ warranty: '' }),
    });
  }

  return (
    <div className="space-y-5">
      <Helmet>
        <title>TicTech — Electronics Store Bangladesh (BDT)</title>
        <meta
          name="description"
          content="Shop authentic smartphones, laptops, 4K TVs, cameras, audio gear, and home appliances in Bangladesh with official warranty and COD/SSLCommerz."
        />
        <meta property="og:title" content="TicTech — Electronics Store Bangladesh" />
        <meta
          property="og:description"
          content="Authentic electronics delivered across all 8 divisions of Bangladesh in BDT."
        />
        <meta property="og:type" content="website" />
      </Helmet>

      {/* 1. Hero Banner Slider */}
      <HeroSlider banners={homeData.banners} />

      {/* 2. Category Icon Strip */}
      <section aria-label="Shop by category">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => updateFilters({ category: '' })}
            className={`flex shrink-0 items-center gap-2 rounded border px-3 py-2 text-xs font-semibold transition-colors duration-150 ${
              !filters.category
                ? 'border-accent bg-amber-50 text-navy'
                : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
            }`}
          >
            <FiGrid className="h-4 w-4 text-accent-hover" />
            <span>All</span>
          </button>

          {categories.map((cat) => {
            const Icon = CATEGORY_ICON_MAP[cat.slug] || FiZap;
            const active = filters.category === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  updateFilters({ category: active ? '' : cat.slug })
                }
                className={`flex shrink-0 items-center gap-2 rounded border px-3 py-2 text-xs font-semibold transition-colors duration-150 ${
                  active
                    ? 'border-accent bg-amber-50 text-navy'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4 text-accent-hover" />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Deals of the Day & New Arrivals (only when no filter/search is active) */}
      {!hasActiveFilterOrSearch && !loadingHome && (
        <div className="space-y-5">
          {homeData.dealsOfTheDay.length > 0 && (
            <section className="rounded border border-gray-200 bg-white p-3.5 sm:p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-base font-bold text-gray-900 sm:text-lg">
                    Deals of the Day
                  </h2>
                  <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    HOT
                  </span>
                  <FlashSaleTimer />
                </div>
                <button
                  type="button"
                  onClick={() => updateFilters({ discount: 'true' })}
                  className="text-xs font-semibold text-accent-hover hover:underline"
                >
                  See all deals
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {homeData.dealsOfTheDay.slice(0, 4).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          )}

          {homeData.newArrivals.length > 0 && (
            <section className="rounded border border-gray-200 bg-white p-3.5 sm:p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-gray-900 sm:text-lg">
                  New Arrivals
                </h2>
                <button
                  type="button"
                  onClick={() => updateFilters({ sort: 'newest' })}
                  className="text-xs font-semibold text-accent-hover hover:underline"
                >
                  View newest
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {homeData.newArrivals.slice(0, 4).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          )}

          {recentlyViewed.length > 0 && (
            <section className="rounded border border-gray-200 bg-white p-3.5 sm:p-4">
              <h2 className="mb-3 text-base font-bold text-gray-900 sm:text-lg">
                Recently Viewed
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {recentlyViewed.slice(0, 4).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* 3. Two-Column Shop Section */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        {/* Desktop Sticky Left Sidebar */}
        <aside className="hidden w-64 shrink-0 rounded border border-gray-200 bg-white p-4 lg:sticky lg:top-28 lg:block">
          <FilterSidebar
            categories={categories}
            brands={brands}
            filters={filters}
            onUpdateFilter={updateFilters}
            onClearAll={clearAllFilters}
          />
        </aside>

        {/* Right Column: Toolbar, Chips, Grid, Pagination */}
        <div className="min-w-0 flex-1 space-y-3">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-gray-200 bg-white px-3 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="flex items-center gap-1.5 rounded border border-gray-300 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-800 lg:hidden"
              >
                <FiFilter className="h-3.5 w-3.5" />
                Filters
                {activeChips.length > 0 && (
                  <span className="rounded-full bg-accent px-1.5 text-[10px] font-bold text-navy">
                    {activeChips.length}
                  </span>
                )}
              </button>

              <span className="text-xs text-gray-600 sm:text-sm">
                <strong className="text-gray-900">{pagination.total}</strong>{' '}
                {pagination.total === 1 ? 'product' : 'products'} found
              </span>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={filters.sort}
                onChange={(e) => updateFilters({ sort: e.target.value })}
                aria-label="Sort products"
                className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-800 focus:border-accent focus:outline-none"
              >
                <option value="newest">Sort: Newest</option>
                <option value="popularity">Sort: Popularity</option>
                <option value="rating">Sort: Top Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>

              <div className="hidden items-center rounded border border-gray-300 sm:flex">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`p-1.5 transition-colors duration-150 ${
                    viewMode === 'grid'
                      ? 'bg-navy text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <FiGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  className={`p-1.5 transition-colors duration-150 ${
                    viewMode === 'list'
                      ? 'bg-navy text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <FiList className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Active Filter Chips */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="flex items-center gap-1 rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-800 transition-colors duration-150 hover:border-red-400 hover:text-red-600"
                >
                  <span>{chip.label}</span>
                  <FiX className="h-3.5 w-3.5" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-2 py-1 text-xs font-semibold text-accent-hover hover:underline"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Product Grid / Skeletons / Empty State */}
          {loadingProducts ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded border border-gray-200 bg-white px-4 py-12 text-center">
              <h3 className="text-base font-bold text-gray-900">
                No electronics matched your filters
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Try adjusting your search term, price range, or clearing active filters.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 rounded bg-accent px-4 py-2 text-xs font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover"
              >
                Clear all filters
              </button>
            </div>
          ) : viewMode === 'list' ? (
            <div className="space-y-3">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  viewMode="list"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  viewMode="grid"
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {!loadingProducts && (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(nextPage) => updateFilters({ page: nextPage })}
            />
          )}
        </div>
      </div>

      {/* Mobile Bottom Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden">
          <div
            className="animate-fade-in fixed inset-0 bg-black/50"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="animate-slide-up relative z-10 max-h-[85vh] overflow-y-auto rounded-t-lg border-t border-gray-200 bg-white p-4 shadow-md">
            <div className="mb-3 flex items-center justify-between border-b border-gray-200 pb-2.5">
              <span className="text-sm font-bold text-gray-900">Filter Products</span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="rounded p-1 text-gray-600 hover:bg-gray-100"
                aria-label="Close filters"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <FilterSidebar
              categories={categories}
              brands={brands}
              filters={filters}
              onUpdateFilter={updateFilters}
              onClearAll={clearAllFilters}
            />

            <div className="sticky bottom-0 mt-4 border-t border-gray-200 bg-white pt-3">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full rounded bg-accent py-2.5 text-sm font-semibold text-navy"
              >
                Show {pagination.total} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
