import { useEffect, useState, useCallback } from 'react';
import { Search, Download, Eye, Printer, X } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { formatPKR, formatDateTime, ORDER_STATUS_META, PAYMENT_STATUS_META } from '../../utils/format';

const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'];
const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'];

export default function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeOrder, setActiveOrder] = useState(null);
  const [updateForm, setUpdateForm] = useState({});
  const [saving, setSaving] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ status: statusFilter });
      if (search.trim()) qs.set('q', search.trim());
      const res = await api.get(`/admin/orders?${qs.toString()}`);
      setOrders(res.orders || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, showToast]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const openOrder = async (id) => {
    try {
      const res = await api.get(`/admin/orders/${id}`);
      const o = res.order;
      setActiveOrder(o);
      setUpdateForm({
        status: o.status,
        paymentStatus: o.paymentStatus,
        trackingNumber: o.trackingNumber || '',
        courierName: o.courierName || '',
        internalNotes: o.internalNotes || '',
        statusNote: '',
      });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put(`/admin/orders/${activeOrder.id}`, updateForm);
      setActiveOrder(res.order);
      setUpdateForm((f) => ({ ...f, statusNote: '' }));
      showToast('Order updated successfully.');
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <SEO title="Manage Orders — Admin" />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 no-print">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">Orders</h1>
            <p className="text-xs text-neutral-500">Process shipments, update statuses, print invoices, and export CSV.</p>
          </div>
          <a href="/api/admin/orders/export" className="btn-outline rounded-lg">
            <Download className="w-4 h-4" /> Export CSV
          </a>
        </div>

        <div className="bg-white border border-softgray rounded-xl p-4 flex flex-wrap gap-3 items-center justify-between no-print">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, customer, phone, city..."
              className="input-luxury pl-9 py-2 text-xs rounded-lg"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-luxury py-2 text-xs w-44 rounded-lg">
            <option value="ALL">All Statuses</option>
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="bg-white border border-softgray rounded-xl overflow-x-auto shadow-sm no-print">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-neutral-500 border-b border-softgray">
              <tr>
                <th className="p-3.5">Order #</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Payment</th>
                <th className="p-3.5">Order Status</th>
                <th className="p-3.5 text-right">Total</th>
                <th className="p-3.5 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-softgray">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-neutral-400">Loading orders...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-neutral-400">No orders found.</td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-ivory/40">
                    <td className="p-3.5 font-bold text-charcoal">{o.orderNumber}</td>
                    <td className="p-3.5">
                      <p className="font-medium text-charcoal">{o.customerName}</p>
                      <p className="text-xs text-neutral-400">{o.city} · {o.customerPhone}</p>
                    </td>
                    <td className="p-3.5 text-xs text-neutral-500">{formatDateTime(o.createdAt)}</td>
                    <td className="p-3.5 text-xs">
                      <span className={`px-2 py-0.5 rounded font-semibold ${PAYMENT_STATUS_META[o.paymentStatus]?.color || ''}`}>
                        {o.paymentMethod} · {o.paymentStatus}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 text-[11px] font-semibold border rounded ${ORDER_STATUS_META[o.status]?.color || ''}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-bold">{formatPKR(o.grandTotal)}</td>
                    <td className="p-3.5 text-right">
                      <button type="button" onClick={() => openOrder(o.id)} className="inline-flex items-center gap-1 text-xs font-semibold text-burgundy hover:underline">
                        <Eye className="w-3.5 h-3.5" /> Open
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Order Detail / Invoice Modal */}
        {activeOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
            <div className="bg-white rounded-xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-softgray pb-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-charcoal">
                    Invoice &amp; Order {activeOrder.orderNumber}
                  </h2>
                  <p className="text-xs text-neutral-500">{formatDateTime(activeOrder.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2 no-print">
                  <button type="button" onClick={() => window.print()} className="btn-outline py-2 px-3 text-xs rounded">
                    <Printer className="w-3.5 h-3.5" /> Print Invoice
                  </button>
                  <button type="button" onClick={() => setActiveOrder(null)} className="p-1.5"><X className="w-5 h-5" /></button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                <div className="bg-ivory p-4 rounded-lg space-y-1">
                  <p className="font-bold uppercase tracking-wider text-charcoal mb-1">Customer &amp; Shipping</p>
                  <p className="font-semibold text-sm">{activeOrder.customerName}</p>
                  <p>{activeOrder.customerEmail} · {activeOrder.customerPhone}</p>
                  <p>{activeOrder.shippingAddress}</p>
                  <p>{activeOrder.city}, {activeOrder.province} {activeOrder.postalCode}</p>
                </div>
                <div className="bg-ivory p-4 rounded-lg space-y-1">
                  <p className="font-bold uppercase tracking-wider text-charcoal mb-1">Financial Summary</p>
                  <p>Subtotal: <strong>{formatPKR(activeOrder.subtotal)}</strong></p>
                  <p>Discount: <strong>− {formatPKR(activeOrder.discountAmount)}</strong></p>
                  <p>Shipping: <strong>{formatPKR(activeOrder.shippingCost)}</strong></p>
                  <p className="text-sm pt-1 border-t border-softgray">Grand Total: <strong className="text-burgundy">{formatPKR(activeOrder.grandTotal)}</strong></p>
                </div>
              </div>

              <div className="border border-softgray rounded-lg overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-ivory text-neutral-500 uppercase">
                    <tr>
                      <th className="p-3">Item</th>
                      <th className="p-3">Variant</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-softgray">
                    {activeOrder.items.map((i) => (
                      <tr key={i.id}>
                        <td className="p-3 font-medium">{i.productName} <span className="text-neutral-400">({i.sku})</span></td>
                        <td className="p-3">{i.size || '—'} / {i.color || '—'}</td>
                        <td className="p-3 text-center">{i.quantity}</td>
                        <td className="p-3 text-right font-semibold">{formatPKR(i.lineTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Admin Update Controls */}
              <form onSubmit={handleUpdate} className="border-t border-softgray pt-5 space-y-4 text-xs no-print">
                <p className="font-bold uppercase tracking-wider text-charcoal">Fulfillment &amp; Status Controls</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-neutral-500 mb-1">Order Status</label>
                    <select value={updateForm.status} onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })} className="input-luxury py-2 text-xs rounded">
                      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-neutral-500 mb-1">Payment Status</label>
                    <select value={updateForm.paymentStatus} onChange={(e) => setUpdateForm({ ...updateForm, paymentStatus: e.target.value })} className="input-luxury py-2 text-xs rounded">
                      {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-neutral-500 mb-1">Tracking Number</label>
                    <input value={updateForm.trackingNumber} onChange={(e) => setUpdateForm({ ...updateForm, trackingNumber: e.target.value })} className="input-luxury py-2 text-xs rounded" placeholder="e.g. TCS-99210" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-neutral-500 mb-1">Courier Name</label>
                    <input value={updateForm.courierName} onChange={(e) => setUpdateForm({ ...updateForm, courierName: e.target.value })} className="input-luxury py-2 text-xs rounded" placeholder="TCS / Leopards / PostEx" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input placeholder="Status change note (visible in tracking timeline)" value={updateForm.statusNote} onChange={(e) => setUpdateForm({ ...updateForm, statusNote: e.target.value })} className="input-luxury py-2 text-xs rounded" />
                  <input placeholder="Internal staff note (private)" value={updateForm.internalNotes} onChange={(e) => setUpdateForm({ ...updateForm, internalNotes: e.target.value })} className="input-luxury py-2 text-xs rounded" />
                </div>
                <button type="submit" disabled={saving} className="btn-primary rounded">
                  {saving ? 'Updating...' : 'Save Order Update'}
                </button>
              </form>

              {/* Status History */}
              {activeOrder.statusHistory?.length > 0 && (
                <div className="border-t border-softgray pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-charcoal mb-2">Status History</p>
                  <div className="space-y-1.5 text-xs text-neutral-600">
                    {activeOrder.statusHistory.map((h) => (
                      <div key={h.id} className="flex justify-between gap-2">
                        <span><strong>{h.status}</strong> — {h.note}</span>
                        <span className="text-neutral-400 shrink-0">{formatDateTime(h.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
