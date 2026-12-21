import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/axios.js';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState({
    delivery_fee_inside_dhaka: '60',
    delivery_fee_outside_dhaka: '120',
    store_name: 'TicTech Bangladesh',
    store_phone: '01700000000',
    store_email: 'support@tictech.com.bd',
    store_address: 'Dhaka, Bangladesh',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/admin/settings')
      .then(({ data }) => {
        if (data.settings) {
          setSettings((prev) => ({ ...prev, ...data.settings }));
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', { settings });
      toast.success('Settings saved');
    } catch {
      toast.error('Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="max-w-xl rounded border border-gray-200 bg-white p-5">
      <h1 className="border-b border-gray-200 pb-2.5 text-lg font-bold text-gray-900">
        Store &amp; Delivery Settings
      </h1>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-semibold text-gray-700">
              Inside Dhaka Delivery Fee (BDT)
            </label>
            <input
              type="number"
              min="0"
              value={settings.delivery_fee_inside_dhaka}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  delivery_fee_inside_dhaka: e.target.value,
                }))
              }
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold text-gray-700">
              Outside Dhaka Delivery Fee (BDT)
            </label>
            <input
              type="number"
              min="0"
              value={settings.delivery_fee_outside_dhaka}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  delivery_fee_outside_dhaka: e.target.value,
                }))
              }
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-semibold text-gray-700">Store Name</label>
          <input
            type="text"
            value={settings.store_name}
            onChange={(e) => setSettings((s) => ({ ...s, store_name: e.target.value }))}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-semibold text-gray-700">Store Phone</label>
            <input
              type="text"
              value={settings.store_phone}
              onChange={(e) => setSettings((s) => ({ ...s, store_phone: e.target.value }))}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold text-gray-700">Store Email</label>
            <input
              type="email"
              value={settings.store_email}
              onChange={(e) => setSettings((s) => ({ ...s, store_email: e.target.value }))}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-semibold text-gray-700">Store Address</label>
          <input
            type="text"
            value={settings.store_address}
            onChange={(e) => setSettings((s) => ({ ...s, store_address: e.target.value }))}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded bg-accent px-5 py-2 text-sm font-semibold text-navy hover:bg-accent-hover disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </section>
  );
}
