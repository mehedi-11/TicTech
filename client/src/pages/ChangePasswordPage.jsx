import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/axios.js';

export default function ChangePasswordPage() {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      toast.error('New password and confirmation do not match');
      return;
    }

    setSubmitting(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success('Password changed successfully');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not change password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded border border-gray-200 bg-white p-4 md:p-5">
      <h1 className="border-b border-gray-200 pb-2.5 text-base font-bold text-gray-900 md:text-lg">
        Change Password
      </h1>

      <form onSubmit={handleSubmit} className="mt-4 max-w-md space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Current Password
          </label>
          <input
            type="password"
            required
            value={form.currentPassword}
            onChange={(e) =>
              setForm((p) => ({ ...p, currentPassword: e.target.value }))
            }
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            New Password
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={form.newPassword}
            onChange={(e) =>
              setForm((p) => ({ ...p, newPassword: e.target.value }))
            }
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Confirm New Password
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={form.confirmPassword}
            onChange={(e) =>
              setForm((p) => ({ ...p, confirmPassword: e.target.value }))
            }
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-accent px-5 py-2 text-xs font-semibold text-navy transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60 sm:text-sm"
        >
          {submitting ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </section>
  );
}
