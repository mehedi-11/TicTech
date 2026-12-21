import { useEffect, useState } from 'react';
import { FiEdit2, FiPlus, FiTrash2, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../../services/axios.js';

const RESOURCE_CONFIG = {
  categories: {
    title: 'Categories',
    endpoint: '/admin/categories',
    listKey: 'categories',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'slug', label: 'Slug', required: true },
      { key: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 0 },
      { key: 'is_active', label: 'Active', type: 'checkbox', defaultValue: true },
    ],
  },
  brands: {
    title: 'Brands',
    endpoint: '/admin/brands',
    listKey: 'brands',
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'slug', label: 'Slug', required: true },
      { key: 'description', label: 'Description' },
      { key: 'is_active', label: 'Active', type: 'checkbox', defaultValue: true },
    ],
  },
  banners: {
    title: 'Banners',
    endpoint: '/admin/banners',
    listKey: 'banners',
    fields: [
      { key: 'title', label: 'Title', required: true },
      { key: 'subtitle', label: 'Subtitle' },
      { key: 'image_url', label: 'Image URL', required: true },
      { key: 'link_url', label: 'Link URL' },
      { key: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 0 },
      { key: 'is_active', label: 'Active', type: 'checkbox', defaultValue: true },
    ],
  },
  coupons: {
    title: 'Coupons',
    endpoint: '/admin/coupons',
    listKey: 'coupons',
    fields: [
      { key: 'code', label: 'Code', required: true },
      {
        key: 'discount_type',
        label: 'Type',
        type: 'select',
        options: ['percentage', 'fixed'],
        defaultValue: 'percentage',
      },
      { key: 'discount_value', label: 'Value', type: 'number', required: true },
      { key: 'min_order_amount', label: 'Min Order (BDT)', type: 'number', defaultValue: 0 },
      { key: 'max_discount_amount', label: 'Max Discount (BDT)', type: 'number' },
      { key: 'is_active', label: 'Active', type: 'checkbox', defaultValue: true },
    ],
  },
};

export default function AdminCatalogCrudPage({ resourceType }) {
  const cfg = RESOURCE_CONFIG[resourceType];
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({});

  const loadItems = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(cfg.endpoint);
      setItems(data[cfg.listKey] || []);
    } catch {
      toast.error(`Failed to load ${cfg.title.toLowerCase()}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, [resourceType]);

  const openCreate = () => {
    setEditingId(null);
    const initial = {};
    cfg.fields.forEach((f) => {
      initial[f.key] = f.defaultValue ?? '';
    });
    setForm(initial);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    const next = {};
    cfg.fields.forEach((f) => {
      next[f.key] =
        f.type === 'checkbox'
          ? Boolean(item[f.key])
          : item[f.key] ?? f.defaultValue ?? '';
    });
    setForm(next);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = { ...form };
    cfg.fields.forEach((f) => {
      if (f.type === 'number') {
        payload[f.key] = payload[f.key] === '' ? null : Number(payload[f.key]);
      }
    });

    try {
      if (editingId) {
        await api.put(`${cfg.endpoint}/${editingId}`, payload);
        toast.success(`${cfg.title.slice(0, -1)} updated`);
      } else {
        await api.post(cfg.endpoint, payload);
        toast.success(`${cfg.title.slice(0, -1)} created`);
      }
      setModalOpen(false);
      await loadItems();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Save failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this item?')) return;
    try {
      await api.delete(`${cfg.endpoint}/${id}`);
      toast.success('Deleted');
      await loadItems();
    } catch {
      toast.error('Cannot delete item (may be in use)');
    }
  };

  const primaryCol = cfg.fields[0].key;
  const secondaryCol = cfg.fields[1].key;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900">{cfg.title}</h1>
        <button
          type="button"
          onClick={openCreate}
          className="flex items-center gap-1 rounded bg-accent px-3 py-1.5 text-xs font-semibold text-navy hover:bg-accent-hover"
        >
          <FiPlus className="h-4 w-4" />
          Add New
        </button>
      </div>

      <div className="overflow-x-auto rounded border border-gray-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-gray-200 bg-gray-50 text-gray-700">
            <tr>
              <th className="px-3 py-2.5">{cfg.fields[0].label}</th>
              <th className="px-3 py-2.5">{cfg.fields[1].label}</th>
              <th className="px-3 py-2.5">Active</th>
              <th className="px-3 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-gray-500">
                  No records found.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2.5 font-semibold text-gray-900">
                    {item[primaryCol]}
                  </td>
                  <td className="px-3 py-2.5 text-gray-600">{item[secondaryCol]}</td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                        item.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {item.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="mr-2 rounded p-1 text-navy hover:bg-gray-100"
                    >
                      <FiEdit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded border border-gray-300 bg-white p-5 shadow-md">
            <div className="mb-3 flex items-center justify-between border-b border-gray-200 pb-2">
              <h2 className="text-sm font-bold text-gray-900">
                {editingId ? 'Edit' : 'Create'} {cfg.title.slice(0, -1)}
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
              {cfg.fields.map((f) => (
                <div key={f.key}>
                  {f.type === 'checkbox' ? (
                    <label className="flex items-center gap-2 font-semibold text-gray-700">
                      <input
                        type="checkbox"
                        checked={Boolean(form[f.key])}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, [f.key]: e.target.checked }))
                        }
                        className="accent-accent"
                      />
                      <span>{f.label}</span>
                    </label>
                  ) : f.type === 'select' ? (
                    <>
                      <label className="mb-1 block font-semibold text-gray-700">
                        {f.label}
                      </label>
                      <select
                        value={form[f.key] ?? ''}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, [f.key]: e.target.value }))
                        }
                        className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5"
                      >
                        {f.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </>
                  ) : (
                    <>
                      <label className="mb-1 block font-semibold text-gray-700">
                        {f.label} {f.required ? '*' : ''}
                      </label>
                      <input
                        type={f.type || 'text'}
                        required={f.required}
                        value={form[f.key] ?? ''}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, [f.key]: e.target.value }))
                        }
                        className="w-full rounded border border-gray-300 px-2.5 py-1.5"
                      />
                    </>
                  )}
                </div>
              ))}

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
