import { useState, useEffect } from 'react';
import { formatBDT } from '../utils/currency.js';
import RatingStars from './RatingStars.jsx';

export default function FilterSidebar({
  categories = [],
  brands = [],
  filters,
  onUpdateFilter,
  onClearAll,
}) {
  const [minInput, setMinInput] = useState(filters.minPrice || '');
  const [maxInput, setMaxInput] = useState(filters.maxPrice || '');

  useEffect(() => {
    setMinInput(filters.minPrice || '');
    setMaxInput(filters.maxPrice || '');
  }, [filters.minPrice, filters.maxPrice]);

  const selectedBrands = filters.brand
    ? filters.brand.split(',').filter(Boolean)
    : [];

  const handleBrandToggle = (slug) => {
    const next = selectedBrands.includes(slug)
      ? selectedBrands.filter((b) => b !== slug)
      : [...selectedBrands, slug];
    onUpdateFilter({ brand: next.length > 0 ? next.join(',') : '' });
  };

  const handlePriceApply = (e) => {
    e.preventDefault();
    onUpdateFilter({
      minPrice: minInput ? String(minInput) : '',
      maxPrice: maxInput ? String(maxInput) : '',
    });
  };

  const renderCategoryNode = (cat, depth = 0) => {
    const active = filters.category === cat.slug;
    return (
      <li key={cat.id}>
        <button
          type="button"
          onClick={() =>
            onUpdateFilter({ category: active ? '' : cat.slug })
          }
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
          className={`flex w-full items-center justify-between rounded py-1.5 pr-2 text-left text-xs transition-colors duration-150 ${
            active
              ? 'bg-amber-50 font-semibold text-navy'
              : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <span>{cat.name}</span>
          {cat.product_count !== undefined && (
            <span className="text-[11px] text-gray-400">{cat.product_count}</span>
          )}
        </button>
        {cat.children?.length > 0 && (
          <ul className="space-y-0.5">
            {cat.children.map((child) => renderCategoryNode(child, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-5 text-sm">
      <div className="flex items-center justify-between border-b border-gray-200 pb-2.5">
        <h2 className="text-sm font-bold text-gray-900">Filters</h2>
        <button
          type="button"
          onClick={onClearAll}
          className="text-xs font-medium text-accent-hover hover:underline"
        >
          Clear all filters
        </button>
      </div>

      {/* Category Tree */}
      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-700">
          Category
        </h3>
        <ul className="space-y-0.5">
          <li>
            <button
              type="button"
              onClick={() => onUpdateFilter({ category: '' })}
              className={`w-full rounded px-2 py-1.5 text-left text-xs transition-colors duration-150 ${
                !filters.category
                  ? 'bg-amber-50 font-semibold text-navy'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              All Categories
            </button>
          </li>
          {categories.map((cat) => renderCategoryNode(cat))}
        </ul>
      </div>

      {/* Price Range */}
      <div className="border-t border-gray-200 pt-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-700">
          Price Range (BDT)
        </h3>
        <form onSubmit={handlePriceApply} className="space-y-2.5">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              placeholder="Min BDT"
              value={minInput}
              onChange={(e) => setMinInput(e.target.value)}
              className="w-full rounded border border-gray-300 px-2 py-1.5 text-xs focus:border-accent focus:outline-none"
            />
            <span className="text-gray-400">-</span>
            <input
              type="number"
              min="0"
              placeholder="Max BDT"
              value={maxInput}
              onChange={(e) => setMaxInput(e.target.value)}
              className="w-full rounded border border-gray-300 px-2 py-1.5 text-xs focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <input
              type="range"
              min="0"
              max="300000"
              step="1000"
              value={Number(maxInput) || 300000}
              onChange={(e) => setMaxInput(e.target.value)}
              aria-label="Max price slider"
              className="w-full accent-accent"
            />
            <div className="flex justify-between text-[11px] text-gray-500">
              <span>{formatBDT(0)}</span>
              <span>Up to {formatBDT(Number(maxInput) || 300000)}</span>
            </div>
          </div>
          <button
            type="submit"
            className="w-full rounded border border-gray-300 bg-gray-50 py-1.5 text-xs font-semibold text-gray-800 transition-colors duration-150 hover:bg-gray-100"
          >
            Apply Price
          </button>
        </form>
      </div>

      {/* Brands */}
      <div className="border-t border-gray-200 pt-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-700">
          Brand
        </h3>
        <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
          {brands.map((b) => (
            <label
              key={b.id}
              className="flex cursor-pointer items-center justify-between text-xs text-gray-700"
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(b.slug)}
                  onChange={() => handleBrandToggle(b.slug)}
                  className="rounded border-gray-300 accent-accent"
                />
                <span>{b.name}</span>
              </span>
              {b.product_count !== undefined && (
                <span className="text-[11px] text-gray-400">{b.product_count}</span>
              )}
            </label>
          ))}
        </div>
      </div>

      {/* Rating */}
      <div className="border-t border-gray-200 pt-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-700">
          Customer Rating
        </h3>
        <div className="space-y-1">
          {[4, 3, 2].map((stars) => {
            const active = Number(filters.rating) === stars;
            return (
              <button
                key={stars}
                type="button"
                onClick={() =>
                  onUpdateFilter({ rating: active ? '' : String(stars) })
                }
                className={`flex w-full items-center gap-2 rounded px-2 py-1 text-xs transition-colors duration-150 ${
                  active ? 'bg-amber-50 font-semibold' : 'hover:bg-gray-100'
                }`}
              >
                <RatingStars rating={stars} />
                <span className="text-gray-700">&amp; Up</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Availability & Discount */}
      <div className="space-y-2 border-t border-gray-200 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
          Availability &amp; Deals
        </h3>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-700">
          <input
            type="checkbox"
            checked={filters.inStock === 'true'}
            onChange={(e) =>
              onUpdateFilter({ inStock: e.target.checked ? 'true' : '' })
            }
            className="rounded border-gray-300 accent-accent"
          />
          <span>In Stock Only</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-700">
          <input
            type="checkbox"
            checked={filters.discount === 'true'}
            onChange={(e) =>
              onUpdateFilter({ discount: e.target.checked ? 'true' : '' })
            }
            className="rounded border-gray-300 accent-accent"
          />
          <span>Discount / On Sale</span>
        </label>
      </div>

      {/* Warranty */}
      <div className="border-t border-gray-200 pt-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-700">
          Official Warranty
        </h3>
        <select
          value={filters.warranty || ''}
          onChange={(e) => onUpdateFilter({ warranty: e.target.value })}
          aria-label="Filter by warranty"
          className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800 focus:border-accent focus:outline-none"
        >
          <option value="">Any Warranty</option>
          <option value="6">6+ Months Warranty</option>
          <option value="12">1+ Year (12+ Months)</option>
          <option value="24">2+ Years (24+ Months)</option>
        </select>
      </div>
    </div>
  );
}
