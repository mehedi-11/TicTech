import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { FiAlertTriangle, FiRefreshCw } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/axios.js';
import { formatBDT } from '../utils/currency.js';

export default function PaymentFailedPage() {
  const { orderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const reason = searchParams.get('reason') || 'failed';

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get(`/orders/${orderNumber}`)
      .then(({ data }) => {
        if (active) setOrder(data.order);
      })
      .catch(() => {
        if (active) setOrder(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderNumber]);

  const handleRetryPayment = async () => {
    setRetrying(true);
    try {
      const { data } = await api.post('/payment/sslcommerz/init', {
        orderNumber,
      });
      window.location.href = data.gatewayUrl;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not restart payment');
      setRetrying(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
        Loading payment status...
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-lg space-y-4 rounded border border-gray-200 bg-white p-6 text-center">
      <FiAlertTriangle className="mx-auto h-12 w-12 text-red-600" />
      <h1 className="text-xl font-bold text-gray-900">
        {reason === 'cancelled' ? 'Payment Cancelled' : 'Payment Failed'}
      </h1>
      <p className="text-xs text-gray-600 sm:text-sm">
        {reason === 'cancelled'
          ? 'You cancelled the SSLCommerz payment session before completion.'
          : 'Your payment could not be verified or completed.'}
      </p>

      {order && (
        <div className="rounded border border-gray-200 bg-gray-50 p-3 text-xs">
          <div>
            Order Number: <strong className="text-navy">{order.order_number}</strong>
          </div>
          <div className="mt-1">
            Amount Due: <strong className="text-navy">{formatBDT(order.total)}</strong>
          </div>
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-3 pt-2">
        {order && order.payment_status !== 'paid' && (
          <button
            type="button"
            disabled={retrying}
            onClick={handleRetryPayment}
            className="flex items-center gap-1.5 rounded bg-accent px-5 py-2.5 text-xs font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60"
          >
            <FiRefreshCw className="h-3.5 w-3.5" />
            {retrying ? 'Redirecting...' : 'Retry Payment with SSLCommerz'}
          </button>
        )}

        <Link
          to="/orders"
          className="rounded border border-gray-300 bg-white px-4 py-2.5 text-xs font-semibold text-gray-800 hover:bg-gray-50"
        >
          View My Orders
        </Link>
      </div>
    </section>
  );
}
