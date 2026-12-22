import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { useStore } from '../../contexts/StoreContext';

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const { refreshStore } = useStore();
  const [categories, setCategories] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', slug: '', description: '', imageUrl: '', parentId: '', displayOrder: 0, isActive: true });

  const load = useCallback(async () => {
    const res = await api.get('/categories?includeInactive=true');
    setCategories(res.categories || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    setEditingId(null);
    setForm({ name: '', slug: '', description: '', imageUrl: '', parentId: '', displayOrder: 0, isActive: true });
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      slug: c.slug,
      description: c.description || '',
      imageUrl: c.imageUrl || '',
      parentId: c.parentId || '',
      displayOrder: c.displayOrder || 0,
      isActive: c.isActive,
    });
    setModalOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, parentId: form.parentId ? Number(form.parentId) : null, displayOrder: Number(form.displayOrder || 0) };
      if (editingId) await api.put(`/categories/${editingId}`, payload);
      else await api.post('/categories', payload);
      showToast(editingId ? 'Category updated.' : 'Category created.');
      setModalOpen(false);
      await load();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await api.delete(`/categories/${id}`);
      showToast('Category deleted.', 'info');
      await load();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <>
      <SEO title="Manage Categories — Admin" />
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">Categories</h1>
            <p className="text-xs text-neutral-500">Organize top-level departments and subcategories.</p>
          </div>
          <button type="button" onClick={openNew} className="btn-primary rounded-lg"><Plus className="w-4 h-4" /> Add Category</button>
        </div>

        <div className="bg-white border border-softgray rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-neutral-500 border-b border-softgray">
              <tr>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Slug</th>
                <th className="p-3.5">Parent</th>
                <th className="p-3.5">Order</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-softgray">
              {categories.map((c) => (
                <tr key={c.id} className="hover:bg-ivory/40">
                  <td className="p-3.5 font-semibold text-charcoal">{c.name}</td>
                  <td className="p-3.5 text-xs text-neutral-500">{c.slug}</td>
                  <td className="p-3.5 text-xs text-neutral-600">{c.parent?.name || '—'}</td>
                  <td className="p-3.5 text-xs">{c.displayOrder}</td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 text-[11px] font-semibold rounded ${c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-600'}`}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <button type="button" onClick={() => openEdit(c)} className="p-1.5 text-neutral-600 hover:text-burgundy"><Pencil className="w-4 h-4" /></button>
                    <button type="button" onClick={() => remove(c.id)} className="p-1.5 text-neutral-600 hover:text-rose-600 ml-1"><Trash2 className="w-4 h-4" /></button>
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
                <h2 className="font-serif text-xl font-semibold">{editingId ? 'Edit Category' : 'New Category'}</h2>
                <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={save} className="space-y-3.5 text-sm">
                <input required placeholder="Category Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-luxury rounded" />
                <input placeholder="Slug (auto-generated if blank)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="input-luxury rounded" />
                <select value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })} className="input-luxury rounded">
                  <option value="">No Parent (Top-Level)</option>
                  {categories.filter((c) => !c.parentId && c.id !== editingId).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <input placeholder="Image URL" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="input-luxury rounded" />
                <textarea rows={2} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-luxury rounded" />
                <div className="grid grid-cols-2 gap-3 items-center">
                  <input type="number" placeholder="Display Order" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} className="input-luxury rounded" />
                  <label className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-burgundy" />
                    Active
                  </label>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalOpen(false)} className="btn-outline rounded">Cancel</button>
                  <button type="submit" className="btn-primary rounded">Save</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
