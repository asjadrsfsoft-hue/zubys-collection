import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { useStore } from '../../contexts/StoreContext';

export default function AdminBrandsPage() {
  const { showToast } = useToast();
  const { refreshStore } = useStore();
  const [brands, setBrands] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', slug: '', logoUrl: '', bannerUrl: '', description: '', isFeatured: true, isActive: true, isHouseBrand: false, displayOrder: 0 });

  const load = useCallback(async () => {
    const res = await api.get('/brands?includeInactive=true');
    setBrands(res.brands || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    setEditingId(null);
    setForm({ name: '', slug: '', logoUrl: '', bannerUrl: '', description: '', isFeatured: true, isActive: true, isHouseBrand: false, displayOrder: 0 });
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditingId(b.id);
    setForm({
      name: b.name,
      slug: b.slug,
      logoUrl: b.logoUrl || '',
      bannerUrl: b.bannerUrl || '',
      description: b.description || '',
      isFeatured: b.isFeatured,
      isActive: b.isActive,
      isHouseBrand: b.isHouseBrand,
      displayOrder: b.displayOrder || 0,
    });
    setModalOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, displayOrder: Number(form.displayOrder || 0) };
      if (editingId) await api.put(`/brands/${editingId}`, payload);
      else await api.post('/brands', payload);
      showToast(editingId ? 'Brand updated.' : 'Brand created.');
      setModalOpen(false);
      await load();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this brand?')) return;
    try {
      await api.delete(`/brands/${id}`);
      showToast('Brand deleted.', 'info');
      await load();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <>
      <SEO title="Manage Brands — Admin" />
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">Brands</h1>
            <p className="text-xs text-neutral-500">Manage featured Pakistani designer labels and Zuby&apos;s house lines.</p>
          </div>
          <button type="button" onClick={openNew} className="btn-primary rounded-lg"><Plus className="w-4 h-4" /> Add Brand</button>
        </div>

        <div className="bg-white border border-softgray rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-neutral-500 border-b border-softgray">
              <tr>
                <th className="p-3.5">Brand</th>
                <th className="p-3.5">Slug</th>
                <th className="p-3.5">Products</th>
                <th className="p-3.5">Homepage Strip</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-softgray">
              {brands.map((b) => (
                <tr key={b.id} className="hover:bg-ivory/40">
                  <td className="p-3.5 font-semibold text-charcoal">
                    {b.name} {b.isHouseBrand && <span className="ml-1 text-[10px] bg-burgundy-50 text-burgundy px-1.5 py-0.5 rounded">House</span>}
                  </td>
                  <td className="p-3.5 text-xs text-neutral-500">{b.slug}</td>
                  <td className="p-3.5 text-xs font-semibold">{b._count?.products || 0}</td>
                  <td className="p-3.5 text-xs">{b.isFeatured ? 'Featured' : '—'}</td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 text-[11px] font-semibold rounded ${b.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-600'}`}>
                      {b.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <button type="button" onClick={() => openEdit(b)} className="p-1.5 text-neutral-600 hover:text-burgundy"><Pencil className="w-4 h-4" /></button>
                    <button type="button" onClick={() => remove(b.id)} className="p-1.5 text-neutral-600 hover:text-rose-600 ml-1"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4">
              <div className="flex justify-between items-center border-b border-softgray pb-3">
                <h2 className="font-serif text-xl font-semibold">{editingId ? 'Edit Brand' : 'New Brand'}</h2>
                <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={save} className="space-y-3.5 text-sm">
                <input required placeholder="Brand Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-luxury rounded" />
                <input placeholder="Slug (optional)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="input-luxury rounded" />
                <input placeholder="Logo Image URL (only authorized assets)" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} className="input-luxury rounded" />
                <textarea rows={2} placeholder="Brand Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-luxury rounded" />
                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="accent-burgundy" /> Show in Homepage Brands</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.isHouseBrand} onChange={(e) => setForm({ ...form, isHouseBrand: e.target.checked })} className="accent-burgundy" /> House Line</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-burgundy" /> Active</label>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalOpen(false)} className="btn-outline rounded">Cancel</button>
                  <button type="submit" className="btn-primary rounded">Save Brand</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
