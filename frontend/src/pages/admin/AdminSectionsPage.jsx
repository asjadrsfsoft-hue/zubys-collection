import { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Upload,
  X,
  Layers,
  Copy,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { useStore } from '../../contexts/StoreContext';

const SECTION_TEMPLATES = [
  {
    type: 'HERO',
    label: 'Hero Campaign Banner',
    desc: 'Full-width editorial fashion hero with desktop/mobile imagery, headline & CTA.',
    defaultTitle: 'NEW SEASON EDIT',
    defaultSubtitle: 'LIMITED EDITION',
    defaultContent: {
      description: 'DISCOVER TIMELESS PAKISTANI CRAFTSMANSHIP & MODERN SILHOUETTES',
      ctaText: 'SHOP NOW',
      ctaUrl: '/new-in',
      desktopImage: '/images/campaigns/hero-desktop.webp',
      mobileImage: '/images/campaigns/hero-desktop.webp',
      align: 'left',
    },
  },
  {
    type: 'CATEGORY_GRID',
    label: 'Category Cards Grid',
    desc: '2, 3, or 4 tall visual category cards with hover zoom and explore buttons.',
    defaultTitle: 'SHOP BY CATEGORY',
    defaultSubtitle: '',
    defaultContent: {
      bgTone: 'ivory',
      cards: [
        { title: 'LADIES PRET', ctaText: 'EXPLORE', to: '/ladies/pret', image: '/images/campaigns/cat-ladies.webp' },
        { title: 'GENTS KURTAS', ctaText: 'EXPLORE', to: '/gents/kurtas', image: '/images/campaigns/cat-gents.webp' },
        { title: 'WESTERN EDIT', ctaText: 'EXPLORE', to: '/western', image: '/images/campaigns/cat-western.webp' },
      ],
    },
  },
  {
    type: 'FEATURED_PRODUCTS',
    label: 'Dynamic Product Showcase',
    desc: 'Live SQLite product grid filtered by Bestsellers, New Arrivals, Sale, or Category.',
    defaultTitle: 'NEW ARRIVALS',
    defaultSubtitle: 'FRESHLY CURATED FOR THE SEASON',
    defaultContent: {
      bgTone: 'white',
      source: 'newArrival',
      categorySlug: '',
      limit: 4,
      ctaText: 'Explore New In',
      ctaUrl: '/new-in',
    },
  },
  {
    type: 'PROMO_SPLIT',
    label: 'Dual 50/50 Promo Banners',
    desc: 'Side-by-side split promotional editorial banners with CTAs.',
    defaultTitle: 'Dual Campaign Banners',
    defaultSubtitle: '',
    defaultContent: {
      left: { title: 'DESIGNER LAWN EDIT', ctaText: 'SHOP COLLECTION', ctaUrl: '/ladies/unstitched', image: '/images/campaigns/promo-lawn.webp' },
      right: { title: 'TAILORED GENTS SUITING', ctaText: 'SHOP SUITING', ctaUrl: '/gents/suits', image: '/images/campaigns/promo-suiting.webp' },
    },
  },
  {
    type: 'PROMO_BANNER_FULL',
    label: 'Full-Width Promo Banner',
    desc: 'High-impact mid-page campaign strip for Eid sales, seasonal drops, or announcements.',
    defaultTitle: 'THE FESTIVE FORMAL EDIT',
    defaultSubtitle: 'LIMITED RELEASE',
    defaultContent: {
      description: 'Hand-finished zari, crinkle chiffon, and tailored waistcoats crafted for memorable evenings.',
      ctaText: 'EXPLORE FESTIVE',
      ctaUrl: '/sale',
      image: '/images/campaigns/promo-lawn.webp',
    },
  },
  {
    type: 'EDITORIAL_STORY',
    label: 'Editorial Image + Story',
    desc: 'Split luxury story block pairing photography with narrative copy and a CTA button.',
    defaultTitle: 'Crafted in Fine Pakistani Textiles',
    defaultSubtitle: 'THE ATELIER JOURNAL',
    defaultContent: {
      bgTone: 'white',
      imagePosition: 'left',
      image: '/images/campaigns/promo-suiting.webp',
      body: "From breathable combed Swiss lawn to tropical wool suiting, every garment in Zuby's Collection is selected for enduring weave quality and effortless tailoring.",
      ctaText: 'Read Our Story',
      ctaUrl: '/about',
    },
  },
  {
    type: 'FEATURES_BAR',
    label: 'Trust & Service Highlights',
    desc: '4-column value bar highlighting delivery, exchange policy, COD, and quality.',
    defaultTitle: 'THE ZUBY PROMISE',
    defaultSubtitle: '',
    defaultContent: {
      bgTone: 'white',
      items: [
        { icon: 'truck', title: 'Nationwide Delivery', description: 'Tracked courier shipping to every major city across Pakistan.' },
        { icon: 'returns', title: '7-Day Easy Exchange', description: 'Hassle-free size exchanges on unworn items with tags.' },
        { icon: 'shield', title: 'COD & Bank Transfer', description: 'Pay safely at your doorstep or via verified bank transfer.' },
        { icon: 'sparkles', title: 'Curated Fabrics', description: 'Inspected Pakistani lawn, chiffon, Egyptian cotton & wool.' },
      ],
    },
  },
  {
    type: 'TESTIMONIALS',
    label: 'Customer Testimonials',
    desc: '3-column verified shopper quotes with star ratings.',
    defaultTitle: 'LOVED ACROSS PAKISTAN',
    defaultSubtitle: 'WHAT OUR CLIENTS SAY',
    defaultContent: {
      bgTone: 'ivory',
      items: [
        { author: 'Hina S.', location: 'Islamabad', rating: 5, quote: 'The embroidered lawn fabric is genuinely airy and the finishing looks boutique-tailored.' },
        { author: 'Usman R.', location: 'Lahore', rating: 5, quote: 'Ordered the charcoal tropical wool suit and navy kurta — crisp tailoring and quick COD delivery.' },
        { author: 'Maha K.', location: 'Karachi', rating: 5, quote: 'Seamless online shopping experience and super neat packaging.' },
      ],
    },
  },
  {
    type: 'BRANDS_STRIP',
    label: 'Brands Directory Strip',
    desc: 'Displays all active featured brands from SQLite in a clean editorial grid.',
    defaultTitle: 'OUR BRANDS',
    defaultSubtitle: "Discover Pakistan's celebrated fashion houses curated in our directory.",
    defaultContent: {
      bgTone: 'ivory',
      disclaimer: "Zuby's Collection operates as an independent multi-brand retailer.",
    },
  },
  {
    type: 'CUSTOM_CONTENT',
    label: 'Custom Text & Media Block',
    desc: 'Flexible centered section with custom heading, paragraphs, optional image & CTA.',
    defaultTitle: 'Custom Announcement Section',
    defaultSubtitle: 'FEATURED UPDATE',
    defaultContent: {
      bgTone: 'white',
      body: 'Write any custom promotional announcement, lookbook note, or boutique update here.',
      image: '',
      ctaText: 'Shop Collection',
      ctaUrl: '/shop',
    },
  },
];

export default function AdminSectionsPage() {
  const { showToast } = useToast();
  const { refreshStore, categories } = useStore();

  const [pages, setPages] = useState([]);
  const [selectedPage, setSelectedPage] = useState('home');
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    pageSlug: 'home',
    sectionType: 'CUSTOM_CONTENT',
    title: '',
    subtitle: '',
    isActive: true,
    content: {},
  });
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState('');

  const loadPagesAndSections = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, sRes] = await Promise.all([
        api.get('/pages?includeUnpublished=true'),
        api.get(`/sections?page=${encodeURIComponent(selectedPage)}&includeInactive=true`),
      ]);
      setPages(pRes.pages || []);
      setSections(sRes.sections || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedPage, showToast]);

  useEffect(() => {
    loadPagesAndSections();
  }, [loadPagesAndSections]);

  const startFromTemplate = (tpl) => {
    setEditingId(null);
    setForm({
      pageSlug: selectedPage,
      sectionType: tpl.type,
      title: tpl.defaultTitle,
      subtitle: tpl.defaultSubtitle,
      isActive: true,
      content: JSON.parse(JSON.stringify(tpl.defaultContent)),
    });
    setPickerOpen(false);
    setEditorOpen(true);
  };

  const openEdit = (sec) => {
    setEditingId(sec.id);
    setForm({
      pageSlug: sec.pageSlug,
      sectionType: sec.sectionType,
      title: sec.title,
      subtitle: sec.subtitle || '',
      isActive: sec.isActive,
      content: JSON.parse(JSON.stringify(sec.content || {})),
    });
    setEditorOpen(true);
  };

  const duplicateSection = async (sec) => {
    try {
      await api.post('/sections', {
        pageSlug: sec.pageSlug,
        sectionType: sec.sectionType,
        title: `${sec.title} (Copy)`,
        subtitle: sec.subtitle,
        content: sec.content,
        isActive: false,
      });
      showToast('Section duplicated (saved as Hidden so you can edit it first).');
      await loadPagesAndSections();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleActive = async (sec) => {
    try {
      await api.put(`/sections/${sec.id}`, {
        pageSlug: sec.pageSlug,
        sectionType: sec.sectionType,
        title: sec.title,
        subtitle: sec.subtitle,
        content: sec.content,
        isActive: !sec.isActive,
      });
      showToast(`Section ${!sec.isActive ? 'shown' : 'hidden'} on website.`);
      await loadPagesAndSections();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const moveSection = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setSections(next);
    try {
      await api.put('/sections/reorder', { orderedIds: next.map((s) => s.id) });
      showToast('Section order updated.');
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
      loadPagesAndSections();
    }
  };

  const removeSection = async (id) => {
    if (!window.confirm('Delete this section permanently?')) return;
    try {
      await api.delete(`/sections/${id}`);
      showToast('Section deleted.', 'info');
      await loadPagesAndSections();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const saveSection = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/sections/${editingId}`, form);
        showToast('Section updated live on the website!');
      } else {
        await api.post('/sections', form);
        showToast('New section added to the website!');
      }
      setEditorOpen(false);
      await loadPagesAndSections();
      refreshStore();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const uploadImage = async (file, onUrl, fieldKey) => {
    if (!file) return;
    setUploadingField(fieldKey);
    try {
      const fd = new FormData();
      fd.append('folder', 'sections');
      fd.append('images', file);
      const res = await api.upload('/uploads/images', fd);
      if (res.urls?.[0]) {
        onUrl(res.urls[0]);
        showToast('Image uploaded and optimized to WebP.');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingField('');
    }
  };

  const setContentField = (key, value) =>
    setForm((f) => ({ ...f, content: { ...(f.content || {}), [key]: value } }));

  const previewUrl = selectedPage === 'home' ? '/' : ['about', 'faqs', 'shipping', 'returns', 'privacy-policy', 'terms'].includes(selectedPage) ? `/${selectedPage}` : `/page/${selectedPage}`;

  return (
    <>
      <SEO title="Website Page & Section Builder — Admin" />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">
              Website Page &amp; Section Builder
            </h1>
            <p className="text-xs text-neutral-500">
              Add new sections, edit existing content &amp; imagery, reorder layout, or toggle visibility live on the website.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to={previewUrl} target="_blank" className="btn-outline rounded-lg py-2.5 text-xs">
              <ExternalLink className="w-3.5 h-3.5" /> Preview Page
            </Link>
            <button type="button" onClick={() => setPickerOpen(true)} className="btn-primary rounded-lg">
              <Plus className="w-4 h-4" /> Add New Section
            </button>
          </div>
        </div>

        {/* Page Selector */}
        <div className="bg-white border border-softgray rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-bold uppercase tracking-wider text-charcoal">
              Editing Sections For:
            </label>
            <select
              value={selectedPage}
              onChange={(e) => setSelectedPage(e.target.value)}
              className="input-luxury py-2 text-xs w-60 rounded-lg font-semibold"
            >
              <option value="home">Homepage (/)</option>
              {pages.map((pg) => (
                <option key={pg.id} value={pg.slug}>
                  {pg.title} ({pg.isSystemPage ? `/${pg.slug}` : `/page/${pg.slug}`})
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-neutral-500">
            <strong>{sections.length}</strong> section(s) on this page · Changes publish immediately
          </p>
        </div>

        {/* Sections List */}
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white border border-softgray rounded-xl p-8 text-center text-sm text-neutral-400">
              Loading sections...
            </div>
          ) : sections.length === 0 ? (
            <div className="bg-white border border-dashed border-softgray rounded-xl p-12 text-center">
              <Layers className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
              <p className="font-serif text-xl text-charcoal">No custom sections on this page yet</p>
              <p className="text-xs text-neutral-500 mt-1 mb-5">
                Click &ldquo;Add New Section&rdquo; to insert hero banners, product rows, editorial stories, promos, or testimonials.
              </p>
              <button type="button" onClick={() => setPickerOpen(true)} className="btn-primary rounded-lg">
                <Plus className="w-4 h-4" /> Add First Section
              </button>
            </div>
          ) : (
            sections.map((sec, idx) => {
              const tpl = SECTION_TEMPLATES.find((t) => t.type === sec.sectionType);
              return (
                <div
                  key={sec.id}
                  className={`bg-white border rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm transition-opacity ${
                    sec.isActive ? 'border-softgray' : 'border-dashed border-neutral-300 opacity-65'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSection(idx, -1)}
                        className="p-1 border border-softgray rounded hover:bg-ivory disabled:opacity-30"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sections.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        className="p-1 border border-softgray rounded hover:bg-ivory disabled:opacity-30"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-burgundy-50 text-burgundy px-2 py-0.5 rounded">
                          #{idx + 1} · {tpl?.label || sec.sectionType}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                            sec.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-600'
                          }`}
                        >
                          {sec.isActive ? 'Visible' : 'Hidden'}
                        </span>
                      </div>
                      <h3 className="font-serif text-lg font-semibold text-charcoal mt-1 truncate">
                        {sec.title}
                      </h3>
                      {sec.subtitle && <p className="text-xs text-neutral-500 truncate">{sec.subtitle}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleActive(sec)}
                      className="px-3 py-1.5 rounded-lg border border-softgray text-xs font-medium hover:bg-ivory inline-flex items-center gap-1.5"
                      title={sec.isActive ? 'Hide section' : 'Show section'}
                    >
                      {sec.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {sec.isActive ? 'Hide' : 'Show'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(sec)}
                      className="px-3 py-1.5 rounded-lg bg-charcoal text-white text-xs font-medium hover:bg-burgundy inline-flex items-center gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateSection(sec)}
                      className="p-2 rounded-lg border border-softgray text-neutral-600 hover:text-charcoal"
                      title="Duplicate section"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSection(sec.id)}
                      className="p-2 rounded-lg border border-softgray text-rose-600 hover:bg-rose-50"
                      title="Delete section"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Add New Section Template Picker Modal */}
        {pickerOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
            <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-softgray pb-3">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-charcoal">Choose a Section Type to Add</h2>
                  <p className="text-xs text-neutral-500">Pick any section blueprint — you can customize every text, image, and button next.</p>
                </div>
                <button type="button" onClick={() => setPickerOpen(false)}><X className="w-5 h-5" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {SECTION_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.type}
                    type="button"
                    onClick={() => startFromTemplate(tpl)}
                    className="text-left p-4 border border-softgray rounded-xl hover:border-burgundy hover:bg-burgundy-50/30 transition-all group"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-burgundy">{tpl.type}</span>
                    <h3 className="font-semibold text-sm text-charcoal group-hover:text-burgundy mt-0.5">{tpl.label}</h3>
                    <p className="text-xs text-neutral-500 mt-1 leading-relaxed">{tpl.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Section Editor Modal */}
        {editorOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
            <div className="bg-white rounded-xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
              <div className="sticky top-0 bg-white border-b border-softgray px-6 py-4 flex items-center justify-between z-10">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-burgundy">{form.sectionType}</span>
                  <h2 className="font-serif text-xl font-semibold text-charcoal">
                    {editingId ? 'Edit Section' : 'Configure New Section'}
                  </h2>
                </div>
                <button type="button" onClick={() => setEditorOpen(false)}><X className="w-5 h-5" /></button>
              </div>

              <form onSubmit={saveSection} className="p-6 space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Heading / Title *</label>
                    <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-luxury rounded" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Eyebrow / Subtitle</label>
                    <input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="input-luxury rounded" />
                  </div>
                </div>

                {/* Background Tone (applicable to most sections) */}
                {!['HERO', 'PROMO_SPLIT', 'PROMO_BANNER_FULL'].includes(form.sectionType) && (
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Section Background Tone</label>
                    <select
                      value={form.content?.bgTone || 'ivory'}
                      onChange={(e) => setContentField('bgTone', e.target.value)}
                      className="input-luxury rounded"
                    >
                      <option value="ivory">Warm Ivory (#F7F5F0)</option>
                      <option value="white">Crisp White (#FFFFFF)</option>
                      <option value="charcoal">Luxury Charcoal (Dark)</option>
                      <option value="burgundy">Brand Burgundy (Accent)</option>
                    </select>
                  </div>
                )}

                {/* HERO Fields */}
                {form.sectionType === 'HERO' && (
                  <div className="space-y-3 border-t border-softgray pt-4">
                    <input placeholder="Description text" value={form.content?.description || ''} onChange={(e) => setContentField('description', e.target.value)} className="input-luxury rounded" />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input placeholder="CTA Button Text" value={form.content?.ctaText || ''} onChange={(e) => setContentField('ctaText', e.target.value)} className="input-luxury rounded" />
                      <input placeholder="CTA Link (/sale, /shop)" value={form.content?.ctaUrl || ''} onChange={(e) => setContentField('ctaUrl', e.target.value)} className="input-luxury rounded" />
                      <select value={form.content?.align || 'left'} onChange={(e) => setContentField('align', e.target.value)} className="input-luxury rounded">
                        <option value="left">Text Left</option>
                        <option value="center">Text Center</option>
                        <option value="right">Text Right</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <input placeholder="Desktop Image URL" value={form.content?.desktopImage || ''} onChange={(e) => setContentField('desktopImage', e.target.value)} className="input-luxury rounded flex-1" />
                      <label className="btn-outline py-2 px-3 text-xs cursor-pointer rounded shrink-0">
                        <Upload className="w-3.5 h-3.5" /> {uploadingField === 'heroDesk' ? '...' : 'Upload'}
                        <input type="file" accept="image/*" onChange={(e) => uploadImage(e.target.files?.[0], (u) => setContentField('desktopImage', u), 'heroDesk')} className="hidden" />
                      </label>
                    </div>
                    <div className="flex gap-2">
                      <input placeholder="Mobile Image URL (optional)" value={form.content?.mobileImage || ''} onChange={(e) => setContentField('mobileImage', e.target.value)} className="input-luxury rounded flex-1" />
                      <label className="btn-outline py-2 px-3 text-xs cursor-pointer rounded shrink-0">
                        <Upload className="w-3.5 h-3.5" /> {uploadingField === 'heroMob' ? '...' : 'Upload'}
                        <input type="file" accept="image/*" onChange={(e) => uploadImage(e.target.files?.[0], (u) => setContentField('mobileImage', u), 'heroMob')} className="hidden" />
                      </label>
                    </div>
                  </div>
                )}

                {/* CATEGORY_GRID Fields */}
                {form.sectionType === 'CATEGORY_GRID' && (
                  <div className="space-y-3 border-t border-softgray pt-4">
                    <div className="flex justify-between items-center">
                      <p className="text-xs font-bold uppercase text-charcoal">Category Cards</p>
                      <button
                        type="button"
                        onClick={() =>
                          setContentField('cards', [
                            ...(form.content?.cards || []),
                            { title: 'NEW COLLECTION', ctaText: 'EXPLORE', to: '/shop', image: '/images/campaigns/cat-ladies.webp' },
                          ])
                        }
                        className="text-xs font-semibold text-burgundy hover:underline"
                      >
                        + Add Card
                      </button>
                    </div>
                    {(form.content?.cards || []).map((card, idx) => (
                      <div key={idx} className="p-3 bg-ivory rounded-lg border border-softgray space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            placeholder="Card Title"
                            value={card.title || ''}
                            onChange={(e) => {
                              const next = [...(form.content?.cards || [])];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setContentField('cards', next);
                            }}
                            className="input-luxury py-1.5 text-xs rounded"
                          />
                          <input
                            placeholder="Button Text"
                            value={card.ctaText || ''}
                            onChange={(e) => {
                              const next = [...(form.content?.cards || [])];
                              next[idx] = { ...next[idx], ctaText: e.target.value };
                              setContentField('cards', next);
                            }}
                            className="input-luxury py-1.5 text-xs rounded"
                          />
                          <input
                            placeholder="Destination URL (/ladies)"
                            value={card.to || ''}
                            onChange={(e) => {
                              const next = [...(form.content?.cards || [])];
                              next[idx] = { ...next[idx], to: e.target.value };
                              setContentField('cards', next);
                            }}
                            className="input-luxury py-1.5 text-xs rounded"
                          />
                        </div>
                        <div className="flex gap-2 items-center">
                          <input
                            placeholder="Image URL"
                            value={card.image || ''}
                            onChange={(e) => {
                              const next = [...(form.content?.cards || [])];
                              next[idx] = { ...next[idx], image: e.target.value };
                              setContentField('cards', next);
                            }}
                            className="input-luxury py-1.5 text-xs rounded flex-1"
                          />
                          <label className="btn-outline py-1.5 px-2.5 text-[11px] cursor-pointer rounded">
                            <Upload className="w-3 h-3" />
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                uploadImage(
                                  e.target.files?.[0],
                                  (u) => {
                                    const next = [...(form.content?.cards || [])];
                                    next[idx] = { ...next[idx], image: u };
                                    setContentField('cards', next);
                                  },
                                  `card-${idx}`
                                )
                              }
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setContentField('cards', (form.content?.cards || []).filter((_, i) => i !== idx))}
                            className="text-rose-600 text-xs font-semibold px-2"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* FEATURED_PRODUCTS Fields */}
                {form.sectionType === 'FEATURED_PRODUCTS' && (
                  <div className="space-y-3 border-t border-softgray pt-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Product Feed Source</label>
                        <select value={form.content?.source || 'bestseller'} onChange={(e) => setContentField('source', e.target.value)} className="input-luxury rounded">
                          <option value="bestseller">Bestsellers</option>
                          <option value="newArrival">New Arrivals</option>
                          <option value="onSale">On Sale Items</option>
                          <option value="featured">Featured Products</option>
                          <option value="category">Specific Category</option>
                          <option value="all">Latest All Products</option>
                        </select>
                      </div>
                      {form.content?.source === 'category' && (
                        <div>
                          <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Category</label>
                          <select value={form.content?.categorySlug || ''} onChange={(e) => setContentField('categorySlug', e.target.value)} className="input-luxury rounded">
                            <option value="">Choose Category</option>
                            {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
                          </select>
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Number of Products</label>
                        <select value={form.content?.limit || 4} onChange={(e) => setContentField('limit', Number(e.target.value))} className="input-luxury rounded">
                          <option value={4}>4 Products (1 Row)</option>
                          <option value={8}>8 Products (2 Rows)</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input placeholder="Bottom CTA Text" value={form.content?.ctaText || ''} onChange={(e) => setContentField('ctaText', e.target.value)} className="input-luxury rounded" />
                      <input placeholder="Bottom CTA URL (/shop)" value={form.content?.ctaUrl || ''} onChange={(e) => setContentField('ctaUrl', e.target.value)} className="input-luxury rounded" />
                    </div>
                  </div>
                )}

                {/* PROMO_SPLIT Fields */}
                {form.sectionType === 'PROMO_SPLIT' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-softgray pt-4">
                    {['left', 'right'].map((side) => {
                      const obj = form.content?.[side] || {};
                      const updateSide = (k, v) => setContentField(side, { ...obj, [k]: v });
                      return (
                        <div key={side} className="p-3.5 bg-ivory rounded-lg border border-softgray space-y-2.5">
                          <p className="text-xs font-bold uppercase text-burgundy">{side} Banner</p>
                          <input placeholder="Title" value={obj.title || ''} onChange={(e) => updateSide('title', e.target.value)} className="input-luxury py-1.5 text-xs rounded" />
                          <input placeholder="Button Text" value={obj.ctaText || ''} onChange={(e) => updateSide('ctaText', e.target.value)} className="input-luxury py-1.5 text-xs rounded" />
                          <input placeholder="Link URL" value={obj.ctaUrl || ''} onChange={(e) => updateSide('ctaUrl', e.target.value)} className="input-luxury py-1.5 text-xs rounded" />
                          <div className="flex gap-2">
                            <input placeholder="Image URL" value={obj.image || ''} onChange={(e) => updateSide('image', e.target.value)} className="input-luxury py-1.5 text-xs rounded flex-1" />
                            <label className="btn-outline py-1.5 px-2.5 text-xs cursor-pointer rounded">
                              <Upload className="w-3.5 h-3.5" />
                              <input type="file" accept="image/*" onChange={(e) => uploadImage(e.target.files?.[0], (u) => updateSide('image', u), side)} className="hidden" />
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* EDITORIAL_STORY / PROMO_BANNER_FULL / CUSTOM_CONTENT */}
                {['EDITORIAL_STORY', 'PROMO_BANNER_FULL', 'CUSTOM_CONTENT'].includes(form.sectionType) && (
                  <div className="space-y-3 border-t border-softgray pt-4">
                    {form.sectionType === 'EDITORIAL_STORY' && (
                      <select value={form.content?.imagePosition || 'left'} onChange={(e) => setContentField('imagePosition', e.target.value)} className="input-luxury rounded">
                        <option value="left">Image on Left, Text on Right</option>
                        <option value="right">Text on Left, Image on Right</option>
                      </select>
                    )}
                    <textarea
                      rows={4}
                      placeholder="Body / Description Text"
                      value={form.sectionType === 'PROMO_BANNER_FULL' ? form.content?.description || '' : form.content?.body || ''}
                      onChange={(e) => setContentField(form.sectionType === 'PROMO_BANNER_FULL' ? 'description' : 'body', e.target.value)}
                      className="input-luxury rounded"
                    />
                    <div className="flex gap-2">
                      <input placeholder="Image URL" value={form.content?.image || ''} onChange={(e) => setContentField('image', e.target.value)} className="input-luxury rounded flex-1" />
                      <label className="btn-outline py-2 px-3 text-xs cursor-pointer rounded shrink-0">
                        <Upload className="w-3.5 h-3.5" /> Upload
                        <input type="file" accept="image/*" onChange={(e) => uploadImage(e.target.files?.[0], (u) => setContentField('image', u), 'edImg')} className="hidden" />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input placeholder="CTA Button Text (optional)" value={form.content?.ctaText || ''} onChange={(e) => setContentField('ctaText', e.target.value)} className="input-luxury rounded" />
                      <input placeholder="CTA Destination URL" value={form.content?.ctaUrl || ''} onChange={(e) => setContentField('ctaUrl', e.target.value)} className="input-luxury rounded" />
                    </div>
                  </div>
                )}

                {/* FEATURES_BAR */}
                {form.sectionType === 'FEATURES_BAR' && (
                  <div className="space-y-3 border-t border-softgray pt-4">
                    <div className="flex justify-between items-center">
                      <p className="text-xs font-bold uppercase text-charcoal">Feature Highlights</p>
                      <button
                        type="button"
                        onClick={() => setContentField('items', [...(form.content?.items || []), { icon: 'sparkles', title: 'New Benefit', description: 'Describe benefit here.' }])}
                        className="text-xs font-semibold text-burgundy hover:underline"
                      >
                        + Add Item
                      </button>
                    </div>
                    {(form.content?.items || []).map((item, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-2.5 bg-ivory rounded border border-softgray">
                        <select
                          value={item.icon || 'sparkles'}
                          onChange={(e) => {
                            const next = [...(form.content?.items || [])];
                            next[idx] = { ...next[idx], icon: e.target.value };
                            setContentField('items', next);
                          }}
                          className="input-luxury py-1.5 text-xs rounded"
                        >
                          <option value="truck">Truck (Delivery)</option>
                          <option value="returns">Returns</option>
                          <option value="shield">Shield (Trust)</option>
                          <option value="sparkles">Sparkles (Quality)</option>
                          <option value="award">Award</option>
                          <option value="star">Star</option>
                        </select>
                        <input
                          placeholder="Title"
                          value={item.title || ''}
                          onChange={(e) => {
                            const next = [...(form.content?.items || [])];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setContentField('items', next);
                          }}
                          className="input-luxury py-1.5 text-xs rounded"
                        />
                        <input
                          placeholder="Description"
                          value={item.description || ''}
                          onChange={(e) => {
                            const next = [...(form.content?.items || [])];
                            next[idx] = { ...next[idx], description: e.target.value };
                            setContentField('items', next);
                          }}
                          className="input-luxury py-1.5 text-xs rounded"
                        />
                        <button type="button" onClick={() => setContentField('items', (form.content?.items || []).filter((_, i) => i !== idx))} className="text-xs text-rose-600 font-semibold">
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* TESTIMONIALS */}
                {form.sectionType === 'TESTIMONIALS' && (
                  <div className="space-y-3 border-t border-softgray pt-4">
                    <div className="flex justify-between items-center">
                      <p className="text-xs font-bold uppercase text-charcoal">Testimonials</p>
                      <button
                        type="button"
                        onClick={() => setContentField('items', [...(form.content?.items || []), { author: 'Customer Name', location: 'Lahore', rating: 5, quote: 'Wonderful fabric and fast shipping.' }])}
                        className="text-xs font-semibold text-burgundy hover:underline"
                      >
                        + Add Quote
                      </button>
                    </div>
                    {(form.content?.items || []).map((t, idx) => (
                      <div key={idx} className="p-3 bg-ivory rounded border border-softgray space-y-2">
                        <div className="grid grid-cols-3 gap-2">
                          <input placeholder="Author" value={t.author || ''} onChange={(e) => { const n = [...form.content.items]; n[idx] = { ...n[idx], author: e.target.value }; setContentField('items', n); }} className="input-luxury py-1.5 text-xs rounded" />
                          <input placeholder="City" value={t.location || ''} onChange={(e) => { const n = [...form.content.items]; n[idx] = { ...n[idx], location: e.target.value }; setContentField('items', n); }} className="input-luxury py-1.5 text-xs rounded" />
                          <button type="button" onClick={() => setContentField('items', form.content.items.filter((_, i) => i !== idx))} className="text-xs text-rose-600 font-semibold">Remove</button>
                        </div>
                        <textarea rows={2} placeholder="Quote" value={t.quote || ''} onChange={(e) => { const n = [...form.content.items]; n[idx] = { ...n[idx], quote: e.target.value }; setContentField('items', n); }} className="input-luxury py-1.5 text-xs rounded" />
                      </div>
                    ))}
                  </div>
                )}

                {/* BRANDS_STRIP */}
                {form.sectionType === 'BRANDS_STRIP' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-softgray pt-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Slider Speed (seconds per loop)</label>
                      <input type="number" min="10" max="90" value={form.content?.sliderSpeed || 28} onChange={(e) => setContentField('sliderSpeed', Number(e.target.value))} className="input-luxury rounded" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Footer Disclaimer Note</label>
                      <input value={form.content?.disclaimer || ''} onChange={(e) => setContentField('disclaimer', e.target.value)} className="input-luxury rounded" />
                    </div>
                  </div>
                )}

                <label className="flex items-center gap-2 text-xs pt-2">
                  <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-burgundy w-4 h-4" />
                  Visible on Live Storefront
                </label>

                <div className="flex justify-end gap-2 pt-3 border-t border-softgray">
                  <button type="button" onClick={() => setEditorOpen(false)} className="btn-outline rounded">Cancel</button>
                  <button type="submit" disabled={saving} className="btn-primary rounded">
                    {saving ? 'Saving...' : editingId ? 'Save Section' : 'Add Section'}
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
