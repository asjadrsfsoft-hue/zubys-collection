import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight } from 'lucide-react';
import SEO from '../../components/common/SEO';
import EmptyState from '../../components/common/EmptyState';
import { api } from '../../services/api';
import { formatPKR, formatDate, ORDER_STATUS_META } from '../../utils/format';

export default function AccountOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders/my')
      .then((res) => setOrders(res.orders || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <SEO title="My Orders" />
      <div className="space-y-5">
        <h2 className="font-serif text-2xl font-semibold text-charcoal">Order History</h2>

        {loading ? (
          <p className="text-sm text-neutral-500">Loading your orders...</p>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No orders placed yet"
            description="Once you place an order, you can track delivery progress and view invoices right here."
            actionLabel="Start Shopping"
            actionTo="/shop"
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="bg-white border border-softgray p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-softgray">
                  <div>
                    <p className="text-sm font-bold text-charcoal">{order.orderNumber}</p>
                    <p className="text-xs text-neutral-500">{formatDate(order.createdAt)} · {order.items.length} item(s)</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2.5 py-1 text-xs font-semibold border ${ORDER_STATUS_META[order.status]?.color || ''}`}>
                      {ORDER_STATUS_META[order.status]?.label || order.status}
                    </span>
                    <span className="text-sm font-bold text-charcoal">{formatPKR(order.grandTotal)}</span>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-neutral-600 line-clamp-1">
                    {order.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                  </p>
                  <Link
                    to={`/account/orders/${order.id}`}
                    className="text-xs font-semibold uppercase tracking-wider text-burgundy inline-flex items-center gap-1 hover:underline"
                  >
                    View Details <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
