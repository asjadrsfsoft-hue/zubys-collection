import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Upload, X } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { useStore } from '../../contexts/StoreContext';

const EMPTY = {
  title: '',
  subtitle: '',
  description: '',
  ctaText: 'SHOP NOW',
  ctaUrl: '/sale',
  desktopImage: '',
  mobileImage: '',
  position: 'HERO',
  displayOrder: 1,
  isActive: true,
};

export default function AdminBannersPage() {
  const { showToast } = useToast();
  const { refreshStore } = useStore();
  const [banners, setBanners] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = useCallback(async () => {
    const res = await api.get('/banners?includeInactive=true');
    setBanners(res.banners || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const uploadBannerImg = async (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('folder', 'banners');
      fd.append('images', file);
      const res = await api.upload('/uploads/images', fd);
      if (res.urls?.[0]) {
        setForm((f) => ({ ...f, [field]: res.urls[0] }));
        showToast('Banner image uploaded.');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditingId(b.id);
    setForm({
      title: b.title,
      subtitle: b.subtitle || '',
      description: b.description || '',
      ctaText: b.ctaText || '',
      ctaUrl: b.ctaUrl || '',
      desktopImage: b.desktopImage,
      mobileImage: b.mobileImage || '',
      position: b.position,
      displayOrder: b.displayOrder || 0,
      isActive: b.isActive,
    });
    setModalOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, displayOrder: Number(form.displayOrder || 0) };
      if (editingId) await api.put(`/banners/${editingId}`, payload);
      else await api.post('/banners', payload);
      showToast(editingId ? 'Banner updated.' : 'Banner created.');
      setModalOpen(false);
      await load();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this banner?')) return;
    try {
      await api.delete(`/banners/${id}`);
      showToast('Banner deleted.', 'info');
      await load();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <>
      <SEO title="Manage Banners — Admin" />
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">Homepage Banners</h1>
            <p className="text-xs text-neutral-500">Manage desktop &amp; mobile hero banners and dual promotional edits.</p>
          </div>
          <button type="button" onClick={openNew} className="btn-primary rounded-lg"><Plus className="w-4 h-4" /> Add Banner</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {banners.map((b) => (
            <div key={b.id} className="bg-white border border-softgray rounded-xl overflow-hidden shadow-sm flex flex-col">
              <div className="h-44 bg-ivory-card relative">
                <img src={b.desktopImage} alt={b.title} className="w-full h-full object-cover" />
                <span className="absolute top-2.5 left-2.5 bg-charcoal/90 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                  {b.position}
                </span>
                <span className={`absolute top-2.5 right-2.5 text-[10px] font-bold uppercase px-2 py-1 rounded ${b.isActive ? 'bg-emerald-600 text-white' : 'bg-neutral-500 text-white'}`}>
                  {b.isActive ? 'Active' : 'Hidden'}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  {b.subtitle && <p className="text-[11px] uppercase tracking-wider text-burgundy font-semibold">{b.subtitle}</p>}
                  <h3 className="font-serif text-lg font-semibold text-charcoal">{b.title}</h3>
                  <p className="text-xs text-neutral-500 mt-1 line-clamp-2">{b.description}</p>
                  <p className="text-xs text-neutral-400 mt-2">CTA: {b.ctaText || '—'} → {b.ctaUrl || '—'}</p>
                </div>
                <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-softgray">
                  <button type="button" onClick={() => openEdit(b)} className="text-xs font-semibold text-charcoal hover:text-burgundy inline-flex items-center gap-1">
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button type="button" onClick={() => remove(b.id)} className="text-xs font-semibold text-rose-600 hover:underline inline-flex items-center gap-1 ml-2">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
            <div className="bg-white rounded-xl max-w-xl w-full p-6 space-y-4">
              <div className="flex justify-between items-center border-b border-softgray pb-3">
                <h2 className="font-serif text-xl font-semibold">{editingId ? 'Edit Banner' : 'New Banner'}</h2>
                <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={save} className="space-y-3.5 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <select value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} className="input-luxury rounded">
                    <option value="HERO">HERO</option>
                    <option value="PROMO_LEFT">PROMO_LEFT</option>
                    <option value="PROMO_RIGHT">PROMO_RIGHT</option>
                    <option value="SECONDARY">SECONDARY</option>
                  </select>
                  <input type="number" placeholder="Order" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} className="input-luxury rounded" />
                </div>
                <input required placeholder="Heading / Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-luxury rounded" />
                <input placeholder="Eyebrow / Subtitle" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="input-luxury rounded" />
                <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-luxury rounded" />
                <div className="grid grid-cols-2 gap-3">
                  <input placeholder="CTA Button Text" value={form.ctaText} onChange={(e) => setForm({ ...form, ctaText: e.target.value })} className="input-luxury rounded" />
                  <input placeholder="CTA Destination URL" value={form.ctaUrl} onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })} className="input-luxury rounded" />
                </div>
                <div className="flex gap-2 items-center">
                  <input required placeholder="Desktop Image URL *" value={form.desktopImage} onChange={(e) => setForm({ ...form, desktopImage: e.target.value })} className="input-luxury rounded flex-1" />
                  <label className="btn-outline py-2.5 px-3 text-xs cursor-pointer rounded shrink-0">
                    <Upload className="w-3.5 h-3.5" /> Upload
                    <input type="file" accept="image/*" onChange={(e) => uploadBannerImg(e, 'desktopImage')} className="hidden" />
                  </label>
                </div>
                <div className="flex gap-2 items-center">
                  <input placeholder="Mobile Image URL (optional)" value={form.mobileImage} onChange={(e) => setForm({ ...form, mobileImage: e.target.value })} className="input-luxury rounded flex-1" />
                  <label className="btn-outline py-2.5 px-3 text-xs cursor-pointer rounded shrink-0">
                    <Upload className="w-3.5 h-3.5" /> Upload
                    <input type="file" accept="image/*" onChange={(e) => uploadBannerImg(e, 'mobileImage')} className="hidden" />
                  </label>
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-burgundy" /> Active on Storefront
                </label>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalOpen(false)} className="btn-outline rounded">Cancel</button>
                  <button type="submit" className="btn-primary rounded">Save Banner</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
