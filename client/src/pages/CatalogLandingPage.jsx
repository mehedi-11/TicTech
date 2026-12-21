import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import api from '../services/axios.js';
import ProductCard from '../components/ProductCard.jsx';
import ProductCardSkeleton from '../components/ProductCardSkeleton.jsx';
import Pagination from '../components/Pagination.jsx';

export default function CatalogLandingPage({ mode }) {
  const { slug } = useParams();
  const [meta, setMeta] = useState(null);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPage(1);
  }, [slug, mode]);

  useEffect(() => {
    let active = true;
    const metaEndpoint = mode === 'category' ? '/categories' : '/brands';
    api
      .get(metaEndpoint)
      .then(({ data }) => {
        if (!active) return;
        const list = mode === 'category' ? data.categories || [] : data.brands || [];
        const flat = [];
        const walk = (nodes) => {
          nodes.forEach((n) => {
            flat.push(n);
            if (n.children?.length) walk(n.children);
          });
        };
        walk(list);
        const found = flat.find((item) => item.slug === slug);
        setMeta(found || { name: slug, description: '' });
        document.title = `${found?.name || slug} — TicTech Bangladesh`;
      })
      .catch(() => {});

    return () => {
      active = false;
      document.title = 'TicTech — Electronics Store Bangladesh';
    };
  }, [mode, slug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {
      page,
      limit: 12,
      sort,
      [mode === 'category' ? 'category' : 'brand']: slug,
    };

    api
      .get('/products', { params })
      .then(({ data }) => {
        if (!active) return;
        setProducts(data.products || []);
        setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [mode, slug, sort, page]);

  return (
    <div className="space-y-4">
      <Helmet>
        <title>{`${meta?.name || slug} — TicTech Bangladesh`}</title>
        <meta
          name="description"
          content={meta?.description || `Shop ${meta?.name || slug} electronics at TicTech Bangladesh.`}
        />
        <meta property="og:title" content={`${meta?.name || slug} — TicTech Bangladesh`} />
        <meta property="og:type" content="website" />
      </Helmet>
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link to="/" className="hover:text-navy">
          Home
        </Link>
        <span>/</span>
        <span className="capitalize">{mode}</span>
        <span>/</span>
        <span className="font-semibold text-gray-900">{meta?.name || slug}</span>
      </nav>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded border border-gray-200 bg-white p-4">
        <div>
          <h1 className="text-lg font-bold text-gray-900 md:text-xl">
            {meta?.name || slug}
          </h1>
          {meta?.description && (
            <p className="mt-0.5 text-xs text-gray-600">{meta.description}</p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-600">
            <strong>{pagination.total}</strong> products
          </span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="newest">Newest</option>
            <option value="popularity">Popularity</option>
            <option value="rating">Top Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </section>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded border border-gray-200 bg-white p-8 text-center text-xs text-gray-500">
          No products found in this {mode}.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {!loading && (
        <Pagination
          page={page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
