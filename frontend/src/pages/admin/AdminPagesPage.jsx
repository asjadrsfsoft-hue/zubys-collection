import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, ExternalLink, Upload, X } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { useStore } from '../../contexts/StoreContext';

const EMPTY_PAGE = {
  title: '',
  slug: '',
  subtitle: '',
  heroImage: '',
  body: '',
  seoTitle: '',
  seoDescription: '',
  isPublished: true,
  showInHeader: false,
  showInFooter: true,
};

export default function AdminPagesPage() {
  const { showToast } = useToast();
  const { refreshStore } = useStore();
  const [pages, setPages] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPage, setEditingPage] = useState(null);
  const [form, setForm] = useState(EMPTY_PAGE);
  const [faqItems, setFaqItems] = useState([]);

  const load = useCallback(async () => {
    const res = await api.get('/pages?includeUnpublished=true');
    setPages(res.pages || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingPage(null);
    setForm(EMPTY_PAGE);
    setFaqItems([]);
    setModalOpen(true);
  };

  const openEdit = (pg) => {
    setEditingPage(pg);
    setForm({
      title: pg.title,
      slug: pg.slug,
      subtitle: pg.subtitle || '',
      heroImage: pg.heroImage || '',
      body: pg.body || '',
      seoTitle: pg.seoTitle || '',
      seoDescription: pg.seoDescription || '',
      isPublished: pg.isPublished,
      showInHeader: pg.showInHeader,
      showInFooter: pg.showInFooter,
    });
    if (pg.slug === 'faqs') {
      try {
        const parsed = JSON.parse(pg.body || '[]');
        setFaqItems(Array.isArray(parsed) ? parsed : []);
      } catch {
        setFaqItems([]);
      }
    } else {
      setFaqItems([]);
    }
    setModalOpen(true);
  };

  const uploadHero = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('folder', 'pages');
    fd.append('images', file);
    try {
      const res = await api.upload('/uploads/images', fd);
      if (res.urls?.[0]) {
        setForm((f) => ({ ...f, heroImage: res.urls[0] }));
        showToast('Hero image uploaded.');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        body: editingPage?.slug === 'faqs' ? JSON.stringify(faqItems.filter((f) => f.q.trim())) : form.body,
      };
      if (editingPage) {
        await api.put(`/pages/${editingPage.id}`, payload);
        showToast('Page updated live on website!');
      } else {
        await api.post('/pages', payload);
        showToast('New custom page created!');
      }
      setModalOpen(false);
      await load();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const remove = async (pg) => {
    if (!window.confirm(`Delete custom page "${pg.title}"?`)) return;
    try {
      await api.delete(`/pages/${pg.id}`);
      showToast('Page deleted.', 'info');
      await load();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <>
      <SEO title="Website Pages Manager — Admin" />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">Website Pages</h1>
            <p className="text-xs text-neutral-500">
              Edit About Us, FAQs, Shipping, Returns, Privacy, Terms — or publish brand-new custom pages with header/footer links.
            </p>
          </div>
          <button type="button" onClick={openCreate} className="btn-primary rounded-lg">
            <Plus className="w-4 h-4" /> Create New Page
          </button>
        </div>

        <div className="bg-white border border-softgray rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-neutral-500 border-b border-softgray">
              <tr>
                <th className="p-3.5">Page Title</th>
                <th className="p-3.5">Live URL</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Visibility</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-softgray">
              {pages.map((pg) => {
                const livePath = pg.isSystemPage ? `/${pg.slug}` : `/page/${pg.slug}`;
                return (
                  <tr key={pg.id} className="hover:bg-ivory/40">
                    <td className="p-3.5">
                      <p className="font-semibold text-charcoal">{pg.title}</p>
                      {pg.subtitle && <p className="text-xs text-neutral-400 line-clamp-1">{pg.subtitle}</p>}
                    </td>
                    <td className="p-3.5 text-xs font-mono text-burgundy">
                      <Link to={livePath} target="_blank" className="hover:underline inline-flex items-center gap-1">
                        {livePath} <ExternalLink className="w-3 h-3" />
                      </Link>
                    </td>
                    <td className="p-3.5 text-xs">
                      <span className={`px-2 py-0.5 rounded font-semibold ${pg.isSystemPage ? 'bg-neutral-100 text-charcoal' : 'bg-burgundy-50 text-burgundy'}`}>
                        {pg.isSystemPage ? 'Core Page' : 'Custom Page'}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs">
                      <span className={`px-2 py-0.5 rounded font-semibold ${pg.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                        {pg.isPublished ? 'Published' : 'Draft'}
                      </span>
                      {!pg.isSystemPage && pg.showInHeader && <span className="ml-1.5 text-[10px] text-neutral-500">· Header</span>}
                      {!pg.isSystemPage && pg.showInFooter && <span className="ml-1.5 text-[10px] text-neutral-500">· Footer</span>}
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <button type="button" onClick={() => openEdit(pg)} className="p-1.5 text-neutral-600 hover:text-burgundy" title="Edit Page">
                        <Pencil className="w-4 h-4" />
                      </button>
                      {!pg.isSystemPage && (
                        <button type="button" onClick={() => remove(pg)} className="p-1.5 text-neutral-600 hover:text-rose-600 ml-1" title="Delete Page">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Page Editor Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
            <div className="bg-white rounded-xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
              <div className="flex justify-between items-center border-b border-softgray pb-3">
                <h2 className="font-serif text-xl font-semibold">
                  {editingPage ? `Edit Page: ${editingPage.title}` : 'Create New Custom Page'}
                </h2>
                <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
              </div>

              <form onSubmit={save} className="space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Page Title *</label>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-luxury rounded" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">URL Slug</label>
                    <input
                      disabled={Boolean(editingPage?.isSystemPage)}
                      placeholder="auto-generated-from-title"
                      value={form.slug}
                      onChange={(e) => setForm({ ...form, slug: e.target.value })}
                      className="input-luxury rounded disabled:bg-ivory disabled:text-neutral-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Subtitle / Intro Line</label>
                  <input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="input-luxury rounded" />
                </div>

                {editingPage?.slug !== 'faqs' && (
                  <div className="flex gap-2 items-center">
                    <input placeholder="Hero / Feature Image URL (optional)" value={form.heroImage} onChange={(e) => setForm({ ...form, heroImage: e.target.value })} className="input-luxury rounded flex-1" />
                    <label className="btn-outline py-2.5 px-3 text-xs cursor-pointer rounded shrink-0">
                      <Upload className="w-3.5 h-3.5" /> Upload
                      <input type="file" accept="image/*" onChange={uploadHero} className="hidden" />
                    </label>
                  </div>
                )}

                {editingPage?.slug === 'faqs' ? (
                  <div className="space-y-3 border border-softgray rounded-lg p-4">
                    <div className="flex justify-between items-center">
                      <p className="text-xs font-bold uppercase text-charcoal">FAQ Questions &amp; Answers</p>
                      <button
                        type="button"
                        onClick={() => setFaqItems([...faqItems, { q: '', a: '' }])}
                        className="text-xs font-semibold text-burgundy hover:underline"
                      >
                        + Add Question
                      </button>
                    </div>
                    {faqItems.map((item, idx) => (
                      <div key={idx} className="p-3 bg-ivory rounded border border-softgray space-y-2">
                        <div className="flex gap-2">
                          <input
                            placeholder="Question"
                            value={item.q}
                            onChange={(e) => {
                              const next = [...faqItems];
                              next[idx] = { ...next[idx], q: e.target.value };
                              setFaqItems(next);
                            }}
                            className="input-luxury py-1.5 text-xs rounded flex-1"
                          />
                          <button type="button" onClick={() => setFaqItems(faqItems.filter((_, i) => i !== idx))} className="text-xs text-rose-600 font-semibold">
                            Remove
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Answer"
                          value={item.a}
                          onChange={(e) => {
                            const next = [...faqItems];
                            next[idx] = { ...next[idx], a: e.target.value };
                            setFaqItems(next);
                          }}
                          className="input-luxury py-1.5 text-xs rounded"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Page Content</label>
                    <textarea rows={7} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="input-luxury rounded" placeholder="Write page content here... (You can also attach visual sections to this page in Page Builder!)" />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input placeholder="SEO Title" value={form.seoTitle} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} className="input-luxury rounded text-xs" />
                  <input placeholder="SEO Description" value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} className="input-luxury rounded text-xs" />
                </div>

                <div className="flex flex-wrap gap-5 text-xs">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} className="accent-burgundy" />
                    Published
                  </label>
                  {!editingPage?.isSystemPage && (
                    <>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={form.showInHeader} onChange={(e) => setForm({ ...form, showInHeader: e.target.checked })} className="accent-burgundy" />
                        Add link to Top Navbar
                      </label>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={form.showInFooter} onChange={(e) => setForm({ ...form, showInFooter: e.target.checked })} className="accent-burgundy" />
                        Add link to Footer
                      </label>
                    </>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-softgray">
                  <button type="button" onClick={() => setModalOpen(false)} className="btn-outline rounded">Cancel</button>
                  <button type="submit" className="btn-primary rounded">Save Page</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
