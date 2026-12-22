import { useEffect, useState, useCallback } from 'react';
import { Check, X, Trash2, Star } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { formatDate } from '../../utils/format';

export default function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [filter, setFilter] = useState('ALL');

  const load = useCallback(async () => {
    const res = await api.get(`/admin/reviews?status=${filter}`);
    setReviews(res.reviews || []);
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (id, status) => {
    await api.put(`/admin/reviews/${id}`, { status });
    showToast(`Review marked ${status}.`);
    load();
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this review permanently?')) return;
    await api.delete(`/admin/reviews/${id}`);
    showToast('Review deleted.', 'info');
    load();
  };

  return (
    <>
      <SEO title="Moderate Reviews — Admin" />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">Product Reviews</h1>
            <p className="text-xs text-neutral-500">Approve, reject, or delete customer reviews before they appear on product pages.</p>
          </div>
          <div className="flex gap-2">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${filter === s ? 'bg-burgundy text-white' : 'bg-white border border-softgray text-charcoal'}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {reviews.length === 0 ? (
            <div className="bg-white border border-softgray rounded-xl p-10 text-center text-sm text-neutral-400">
              No reviews match this filter.
            </div>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="bg-white border border-softgray rounded-xl p-5 flex flex-col sm:flex-row justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-charcoal">{r.reviewerName}</span>
                    <span className="text-xs text-neutral-400">on <strong>{r.product?.name}</strong></span>
                    <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${r.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : r.status === 'REJECTED' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>
                      {r.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-current' : 'text-neutral-300'}`} />
                    ))}
                  </div>
                  {r.title && <p className="text-sm font-medium text-charcoal">{r.title}</p>}
                  <p className="text-xs text-neutral-600">{r.comment}</p>
                  <p className="text-[11px] text-neutral-400">{formatDate(r.createdAt)}</p>
                </div>
                <div className="flex items-start gap-2 shrink-0">
                  <button type="button" onClick={() => setStatus(r.id, 'APPROVED')} className="px-3 py-1.5 rounded bg-emerald-50 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1 hover:bg-emerald-100">
                    <Check className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button type="button" onClick={() => setStatus(r.id, 'REJECTED')} className="px-3 py-1.5 rounded bg-amber-50 text-amber-800 text-xs font-semibold inline-flex items-center gap-1 hover:bg-amber-100">
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button type="button" onClick={() => remove(r.id)} className="p-1.5 rounded text-rose-600 hover:bg-rose-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
