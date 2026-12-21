import { useEffect, useState } from 'react';
import { FiDownload, FiEye, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../../services/axios.js';
import { formatBDT } from '../../utils/currency.js';

const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [courierName, setCourierName] = useState('Steadfast');
  const [trackingCodeInput, setTrackingCodeInput] = useState('');
  const [dispatching, setDispatching] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/orders', {
        params: { status: statusFilter, search, limit: 30 },
      });
      setOrders(data.orders || []);
    } catch {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter, search]);

  const handleStatusChange = async (orderNumber, status) => {
    try {
      await api.patch(`/admin/orders/${orderNumber}/status`, { status });
      toast.success(`Order ${orderNumber} updated to ${status}`);
      await loadOrders();
    } catch {
      toast.error('Failed to update order status');
    }
  };

  const handleViewDetail = async (orderNumber) => {
    try {
      const { data } = await api.get(`/admin/orders/${orderNumber}`);
      setSelectedOrder(data);
    } catch {
      toast.error('Could not load order details');
    }
  };

  const handlePrintInvoice = async (orderNumber) => {
    try {
      const res = await api.get(`/admin/orders/${orderNumber}/invoice`, {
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
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-gray-900">Orders</h1>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order #, name, phone..."
            className="rounded border border-gray-300 bg-white px-3 py-1.5 text-xs focus:border-accent focus:outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded border border-gray-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-gray-200 bg-gray-50 text-gray-700">
            <tr>
              <th className="px-3 py-2.5">Order #</th>
              <th className="px-3 py-2.5">Customer</th>
              <th className="px-3 py-2.5">Total</th>
              <th className="px-3 py-2.5">Payment</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-gray-500">
                  Loading orders...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-gray-500">
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-3 py-2.5 font-bold text-navy">{o.order_number}</td>
                  <td className="px-3 py-2.5">
                    <div className="font-semibold text-gray-900">{o.shipping_name}</div>
                    <div className="text-[11px] text-gray-500">{o.shipping_phone}</div>
                  </td>
                  <td className="px-3 py-2.5 font-bold text-navy">{formatBDT(o.total)}</td>
                  <td className="px-3 py-2.5 uppercase text-gray-600">
                    {o.payment_method} ({o.payment_status})
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      value={o.status}
                      onChange={(e) => handleStatusChange(o.order_number, e.target.value)}
                      className="rounded border border-gray-300 bg-white px-2 py-1 text-xs capitalize"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleViewDetail(o.order_number)}
                      className="mr-2 rounded p-1 text-navy hover:bg-gray-100"
                      title="View Details"
                    >
                      <FiEye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrintInvoice(o.order_number)}
                      className="rounded p-1 text-gray-700 hover:bg-gray-100"
                      title="Print Invoice / Packing Slip"
                    >
                      <FiDownload className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded border border-gray-300 bg-white p-5 shadow-md">
            <div className="mb-3 flex items-center justify-between border-b border-gray-200 pb-2.5">
              <h2 className="text-sm font-bold text-gray-900">
                Order #{selectedOrder.order.order_number}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded p-1 text-gray-500 hover:bg-gray-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="rounded border border-gray-200 bg-gray-50 p-3">
                <div className="font-bold text-gray-900">{selectedOrder.order.shipping_name}</div>
                <div>{selectedOrder.order.shipping_phone}</div>
                <div>
                  {selectedOrder.order.shipping_address}, {selectedOrder.order.shipping_upazila},{' '}
                  {selectedOrder.order.shipping_district}, {selectedOrder.order.shipping_division}
                </div>
              </div>

              {selectedOrder.order.payment_method === 'manual' && (
                <div className="rounded border border-amber-200 bg-amber-50 p-3">
                  <div className="font-bold text-navy">Manual Payment Details</div>
                  <div>Account: {selectedOrder.order.payment_provider || '-'}</div>
                  <div>Sender: {selectedOrder.order.payment_sender_number || '-'}</div>
                  <div>TrxID: <strong>{selectedOrder.order.payment_trx_id || '-'}</strong></div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="font-semibold">Payment Status:</span>
                    <select
                      value={selectedOrder.order.payment_status}
                      onChange={async (e) => {
                        const nextPay = e.target.value;
                        await api.patch(`/admin/orders/${selectedOrder.order.order_number}/status`, {
                          status: selectedOrder.order.status,
                          payment_status: nextPay,
                        });
                        toast.success('Payment status updated');
                        await handleViewDetail(selectedOrder.order.order_number);
                        await loadOrders();
                      }}
                      className="rounded border border-gray-300 bg-white px-2 py-1 text-xs capitalize"
                    >
                      <option value="pending">pending</option>
                      <option value="paid">paid</option>
                      <option value="failed">failed</option>
                      <option value="refunded">refunded</option>
                    </select>
                  </div>
                </div>
              )}

              <ul className="divide-y divide-gray-200 rounded border border-gray-200">
                {selectedOrder.items.map((item) => (
                  <li key={item.id} className="flex justify-between px-3 py-2">
                    <span>
                      {item.product_name} &times; {item.quantity}
                    </span>
                    <span className="font-bold text-navy">{formatBDT(item.total_price)}</span>
                  </li>
                ))}
              </ul>

              <div className="flex justify-between border-t border-gray-200 pt-2 text-sm font-bold text-navy">
                <span>Total</span>
                <span>{formatBDT(selectedOrder.order.total)}</span>
              </div>

              {/* Courier Dispatch (Steadfast / Pathao / RedX) */}
              <div className="rounded border border-gray-200 bg-gray-50 p-3">
                <div className="mb-1.5 font-bold text-gray-900">
                  Courier Dispatch (Steadfast / Pathao / RedX)
                </div>
                {selectedOrder.order.courier_name && (
                  <div className="mb-2 text-emerald-700">
                    Dispatched via <strong>{selectedOrder.order.courier_name}</strong> &middot; Tracking:{' '}
                    <strong className="font-mono">{selectedOrder.order.courier_tracking_code}</strong>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <select
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="Steadfast">Steadfast</option>
                    <option value="Pathao">Pathao</option>
                    <option value="RedX">RedX</option>
                  </select>
                  <input
                    type="text"
                    value={trackingCodeInput}
                    onChange={(e) => setTrackingCodeInput(e.target.value)}
                    placeholder="Tracking ID (optional auto)"
                    className="flex-1 rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={dispatching}
                    onClick={async () => {
                      setDispatching(true);
                      try {
                        const res = await api.post(
                          `/admin/orders/${selectedOrder.order.order_number}/courier`,
                          { courier_name: courierName, tracking_code: trackingCodeInput }
                        );
                        toast.success(res.data.message);
                        setTrackingCodeInput('');
                        await handleViewDetail(selectedOrder.order.order_number);
                        await loadOrders();
                      } catch (error) {
                        toast.error(error.response?.data?.message || 'Dispatch failed');
                      } finally {
                        setDispatching(false);
                      }
                    }}
                    className="rounded bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-light disabled:opacity-60"
                  >
                    {dispatching ? '...' : 'Dispatch'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
