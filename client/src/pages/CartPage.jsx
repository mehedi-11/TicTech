import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiShoppingBag, FiTag, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/axios.js';
import { useCartStore } from '../store/cartStore.js';
import { formatBDT } from '../utils/currency.js';

export default function CartPage() {
  const {
    items,
    coupon,
    setCoupon,
    clearCoupon,
    getSubtotal,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCartStore();

  const [couponCode, setCouponCode] = useState(coupon?.code || '');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const subtotal = getSubtotal();
  const discountAmount = coupon ? Math.min(coupon.discountAmount, subtotal) : 0;
  const total = Math.max(0, subtotal - discountAmount);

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
      toast.success('Item removed');
    } catch {
      toast.error('Could not remove item');
    }
  };

  const handleClear = async () => {
    try {
      await clearCart();
      toast.success('Cart cleared');
    } catch {
      toast.error('Could not clear cart');
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setApplyingCoupon(true);
    try {
      const { data } = await api.post('/coupons/validate', {
        code: couponCode.trim(),
        subtotal,
      });
      setCoupon({
        code: data.coupon.code,
        discountAmount: data.discountAmount,
      });
      toast.success(`Coupon ${data.coupon.code} applied (-${formatBDT(data.discountAmount)})`);
    } catch (error) {
      clearCoupon();
      toast.error(error.response?.data?.message || 'Invalid coupon code');
    } finally {
      setApplyingCoupon(false);
    }
  };

  if (items.length === 0) {
    return (
      <section className="rounded border border-gray-200 bg-white px-4 py-12 text-center">
        <FiShoppingBag className="mx-auto h-10 w-10 text-gray-400" />
        <h1 className="mt-3 text-lg font-bold text-gray-900">Your Shopping Cart is Empty</h1>
        <p className="mt-1 text-xs text-gray-500">
          Browse our latest smartphones, laptops, TVs, and accessories.
        </p>
        <Link
          to="/"
          className="mt-4 inline-block rounded bg-accent px-5 py-2.5 text-xs font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover"
        >
          Continue Shopping
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900 md:text-xl">
          Shopping Cart ({items.reduce((s, i) => s + i.quantity, 0)} items)
        </h1>
        <button
          type="button"
          onClick={handleClear}
          className="text-xs font-semibold text-red-600 hover:underline"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        {/* Cart Items List */}
        <div className="space-y-3 lg:col-span-8">
          {items.map((item) => {
            const unitPrice = Number(item.unitPrice ?? item.price) || 0;
            const lineTotal = unitPrice * item.quantity;
            return (
              <article
                key={item.id}
                className="flex flex-col gap-3 rounded border border-gray-200 bg-white p-3.5 sm:flex-row sm:items-center"
              >
                <Link
                  to={`/product/${item.slug}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded border border-gray-100 bg-gray-50"
                >
                  <img
                    src={item.image || 'https://placehold.co/200x200?text=TicTech'}
                    alt={item.name}
                    className="h-full w-full object-contain p-1.5"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/product/${item.slug}`}
                    className="line-clamp-2 text-sm font-semibold text-gray-900 hover:text-accent-hover"
                  >
                    {item.name}
                  </Link>
                  {item.variant && (
                    <div className="mt-0.5 text-xs text-gray-500">
                      Variant: {[item.variant.color, item.variant.storage].filter(Boolean).join(' / ')}
                    </div>
                  )}
                  <div className="mt-1 text-xs text-gray-600">
                    Unit Price: <strong className="text-navy">{formatBDT(unitPrice)}</strong>
                    {item.availableStock !== undefined && (
                      <span className="ml-2 text-emerald-700">
                        ({item.availableStock} in stock)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="text-base font-bold text-navy">{formatBDT(lineTotal)}</div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center rounded border border-gray-300 bg-white">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(item, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="px-2.5 py-1 text-xs font-bold text-gray-700 hover:bg-gray-100 disabled:opacity-40"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQtyChange(item, item.quantity + 1)}
                        className="px-2.5 py-1 text-xs font-bold text-gray-700 hover:bg-gray-100"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemove(item)}
                      aria-label="Remove item"
                      className="rounded border border-gray-200 p-1.5 text-gray-500 transition-colors duration-150 hover:border-red-300 hover:text-red-600"
                    >
                      <FiTrash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Order Summary */}
        <aside className="space-y-4 rounded border border-gray-200 bg-white p-4 lg:col-span-4">
          <h2 className="border-b border-gray-200 pb-2.5 text-base font-bold text-gray-900">
            Order Summary
          </h2>

          {/* Coupon Input */}
          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
              <FiTag className="h-3.5 w-3.5 text-accent-hover" />
              Have a Coupon Code?
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="e.g. TICTECH10"
                className="w-full rounded border border-gray-300 px-3 py-1.5 text-xs uppercase focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                disabled={applyingCoupon}
                className="shrink-0 rounded border border-navy bg-navy px-3 py-1.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-navy-light disabled:opacity-60"
              >
                {applyingCoupon ? '...' : 'Apply'}
              </button>
            </div>
            {coupon && (
              <div className="flex items-center justify-between rounded bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800">
                <span>
                  Applied: <strong>{coupon.code}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    clearCoupon();
                    setCouponCode('');
                  }}
                  className="font-semibold text-red-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            )}
          </form>

          <div className="space-y-2 border-t border-gray-200 pt-3 text-xs sm:text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span className="font-semibold text-gray-900">{formatBDT(subtotal)}</span>
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon Discount</span>
                <span className="font-semibold">-{formatBDT(discountAmount)}</span>
              </div>
            )}

            <div className="flex justify-between text-gray-600">
              <span>Delivery Fee</span>
              <span className="text-xs text-gray-500">Calculated at checkout (BDT 60–120)</span>
            </div>

            <div className="flex justify-between border-t border-gray-200 pt-2.5 text-base font-bold text-navy">
              <span>Estimated Total</span>
              <span>{formatBDT(total)}</span>
            </div>
          </div>

          <Link
            to="/checkout"
            className="block w-full rounded bg-accent py-2.5 text-center text-sm font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover"
          >
            Proceed to Checkout
          </Link>

          <Link
            to="/"
            className="block text-center text-xs font-medium text-gray-600 hover:text-navy hover:underline"
          >
            Continue Shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}
