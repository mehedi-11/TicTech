import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/axios.js';
import { formatBDT } from '../utils/currency.js';
import OrderTimeline from '../components/OrderTimeline.jsx';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/orders')
      .then(({ data }) => {
        if (active) setOrders(data.orders || []);
      })
      .catch(() => {
        if (active) setOrders([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="space-y-4 rounded border border-gray-200 bg-white p-4 md:p-5">
      <div className="border-b border-gray-200 pb-2.5">
        <h1 className="text-base font-bold text-gray-900 md:text-lg">
          My Orders ({orders.length})
        </h1>
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-gray-500">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="rounded border border-gray-200 bg-gray-50 py-10 text-center">
          <p className="text-sm font-medium text-gray-700">No orders yet</p>
          <Link
            to="/"
            className="mt-3 inline-block rounded bg-accent px-4 py-2 text-xs font-semibold text-navy"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <article
              key={order.id}
              className="space-y-3 rounded border border-gray-200 p-3.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2.5">
                <div>
                  <Link
                    to={`/orders/${order.order_number}`}
                    className="text-sm font-bold text-navy hover:underline"
                  >
                    #{order.order_number}
                  </Link>
                  <div className="text-gray-500">
                    Placed on {new Date(order.created_at).toLocaleDateString()} &middot;{' '}
                    {order.item_count} item(s)
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-sm font-bold text-navy">
                      {formatBDT(order.total)}
                    </div>
                    <div className="uppercase text-gray-500">
                      {order.payment_method} &middot; {order.payment_status}
                    </div>
                  </div>
                  <Link
                    to={`/orders/${order.order_number}`}
                    className="rounded border border-gray-300 bg-gray-50 px-3 py-1.5 font-semibold text-gray-800 hover:bg-gray-100"
                  >
                    Details
                  </Link>
                </div>
              </div>

              <OrderTimeline status={order.status} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
