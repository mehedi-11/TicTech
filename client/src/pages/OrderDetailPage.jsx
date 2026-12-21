import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiDownload, FiRefreshCw, FiRotateCcw, FiXCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/axios.js';
import { formatBDT } from '../utils/currency.js';
import OrderTimeline from '../components/OrderTimeline.jsx';
import { useCartStore } from '../store/cartStore.js';

export default function OrderDetailPage() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const fetchCart = useCartStore((s) => s.fetchCart);
  const openDrawer = useCartStore((s) => s.openDrawer);

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [busyAction, setBusyAction] = useState('');

  const loadOrder = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/orders/${orderNumber}`);
      setData(res.data);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [orderNumber]);

  const handleDownloadInvoice = async () => {
    setBusyAction('invoice');
    try {
      const res = await api.get(`/orders/${orderNumber}/invoice`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `TicTech-Invoice-${orderNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not download invoice');
    } finally {
      setBusyAction('');
    }
  };

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setBusyAction('cancel');
    try {
      const res = await api.post(`/orders/${orderNumber}/cancel`);
      setData(res.data);
      toast.success('Order cancelled');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not cancel order');
    } finally {
      setBusyAction('');
    }
  };

  const handleReorder = async () => {
    setBusyAction('reorder');
    try {
      await api.post(`/orders/${orderNumber}/reorder`);
      await fetchCart();
      openDrawer();
      toast.success('Order items added to your cart');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not reorder items');
    } finally {
      setBusyAction('');
    }
  };

  const handleRetryPayment = async () => {
    setBusyAction('retry');
    try {
      const res = await api.post('/payment/sslcommerz/init', { orderNumber });
      window.location.href = res.data.gatewayUrl;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not restart payment');
      setBusyAction('');
    }
  };

  if (loading) {
    return (
      <div className="rounded border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
        Loading order details...
      </div>
    );
  }

  if (!data?.order) {
    return (
      <div className="rounded border border-gray-200 bg-white p-8 text-center">
        <h1 className="text-lg font-bold text-gray-900">Order not found</h1>
        <Link
          to="/orders"
          className="mt-3 inline-block rounded bg-accent px-4 py-2 text-xs font-semibold text-navy"
        >
          Back to My Orders
        </Link>
      </div>
    );
  }

  const { order, items = [] } = data;
  const canCancel = order.status === 'pending' || order.status === 'confirmed';
  const canRetryPayment =
    order.payment_method === 'sslcommerz' &&
    order.payment_status !== 'paid' &&
    order.status !== 'cancelled';

  return (
    <section className="space-y-4 rounded border border-gray-200 bg-white p-4 md:p-5">
      {/* Header + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
        <div>
          <Link to="/orders" className="text-xs font-medium text-gray-500 hover:text-navy">
            &larr; Back to My Orders
          </Link>
          <h1 className="mt-1 text-base font-bold text-gray-900 md:text-lg">
            Order #{order.order_number}
          </h1>
          <p className="text-xs text-gray-500">
            Placed on {new Date(order.created_at).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyAction === 'invoice'}
            onClick={handleDownloadInvoice}
            className="flex items-center gap-1.5 rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-800 hover:bg-gray-50"
          >
            <FiDownload className="h-3.5 w-3.5" />
            {busyAction === 'invoice' ? 'Downloading...' : 'Invoice (PDF)'}
          </button>

          <button
            type="button"
            disabled={busyAction === 'reorder'}
            onClick={handleReorder}
            className="flex items-center gap-1.5 rounded bg-accent px-3 py-1.5 text-xs font-semibold text-navy hover:bg-accent-hover"
          >
            <FiRotateCcw className="h-3.5 w-3.5" />
            Reorder
          </button>

          {canRetryPayment && (
            <button
              type="button"
              disabled={busyAction === 'retry'}
              onClick={handleRetryPayment}
              className="flex items-center gap-1.5 rounded bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-light"
            >
              <FiRefreshCw className="h-3.5 w-3.5" />
              Pay Now
            </button>
          )}

          {canCancel && (
            <button
              type="button"
              disabled={busyAction === 'cancel'}
              onClick={handleCancelOrder}
              className="flex items-center gap-1.5 rounded border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <FiXCircle className="h-3.5 w-3.5" />
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {/* Status Timeline */}
      <div className="rounded border border-gray-200 bg-gray-50 p-3">
        <div className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-600">
          Order Status
        </div>
        <OrderTimeline status={order.status} />
        {order.courier_name && (
          <div className="mt-2 text-xs text-emerald-800">
            Courier: <strong>{order.courier_name}</strong> &middot; Tracking:{' '}
            <strong className="font-mono">{order.courier_tracking_code}</strong>
          </div>
        )}
      </div>

      {/* Address & Payment */}
      <div className="grid gap-3 text-xs sm:grid-cols-2">
        <div className="rounded border border-gray-200 p-3">
          <div className="font-bold text-gray-900">Shipping Address</div>
          <div className="mt-1 font-medium text-gray-800">{order.shipping_name}</div>
          <div className="text-gray-600">{order.shipping_phone}</div>
          <div className="mt-0.5 text-gray-600">
            {order.shipping_address}, {order.shipping_upazila},{' '}
            {order.shipping_district}, {order.shipping_division}
          </div>
        </div>

        <div className="rounded border border-gray-200 p-3">
          <div className="font-bold text-gray-900">Payment Summary</div>
          <div className="mt-1 flex justify-between text-gray-600">
            <span>Method</span>
            <strong className="uppercase text-gray-900">{order.payment_method}</strong>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Payment Status</span>
            <strong className="capitalize text-gray-900">{order.payment_status}</strong>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Subtotal</span>
            <span>{formatBDT(order.subtotal)}</span>
          </div>
          {Number(order.discount_amount) > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount</span>
              <span>-{formatBDT(order.discount_amount)}</span>
            </div>
          )}
          <div className="flex justify-between text-gray-600">
            <span>Delivery Fee</span>
            <span>{formatBDT(order.shipping_fee)}</span>
          </div>
          <div className="mt-1 flex justify-between border-t border-gray-200 pt-1 text-sm font-bold text-navy">
            <span>Total</span>
            <span>{formatBDT(order.total)}</span>
          </div>
        </div>
      </div>

      {/* Items */}
      <div>
        <h2 className="mb-2 text-sm font-bold text-gray-900">Order Items</h2>
        <div className="overflow-x-auto rounded border border-gray-200">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-gray-200 bg-gray-50 text-gray-700">
              <tr>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="px-3 py-2 text-right">Unit Price</th>
                <th className="px-3 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2.5">
                    <div className="font-semibold text-gray-900">{item.product_name}</div>
                    {item.variant_label && (
                      <div className="text-[11px] text-gray-500">{item.variant_label}</div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right">{item.quantity}</td>
                  <td className="px-3 py-2.5 text-right">{formatBDT(item.unit_price)}</td>
                  <td className="px-3 py-2.5 text-right font-bold text-navy">
                    {formatBDT(item.total_price)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
