import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/axios.js';
import { useAuthStore } from '../store/authStore.js';

export default function AccountProfilePage() {
  const { user, fetchMe } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', { name, phone });
      await fetchMe();
      toast.success('Profile updated');
    } catch (error) {
      const apiErr = error.response?.data;
      const firstErr = apiErr?.errors
        ? Object.values(apiErr.errors).flat()[0]
        : null;
      toast.error(firstErr || apiErr?.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded border border-gray-200 bg-white p-4 md:p-5">
        <h1 className="border-b border-gray-200 pb-2.5 text-base font-bold text-gray-900 md:text-lg">
          Profile Information
        </h1>

        <form onSubmit={handleSubmit} className="mt-4 max-w-md space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Email Address
            </label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full rounded border border-gray-200 bg-gray-100 px-3 py-2 text-sm text-gray-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Bangladeshi Phone Number (01XXXXXXXXX)
            </label>
            <input
              type="tel"
              required
              pattern="^01[3-9][0-9]{8}$"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded bg-accent px-5 py-2 text-xs font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60 sm:text-sm"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Link
          to="/orders"
          className="rounded border border-gray-200 bg-white p-3.5 text-xs transition-colors duration-150 hover:border-accent"
        >
          <div className="font-bold text-navy">Order History</div>
          <div className="mt-0.5 text-gray-500">Track, cancel, or download invoices</div>
        </Link>
        <Link
          to="/account/addresses"
          className="rounded border border-gray-200 bg-white p-3.5 text-xs transition-colors duration-150 hover:border-accent"
        >
          <div className="font-bold text-navy">Saved Addresses</div>
          <div className="mt-0.5 text-gray-500">Manage Dhaka &amp; nationwide addresses</div>
        </Link>
        <Link
          to="/wishlist"
          className="rounded border border-gray-200 bg-white p-3.5 text-xs transition-colors duration-150 hover:border-accent"
        >
          <div className="font-bold text-navy">My Wishlist</div>
          <div className="mt-0.5 text-gray-500">View your saved electronics</div>
        </Link>
      </section>
    </div>
  );
}
