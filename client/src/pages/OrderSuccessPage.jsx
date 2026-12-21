import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiCheckCircle } from 'react-icons/fi';
import api from '../services/axios.js';
import { formatBDT } from '../utils/currency.js';

export default function OrderSuccessPage() {
  const { orderNumber } = useParams();
  const [loading, setLoading] = useState(true);
  const [orderData, setOrderData] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get(`/orders/${orderNumber}`)
      .then(({ data }) => {
        if (active) setOrderData(data);
      })
      .catch(() => {
        if (active) setOrderData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderNumber]);

  if (loading) {
    return (
      <div className="rounded border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
        Loading order confirmation...
      </div>
    );
  }

  if (!orderData?.order) {
    return (
      <div className="rounded border border-gray-200 bg-white p-8 text-center">
        <h1 className="text-lg font-bold text-gray-900">Order not found</h1>
        <Link
          to="/"
          className="mt-4 inline-block rounded bg-accent px-4 py-2 text-xs font-semibold text-navy"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const { order, items = [] } = orderData;

  return (
    <section className="mx-auto max-w-2xl space-y-4 rounded border border-gray-200 bg-white p-5 md:p-6">
      <div className="border-b border-gray-200 pb-4 text-center">
        <FiCheckCircle className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-2 text-xl font-bold text-gray-900">
          Thank You! Your Order is Confirmed
        </h1>
        <p className="mt-1 text-xs text-gray-600">
          Order Number:{' '}
          <strong className="rounded bg-gray-100 px-2 py-0.5 text-navy">
            {order.order_number}
          </strong>
        </p>
      </div>

      <div className="grid gap-3 rounded border border-gray-200 bg-gray-50 p-3.5 text-xs sm:grid-cols-2">
        <div>
          <div className="font-bold text-gray-900">Shipping Address</div>
          <div className="mt-1 text-gray-700">{order.shipping_name}</div>
          <div className="text-gray-600">{order.shipping_phone}</div>
          <div className="text-gray-600">
            {order.shipping_address}, {order.shipping_upazila},{' '}
            {order.shipping_district}, {order.shipping_division}
          </div>
        </div>
        <div>
          <div className="font-bold text-gray-900">Order Info</div>
          <div className="mt-1 text-gray-700">
            Payment Method: <strong className="uppercase">{order.payment_method}</strong>
          </div>
          <div className="text-gray-700">
            Payment Status:{' '}
            <strong
              className={`capitalize ${
                order.payment_status === 'paid' ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {order.payment_status}
            </strong>
          </div>
          <div className="text-gray-700">
            Order Status: <strong className="capitalize">{order.status}</strong>
          </div>
          <div className="text-gray-700">
            Total Payable: <strong className="text-navy">{formatBDT(order.total)}</strong>
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-bold text-gray-900">Items Ordered</h2>
        <ul className="divide-y divide-gray-200 rounded border border-gray-200 text-xs">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between px-3 py-2.5">
              <div>
                <div className="font-semibold text-gray-900">{item.product_name}</div>
                <div className="text-gray-500">
                  Qty: {item.quantity} &times; {formatBDT(item.unit_price)}
                </div>
              </div>
              <span className="font-bold text-navy">{formatBDT(item.total_price)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link
          to="/orders"
          className="rounded border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50"
        >
          View My Orders
        </Link>
        <Link
          to="/"
          className="rounded bg-accent px-5 py-2 text-xs font-semibold text-navy hover:bg-accent-hover"
        >
          Continue Shopping
        </Link>
      </div>
    </section>
  );
}
