import { useEffect, useState, useCallback } from 'react';
import { Search, Eye, Trash2, X, UserCheck, UserX } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { formatPKR, formatDate } from '../../utils/format';

export default function AdminCustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState(null);
  const [editForm, setEditForm] = useState({ fullName: '', phone: '', whatsapp: '', isActive: true });

  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (search.trim()) qs.set('q', search.trim());
    const res = await api.get(`/admin/customers?${qs.toString()}`);
    setCustomers(res.customers || []);
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const openDetail = async (id) => {
    const res = await api.get(`/admin/customers/${id}`);
    setDetail(res.customer);
    setEditForm({
      fullName: res.customer.fullName,
      phone: res.customer.phone || '',
      whatsapp: res.customer.whatsapp || '',
      isActive: res.customer.isActive,
    });
  };

  const toggleActive = async (c) => {
    try {
      await api.put(`/admin/customers/${c.id}`, { isActive: !c.isActive });
      showToast(`Customer account ${!c.isActive ? 'activated' : 'deactivated'}.`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/customers/${detail.id}`, editForm);
      showToast('Customer updated.');
      setDetail(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteCustomer = async (id) => {
    if (!window.confirm('Safely delete this customer account? Historical order records will be preserved.')) return;
    try {
      await api.delete(`/admin/customers/${id}`);
      showToast('Customer deleted.', 'info');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <>
      <SEO title="Manage Customers — Admin" />
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">Customers</h1>
          <p className="text-xs text-neutral-500">View registered customers, order histories, and account status.</p>
        </div>

        <div className="bg-white border border-softgray rounded-xl p-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers by name, email, phone..."
              className="input-luxury pl-9 py-2 text-xs rounded-lg"
            />
          </div>
        </div>

        <div className="bg-white border border-softgray rounded-xl overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-neutral-500 border-b border-softgray">
              <tr>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Phone</th>
                <th className="p-3.5">Joined</th>
                <th className="p-3.5">Orders</th>
                <th className="p-3.5">Total Spent</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-softgray">
              {customers.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-neutral-400">No customers found.</td></tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-ivory/40">
                    <td className="p-3.5">
                      <p className="font-semibold text-charcoal">{c.fullName}</p>
                      <p className="text-xs text-neutral-400">{c.email}</p>
                    </td>
                    <td className="p-3.5 text-xs">{c.phone || '—'}</td>
                    <td className="p-3.5 text-xs text-neutral-500">{formatDate(c.createdAt)}</td>
                    <td className="p-3.5 text-xs font-semibold">{c.orderCount}</td>
                    <td className="p-3.5 text-xs font-semibold">{formatPKR(c.totalSpent)}</td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 text-[11px] font-semibold rounded ${c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <button type="button" onClick={() => openDetail(c.id)} className="p-1.5 text-neutral-600 hover:text-burgundy" title="View & Edit"><Eye className="w-4 h-4" /></button>
                      <button type="button" onClick={() => toggleActive(c)} className="p-1.5 text-neutral-600 hover:text-charcoal" title={c.isActive ? 'Deactivate' : 'Activate'}>
                        {c.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                      </button>
                      <button type="button" onClick={() => deleteCustomer(c.id)} className="p-1.5 text-neutral-600 hover:text-rose-600" title="Delete"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {detail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
            <div className="bg-white rounded-xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-softgray pb-3">
                <h2 className="font-serif text-xl font-semibold">{detail.fullName}</h2>
                <button type="button" onClick={() => setDetail(null)}><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={saveEdit} className="space-y-3 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} className="input-luxury rounded" placeholder="Full Name" />
                  <input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="input-luxury rounded" placeholder="Phone" />
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={editForm.isActive} onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })} className="accent-burgundy" /> Account Active
                </label>
                <button type="submit" className="btn-primary rounded py-2">Save Changes</button>
              </form>
              <div className="border-t border-softgray pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-charcoal mb-2">
                  Order History ({detail.orders?.length || 0})
                </p>
                {!detail.orders?.length ? (
                  <p className="text-xs text-neutral-500">No orders placed yet.</p>
                ) : (
                  <div className="divide-y divide-softgray text-xs">
                    {detail.orders.map((o) => (
                      <div key={o.id} className="py-2 flex justify-between">
                        <span><strong>{o.orderNumber}</strong> · {formatDate(o.createdAt)} · {o.status}</span>
                        <span className="font-semibold">{formatPKR(o.grandTotal)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
