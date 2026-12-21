import { useEffect, useState } from 'react';
import { FiDownload, FiEdit2, FiPlus, FiTrash2, FiUpload, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../../services/axios.js';
import { formatBDT } from '../../utils/currency.js';

const EMPTY_PRODUCT = {
  name: '',
  slug: '',
  description: '',
  price: '',
  discount_price: '',
  stock: 0,
  sku: '',
  brand_id: '',
  category_id: '',
  warranty_months: 12,
  warranty_type: 'official',
  condition_type: 'new',
  is_featured: false,
  status: 'active',
  preorder_release_date: '',
  images: [],
  specs: [{ spec_key: '', spec_value: '' }],
  variants: [],
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/products', {
        params: { search, limit: 30 },
      });
      setProducts(data.products || []);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([api.get('/admin/categories'), api.get('/admin/brands')])
      .then(([cRes, bRes]) => {
        setCategories(cRes.data.categories || []);
        setBrands(bRes.data.brands || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadProducts();
  }, [search]);

  const generateAutoSku = (categoryId) => {
    const cat = categories.find((c) => String(c.id) === String(categoryId));
    const prefix = (cat?.name || 'PRD').slice(0, 3).toUpperCase();
    const suffix = String(Date.now()).slice(-6);
    return `TT-${prefix}-${suffix}`;
  };

  const openCreate = () => {
    const defaultCatId = categories[0]?.id || '';
    setEditingId(null);
    setForm({
      ...EMPTY_PRODUCT,
      brand_id: brands[0]?.id || '',
      category_id: defaultCatId,
      sku: generateAutoSku(defaultCatId),
    });
    setModalOpen(true);
  };

  const openEdit = async (id) => {
    try {
      const { data } = await api.get(`/admin/products/${id}`);
      const p = data.product;
      setEditingId(id);
      setForm({
        name: p.name,
        slug: p.slug,
        description: p.description || '',
        price: p.price,
        discount_price: p.discount_price || '',
        stock: p.stock,
        sku: p.sku,
        brand_id: p.brand_id,
        category_id: p.category_id,
        warranty_months: p.warranty_months,
        warranty_type: p.warranty_type || 'official',
        condition_type: p.condition_type || 'new',
        is_featured: Boolean(p.is_featured),
        status: p.status,
        preorder_release_date: p.preorder_release_date ? String(p.preorder_release_date).slice(0, 10) : '',
        images: data.images || [],
        specs: data.specs?.length ? data.specs : [{ spec_key: '', spec_value: '' }],
        variants: data.variants || [],
      });
      setModalOpen(true);
    } catch {
      toast.error('Could not load product details');
    }
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const formData = new FormData();
    files.forEach((f) => formData.append('images', f));

    setUploading(true);
    try {
      const { data } = await api.post('/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploaded = (data.files || []).map((f, idx) => ({
        image_url: f.url,
        alt_text: form.name || f.originalName,
        is_primary: form.images.length === 0 && idx === 0,
      }));
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploaded] }));
      toast.success(`${uploaded.length} image(s) uploaded`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        discount_price: form.discount_price ? Number(form.discount_price) : null,
        stock: Number(form.stock),
        brand_id: Number(form.brand_id),
        category_id: Number(form.category_id),
        warranty_months: Number(form.warranty_months),
        specs: form.specs.filter((s) => s.spec_key.trim() && s.spec_value.trim()),
        variants: form.variants.filter((v) => v.sku.trim() && v.price),
      };

      if (editingId) {
        await api.put(`/admin/products/${editingId}`, payload);
        toast.success('Product updated');
      } else {
        await api.post('/admin/products', payload);
        toast.success('Product created');
      }
      setModalOpen(false);
      await loadProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save product');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStock = async (id, nextStock) => {
    try {
      await api.patch(`/admin/products/${id}/stock`, { stock: Math.max(0, nextStock) });
      toast.success('Stock updated');
      await loadProducts();
    } catch {
      toast.error('Stock update failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      const { data } = await api.delete(`/admin/products/${id}`);
      toast.success(data.message);
      await loadProducts();
    } catch {
      toast.error('Could not delete product');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-gray-900">Products</h1>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, SKU, brand..."
            className="rounded border border-gray-300 bg-white px-3 py-1.5 text-xs focus:border-accent focus:outline-none"
          />
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await api.get('/admin/products/export/csv', { responseType: 'blob' });
                const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
                const a = document.createElement('a');
                a.href = url;
                a.setAttribute('download', 'tictech-products.csv');
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
              } catch {
                toast.error('CSV export failed');
              }
            }}
            className="flex items-center gap-1 rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-800 hover:bg-gray-50"
          >
            <FiDownload className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setCsvModalOpen(true)}
            className="flex items-center gap-1 rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-800 hover:bg-gray-50"
          >
            <FiUpload className="h-3.5 w-3.5" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-1 rounded bg-accent px-3 py-1.5 text-xs font-semibold text-navy hover:bg-accent-hover"
          >
            <FiPlus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded border border-gray-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-gray-200 bg-gray-50 text-gray-700">
            <tr>
              <th className="px-3 py-2.5">Product</th>
              <th className="px-3 py-2.5">SKU</th>
              <th className="px-3 py-2.5">Price</th>
              <th className="px-3 py-2.5">Stock</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-gray-500">
                  Loading products...
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2.5">
                    <div className="font-semibold text-gray-900">{p.name}</div>
                    <div className="text-[11px] text-gray-500">
                      {p.brand_name} &middot; {p.category_name}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-gray-600">{p.sku}</td>
                  <td className="px-3 py-2.5 font-semibold text-navy">
                    {formatBDT(p.discount_price || p.price)}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleQuickStock(p.id, Number(p.stock) - 1)}
                        className="rounded border border-gray-300 px-1.5 py-0.5 hover:bg-gray-100"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-semibold">{p.stock}</span>
                      <button
                        type="button"
                        onClick={() => handleQuickStock(p.id, Number(p.stock) + 1)}
                        className="rounded border border-gray-300 px-1.5 py-0.5 hover:bg-gray-100"
                      >
                        +
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-gray-700">
                      {p.status}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(p.id)}
                      className="mr-2 rounded p-1 text-navy hover:bg-gray-100"
                      aria-label="Edit product"
                    >
                      <FiEdit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="rounded p-1 text-red-600 hover:bg-red-50"
                      aria-label="Delete product"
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

      {/* Add/Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded border border-gray-300 bg-white p-5 shadow-md">
            <div className="mb-3 flex items-center justify-between border-b border-gray-200 pb-2.5">
              <h2 className="text-base font-bold text-gray-900">
                {editingId ? 'Edit Product' : 'Add Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-gray-500 hover:bg-gray-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold">Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((f) => ({
                        ...f,
                        name: val,
                        slug: editingId
                          ? f.slug
                          : val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                      }));
                    }}
                    className="w-full rounded border border-gray-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Slug *</label>
                  <input
                    required
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    className="w-full rounded border border-gray-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">SKU *</label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                    className="w-full rounded border border-gray-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Price (BDT) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    className="w-full rounded border border-gray-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Discount Price (BDT)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.discount_price}
                    onChange={(e) => setForm((f) => ({ ...f, discount_price: e.target.value }))}
                    className="w-full rounded border border-gray-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Stock *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                    className="w-full rounded border border-gray-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Category *</label>
                  <select
                    required
                    value={form.category_id}
                    onChange={(e) => {
                      const nextCatId = e.target.value;
                      setForm((f) => ({
                        ...f,
                        category_id: nextCatId,
                        sku: editingId ? f.sku : generateAutoSku(nextCatId),
                      }));
                    }}
                    className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Brand *</label>
                  <select
                    required
                    value={form.brand_id}
                    onChange={(e) => setForm((f) => ({ ...f, brand_id: e.target.value }))}
                    className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Warranty (Months)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.warranty_months}
                    onChange={(e) => setForm((f) => ({ ...f, warranty_months: e.target.value }))}
                    className="w-full rounded border border-gray-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Warranty Type</label>
                  <select
                    value={form.warranty_type}
                    onChange={(e) => setForm((f) => ({ ...f, warranty_type: e.target.value }))}
                    className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5"
                  >
                    <option value="official">official</option>
                    <option value="unofficial">unofficial</option>
                    <option value="none">none</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Condition</label>
                  <select
                    value={form.condition_type}
                    onChange={(e) => setForm((f) => ({ ...f, condition_type: e.target.value }))}
                    className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5"
                  >
                    <option value="new">new</option>
                    <option value="used">used</option>
                    <option value="refurbished">refurbished</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5"
                  >
                    <option value="active">active</option>
                    <option value="pre_order">pre_order</option>
                    <option value="draft">draft</option>
                    <option value="inactive">inactive</option>
                    <option value="out_of_stock">out_of_stock</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full rounded border border-gray-300 p-2"
                />
              </div>

              {/* Images Upload */}
              <div className="rounded border border-gray-200 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-bold">Product Images</span>
                  <label className="flex cursor-pointer items-center gap-1 rounded border border-gray-300 bg-gray-50 px-2.5 py-1 font-semibold hover:bg-gray-100">
                    <FiUpload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Images'}
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {form.images.map((img, idx) => (
                    <div key={idx} className="relative h-16 w-16 rounded border border-gray-200 p-1">
                      <img
                        src={img.image_url}
                        alt=""
                        className="h-full w-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            images: f.images.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute -right-1.5 -top-1.5 rounded-full bg-red-600 p-0.5 text-white"
                      >
                        <FiX className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Specs Editor */}
              <div className="rounded border border-gray-200 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-bold">Specs</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        specs: [...f.specs, { spec_key: '', spec_value: '' }],
                      }))
                    }
                    className="font-semibold text-accent-hover hover:underline"
                  >
                    + Add Spec
                  </button>
                </div>
                <div className="space-y-1.5">
                  {form.specs.map((spec, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        placeholder="Key (e.g. RAM)"
                        value={spec.spec_key}
                        onChange={(e) => {
                          const next = [...form.specs];
                          next[idx] = { ...next[idx], spec_key: e.target.value };
                          setForm((f) => ({ ...f, specs: next }));
                        }}
                        className="w-1/3 rounded border border-gray-300 px-2 py-1"
                      />
                      <input
                        placeholder="Value (e.g. 12GB)"
                        value={spec.spec_value}
                        onChange={(e) => {
                          const next = [...form.specs];
                          next[idx] = { ...next[idx], spec_value: e.target.value };
                          setForm((f) => ({ ...f, specs: next }));
                        }}
                        className="flex-1 rounded border border-gray-300 px-2 py-1"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Variants Editor */}
              <div className="rounded border border-gray-200 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-bold">Variants</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        variants: [
                          ...f.variants,
                          { color: '', storage: '', sku: '', price: form.price || 0, stock: 0 },
                        ],
                      }))
                    }
                    className="font-semibold text-accent-hover hover:underline"
                  >
                    + Add Variant
                  </button>
                </div>
                <div className="space-y-1.5">
                  {form.variants.map((v, idx) => (
                    <div key={idx} className="grid grid-cols-5 gap-1.5">
                      <input
                        placeholder="Color"
                        value={v.color || ''}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx] = { ...next[idx], color: e.target.value };
                          setForm((f) => ({ ...f, variants: next }));
                        }}
                        className="rounded border border-gray-300 px-2 py-1"
                      />
                      <input
                        placeholder="Storage"
                        value={v.storage || ''}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx] = { ...next[idx], storage: e.target.value };
                          setForm((f) => ({ ...f, variants: next }));
                        }}
                        className="rounded border border-gray-300 px-2 py-1"
                      />
                      <input
                        placeholder="SKU"
                        value={v.sku}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx] = { ...next[idx], sku: e.target.value };
                          setForm((f) => ({ ...f, variants: next }));
                        }}
                        className="rounded border border-gray-300 px-2 py-1"
                      />
                      <input
                        type="number"
                        placeholder="Price"
                        value={v.price}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx] = { ...next[idx], price: e.target.value };
                          setForm((f) => ({ ...f, variants: next }));
                        }}
                        className="rounded border border-gray-300 px-2 py-1"
                      />
                      <input
                        type="number"
                        placeholder="Stock"
                        value={v.stock}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx] = { ...next[idx], stock: Number(e.target.value) };
                          setForm((f) => ({ ...f, variants: next }));
                        }}
                        className="rounded border border-gray-300 px-2 py-1"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded border border-gray-300 px-4 py-2 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded bg-accent px-5 py-2 font-semibold text-navy hover:bg-accent-hover disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {csvModalOpen && (
        <div className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="animate-scale-in w-full max-w-lg rounded border border-gray-300 bg-white p-5 shadow-md">
            <div className="mb-3 flex items-center justify-between border-b border-gray-200 pb-2">
              <h2 className="text-sm font-bold text-gray-900">Bulk Import Products (CSV)</h2>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="rounded p-1 text-gray-500 hover:bg-gray-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setImportingCsv(true);
                try {
                  const { data } = await api.post('/admin/products/import/csv', { csvText });
                  toast.success(data.message);
                  setCsvModalOpen(false);
                  setCsvText('');
                  await loadProducts();
                } catch (error) {
                  toast.error(error.response?.data?.message || 'CSV import failed');
                } finally {
                  setImportingCsv(false);
                }
              }}
              className="space-y-3 text-xs"
            >
              <div className="rounded border border-gray-200 bg-gray-50 p-2 text-[11px] text-gray-600">
                Headers: <code>name,slug,sku,price,discount_price,stock,brand,category,warranty_months,warranty_type,condition_type,status</code>
              </div>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) setCsvText(await file.text());
                }}
                className="block w-full text-xs"
              />
              <textarea
                rows={6}
                required
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="Paste CSV content or upload a .csv file above..."
                className="w-full rounded border border-gray-300 p-2 font-mono text-[11px]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCsvModalOpen(false)}
                  className="rounded border border-gray-300 px-4 py-1.5 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={importingCsv}
                  className="rounded bg-accent px-4 py-1.5 font-semibold text-navy hover:bg-accent-hover disabled:opacity-60"
                >
                  {importingCsv ? 'Importing...' : 'Import CSV'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
