import { useEffect, useState } from 'react';
import { FiEdit2, FiPlus, FiTrash2, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../../services/axios.js';

const EMPTY_FORM = {
  provider_name: '',
  account_number: '',
  account_type: 'Personal',
  instructions: '',
  sort_order: 0,
  is_active: true,
};

export default function AdminPaymentMethodsPage() {
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadMethods = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/payment-methods');
      setMethods(data.methods || []);
    } catch {
      toast.error('Failed to load payment methods');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMethods();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (m) => {
    setEditingId(m.id);
    setForm({
      provider_name: m.provider_name,
      account_number: m.account_number,
      account_type: m.account_type || 'Personal',
      instructions: m.instructions || '',
      sort_order: m.sort_order || 0,
      is_active: Boolean(m.is_active),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, sort_order: Number(form.sort_order) || 0 };
      if (editingId) {
        await api.put(`/admin/payment-methods/${editingId}`, payload);
        toast.success('Payment method updated');
      } else {
        await api.post('/admin/payment-methods', payload);
        toast.success('Payment method added');
      }
      setModalOpen(false);
      await loadMethods();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save payment method');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this payment method?')) return;
    try {
      await api.delete(`/admin/payment-methods/${id}`);
      toast.success('Deleted');
      await loadMethods();
    } catch {
      toast.error('Could not delete payment method');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Payment Methods (bKash / Nagad / Bank)</h1>
          <p className="text-xs text-gray-500">
            Add your mobile banking or bank account numbers here. Active methods appear at Checkout.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex items-center gap-1 rounded bg-accent px-3 py-1.5 text-xs font-semibold text-navy hover:bg-accent-hover"
        >
          <FiPlus className="h-4 w-4" />
          Add Payment Account
        </button>
      </div>

      <div className="overflow-x-auto rounded border border-gray-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-gray-200 bg-gray-50 text-gray-700">
            <tr>
              <th className="px-3 py-2.5">Provider</th>
              <th className="px-3 py-2.5">Account Number</th>
              <th className="px-3 py-2.5">Type</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : methods.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-gray-500">
                  No manual payment accounts added yet. Click &ldquo;Add Payment Account&rdquo; to add bKash, Nagad, Rocket, or Bank details.
                </td>
              </tr>
            ) : (
              methods.map((m) => (
                <tr key={m.id}>
                  <td className="px-3 py-2.5 font-semibold text-gray-900">{m.provider_name}</td>
                  <td className="px-3 py-2.5 font-mono text-navy">{m.account_number}</td>
                  <td className="px-3 py-2.5">{m.account_type}</td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                        m.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {m.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(m)}
                      className="mr-2 rounded p-1 text-navy hover:bg-gray-100"
                    >
                      <FiEdit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(m.id)}
                      className="rounded p-1 text-red-600 hover:bg-red-50"
                    >
                      <FiTrash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="animate-scale-in w-full max-w-md rounded border border-gray-300 bg-white p-5 shadow-md">
            <div className="mb-3 flex items-center justify-between border-b border-gray-200 pb-2">
              <h2 className="text-sm font-bold text-gray-900">
                {editingId ? 'Edit Payment Account' : 'Add Payment Account'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-gray-500 hover:bg-gray-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Provider Name * (e.g. bKash, Nagad, Rocket, City Bank)
                </label>
                <input
                  required
                  value={form.provider_name}
                  onChange={(e) => setForm((f) => ({ ...f, provider_name: e.target.value }))}
                  placeholder="bKash"
                  className="w-full rounded border border-gray-300 px-2.5 py-1.5"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Account / Mobile Number *
                </label>
                <input
                  required
                  value={form.account_number}
                  onChange={(e) => setForm((f) => ({ ...f, account_number: e.target.value }))}
                  placeholder="017XXXXXXXX"
                  className="w-full rounded border border-gray-300 px-2.5 py-1.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">Account Type</label>
                  <select
                    value={form.account_type}
                    onChange={(e) => setForm((f) => ({ ...f, account_type: e.target.value }))}
                    className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5"
                  >
                    <option value="Personal">Personal</option>
                    <option value="Merchant">Merchant</option>
                    <option value="Agent">Agent</option>
                    <option value="Bank">Bank Account</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-gray-700">Sort Order</label>
                  <input
                    type="number"
                    value={form.sort_order}
                    onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
                    className="w-full rounded border border-gray-300 px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Payment Instructions (shown to customer)
                </label>
                <textarea
                  rows={2}
                  value={form.instructions}
                  onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
                  placeholder="Send Money to this number and enter your sender number & TrxID below."
                  className="w-full rounded border border-gray-300 p-2"
                />
              </div>

              <label className="flex items-center gap-2 font-semibold text-gray-700">
                <input
                  type="checkbox"
                  checked={Boolean(form.is_active)}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                  className="accent-accent"
                />
                <span>Active (visible at checkout)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded border border-gray-300 px-4 py-1.5 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-accent px-4 py-1.5 font-semibold text-navy hover:bg-accent-hover"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
