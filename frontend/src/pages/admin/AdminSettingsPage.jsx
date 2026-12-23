import { useEffect, useState } from 'react';
import { Save, Database, Upload, History, Palette, Navigation, Plus, Trash2 } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { useStore } from '../../contexts/StoreContext';
import { formatDateTime } from '../../utils/format';

const DEFAULT_NAV = [
  { label: 'New In', to: '/new-in', highlight: false },
  { label: 'Ladies', to: '/ladies', mega: 'ladies', highlight: false },
  { label: 'Gents', to: '/gents', mega: 'gents', highlight: false },
  { label: 'Brands', to: '/brands', mega: 'brands', highlight: false },
  { label: 'Western', to: '/western', highlight: false },
  { label: 'Sale', to: '/sale', highlight: true },
];

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const { refreshStore } = useStore();
  const [settings, setSettings] = useState({});
  const [navLinks, setNavLinks] = useState(DEFAULT_NAV);
  const [backups, setBackups] = useState([]);
  const [logs, setLogs] = useState([]);
  const [saving, setSaving] = useState(false);
  const [backingUp, setBackingUp] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/admin/settings'),
      api.get('/admin/backups'),
      api.get('/admin/activity-logs'),
    ]).then(([sRes, bRes, lRes]) => {
      const s = sRes.settings || {};
      setSettings(s);
      if (s.header_nav_links) {
        try {
          const parsed = JSON.parse(s.header_nav_links);
          if (Array.isArray(parsed) && parsed.length > 0) setNavLinks(parsed);
        } catch {
          // keep default
        }
      }
      setBackups(bRes.backups || []);
      setLogs(lRes.logs || []);
    });
  }, []);

  const setVal = (key, val) => setSettings((s) => ({ ...s, [key]: val }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...settings,
        header_nav_links: JSON.stringify(navLinks.filter((l) => l.label.trim() && l.to.trim())),
      };
      await api.put('/admin/settings', { settings: payload });
      await refreshStore();
      showToast('Website settings, theme & navigation saved live!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const resetThemeDefaults = () => {
    setSettings((s) => ({
      ...s,
      theme_primary_color: '#981B32',
      theme_primary_dark: '#720F24',
      theme_bg_ivory: '#F7F5F0',
      theme_charcoal: '#202020',
    }));
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('folder', 'branding');
    fd.append('images', file);
    try {
      const res = await api.upload('/uploads/images', fd);
      if (res.urls?.[0]) {
        setVal('logo_url', res.urls[0]);
        showToast('Logo uploaded. Click Save Settings to apply.');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const triggerBackup = async () => {
    setBackingUp(true);
    try {
      const res = await api.post('/admin/backups', {});
      setBackups(res.backups || []);
      showToast(`Backup created: ${res.backup.filename}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBackingUp(false);
    }
  };

  return (
    <>
      <SEO title="Website Settings — Admin" />
      <div className="space-y-8">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">Website Settings</h1>
          <p className="text-xs text-neutral-500">Configure store identity, announcement bar, shipping rules, social links, SEO defaults, and SQLite backups.</p>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Store Information */}
          <section className="bg-white border border-softgray rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal border-b border-softgray pb-2">
              Store Identity &amp; Contact Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Store Name</label>
                <input value={settings.store_name || ''} onChange={(e) => setVal('store_name', e.target.value)} className="input-luxury rounded" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Website Logo (Upload or URL)</label>
                <div className="flex items-center gap-3">
                  <div className="h-12 px-2.5 bg-ivory border border-softgray rounded flex items-center justify-center shrink-0">
                    <img
                      src={settings.logo_url || '/images/logo.png'}
                      alt="Current logo preview"
                      className="h-9 max-w-[120px] w-auto object-contain"
                    />
                  </div>
                  <input value={settings.logo_url || ''} onChange={(e) => setVal('logo_url', e.target.value)} className="input-luxury rounded flex-1 text-xs" placeholder="/images/logo.png" />
                  <label className="btn-outline py-2 px-3 text-xs cursor-pointer rounded shrink-0">
                    <Upload className="w-3.5 h-3.5" /> Upload
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Store Address</label>
                <input value={settings.store_address || ''} onChange={(e) => setVal('store_address', e.target.value)} className="input-luxury rounded" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Phone Number</label>
                <input value={settings.store_phone || ''} onChange={(e) => setVal('store_phone', e.target.value)} className="input-luxury rounded" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">WhatsApp Number</label>
                <input value={settings.store_whatsapp || ''} onChange={(e) => setVal('store_whatsapp', e.target.value)} className="input-luxury rounded" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Support Email</label>
                <input value={settings.store_email || ''} onChange={(e) => setVal('store_email', e.target.value)} className="input-luxury rounded" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Business Hours</label>
                <input value={settings.business_hours || ''} onChange={(e) => setVal('business_hours', e.target.value)} className="input-luxury rounded" />
              </div>
            </div>
          </section>

          {/* Announcement Bar & Shipping */}
          <section className="bg-white border border-softgray rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal border-b border-softgray pb-2">
              Announcement Bar, Shipping &amp; Payment
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="sm:col-span-2 flex items-center gap-3">
                <input
                  type="checkbox"
                  id="ann-enabled"
                  checked={settings.announcement_enabled !== 'false'}
                  onChange={(e) => setVal('announcement_enabled', e.target.checked ? 'true' : 'false')}
                  className="accent-burgundy w-4 h-4"
                />
                <label htmlFor="ann-enabled" className="text-xs font-semibold uppercase text-charcoal">
                  Enable Top Announcement Bar
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Announcement Text</label>
                <input value={settings.announcement_text || ''} onChange={(e) => setVal('announcement_text', e.target.value)} className="input-luxury rounded" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Standard Shipping Charges (PKR)</label>
                <input type="number" value={settings.shipping_charges || '250'} onChange={(e) => setVal('shipping_charges', e.target.value)} className="input-luxury rounded" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Free Shipping Threshold (PKR)</label>
                <input type="number" value={settings.free_shipping_threshold || '5000'} onChange={(e) => setVal('free_shipping_threshold', e.target.value)} className="input-luxury rounded" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Bank Transfer Instructions</label>
                <textarea rows={2} value={settings.bank_transfer_instructions || ''} onChange={(e) => setVal('bank_transfer_instructions', e.target.value)} className="input-luxury rounded" />
              </div>
            </div>
          </section>

          {/* Live Theme Colors */}
          <section className="bg-white border border-softgray rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-softgray pb-2">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-burgundy" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal">
                  Brand Theme Colors (Live Update)
                </h2>
              </div>
              <button type="button" onClick={resetThemeDefaults} className="text-xs font-semibold text-burgundy hover:underline">
                Reset Luxury Defaults
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              {[
                ['theme_primary_color', 'Primary Burgundy', '#981B32'],
                ['theme_primary_dark', 'Dark Burgundy', '#720F24'],
                ['theme_bg_ivory', 'Background Ivory', '#F7F5F0'],
                ['theme_charcoal', 'Footer Charcoal', '#202020'],
              ].map(([key, label, def]) => (
                <div key={key} className="space-y-1.5">
                  <label className="block font-semibold uppercase text-neutral-500">{label}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={settings[key] || def}
                      onChange={(e) => setVal(key, e.target.value)}
                      className="w-10 h-9 border border-softgray rounded cursor-pointer"
                    />
                    <input
                      value={settings[key] || def}
                      onChange={(e) => setVal(key, e.target.value)}
                      className="input-luxury py-1.5 text-xs font-mono rounded flex-1"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Top Navigation Bar Editor */}
          <section className="bg-white border border-softgray rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-softgray pb-2">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-burgundy" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal">
                  Top Navigation Menu Links
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setNavLinks([...navLinks, { label: 'New Link', to: '/shop', highlight: false }])}
                className="text-xs font-semibold text-burgundy hover:underline inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Nav Link
              </button>
            </div>
            <div className="space-y-2.5">
              {navLinks.map((link, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-ivory/70 p-2.5 rounded border border-softgray">
                  <input
                    placeholder="Label"
                    value={link.label}
                    onChange={(e) => {
                      const next = [...navLinks];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setNavLinks(next);
                    }}
                    className="input-luxury py-1.5 text-xs rounded sm:col-span-3"
                  />
                  <input
                    placeholder="URL (/ladies, /page/eid)"
                    value={link.to}
                    onChange={(e) => {
                      const next = [...navLinks];
                      next[idx] = { ...next[idx], to: e.target.value };
                      setNavLinks(next);
                    }}
                    className="input-luxury py-1.5 text-xs rounded sm:col-span-4"
                  />
                  <select
                    value={link.mega || ''}
                    onChange={(e) => {
                      const next = [...navLinks];
                      next[idx] = { ...next[idx], mega: e.target.value || undefined };
                      setNavLinks(next);
                    }}
                    className="input-luxury py-1.5 text-xs rounded sm:col-span-2"
                  >
                    <option value="">No Mega Menu</option>
                    <option value="ladies">Ladies Mega</option>
                    <option value="gents">Gents Mega</option>
                    <option value="brands">Brands Mega</option>
                  </select>
                  <label className="flex items-center gap-1.5 text-xs sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={Boolean(link.highlight)}
                      onChange={(e) => {
                        const next = [...navLinks];
                        next[idx] = { ...next[idx], highlight: e.target.checked };
                        setNavLinks(next);
                      }}
                      className="accent-burgundy"
                    />
                    Accent
                  </label>
                  <button
                    type="button"
                    onClick={() => setNavLinks(navLinks.filter((_, i) => i !== idx))}
                    className="text-rose-600 p-1 sm:col-span-1 justify-self-end"
                    aria-label="Remove nav link"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Newsletter, Footer & Social & SEO */}
          <section className="bg-white border border-softgray rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal border-b border-softgray pb-2">
              Footer, Newsletter, Social Links &amp; Default SEO
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <input placeholder="Newsletter Heading" value={settings.newsletter_heading || ''} onChange={(e) => setVal('newsletter_heading', e.target.value)} className="input-luxury rounded" />
              <input placeholder="Newsletter Subtitle" value={settings.newsletter_subtitle || ''} onChange={(e) => setVal('newsletter_subtitle', e.target.value)} className="input-luxury rounded" />
              <input placeholder="Footer Brand Description" value={settings.store_description || ''} onChange={(e) => setVal('store_description', e.target.value)} className="input-luxury rounded sm:col-span-2" />
              <input placeholder="Footer Copyright Text" value={settings.footer_copyright || ''} onChange={(e) => setVal('footer_copyright', e.target.value)} className="input-luxury rounded sm:col-span-2" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <input placeholder="Facebook URL" value={settings.social_facebook || ''} onChange={(e) => setVal('social_facebook', e.target.value)} className="input-luxury rounded" />
              <input placeholder="Instagram URL" value={settings.social_instagram || ''} onChange={(e) => setVal('social_instagram', e.target.value)} className="input-luxury rounded" />
              <input placeholder="YouTube URL" value={settings.social_youtube || ''} onChange={(e) => setVal('social_youtube', e.target.value)} className="input-luxury rounded" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <input placeholder="Default SEO Title" value={settings.seo_default_title || ''} onChange={(e) => setVal('seo_default_title', e.target.value)} className="input-luxury rounded" />
              <input placeholder="Default SEO Description" value={settings.seo_default_description || ''} onChange={(e) => setVal('seo_default_description', e.target.value)} className="input-luxury rounded" />
            </div>
          </section>

          <button type="submit" disabled={saving} className="btn-primary rounded-lg px-8">
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save All Settings'}
          </button>
        </form>

        {/* SQLite Database Backups */}
        <section className="bg-white border border-softgray rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-softgray pb-3">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-burgundy" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal">SQLite Database Backups</h2>
            </div>
            <button type="button" onClick={triggerBackup} disabled={backingUp} className="btn-dark rounded-lg py-2 text-xs">
              {backingUp ? 'Backing up...' : 'Create Backup Now'}
            </button>
          </div>
          {backups.length === 0 ? (
            <p className="text-xs text-neutral-500">No backups created yet. Click &ldquo;Create Backup Now&rdquo; to snapshot the SQLite database safely.</p>
          ) : (
            <div className="divide-y divide-softgray text-xs">
              {backups.slice(0, 8).map((b) => (
                <div key={b.filename} className="py-2.5 flex justify-between">
                  <span className="font-mono text-charcoal">{b.filename}</span>
                  <span className="text-neutral-500">
                    {(b.sizeBytes / 1024).toFixed(1)} KB · {formatDateTime(b.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Admin Activity Log */}
        <section className="bg-white border border-softgray rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 border-b border-softgray pb-3">
            <History className="w-5 h-5 text-burgundy" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal">Recent Admin Activity Logs</h2>
          </div>
          <div className="divide-y divide-softgray text-xs max-h-64 overflow-y-auto">
            {logs.slice(0, 15).map((l) => (
              <div key={l.id} className="py-2 flex justify-between gap-3">
                <span>
                  <strong className="text-burgundy">{l.action}</strong> ({l.entityType}
                  {l.entityId ? ` #${l.entityId}` : ''}) — {l.user?.fullName || 'System'}
                </span>
                <span className="text-neutral-400 shrink-0">{formatDateTime(l.createdAt)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
