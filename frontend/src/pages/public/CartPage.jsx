import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Trash2, Tag, ArrowRight, Truck } from 'lucide-react';
import SEO from '../../components/common/SEO';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import EmptyState from '../../components/common/EmptyState';
import { useCart } from '../../contexts/CartContext';
import { useToast } from '../../contexts/ToastContext';
import { formatPKR } from '../../utils/format';

export default function CartPage() {
  const { cart, loading, updateItemQuantity, removeItem, applyCoupon, removeCoupon } = useCart();
  const { showToast } = useToast();
  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleCouponSubmit = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
    } catch (err) {
      showToast(err.message || 'Invalid coupon code.', 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  return (
    <>
      <SEO title="Shopping Bag" description="Review items in your Zuby's Collection shopping bag." />
      <div className="bg-white border-b border-softgray">
        <div className="container-luxury py-9">
          <Breadcrumbs items={[{ label: 'Shopping Bag' }]} />
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-charcoal mt-4">
            Shopping Bag ({cart.itemCount})
          </h1>
        </div>
      </div>

      <div className="container-luxury py-10">
        {cart.items.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Your shopping bag is empty"
            description="Discover designer ladies pret, unstitched lawn, gents kurtas, and western wear."
            actionLabel="Continue Shopping"
            actionTo="/shop"
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Items Table */}
            <div className="lg:col-span-8 bg-white border border-softgray divide-y divide-softgray">
              {cart.items.map((item) => (
                <div key={item.id} className="p-5 sm:p-6 flex gap-4 sm:gap-6 items-start">
                  <Link
                    to={`/product/${item.product.slug}`}
                    className="w-24 sm:w-28 aspect-[3/4] bg-ivory-card shrink-0 overflow-hidden"
                  >
                    <img
                      src={item.product.imageUrl || '/images/products/ladies-embroidered-lawn.webp'}
                      alt={item.product.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-burgundy font-semibold">
                          {item.product.brandName}
                        </p>
                        <Link
                          to={`/product/${item.product.slug}`}
                          className="font-serif text-lg sm:text-xl font-semibold text-charcoal hover:text-burgundy transition-colors"
                        >
                          {item.product.name}
                        </Link>
                      </div>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => removeItem(item.id)}
                        className="text-neutral-400 hover:text-rose-600 p-1"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {item.variant && (
                      <p className="text-xs text-neutral-500 mt-1">
                        Size: <strong className="text-charcoal">{item.variant.size}</strong>
                        {item.variant.color ? ` · Color: ${item.variant.color}` : ''}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="inline-flex items-center border border-softgray">
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => updateItemQuantity(item.id, item.quantity - 1)}
                          className="w-9 h-9 hover:bg-ivory text-sm"
                        >
                          −
                        </button>
                        <span className="w-10 text-center text-sm font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          disabled={loading || item.quantity >= item.availableStock}
                          onClick={() => updateItemQuantity(item.id, item.quantity + 1)}
                          className="w-9 h-9 hover:bg-ivory text-sm disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-neutral-400">{formatPKR(item.unitPrice)} each</p>
                        <p className="text-base font-bold text-charcoal">{formatPKR(item.lineTotal)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4 bg-white border border-softgray p-6 space-y-5 sticky top-24">
              <h2 className="font-serif text-xl font-semibold text-charcoal border-b border-softgray pb-3">
                Order Summary
              </h2>

              {/* Coupon Form */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-2">
                  Promo / Coupon Code
                </p>
                {cart.coupon ? (
                  <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                      <Tag className="w-3.5 h-3.5" /> {cart.coupon.code} Applied
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-rose-700 hover:underline font-medium"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleCouponSubmit} className="flex gap-2">
                    <input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="e.g. WELCOME10"
                      className="input-luxury py-2 text-xs uppercase flex-1"
                    />
                    <button
                      type="submit"
                      disabled={applyingCoupon}
                      className="btn-dark py-2 px-4 text-[11px]"
                    >
                      Apply
                    </button>
                  </form>
                )}
              </div>

              <div className="space-y-2.5 text-sm border-t border-softgray pt-4">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal</span>
                  <span>{formatPKR(cart.subtotal)}</span>
                </div>
                {cart.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Coupon Discount</span>
                    <span>− {formatPKR(cart.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-neutral-600">
                  <span>Shipping</span>
                  <span>{cart.shippingCost === 0 ? 'FREE' : formatPKR(cart.shippingCost)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-charcoal pt-3 border-t border-softgray">
                  <span>Estimated Total</span>
                  <span>{formatPKR(cart.grandTotal)}</span>
                </div>
              </div>

              <div className="bg-ivory p-3 text-xs text-neutral-600 flex items-center gap-2">
                <Truck className="w-4 h-4 text-burgundy shrink-0" />
                <span>Free nationwide delivery on orders above {formatPKR(cart.freeShippingThreshold || 5000)}.</span>
              </div>

              <Link to="/checkout" className="btn-primary w-full py-3.5">
                Proceed to Checkout <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/shop" className="block text-center text-xs font-semibold uppercase tracking-wider text-neutral-500 hover:text-charcoal">
                Continue Shopping
              </Link>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
