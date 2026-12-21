import { Link } from 'react-router-dom';
import { FiHeart } from 'react-icons/fi';
import ProductCard from '../components/ProductCard.jsx';
import { useWishlistStore } from '../store/wishlistStore.js';

export default function WishlistPage() {
  const items = useWishlistStore((s) => s.items);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900 md:text-xl">
          My Wishlist ({items.length})
        </h1>
        <Link
          to="/"
          className="text-xs font-semibold text-accent-hover hover:underline"
        >
          Browse Electronics
        </Link>
      </div>

      {items.length === 0 ? (
        <section className="rounded border border-gray-200 bg-white px-4 py-12 text-center">
          <FiHeart className="mx-auto h-10 w-10 text-gray-400" />
          <h2 className="mt-3 text-base font-bold text-gray-900">Your Wishlist is Empty</h2>
          <p className="mt-1 text-xs text-gray-500">
            Tap the heart icon on any product to save it for later.
          </p>
          <Link
            to="/"
            className="mt-4 inline-block rounded bg-accent px-5 py-2.5 text-xs font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover"
          >
            Explore Products
          </Link>
        </section>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
