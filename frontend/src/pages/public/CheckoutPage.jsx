import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Banknote, Building2, ShieldCheck, ArrowRight, ShoppingBag, MessageCircle } from 'lucide-react';
import SEO from '../../components/common/SEO';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import EmptyState from '../../components/common/EmptyState';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { useStore } from '../../contexts/StoreContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../services/api';
import { formatPKR, PAKISTAN_PROVINCES } from '../../utils/format';
import { getCompanyWhatsAppDigits, buildWhatsAppUrl, buildOrderWhatsAppMessage } from '../../utils/whatsapp';

export default function CheckoutPage() {
  const { cart, fetchCart } = useCart();
  const { user } = useAuth();
  const { settings } = useStore();
  const { showToast } = useToast();

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    whatsapp: '',
    shippingAddress: '',
    city: '',
    province: 'Punjab',
    postalCode: '',
    paymentMethod: 'COD',
    customerNotes: '',
  });

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        customerName: f.customerName || user.fullName || '',
        customerEmail: f.customerEmail || user.email || '',
        customerPhone: f.customerPhone || user.phone || '',
        whatsapp: f.whatsapp || user.whatsapp || '',
      }));
      api
        .get('/users/addresses')
        .then((res) => {
          const list = res.addresses || [];
          setSavedAddresses(list);
          const def = list.find((a) => a.isDefault) || list[0];
          if (def) {
            setForm((f) => ({
              ...f,
              customerName: def.fullName || f.customerName,
              customerPhone: def.phone || f.customerPhone,
              whatsapp: def.whatsapp || f.whatsapp,
              shippingAddress: [def.addressLine1, def.addressLine2].filter(Boolean).join(', '),
              city: def.city,
              province: def.province,
              postalCode: def.postalCode || '',
            }));
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const applySavedAddress = (addr) => {
    setForm((f) => ({
      ...f,
      customerName: addr.fullName,
      customerPhone: addr.phone,
      whatsapp: addr.whatsapp || '',
      shippingAddress: [addr.addressLine1, addr.addressLine2].filter(Boolean).join(', '),
      city: addr.city,
      province: addr.province,
      postalCode: addr.postalCode || '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/orders', {
        ...form,
        couponCode: cart.coupon?.code || null,
      });
      setConfirmedOrder(res.order);
      await fetchCart();
      showToast('Order placed successfully!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      showToast(err.message || 'Could not place order. Please check your details.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <>
        <SEO title="Order Confirmed" />
        <div className="container-luxury py-14 max-w-3xl">
          <div className="bg-white border border-softgray p-8 sm:p-10 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-burgundy">
              Thank You for Shopping With Us
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-charcoal mt-2">
              Order Confirmed
            </h1>
            <p className="text-sm text-neutral-600 mt-2">
              Your order number is <strong className="text-charcoal">{confirmedOrder.orderNumber}</strong>.
            </p>

            {confirmedOrder.paymentMethod === 'BANK_TRANSFER' && (
              <div className="mt-6 bg-amber-50 border border-amber-200 p-4 text-left text-xs sm:text-sm text-amber-900">
                <p className="font-semibold mb-1">Bank Transfer Verification Pending</p>
                <p>{settings.bank_transfer_instructions}</p>
                <p className="mt-1">Reference your order number <strong>{confirmedOrder.orderNumber}</strong> when sharing your transfer receipt. Payment status remains Pending until verified by our team.</p>
              </div>
            )}

            <div className="mt-8 border-t border-b border-softgray py-6 text-left space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-500">Recipient</span>
                <span className="font-medium text-charcoal">{confirmedOrder.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Delivery Address</span>
                <span className="font-medium text-charcoal text-right">
                  {confirmedOrder.shippingAddress}, {confirmedOrder.city}, {confirmedOrder.province}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Payment Method</span>
                <span className="font-medium text-charcoal">
                  {confirmedOrder.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Bank Transfer'} ({confirmedOrder.paymentStatus})
                </span>
              </div>
              <div className="flex justify-between font-bold text-base pt-2 border-t border-softgray">
                <span>Grand Total</span>
                <span className="text-burgundy">{formatPKR(confirmedOrder.grandTotal)}</span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {getCompanyWhatsAppDigits(settings) && (
                <a
                  href={buildWhatsAppUrl(getCompanyWhatsAppDigits(settings), buildOrderWhatsAppMessage(confirmedOrder))}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 fill-current" /> Confirm on WhatsApp
                </a>
              )}
              <Link
                to={`/track-order?order=${encodeURIComponent(confirmedOrder.orderNumber)}&email=${encodeURIComponent(confirmedOrder.customerEmail)}`}
                className="btn-primary"
              >
                Track Your Order <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/shop" className="btn-outline">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEO title="Checkout" description="Complete your Zuby's Collection order securely." />
      <div className="bg-white border-b border-softgray">
        <div className="container-luxury py-8">
          <Breadcrumbs items={[{ label: 'Shopping Bag', to: '/cart' }, { label: 'Checkout' }]} />
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-charcoal mt-4">Checkout</h1>
        </div>
      </div>

      <div className="container-luxury py-10">
        {cart.items.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Your bag is empty"
            description="Add pieces to your shopping bag before proceeding to checkout."
            actionLabel="Explore Collection"
            actionTo="/shop"
          />
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Shipping & Payment */}
            <div className="lg:col-span-7 space-y-6">
              {savedAddresses.length > 0 && (
                <div className="bg-white border border-softgray p-6">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-charcoal mb-3">
                    Use Saved Address
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {savedAddresses.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => applySavedAddress(a)}
                        className="text-left p-3.5 border border-softgray hover:border-burgundy transition-colors text-xs"
                      >
                        <p className="font-semibold text-charcoal">{a.label} — {a.fullName}</p>
                        <p className="text-neutral-500 mt-0.5 line-clamp-2">
                          {a.addressLine1}, {a.city}, {a.province}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white border border-softgray p-6 sm:p-8 space-y-5">
                <h2 className="font-serif text-2xl font-semibold text-charcoal">
                  1. Contact &amp; Delivery Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                      Full Name *
                    </label>
                    <input
                      required
                      value={form.customerName}
                      onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                      className="input-luxury"
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                      Email Address *
                    </label>
                    <input
                      required
                      type="email"
                      value={form.customerEmail}
                      onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                      className="input-luxury"
                      placeholder="you@example.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                      Mobile Phone *
                    </label>
                    <input
                      required
                      value={form.customerPhone}
                      onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                      className="input-luxury"
                      placeholder="03XX-XXXXXXX"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                      WhatsApp Number (Optional)
                    </label>
                    <input
                      value={form.whatsapp}
                      onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                      className="input-luxury"
                      placeholder="For delivery confirmation"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                    Complete Delivery Address *
                  </label>
                  <input
                    required
                    value={form.shippingAddress}
                    onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                    className="input-luxury"
                    placeholder="House / Flat #, Street, Sector / Block, Landmark"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                      City *
                    </label>
                    <input
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="input-luxury"
                      placeholder="e.g. Rawalpindi / Lahore"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                      Province *
                    </label>
                    <select
                      value={form.province}
                      onChange={(e) => setForm({ ...form, province: e.target.value })}
                      className="input-luxury"
                    >
                      {PAKISTAN_PROVINCES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                      Postal Code
                    </label>
                    <input
                      value={form.postalCode}
                      onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                      className="input-luxury"
                      placeholder="e.g. 46000"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                    Order Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={form.customerNotes}
                    onChange={(e) => setForm({ ...form, customerNotes: e.target.value })}
                    className="input-luxury"
                    placeholder="Delivery timing preference or tailoring remarks..."
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-white border border-softgray p-6 sm:p-8 space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-charcoal">
                  2. Payment Method
                </h2>

                <label
                  className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                    form.paymentMethod === 'COD'
                      ? 'border-burgundy bg-burgundy-50/40'
                      : 'border-softgray hover:border-charcoal/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="COD"
                    checked={form.paymentMethod === 'COD'}
                    onChange={() => setForm({ ...form, paymentMethod: 'COD' })}
                    className="accent-burgundy mt-1"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 font-semibold text-sm text-charcoal">
                      <Banknote className="w-4 h-4 text-burgundy" />
                      Cash on Delivery (COD)
                    </div>
                    <p className="text-xs text-neutral-500 mt-1">
                      Pay in cash directly to the courier when your parcel arrives at your doorstep anywhere in Pakistan.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                    form.paymentMethod === 'BANK_TRANSFER'
                      ? 'border-burgundy bg-burgundy-50/40'
                      : 'border-softgray hover:border-charcoal/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="BANK_TRANSFER"
                    checked={form.paymentMethod === 'BANK_TRANSFER'}
                    onChange={() => setForm({ ...form, paymentMethod: 'BANK_TRANSFER' })}
                    className="accent-burgundy mt-1"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 font-semibold text-sm text-charcoal">
                      <Building2 className="w-4 h-4 text-burgundy" />
                      Direct Bank Transfer
                    </div>
                    <p className="text-xs text-neutral-500 mt-1">
                      {settings.bank_transfer_instructions ||
                        'Transfer directly to our store bank account. Orders are marked paid after manual verification by our team.'}
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Right: Order Summary */}
            <aside className="lg:col-span-5 bg-white border border-softgray p-6 sm:p-7 space-y-5 sticky top-24">
              <h2 className="font-serif text-xl font-semibold text-charcoal border-b border-softgray pb-3">
                Order Summary ({cart.itemCount} items)
              </h2>

              <div className="divide-y divide-softgray max-h-80 overflow-y-auto pr-1">
                {cart.items.map((item) => (
                  <div key={item.id} className="py-3 flex gap-3 items-center">
                    <img
                      src={item.product.imageUrl || '/images/products/ladies-embroidered-lawn.webp'}
                      alt={item.product.name}
                      className="w-14 h-18 object-cover object-top bg-ivory-card shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-charcoal truncate">{item.product.name}</p>
                      <p className="text-xs text-neutral-500">
                        Qty: {item.quantity}
                        {item.variant ? ` · ${item.variant.size} / ${item.variant.color}` : ''}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-charcoal shrink-0">
                      {formatPKR(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-sm border-t border-softgray pt-4">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal</span>
                  <span>{formatPKR(cart.subtotal)}</span>
                </div>
                {cart.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Discount ({cart.coupon?.code})</span>
                    <span>− {formatPKR(cart.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-neutral-600">
                  <span>Shipping</span>
                  <span>{cart.shippingCost === 0 ? 'FREE' : formatPKR(cart.shippingCost)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-charcoal pt-3 border-t border-softgray">
                  <span>Grand Total</span>
                  <span className="text-burgundy">{formatPKR(cart.grandTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-4 text-xs"
              >
                {submitting ? 'Placing Your Order...' : `Place Order — ${formatPKR(cart.grandTotal)}`}
              </button>

              <p className="text-[11px] text-neutral-500 flex items-center justify-center gap-1.5 text-center">
                <ShieldCheck className="w-4 h-4 text-burgundy shrink-0" />
                Prices and stock are verified securely on our server before confirmation.
              </p>
            </aside>
          </form>
        )}
      </div>
    </>
  );
}
