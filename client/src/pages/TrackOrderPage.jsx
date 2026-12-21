import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { FiSearch, FiTruck } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/axios.js';
import { formatBDT } from '../utils/currency.js';
import OrderTimeline from '../components/OrderTimeline.jsx';

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleTrack = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.get('/orders/track', {
        params: { orderNumber: orderNumber.trim(), phone: phone.trim() },
      });
      setResult(data);
    } catch (error) {
      setResult(null);
      toast.error(error.response?.data?.message || 'Order not found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Helmet>
        <title>Track Your Order — TicTech Bangladesh</title>
      </Helmet>

      <section className="rounded border border-gray-200 bg-white p-5">
        <h1 className="text-lg font-bold text-gray-900 md:text-xl">Track Your Order</h1>
        <p className="mt-1 text-xs text-gray-500">
          Enter your Order Number and the Bangladeshi phone number used at checkout.
        </p>

        <form onSubmit={handleTrack} className="mt-4 grid gap-3 sm:grid-cols-12">
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Order # (e.g. ORD-20261221-0001)"
            className="rounded border border-gray-300 px-3 py-2 text-xs focus:border-accent focus:outline-none sm:col-span-5"
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (01XXXXXXXXX)"
            className="rounded border border-gray-300 px-3 py-2 text-xs focus:border-accent focus:outline-none sm:col-span-4"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-1.5 rounded bg-accent px-4 py-2 text-xs font-semibold text-navy hover:bg-accent-hover disabled:opacity-60 sm:col-span-3"
          >
            <FiSearch className="h-3.5 w-3.5" />
            {loading ? 'Checking...' : 'Track'}
          </button>
        </form>
      </section>

      {result?.order && (
        <section className="animate-fade-in space-y-4 rounded border border-gray-200 bg-white p-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <div>
              <div className="text-sm font-bold text-navy">
                Order #{result.order.order_number}
              </div>
              <div className="text-gray-500">
                Placed on {new Date(result.order.created_at).toLocaleDateString()}
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-bold text-navy">
                {formatBDT(result.order.total)}
              </div>
              <div className="uppercase text-gray-500">
                {result.order.payment_method} &middot; {result.order.payment_status}
              </div>
            </div>
          </div>

          <OrderTimeline status={result.order.status} />

          {result.order.courier_name && (
            <div className="flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
              <FiTruck className="h-4 w-4 shrink-0" />
              <div>
                Dispatched via <strong>{result.order.courier_name}</strong> &middot; Tracking Code:{' '}
                <strong className="font-mono">{result.order.courier_tracking_code}</strong>
              </div>
            </div>
          )}

          <div>
            <h2 className="mb-2 font-bold text-gray-900">Items</h2>
            <ul className="divide-y divide-gray-200 rounded border border-gray-200">
              {result.items.map((item, idx) => (
                <li key={idx} className="flex justify-between px-3 py-2">
                  <span>
                    {item.product_name} &times; {item.quantity}
                  </span>
                  <span className="font-bold text-navy">{formatBDT(item.total_price)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
