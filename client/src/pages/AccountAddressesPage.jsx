import { useEffect, useMemo, useState } from 'react';
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/axios.js';

const EMPTY_FORM = {
  fullName: '',
  phone: '',
  division: '',
  district: '',
  upazila: '',
  streetAddress: '',
  postalCode: '',
  isDefault: false,
};

export default function AccountAddressesPage() {
  const [addresses, setAddresses] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [addrRes, locRes] = await Promise.all([
        api.get('/addresses'),
        api.get('/locations'),
      ]);
      setAddresses(addrRes.data.addresses || []);
      setLocations(locRes.data.locations || []);
    } catch {
      toast.error('Could not load addresses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const divisions = useMemo(
    () => [...new Set(locations.map((l) => l.division))],
    [locations]
  );
  const districts = useMemo(
    () => [
      ...new Set(
        locations
          .filter((l) => l.division === form.division)
          .map((l) => l.district)
      ),
    ],
    [locations, form.division]
  );
  const upazilas = useMemo(
    () =>
      locations
        .filter(
          (l) => l.division === form.division && l.district === form.district
        )
        .map((l) => l.upazila),
    [locations, form.division, form.district]
  );

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const handleOpenEdit = (addr) => {
    setEditingId(addr.id);
    setForm({
      fullName: addr.full_name,
      phone: addr.phone,
      division: addr.division,
      district: addr.district,
      upazila: addr.upazila,
      streetAddress: addr.street_address,
      postalCode: addr.postal_code || '',
      isDefault: Boolean(addr.is_default),
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/addresses/${editingId}`, form);
        toast.success('Address updated');
      } else {
        await api.post('/addresses', form);
        toast.success('Address added');
      }
      setShowForm(false);
      await loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save address');
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await api.patch(`/addresses/${id}/default`);
      toast.success('Default address updated');
      await loadData();
    } catch {
      toast.error('Could not update default address');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/addresses/${id}`);
      toast.success('Address deleted');
      await loadData();
    } catch {
      toast.error('Could not delete address');
    }
  };

  return (
    <section className="space-y-4 rounded border border-gray-200 bg-white p-4 md:p-5">
      <div className="flex items-center justify-between border-b border-gray-200 pb-2.5">
        <h1 className="text-base font-bold text-gray-900 md:text-lg">
          Saved Addresses
        </h1>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="flex items-center gap-1 rounded bg-accent px-3 py-1.5 text-xs font-semibold text-navy hover:bg-accent-hover"
        >
          <FiPlus className="h-3.5 w-3.5" />
          Add Address
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid gap-3 rounded border border-gray-200 bg-gray-50 p-4 sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Phone (01XXXXXXXXX) *
            </label>
            <input
              type="tel"
              required
              pattern="^01[3-9][0-9]{8}$"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Division *
            </label>
            <select
              required
              value={form.division}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  division: e.target.value,
                  district: '',
                  upazila: '',
                }))
              }
              className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none"
            >
              <option value="">Select Division</option>
              {divisions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              District *
            </label>
            <select
              required
              disabled={!form.division}
              value={form.district}
              onChange={(e) =>
                setForm((p) => ({ ...p, district: e.target.value, upazila: '' }))
              }
              className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none disabled:bg-gray-100"
            >
              <option value="">Select District</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Upazila / Thana *
            </label>
            <select
              required
              disabled={!form.district}
              value={form.upazila}
              onChange={(e) => setForm((p) => ({ ...p, upazila: e.target.value }))}
              className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none disabled:bg-gray-100"
            >
              <option value="">Select Upazila</option>
              {upazilas.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Postal Code
            </label>
            <input
              type="text"
              value={form.postalCode}
              onChange={(e) => setForm((p) => ({ ...p, postalCode: e.target.value }))}
              className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Street Address *
            </label>
            <input
              type="text"
              required
              minLength={5}
              value={form.streetAddress}
              onChange={(e) =>
                setForm((p) => ({ ...p, streetAddress: e.target.value }))
              }
              className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-700 sm:col-span-2">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm((p) => ({ ...p, isDefault: e.target.checked }))}
              className="rounded border-gray-300 accent-accent"
            />
            <span>Set as default delivery address</span>
          </label>

          <div className="flex gap-2 sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-accent px-4 py-2 text-xs font-semibold text-navy hover:bg-accent-hover disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Address' : 'Save Address'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-6 text-center text-xs text-gray-500">Loading addresses...</div>
      ) : addresses.length === 0 ? (
        <div className="rounded border border-gray-200 bg-gray-50 py-8 text-center text-xs text-gray-500">
          No saved addresses yet. Add one for faster checkout.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {addresses.map((addr) => (
            <article
              key={addr.id}
              className={`rounded border p-3.5 text-xs ${
                addr.is_default ? 'border-accent bg-amber-50' : 'border-gray-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-gray-900">{addr.full_name}</div>
                  <div className="text-gray-600">{addr.phone}</div>
                </div>
                {addr.is_default === 1 && (
                  <span className="rounded bg-navy px-2 py-0.5 text-[10px] font-bold text-white">
                    DEFAULT
                  </span>
                )}
              </div>

              <div className="mt-2 text-gray-700">
                {addr.street_address}, {addr.upazila}, {addr.district}, {addr.division}
                {addr.postal_code ? ` - ${addr.postal_code}` : ''}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-gray-200 pt-2">
                <button
                  type="button"
                  onClick={() => handleOpenEdit(addr)}
                  className="flex items-center gap-1 font-semibold text-navy hover:underline"
                >
                  <FiEdit2 className="h-3 w-3" />
                  Edit
                </button>
                {addr.is_default !== 1 && (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(addr.id)}
                    className="font-semibold text-accent-hover hover:underline"
                  >
                    Set as Default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(addr.id)}
                  className="ml-auto flex items-center gap-1 font-semibold text-red-600 hover:underline"
                >
                  <FiTrash2 className="h-3 w-3" />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
