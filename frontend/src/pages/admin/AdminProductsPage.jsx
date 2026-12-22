import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Search, Upload, X, Star } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { formatPKR } from '../../utils/format';

const EMPTY_PRODUCT = {
  name: '',
  slug: '',
  sku: '',
  brandId: '',
  categoryId: '',
  subcategoryId: '',
  shortDescription: '',
  description: '',
  price: '',
  salePrice: '',
  stockQuantity: 10,
  lowStockThreshold: 5,
  isBestseller: false,
  isFeatured: false,
  isNewArrival: true,
  isPublished: true,
  seoTitle: '',
  seoDescription: '',
  images: [],
  variants: [{ size: 'M', color: 'Standard', colorHex: '#252525', sku: '', stockQuantity: 10, priceModifier: 0 }],
};

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ includeUnpublished: 'true', limit: '100' });
      if (search.trim()) qs.set('q', search.trim());
      const [pRes, cRes, bRes] = await Promise.all([
        api.get(`/products?${qs.toString()}`),
        api.get('/categories?includeInactive=true'),
        api.get('/brands?includeInactive=true'),
      ]);
      setProducts(pRes.products || []);
      setCategories(cRes.categories || []);
      setBrands(bRes.brands || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_PRODUCT,
      brandId: brands[0]?.id || '',
      categoryId: categories.find((c) => !c.parentId)?.id || categories[0]?.id || '',
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      brandId: p.brandId,
      categoryId: p.categoryId,
      subcategoryId: p.subcategoryId || '',
      shortDescription: p.shortDescription || '',
      description: p.description,
      price: p.price,
      salePrice: p.salePrice || '',
      stockQuantity: p.stockQuantity,
      lowStockThreshold: p.lowStockThreshold ?? 5,
      isBestseller: p.isBestseller,
      isFeatured: p.isFeatured,
      isNewArrival: p.isNewArrival,
      isPublished: p.isPublished,
      seoTitle: p.seoTitle || '',
      seoDescription: p.seoDescription || '',
      images: (p.images || []).map((img) => ({
        url: img.url,
        altText: img.altText || p.name,
        isFeatured: img.isFeatured,
        displayOrder: img.displayOrder,
      })),
      variants: (p.variants || []).length
        ? p.variants.map((v) => ({
            id: v.id,
            size: v.size,
            color: v.color,
            colorHex: v.colorHex || '#252525',
            sku: v.sku,
            stockQuantity: v.stockQuantity,
            priceModifier: v.priceModifier || 0,
          }))
        : [],
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('folder', 'products');
      files.forEach((f) => fd.append('images', f));
      const res = await api.upload('/uploads/images', fd);
      const newImgs = (res.urls || []).map((url, idx) => ({
        url,
        altText: form.name || 'Product image',
        isFeatured: form.images.length === 0 && idx === 0,
        displayOrder: form.images.length + idx,
      }));
      setForm((f) => ({ ...f, images: [...f.images, ...newImgs] }));
      showToast(`Uploaded ${newImgs.length} optimized WebP image(s).`);
    } catch (err) {
      showToast(err.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        brandId: Number(form.brandId),
        categoryId: Number(form.categoryId),
        subcategoryId: form.subcategoryId ? Number(form.subcategoryId) : null,
        price: Number(form.price),
        salePrice: form.salePrice !== '' && form.salePrice !== null ? Number(form.salePrice) : null,
        stockQuantity: Number(form.stockQuantity || 0),
        lowStockThreshold: Number(form.lowStockThreshold || 5),
        variants: form.variants
          .filter((v) => v.size && v.sku)
          .map((v) => ({
            ...v,
            stockQuantity: Number(v.stockQuantity || 0),
            priceModifier: Number(v.priceModifier || 0),
          })),
      };
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        showToast('Product updated successfully.');
      } else {
        await api.post('/products', payload);
        showToast('Product created successfully.');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message || 'Could not save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product permanently?')) return;
    try {
      await api.delete(`/products/${id}`);
      showToast('Product deleted.', 'info');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBulk = async (action) => {
    if (!selectedIds.length) return;
    if (action === 'delete' && !window.confirm(`Delete ${selectedIds.length} selected products?`)) return;
    try {
      const res = await api.post('/products/bulk', { ids: selectedIds, action });
      showToast(res.message);
      setSelectedIds([]);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const parentCategories = categories.filter((c) => !c.parentId);
  const subCategories = categories.filter((c) => c.parentId === Number(form.categoryId));

  return (
    <>
      <SEO title="Manage Products — Admin" />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">Products</h1>
            <p className="text-xs text-neutral-500">Create, edit, publish, and manage inventory &amp; variants.</p>
          </div>
          <button type="button" onClick={openCreate} className="btn-primary rounded-lg">
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>

        {/* Search & Bulk Actions */}
        <div className="bg-white border border-softgray rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products by name, SKU, brand..."
              className="input-luxury pl-9 py-2 text-xs rounded-lg"
            />
          </div>
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-neutral-500">{selectedIds.length} selected:</span>
              <button type="button" onClick={() => handleBulk('publish')} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded font-semibold">Publish</button>
              <button type="button" onClick={() => handleBulk('unpublish')} className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded font-semibold">Unpublish</button>
              <button type="button" onClick={() => handleBulk('delete')} className="px-3 py-1.5 bg-rose-50 text-rose-700 rounded font-semibold">Delete</button>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="bg-white border border-softgray rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-neutral-500 border-b border-softgray">
              <tr>
                <th className="p-3.5 w-8">
                  <input
                    type="checkbox"
                    checked={products.length > 0 && selectedIds.length === products.length}
                    onChange={(e) => setSelectedIds(e.target.checked ? products.map((p) => p.id) : [])}
                    className="accent-burgundy"
                  />
                </th>
                <th className="p-3.5">Product</th>
                <th className="p-3.5">Category / Brand</th>
                <th className="p-3.5">Price</th>
                <th className="p-3.5">Stock</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-softgray">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-neutral-400">Loading products...</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-neutral-400">No products found.</td></tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-ivory/40">
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                          )
                        }
                        className="accent-burgundy"
                      />
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.featuredImage || '/images/products/ladies-embroidered-lawn.webp'}
                          alt={p.name}
                          className="w-11 h-14 object-cover object-top bg-ivory-card rounded shrink-0"
                        />
                        <div>
                          <p className="font-semibold text-charcoal">{p.name}</p>
                          <p className="text-xs text-neutral-400">SKU: {p.sku} · {p.variants?.length || 0} variants</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 text-xs">
                      <p className="font-medium text-charcoal">{p.category?.name}</p>
                      <p className="text-neutral-500">{p.brand?.name}</p>
                    </td>
                    <td className="p-3.5 text-xs">
                      <p className="font-bold text-charcoal">{formatPKR(p.salePrice || p.price)}</p>
                      {p.salePrice && <p className="line-through text-neutral-400">{formatPKR(p.price)}</p>}
                    </td>
                    <td className="p-3.5 text-xs font-semibold">
                      <span className={p.effectiveStock <= 5 ? 'text-rose-600' : 'text-emerald-700'}>
                        {p.effectiveStock}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 text-[11px] font-semibold rounded ${p.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-600'}`}>
                        {p.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <button type="button" onClick={() => openEdit(p)} className="p-1.5 text-neutral-600 hover:text-burgundy" title="Edit">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => handleDelete(p.id)} className="p-1.5 text-neutral-600 hover:text-rose-600 ml-1" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Create/Edit Product Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
            <div className="bg-white rounded-xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
              <div className="sticky top-0 bg-white border-b border-softgray px-6 py-4 flex items-center justify-between z-10">
                <h2 className="font-serif text-xl font-semibold text-charcoal">
                  {editingId ? 'Edit Product' : 'Create New Product'}
                </h2>
                <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-5 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-600 mb-1">Product Name *</label>
                    <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-luxury rounded" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-600 mb-1">SKU *</label>
                    <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="input-luxury rounded uppercase" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-600 mb-1">Brand *</label>
                    <select required value={form.brandId} onChange={(e) => setForm({ ...form, brandId: e.target.value })} className="input-luxury rounded">
                      <option value="">Select Brand</option>
                      {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-600 mb-1">Category *</label>
                    <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value, subcategoryId: '' })} className="input-luxury rounded">
                      <option value="">Select Category</option>
                      {parentCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-600 mb-1">Subcategory</label>
                    <select value={form.subcategoryId} onChange={(e) => setForm({ ...form, subcategoryId: e.target.value })} className="input-luxury rounded">
                      <option value="">None</option>
                      {subCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-600 mb-1">Regular Price (PKR) *</label>
                    <input required type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input-luxury rounded" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-600 mb-1">Sale Price (PKR)</label>
                    <input type="number" min="0" value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: e.target.value })} className="input-luxury rounded" placeholder="Optional" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-600 mb-1">Base Stock</label>
                    <input type="number" min="0" value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })} className="input-luxury rounded" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-neutral-600 mb-1">Short Summary</label>
                  <input value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="input-luxury rounded" />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-neutral-600 mb-1">Full Description *</label>
                  <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-luxury rounded" />
                </div>

                {/* Images Upload */}
                <div className="border border-softgray rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-charcoal">Product Images</p>
                    <label className="btn-outline py-1.5 px-3 text-[11px] cursor-pointer rounded">
                      <Upload className="w-3.5 h-3.5" /> {uploading ? 'Uploading...' : 'Upload Images'}
                      <input type="file" multiple accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {form.images.map((img, idx) => (
                      <div key={img.url + idx} className="relative w-20 h-24 border border-softgray rounded overflow-hidden">
                        <img src={img.url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              images: f.images.map((im, i) => ({ ...im, isFeatured: i === idx })),
                            }))
                          }
                          title="Set featured image"
                          className={`absolute top-1 left-1 p-1 rounded-full ${img.isFeatured ? 'bg-burgundy text-white' : 'bg-white/80 text-charcoal'}`}
                        >
                          <Star className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, i) => i !== idx) }))}
                          className="absolute top-1 right-1 p-1 rounded-full bg-white/90 text-rose-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Variants */}
                <div className="border border-softgray rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-charcoal">Size &amp; Color Variants</p>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          variants: [
                            ...f.variants,
                            { size: 'L', color: 'Standard', colorHex: '#252525', sku: `${f.sku || 'SKU'}-${f.variants.length + 1}`, stockQuantity: 10, priceModifier: 0 },
                          ],
                        }))
                      }
                      className="text-xs font-semibold text-burgundy hover:underline"
                    >
                      + Add Variant
                    </button>
                  </div>
                  {form.variants.map((v, idx) => (
                    <div key={idx} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center">
                      <input
                        placeholder="Size (S/M/L/Unstitched)"
                        value={v.size}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx].size = e.target.value;
                          setForm({ ...form, variants: next });
                        }}
                        className="input-luxury py-1.5 text-xs rounded"
                      />
                      <input
                        placeholder="Color"
                        value={v.color}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx].color = e.target.value;
                          setForm({ ...form, variants: next });
                        }}
                        className="input-luxury py-1.5 text-xs rounded"
                      />
                      <input
                        type="color"
                        value={v.colorHex || '#252525'}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx].colorHex = e.target.value;
                          setForm({ ...form, variants: next });
                        }}
                        className="h-8 w-full border border-softgray rounded"
                      />
                      <input
                        placeholder="Variant SKU"
                        value={v.sku}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx].sku = e.target.value;
                          setForm({ ...form, variants: next });
                        }}
                        className="input-luxury py-1.5 text-xs rounded uppercase"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Stock"
                        value={v.stockQuantity}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx].stockQuantity = e.target.value;
                          setForm({ ...form, variants: next });
                        }}
                        className="input-luxury py-1.5 text-xs rounded"
                      />
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, variants: f.variants.filter((_, i) => i !== idx) }))}
                        className="text-rose-600 text-xs font-semibold hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                {/* Flags & SEO */}
                <div className="flex flex-wrap gap-5 text-xs">
                  {[
                    ['isPublished', 'Published'],
                    ['isBestseller', 'Bestseller (Trending Now)'],
                    ['isFeatured', 'Featured'],
                    ['isNewArrival', 'New Arrival'],
                  ].map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(form[key])}
                        onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                        className="accent-burgundy w-4 h-4"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input placeholder="SEO Title" value={form.seoTitle} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} className="input-luxury rounded text-xs" />
                  <input placeholder="SEO Meta Description" value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} className="input-luxury rounded text-xs" />
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-softgray">
                  <button type="button" onClick={() => setModalOpen(false)} className="btn-outline rounded">Cancel</button>
                  <button type="submit" disabled={saving} className="btn-primary rounded">
                    {saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
