import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { formatPKR, formatDateTime, ORDER_STATUS_META } from '../../utils/format';

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/orders/my/${id}`)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err.message || 'Order not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p className="text-sm text-neutral-500">Loading order details...</p>;
  if (error || !order) {
    return (
      <div className="bg-white border border-softgray p-8 text-center">
        <p className="text-sm text-rose-700 mb-4">{error}</p>
        <Link to="/account/orders" className="btn-outline">Back to Orders</Link>
      </div>
    );
  }

  return (
    <>
      <SEO title={`Order ${order.orderNumber}`} />
      <div className="bg-white border border-softgray p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-softgray pb-5">
          <div>
            <Link to="/account/orders" className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-burgundy mb-2 no-print">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Orders
            </Link>
            <h2 className="font-serif text-2xl font-semibold text-charcoal">Order {order.orderNumber}</h2>
            <p className="text-xs text-neutral-500 mt-0.5">Placed on {formatDateTime(order.createdAt)}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 text-xs font-semibold border ${ORDER_STATUS_META[order.status]?.color || ''}`}>
              {ORDER_STATUS_META[order.status]?.label || order.status}
            </span>
            <button type="button" onClick={() => window.print()} className="btn-outline py-2 px-3 text-xs no-print">
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1.5">Delivery Address</p>
            <p className="font-medium text-charcoal">{order.customerName}</p>
            <p className="text-neutral-600">{order.shippingAddress}</p>
            <p className="text-neutral-600">{order.city}, {order.province} {order.postalCode}</p>
            <p className="text-neutral-600">{order.customerPhone}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1.5">Payment &amp; Tracking</p>
            <p className="text-neutral-700">Method: <strong>{order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Bank Transfer'}</strong></p>
            <p className="text-neutral-700">Payment Status: <strong>{order.paymentStatus}</strong></p>
            {order.trackingNumber && (
              <p className="text-neutral-700 mt-1">Tracking #: <strong>{order.trackingNumber}</strong> ({order.courierName || 'Courier'})</p>
            )}
          </div>
        </div>

        <div className="border-t border-softgray pt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal mb-3">Ordered Items</h3>
          <div className="divide-y divide-softgray">
            {order.items.map((i) => (
              <div key={i.id} className="py-3 flex justify-between items-center text-sm">
                <div>
                  <p className="font-medium text-charcoal">{i.productName}</p>
                  <p className="text-xs text-neutral-500">
                    SKU: {i.sku} · Qty: {i.quantity} {i.size ? `· Size: ${i.size}` : ''} {i.color ? `· ${i.color}` : ''}
                  </p>
                </div>
                <span className="font-semibold text-charcoal">{formatPKR(i.lineTotal)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-softgray pt-4 space-y-1.5 text-sm max-w-xs ml-auto">
          <div className="flex justify-between text-neutral-600"><span>Subtotal</span><span>{formatPKR(order.subtotal)}</span></div>
          {order.discountAmount > 0 && <div className="flex justify-between text-emerald-700"><span>Discount</span><span>− {formatPKR(order.discountAmount)}</span></div>}
          <div className="flex justify-between text-neutral-600"><span>Shipping</span><span>{order.shippingCost === 0 ? 'FREE' : formatPKR(order.shippingCost)}</span></div>
          <div className="flex justify-between font-bold text-base text-charcoal pt-2 border-t border-softgray"><span>Total</span><span>{formatPKR(order.grandTotal)}</span></div>
        </div>
      </div>
    </>
  );
}
