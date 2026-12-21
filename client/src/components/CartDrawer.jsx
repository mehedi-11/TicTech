import { Link } from 'react-router-dom';
import { FiShoppingCart, FiTrash2, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useCartStore } from '../store/cartStore.js';
import { formatBDT } from '../utils/currency.js';

export default function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    getItemCount,
    getSubtotal,
    updateQuantity,
    removeItem,
  } = useCartStore();

  if (!isDrawerOpen) return null;

  const itemCount = getItemCount();
  const subtotal = getSubtotal();

  const handleQtyChange = async (item, nextQty) => {
    try {
      await updateQuantity(item, nextQty);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Could not update quantity');
    }
  };

  const handleRemove = async (item) => {
    try {
      await removeItem(item);
      toast.success('Removed from cart');
    } catch {
      toast.error('Could not remove item');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart drawer"
    >
      <div className="fixed inset-0 bg-black/50 animate-fade-in" onClick={closeDrawer} />

      <aside className="animate-slide-in-right relative z-10 flex h-full w-full max-w-md flex-col border-l border-gray-200 bg-white shadow-md">
        {/* Drawer Header */}
        <div className="flex items-center justify-between bg-navy px-4 py-3 text-white">
          <div className="flex items-center gap-2 text-sm font-bold">
            <FiShoppingCart className="h-4 w-4 text-accent" />
            <span>Mini Cart ({itemCount})</span>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close mini cart"
            className="rounded p-1 transition-colors duration-150 hover:bg-navy-light"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-gray-700">Your cart is empty</p>
              <p className="mt-1 text-xs text-gray-500">
                Add electronics to your cart to see them here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {items.map((item) => (
                <li key={item.id} className="flex gap-3 py-3">
                  <Link
                    to={`/product/${item.slug}`}
                    onClick={closeDrawer}
                    className="h-16 w-16 shrink-0 overflow-hidden rounded border border-gray-200 bg-gray-50"
                  >
                    <img
                      src={item.image || 'https://placehold.co/200x200?text=TicTech'}
                      alt={item.name}
                      className="h-full w-full object-contain p-1"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={closeDrawer}
                      className="line-clamp-2 text-xs font-semibold text-gray-900 hover:text-accent-hover"
                    >
                      {item.name}
                    </Link>
                    {item.variant && (
                      <div className="mt-0.5 text-[11px] text-gray-500">
                        {[item.variant.color, item.variant.storage].filter(Boolean).join(' / ')}
                      </div>
                    )}
                    <div className="mt-1 text-xs font-bold text-navy">
                      {formatBDT(item.unitPrice ?? item.price)}
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded border border-gray-300">
                        <button
                          type="button"
                          onClick={() => handleQtyChange(item, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          className="px-2 py-0.5 text-xs font-bold text-gray-700 hover:bg-gray-100 disabled:opacity-40"
                        >
                          -
                        </button>
                        <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleQtyChange(item, item.quantity + 1)}
                          className="px-2 py-0.5 text-xs font-bold text-gray-700 hover:bg-gray-100"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemove(item)}
                        aria-label="Remove item"
                        className="rounded p-1 text-gray-400 transition-colors duration-150 hover:text-red-600"
                      >
                        <FiTrash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="border-t border-gray-200 bg-gray-50 p-4">
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="font-medium text-gray-700">Subtotal</span>
            <span className="text-base font-bold text-navy">{formatBDT(subtotal)}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/cart"
              onClick={closeDrawer}
              className="rounded border border-gray-300 bg-white py-2.5 text-center text-xs font-semibold text-gray-800 transition-colors duration-150 hover:bg-gray-100"
            >
              View Cart
            </Link>
            <Link
              to="/checkout"
              onClick={closeDrawer}
              className="rounded bg-accent py-2.5 text-center text-xs font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover"
            >
              Checkout
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
