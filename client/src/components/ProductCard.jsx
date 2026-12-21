import { Link } from 'react-router-dom';
import { FiBarChart2, FiHeart, FiShoppingCart } from 'react-icons/fi';
import { FaHeart } from 'react-icons/fa';
import toast from 'react-hot-toast';
import RatingStars from './RatingStars.jsx';
import { formatBDT } from '../utils/currency.js';
import { useCartStore } from '../store/cartStore.js';
import { useWishlistStore } from '../store/wishlistStore.js';
import { useCompareStore } from '../store/compareStore.js';

export default function ProductCard({ product, viewMode = 'grid' }) {
  const addItem = useCartStore((s) => s.addItem);
  const { isWishlisted, toggleItem } = useWishlistStore();
  const { isCompared, toggleCompare } = useCompareStore();
  const wishlisted = isWishlisted(product.id);
  const compared = isCompared(product.id);

  const price = Number(product.price) || 0;
  const discountPrice = product.discount_price ? Number(product.discount_price) : null;
  const hasDiscount = discountPrice !== null && discountPrice < price;
  const effectivePrice = hasDiscount ? discountPrice : price;
  const discountPercent = hasDiscount
    ? Math.round(((price - discountPrice) / price) * 100)
    : 0;
  const stockNum = Number(product.stock) || 0;
  const isPreOrder = product.status === 'pre_order';
  const outOfStock = stockNum <= 0;
  const lowStock = stockNum > 0 && stockNum <= 5;

  const handleToggleCompare = (e) => {
    e.preventDefault();
    const res = toggleCompare(product);
    if (res.limitReached) {
      toast.error('You can compare up to 4 products at a time');
    } else {
      toast.success(res.added ? 'Added to compare' : 'Removed from compare');
    }
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    if (outOfStock) return;
    try {
      await addItem(product, 1);
      toast.success(`Added "${product.name}" to cart`);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Could not add to cart');
    }
  };

  const handleToggleWishlist = async (e) => {
    e.preventDefault();
    try {
      const added = await toggleItem(product);
      toast.success(added ? 'Added to wishlist' : 'Removed from wishlist');
    } catch {
      toast.error('Could not update wishlist');
    }
  };

  if (viewMode === 'list') {
    return (
      <article className="flex flex-col gap-3 rounded border border-gray-200 bg-white p-3 transition-colors duration-150 hover:border-gray-300 sm:flex-row sm:items-center">
        <Link
          to={`/product/${product.slug}`}
          className="relative block h-36 w-full shrink-0 overflow-hidden rounded border border-gray-100 bg-gray-50 sm:w-40"
        >
          <img
            src={product.primary_image || 'https://placehold.co/400x400?text=TicTech'}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain p-2"
          />
          {hasDiscount && (
            <span className="absolute left-1.5 top-1.5 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              -{discountPercent}%
            </span>
          )}
        </Link>

        <div className="flex flex-1 flex-col justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
              {product.brand_name} &middot; {product.category_name}
            </div>
            <Link
              to={`/product/${product.slug}`}
              className="mt-0.5 line-clamp-2 text-sm font-semibold text-gray-900 transition-colors duration-150 hover:text-accent-hover"
            >
              {product.name}
            </Link>
            <div className="mt-1">
              <RatingStars rating={product.avg_rating} count={product.review_count} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold text-navy">
                {formatBDT(effectivePrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-gray-400 line-through">
                  {formatBDT(price)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label="Toggle wishlist"
                className="rounded border border-gray-200 p-2 text-gray-600 transition-colors duration-150 hover:border-gray-300 hover:text-red-600"
              >
                {wishlisted ? (
                  <FaHeart className="h-4 w-4 text-red-600" />
                ) : (
                  <FiHeart className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAddToCart}
                className="flex items-center gap-1.5 rounded bg-accent px-3 py-2 text-xs font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
              >
                <FiShoppingCart className="h-3.5 w-3.5" />
                {outOfStock ? 'Out of Stock' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col rounded border border-gray-200 bg-white transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-sm">
      <div className="relative aspect-square overflow-hidden border-b border-gray-100 bg-gray-50">
        <Link to={`/product/${product.slug}`} className="block h-full w-full">
          <img
            src={product.primary_image || 'https://placehold.co/400x400?text=TicTech'}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
        </Link>

        {isPreOrder ? (
          <span className="absolute left-2 top-2 rounded bg-navy px-1.5 py-0.5 text-[10px] font-bold text-accent">
            PRE-ORDER
          </span>
        ) : (
          hasDiscount && (
            <span className="absolute left-2 top-2 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              -{discountPercent}%
            </span>
          )
        )}

        <div className="absolute right-2 top-2 flex flex-col gap-1">
          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label="Toggle wishlist"
            className="rounded border border-gray-200 bg-white p-1.5 text-gray-600 transition-colors duration-150 hover:border-gray-300 hover:text-red-600"
          >
            {wishlisted ? (
              <FaHeart className="h-3.5 w-3.5 text-red-600" />
            ) : (
              <FiHeart className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleCompare}
            aria-label="Compare product"
            title="Compare"
            className={`rounded border p-1.5 transition-colors duration-150 ${
              compared
                ? 'border-navy bg-navy text-white'
                : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-navy'
            }`}
          >
            <FiBarChart2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3">
        <div>
          <div className="text-[11px] font-medium text-gray-500">
            {product.brand_name}
          </div>
          <Link
            to={`/product/${product.slug}`}
            className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-xs font-semibold leading-snug text-gray-900 transition-colors duration-150 hover:text-accent-hover sm:text-sm"
          >
            {product.name}
          </Link>
          <div className="mt-1.5">
            <RatingStars rating={product.avg_rating} count={product.review_count} />
          </div>
        </div>

        <div className="mt-3">
          {lowStock && (
            <div className="mb-1 text-[11px] font-semibold text-red-600">
              Only {stockNum} left!
            </div>
          )}
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="text-sm font-bold text-navy sm:text-base">
              {formatBDT(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-gray-400 line-through">
                {formatBDT(price)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAddToCart}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded bg-accent px-3 py-2 text-xs font-semibold text-navy transition-all duration-150 hover:bg-accent-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
          >
            <FiShoppingCart className="h-3.5 w-3.5" />
            {outOfStock ? 'Out of Stock' : isPreOrder ? 'Pre-Order Now' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
}
