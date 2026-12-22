import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { formatPKR, formatDate } from '../../utils/format';

const EMPTY = {
  code: '',
  description: '',
  discountType: 'PERCENTAGE',
  discountValue: 10,
  minOrderAmount: 0,
  maxDiscount: '',
  usageLimit: '',
  expiresAt: '',
  isActive: true,
};

export default function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = useCallback(async () => {
    const res = await api.get('/coupons');
    setCoupons(res.coupons || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditingId(c.id);
    setForm({
      code: c.code,
      description: c.description || '',
      discountType: c.discountType,
      discountValue: c.discountValue,
      minOrderAmount: c.minOrderAmount || 0,
      maxDiscount: c.maxDiscount || '',
      usageLimit: c.usageLimit || '',
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '',
      isActive: c.isActive,
    });
    setModalOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount || 0),
        maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        expiresAt: form.expiresAt || null,
      };
      if (editingId) await api.put(`/coupons/${editingId}`, payload);
      else await api.post('/coupons', payload);
      showToast(editingId ? 'Coupon updated.' : 'Coupon created.');
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this coupon?')) return;
    try {
      await api.delete(`/coupons/${id}`);
      showToast('Coupon deleted.', 'info');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <>
      <SEO title="Manage Coupons — Admin" />
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">Coupons &amp; Discounts</h1>
            <p className="text-xs text-neutral-500">Create promotional discount codes validated server-side at checkout.</p>
          </div>
          <button type="button" onClick={openNew} className="btn-primary rounded-lg"><Plus className="w-4 h-4" /> New Coupon</button>
        </div>

        <div className="bg-white border border-softgray rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-neutral-500 border-b border-softgray">
              <tr>
                <th className="p-3.5">Code</th>
                <th className="p-3.5">Discount</th>
                <th className="p-3.5">Min Order</th>
                <th className="p-3.5">Usage</th>
                <th className="p-3.5">Expiry</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-softgray">
              {coupons.map((c) => (
                <tr key={c.id} className="hover:bg-ivory/40">
                  <td className="p-3.5 font-bold text-burgundy">{c.code}</td>
                  <td className="p-3.5 text-xs font-semibold">
                    {c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : formatPKR(c.discountValue)}
                    {c.maxDiscount ? ` (max ${formatPKR(c.maxDiscount)})` : ''}
                  </td>
                  <td className="p-3.5 text-xs">{formatPKR(c.minOrderAmount)}</td>
                  <td className="p-3.5 text-xs">{c.usedCount} / {c.usageLimit || '∞'}</td>
                  <td className="p-3.5 text-xs text-neutral-500">{c.expiresAt ? formatDate(c.expiresAt) : 'No expiry'}</td>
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
                <h2 className="font-serif text-xl font-semibold">{editingId ? 'Edit Coupon' : 'Create Coupon'}</h2>
                <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={save} className="space-y-3.5 text-sm">
                <input required placeholder="Coupon Code (e.g. EID20) *" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="input-luxury rounded uppercase" />
                <div className="grid grid-cols-2 gap-3">
                  <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })} className="input-luxury rounded">
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed Amount (PKR)</option>
                  </select>
                  <input required type="number" min="1" placeholder="Value *" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} className="input-luxury rounded" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" min="0" placeholder="Min Order (PKR)" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} className="input-luxury rounded" />
                  <input type="number" min="0" placeholder="Max Discount (PKR)" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} className="input-luxury rounded" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" min="1" placeholder="Usage Limit (blank = unlimited)" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} className="input-luxury rounded" />
                  <input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className="input-luxury rounded" />
                </div>
                <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-luxury rounded" />
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-burgundy" /> Active
                </label>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalOpen(false)} className="btn-outline rounded">Cancel</button>
                  <button type="submit" className="btn-primary rounded">Save Coupon</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
