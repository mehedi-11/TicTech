import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiX } from 'react-icons/fi';
import api from '../services/axios.js';
import { useCompareStore } from '../store/compareStore.js';
import { formatBDT } from '../utils/currency.js';
import RatingStars from '../components/RatingStars.jsx';

export default function ComparePage() {
  const { items, removeCompare, clearCompare } = useCompareStore();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (items.length === 0) {
      setProducts([]);
      return;
    }
    setLoading(true);
    const ids = items.map((i) => i.id).join(',');
    api
      .get('/products/compare', { params: { ids } })
      .then(({ data }) => setProducts(data.products || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [items]);

  // Collect all unique spec keys across compared products
  const specKeys = [];
  const seen = new Set();
  products.forEach((p) => {
    Object.keys(p.specs || {}).forEach((k) => {
      if (!seen.has(k)) {
        seen.add(k);
        specKeys.push(k);
      }
    });
  });

  if (items.length === 0) {
    return (
      <section className="rounded border border-gray-200 bg-white px-4 py-12 text-center">
        <h1 className="text-lg font-bold text-gray-900">Product Comparison</h1>
        <p className="mt-1 text-xs text-gray-500">
          Select up to 4 electronics products using the Compare icon on product cards.
        </p>
        <Link
          to="/"
          className="mt-4 inline-block rounded bg-accent px-5 py-2 text-xs font-semibold text-navy"
        >
          Browse Products
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900">
          Compare Electronics ({products.length}/4)
        </h1>
        <button
          type="button"
          onClick={clearCompare}
          className="text-xs font-semibold text-red-600 hover:underline"
        >
          Clear All
        </button>
      </div>

      {loading ? (
        <div className="rounded border border-gray-200 bg-white p-6 text-center text-xs text-gray-500">
          Loading comparison...
        </div>
      ) : (
        <div className="overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-xs">
            <tbody className="divide-y divide-gray-200">
              {/* Product Header Row */}
              <tr>
                <th className="w-40 bg-gray-50 p-3 font-bold text-gray-700">Product</th>
                {products.map((p) => (
                  <td key={p.id} className="w-48 p-3 align-top">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => removeCompare(p.id)}
                        aria-label="Remove from comparison"
                        className="absolute right-0 top-0 rounded border border-gray-200 p-1 text-gray-500 hover:text-red-600"
                      >
                        <FiX className="h-3.5 w-3.5" />
                      </button>
                      <Link to={`/product/${p.slug}`} className="block">
                        <img
                          src={p.primary_image || 'https://placehold.co/300x300?text=TicTech'}
                          alt={p.name}
                          className="mx-auto h-28 w-28 object-contain"
                        />
                        <div className="mt-2 font-bold text-gray-900 hover:text-accent-hover">
                          {p.name}
                        </div>
                      </Link>
                    </div>
                  </td>
                ))}
              </tr>

              <tr>
                <th className="bg-gray-50 p-3 font-bold text-gray-700">Price (BDT)</th>
                {products.map((p) => (
                  <td key={p.id} className="p-3 font-bold text-navy text-sm">
                    {formatBDT(p.effective_price)}
                  </td>
                ))}
              </tr>

              <tr>
                <th className="bg-gray-50 p-3 font-bold text-gray-700">Brand</th>
                {products.map((p) => (
                  <td key={p.id} className="p-3">{p.brand_name}</td>
                ))}
              </tr>

              <tr>
                <th className="bg-gray-50 p-3 font-bold text-gray-700">Rating</th>
                {products.map((p) => (
                  <td key={p.id} className="p-3">
                    <RatingStars rating={p.avg_rating} count={p.review_count} />
                  </td>
                ))}
              </tr>

              <tr>
                <th className="bg-gray-50 p-3 font-bold text-gray-700">Condition</th>
                {products.map((p) => (
                  <td key={p.id} className="p-3 capitalize">{p.condition_type || 'new'}</td>
                ))}
              </tr>

              <tr>
                <th className="bg-gray-50 p-3 font-bold text-gray-700">Warranty</th>
                {products.map((p) => (
                  <td key={p.id} className="p-3 capitalize">
                    {p.warranty_type === 'none'
                      ? 'No Warranty'
                      : `${p.warranty_type || 'official'} (${p.warranty_months}m)`}
                  </td>
                ))}
              </tr>

              <tr>
                <th className="bg-gray-50 p-3 font-bold text-gray-700">Availability</th>
                {products.map((p) => (
                  <td key={p.id} className="p-3">
                    {p.status === 'pre_order'
                      ? 'Pre-Order'
                      : p.stock > 0
                      ? `In Stock (${p.stock})`
                      : 'Out of Stock'}
                  </td>
                ))}
              </tr>

              {/* Dynamic Spec Rows */}
              {specKeys.map((key) => (
                <tr key={key}>
                  <th className="bg-gray-50 p-3 font-bold text-gray-700">{key}</th>
                  {products.map((p) => (
                    <td key={p.id} className="p-3 text-gray-700">
                      {p.specs?.[key] || '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
