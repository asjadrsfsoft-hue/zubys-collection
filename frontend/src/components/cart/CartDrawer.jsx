import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ShoppingBag, Trash2, ArrowRight, Truck } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { formatPKR } from '../../utils/format';
import { drawerRight, modalBackdrop } from '../../animations/variants';

export default function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, updateItemQuantity, removeItem, loading } = useCart();

  const remainingForFreeShipping = Math.max(
    0,
    (cart.freeShippingThreshold || 5000) - (cart.subtotal - cart.discountAmount)
  );

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
          <motion.div
            variants={modalBackdrop}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
          />
          <motion.aside
            variants={drawerRight}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="relative w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-softgray">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-burgundy" />
                <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-charcoal">
                  Shopping Bag ({cart.itemCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 text-neutral-500 hover:text-charcoal"
                aria-label="Close shopping bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Shipping Meter */}
            {cart.items.length > 0 && cart.freeShippingThreshold > 0 && (
              <div className="px-6 py-3 bg-ivory border-b border-softgray text-xs text-charcoal">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-burgundy shrink-0" />
                  {remainingForFreeShipping === 0 ? (
                    <span className="font-medium text-emerald-800">
                      You&apos;ve unlocked FREE nationwide delivery!
                    </span>
                  ) : (
                    <span>
                      Add <strong>{formatPKR(remainingForFreeShipping)}</strong> more for FREE delivery.
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-softgray">
              {cart.items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <ShoppingBag className="w-12 h-12 text-neutral-300 mb-3" strokeWidth={1.3} />
                  <p className="font-serif text-xl text-charcoal mb-1">Your bag is empty</p>
                  <p className="text-xs text-neutral-500 mb-6">
                    Explore our latest designer pret, unstitched lawn, and tailored menswear.
                  </p>
                  <Link
                    to="/shop"
                    onClick={() => setDrawerOpen(false)}
                    className="btn-primary"
                  >
                    Explore Collection
                  </Link>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div key={item.id} className="py-4 flex gap-4">
                    <Link
                      to={`/product/${item.product.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="w-20 h-24 bg-ivory-card shrink-0 overflow-hidden"
                    >
                      <img
                        src={item.product.imageUrl || '/images/products/ladies-embroidered-lawn.webp'}
                        alt={item.product.name}
                        className="w-full h-full object-cover object-top"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.product.slug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="text-sm font-medium text-charcoal hover:text-burgundy line-clamp-1"
                        >
                          {item.product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          disabled={loading}
                          className="text-neutral-400 hover:text-rose-600 p-0.5"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5">{item.product.brandName}</p>
                      {item.variant && (
                        <p className="text-xs text-neutral-500 mt-0.5">
                          Size: <span className="text-charcoal font-medium">{item.variant.size}</span>
                          {item.variant.color ? ` · ${item.variant.color}` : ''}
                        </p>
                      )}
                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-softgray text-xs">
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() => updateItemQuantity(item.id, item.quantity - 1)}
                            className="w-7 h-7 hover:bg-ivory"
                          >
                            −
                          </button>
                          <span className="w-8 text-center font-medium">{item.quantity}</span>
                          <button
                            type="button"
                            disabled={loading || item.quantity >= item.availableStock}
                            onClick={() => updateItemQuantity(item.id, item.quantity + 1)}
                            className="w-7 h-7 hover:bg-ivory disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                        <span className="text-sm font-bold text-charcoal">{formatPKR(item.lineTotal)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals */}
            {cart.items.length > 0 && (
              <div className="border-t border-softgray p-6 bg-ivory space-y-3">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-neutral-600">
                    <span>Subtotal</span>
                    <span>{formatPKR(cart.subtotal)}</span>
                  </div>
                  {cart.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount ({cart.coupon?.code})</span>
                      <span>− {formatPKR(cart.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-600">
                    <span>Shipping</span>
                    <span>{cart.shippingCost === 0 ? 'FREE' : formatPKR(cart.shippingCost)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-charcoal text-base pt-2 border-t border-softgray">
                    <span>Total</span>
                    <span>{formatPKR(cart.grandTotal)}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    to="/cart"
                    onClick={() => setDrawerOpen(false)}
                    className="btn-outline w-full text-center"
                  >
                    View Bag
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={() => setDrawerOpen(false)}
                    className="btn-primary w-full text-center"
                  >
                    Checkout <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
