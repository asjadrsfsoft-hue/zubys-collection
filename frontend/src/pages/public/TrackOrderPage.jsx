import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, CheckCircle2, Clock, Truck } from 'lucide-react';
import SEO from '../../components/common/SEO';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import { api } from '../../services/api';
import { formatPKR, formatDateTime, ORDER_STATUS_META } from '../../utils/format';

const STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export default function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const performLookup = async (ord, mail) => {
    if (!ord.trim()) return;
    setLoading(true);
    setError('');
    setOrder(null);
    try {
      const qs = new URLSearchParams({ orderNumber: ord.trim() });
      if (mail.trim()) qs.set('email', mail.trim());
      const res = await api.get(`/orders/track?${qs.toString()}`);
      setOrder(res.order);
    } catch (err) {
      setError(err.message || 'Could not locate an order matching those details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const pre = searchParams.get('order');
    if (pre) performLookup(pre, searchParams.get('email') || '');
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    performLookup(orderNumber, email);
  };

  const activeStepIdx = order ? STEPS.indexOf(order.status) : -1;

  return (
    <>
      <SEO title="Track Your Order" description="Track your Zuby's Collection order status and shipment details." />
      <div className="bg-white border-b border-softgray">
        <div className="container-luxury py-9">
          <Breadcrumbs items={[{ label: 'Track Order' }]} />
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-charcoal mt-4">
            Track Your Order
          </h1>
          <p className="text-sm text-neutral-500 mt-1.5">
            Enter your order number (e.g. ZC-261222-XXXXXX) to check real-time fulfillment and delivery progress.
          </p>
        </div>
      </div>

      <div className="container-luxury py-12 max-w-4xl">
        <form onSubmit={handleSubmit} className="bg-white border border-softgray p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
              Order Number *
            </label>
            <input
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="ZC-XXXXXX-XXXXXX"
              className="input-luxury uppercase"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
              Billing Email (Optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-luxury"
            />
          </div>
          <div className="sm:col-span-3">
            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
              <PackageSearch className="w-4 h-4" />
              {loading ? 'Searching...' : 'Track'}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-6 bg-rose-50 border border-rose-200 text-rose-800 px-5 py-4 text-sm">
            {error}
          </div>
        )}

        {order && (
          <div className="mt-8 bg-white border border-softgray p-6 sm:p-8 space-y-8">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-softgray">
              <div>
                <p className="text-xs uppercase tracking-wider text-neutral-500">Order Reference</p>
                <h2 className="text-xl font-bold text-charcoal mt-0.5">{order.orderNumber}</h2>
                <p className="text-xs text-neutral-500 mt-1">Placed on {formatDateTime(order.createdAt)}</p>
              </div>
              <div className="text-left sm:text-right">
                <span
                  className={`inline-block px-3 py-1 text-xs font-semibold border ${
                    ORDER_STATUS_META[order.status]?.color || 'bg-neutral-100'
                  }`}
                >
                  {ORDER_STATUS_META[order.status]?.label || order.status}
                </span>
                <p className="text-sm font-bold text-charcoal mt-2">{formatPKR(order.grandTotal)}</p>
              </div>
            </div>

            {/* Visual Progress Bar */}
            {!['CANCELLED', 'RETURNED'].includes(order.status) && (
              <div className="grid grid-cols-5 gap-2">
                {STEPS.map((st, idx) => {
                  const done = idx <= activeStepIdx;
                  return (
                    <div key={st} className="text-center">
                      <div
                        className={`h-1.5 mb-2 transition-colors ${
                          done ? 'bg-burgundy' : 'bg-softgray'
                        }`}
                      />
                      <span className={`text-[10px] sm:text-xs font-semibold uppercase tracking-wider ${done ? 'text-burgundy' : 'text-neutral-400'}`}>
                        {st}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Tracking Info */}
            {order.trackingNumber && (
              <div className="bg-ivory border border-softgray p-4 flex items-center gap-3 text-sm">
                <Truck className="w-5 h-5 text-burgundy shrink-0" />
                <div>
                  <p className="font-semibold text-charcoal">
                    Courier Tracking: {order.trackingNumber}
                  </p>
                  {order.courierName && <p className="text-xs text-neutral-500">Carrier: {order.courierName}</p>}
                </div>
              </div>
            )}

            {/* Status History */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-charcoal mb-4">
                Status Timeline
              </h3>
              <div className="space-y-4">
                {order.statusHistory.map((h, i) => (
                  <div key={i} className="flex items-start gap-3">
                    {i === order.statusHistory.length - 1 ? (
                      <CheckCircle2 className="w-4 h-4 text-burgundy shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-charcoal">{h.status}</p>
                      {h.note && <p className="text-xs text-neutral-600">{h.note}</p>}
                      <p className="text-[11px] text-neutral-400 mt-0.5">{formatDateTime(h.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Ordered Items */}
            <div className="border-t border-softgray pt-6">
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-charcoal mb-4">
                Items in This Order
              </h3>
              <div className="divide-y divide-softgray">
                {order.items.map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-medium text-charcoal">{item.productName}</p>
                      <p className="text-xs text-neutral-500">
                        Qty: {item.quantity} {item.size ? `· Size: ${item.size}` : ''}{' '}
                        {item.color ? `· ${item.color}` : ''}
                      </p>
                    </div>
                    <span className="font-semibold text-charcoal">{formatPKR(item.lineTotal)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
