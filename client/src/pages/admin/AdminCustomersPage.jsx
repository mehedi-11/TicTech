import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/axios.js';
import { formatBDT } from '../../utils/currency.js';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/customers');
      setCustomers(data.customers || []);
    } catch {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const toggleStatus = async (c) => {
    try {
      await api.patch(`/admin/customers/${c.id}/status`, {
        is_active: !c.is_active,
      });
      toast.success('Customer status updated');
      await loadCustomers();
    } catch {
      toast.error('Could not update customer');
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-bold text-gray-900">Customers ({customers.length})</h1>

      <div className="overflow-x-auto rounded border border-gray-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-gray-200 bg-gray-50 text-gray-700">
            <tr>
              <th className="px-3 py-2.5">Name</th>
              <th className="px-3 py-2.5">Email / Phone</th>
              <th className="px-3 py-2.5">Orders</th>
              <th className="px-3 py-2.5">Total Spent</th>
              <th className="px-3 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-gray-500">
                  Loading customers...
                </td>
              </tr>
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-gray-500">
                  No customers yet.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2.5 font-semibold text-gray-900">{c.name}</td>
                  <td className="px-3 py-2.5 text-gray-600">
                    <div>{c.email}</div>
                    <div>{c.phone || '-'}</div>
                  </td>
                  <td className="px-3 py-2.5">{c.order_count}</td>
                  <td className="px-3 py-2.5 font-bold text-navy">
                    {formatBDT(c.total_spent)}
                  </td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleStatus(c)}
                      className={`rounded px-2.5 py-1 text-[11px] font-semibold ${
                        c.is_active
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-red-50 text-red-700 hover:bg-red-100'
                      }`}
                    >
                      {c.is_active ? 'Active' : 'Suspended'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
