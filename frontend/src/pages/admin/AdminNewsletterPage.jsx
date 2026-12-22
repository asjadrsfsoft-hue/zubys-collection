import { useEffect, useState, useCallback } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { formatDateTime } from '../../utils/format';

export default function AdminNewsletterPage() {
  const { showToast } = useToast();
  const [subscribers, setSubscribers] = useState([]);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (search.trim()) qs.set('q', search.trim());
    const res = await api.get(`/newsletter?${qs.toString()}`);
    setSubscribers(res.subscribers || []);
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const toggleStatus = async (s) => {
    const next = s.status === 'ACTIVE' ? 'UNSUBSCRIBED' : 'ACTIVE';
    await api.put(`/newsletter/${s.id}`, { status: next });
    showToast(`Subscriber marked ${next}.`);
    load();
  };

  const remove = async (id) => {
    if (!window.confirm('Remove this subscriber?')) return;
    await api.delete(`/newsletter/${id}`);
    showToast('Subscriber removed.', 'info');
    load();
  };

  return (
    <>
      <SEO title="Newsletter Subscribers — Admin" />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">Newsletter Subscribers</h1>
            <p className="text-xs text-neutral-500">View, manage, and export email subscribers stored in SQLite.</p>
          </div>
          <a href="/api/newsletter/export" className="btn-outline rounded-lg">
            <Download className="w-4 h-4" /> Export CSV
          </a>
        </div>

        <div className="bg-white border border-softgray rounded-xl p-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search email..." className="input-luxury pl-9 py-2 text-xs rounded-lg" />
          </div>
        </div>

        <div className="bg-white border border-softgray rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-neutral-500 border-b border-softgray">
              <tr>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Subscribed At</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-softgray">
              {subscribers.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-neutral-400">No subscribers yet.</td></tr>
              ) : (
                subscribers.map((s) => (
                  <tr key={s.id} className="hover:bg-ivory/40">
                    <td className="p-3.5 font-medium text-charcoal">{s.email}</td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={() => toggleStatus(s)}
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded ${s.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-100 text-neutral-600'}`}
                      >
                        {s.status}
                      </button>
                    </td>
                    <td className="p-3.5 text-xs text-neutral-500">{formatDateTime(s.subscribedAt)}</td>
                    <td className="p-3.5 text-right">
                      <button type="button" onClick={() => remove(s.id)} className="p-1.5 text-neutral-500 hover:text-rose-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
