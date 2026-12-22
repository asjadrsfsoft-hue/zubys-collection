import { useEffect, useState, useCallback } from 'react';
import {
  Inbox,
  Search,
  Send,
  Trash2,
  Eye,
  CheckCircle2,
  Archive,
  X,
  Phone,
  Mail,
  RefreshCw,
  MessageCircle,
} from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { formatDateTime } from '../../utils/format';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

const STATUS_BADGE = {
  NEW: 'bg-burgundy-50 text-burgundy border-burgundy/20',
  READ: 'bg-sky-50 text-sky-800 border-sky-200',
  REPLIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ARCHIVED: 'bg-neutral-100 text-neutral-600 border-neutral-200',
};

export default function AdminInquiriesPage() {
  const { showToast } = useToast();
  const [inquiries, setInquiries] = useState([]);
  const [stats, setStats] = useState({ total: 0, newCount: 0, readCount: 0, repliedCount: 0, archivedCount: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ status: statusFilter });
      if (search.trim()) qs.set('q', search.trim());
      const res = await api.get(`/admin/inquiries?${qs.toString()}`);
      setInquiries(res.inquiries || []);
      setStats(res.stats || { total: 0, newCount: 0, readCount: 0, repliedCount: 0, archivedCount: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openInquiry = async (item) => {
    setActive(item);
    setReplyText(item.adminReply || '');
    if (item.status === 'NEW') {
      try {
        const res = await api.put(`/admin/inquiries/${item.id}`, { status: 'READ' });
        setActive(res.inquiry);
        load();
      } catch {
        // ignore
      }
    }
  };

  const changeStatus = async (id, status) => {
    try {
      const res = await api.put(`/admin/inquiries/${id}`, { status });
      if (active?.id === id) setActive(res.inquiry);
      showToast(`Marked as ${status}.`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !active) return;
    setSendingReply(true);
    try {
      const res = await api.post(`/admin/inquiries/${active.id}/reply`, { replyMessage: replyText.trim() });
      showToast(res.message);
      setActive(res.inquiry);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSendingReply(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this client inquiry permanently?')) return;
    try {
      await api.delete(`/admin/inquiries/${id}`);
      showToast('Inquiry deleted.', 'info');
      if (active?.id === id) setActive(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <>
      <SEO title="Contact Inquiries — Admin" />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">
              Contact Us Inquiries
            </h1>
            <p className="text-xs text-neutral-500">
              Read messages submitted from the Contact Us page and reply directly to clients via Gmail SMTP.
            </p>
          </div>
          <button type="button" onClick={load} className="btn-outline rounded-lg py-2 text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-softgray rounded-xl p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold">Total Messages</p>
            <p className="text-2xl font-bold text-charcoal mt-1">{stats.total}</p>
          </div>
          <div className="bg-white border border-softgray rounded-xl p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-burgundy font-semibold">New / Unread</p>
            <p className="text-2xl font-bold text-burgundy mt-1">{stats.newCount}</p>
          </div>
          <div className="bg-white border border-softgray rounded-xl p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-emerald-700 font-semibold">Replied</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{stats.repliedCount}</p>
          </div>
          <div className="bg-white border border-softgray rounded-xl p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold">Archived</p>
            <p className="text-2xl font-bold text-neutral-600 mt-1">{stats.archivedCount}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white border border-softgray rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              ['ALL', `All (${stats.total})`],
              ['NEW', `New (${stats.newCount})`],
              ['READ', `Read (${stats.readCount})`],
              ['REPLIED', `Replied (${stats.repliedCount})`],
              ['ARCHIVED', `Archived (${stats.archivedCount})`],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === val ? 'bg-burgundy text-white' : 'bg-ivory text-charcoal hover:bg-softgray'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, message..."
              className="input-luxury pl-9 py-1.5 text-xs rounded-lg"
            />
          </div>
        </div>

        {/* Inquiries List */}
        <div className="bg-white border border-softgray rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-neutral-500 border-b border-softgray">
              <tr>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Client</th>
                <th className="p-3.5">Subject &amp; Message</th>
                <th className="p-3.5">Received</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-softgray">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-neutral-400">Loading inquiries...</td></tr>
              ) : inquiries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-neutral-400 text-xs">
                    <Inbox className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No client inquiries found. Messages submitted on /contact appear here immediately.
                  </td>
                </tr>
              ) : (
                inquiries.map((item) => (
                  <tr
                    key={item.id}
                    className={`hover:bg-ivory/50 cursor-pointer ${item.status === 'NEW' ? 'bg-burgundy-50/20' : ''}`}
                    onClick={() => openInquiry(item)}
                  >
                    <td className="p-3.5 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 text-[11px] font-bold uppercase border rounded ${STATUS_BADGE[item.status] || ''}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-charcoal">{item.name}</p>
                      <p className="text-xs text-neutral-500">{item.email}</p>
                      {item.phone && <p className="text-[11px] text-neutral-400">{item.phone}</p>}
                    </td>
                    <td className="p-3.5 max-w-md">
                      <p className="font-semibold text-charcoal line-clamp-1">{item.subject}</p>
                      <p className="text-xs text-neutral-600 line-clamp-2 mt-0.5">{item.message}</p>
                    </td>
                    <td className="p-3.5 text-xs text-neutral-500 whitespace-nowrap">
                      {formatDateTime(item.createdAt)}
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => openInquiry(item)}
                        className="px-2.5 py-1 rounded bg-charcoal text-white text-xs font-semibold hover:bg-burgundy inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Read &amp; Reply
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 text-neutral-400 hover:text-rose-600 ml-1"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Read & Reply Modal */}
        {active && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
            <div className="bg-white rounded-xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-softgray pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 text-[10px] font-bold uppercase border rounded ${STATUS_BADGE[active.status] || ''}`}>
                      {active.status}
                    </span>
                    <span className="text-xs text-neutral-400">{formatDateTime(active.createdAt)}</span>
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-charcoal mt-1.5">{active.subject}</h2>
                </div>
                <button type="button" onClick={() => setActive(null)}><X className="w-5 h-5" /></button>
              </div>

              {/* Client Contact Info */}
              <div className="bg-ivory border border-softgray rounded-lg p-4 flex flex-wrap gap-x-6 gap-y-2 text-xs">
                <span className="font-semibold text-charcoal">{active.name}</span>
                <span className="inline-flex items-center gap-1 text-neutral-600">
                  <Mail className="w-3.5 h-3.5 text-burgundy" /> {active.email}
                </span>
                {active.phone && (
                  <>
                    <span className="inline-flex items-center gap-1 text-neutral-600">
                      <Phone className="w-3.5 h-3.5 text-burgundy" /> {active.phone}
                    </span>
                    <a
                      href={buildWhatsAppUrl(active.phone, `Assalam-o-Alaikum ${active.name}, thank you for contacting Zuby's Collection regarding "${active.subject}".`)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#25D366] text-white font-semibold hover:bg-[#1EBE5D]"
                    >
                      <MessageCircle className="w-3 h-3" /> WhatsApp Client
                    </a>
                  </>
                )}
              </div>

              {/* Full Client Message */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">Client Message</p>
                <div className="bg-white border border-softgray rounded-lg p-4 text-sm text-charcoal whitespace-pre-line leading-relaxed">
                  {active.message}
                </div>
              </div>

              {/* Previous Reply if any */}
              {active.adminReply && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-4 text-xs space-y-1">
                  <p className="font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Replied on {formatDateTime(active.repliedAt)}
                  </p>
                  <p className="text-emerald-950 whitespace-pre-line">{active.adminReply}</p>
                </div>
              )}

              {/* Direct Reply via SMTP */}
              <form onSubmit={handleReply} className="space-y-3 border-t border-softgray pt-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-charcoal">
                  Send Reply Directly to {active.email}
                </label>
                <textarea
                  required
                  rows={4}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write your reply here — it will be sent via collectionzubys@gmail.com..."
                  className="input-luxury rounded text-sm"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => changeStatus(active.id, 'ARCHIVED')}
                      className="btn-outline py-2 px-3 text-xs rounded"
                    >
                      <Archive className="w-3.5 h-3.5" /> Archive
                    </button>
                  </div>
                  <button type="submit" disabled={sendingReply} className="btn-primary rounded">
                    <Send className="w-4 h-4" />
                    {sendingReply ? 'Sending Email...' : 'Send Reply via Email'}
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
